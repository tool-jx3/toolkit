/** 載入圖示：骨架畫面（內容出來前先放的灰色區塊，亮光從左掃到右）。做法參考 react-loading-skeleton 與 affectUI（都是 MIT），版面自己排。 */
import { each, lerp, mix, type Pen, type SpinnerDef, wrap } from './pen';

type Block = readonly [x: number, y: number, w: number, h: number, radius?: number];

/** 所有區塊共用同一道亮光，看起來是一整片掃過去；座標以左上角為 (0, 0) */
function blocks(k: Pen, w: number, h: number, list: readonly Block[]) {
  const { ctx } = k;
  const half = w * 0.3;
  const x = lerp(-w / 2 - half * 1.2, w / 2 + half * 1.2, k.p);
  const g = ctx.createLinearGradient(x - half, -h * 0.12, x + half, h * 0.12);
  const base = k.track;
  /* 亮光帶一點主色 */
  const light = mix(mix(base, '#ffffff', 0.72), k.solid(k.p), 0.14);
  g.addColorStop(0, base);
  g.addColorStop(0.5, light);
  g.addColorStop(1, base);
  for (const [bx, by, bw, bh, r = 3] of list) {
    k.rectPath(bx - w / 2 + bw / 2, by - h / 2 + bh / 2, bw, bh, r);
    k.fill(g);
  }
}

const rows = (n: number, f: (i: number) => Block[]): Block[] =>
  Array.from({ length: n }, (_, i) => f(i)).flat();

export const SKELETONS = {
  'skeleton-text': {
    label: '文字段落',
    period: 1.8,
    box: [170, 84],
    noWeight: true,
    draw: (k) =>
      blocks(k, 170, 84, [
        [0, 0, 72, 14, 4],
        ...[170, 162, 170, 108].map((w, i): Block => [0, 26 + i * 16, w, 9]),
      ]),
  },
  'skeleton-chat': {
    label: '聊天訊息',
    period: 1.8,
    box: [170, 100],
    noWeight: true,
    draw: (k) =>
      blocks(
        k,
        170,
        100,
        rows(3, (i) => [
          [0, i * 36, 28, 28, 6],
          [36, i * 36 + 1, 34 + i * 7, 8],
          [36, i * 36 + 14, [130, 92, 116][i], 12, 5],
        ]),
      ),
  },
  'skeleton-sheet': {
    label: '角色卡',
    period: 1.8,
    box: [170, 110],
    noWeight: true,
    draw: (k) =>
      blocks(k, 170, 110, [
        [0, 0, 52, 66, 6],
        [62, 2, 74, 13, 4],
        [62, 22, 48, 8],
        [62, 38, 108, 8, 4],
        [62, 54, 86, 8, 4],
        ...rows(6, (i) => [[i * 29, 80, 24, 30, 5]]),
      ]),
  },
  'skeleton-card': {
    label: '圖文卡片',
    period: 1.8,
    box: [104, 120],
    noWeight: true,
    draw: (k) =>
      blocks(k, 104, 120, [
        [0, 0, 104, 64, 7],
        [0, 74, 66, 11, 4],
        [0, 92, 104, 8],
        [0, 106, 78, 8],
      ]),
  },
  'skeleton-grid': {
    label: '圖片牆',
    period: 1.8,
    box: [170, 100],
    noWeight: true,
    draw: (k) =>
      blocks(
        k,
        170,
        100,
        rows(8, (i) => [[(i % 4) * 44, Math.floor(i / 4) * 52, 38, 46, 6]]),
      ),
  },
  'skeleton-pulse': {
    label: '整塊呼吸',
    period: 1.6,
    box: [170, 60],
    noWeight: true,
    draw: (k) => {
      const base = k.track;
      const s = 0.5 - 0.5 * Math.cos(wrap(k.p) * Math.PI * 2);
      const color = mix(base, mix('#ffffff', k.solid(0.5), 0.14), 0.6 * s);
      const at = (x: number, y: number, w: number, h: number, r: number) => {
        k.rectPath(x - 85 + w / 2, y - 30 + h / 2, w, h, r);
        k.fill(color);
      };
      k.ctx.beginPath();
      k.ctx.arc(-57, 0, 28, 0, Math.PI * 2);
      k.fill(color);
      each(3, (i) => at(68, 6 + i * 19, [102, 82, 56][i], 11, 5));
    },
  },
} satisfies Record<string, SpinnerDef>;
