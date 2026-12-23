import { withPolish } from '@/core/polish';
import { asArray, asBool, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { createRandom, type Random, shuffled } from '@/core/vector/kit';

export const TOOL_ID = 'constellation';
export const SKY = { circle: { w: 1400, h: 1400 }, rect: { w: 1800, h: 1200 } } as const;
export const MAX_SETS = 16;
export const MAX_STARS = 24;
export interface Star {
  x: number;
  y: number;
  /** 亮度 1（暗）～5（亮） */
  mag: number;
}
export interface Constellation {
  id: string;
  name: string;
  latin: string;
  myth: string;
  stars: Star[];
  lines: [number, number][];
}
export interface SkyDoc {
  title: string;
  shape: 'circle' | 'rect';
  style: 'classic' | 'parchment' | 'modern';
  sets: Constellation[];
  /** 背景的星星數 */
  density: number;
  milky: boolean;
  grid: boolean;
  names: boolean;
  myths: boolean;
  /** 隨機幾個星座 */
  count: number;
  seed: number;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);

/** 本站寫的 20 個星座與傳說 */
export const TALES: readonly [name: string, latin: string, myth: string][] = [
  ['守燈人', 'Custos Lucis', '最後一位守燈人把自己點成了星，好讓晚歸的船找得到港口。'],
  ['斷弦琴', 'Lyra Fracta', '琴師彈到第七根弦斷掉，死者才肯把她的愛人還回來。'],
  ['沉船', 'Navis Mersa', '船沉的那一夜，船錨掛在天上，至今還沒有落到海底。'],
  ['三頭鴉', 'Corvus Triceps', '一個頭說謊，一個頭說真話，第三個頭只會重複你的名字。'],
  ['無面王', 'Rex Sine Facie', '他用臉換了永遠的王位，從此沒有人認得國王。'],
  ['鑰匙', 'Clavis', '諸神離開時留下的鑰匙，門在哪裡，沒有寫。'],
  ['織夢蛛', 'Aranea Somnii', '牠在兩個夢之間結網，做噩夢的人都曾碰過那條絲。'],
  ['倒懸塔', 'Turris Inversa', '塔往下蓋了九十九層，第一百層的工人再也沒有上來。'],
  ['獨眼鯨', 'Cetus Monoculus', '牠每一百年浮上來看一次月亮，那一年不會有潮汐。'],
  ['盲獵人', 'Venator Caecus', '他射中了太陽，代價是雙眼；箭還在飛。'],
  ['雙生子', 'Gemini Falsi', '兩個孩子長得一樣，母親卻只生過一個。'],
  ['乾涸之杯', 'Calix Siccus', '喝下最後一口的人得到永生，也得到永遠的渴。'],
  ['白鹿', 'Cervus Albus', '跟著白鹿走的人會找到想去的地方，但不一定是同一個時代。'],
  ['斷劍', 'Gladius Fractus', '這把劍折斷在盟約上，兩國的戰爭因此停了三百年。'],
  ['銜尾蛇', 'Anguis Aeternus', '牠咬住尾巴的那一刻，時間才開始有先後。'],
  ['說書人', 'Fabulator', '他還有一個故事沒說完，所以世界還沒有結束。'],
  ['空王座', 'Thronus Vacuus', '王座空著的時候最亮；有人坐上去，它就暗下來。'],
  ['風箏', 'Milvus Volans', '放風箏的孩子鬆了手，線的另一頭到現在還在上升。'],
  ['七節杖', 'Baculum Septem', '每解開一節，巫師就忘掉一種恐懼，最後忘了回家。'],
  ['歸鄉的狗', 'Canis Redux', '牠每晚沿著銀河走一遍，找一個不會再回來的人。'],
];

export const inSky = (shape: SkyDoc['shape'], x: number, y: number, pad = 0): boolean => {
  const { w, h } = SKY[shape];
  if (shape === 'circle') return Math.hypot(x - w / 2, y - h / 2) < w / 2 - 70 - pad;
  return x > 60 + pad && y > 60 + pad && x < w - 60 - pad && y < h - 60 - pad;
};

/** 一個星座的骨架：從頭走到尾，中間長一兩根枝 */
export function makeStars(
  r: Random,
  cx: number,
  cy: number,
  size: number,
): Pick<Constellation, 'stars' | 'lines'> {
  const n = r.int(5, 9);
  const stars: Star[] = [];
  const lines: [number, number][] = [];
  const spine = Math.max(4, n - r.int(1, 3));
  let a = r.range(0, Math.PI * 2);
  let [x, y] = [0, 0];
  for (let i = 0; i < n; i++) {
    let from = i - 1;
    if (i >= spine) {
      /* 枝：從中間某一顆長出去 */
      from = r.int(1, spine - 2);
      a = r.range(0, Math.PI * 2);
      [x, y] = [stars[from]!.x, stars[from]!.y];
    }
    for (let t = 0; i > 0 && t < 30; t++) {
      const g = a + r.signed() * 0.95;
      const d = r.range(0.22, 0.42);
      const [nx, ny] = [x + Math.cos(g) * d, y + Math.sin(g) * d];
      if (stars.every((s) => Math.hypot(s.x - nx, s.y - ny) > 0.17) || t === 29) {
        a = g;
        [x, y] = [nx, ny];
        break;
      }
    }
    stars.push({ x, y, mag: 1 + Math.floor(5 * r.next() ** 1.6) });
    if (from >= 0) lines.push([from, i]);
  }
  /* 偶爾圍成一圈 */
  if (r.next() < 0.3 && spine > 4) lines.push([0, spine - 1]);
  /* 搬到中心、縮到放得下 */
  const xs = stars.map((s) => s.x);
  const ys = stars.map((s) => s.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = size / Math.max(x1 - x0, y1 - y0, 0.2);
  for (const s of stars) {
    s.x = Math.round(cx + (s.x - (x0 + x1) / 2) * k);
    s.y = Math.round(cy + (s.y - (y0 + y1) / 2) * k);
  }
  return { stars, lines };
}
/** 一整片星空：先把中心散開，再各長一個星座 */
export function randomSky(shape: SkyDoc['shape'], count: number, seed: number): Constellation[] {
  const r = createRandom(`sky-${shape}-${seed}`);
  const { w, h } = SKY[shape];
  const tales = shuffled(TALES, r);
  const area = shape === 'circle' ? Math.PI * (w / 2 - 120) ** 2 : (w - 160) * (h - 160);
  const size = Math.min(380, Math.sqrt(area / count) * 0.66);
  const at: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    let best: [number, number] = [w / 2, h / 2];
    let far = -1;
    for (let t = 0; t < 90; t++) {
      const p: [number, number] = [r.range(0, w), r.range(0, h)];
      if (!inSky(shape, p[0], p[1], size * 0.52)) continue;
      const d = at.reduce((m, q) => Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1])), 1e9);
      if (d > far) {
        far = d;
        best = p;
      }
      if (!at.length) break;
    }
    at.push(best);
  }
  return at.map(([x, y], i) => {
    const [name, latin, myth] = tales[i % tales.length]!;
    const made = makeStars(r, x, y, size * r.range(0.78, 1));
    /* 長的星座會伸出天空：把出去的星星往中心拉回來 */
    for (const s of made.stars)
      for (let k = 0; k < 40 && !inSky(shape, s.x, s.y); k++) {
        s.x += Math.round((w / 2 - s.x) * 0.06);
        s.y += Math.round((h / 2 - s.y) * 0.06);
      }
    return {
      id: `c${seed}-${i}`,
      name,
      latin,
      myth,
      ...made,
    };
  });
}

export const initialDoc = (): SkyDoc => ({
  title: '北谷夜空圖',
  shape: 'circle',
  style: 'classic',
  sets: randomSky('circle', 7, 1),
  density: 60,
  milky: true,
  grid: true,
  names: true,
  myths: true,
  count: 7,
  seed: 1,
});
export function normalize(raw: unknown): SkyDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  if (!Array.isArray(d.sets)) return f;
  const shape = asOneOf(d.shape, ['circle', 'rect'] as const, 'circle');
  const { w, h } = SKY[shape];
  const seen = new Set<string>();
  return {
    title: asText(d.title, f.title, 30),
    shape,
    style: asOneOf(d.style, ['classic', 'parchment', 'modern'] as const, f.style),
    sets: asArray(d.sets)
      .slice(0, MAX_SETS)
      .map((v): Constellation => {
        const c = asRecord(v);
        let id = asText(c.id, '', 40) || uid();
        if (seen.has(id)) id = uid();
        seen.add(id);
        const stars = asArray(c.stars)
          .slice(0, MAX_STARS)
          .map((s) => {
            const p = asRecord(s);
            return {
              x: asInt(p.x, w / 2, 0, w),
              y: asInt(p.y, h / 2, 0, h),
              mag: asInt(p.mag, 3, 1, 5),
            };
          });
        const lines = asArray(c.lines).flatMap((l): [number, number][] => {
          const [a, b] = Array.isArray(l) ? l.map(Number) : [];
          return Number.isInteger(a) && Number.isInteger(b) && a !== b && stars[a!] && stars[b!]
            ? [[a!, b!]]
            : [];
        });
        return {
          id,
          name: asText(c.name, '', 16),
          latin: asText(c.latin, '', 30),
          myth: asText(c.myth, '', 120),
          stars,
          lines: lines.slice(0, 60),
        };
      }),
    density: asInt(d.density, f.density, 0, 100),
    milky: asBool(d.milky, true),
    grid: asBool(d.grid, true),
    names: asBool(d.names, true),
    myths: asBool(d.myths, true),
    count: asInt(d.count, f.count, 1, 12),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<SkyDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);

/** 點了星星 to：和 from 連起來；已經連著就拆開 */
export function toggleLine(c: Constellation, from: number, to: number): void {
  if (from === to || !c.stars[from] || !c.stars[to]) return;
  const i = c.lines.findIndex(([a, b]) => (a === from && b === to) || (a === to && b === from));
  if (i >= 0) c.lines.splice(i, 1);
  else c.lines.push([from, to]);
}
export function removeStar(c: Constellation, i: number): void {
  c.stars.splice(i, 1);
  c.lines = c.lines
    .filter(([a, b]) => a !== i && b !== i)
    .map(([a, b]) => [a > i ? a - 1 : a, b > i ? b - 1 : b]);
}
