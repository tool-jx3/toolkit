/**
 * 臉部對齊的預覽（放在 Stage 裡；2026-12-09）：框（輸出尺寸）固定，圖在框下面移動與縮放。
 * - 畫布：框裡是輸出的樣子，框外的圖變暗（render.ts 的 drawFacePreview）；解析度跟著預覽的顯示倍率。
 * - 導引（SVG，線寬與字維持固定的螢幕大小）：頭頂、眼睛、下巴的線，臉的橢圓，橫向中心的點線。
 * - 操作層：拖曳移動圖、兩指捏合縮放、滾輪縮放（Ctrl＋滾輪留給預覽本身的縮放）；聚焦時方向鍵移動（Shift 10 px）、
 *   ＋／− 縮放；「標出臉的位置」時改成點頭頂與下巴。
 */
import { type KeyboardEvent, type PointerEvent, useEffect, useLayoutEffect, useRef } from 'react';
import { createPointerGesture, SHORTCUTS_PASS, useStageScale } from '@/ui';
import {
  eyeLine,
  type FaceGuide,
  type FaceStageLayout,
  type FaceView,
  panView,
  type Size,
  wheelFactor,
  zoomViewAt,
} from './face';
import { drawFacePreview } from './render';
import { S } from './strings';

/** 導引的顏色（固定色：和圖的顏色無關，底下另外描一圈深色） */
const GUIDE_COLORS = {
  oval: '#ff5078',
  top: '#50c8ff',
  eye: '#ffdc3c',
  chin: '#78ff78',
} as const;

/** 預覽畫布最多幾個像素 */
const MAX_PIXELS = 12_000_000;
/** 方向鍵、＋／− 的步幅 */
const KEY_STEP = { move: 1, moveShift: 10, zoom: 1.1 } as const;

export interface FacePreviewProps {
  out: Size;
  layout: FaceStageLayout;
  image: CanvasImageSource | null;
  view: FaceView | null;
  guide: FaceGuide;
  /** 空白處的顏色（null＝透明） */
  background: string | null;
  /** 算好的輸出（有效果時） */
  result: CanvasImageSource | null;
  fxState: 'off' | 'pending' | 'ready';
  wheelAtCursor: boolean;
  /** 「標出臉的位置」：null＝沒有在標；first＝已經點了頭頂（原圖 px） */
  marking: { first: { x: number; y: number } | null } | null;
  /** 對齊過嗎（data-aligned，給測試與螢幕閱讀器的說明） */
  aligned: boolean;
  onView: (view: FaceView) => void;
  onMarkPoint: (p: { x: number; y: number }) => void;
}

export function FacePreview(props: FacePreviewProps) {
  const { out, layout, view, guide, marking } = props;
  const scale = useStageScale();
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;

  /* 畫布的解析度：顯示倍率 × 裝置像素比（最多 1：輸出 px 一比一） */
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  const k = Math.min(
    1,
    Math.max(0.05, scale * dpr),
    Math.sqrt(MAX_PIXELS / Math.max(1, layout.width * layout.height)),
  );
  const pw = Math.max(1, Math.round(layout.width * k));
  const ph = Math.max(1, Math.round(layout.height * k));

  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c) return;
    drawFacePreview(c, pw / layout.width, {
      image: props.image,
      view,
      out,
      layout,
      background: props.background,
      result: props.result,
    });
  });

  /* ---------- 座標換算 ---------- */

  /** 螢幕 → 框（輸出 px，框的左上角是 0） */
  const toFrame = (clientX: number, clientY: number) => {
    const r = layer.current?.getBoundingClientRect();
    if (!r?.width || !r.height) return null;
    return {
      x: ((clientX - r.left) / r.width) * layout.width - layout.margin,
      y: ((clientY - r.top) / r.height) * layout.height - layout.margin,
      /** 輸出 px ÷ 螢幕 px */
      unit: layout.width / r.width,
    };
  };
  /** 框 → 原圖 */
  const toSource = (v: FaceView, fx: number, fy: number) => ({
    x: v.cx + (fx - out.width / 2) / v.scale,
    y: v.cy + (fy - out.height / 2) / v.scale,
  });
  /** 原圖 → 預覽的內容座標 */
  const toContent = (v: FaceView, sx: number, sy: number) => ({
    x: layout.margin + out.width / 2 + (sx - v.cx) * v.scale,
    y: layout.margin + out.height / 2 + (sy - v.cy) * v.scale,
  });

  /* ---------- 滾輪（非被動，才能擋住頁面捲動） ---------- */

  useEffect(() => {
    const el = layer.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      /* Ctrl／⌘＋滾輪交給預覽本身（放大看細節） */
      if (e.ctrlKey || e.metaKey) return;
      const p = latest.current;
      if (!p.view || p.marking) return;
      e.preventDefault();
      const at = toFrame(e.clientX, e.clientY);
      const px = p.wheelAtCursor && at ? at.x : p.out.width / 2;
      const py = p.wheelAtCursor && at ? at.y : p.out.height / 2;
      p.onView(
        zoomViewAt(p.view, p.view.scale * wheelFactor(e.deltaY, e.deltaMode), p.out, px, py),
      );
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  /* ---------- 拖曳與捏合 ---------- */

  const gesture = useRef(createPointerGesture());
  const start = useRef<FaceView | null>(null);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!view) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    /* 不讓預覽本身開始平移 */
    e.stopPropagation();
    e.currentTarget.focus({ preventScroll: true });
    if (marking) {
      const at = toFrame(e.clientX, e.clientY);
      if (at) props.onMarkPoint(toSource(view, at.x, at.y));
      return;
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (gesture.current.down(e.pointerId, e.clientX, e.clientY)) start.current = view;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = gesture.current.move(e.pointerId, e.clientX, e.clientY);
    const from = start.current;
    if (!s || !from) return;
    const at = toFrame(e.clientX, e.clientY);
    const unit = at?.unit ?? 1;
    if (s.kind === 'pan') {
      props.onView(panView(from, s.dx * unit, s.dy * unit));
      return;
    }
    const o = toFrame(s.originX, s.originY);
    const zoomed = zoomViewAt(from, from.scale * s.scale, out, o?.x ?? 0, o?.y ?? 0);
    props.onView(panView(zoomed, s.dx * unit, s.dy * unit));
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (gesture.current.up(e.pointerId)) start.current = latest.current.view;
    if (!gesture.current.active()) start.current = null;
  };

  /* ---------- 鍵盤 ---------- */

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!view || e.ctrlKey || e.metaKey || e.altKey) return;
    const step = e.shiftKey ? KEY_STEP.moveShift : KEY_STEP.move;
    let next: FaceView | null = null;
    if (e.key === 'ArrowLeft') next = panView(view, -step, 0);
    else if (e.key === 'ArrowRight') next = panView(view, step, 0);
    else if (e.key === 'ArrowUp') next = panView(view, 0, -step);
    else if (e.key === 'ArrowDown') next = panView(view, 0, step);
    else if (e.key === '+' || e.key === '=')
      next = zoomViewAt(view, view.scale * KEY_STEP.zoom, out, out.width / 2, out.height / 2);
    else if (e.key === '-' || e.key === '_')
      next = zoomViewAt(view, view.scale / KEY_STEP.zoom, out, out.width / 2, out.height / 2);
    if (!next || marking) return;
    e.preventDefault();
    props.onView(next);
  };

  /* ---------- 導引 ---------- */

  const u = 1 / scale;
  const m = layout.margin;
  const yTop = m + (guide.top / 100) * out.height;
  const yChin = m + (guide.chin / 100) * out.height;
  const yEye = m + (eyeLine(guide) / 100) * out.height;
  const xc = m + (guide.cx / 100) * out.width;
  const faceH = yChin - yTop;
  const faceW = (faceH * guide.width) / 100;
  const lines: [number, string, string][] = [
    [yTop, GUIDE_COLORS.top, S.guideLineTop],
    [yEye, GUIDE_COLORS.eye, S.guideLineEye],
    [yChin, GUIDE_COLORS.chin, S.guideLineChin],
  ];
  const first = marking?.first && view ? toContent(view, marking.first.x, marking.first.y) : null;
  const shade = { stroke: '#000', strokeOpacity: 0.5, fill: 'none' } as const;

  return (
    <>
      <canvas
        ref={canvas}
        width={pw}
        height={ph}
        className="block size-full"
        data-testid="preview-canvas"
        data-fx={props.fxState}
      />
      <svg
        className="pointer-events-none absolute inset-0 size-full overflow-visible"
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        aria-hidden
        data-testid="face-guide"
      >
        <rect
          x={m}
          y={m}
          width={out.width}
          height={out.height}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={1.5 * u}
        />
        <line x1={xc} x2={xc} y1={m} y2={m + out.height} {...shade} strokeWidth={2.5 * u} />
        <line
          x1={xc}
          x2={xc}
          y1={m}
          y2={m + out.height}
          stroke={GUIDE_COLORS.oval}
          strokeOpacity={0.7}
          strokeWidth={1 * u}
          strokeDasharray={`${2 * u} ${3 * u}`}
        />
        <ellipse
          cx={xc}
          cy={yTop + faceH / 2}
          rx={faceW / 2}
          ry={faceH / 2}
          {...shade}
          strokeWidth={4 * u}
        />
        <ellipse
          cx={xc}
          cy={yTop + faceH / 2}
          rx={faceW / 2}
          ry={faceH / 2}
          fill="none"
          stroke={GUIDE_COLORS.oval}
          strokeWidth={2 * u}
        />
        {lines.map(([y, color, label]) => (
          <g key={label}>
            <line x1={m} x2={m + out.width} y1={y} y2={y} {...shade} strokeWidth={3 * u} />
            <line
              x1={m}
              x2={m + out.width}
              y1={y}
              y2={y}
              stroke={color}
              strokeWidth={1.5 * u}
              strokeDasharray={`${6 * u} ${4 * u}`}
            />
            <text
              x={m + 4 * u}
              y={y - 4 * u}
              fontSize={12 * u}
              fill={color}
              stroke="#000"
              strokeWidth={2.5 * u}
              strokeOpacity={0.55}
              paintOrder="stroke"
            >
              {label}
            </text>
          </g>
        ))}
        {first ? (
          <g stroke={GUIDE_COLORS.top} strokeWidth={2 * u}>
            <line x1={first.x - 8 * u} x2={first.x + 8 * u} y1={first.y} y2={first.y} />
            <line x1={first.x} x2={first.x} y1={first.y - 8 * u} y2={first.y + 8 * u} />
          </g>
        ) : null}
      </svg>
      <div
        ref={layer}
        role="application"
        aria-label={`${S.faceLayerAria}（${props.aligned ? S.faceAligned : S.faceNotAligned}）`}
        tabIndex={view ? 0 : -1}
        {...SHORTCUTS_PASS}
        data-testid="face-layer"
        data-aligned={props.aligned ? 'true' : 'false'}
        data-marking={marking ? (marking.first ? 'chin' : 'top') : undefined}
        data-scale={view ? view.scale.toFixed(6) : undefined}
        data-cx={view ? view.cx.toFixed(3) : undefined}
        data-cy={view ? view.cy.toFixed(3) : undefined}
        data-view={view ? JSON.stringify(view) : undefined}
        className={
          'absolute inset-0 touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-focus ' +
          (marking ? 'cursor-crosshair' : view ? 'cursor-grab active:cursor-grabbing' : '')
        }
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      />
    </>
  );
}
