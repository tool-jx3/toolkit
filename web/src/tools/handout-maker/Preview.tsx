/**
 * 預覽區（規格 F24～F28）：舞台上的畫布（以 2 倍像素畫，和匯出 2 倍的同一段程式）、內容超出畫面與圖片找不到的提醒、
 * 共用的匯出區（PNG、倍率、這一張／清單裡全部）與「複製圖片」。
 * 2026-12-07（規格 F39～F45、F65、F71～F73）：上方的狀態（發現時、UV・魯米諾、解讀後）、左右比較、撕碎時的散開確認；
 * 疊在畫布上的證據小物操作層（共用的 LayoutCanvas）；匯出區多「證據包」「碎片 ZIP」、狀態、複製 GM 用文字。
 * 2026-12-07 補充（規格 F76～F79）：小物四邊的控點（只改寬或高）、散開時拖曳碎片與「排回原位」、
 * 預覽的手形與空白鍵平移（共用 Stage 的 dragPan）、證據包的內容勾選、1.5 倍。
 * 2026-12-13（介面質感第三批）：舞台是工作台（Stage 的 surface="desk"）：資料像放在桌上的紙，透明棋盤格只在資料的範圍裡。
 */
import { ClipboardCopy, Copy, FileText, Hand, RotateCcw, Trash2 } from 'lucide-react';
import {
  type PointerEvent as ReactPointerEvent,
  type Ref,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAssetImage } from '@/core/assets';
import { copyImage, copyText } from '@/core/files';
import type { Placement } from '@/core/scene';
import { imageSavesToWait, PENDING_STALLED_NOTICE } from '@/core/storage';
import {
  Button,
  Checkbox,
  cn,
  ExportPanel,
  type ExportPanelHandle,
  type ExportSettings,
  Field,
  IconButton,
  isEditableTarget,
  isFormControlTarget,
  Notice,
  Segmented,
  Stage,
  Toggle,
  useToast,
} from '@/ui';
import { LayoutCanvas, type LayoutSticker, type StickerPhase } from '@/ui/LayoutCanvas';
import { SendCardsButton } from '@/ui/SendCards';
import {
  MARK_SIZE_RANGE,
  type Mark,
  markDrawn,
  markGlows,
  normalizeRot,
  tearActive,
  VIEW_STATES,
  type ViewState,
} from './evidence';
import {
  exportAll,
  exportOne,
  exportPack,
  exportPieces,
  handoutsToPrint,
  hasUvMarks,
  renderPng,
} from './exporter';
import { useEnsureFonts, useFontTick } from './fonts';
import { gmText } from './gmtext';
import { type ExportScale, type Handout, SCALES } from './model';
import { PiecesLayer } from './PiecesLayer';
import { checkHandoutQr, useQrCheck } from './qrcheck';
import { type Ctx, fontNeeds, paintHandout } from './render';
import {
  emptyPieceCache,
  type PieceCache,
  type PiecePlace,
  renderView,
  viewLayout,
} from './render/compose';
import type { ImageCache } from './render/images';
import type { PaintEnv, PaintResult, UnderLayer } from './render/painter';
import {
  activeNow,
  assets,
  docNow,
  duplicateMark,
  EXPORT_TARGETS,
  type ExportTarget,
  editMark,
  gesture,
  type PackParts,
  packParts,
  prefsNow,
  removeMark,
  resetPieces,
  setPackPart,
  setPrefs,
  setView,
  TOOL_ID,
  useActive,
  useDoc,
  usePrefs,
  useView,
  viewNow,
} from './store';
import { S } from './strings';
import type { Piece } from './tear';

/** 預覽畫布的倍率（＝匯出 2 倍） */
export const PREVIEW_SCALE = 2;

/**
 * 小物底下那一層（內容＋老化）的重用（2026-12-07 修正輪，`UnderLayer`）：拖曳證據小物（按下控點到放開）時，
 * 按下的那一刻把這一層畫在另一張畫布，之後每一步整塊貼回去、只重畫小物以上的東西，大張加老化也很快。
 * 不拖曳時（打字、改設定）照舊整張重畫，不另外存；放開時先關掉再套用最後的位置，最後一次也是整張重畫。匯出不用這個。
 */
const dragging = { on: false };
/** 預覽貼回底層的次數（測試用：確認拖曳時真的走重用的那一條） */
let underReuses = 0;
export const underReuseCount = (): number => underReuses;

/** 碎片 ZIP、撕碎的證據包的輸出超過這麼多像素時提醒會比較久（約 4096 × 4096） */
const BIG_EXPORT_PX = 4096 * 4096;

/** 圖片的編號（底層快取的 key 用：同一張圖同一個編號） */
const bitmapIds = new WeakMap<object, number>();
let nextBitmapId = 1;
function bitmapId(b: object | null | undefined): number {
  if (!b) return 0;
  let id = bitmapIds.get(b);
  if (!id) {
    id = nextBitmapId++;
    bitmapIds.set(b, id);
  }
  return id;
}

/** 小物底下那一層的 key：小物與 QR 碼以外的內容、倍率、狀態、圖片、字型 */
export function underKey(h: Handout, env: PaintEnv, fontTick: number): string {
  const { marks: _m, qr: _q, ...rest } = h;
  return [
    env.scale,
    env.state ?? 'found',
    bitmapId(env.image),
    bitmapId(env.bgImage),
    fontTick,
    JSON.stringify(rest),
  ].join('|');
}

/**
 * 切好的碎片的 key（2026-12-07 補充）：碎片的位移以外的內容、倍率、狀態、圖片、字型。拖曳碎片時只有位移變，
 * 預覽重用切好的碎片、只重新排。
 */
export function pieceKey(h: Handout, env: PaintEnv, fontTick: number): string {
  const { tear, ...rest } = h;
  const { moved: _m, ...shape } = tear ?? { moved: undefined };
  return [
    env.scale,
    env.state ?? 'found',
    bitmapId(env.image),
    bitmapId(env.bgImage),
    bitmapId(env.qrIcon),
    fontTick,
    JSON.stringify(rest),
    JSON.stringify(shape),
  ].join('|');
}

/** 畫一個狀態到預覽的畫布上：沒有散開、沒有桌面時直接畫（和以前同一段），否則先組好再貼上 */
function paintView(
  canvas: HTMLCanvasElement,
  h: Handout,
  env: PaintEnv,
  loose: boolean,
  extra: { frameOf?: Handout; pieces?: { holder: PieceCache; key: string } } = {},
): PaintResult & { places?: PiecePlace[] } {
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) return { overflow: false };
  const layout = viewLayout(h, { scatter: loose, desk: true, frameOf: extra.frameOf });
  if (!layout.scattered && !layout.desk) return paintHandout(ctx, h, env);
  const r = renderView(h, env, { scatter: loose, desk: true, ...extra });
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(r.canvas, 0, 0);
  ctx.restore();
  return r.places ? { ...r.result, places: r.places } : r.result;
}

/** 空白鍵＋拖曳＝平移（游標在預覽上、焦點不在文字欄與開關、選單、滑桿時；規格 F77） */
function useSpacePan(): [boolean, (inside: boolean) => void] {
  const [down, setDown] = useState(false);
  const inside = useRef(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.key !== ' ') return false;
      return true;
    };
    const onDown = (e: KeyboardEvent) => {
      if (!key(e) || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (!inside.current || isEditableTarget(e.target) || isFormControlTarget(e.target)) return;
      const t = e.target;
      if (t instanceof Element && t.closest('[role="dialog"],[role="alertdialog"],[role="menu"]'))
        return;
      e.preventDefault();
      if (!e.repeat) setDown(true);
    };
    const onUp = (e: KeyboardEvent) => {
      if (key(e)) setDown(false);
    };
    const onBlur = () => setDown(false);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);
  return [
    down,
    (v: boolean) => {
      inside.current = v;
    },
  ];
}

export function Preview({ exportRef }: { exportRef: Ref<ExportPanelHandle> }) {
  const h = useActive();
  const count = useDoc((s) => s.data.items.length);
  const prefs = usePrefs((p) => p.data);
  const view = useView();
  const toast = useToast();
  const img = useAssetImage(assets, h.image?.id);
  const bg = useAssetImage(assets, h.bg.image?.id);
  const qrIcon = useAssetImage(assets, h.qr?.icon?.id);
  const needs = useMemo(() => fontNeeds(h), [h]);
  useEnsureFonts(needs);
  const tick = useFontTick();
  const cache = useRef<ImageCache>(new Map());
  const under = useRef<UnderLayer[]>([
    { key: '', canvas: null, overflow: false },
    { key: '', canvas: null, overflow: false },
  ]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const right = useRef<HTMLCanvasElement>(null);
  /* 散開時切好的碎片（左、右各一份；拖曳碎片時重用）與每一片畫在哪裡（碎片的操作層用） */
  const cut = useRef<PieceCache[]>([emptyPieceCache(), emptyPieceCache()]);
  const [places, setPlaces] = useState<{ list: PiecePlace[]; pieces: Piece[] } | null>(null);
  const [overflow, setOverflow] = useState(false);
  /* 按下小物：重畫一次、把小物底下那一層存起來（之後每一步都用它） */
  const [grab, setGrab] = useState(0);
  const torn = tearActive(h.tear);
  const loose = torn && view.scatter;
  /* 拖曳碎片時散開的範圍照按下時的那一張（放開才加大） */
  const frameOf = loose && view.pieceFrame ? view.pieceFrame : undefined;
  const layout = viewLayout(h, { scatter: loose, desk: true, frameOf });
  const leftState: ViewState = view.compare ? 'found' : view.state;
  const [spaceDown, setInside] = useSpacePan();
  const panMode = view.hand || spaceDown;

  // biome-ignore lint/correctness/useExhaustiveDependencies: grab 是按下小物時重畫一次（存起小物底下那一層）
  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const env: PaintEnv = {
      scale: PREVIEW_SCALE,
      image: img.bitmap,
      bgImage: bg.bitmap,
      qrIcon: qrIcon.bitmap,
      cache: cache.current,
      state: leftState,
    };
    /* 拖曳小物時重用小物底下那一層；不拖曳時放掉存著的畫布 */
    const keep = !!h.marks?.length && dragging.on;
    const layered = (e: PaintEnv, i: number): PaintEnv =>
      keep ? { ...e, under: { layer: under.current[i], key: underKey(h, e, tick) } } : e;
    /* 散開時：切好的碎片重用（key 相同時）、範圍照拖曳開始時的那一張 */
    const scatterExtra = (e: PaintEnv, i: number) =>
      loose ? { frameOf, pieces: { holder: cut.current[i], key: pieceKey(h, e, tick) } } : {};
    const r = paintView(c, h, layered(env, 0), loose, scatterExtra(env, 0));
    if (r.reused) underReuses++;
    setOverflow(r.overflow);
    const holder = cut.current[0];
    setPlaces(
      loose && r.places && holder.pieces ? { list: r.places, pieces: holder.pieces } : null,
    );
    if (!loose) for (const k of cut.current) Object.assign(k, emptyPieceCache());
    const rc = right.current;
    if (view.compare && rc) {
      const re = { ...env, state: view.compareWith };
      paintView(rc, h, layered(re, 1), loose, scatterExtra(re, 1));
    } else Object.assign(cut.current[1], emptyPieceCache());
    if (!keep || !view.compare) under.current[1].canvas = null;
    if (!keep)
      for (const l of under.current) {
        l.key = '';
        l.canvas = null;
      }
  }, [
    h,
    img.bitmap,
    bg.bitmap,
    qrIcon.bitmap,
    tick,
    leftState,
    view.compare,
    view.compareWith,
    loose,
    frameOf,
    grab,
  ]);

  /* QR 碼讀得出來嗎：用匯出的倍率另外畫一張讀一次（停下 0.15 秒後；圖示還在讀時等它） */
  const qrCheck = useQrCheck((st) => st.check);
  useEffect(() => {
    if (!h.qr?.on) {
      useQrCheck.setState({ check: null });
      return;
    }
    if (h.qr.icon && qrIcon.status === 'loading') {
      useQrCheck.setState({ check: { state: 'pending' } });
      return;
    }
    const t = setTimeout(
      () => useQrCheck.setState({ check: checkHandoutQr(h, prefs.scale, qrIcon.bitmap) }),
      150,
    );
    return () => clearTimeout(t);
  }, [h, prefs.scale, qrIcon.bitmap, qrIcon.status]);

  const copy = async () => {
    /*
     * 剛加進來、還在存的圖先寫進內容再畫（沒有時照舊；剪貼簿收的是 promise，等的期間不會失去按鍵的手勢；2026-12-10）
     */
    const wait = imageSavesToWait();
    const png = async () => {
      if (wait && !(await wait)) toast({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
      const cur = activeNow();
      return (await renderPng(cur, prefs.scale, { state: viewNow().state, scatter: loose })).blob;
    };
    const r = await copyImage(
      wait
        ? png()
        : renderPng(activeNow(), prefs.scale, { state: viewNow().state, scatter: loose }).then(
            (x) => x.blob,
          ),
    );
    toast(r.ok ? { title: S.copied, tone: 'success' } : { title: S.copyFailed, tone: 'warning' });
  };
  const copyGm = async () => {
    const ok = await copyText(gmText(activeNow()));
    toast(
      ok ? { title: S.copyGmDone, tone: 'success' } : { title: S.copyGmFailed, tone: 'warning' },
    );
  };

  const settings: ExportSettings = {
    format: 'png',
    fps: 10,
    plays: 0,
    scale: prefs.scale,
    quantize: false,
  };
  const formats = useMemo(
    () => [{ id: 'png', label: S.formatPng, description: S.formatPngDesc }],
    [],
  );
  const items = useDoc((s) => s.data.items);
  const target: ExportTarget = prefs.target === 'pieces' && !torn ? 'one' : prefs.target;
  const parts = packParts(prefs);
  const resetKey = useMemo(
    () => ({
      v: target === 'all' ? items : h,
      target,
      state: view.state,
      scatter: loose,
      pack: target === 'pack' ? prefs.pack : undefined,
    }),
    [target, items, h, view.state, loose, prefs.pack],
  );
  const missing =
    img.status === 'missing' || bg.status === 'missing' || qrIcon.status === 'missing';
  const baseSize =
    target === 'one'
      ? { width: layout.width, height: layout.height }
      : { width: h.width, height: h.height };
  /* 碎片 ZIP、撕碎的證據包（含碎片時）輸出很大時先提醒（要切、要存的像素多，會花十幾秒） */
  const out = {
    width: Math.round(h.width * prefs.scale),
    height: Math.round(h.height * prefs.scale),
  };
  const cuts = target === 'pieces' || (target === 'pack' && parts.pieces);
  const big = torn && cuts && out.width * out.height > BIG_EXPORT_PX ? out : null;

  return (
    <>
      <ViewBar torn={torn} moved={!!h.tear?.moved} />
      {/* 只記游標在不在預覽上（空白鍵平移用） */}
      <div
        className="contents"
        onPointerEnter={() => setInside(true)}
        onPointerLeave={() => setInside(false)}
        data-pan={panMode ? 'on' : undefined}
      >
        <Stage
          width={layout.width}
          height={layout.height}
          aria-label={S.previewLabel}
          className="shrink-0"
          surface="desk"
          zoom={view.zoom}
          onZoomChange={(z) =>
            setView(z === 'fit' ? { zoom: z, pan: { x: 0, y: 0 } } : { zoom: z })
          }
          dragPan={panMode}
          pan={view.pan}
          onPanChange={(p) => setView({ pan: p })}
          toolbarExtra={
            <IconButton
              label={S.handTool}
              icon={<Hand />}
              size="sm"
              pressed={view.hand}
              data-testid="hand-tool"
              onClick={() => setView({ hand: !view.hand })}
            />
          }
        >
          <canvas
            ref={canvas}
            width={Math.round(layout.width * PREVIEW_SCALE)}
            height={Math.round(layout.height * PREVIEW_SCALE)}
            className="block size-full"
            role="img"
            aria-label={S.previewLabel}
            data-testid="handout-canvas"
            data-theme={h.theme}
            data-size={`${h.width}x${h.height}`}
            data-overflow={overflow ? 'true' : 'false'}
            data-state={leftState}
            data-view={`${layout.width}x${layout.height}`}
          />
          {view.compare ? (
            <canvas
              ref={right}
              width={Math.round(layout.width * PREVIEW_SCALE)}
              height={Math.round(layout.height * PREVIEW_SCALE)}
              className="pointer-events-none absolute inset-0 block size-full"
              style={{ clipPath: `inset(0 0 0 ${(view.split * 100).toFixed(2)}%)` }}
              aria-hidden
              data-testid="compare-canvas"
              data-state={view.compareWith}
            />
          ) : null}
          {/* 平移中（手形、按住空白鍵）：上面的操作層都不接指標，拖曳交給舞台平移 */}
          <div
            className={cn(
              'absolute inset-0',
              panMode && 'pointer-events-none [&_*]:pointer-events-none!',
            )}
            data-testid="preview-overlays"
          >
            {layout.scattered ? (
              places ? (
                <PiecesLayer
                  width={layout.width}
                  height={layout.height}
                  places={places.list}
                  pieces={places.pieces}
                />
              ) : null
            ) : (
              <div
                className="absolute"
                style={{ left: layout.ox, top: layout.oy, width: h.width, height: h.height }}
              >
                <MarksLayer
                  h={h}
                  state={view.compare ? view.compareWith : view.state}
                  onGrab={() => setGrab((n) => n + 1)}
                />
              </div>
            )}
            {view.compare ? <Divider width={layout.width} /> : null}
          </div>
        </Stage>
      </div>
      {layout.scattered ? <p className="m-0 text-xs text-muted">{S.scatterNote}</p> : null}
      {overflow ? (
        <Notice tone="warning">
          <span data-testid="overflow-notice">{S.overflow}</span>
        </Notice>
      ) : null}
      {missing ? <Notice tone="warning">{S.imageMissing}</Notice> : null}
      {qrCheck?.state === 'done' && !qrCheck.verdict.readable ? (
        <Notice tone="danger">
          <span data-testid="qr-unreadable">{S.qrUnreadable}</span>
        </Notice>
      ) : null}
      <ExportPanel
        copyable={false}
        ref={exportRef}
        title={S.exportTitle}
        formats={formats}
        baseSize={baseSize}
        scaleOptions={[...SCALES]}
        settings={settings}
        onSettingsChange={(n) =>
          setPrefs({
            scale: (SCALES as readonly number[]).includes(n.scale) ? (n.scale as ExportScale) : 2,
          })
        }
        resetKey={resetKey}
        extra={
          <div className="flex min-w-0 flex-col gap-3">
            <Field label={S.target} hint={targetHint(target, count)}>
              <Segmented<ExportTarget>
                value={target}
                onValueChange={(v) => setPrefs({ target: v })}
                options={EXPORT_TARGETS.map((t) => ({
                  value: t,
                  label: S.targets[t],
                  ariaLabel: S.targetAria[t],
                  disabled: t === 'pieces' && !torn,
                }))}
                columns={2}
              />
            </Field>
            {torn ? null : <p className="m-0 text-xs text-muted">{S.piecesOff}</p>}
            {target === 'pack' ? <PackPartsField h={h} torn={torn} parts={parts} /> : null}
            {big ? (
              <Notice tone="warning">
                <span data-testid="big-export">{S.bigExport(big.width, big.height)}</span>
              </Notice>
            ) : null}
            {target === 'one' || target === 'pieces' ? (
              <Field label={S.viewLabel} hint={S.exportStateHint}>
                <Segmented<ViewState>
                  value={view.state}
                  onValueChange={(v) => setView({ state: v })}
                  options={VIEW_STATES.map((v) => ({
                    value: v,
                    label: S.views[v],
                    ariaLabel: `${S.viewLabel}：${S.viewAria[v]}`,
                  }))}
                  fullWidth
                />
              </Field>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                icon={<ClipboardCopy />}
                title={S.copyHint}
                data-testid="copy-image"
                onClick={() => void copy()}
              >
                {S.copyImage}
              </Button>
              <span className="text-xs text-muted">{S.copyHint}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                icon={<FileText />}
                title={S.copyGmHint}
                data-testid="copy-gm"
                onClick={() => void copyGm()}
              >
                {S.copyGm}
              </Button>
              <span className="text-xs text-muted">{S.copyGmHint}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SendCardsButton
                from={TOOL_ID}
                size="sm"
                make={() => handoutsToPrint(docNow().items)}
              />
              <span className="text-xs text-muted">清單裡全部，一張一頁或拼在一起印</span>
            </div>
          </div>
        }
        onExport={(st, ctx) => {
          const cur = activeNow();
          if (target === 'all') return exportAll(docNow().items, st.scale, ctx);
          if (target === 'pack') return exportPack(cur, st.scale, ctx, packParts(prefsNow()));
          if (target === 'pieces') return exportPieces(cur, st.scale, viewNow().state, ctx);
          return exportOne(cur, st.scale, { state: viewNow().state, scatter: loose });
        }}
      />
    </>
  );
}

/** 證據包的內容（2026-12-07 補充，規格 F78）：UV・魯米諾版、GM 用文字、碎片；發現時與解讀後一定含 */
function PackPartsField({ h, torn, parts }: { h: Handout; torn: boolean; parts: PackParts }) {
  const uv = hasUvMarks(h);
  return (
    <Field label={S.packParts} hint={S.packPartsHint}>
      <div className="flex min-w-0 flex-col gap-1.5" data-testid="pack-parts">
        <Checkbox
          label={uv ? S.packUv : S.packUvNone}
          checked={uv && parts.uv}
          disabled={!uv}
          onCheckedChange={(v) => setPackPart('uv', v)}
        />
        <Checkbox
          label={S.packGm}
          checked={parts.gm}
          onCheckedChange={(v) => setPackPart('gm', v)}
        />
        <Checkbox
          label={torn ? S.packPieces : S.packPiecesNone}
          checked={torn && parts.pieces}
          disabled={!torn}
          onCheckedChange={(v) => setPackPart('pieces', v)}
        />
      </div>
    </Field>
  );
}

function targetHint(target: ExportTarget, count: number): string | undefined {
  if (target === 'all') return S.allHint(count);
  if (target === 'pack') return S.packHint;
  if (target === 'pieces') return S.piecesHint;
  return undefined;
}

/* ---------- 狀態、比較、散開 ---------- */

function ViewBar({ torn, moved }: { torn: boolean; moved: boolean }) {
  const view = useView();
  return (
    <div className="flex min-w-0 flex-wrap items-end gap-x-4 gap-y-2" data-testid="view-bar">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-xs text-muted">{view.compare ? S.compareRight : S.viewLabel}</span>
        {view.compare ? (
          <Segmented<Exclude<ViewState, 'found'>>
            value={view.compareWith}
            onValueChange={(v) => setView({ compareWith: v })}
            options={(['uv', 'decoded'] as const).map((v) => ({
              value: v,
              label: S.views[v],
              ariaLabel: `${S.compareRight}：${S.viewAria[v]}`,
            }))}
            size="sm"
          />
        ) : (
          <Segmented<ViewState>
            value={view.state}
            onValueChange={(v) => setView({ state: v })}
            options={VIEW_STATES.map((v) => ({
              value: v,
              label: S.views[v],
              ariaLabel: S.viewAria[v],
            }))}
            size="sm"
          />
        )}
      </div>
      <Toggle
        checked={view.compare}
        onCheckedChange={(v) => setView({ compare: v })}
        label={S.compare}
        className="min-h-8"
      />
      {torn ? (
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-xs text-muted">{S.scatterLabel}</span>
          <Segmented<'assembled' | 'scattered'>
            value={view.scatter ? 'scattered' : 'assembled'}
            onValueChange={(v) => setView({ scatter: v === 'scattered' })}
            options={(['assembled', 'scattered'] as const).map((v) => ({
              value: v,
              label: S.scatterViews[v],
            }))}
            size="sm"
          />
        </div>
      ) : null}
      {torn && view.scatter ? (
        <Button
          size="sm"
          variant="secondary"
          icon={<RotateCcw />}
          disabled={!moved}
          data-testid="pieces-reset"
          onClick={resetPieces}
        >
          {S.piecesReset}
        </Button>
      ) : null}
      {view.compare ? <p className="m-0 w-full text-xs text-muted">{S.compareHint}</p> : null}
    </div>
  );
}

/** 比較的分割線：拖曳或聚焦後 ←／→（5%）、Home／End */
function Divider({ width }: { width: number }) {
  const split = useView((v) => v.split);
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);
  const setFrom = (e: ReactPointerEvent) => {
    const box = root.current?.parentElement?.getBoundingClientRect();
    if (!box?.width) return;
    setView({ split: Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) });
  };
  const pct = Math.round(split * 100);
  const keyStep: Record<string, number> = { ArrowLeft: -0.05, ArrowRight: 0.05, Home: -1, End: 1 };
  return (
    <div
      ref={root}
      role="slider"
      tabIndex={0}
      aria-label={S.compareDivider}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-valuetext={`${S.compareLeft} ${pct}%`}
      aria-orientation="horizontal"
      data-testid="compare-divider"
      className="absolute top-0 bottom-0 z-10 flex cursor-ew-resize touch-none justify-center outline-none focus-visible:[&>span]:bg-[var(--focus)]"
      style={{ left: split * width, width: 24, marginLeft: -12 }}
      onPointerDown={(e) => {
        e.stopPropagation();
        drag.current = e.pointerId;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        setFrom(e);
      }}
      onPointerMove={(e) => {
        if (drag.current === e.pointerId) setFrom(e);
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
      onKeyDown={(e) => {
        const d = keyStep[e.key];
        if (!d) return;
        e.preventDefault();
        setView({ split: Math.min(1, Math.max(0, Math.round((split + d) * 100) / 100)) });
      }}
    >
      <span className="block h-full w-[3px] bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.45)]" />
    </div>
  );
}

/* ---------- 證據小物的操作層 ---------- */

/** 這個狀態看得到嗎（看不到的不能點，選取中的除外） */
const visibleIn = (m: Mark, state: ViewState) =>
  state === 'uv' ? markDrawn(m, 'found') || markGlows(m) : markDrawn(m, state);

export const markLabel = (m: Pick<Mark, 'kind' | 'wiped'>): string =>
  S.markNames[m.kind === 'blood' && m.wiped ? 'wiped' : m.kind];

function MarksLayer({ h, state, onGrab }: { h: Handout; state: ViewState; onGrab: () => void }) {
  const selected = useView((v) => v.mark);
  const toast = useToast();
  const marks = h.marks ?? [];
  const stickers: LayoutSticker[] = marks.map((m) => ({
    id: m.id,
    label: markLabel(m),
    placement: { cx: m.cx, cy: m.cy, width: m.w, height: m.h, rotation: m.rot },
    hidden: !visibleIn(m, state) && m.id !== selected,
  }));
  const apply = (id: string, p: Placement) =>
    editMark(id, (m) => {
      m.cx = Math.round(p.cx * 10) / 10;
      m.cy = Math.round(p.cy * 10) / 10;
      m.w = Math.round(p.width * 10) / 10;
      m.h = Math.round(p.height * 10) / 10;
      m.rot = normalizeRot(p.rotation);
    });
  const onChange = (id: string, p: Placement, phase: StickerPhase) => {
    if (phase === 'start') {
      dragging.on = true;
      gesture.begin();
      onGrab();
      return;
    }
    if (phase === 'end') dragging.on = false;
    apply(id, p);
    if (phase === 'end') gesture.commit();
  };
  const remove = (id: string) => {
    const gone = removeMark(id);
    if (gone) toast({ title: S.markRemoved(markLabel(gone)), replace: true });
  };
  return (
    <LayoutCanvas
      width={h.width}
      height={h.height}
      stickers={stickers}
      selectedSticker={selected}
      onSelectSticker={(id) => setView({ mark: id })}
      onStickerChange={onChange}
      onStickerDelete={remove}
      stickerRange={MARK_SIZE_RANGE}
      stickerEdges
      stickerToolbar={(id) => (
        <div className="flex gap-1">
          <Button size="sm" icon={<Copy />} onClick={() => duplicateMark(id)}>
            {S.markDuplicate}
          </Button>
          <Button size="sm" variant="danger" icon={<Trash2 />} onClick={() => remove(id)}>
            {S.markRemove}
          </Button>
        </div>
      )}
      aria-label={S.markLayer}
    />
  );
}
