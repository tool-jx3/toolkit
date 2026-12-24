/** 隨機做一首短曲：同一個編號、同一種心情永遠是同一首。改規則會讓舊編號變成別首。 */
import { createRandom } from '@/core/timeline/random';
import { type Arp, accompany, type Chord, HIGH, type Note, TICKS, tidy } from './music';
import type { Tune } from './songs';

export const MOOD_IDS = ['sweet', 'lonely', 'fairy', 'night', 'eerie', 'festive'] as const;
export type MoodId = (typeof MOOD_IDS)[number];
interface Mood {
  /** 音階（半音） */
  scale: readonly number[];
  /** 和弦走法：每小節一個，數字是音階的第幾級（0 起算） */
  ways: readonly (readonly number[])[];
  bpm: readonly [number, number];
  bars: readonly number[];
  arps: readonly Arp[];
  /** 旋律的節奏（一小節） */
  beats3: readonly (readonly number[])[];
  beats4: readonly (readonly number[])[];
  names: readonly string[];
}
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const SOFT3 = [[2, 1], [1, 1, 1], [1.5, 0.5, 1], [3]];
const SOFT4 = [
  [2, 1, 1],
  [1, 1, 2],
  [1.5, 0.5, 2],
  [1, 1, 1, 1],
  [3, 1],
];
export const MOODS: Record<MoodId, Mood> = {
  sweet: {
    scale: MAJOR,
    ways: [
      [0, 4, 5, 3],
      [0, 5, 3, 4],
      [0, 2, 3, 4],
      [0, 3, 0, 4],
    ],
    bpm: [84, 104],
    bars: [3, 4],
    arps: ['alberti', 'roll'],
    beats3: SOFT3,
    beats4: SOFT4,
    names: ['午後的信', '借來的春天', '窗邊的位子', '給你的花'],
  },
  lonely: {
    scale: MINOR,
    ways: [
      [0, 5, 2, 6],
      [0, 3, 0, 4],
      [0, 6, 5, 4],
      [0, 2, 5, 3],
    ],
    bpm: [62, 80],
    bars: [3, 4],
    arps: ['roll', 'alberti'],
    beats3: SOFT3,
    beats4: SOFT4,
    names: ['空房間', '沒寄出的信', '最後一班車', '她留下的東西'],
  },
  fairy: {
    scale: [0, 2, 4, 6, 7, 9, 11],
    ways: [
      [0, 1, 0, 4],
      [0, 1, 4, 0],
      [0, 4, 1, 0],
    ],
    bpm: [104, 132],
    bars: [3],
    arps: ['waltz', 'roll'],
    beats3: [
      [1, 1, 1],
      [0.5, 0.5, 1, 1],
      [1, 0.5, 0.5, 1],
      [2, 1],
    ],
    beats4: SOFT4,
    names: ['月亮上的舞會', '糖霜城堡', '迷路的精靈', '旋轉木馬'],
  },
  night: {
    scale: [0, 2, 4, 7, 9],
    ways: [
      [0, 3, 0, 4],
      [0, 4, 3, 0],
      [0, 2, 3, 0],
    ],
    bpm: [56, 72],
    bars: [3, 4],
    arps: ['roll', 'sparse'],
    beats3: [[2, 1], [3], [1.5, 1.5]],
    beats4: [[2, 2], [3, 1], [4], [1, 1, 2]],
    names: ['流星經過', '關燈以後', '雪停了', '夜航'],
  },
  eerie: {
    scale: [0, 1, 3, 5, 6, 8, 11],
    ways: [
      [0, 1, 0, 6],
      [0, 4, 0, 1],
      [0, 5, 4, 1],
    ],
    bpm: [58, 78],
    bars: [3, 4],
    arps: ['sparse', 'waltz'],
    beats3: [
      [1, 1, 1],
      [2, 1],
      [1.5, 0.5, 1],
    ],
    beats4: [
      [1, 1, 2],
      [1.5, 0.5, 1, 1],
      [2, 2],
    ],
    names: ['二樓的腳步聲', '別回頭', '娃娃在數數', '第十三個音'],
  },
  festive: {
    scale: MAJOR,
    ways: [
      [0, 3, 4, 0],
      [0, 0, 3, 4],
      [0, 4, 0, 4],
    ],
    bpm: [120, 152],
    bars: [4, 3],
    arps: ['alberti', 'waltz'],
    beats3: [
      [1, 1, 1],
      [1, 0.5, 0.5, 1],
      [2, 1],
    ],
    beats4: [
      [1, 1, 1, 1],
      [1, 0.5, 0.5, 1, 1],
      [1, 1, 2],
      [0.5, 0.5, 1, 1, 1],
    ],
    names: ['雪橇與鈴', '廣場的攤車', '開門迎客', '煙火之前'],
  },
};

export function compose(mood: MoodId, seed: number): Tune {
  const m = MOODS[mood];
  const r = createRandom(`music-box:${mood}:${seed}`);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(r.next() * list.length)]!;
  const bar = pick(m.bars);
  const key = Math.floor(r.next() * 8) - 3;
  const n = m.scale.length;
  /** 音階的第幾個音 → MIDI（0 是主音，C5 附近） */
  const at = (d: number) => 72 + key + 12 * Math.floor(d / n) + m.scale[((d % n) + n) % n]!;
  const seven = n === 5 ? MAJOR : m.scale;
  const chord = (deg: number): Chord => {
    const tone = (k: number) =>
      seven[(deg + k) % 7]! + 12 * Math.floor((deg + k) / 7) - seven[deg % 7]!;
    return { root: (72 + key + seven[deg % 7]!) % 12, tones: [0, tone(2), tone(4)] };
  };
  const shapes = bar === 3 ? m.beats3 : m.beats4;
  const arp = pick(m.arps);
  const wayA = pick(m.ways);
  const wayB = pick(m.ways.filter((w) => w !== wayA));
  /** 四小節的一句：強拍落在和弦音上，其他一步一步走 */
  const phrase = (way: readonly number[], from: number, close: boolean) => {
    let d = from;
    const first = pick(shapes);
    return way.map((deg, i) => {
      const c = chord(deg);
      const inside = (x: number) => c.tones.some((t) => (c.root + t) % 12 === at(x) % 12);
      const last = i === way.length - 1;
      const beats = last ? [bar] : i % 2 === 0 ? first : pick(shapes);
      let b = 0;
      return beats.map((len, j) => {
        d += j === 0 && i > 0 ? pick([-2, -1, 1, 2]) : j ? pick([-1, -1, 1, 1, 2, -2, 0]) : 0;
        d = Math.max(-2, Math.min(n + 4, d));
        if (j === 0 || len >= 2) for (let k = 0; k < 7 && !inside(d); k++) d += d > 4 ? -1 : 1;
        if (last && close) d = d > n / 2 ? n : 0;
        const note = { beat: i * bar + b, d };
        b += len;
        return note;
      });
    });
  };
  const start = pick([2, 4, n]);
  const a = phrase(wayA, start, false);
  const a2 = a.map((x) => x.map((y) => ({ ...y })));
  const end = a2.at(-1)!;
  end[0]!.d = end[0]!.d > n / 2 ? n : 0;
  const plan = [
    { tune: a, way: wayA },
    { tune: a2, way: [...wayA.slice(0, 3), 0] },
    { tune: phrase(wayB, pick([n, n + 1, 5]), false), way: wayB },
    { tune: a2, way: [...wayA.slice(0, 3), 0] },
  ];
  const notes: Note[] = [];
  plan.forEach(({ tune, way }, i) => {
    const base = i * 4 * bar;
    for (const x of tune.flat())
      notes.push({
        t: Math.round((base + x.beat) * TICKS),
        p: at(x.d) + (at(x.d) + 12 > HIGH ? 0 : 12),
      });
    way.forEach((deg, k) => {
      notes.push(...accompany(chord(deg), base + k * bar, bar, arp));
    });
  });
  const beats = 16 * bar;
  return {
    title: pick(m.names),
    bpm: Math.round(m.bpm[0] + r.next() * (m.bpm[1] - m.bpm[0])),
    bar,
    pickup: 0,
    beats,
    notes: tidy(notes, beats),
  };
}
