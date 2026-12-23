/** 牆＋舊塗鴉＋主要的塗鴉＋光 */
import type { Picture, Shape } from '@/core/vector';
import { circle, createRandom, rect, text } from '@/core/vector/kit';
import { clueSpots, DOODLES, type Mark, PAINTS, type StyleId, type WallDoc } from './model';
import { fontOf, type Sprayed, sprayDoodle, sprayEmblem, sprayWord } from './spray';
import { lightShapes, wallArt } from './walls';

/** 舊塗鴉的字：都是編的 */
const OLD = [
  'KAZE',
  'ZERO',
  'MOTH',
  'ASH',
  'VOID',
  'RUST',
  'ECHO',
  '夜',
  '無名',
  'NEMO',
  'SIX',
  '影',
  'DUSK',
  '404',
  'HALO',
  '貓',
  'KURO',
  'MINT',
  '風',
  'JINX',
  'SALT',
  '雨',
  'TK',
  'OWL',
  '我來過',
  'LUCKY',
  'GHOST',
  '火',
  'SODA',
  '別信',
  'NOVA',
  '七',
];
const OLD_STYLES: readonly StyleId[] = [
  'tag',
  'tag',
  'spray',
  'scratch',
  'bubble',
  'tag',
  'stencil',
  'drip',
];

export function oldMarks(d: WallDoc): Mark[] {
  const r = createRandom(`old-${d.seed}`);
  const words = d.words
    .split('\n')
    .map((w) => w.trim().slice(0, 12))
    .filter(Boolean);
  const list = words.length ? words : OLD;
  const n = Math.round((d.noise / 100) * 70 * Math.max(0.4, (d.width * d.height) / 1_440_000));
  return Array.from({ length: n }, (_, i): Mark => {
    const doodle = r.next() < 0.22;
    const paint = r.pick(PAINTS);
    return {
      id: `old-${i}`,
      kind: doodle ? 'doodle' : 'word',
      text: r.pick(list),
      doodle: r.pick(DOODLES),
      emblem: 'raven',
      style: r.pick(OLD_STYLES),
      font: 'auto',
      colors: [...paint],
      size: Math.round(r.range(34, 105) * (r.next() < 0.12 ? 1.8 : 1)),
      x: r.range(0, 100),
      y: r.range(4, 98),
      tilt: Math.round(r.range(-22, 14)),
      drips: Math.round(r.range(0, 30)),
    };
  });
}
/** 要先載入的字型與字 */
export function fontsOf(d: WallDoc): { fonts: [string, number][]; chars: string } {
  const words = [...oldMarks(d), ...d.marks].filter((m) => m.kind === 'word' && m.text);
  const seen = new Map<string, [string, number]>();
  for (const m of words) {
    const f = fontOf(m.style, m.font, m.text);
    seen.set(`${f.family}-${f.weight}`, [f.family, f.weight]);
  }
  return { fonts: [...seen.values()], chars: words.map((m) => m.text).join('') };
}
const cache = new Map<string, Sprayed>();
function sprayed(m: Mark, seed: number, tint: ReadonlyMap<number, string>, tick: number): Sprayed {
  const key = JSON.stringify([
    m.id,
    m.kind,
    m.text,
    m.doodle,
    m.emblem,
    m.style,
    m.font,
    m.colors,
    m.size,
    m.drips,
    seed,
    [...tint],
    tick,
  ]);
  let hit = cache.get(key);
  if (!hit) {
    hit =
      m.kind === 'word'
        ? sprayWord(m, seed, tint)
        : m.kind === 'doodle'
          ? sprayDoodle(m, seed)
          : sprayEmblem(m, seed);
    if (cache.size > 160) cache.delete(cache.keys().next().value!);
    cache.set(key, hit);
  }
  return hit;
}
const NO_TINT: ReadonlyMap<number, string> = new Map();
const put = (s: Sprayed, x: number, y: number, tilt: number, opacity: number): Shape => ({
  type: 'group',
  x,
  y,
  rotate: tilt,
  opacity,
  items: [
    {
      type: 'image',
      source: s.canvas,
      x: -s.canvas.width / 2,
      y: -s.canvas.height / 2,
      w: s.canvas.width,
      h: s.canvas.height,
    },
  ],
});
export interface Placed {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}
/** 拖曳用的範圍（照傾斜後的外框） */
export function placed(d: WallDoc, tick: number): Placed[] {
  const tints = tintsOf(d);
  return d.marks.map((m) => {
    const s = sprayed(m, d.seed, tints.get(m.id) ?? NO_TINT, tick);
    const a = (m.tilt * Math.PI) / 180;
    const [c, n] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
    return {
      id: m.id,
      x: (m.x / 100) * d.width,
      y: (m.y / 100) * d.height,
      w: s.w * c + s.h * n,
      h: s.w * n + s.h * c,
    };
  });
}
function tintsOf(d: WallDoc): Map<string, Map<number, string>> {
  const out = new Map<string, Map<number, string>>();
  if (!d.clue.trim() || !d.clueTint) return out;
  for (const [id, list] of clueSpots(d).spots)
    out.set(id, new Map(list.map((i) => [i, d.clueColor])));
  return out;
}
/** answer：GM 的那一張，暗號的字圈起來、標順序 */
export function wallPicture(d: WallDoc, tick = 0, answer = false): Picture {
  const { width: w, height: h } = d;
  const art = wallArt(d.wall, w, h, d.wallColor, d.wear, d.seed);
  const tints = tintsOf(d);
  const r = createRandom(`fade-${d.seed}`);
  const fade = 1 - (d.wear / 100) * 0.45;
  const items: Shape[] = [
    ...art.under,
    ...oldMarks(d).map((m) =>
      put(
        sprayed(m, d.seed, NO_TINT, tick),
        (m.x / 100) * w,
        (m.y / 100) * h,
        m.tilt,
        r.range(0.45, 0.85) * fade,
      ),
    ),
    ...d.marks.map((m) =>
      put(
        sprayed(m, d.seed, tints.get(m.id) ?? NO_TINT, tick),
        (m.x / 100) * w,
        (m.y / 100) * h,
        m.tilt,
        m.style === 'poster' && m.kind === 'word' ? 1 : 0.97 * (1 - (d.wear / 100) * 0.25),
      ),
    ),
    ...art.over,
    ...lightShapes(d.light, w, h),
  ];
  if (answer) {
    items.push(rect(0, 0, w, h, { fill: '#000000', opacity: 0.35 }));
    const { spots } = clueSpots(d);
    const order = Array.from(d.clue.replace(/\s/g, ''));
    /* 照暗號的順序編號 */
    const left = new Map([...spots].map(([id, list]) => [id, [...list]]));
    order.forEach((c, n) => {
      for (const m of d.marks) {
        const list = left.get(m.id);
        const chars = Array.from(m.text);
        const k = list?.findIndex((i) => chars[i]!.toLowerCase() === c.toLowerCase()) ?? -1;
        if (!list || k < 0) continue;
        const [i] = list.splice(k, 1);
        const s = sprayed(m, d.seed, tints.get(m.id) ?? NO_TINT, tick);
        const at = s.letters[i!]!;
        const a = (m.tilt * Math.PI) / 180;
        const x = (m.x / 100) * w + at.x * Math.cos(a) - at.y * Math.sin(a);
        const y = (m.y / 100) * h + at.x * Math.sin(a) + at.y * Math.cos(a);
        const t = Math.max(18, at.r * 0.34);
        items.push(
          circle(x, y, at.r, { stroke: '#ffffff', width: 7 }),
          circle(x, y, at.r, { stroke: '#ffd400', width: 4 }),
          circle(x + at.r * 0.75, y - at.r * 0.75, t, {
            fill: '#ffd400',
            stroke: '#1a1400',
            width: 2.5,
          }),
          text(String(n + 1), x + at.r * 0.75, y - at.r * 0.75 + t * 0.36, t * 1.1, {
            weight: 900,
            anchor: 'middle',
            fill: '#1a1400',
          }),
        );
        break;
      }
    });
  }
  return { width: w, height: h, items };
}
