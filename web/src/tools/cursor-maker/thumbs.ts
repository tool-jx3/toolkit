/** 設定裡的縮圖：小人、道具、符號都用真的畫法，放大成整數倍 */
import { type Card, FRAMES, figure, renderFrame, type Scene } from './compose';
import { applyScript, makeCard } from './model';
import type { Colors, Look, MascotId, PartKey, Role, SymbolKey } from './parts';
import { N, type Pix } from './pix';
import type { CharacterPreset, ScriptId } from './presets';
import type { SymbolStyle } from './symbols';

export const THUMB = 144;
type Ctx = CanvasRenderingContext2D;
/** 縮圖裡看哪一塊：左上角 x、y 與邊長（點） */
type Crop = readonly [number, number, number];
const ALL: Crop = [0, 0, N];
const BODY: Crop = [15, 14, 48];
const HEAD: Crop = [20, 10, 38];

let small: HTMLCanvasElement | null = null;
export function drawPix(
  ctx: Ctx,
  p: Pix,
  [cx, cy, side]: Crop = ALL,
  x = 0,
  y = 0,
  size = ctx.canvas.width,
): void {
  if (!small) {
    small = document.createElement('canvas');
    small.width = N;
    small.height = N;
  }
  const s = small.getContext('2d');
  if (!s) return;
  s.putImageData(new ImageData(new Uint8ClampedArray(p.data.slice().buffer), N, N), 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, cx, cy, side, side, x, y, size, size);
}
const at = (t: number, playing = 0): number =>
  t === 0.25 ? playing : Math.floor(t * FRAMES) % FRAMES;

const PART_CROP: Partial<Record<PartKey, Crop>> = {
  eyes: [24, 16, 30],
  bangs: HEAD,
  side: HEAD,
  gear: [24, 16, 30],
  hat: [16, 2, 46],
  ear: [16, 2, 46],
  neck: [23, 32, 32],
  clothes: [23, 32, 32],
};
const calm = makeCard({ face: 'calm', pose: 'rest', move: 'still' });
export function drawPart(ctx: Ctx, look: Look, colors: Colors, k: PartKey, v: string): void {
  drawPix(ctx, figure({ ...look, [k]: v } as Look, colors, calm, 0), PART_CROP[k] ?? BODY);
}
/** 換了表情、道具、姿勢的小人 */
export function drawCard(
  ctx: Ctx,
  look: Look,
  colors: Colors,
  card: Card,
  t: number,
  crop: 'face' | 'body' | 'all' = 'all',
): void {
  drawPix(
    ctx,
    figure(look, colors, card, at(t)),
    crop === 'face' ? [24, 16, 30] : crop === 'body' ? BODY : [8, 8, 56],
  );
}
export function drawWhole(
  ctx: Ctx,
  scene: Scene,
  role: Role,
  card: Card,
  t: number,
  only: 'all' | 'body' = 'all',
): void {
  drawPix(ctx, renderFrame(scene, role, card, at(t), null, only).pix);
}
const PLAIN = {
  look: {} as Look,
  colors: {} as Colors,
  edge: 0,
  edgeColor: '#ffffff',
  flip: false,
  dx: 0,
  dy: 0,
};
const SYMBOL_ROLE: Record<SymbolKey, Role> = {
  arrow: 'arrow',
  hand: 'hand',
  busy: 'busy',
  text: 'text',
  sizer: 'move',
  finish: 'arrow',
};
export function drawSymbolThumb(
  ctx: Ctx,
  symbol: SymbolStyle,
  mascot: MascotId,
  mascotColor: string,
  k: SymbolKey,
  v: string,
  t: number,
): void {
  const scene: Scene = {
    ...PLAIN,
    symbol: { ...symbol, [k]: v } as SymbolStyle,
    mascot,
    mascotColor,
  };
  const role = SYMBOL_ROLE[k];
  const sizer = k === 'sizer';
  drawPix(
    ctx,
    renderFrame(
      scene,
      role,
      makeCard({ show: sizer, move: 'still' }),
      at(t),
      null,
      sizer ? 'all' : 'mark',
    ).pix,
    sizer ? [7, 7, 50] : [-2, -2, 26],
  );
}
export function drawMascotThumb(
  ctx: Ctx,
  symbol: SymbolStyle,
  mascot: MascotId,
  color: string,
): void {
  const scene: Scene = { ...PLAIN, symbol, mascot, mascotColor: color };
  drawPix(
    ctx,
    renderFrame(scene, 'move', makeCard({ move: 'still' }), 0, null, 'body').pix,
    [19, 19, 26],
  );
}
/** 一整組的安排：放四個游標 */
export function drawScript(ctx: Ctx, look: Look, colors: Colors, id: ScriptId, t: number): void {
  const cards = applyScript(null, id);
  const half = ctx.canvas.width / 2;
  for (const [i, role] of (['help', 'busy', 'text', 'hand'] as const).entries())
    drawPix(
      ctx,
      figure(look, colors, cards[role], at(t)),
      [6, 8, 56],
      (i % 2) * half,
      Math.floor(i / 2) * half,
      half,
    );
}
export function drawCharacter(ctx: Ctx, c: CharacterPreset): void {
  drawPix(
    ctx,
    figure(c.look, c.colors, { ...applyScript(null, c.script).arrow, move: 'still' }, 0),
    [8, 8, 56],
  );
}
