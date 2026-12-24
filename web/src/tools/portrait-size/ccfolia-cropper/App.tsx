import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crosshair,
  Download,
  Files,
  ImagePlus,
  Maximize,
  RotateCcw,
  ScanFace,
  StepForward,
  X,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { downloadBlob, downloadSequentially, readAsBytes } from '@/core/files';
import { detectImageType } from '@/core/image';
import { lanczosWindow } from '@/core/image/lanczos';
import { createPreviewStore, createToolStore, pageImageSaves } from '@/core/storage';
import {
  Button,
  Checkbox,
  ColorField,
  Field,
  FileDrop,
  IconButton,
  isFormControlTarget,
  matchCombo,
  Notice,
  type NoticeTone,
  Section,
  Segmented,
  Select,
  type Shortcut,
  Slider,
  Stage,
  type StagePan,
  Toggle,
  ToolShell,
  UsageSection,
  useAfterImageSaves,
} from '@/ui';
import { CropFrame } from '@/ui/CropFrame';
import { baseName, giveImages, type Step, shareImages, useCarriedImages } from '../handoff';
import { createEffectsRunner, latestQueue } from './effects-client';
import { FacePanel } from './FacePanel';
import { FacePreview } from './FacePreview';
import {
  CROP_MODES,
  type CropMode,
  DEFAULT_FACE_SETTINGS,
  type FaceGuide,
  type FaceMark,
  type FaceSettings,
  type FaceView,
  faceFromView,
  facePlan,
  faceStageLayout,
  guideOf,
  hexRgb,
  markFromPoints,
  outputSize,
  type Size,
  sanitizeFaceSettings,
  setGuideValue,
  viewOf,
  zoomViewAt,
} from './face';
import {
  ANCHORS,
  type Anchor,
  ASPECTS,
  type Aspect,
  type CropGeometry,
  chooseAnchor,
  clampRange,
  clipboardFileName,
  cropGeometry,
  DEFAULT_SETTINGS,
  EFFECT_RANGE,
  EFFECT_STYLES,
  type EffectStyle,
  type Figure,
  offsetFor,
  outputFileName,
  RANGE,
  resetOffset,
  type Settings,
  type Slot,
  sanitizeSettings,
  sourceKind,
  syncAnchors,
} from './logic';
import { type EffectParams, effectKey, effectParams, type FaceRequest } from './process';
import { cropRgba, decodeImage, drawPreview, type EffectLayer, rgbaToCanvas } from './render';
import { S } from './strings';

const TOOL_ID = 'ccfolia-cropper' satisfies Step;

/** 比例、範圍、基準與效果設定自動存檔（主控裁定：效果設定也記住）；圖片清單不在 store 裡 */
const useSettings = createToolStore<Settings>(TOOL_ID, DEFAULT_SETTINGS, { version: 1 });
/**
 * 臉部對齊（2026-12-09）的設定：裁切方式、輸出尺寸、各尺寸的導引、空白處、滾輪；
 * 另一個鍵（`trpg-toolkit:ccfolia-cropper:face:preview`），不動上面的設定（沒用臉部對齊時逐位元組不變）。
 */
const useFace = createPreviewStore<FaceSettings>(`${TOOL_ID}:face`, DEFAULT_FACE_SETTINGS);

interface Item extends Slot {
  id: string;
  name: string;
  file: File;
  bitmap: ImageBitmap;
  figure: Figure;
  /** 臉部對齊：臉在原圖的哪裡（null＝還沒對齊，整張放進框） */
  face: FaceMark | null;
}

/** 下載當下的臉部對齊設定 */
interface FaceSnapshot {
  out: Size;
  guide: FaceGuide;
  background: string | null;
}

/** 臉部對齊的一張輸出要交給 Worker 的資料（原圖要讀的那一塊；像素在 Worker 裡讀） */
function faceRequestOf(it: Item, snap: FaceSnapshot, effects: EffectParams | null): FaceRequest {
  const view = viewOf(it.face, it.figure, snap.guide, snap.out);
  const plan = facePlan(it.figure, snap.out, view);
  const win = plan
    ? lanczosWindow(it.figure.width, it.figure.height, plan.dw, plan.dh, plan.box)
    : null;
  const ok = !!win && win.width > 0 && win.height > 0;
  return {
    window: ok ? win : null,
    fullWidth: it.figure.width,
    fullHeight: it.figure.height,
    plan: ok ? plan : null,
    width: snap.out.width,
    height: snap.out.height,
    effects,
    background: snap.background ? hexRgb(snap.background) : null,
  };
}

interface Status {
  tone: NoticeTone;
  text: string;
  detail?: string;
}

/** 選檔視窗的類型（實際收不收由檔頭判斷） */
const ACCEPT = 'image/png,image/webp,.png,.webp';
/** 從別的部分帶原圖過來時收的類型 */
const CARRY_TYPES = /^image\/(png|webp)$/;
/** 沒有圖時預覽區的大小 */
const EMPTY_STAGE = { width: 800, height: 600 };
/** 批次下載每張的間隔 */
const BATCH_INTERVAL_MS = 200;
/**
 * 預覽區的版面：≥ 1280 px 時預覽在左（跨兩列）、右側一欄由上而下是「載入＋清單」與「輸出＋下載＋狀態」。
 * 預覽的最高高度＝預覽欄的高度（100dvh − 5rem − 切換列約 1.5rem）扣掉 Stage 的工具列與邊框（約 3rem）。
 */
const PREVIEW_GRID =
  'flex flex-col gap-3 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(15rem,20rem)] xl:grid-rows-[auto_1fr] xl:items-start xl:gap-x-4 xl:[--stage-max-h:calc(100dvh-9.5rem)]';

let seq = 0;
const nextId = () => `img-${++seq}`;

const geometryOf = (it: Item, s: Pick<Settings, 'aspect' | 'range'>): CropGeometry =>
  cropGeometry(it.figure, {
    aspect: s.aspect,
    range: s.range,
    anchor: it.anchor,
    offset: it.offset,
  });

function Usage() {
  return (
    <>
      <p>{S.usageIntro}</p>
      <ol className="mt-2">
        {S.usageSteps.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
      <p className="mt-2 font-semibold">{S.usageNotesTitle}</p>
      <ul>
        {S.usageNotes.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </>
  );
}

export function App() {
  const stored = useSettings((st) => st.data);
  const s = useMemo(() => sanitizeSettings(stored), [stored]);
  const patch = useSettings((st) => st.patch);
  const storedFace = useFace((st) => st.data);
  const fs = useMemo(() => sanitizeFaceSettings(storedFace), [storedFace]);
  const patchFaceStore = useFace((st) => st.patch);
  const faceMode = fs.mode === 'face';

  /* 圖片清單與目前這張（不存檔） */
  const [items, setItemsState] = useState<Item[]>([]);
  const [index, setIndexState] = useState(0);
  const itemsRef = useRef(items);
  const indexRef = useRef(index);
  const setItems = (next: Item[]) => {
    itemsRef.current = next;
    setItemsState(next);
  };
  const setIndex = (i: number) => {
    indexRef.current = i;
    setIndexState(i);
  };
  const [applyAll, setApplyAll] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<StagePan>({ x: 0, y: 0 });
  const [status, setStatus] = useState<Status | null>(null);
  const [saving, setSaving] = useState(false);
  const [batching, setBatching] = useState(false);
  const batchAbort = useRef<AbortController | null>(null);
  /** 每次載入加一：還在讀檔的舊一批看到不同就放棄 */
  const loadGen = useRef(0);

  const current = items[index] ?? null;
  const geo = current ? geometryOf(current, s) : null;
  const params = effectParams(s);

  /* 臉部對齊：輸出尺寸、導引、預覽的版面、目前這張的位置 */
  const outSize = outputSize(fs);
  const guide = guideOf(fs);
  const faceLayout = faceStageLayout(outSize);
  const faceView = current ? viewOf(current.face, current.figure, guide, outSize) : null;
  const faceBackground = fs.transparent ? null : fs.background;
  /** 「標出臉的位置」：first＝已經點了頭頂（原圖 px） */
  const [marking, setMarking] = useState<{ first: { x: number; y: number } | null } | null>(null);
  /** 選單上顯示的基準：目前這張自己的；沒有圖時是最後一次選的 */
  const menuAnchor: Anchor = current?.anchor ?? s.anchor;

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  /* 圖片不在卸載時釋放：切到別的部分再回來，畫面還留著（ToolParts）；關掉頁面就跟著沒了 */

  /* ---------- 效果預覽（Worker 計算，只算最新一筆） ---------- */

  const runner = useMemo(() => createEffectsRunner(), []);
  useEffect(() => () => runner.dispose(), [runner]);
  const queue = useMemo(() => latestQueue(), []);
  const [fx, setFx] = useState<(EffectLayer & { itemId: string; key: string }) | null>(null);
  const fxRef = useRef(fx);
  fxRef.current = fx;
  const wantKey =
    !faceMode && current && geo && params
      ? `${current.id}|${geo.x},${geo.y},${geo.width},${geo.height}|${effectKey(params)}`
      : null;

  // biome-ignore lint/correctness/useExhaustiveDependencies: wantKey 已包含目前這張、裁切範圍與效果參數
  useEffect(() => {
    if (!wantKey || !current || !geo || !params) return;
    if (fxRef.current?.key === wantKey) return;
    const item = current;
    const rect = { x: geo.x, y: geo.y, width: geo.width, height: geo.height };
    const p = params;
    const key = wantKey;
    queue(async () => {
      /* 輪到時這張已經不在清單裡（重新載入）就不算 */
      if (!itemsRef.current.some((it) => it.id === item.id)) return;
      const out = await runner.apply(cropRgba(item.bitmap, rect), p);
      if (!itemsRef.current.some((it) => it.id === item.id)) return;
      setFx({ itemId: item.id, key, rect, canvas: rgbaToCanvas(out) });
    });
  }, [wantKey]);

  /* 臉部對齊的效果預覽：整張輸出（縮放＋效果＋空白處）在 Worker 算，算好之前框裡先畫沒有效果的樣子 */
  const [faceFx, setFaceFx] = useState<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const faceFxRef = useRef(faceFx);
  faceFxRef.current = faceFx;
  const faceKey =
    faceMode && current && faceView && params
      ? `${current.id}|${outSize.width}x${outSize.height}|${faceView.scale},${faceView.cx},${faceView.cy}|${faceBackground}|${effectKey(params)}`
      : null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: faceKey 已包含目前這張、位置、尺寸、空白處與效果參數
  useEffect(() => {
    if (!faceKey || !current || !params) return;
    if (faceFxRef.current?.key === faceKey) return;
    const item = current;
    const snap: FaceSnapshot = { out: outSize, guide, background: faceBackground };
    const p = params;
    const key = faceKey;
    queue(async () => {
      if (!itemsRef.current.some((it) => it.id === item.id)) return;
      const out = await runner.face(item.bitmap, faceRequestOf(item, snap, p));
      if (!itemsRef.current.some((it) => it.id === item.id)) return;
      setFaceFx({ key, canvas: rgbaToCanvas(out) });
    });
  }, [faceKey]);
  const faceFxState = !faceKey ? 'off' : faceFx?.key === faceKey ? 'ready' : 'pending';

  /* ---------- 預覽畫布 ---------- */

  const canvas = useRef<HTMLCanvasElement>(null);
  const stageW =
    current && geo ? Math.max(current.figure.width, geo.x + geo.width) : EMPTY_STAGE.width;
  const stageH = current ? current.figure.height : EMPTY_STAGE.height;
  const fxShown = current && params && fx && fx.itemId === current.id ? fx : null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 依畫面上用到的值重畫
  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c) return;
    drawPreview(c, current?.bitmap ?? null, geo, fxShown);
  }, [current, geo?.x, geo?.y, geo?.width, geo?.height, fxShown, stageW, stageH, faceMode]);

  /* ---------- 載入（F01～F05） ---------- */

  /* 解碼、換上清單的這段登記在 pageImageSaves：下載前會等它（2026-12-10） */
  const load = (files: File[], pasted: boolean) => pageImageSaves().track(loadNow(files, pasted));
  const loadNow = async (files: File[], pasted: boolean) => {
    const checked = pasted
      ? files
      : (
          await Promise.all(
            files.map(async (file) => ({
              file,
              ok:
                sourceKind(detectImageType(await readAsBytes(file.slice(0, 64))), file.type) !==
                null,
            })),
          )
        )
          .filter((c) => c.ok)
          .map((c) => c.file);
    if (!checked.length) {
      /* 全部不合格：錯誤訊息，清單不變（其他類型的檔案混在裡面時靜默略過） */
      setStatus({ tone: 'danger', text: S.typeError });
      return;
    }
    const my = ++loadGen.current;
    const loaded: Item[] = [];
    const failed: string[] = [];
    const drop = () => {
      for (const it of loaded) it.bitmap.close();
    };
    for (let i = 0; i < checked.length; i++) {
      setStatus({ tone: 'progress', text: S.reading(i + 1, checked.length) });
      const file = checked[i];
      try {
        const { bitmap, figure } = await decodeImage(file);
        if (loadGen.current !== my) {
          bitmap.close();
          return drop();
        }
        loaded.push({
          id: nextId(),
          name: file.name,
          file,
          bitmap,
          figure,
          anchor: 'head',
          offset: 0,
          face: null,
        });
      } catch {
        if (loadGen.current !== my) return drop();
        failed.push(file.name);
      }
    }
    if (loadGen.current !== my) return drop();
    if (!loaded.length) {
      /* 全部讀不到：指出檔名，清單不變（主控裁定：畫面與下載內容保持一致） */
      setStatus({ tone: 'danger', text: S.readFailed(failed) });
      return;
    }
    /* 載入會取代整個清單；每張以目前選單上的基準當作自己的基準 */
    const anchor =
      itemsRef.current[indexRef.current]?.anchor ??
      sanitizeSettings(useSettings.getState().data).anchor;
    batchAbort.current?.abort();
    const old = itemsRef.current;
    setItems(loaded.map((it) => ({ ...it, anchor })));
    shareImages(loaded.map((it) => it.file));
    setIndex(0);
    resetView();
    setFx(null);
    setFaceFx(null);
    setMarking(null);
    setTimeout(() => {
      for (const it of old) it.bitmap.close();
    }, 0);
    setStatus(
      failed.length
        ? { tone: 'warning', text: S.loadedWithErrors(loaded.length, failed) }
        : pasted
          ? { tone: 'success', text: S.pasted(loaded[0].name) }
          : { tone: 'success', text: S.loaded(loaded.length) },
    );
  };
  const loadRef = useRef(load);
  loadRef.current = load;
  useCarriedImages(
    TOOL_ID,
    CARRY_TYPES,
    () => !itemsRef.current.length,
    (files) => void load(files, false),
  );

  /* 貼上（F03）：剪貼簿裡第一個圖片項目，PNG、JPEG 都收；焦點在表單控制項時不作用（F39） */
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (isFormControlTarget(e.target) || isFormControlTarget(document.activeElement)) return;
      if (e.target instanceof Element && e.target.closest('[role="dialog"],[role="alertdialog"]'))
        return;
      const entry = Array.from(e.clipboardData?.items ?? []).find(
        (it) => it.kind === 'file' && it.type.startsWith('image/'),
      );
      const blob = entry?.getAsFile();
      if (!blob) return;
      e.preventDefault();
      const file = new File([blob], clipboardFileName(new Date()), {
        type: blob.type || 'image/png',
      });
      void loadRef.current([file], true);
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, []);

  /* ---------- 清單瀏覽（F06、F07） ---------- */

  const go = (dir: -1 | 1) => {
    const n = itemsRef.current.length;
    const i = indexRef.current + dir;
    if (i < 0 || i >= n) return;
    setIndex(i);
    resetView();
    setMarking(null);
  };

  /* ---------- 裁切框（F08～F20） ---------- */

  const updateCurrent = (fn: (list: readonly Item[], i: number) => Item[]) => {
    if (!itemsRef.current.length) return;
    setItems(fn(itemsRef.current, indexRef.current));
  };

  const setAspect = (aspect: Aspect) => {
    if (aspect === s.aspect) return;
    patch({ aspect });
    updateCurrent(resetOffset);
  };
  const setRange = (range: number) => patch({ range: clampRange(range) });
  const setAnchor = (anchor: Anchor) => {
    patch({ anchor });
    updateCurrent((list, i) => chooseAnchor(list, i, anchor, applyAll));
  };
  const toggleApplyAll = (on: boolean) => {
    setApplyAll(on);
    if (on) updateCurrent((list) => syncAnchors(list, menuAnchor));
  };
  const backToBase = () => updateCurrent(resetOffset);

  /** 拖曳開始時的框（位移以「起點＋移動量」換算，按下不動不會跳） */
  const dragStart = useRef<{ x: number; offset: number } | null>(null);
  const onFrameMove = (rect: { x: number }, phase: 'start' | 'move' | 'end') => {
    if (!current || !geo) return;
    if (phase === 'start') {
      dragStart.current = { x: geo.x, offset: current.offset };
      return;
    }
    if (phase === 'end') {
      dragStart.current = null;
      return;
    }
    const start = dragStart.current;
    if (!start) return;
    /* 回到起點時還原原本的位移（不因四捨五入差半格） */
    const offset = rect.x === start.x ? start.offset : offsetFor(geo, rect.x);
    if (offset === current.offset) return;
    updateCurrent((list, i) => list.map((it, k) => (k === i ? { ...it, offset } : it)));
  };

  /* ---------- 臉部對齊（規格 1.7：F44～F62） ---------- */

  const patchFace = (partial: Partial<FaceSettings>) => patchFaceStore({ ...fs, ...partial });
  const setMode = (mode: CropMode) => {
    if (mode === fs.mode) return;
    setMarking(null);
    patchFace({ mode });
  };
  const setCurrentFace = (face: FaceMark | null) =>
    updateCurrent((list, i) => list.map((it, k) => (k === i ? { ...it, face } : it)));
  /** 圖在框裡的位置改了（拖曳、縮放、方向鍵）：記成這張的臉的位置 */
  const onFaceView = (view: FaceView) => setCurrentFace(faceFromView(view, guide, outSize));
  const zoomFace = (scale: number) => {
    if (!faceView) return;
    onFaceView(zoomViewAt(faceView, scale, outSize, outSize.width / 2, outSize.height / 2));
  };
  const fitWhole = () => {
    setMarking(null);
    if (itemsRef.current[indexRef.current]?.face) setCurrentFace(null);
  };
  const setGuide = (key: keyof FaceGuide, value: number) =>
    patchFace({ guides: { ...fs.guides, [fs.preset]: setGuideValue(guide, key, value) } });
  const resetGuide = () => {
    const { [fs.preset]: _drop, ...rest } = fs.guides;
    patchFace({ guides: rest });
  };
  const toggleMarking = () => {
    if (marking) {
      setMarking(null);
      setStatus({ tone: 'info', text: S.markCanceled });
    } else if (current) setMarking({ first: null });
  };
  const onMarkPoint = (pt: { x: number; y: number }) => {
    if (!marking) return;
    if (!marking.first) {
      setMarking({ first: pt });
      return;
    }
    const mark = markFromPoints(marking.first, pt);
    if (!mark) {
      setStatus({ tone: 'warning', text: S.markTooClose });
      return;
    }
    setCurrentFace(mark);
    setMarking(null);
    setStatus({ tone: 'success', text: S.marked });
  };
  /* Esc 取消標出 */
  useEffect(() => {
    if (!marking) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (e.target instanceof Element && e.target.closest('[role="dialog"],[role="alertdialog"]'))
        return;
      e.preventDefault();
      setMarking(null);
      setStatus({ tone: 'info', text: S.markCanceled });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [marking]);
  const sameSize = (a: Item, b: Item) =>
    a.figure.width === b.figure.width && a.figure.height === b.figure.height;
  const canApplySameSize = current
    ? items.some((it) => it.id !== current.id && sameSize(it, current))
    : false;
  const applySameSize = () => {
    const cur = itemsRef.current[indexRef.current];
    if (!cur?.face) return;
    let count = 0;
    setItems(
      itemsRef.current.map((it) => {
        if (it.id === cur.id || !sameSize(it, cur)) return it;
        count++;
        return { ...it, face: cur.face };
      }),
    );
    setStatus({ tone: count ? 'success' : 'info', text: S.appliedSameSize(count) });
  };
  const faceSnapshot = (): FaceSnapshot => ({
    out: outSize,
    guide,
    background: faceBackground,
  });

  /* ---------- 下載（F35～F38） ---------- */

  const renderBlob = async (it: Item, g: CropGeometry, p: EffectParams | null) => {
    const bytes = await runner.encode(cropRgba(it.bitmap, g), p);
    return new Blob([bytes], { type: 'image/png' });
  };
  /** 臉部對齊的下載（F58） */
  const renderFaceBlob = async (it: Item, snap: FaceSnapshot, p: EffectParams | null) => {
    const bytes = await runner.faceEncode(it.bitmap, faceRequestOf(it, snap, p));
    return new Blob([bytes], { type: 'image/png' });
  };

  /** 下載目前這張；成功時回傳 true */
  const downloadCurrent = async (): Promise<boolean> => {
    const it = itemsRef.current[indexRef.current];
    if (!it || batching || saving) return false;
    const name = outputFileName(it.name);
    setSaving(true);
    try {
      downloadBlob(
        faceMode
          ? await renderFaceBlob(it, faceSnapshot(), params)
          : await renderBlob(it, geometryOf(it, s), params),
        name,
      );
      setStatus({ tone: 'success', text: S.downloaded(name) });
      return true;
    } catch {
      setStatus({ tone: 'danger', text: S.downloadError });
      return false;
    } finally {
      setSaving(false);
    }
  };
  /* 剛選的圖還在解碼時先等它換上，再下載新的那一張（2026-12-10） */
  const [downloadCurrentNow] = useAfterImageSaves(downloadCurrent);
  const downloadRef = useRef(downloadCurrentNow);
  downloadRef.current = downloadCurrentNow;

  /** 臉部對齊：下載並到下一張（F59） */
  const downloadAndNext = async () => {
    if (!(await downloadCurrentNow())) return;
    if (indexRef.current < itemsRef.current.length - 1) go(1);
  };

  const downloadAll = async () => {
    const list = itemsRef.current;
    if (list.length < 2 || batching) return;
    const snapshot = { aspect: s.aspect, range: s.range };
    const faceSnap = faceMode ? faceSnapshot() : null;
    const notAligned = faceSnap ? list.filter((it) => !it.face).length : 0;
    const p = params;
    const ac = new AbortController();
    batchAbort.current = ac;
    setBatching(true);
    try {
      await downloadSequentially(
        list.map((it) => ({
          name: outputFileName(it.name),
          blob: () =>
            faceSnap
              ? renderFaceBlob(it, faceSnap, p)
              : renderBlob(it, geometryOf(it, snapshot), p),
        })),
        {
          intervalMs: BATCH_INTERVAL_MS,
          signal: ac.signal,
          onProgress: (i, n) =>
            setStatus({
              tone: 'progress',
              text: S.downloading(i + 1, n),
              detail: S.downloadingHint,
            }),
        },
      );
      setStatus(
        faceSnap
          ? {
              tone: notAligned ? 'warning' : 'success',
              text: S.downloadedAllFace(list.length, notAligned),
            }
          : { tone: 'success', text: S.downloadedAll(list.length) },
      );
    } catch {
      /* 重新載入而取消時不顯示錯誤（狀態已換成載入的結果） */
      if (!ac.signal.aborted) setStatus({ tone: 'danger', text: S.downloadError });
    } finally {
      if (batchAbort.current === ac) {
        batchAbort.current = null;
        setBatching(false);
      }
    }
  };
  const [downloadAllNow] = useAfterImageSaves(downloadAll);

  /** 裁好的全部交給下一步 */
  const handOver = async (to: Step) => {
    const list = itemsRef.current;
    if (!list.length || batching || saving) return;
    const faceSnap = faceMode ? faceSnapshot() : null;
    setBatching(true);
    try {
      const files: File[] = [];
      for (const [i, it] of list.entries()) {
        setStatus({ tone: 'progress', text: S.handingOver(i + 1, list.length) });
        const blob = faceSnap
          ? await renderFaceBlob(it, faceSnap, params)
          : await renderBlob(it, geometryOf(it, s), params);
        files.push(new File([blob], `${baseName(it.name)}.png`, { type: 'image/png' }));
      }
      setStatus({ tone: 'success', text: S.handedOver(list.length) });
      giveImages(to, files);
    } catch {
      setStatus({ tone: 'danger', text: S.downloadError });
    } finally {
      setBatching(false);
    }
  };

  /* Ctrl／⌘＋S：擋掉瀏覽器的另存網頁；焦點在表單控制項時不作用（F39） */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || !matchCombo(e, 'mod+s')) return;
      if (isFormControlTarget(e.target)) return;
      if (e.target instanceof Element && e.target.closest('[role="dialog"],[role="alertdialog"]'))
        return;
      e.preventDefault();
      if (!e.repeat) void downloadRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ---------- 快捷鍵（F07、F10、F20、F24；帶 Ctrl／⌘／Alt 時不觸發） ---------- */

  /* 臉部對齊時 [ ／ ] 是圖的縮放、C 是整張放進框（F60） */
  const shortcuts: Shortcut[] = [
    { keys: ['a', 'shift+a'], label: S.prev, group: S.keysImages, handler: () => go(-1) },
    { keys: ['d', 'shift+d'], label: S.next, group: S.keysImages, handler: () => go(1) },
    { keys: 'mod+v', label: S.keyPaste, group: S.keysImages },
    faceMode
      ? {
          keys: '[',
          label: S.keyZoomOut,
          group: S.keysFrame,
          handler: () => faceView && zoomFace(faceView.scale / 1.1),
        }
      : {
          keys: '[',
          label: S.keyRangeDown,
          group: S.keysFrame,
          handler: () => setRange(s.range - RANGE.keyStep),
        },
    faceMode
      ? {
          keys: ']',
          label: S.keyZoomIn,
          group: S.keysFrame,
          handler: () => faceView && zoomFace(faceView.scale * 1.1),
        }
      : {
          keys: ']',
          label: S.keyRangeUp,
          group: S.keysFrame,
          handler: () => setRange(s.range + RANGE.keyStep),
        },
    faceMode
      ? { keys: ['c', 'shift+c'], label: S.fitWhole, group: S.keysFrame, handler: fitWhole }
      : { keys: ['c', 'shift+c'], label: S.resetOffset, group: S.keysFrame, handler: backToBase },
    { keys: ['r', 'shift+r'], label: S.resetView, group: S.keysView, handler: resetView },
    { keys: 'mod+s', label: S.download, group: S.keysDownload },
  ];

  /* ---------- 版面 ---------- */

  const usage = <Usage />;
  const n = items.length;
  const style = s.effectStyle;

  const settings = (
    <>
      <Section title={S.sectionMode} fixed description={S.modeHints[fs.mode]}>
        <Segmented<CropMode>
          aria-label={S.sectionMode}
          value={fs.mode}
          onValueChange={setMode}
          fullWidth
          options={CROP_MODES.map((m) => ({ value: m, label: S.modeLabels[m] }))}
        />
      </Section>
      {faceMode ? (
        <FacePanel
          settings={fs}
          guide={guide}
          view={faceView}
          onSettings={patchFace}
          onGuide={setGuide}
          onGuideReset={resetGuide}
          onScale={zoomFace}
        />
      ) : (
        <Section title={S.sectionFrame} fixed>
          <Field label={S.aspect} hint={S.aspectHint}>
            <Segmented<Aspect>
              value={s.aspect}
              onValueChange={setAspect}
              fullWidth
              options={ASPECTS.map((a) => ({ value: a, label: S.aspectLabels[a] }))}
            />
          </Field>
          <Field label={S.range} hint={S.rangeHint}>
            <Slider
              value={s.range}
              onChange={setRange}
              min={RANGE.min}
              max={RANGE.max}
              step={RANGE.step}
              unit="%"
            />
          </Field>
          <Field label={S.anchor} hint={`${S.anchorDescriptions[menuAnchor]}${S.anchorHint}`}>
            <Select<Anchor>
              value={menuAnchor}
              onValueChange={setAnchor}
              options={ANCHORS.map((a) => ({
                value: a,
                label: S.anchorLabels[a],
                description: S.anchorDescriptions[a],
              }))}
            />
          </Field>
          <Field label={S.applyAll} hint={S.applyAllHint} layout="inline">
            <Checkbox checked={applyAll} onCheckedChange={toggleApplyAll} />
          </Field>
        </Section>
      )}
      <Section title={S.sectionEffect} fixed>
        <Field label={S.effectOn} hint={S.effectOnHint} layout="inline">
          <Toggle checked={s.effectOn} onCheckedChange={(effectOn) => patch({ effectOn })} />
        </Field>
        <Field label={S.effectStyle} hint={S.effectStyleHints[style]}>
          <Segmented<EffectStyle>
            value={style}
            onValueChange={(effectStyle) => patch({ effectStyle })}
            fullWidth
            options={EFFECT_STYLES.map((v) => ({ value: v, label: S.effectStyleLabels[v] }))}
          />
        </Field>
        <Field label={S.effectColor}>
          <ColorField value={s.effectColor} onChange={(effectColor) => patch({ effectColor })} />
        </Field>
        <Field label={S.effectWidth}>
          <Slider
            value={s.effectWidth}
            onChange={(effectWidth) => patch({ effectWidth })}
            min={EFFECT_RANGE.width.min}
            max={EFFECT_RANGE.width.max}
            unit="px"
          />
        </Field>
        <Field label={S.effectBlur} hidden={style === 'stroke'}>
          <Slider
            value={s.effectBlur}
            onChange={(effectBlur) => patch({ effectBlur })}
            min={EFFECT_RANGE.blur.min}
            max={EFFECT_RANGE.blur.max}
            unit="px"
          />
        </Field>
        <Field label={S.effectOffset} hint={S.effectOffsetHint} hidden={style !== 'shadow'}>
          <Slider
            value={s.effectOffset}
            onChange={(effectOffset) => patch({ effectOffset })}
            min={EFFECT_RANGE.offset.min}
            max={EFFECT_RANGE.offset.max}
            unit="px"
          />
        </Field>
        <Field label={S.effectOpacity}>
          <Slider
            value={s.effectOpacity}
            onChange={(effectOpacity) => patch({ effectOpacity })}
            min={EFFECT_RANGE.opacity.min}
            max={EFFECT_RANGE.opacity.max}
            unit="%"
          />
        </Field>
      </Section>
      <UsageSection>{usage}</UsageSection>
      <p className="m-0 px-1 text-xs text-muted">{S.disclaimer}</p>
    </>
  );

  const fxState = !params || !current ? 'off' : fx?.key === wantKey ? 'ready' : 'pending';
  const enlargedPct =
    faceMode && faceView && faceView.scale > 1 + 1e-9 ? Math.round(faceView.scale * 100) : 0;

  /*
   * 版面：窄畫面由上而下（載入、清單、預覽、下載）；≥ 1280 px 時預覽在左、其他控制項排在右側一欄，
   * 預覽的高度放到畫面能容納的最高（對等驗證後的追加裁定：1440 × 900 時顯示比例不小於 0.6），微調時拖得比較準。
   */
  const preview = (
    <div className={PREVIEW_GRID}>
      <div className="flex min-w-0 flex-col gap-3 xl:col-start-2 xl:row-start-1">
        <FileDrop
          multiple
          compact
          /* 右側一欄較窄：改成直式（圖示、說明、按鈕上下排） */
          className="xl:flex-col xl:items-center xl:gap-2 xl:py-4 xl:text-center"
          accept={ACCEPT}
          filterByAccept={false}
          paste="off"
          icon={<ImagePlus />}
          label={S.dropLabel}
          buttonLabel={S.dropButton}
          hint={S.dropHint}
          onFiles={(files) => void load(files, false)}
        />
        <div className="flex min-w-0 items-center gap-1.5">
          <IconButton
            label={S.prev}
            icon={<ChevronLeft />}
            variant="secondary"
            aria-keyshortcuts="A"
            disabled={index <= 0 || !n}
            onClick={() => go(-1)}
          />
          <output
            className="min-w-12 text-center text-sm tabular-nums"
            aria-label={S.counterLabel(n ? index + 1 : 0, n)}
            data-testid="counter"
          >
            {S.counter(n ? index + 1 : 0, n)}
          </output>
          <IconButton
            label={S.next}
            icon={<ChevronRight />}
            variant="secondary"
            aria-keyshortcuts="D"
            disabled={index >= n - 1 || !n}
            onClick={() => go(1)}
          />
          {current ? (
            <span
              className="ml-1 min-w-0 flex-1 truncate text-sm text-muted"
              title={current.name}
              data-testid="file-name"
            >
              {current.name}
            </span>
          ) : null}
        </div>
      </div>
      <div className="relative min-w-0 xl:col-start-1 xl:row-span-2 xl:row-start-1">
        <Stage
          width={faceMode ? faceLayout.width : stageW}
          height={faceMode ? faceLayout.height : stageH}
          aria-label={S.stageLabel}
          /* 工作台；≥ 1280 px 時上下的桌面只留 12 px（左右照舊），預覽的顯示比例和以前相同（規格 7.1「預覽區的大小」；介面質感 D91） */
          viewportClassName="xl:py-3"
          /* 臉部對齊時拖曳與滾輪是移動、縮放圖（FacePreview）；Ctrl＋滾輪與工具列才是預覽本身的縮放 */
          dragPan={!faceMode}
          wheelZoom={faceMode ? 'ctrl' : 'plain'}
          zoomBase="fit"
          zoomRange={[0.2, 5]}
          wheelFactors={[1.1, 0.9]}
          zoom={zoom}
          onZoomChange={(z) => setZoom(z === 'fit' ? 1 : z)}
          pan={pan}
          onPanChange={setPan}
          backgrounds={['checker', 'dark', 'light', 'color']}
          toolbarExtra={
            <Button
              size="sm"
              variant="ghost"
              icon={<RotateCcw />}
              aria-keyshortcuts="R"
              onClick={resetView}
            >
              {S.resetView}
            </Button>
          }
        >
          {faceMode ? (
            <FacePreview
              out={outSize}
              layout={faceLayout}
              image={current?.bitmap ?? null}
              view={faceView}
              guide={guide}
              background={faceBackground}
              result={faceFx && faceFx.key === faceKey ? faceFx.canvas : null}
              fxState={faceFxState}
              wheelAtCursor={fs.wheelAtCursor}
              marking={current ? marking : null}
              aligned={!!current?.face}
              onView={onFaceView}
              onMarkPoint={onMarkPoint}
            />
          ) : (
            <>
              <canvas
                ref={canvas}
                width={stageW}
                height={stageH}
                className="block size-full"
                data-testid="preview-canvas"
                data-fx={fxState}
              />
              {current && geo ? (
                <CropFrame
                  width={stageW}
                  height={stageH}
                  rect={{ x: geo.x, y: geo.y, width: geo.width, height: geo.height }}
                  label={S.frameLabel}
                  aria-label={S.frameAria}
                  onMove={onFrameMove}
                />
              ) : null}
            </>
          )}
        </Stage>
        {!current ? (
          <p className="pointer-events-none absolute inset-x-4 top-1/2 m-0 -translate-y-1/2 pt-8 text-center text-sm text-muted">
            {faceMode ? S.faceEmpty : S.empty}
          </p>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-3 xl:col-start-2 xl:row-start-2">
        {current && faceMode ? (
          <p className="m-0 flex flex-wrap gap-x-3 text-xs text-muted tabular-nums">
            <span data-testid="output-size">{S.outputInfo(outSize.width, outSize.height)}</span>
            <span className="min-w-0 truncate" data-testid="output-name">
              {outputFileName(current.name)}
            </span>
            <span data-testid="face-state">{current.face ? S.faceAligned : S.faceNotAligned}</span>
          </p>
        ) : current && geo ? (
          <p className="m-0 flex flex-wrap gap-x-3 text-xs text-muted tabular-nums">
            <span data-testid="output-size">{S.outputInfo(geo.width, geo.height)}</span>
            <span className="min-w-0 truncate" data-testid="output-name">
              {outputFileName(current.name)}
            </span>
          </p>
        ) : null}
        {enlargedPct ? (
          <Notice tone="warning">
            <span data-testid="enlarge-warning">{S.enlarged(enlargedPct)}</span>
          </Notice>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            icon={<Download />}
            aria-keyshortcuts="Control+S"
            loading={saving}
            disabled={!current || batching}
            onClick={() => void downloadCurrentNow()}
          >
            {S.download}
          </Button>
          {faceMode ? (
            <Button
              icon={<StepForward />}
              disabled={!current || batching || saving || index >= n - 1}
              onClick={() => void downloadAndNext()}
            >
              {S.downloadNext}
            </Button>
          ) : null}
          <Button
            icon={<Files />}
            disabled={n < 2 || batching || saving}
            onClick={() => void downloadAllNow()}
          >
            {batching ? S.downloadAllBusy : S.downloadAll}
          </Button>
          {faceMode ? null : (
            <Button
              variant="ghost"
              icon={<Crosshair />}
              aria-keyshortcuts="C"
              disabled={!current}
              onClick={backToBase}
            >
              {S.resetOffset}
            </Button>
          )}
        </div>
        {faceMode ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              icon={marking ? <X /> : <ScanFace />}
              aria-pressed={!!marking}
              disabled={!current}
              onClick={toggleMarking}
            >
              {marking ? S.markCancel : S.markFace}
            </Button>
            <Button
              variant="ghost"
              icon={<Maximize />}
              aria-keyshortcuts="C"
              title={S.fitWholeHint}
              disabled={!current?.face}
              onClick={fitWhole}
            >
              {S.fitWhole}
            </Button>
            <Button
              variant="ghost"
              icon={<Copy />}
              title={S.applySameSizeHint}
              disabled={!current?.face || !canApplySameSize}
              onClick={applySameSize}
            >
              {S.applySameSize}
            </Button>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            icon={<ArrowRight />}
            disabled={!current || batching || saving}
            onClick={() => void handOver('variant-manager')}
          >
            {S.toNaming}
          </Button>
          <Button
            size="sm"
            icon={<ArrowRight />}
            disabled={!current || batching || saving}
            onClick={() => void handOver('portrait-size')}
          >
            {S.toSizing}
          </Button>
        </div>
        {faceMode && current && marking ? (
          <Notice tone="info">
            <span data-testid="mark-prompt">
              {marking.first ? S.markChinPrompt : S.markTopPrompt}
            </span>
          </Notice>
        ) : null}
        {status ? (
          <Notice tone={status.tone}>
            <span data-testid="status-text">{status.text}</span>
            {status.detail ? <span className="mt-0.5 block text-xs">{status.detail}</span> : null}
          </Notice>
        ) : null}
      </div>
    </div>
  );

  return (
    <ToolShell
      toolId={TOOL_ID}
      usage={usage}
      shortcuts={shortcuts}
      settings={settings}
      preview={preview}
    />
  );
}
