/** 文件：調整中的礦石、場景、道具卡、自己做的礦石、玩家的網頁。種植的進度與圖鑑在 session.ts（不列入復原）。 */
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import type { Sprout } from './grow';
import {
  ARRANGES,
  DRIFTS,
  type Drift,
  type GemLook,
  type GemScene,
  HABITS,
  INSIDES,
  LAMPS,
  type Lamp,
  LUSTERS,
  PLAIN_LOOK,
  ROCKS,
  STAGES,
  type StageKind,
  ZONES,
} from './look';
import {
  FEEDS,
  type FeedId,
  type Need,
  SEEDS,
  type SeedId,
  SPECIES,
  type Species,
  speciesLook,
} from './species';

export const TOOL_ID = 'mineral-garden';

export interface Gem {
  name: string;
  sub: string;
  no: string;
  rarity: number;
  /** 一行一項「名稱：內容」 */
  facts: string;
  text: string;
  look: GemLook;
}
/** 自己做的礦石：種在哪一種種子、要什麼養分 */
export interface OwnGem extends Gem {
  id: string;
  seed: SeedId;
  need: Need;
}
export const ASPECTS = ['1:1', '4:3', '3:4', '16:9', '9:16'] as const;
export type Aspect = (typeof ASPECTS)[number];
export const MOVES = ['turn', 'sway', 'still', 'grow'] as const;
export type Move = (typeof MOVES)[number];
export const CARDS = ['label', 'page', 'night'] as const;
export type CardStyle = (typeof CARDS)[number];
export const POOLS = ['all', 'own'] as const;
export type Pool = (typeof POOLS)[number];

export interface GardenDoc {
  gem: Gem;
  stage: StageKind;
  lamp: Lamp;
  lampColor: string;
  turn: number;
  high: number;
  power: number;
  drift: Drift;
  drifting: number;
  backdrop: boolean;
  back1: string;
  back2: string;
  aspect: Aspect;
  move: Move;
  seconds: number;
  card: CardStyle;
  cardColor: string;
  maker: string;
  /** 3D 檔的高度（公釐） */
  mm: number;
  own: OwnGem[];
  play: {
    title: string;
    intro: string;
    days: number;
    seeds: SeedId[];
    pool: Pool;
    /** 圖鑑裡給不給提示 */
    hints: boolean;
    /** 種出這一顆（自己做的 id 或圖鑑的 id）就顯示訊息；空的＝沒有 */
    goal: string;
    goalText: string;
  };
}

export const MAX_OWN = 24;
export const speciesNo = (s: Species): string => String(SPECIES.indexOf(s) + 1).padStart(2, '0');
export const gemOf = (s: Species, seed?: number): Gem => ({
  name: s.name,
  sub: s.sub,
  no: speciesNo(s),
  rarity: s.rarity,
  facts: s.facts,
  text: s.text,
  look: speciesLook(s, seed),
});
export const speciesById = (id: string): Species | undefined => SPECIES.find((s) => s.id === id);

export const initialDoc = (): GardenDoc => ({
  gem: gemOf(speciesById('amethyst') as Species),
  stage: 'island',
  lamp: 'day',
  lampColor: '#fff0d0',
  turn: -42,
  high: 44,
  power: 100,
  drift: 'firefly',
  drifting: 35,
  backdrop: true,
  back1: '#e4f3fb',
  back2: '#9cc3dd',
  aspect: '4:3',
  move: 'turn',
  seconds: 6,
  card: 'label',
  cardColor: '#7a4fc0',
  maker: '',
  mm: 80,
  own: [],
  play: {
    title: '礦石園',
    intro: '選一顆種子種下去，每天給它一樣東西。\n長成什麼，要看你給了什麼。',
    days: 5,
    seeds: [...SEEDS],
    pool: 'all',
    hints: true,
    goal: '',
    goalText: '石頭的背面刻著一行字：「鑰匙在鐘塔的第三個齒輪裡。」',
  },
});

export function normalLook(raw: unknown, f: GemLook = PLAIN_LOOK): GemLook {
  const d = asRecord(raw);
  const pct = (k: keyof GemLook, max = 100) => asNumber(d[k], f[k] as number, 0, max);
  return {
    habit: asOneOf(d.habit, HABITS, f.habit),
    arrange: asOneOf(d.arrange, ARRANGES, f.arrange),
    count: asInt(d.count, f.count, 1, 40),
    size: asNumber(d.size, f.size, 40, 140),
    vary: pct('vary'),
    slender: asNumber(d.slender, f.slender, 40, 250),
    lean: pct('lean'),
    rough: pct('rough'),
    seed: asInt(d.seed, f.seed, 1, 99999),
    zone: asOneOf(d.zone, ZONES, f.zone),
    low: asHex(d.low, f.low),
    mid: asHex(d.mid, f.mid),
    high: asHex(d.high, f.high),
    bands: asInt(d.bands, f.bands, 1, 12),
    clear: pct('clear'),
    depth: pct('depth', 200),
    luster: asOneOf(d.luster, LUSTERS, f.luster),
    film: pct('film'),
    lines: pct('lines'),
    edge: pct('edge'),
    inside: asOneOf(d.inside, INSIDES, f.inside),
    much: pct('much'),
    insideColor: asHex(d.insideColor, f.insideColor),
    glow: pct('glow'),
    glowColor: asHex(d.glowColor, f.glowColor),
    pulse: asBool(d.pulse, f.pulse),
    uv: pct('uv'),
    uvColor: asHex(d.uvColor, f.uvColor),
    rock: asOneOf(d.rock, ROCKS, f.rock),
    rockSize: pct('rockSize'),
    druse: pct('druse'),
    sparkle: pct('sparkle'),
  };
}
function normalGem(raw: unknown, f: Gem): Gem {
  const d = asRecord(raw);
  return {
    name: asText(d.name, f.name, 20),
    sub: asText(d.sub, f.sub, 40),
    no: asText(d.no, f.no, 8),
    rarity: asInt(d.rarity, f.rarity, 0, 5),
    facts: asText(d.facts, f.facts, 200),
    text: asText(d.text, f.text, 240),
    look: normalLook(d.look, f.look),
  };
}
export function normalNeed(raw: unknown): Need {
  const d = asRecord(raw);
  const out: Need = {};
  for (const k of FEEDS) {
    const n = asInt(d[k], 0, 0, 7);
    if (n) out[k as FeedId] = n;
  }
  return out;
}
export function normalize(raw: unknown): GardenDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const p = asRecord(d.play);
  const seeds = asArray(p.seeds).filter((s): s is SeedId => SEEDS.includes(s as SeedId));
  const ids = new Set<string>();
  return {
    gem: normalGem(d.gem, f.gem),
    stage: asOneOf(d.stage, STAGES, f.stage),
    lamp: asOneOf(d.lamp, LAMPS, f.lamp),
    lampColor: asHex(d.lampColor, f.lampColor),
    turn: asNumber(d.turn, f.turn, -180, 180),
    high: asNumber(d.high, f.high, -10, 90),
    power: asNumber(d.power, f.power, 0, 200),
    drift: asOneOf(d.drift, DRIFTS, f.drift),
    drifting: asNumber(d.drifting, f.drifting, 0, 100),
    backdrop: asBool(d.backdrop, f.backdrop),
    back1: asHex(d.back1, f.back1),
    back2: asHex(d.back2, f.back2),
    aspect: asOneOf(d.aspect, ASPECTS, f.aspect),
    move: asOneOf(d.move, MOVES, f.move),
    seconds: asNumber(d.seconds, f.seconds, 2, 12),
    card: asOneOf(d.card, CARDS, f.card),
    cardColor: asHex(d.cardColor, f.cardColor),
    maker: asText(d.maker, f.maker, 30),
    mm: asInt(d.mm, f.mm, 20, 250),
    own: asArray(d.own)
      .slice(0, MAX_OWN)
      .map((v, i) => {
        const o = asRecord(v);
        let id = asText(o.id, '', 40) || `own-${i}`;
        while (ids.has(id) || speciesById(id)) id = `${id}-${i}`;
        ids.add(id);
        return {
          ...normalGem(v, f.gem),
          id,
          seed: asOneOf(o.seed, SEEDS, 'dew'),
          need: normalNeed(o.need),
        };
      }),
    play: {
      title: asText(p.title, f.play.title, 30),
      intro: asText(p.intro, f.play.intro, 200),
      days: asInt(p.days, f.play.days, 3, 7),
      seeds: seeds.length ? SEEDS.filter((s) => seeds.includes(s)) : f.play.seeds,
      pool: asOneOf(p.pool, POOLS, f.play.pool),
      hints: asBool(p.hints, f.play.hints),
      goal: asText(p.goal, f.play.goal, 40),
      goalText: asText(p.goalText, f.play.goalText, 200),
    },
  };
}
export const tool = createDocTool<GardenDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

export const sceneOf = (d: GardenDoc): GemScene => ({
  stage: d.stage,
  lamp: d.lamp,
  lampColor: d.lampColor,
  turn: d.turn,
  high: d.high,
  power: d.power,
  drift: d.drift,
  drifting: d.drifting,
  back: d.backdrop ? [d.back1, d.back2] : null,
});
export const aspectOf = (a: Aspect): number => {
  const [w, h] = a.split(':').map(Number) as [number, number];
  return w / h;
};

/** 種得出來的一種：圖鑑裡的，或自己做的 */
export interface Kind extends Sprout {
  gem: Gem;
  cm: number;
}
export const speciesKind = (s: Species): Kind => ({
  id: s.id,
  seed: s.seed,
  need: s.need,
  rarity: s.rarity,
  cm: s.cm,
  gem: gemOf(s),
});
export const ownKind = (o: OwnGem): Kind => ({
  id: o.id,
  seed: o.seed,
  need: o.need,
  rarity: o.rarity,
  own: true,
  cm: 5,
  gem: {
    name: o.name,
    sub: o.sub,
    no: o.no,
    rarity: o.rarity,
    facts: o.facts,
    text: o.text,
    look: o.look,
  },
});
const BOOK: readonly Kind[] = SPECIES.map(speciesKind);
export const kindsOf = (own: readonly OwnGem[], pool: Pool = 'all'): Kind[] => [
  ...own.map(ownKind),
  ...(pool === 'all' ? BOOK : []),
];

/** 依照種子選幾種以後，玩家的網頁真的種得出來的 */
export const playKinds = (d: Pick<GardenDoc, 'own' | 'play'>): Kind[] =>
  kindsOf(d.own, d.play.pool).filter((k) => !k.seed || d.play.seeds.includes(k.seed));
