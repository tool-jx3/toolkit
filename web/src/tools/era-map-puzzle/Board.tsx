/**
 * 編輯用的預覽（規格 F40～F52）：A、B 兩張地圖（只顯示 A／B 或並排），拖曳地點牌（兩邊連動或各自移動）、
 * 靠近原位時吸附（Alt 暫停；拖曳中顯示原位的虛線框）、選取（兩張圖上同一組都標出來）、有問題的牌標紅框；
 * 縮放與平移用共用的 PanZoomViewport（滾輪、按鈕、0 符合畫面、空白鍵或中鍵或手形拖曳、兩指）。
 *
 * 牌以外的部分（底）每一邊快取成一張畫布（題目、字型、圖片、解析度不變時沿用），牌每一格直接畫。
 * 第三批：跨時代的記號每一格畫在牌的下面（跟著拖曳中的牌走）；老化（日曬、污漬、摺痕）另外快取成透明的一層蓋在牌上面；
 * 「UV 燈」開著時整張照 UV 版畫（匯出的 UV 版同一段程式）。
 */
import { Flashlight, Hand, Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import { type ReactNode, useCallback, useMemo, useRef } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { makeCanvas } from '@/core/image';
import type { PaperCache } from '@/core/paperAging';
import { Button, COARSE_POINTER, IconButton, Segmented, useMediaQuery } from '@/ui';
import {
  type PanZoomView,
  PanZoomViewport,
  type PanZoomViewportHandle,
  type ViewportDrag,
  type ViewportPointer,
} from '@/ui/PanZoomViewport';
import { placePin } from './actions';
import { drawCrossMarks } from './crossMarks';
import { drawFinishAging, finishAged } from './finish';
import { useFontTick } from './fonts';
import { mapAssets } from './images';
import {
  type Doc,
  docImageIds,
  MAP_BOX,
  type Pin,
  PLACE_INDEXES,
  SHEET_H,
  SHEET_W,
  SIDES,
  type Side,
  SNAP_RADIUS,
  SNAP_RADIUS_TOUCH,
  SNAP_RELEASE,
  sideLetter,
} from './model';
import {
  buildCards,
  type CardFace,
  cardSize,
  checkPuzzle,
  clampPin,
  fileCodeOf,
  homePin,
  pinsOf,
  readsOf,
  sheetPlay,
} from './puzzle';
import { type Ctx, drawCards, drawSheetBase, type MapBitmap } from './render';
import { patchView, type ShowMode, useDoc, useView, viewNow } from './store';
import { S } from './strings';
import { darkPaper, sheetColors } from './themes';
import { drawUvLight } from './uv';

/** 兩張地圖之間的間隔（整張圖的 px） */
const GAP = 80;
const offsetOf = (s: Side) => (s === 0 ? 0 : SHEET_W + GAP);
const DESK = '#34373e';
const ERROR = '#f87171';

function worldOf(show: ShowMode) {
  if (show === 'a') return { x: 0, y: 0, width: SHEET_W, height: SHEET_H };
  if (show === 'b') return { x: offsetOf(1), y: 0, width: SHEET_W, height: SHEET_H };
  return { x: 0, y: 0, width: SHEET_W * 2 + GAP, height: SHEET_H };
}

const sidesOf = (show: ShowMode): Side[] => (show === 'a' ? [0] : show === 'b' ? [1] : [0, 1]);

/** 縮放與換算（快捷鍵用） */
export const boardHandle: { current: PanZoomViewportHandle | null } = { current: null };

interface DragState {
  side: Side;
  place: number;
  pin: Pin;
  snapped: boolean;
}

/** 世界座標上的牌：哪一張圖、哪一個地點（畫在上面的優先） */
export function hitCard(
  d: Doc,
  show: ShowMode,
  wx: number,
  wy: number,
): { side: Side; place: number } | null {
  const [w, h] = cardSize(d);
  for (const s of sidesOf(show)) {
    const lx = wx - offsetOf(s);
    if (lx < 0 || lx > SHEET_W) continue;
    for (let i = PLACE_INDEXES.length - 1; i >= 0; i--) {
      const [u, v] = pinsOf(d, s)[i];
      const cx = MAP_BOX.x + MAP_BOX.w * u;
      const cy = MAP_BOX.y + MAP_BOX.h * v;
      if (Math.abs(lx - cx) <= w / 2 && Math.abs(wy - cy) <= h / 2) return { side: s, place: i };
    }
  }
  return null;
}

/** 底的解析度（每 1 px 畫幾 px）：依目前的倍率挑一級，縮放時不必每一格重畫 */
const baseResolution = (want: number) =>
  want <= 0.3 ? 0.25 : want <= 0.6 ? 0.5 : want <= 1.1 ? 1 : 1.5;

function roundBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function Board({ toolbarExtra }: { toolbarExtra?: ReactNode }) {
  const puzzle = useDoc((s) => s.data);
  const show = useView((s) => s.data.show);
  const selected = useView((s) => s.data.selected);
  const selSide = useView((s) => s.data.selSide);
  const hand = useView((s) => s.data.hand);
  const uv = useView((s) => s.data.uv);
  const tick = useFontTick((s) => s.tick);
  const coarse = useMediaQuery(COARSE_POINTER);
  const ids = useMemo(() => docImageIds(puzzle), [puzzle]);
  const { bitmaps } = useAssetBitmaps(mapAssets, ids);
  const vp = useRef<PanZoomViewportHandle>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<DragState | null>(null);
  const cache = useRef<{ key: string; canvas: HTMLCanvasElement | OffscreenCanvas | null }[]>([
    { key: '', canvas: null },
    { key: '', canvas: null },
  ]);
  /** 老化的那一層（透明；每一邊一張）與焦邊的快取 */
  const agingCache = useRef<{ key: string; canvas: HTMLCanvasElement | OffscreenCanvas | null }[]>([
    { key: '', canvas: null },
    { key: '', canvas: null },
  ]);
  const paperCache = useRef<PaperCache>(new Map());
  const code = useMemo(() => fileCodeOf(puzzle), [puzzle]);
  const cards = useMemo(() => buildCards(puzzle), [puzzle]);
  const check = useMemo(() => checkPuzzle(puzzle), [puzzle]);
  const world = useMemo(() => worldOf(show), [show]);

  const imageFor = useCallback(
    (s: Side): MapBitmap | null => {
      const im = puzzle.map.images[s];
      return im ? (bitmaps.get(im.id) ?? null) : null;
    },
    [puzzle.map.images, bitmaps],
  );

  const baseOf = useCallback(
    (s: Side, res: number) => {
      const image = imageFor(s);
      const key = JSON.stringify([
        sheetColors(puzzle, s),
        puzzle.eras[s],
        puzzle.title,
        code,
        puzzle.map.plan,
        puzzle.map.images[s]?.id ?? '',
        image ? 1 : 0,
        puzzle.map.tint,
        puzzle.paper.finish[s].texture,
        sheetPlay(puzzle, s),
        readsOf(puzzle, s),
        tick,
        res,
      ]);
      const slot = cache.current[s];
      if (slot.key === key && slot.canvas) return slot.canvas;
      const canvas =
        slot.canvas && slot.canvas.width === Math.round(SHEET_W * res)
          ? slot.canvas
          : makeCanvas(Math.round(SHEET_W * res), Math.round(SHEET_H * res));
      const ctx = canvas.getContext('2d') as Ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.scale(res, res);
      drawSheetBase(ctx, puzzle, s, image, code);
      cache.current[s] = { key, canvas };
      return canvas;
    },
    [puzzle, code, tick, imageFor],
  );

  const agingOf = useCallback(
    (s: Side, res: number) => {
      const f = puzzle.paper.finish[s];
      if (!finishAged(f)) return null;
      const key = JSON.stringify([f, res]);
      const slot = agingCache.current[s];
      if (slot.key === key && slot.canvas) return slot.canvas;
      const canvas =
        slot.canvas && slot.canvas.width === Math.round(SHEET_W * res)
          ? slot.canvas
          : makeCanvas(Math.round(SHEET_W * res), Math.round(SHEET_H * res));
      const ctx = canvas.getContext('2d') as Ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.scale(res, res);
      drawFinishAging(ctx, f, paperCache.current);
      agingCache.current[s] = { key, canvas };
      return canvas;
    },
    [puzzle],
  );

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: PanZoomView) => {
      const k = v.scale;
      const ratio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
      const res = baseResolution(k * ratio);
      ctx.fillStyle = DESK;
      ctx.fillRect(0, 0, v.width, v.height);
      const dr = drag.current;
      const rects: Record<string, number[]> = {};
      const accent =
        getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#8b7cf6';
      const [cw, ch] = cardSize(puzzle);
      for (const s of sidesOf(show)) {
        const o = v.toScreen(offsetOf(s), 0);
        const base = baseOf(s, res);
        ctx.drawImage(base, o.x, o.y, SHEET_W * k, SHEET_H * k);
        /* 拖曳中的牌：連動時兩邊一起動 */
        const at = (i: number): [number, number] | null => {
          if (!dr || dr.place !== i) return null;
          if (puzzle.pins.b && dr.side !== s) return null;
          return [MAP_BOX.x + MAP_BOX.w * dr.pin[0], MAP_BOX.y + MAP_BOX.h * dr.pin[1]];
        };
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.scale(k, k);
        drawCrossMarks(ctx, puzzle, s, darkPaper(puzzle, s), at);
        drawCards(ctx, puzzle, s, cards as [CardFace[], CardFace[]], at);
        ctx.restore();
        const aging = agingOf(s, res);
        if (aging) ctx.drawImage(aging, o.x, o.y, SHEET_W * k, SHEET_H * k);
        if (uv) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(o.x, o.y, SHEET_W * k, SHEET_H * k);
          ctx.clip();
          ctx.translate(o.x, o.y);
          ctx.scale(k, k);
          drawUvLight(ctx, puzzle, s, at);
          ctx.restore();
        }
        /* 原位的虛線框（拖曳中、吸附開著時） */
        if (dr && viewNow().snap && (!puzzle.pins.b || dr.side === s)) {
          const [hu, hv] = homePin(puzzle, s, dr.place);
          const hx = o.x + (MAP_BOX.x + MAP_BOX.w * hu - cw / 2) * k;
          const hy = o.y + (MAP_BOX.y + MAP_BOX.h * hv - ch / 2) * k;
          ctx.save();
          ctx.strokeStyle = dr.snapped ? accent : '#ffffffcc';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          roundBox(ctx, hx, hy, cw * k, ch * k, 6);
          ctx.stroke();
          ctx.restore();
        }
        /* 每張牌的螢幕位置、有問題的紅框、選取的框 */
        for (const i of PLACE_INDEXES) {
          const p = at(i) ?? [
            MAP_BOX.x + MAP_BOX.w * pinsOf(puzzle, s)[i][0],
            MAP_BOX.y + MAP_BOX.h * pinsOf(puzzle, s)[i][1],
          ];
          const x = o.x + (p[0] - cw / 2) * k;
          const y = o.y + (p[1] - ch / 2) * k;
          rects[`${sideLetter(s)}${i}`] = [x, y, cw * k, ch * k].map((n) => Math.round(n));
          if (check.badPins[s].has(i)) {
            ctx.save();
            ctx.strokeStyle = ERROR;
            ctx.lineWidth = 2.5;
            ctx.setLineDash([7, 4]);
            roundBox(ctx, x - 3, y - 3, cw * k + 6, ch * k + 6, 8);
            ctx.stroke();
            ctx.restore();
          }
          if (i === selected) {
            const main = !puzzle.pins.b || s === selSide;
            ctx.save();
            ctx.strokeStyle = accent;
            ctx.lineWidth = main ? 3 : 2;
            if (!main) ctx.setLineDash([4, 4]);
            roundBox(ctx, x - 5, y - 5, cw * k + 10, ch * k + 10, 9);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      if (wrap.current) {
        wrap.current.dataset.rects = JSON.stringify(rects);
        wrap.current.dataset.scale = String(Math.round(k * 1000) / 1000);
      }
    },
    [puzzle, show, cards, check, selected, selSide, baseOf, agingOf, uv],
  );

  const beginDrag = useCallback(
    (p: ViewportPointer): ViewportDrag | undefined => {
      wrap.current?.focus({ preventScroll: true });
      if (viewNow().hand) return undefined;
      const hit = hitCard(puzzle, show, p.wx, p.wy);
      if (!hit) return undefined;
      useDoc.endRepeat();
      patchView({ selected: hit.place, selSide: hit.side });
      const start = pinsOf(puzzle, hit.side)[hit.place];
      let snapped = false;
      return {
        cursor: 'grabbing',
        onMove: (q) => {
          if (!drag.current && Math.hypot(q.x - p.x, q.y - p.y) < 3) return;
          const v = vp.current?.getView();
          const k = v?.scale ?? 1;
          let pin = clampPin(puzzle, [
            start[0] + (q.wx - p.wx) / MAP_BOX.w,
            start[1] + (q.wy - p.wy) / MAP_BOX.h,
          ]);
          if (viewNow().snap && !q.altKey) {
            const home = homePin(puzzle, hit.side, hit.place);
            const dist = Math.hypot(
              (pin[0] - home[0]) * MAP_BOX.w * k,
              (pin[1] - home[1]) * MAP_BOX.h * k,
            );
            const radius =
              (q.pointerType === 'touch' ? SNAP_RADIUS_TOUCH : SNAP_RADIUS) +
              (snapped ? SNAP_RELEASE : 0);
            snapped = dist <= radius;
            if (snapped) pin = home;
          } else snapped = false;
          drag.current = { side: hit.side, place: hit.place, pin, snapped };
          if (wrap.current) wrap.current.dataset.snapped = snapped ? 'true' : 'false';
          vp.current?.redraw();
        },
        onEnd: () => {
          const dr = drag.current;
          drag.current = null;
          if (wrap.current) delete wrap.current.dataset.snapped;
          if (dr && (dr.pin[0] !== start[0] || dr.pin[1] !== start[1]))
            placePin(dr.side, dr.place, dr.pin);
          else vp.current?.redraw();
        },
        onCancel: () => {
          drag.current = null;
          if (wrap.current) delete wrap.current.dataset.snapped;
          vp.current?.redraw();
        },
      };
    },
    [puzzle, show],
  );

  const getCursor = useCallback(
    (p: ViewportPointer) => (!viewNow().hand && hitCard(puzzle, show, p.wx, p.wy) ? 'move' : null),
    [puzzle, show],
  );

  const getTooltip = useCallback(
    (p: ViewportPointer): ReactNode => {
      const hit = hitCard(puzzle, show, p.wx, p.wy);
      if (!hit) return null;
      const face = cards[hit.side][hit.place];
      return S.board.tooltip(
        sideLetter(hit.side),
        puzzle.rooms[hit.side][hit.place] || S.sheet.empty,
        face.digit,
        puzzle.rooms[hit.side][face.next] || S.sheet.empty,
      );
    },
    [puzzle, show, cards],
  );

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1">
        <Segmented<ShowMode>
          size="sm"
          aria-label={S.board.show}
          value={show}
          onValueChange={(v) => {
            patchView({ show: v });
            requestAnimationFrame(() => vp.current?.zoomTo(1));
          }}
          options={[
            { value: 'a', label: S.board.showA, ariaLabel: S.board.showAria.a },
            { value: 'b', label: S.board.showB, ariaLabel: S.board.showAria.b },
            { value: 'both', label: S.board.showBoth, ariaLabel: S.board.showAria.both },
          ]}
        />
        <span className="mx-1 h-5 w-px bg-border" aria-hidden />
        <IconButton
          size="sm"
          variant="ghost"
          label={S.board.zoomOut}
          icon={<ZoomOut />}
          onClick={() => vp.current?.zoomBy(1 / 1.25)}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label={S.board.zoomIn}
          icon={<ZoomIn />}
          onClick={() => vp.current?.zoomBy(1.25)}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label={S.board.fit}
          icon={<Maximize />}
          onClick={() => vp.current?.zoomTo(1)}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label={S.board.hand}
          icon={<Hand />}
          pressed={hand}
          onClick={() => patchView({ hand: !hand })}
          data-testid="hand-tool"
        />
        <Button
          size="sm"
          variant="ghost"
          icon={<Flashlight />}
          aria-pressed={uv}
          title={S.board.uvAria}
          onClick={() => patchView({ uv: !uv })}
          data-testid="uv-tool"
        >
          {S.board.uv}
        </Button>
        {toolbarExtra}
      </div>
      <div
        ref={wrap}
        role="application"
        aria-label={S.board.aria}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: 預覽要能用方向鍵移動選取的牌
        tabIndex={0}
        className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
        data-testid="era-board"
        data-show={show}
        data-selected={selected >= 0 ? `${sideLetter(selSide)}${selected}` : ''}
        data-size={puzzle.pins.size}
        data-pins={JSON.stringify(SIDES.map((s) => pinsOf(puzzle, s)))}
        data-linked={puzzle.pins.b ? 'false' : 'true'}
        data-uv={uv ? 'true' : 'false'}
      >
        <PanZoomViewport
          ref={(h) => {
            vp.current = h;
            boardHandle.current = h;
          }}
          world={world}
          baseScale="fit"
          defaultZoom={1}
          minZoom={0.4}
          maxZoom={6}
          padding={10}
          pinch
          background={DESK}
          draw={draw}
          onPointerDown={beginDrag}
          onEmptyClick={() => patchView({ selected: -1 })}
          getCursor={getCursor}
          getTooltip={getTooltip}
          aria-label={S.board.aria}
          className={
            show === 'both'
              ? 'aspect-[3000/1740] max-h-[min(68dvh,640px)] min-h-56 w-full'
              : 'h-[min(68dvh,640px,calc(100vw+48px))] min-h-64'
          }
        />
      </div>
      <p className="m-0 text-xs text-muted">{coarse ? S.board.hintTouch : S.board.hint}</p>
    </div>
  );
}
