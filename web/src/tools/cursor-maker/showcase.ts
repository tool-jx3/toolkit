/** 展示圖：標題加 17 個游標排成一張（預覽就是它），可以存成圖或動圖 */
import { bundledFontStack } from '@/core/fonts/bundled';
import type { PictureClip } from '@/ui/PictureMotion';
import { FRAMES } from './compose';
import type { FrameSet } from './frames';
import { type CursorDoc, titleOf } from './model';
import type { Role } from './parts';
import { blend, ink, luma, N } from './pix';

/** 一點畫成幾個像素 */
export const DOT = 3;
const CELL = 70;
const PITCH = 78;
const MARGIN = 22;
export const WIDTH = (PITCH * 5 - 8 + MARGIN * 2) * DOT;
export const HEIGHT = (PITCH * 4 - 8 + MARGIN * 2) * DOT;
/** 每一格放哪個游標；第一列前三格是標題 */
const GRID: readonly (Role | null)[] = [
  null,
  null,
  null,
  'arrow',
  'text',
  'hand',
  'working',
  'help',
  'no',
  'busy',
  'up',
  'cross',
  'pen',
  'pin',
  'person',
  'nwse',
  'ns',
  'move',
  'we',
  'nesw',
];
export interface CellBox {
  role: Role;
  /** 占整張圖的比例（0～1） */
  x: number;
  y: number;
  width: number;
  height: number;
}
export const CELLS: readonly CellBox[] = GRID.flatMap((role, i) =>
  role
    ? [
        {
          role,
          x: ((MARGIN + (i % 5) * PITCH) * DOT) / WIDTH,
          y: ((MARGIN + Math.floor(i / 5) * PITCH) * DOT) / HEIGHT,
          width: (CELL * DOT) / WIDTH,
          height: (CELL * DOT) / HEIGHT,
        },
      ]
    : [],
);

const W = WIDTH / DOT;
const H = HEIGHT / DOT;
function backdrop(b: CursorDoc['board']): Uint32Array {
  const px = new Uint32Array(W * H);
  const [c, d] = [ink(b.color), ink(b.color2)];
  const mid = ink(blend(b.color, b.color2, 0.5));
  const star = ['..#..', '..#..', '#####', '..#..', '..#..'];
  if (b.pattern !== 'none')
    for (let y = 0, i = 0; y < H; y++)
      for (let x = 0; x < W; x++, i++) {
        let v = c;
        if (b.pattern === 'plaid') {
          const n = (x % 36 < 18 ? 1 : 0) + (y % 36 < 18 ? 1 : 0);
          v = n === 2 ? d : n === 1 ? mid : c;
        } else if (b.pattern === 'check') v = (Math.floor(x / 12) + Math.floor(y / 12)) % 2 ? d : c;
        else if (b.pattern === 'dots') {
          const row = Math.floor(y / 12);
          const u = ((x + (row % 2) * 6) % 12) - 6;
          v = u * u + ((y % 12) - 6) ** 2 < 5 ? d : c;
        } else if (b.pattern === 'stars') {
          const row = Math.floor(y / 14);
          const u = (x + (row % 2) * 12) % 24;
          const q = y % 14;
          if (u < 5 && q < 5 && star[q]![u] === '#') v = d;
          else if (u === 14 && q === 9) v = d;
        }
        px[i] = v;
      }
  /* 每一格的框：缺一個點的圓角 */
  const face = b.cell === 'dark' ? '#26242e' : '#fffdf9';
  const rim = b.cell === 'dark' ? '#17151d' : blend(b.color2, '#5a5060', 0.45);
  if (b.cell !== 'none')
    GRID.forEach((role, i) => {
      if (!role) return;
      const x0 = MARGIN + (i % 5) * PITCH;
      const y0 = MARGIN + Math.floor(i / 5) * PITCH;
      for (let y = 0; y < CELL; y++)
        for (let x = 0; x < CELL; x++) {
          const [u, v] = [Math.min(x, CELL - 1 - x), Math.min(y, CELL - 1 - y)];
          if (u + v < 2) continue;
          px[(y0 + y) * W + x0 + x] = ink(u === 0 || v === 0 || u + v === 2 ? rim : face);
        }
    });
  return px;
}

export function showcaseClip(d: CursorDoc, set: FrameSet): PictureClip {
  const back = backdrop(d.board);
  const px = new Uint32Array(W * H);
  let sheet: HTMLCanvasElement | null = null;
  const text = d.board.text.trim() || titleOf(d);
  const lines = [
    d.board.note.trim(),
    d.author.trim() ? `@${d.author.trim().replace(/^@/, '')}` : '',
  ].filter(Boolean);
  const still = !CELLS.some((c) => set.moving(c.role));
  return {
    width: WIDTH,
    height: HEIGHT,
    duration: (FRAMES * d.pace) / 60,
    loop: true,
    frame: () => ({ width: WIDTH, height: HEIGHT, items: [] }),
    render(ctx, time) {
      const t = still
        ? 0
        : Math.min(FRAMES - 1, Math.floor((time / ((FRAMES * d.pace) / 60)) * FRAMES + 1e-6));
      px.set(back);
      GRID.forEach((role, i) => {
        if (!role) return;
        const x0 = MARGIN + (i % 5) * PITCH + 3;
        const y0 = MARGIN + Math.floor(i / 5) * PITCH + 3;
        const { pix } = set.frame(role, t);
        for (let y = 0; y < N; y++)
          for (let x = 0; x < N; x++) {
            const v = pix.data[y * N + x]!;
            if (v >>> 24 === 255) px[(y0 + y) * W + x0 + x] = v;
            else if (v >>> 24) {
              const at = (y0 + y) * W + x0 + x;
              px[at] = over(px[at]!, v);
            }
          }
      });
      if (!sheet) {
        sheet = document.createElement('canvas');
        sheet.width = W;
        sheet.height = H;
      }
      const s = sheet.getContext('2d');
      if (!s) return;
      s.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), W, H), 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sheet, 0, 0, WIDTH, HEIGHT);
      /* 標題：字太長就縮小（像素字型照 12 的倍數才清楚） */
      const light = d.board.pattern === 'none' || luma(d.board.color) > 0.6;
      const color = light ? '#3a3040' : '#ffffff';
      const shade = light ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.45)';
      const room = (PITCH * 3 - 16) * DOT;
      const face = bundledFontStack('cubic-11', '"Noto Sans TC", sans-serif');
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      /* 像素字型一個字 12 點：只用 36 的倍數，字的一點才會是圖的一點的整數倍 */
      let size = 108;
      for (; size > 36; size -= 36) {
        ctx.font = `${size}px ${face}`;
        if (ctx.measureText(text).width <= room) break;
      }
      ctx.font = `${size}px ${face}`;
      const x = MARGIN * DOT;
      const y = (MARGIN + CELL * 0.56) * DOT;
      const dot = size / 12;
      const put = (t: string, px: number, py: number, d: number) => {
        ctx.fillStyle = shade;
        ctx.fillText(t, px + d, py + d, room);
        ctx.fillStyle = color;
        ctx.fillText(t, px, py, room);
      };
      put(text, x, y, dot);
      ctx.font = `36px ${face}`;
      put(lines.join('　'), x, y + 60, 3);
    },
  };
}
/** 半透明的點疊在底上；底是透明的就直接放 */
function over(a: number, b: number): number {
  const base = a >>> 24;
  if (!base) return b;
  const k = (b >>> 24) / 255;
  const mix = (s: number) => Math.round(((a >>> s) & 255) * (1 - k) + ((b >>> s) & 255) * k) << s;
  return ((255 << 24) | mix(16) | mix(8) | mix(0)) >>> 0;
}
