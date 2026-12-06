/**
 * 本站自己畫的圖形（24 × 24 的 SVG 路徑）：關鍵字的內建圖示、攻擊與防禦類型、數值的圖示。
 * 同一份路徑給 canvas（Path2D）與介面（<svg>）用。沒有載入素材包時卡片都用這些。
 */

export interface ShapeDef {
  d: string;
  /** 用 evenodd 填（有洞的圖形） */
  evenodd?: boolean;
}

/** 關鍵字可以選的內建圖示 */
export const KEYWORD_SHAPES = {
  flame: {
    d: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.8-4.6 3-6.2.4 2 1.4 3.2 2.6 3.2C12.6 8 11 5.2 12 2Z',
  },
  drop: { d: 'M12 2s-7 8.2-7 13a7 7 0 0 0 14 0c0-4.8-7-13-7-13Z' },
  shield: { d: 'M12 2 4 5v6c0 5.2 3.4 9.4 8 11 4.6-1.6 8-5.8 8-11V5l-8-3Z' },
  star: {
    d: 'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3l-6.2 3.6 1.6-7L2 9.2l7.1-.6L12 2Z',
  },
  bolt: { d: 'M13.5 2 4 13.5h6.2L9 22l10-12.2h-6.3L13.5 2Z' },
  heart: {
    d: 'M12 21s-8.5-5.4-8.5-11.3A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.9C20.5 15.6 12 21 12 21Z',
  },
  up: { d: 'M12 2.5 3.5 12H9v9.5h6V12h5.5L12 2.5Z' },
  down: { d: 'M12 21.5 20.5 12H15V2.5H9V12H3.5l8.5 9.5Z' },
  cross: { d: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z' },
  diamond: { d: 'M12 2 21 12l-9 10-9-10 9-10Z' },
  ring: {
    d: 'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm0 4.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z',
    evenodd: true,
  },
  moon: { d: 'M14.5 2.5a9.5 9.5 0 1 0 7 15.6A8 8 0 0 1 14.5 2.5Z' },
  snow: {
    d: 'M11 2h2v7.1l6.2-3.6 1 1.8L14 10.9l6.2 3.6-1 1.8L13 12.7V22h-2v-9.3l-6.2 3.6-1-1.8L10 10.9 3.8 7.3l1-1.8L11 9.1V2Z',
  },
  eye: {
    d: 'M12 5C6.2 5 2 12 2 12s4.2 7 10 7 10-7 10-7-4.2-7-10-7Zm0 3.4a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2Z',
    evenodd: true,
  },
  sword: {
    d: 'M19.5 2H22v2.5L11.6 14.9l-2.5-2.5L19.5 2ZM4.2 12.6l1.6-1.6 7.2 7.2-1.6 1.6-2.1-2.1-3.2 3.2-1.9-1.9 3.2-3.2-3.2-3.2Z',
  },
  clock: {
    d: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 2.6a7.4 7.4 0 1 1 0 14.8 7.4 7.4 0 0 1 0-14.8ZM11 7v6l4.6 2.8 1-1.6-3.6-2.2V7h-2Z',
    evenodd: true,
  },
} as const satisfies Record<string, ShapeDef>;
export type KeywordShape = keyof typeof KEYWORD_SHAPES;
export const KEYWORD_SHAPE_IDS = Object.keys(KEYWORD_SHAPES) as KeywordShape[];

/** 卡片上用的其他圖形 */
export const CARD_SHAPES = {
  slash: { d: 'M3 21c5-1.5 13-8.5 18-18-1.4 8.6-8 15.6-15.6 18.8L3 21Z' },
  pierce: { d: 'M21.5 2.5 19 12l-3-3L5 20l-1-1L15 8l-3-3 9.5-2.5Z' },
  blunt: {
    d: 'M12 1.5 14 8l6.5-2.3-3.9 5.5 5.4 3.8-6.6.4.6 6.6-4-5.2-4 5.2.6-6.6-6.6-.4 5.4-3.8L3.5 5.7 10 8l2-6.5Z',
  },
  guard: KEYWORD_SHAPES.shield,
  evade: { d: 'M3 4h4.5l8 8-8 8H3l8-8-8-8Zm8.5 0H16l8 8-8 8h-4.5l8-8-8-8Z' },
  counter: {
    d: 'M12 3.5a8.5 8.5 0 1 1-8.2 10.8h3.1A5.6 5.6 0 1 0 12 6.4V10L6.5 5 12 0v3.5Z',
  },
  clashCounter: {
    d: 'M12 3.5a8.5 8.5 0 1 1-8.2 10.8h3.1A5.6 5.6 0 1 0 12 6.4V10L6.5 5 12 0v3.5Zm0 6 3 3-3 3-3-3 3-3Z',
  },
  clashGuard: {
    d: 'M12 2 4 5v6c0 5.2 3.4 9.4 8 11 4.6-1.6 8-5.8 8-11V5l-8-3Zm0 6 4 4-4 4-4-4 4-4Z',
    evenodd: true,
  },
  speed: { d: 'M3 4.5 11 12l-8 7.5V4.5Zm9 0 8 7.5-8 7.5V4.5Z' },
  hp: KEYWORD_SHAPES.heart,
  defenseLevel: {
    d: 'M12 2 4 5v6c0 5.2 3.4 9.4 8 11 4.6-1.6 8-5.8 8-11V5l-8-3Zm-1 5h2v3.5h3.5v2H13V16h-2v-3.5H7.5v-2H11V7Z',
    evenodd: true,
  },
  attackLevel: KEYWORD_SHAPES.sword,
  defenseSkillLevel: KEYWORD_SHAPES.shield,
  mind: KEYWORD_SHAPES.eye,
} as const satisfies Record<string, ShapeDef>;
export type CardShape = keyof typeof CARD_SHAPES;

export function shapeDef(id: string): ShapeDef | null {
  return (KEYWORD_SHAPES as Record<string, ShapeDef>)[id] ?? null;
}

const pathCache = new Map<string, Path2D>();
function path2d(d: string): Path2D | null {
  if (typeof Path2D === 'undefined') return null;
  let p = pathCache.get(d);
  if (!p) {
    p = new Path2D(d);
    pathCache.set(d, p);
  }
  return p;
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** 在 (x, y) 畫 size 大小的圖形：填色＋深色細邊 */
export function drawShape(
  ctx: Ctx,
  def: ShapeDef,
  x: number,
  y: number,
  size: number,
  color: string,
  outline = 'rgba(0,0,0,0.55)',
): void {
  const p = path2d(def.d);
  if (!p) return;
  const s = size / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (outline) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = outline;
    ctx.stroke(p);
  }
  ctx.fillStyle = color;
  ctx.fill(p, def.evenodd ? 'evenodd' : 'nonzero');
  ctx.restore();
}
