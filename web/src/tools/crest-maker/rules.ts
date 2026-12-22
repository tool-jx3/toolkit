/** 顏色規則、文字說明（中文的紋章記述）、隨機產生 */
import { createRandom } from '@/core/timeline/random';
import { EMBLEM_GROUPS, type EmblemId, emblemName } from '@/core/vector/emblems';
import {
  type ChargeDef,
  COLOURS,
  type CrestDoc,
  METALS,
  type Ordinary,
  type Partition,
  type Place,
  SHIELDS,
  type Solid,
  type Tincture,
} from './model';
import {
  ORDINARY_LABEL,
  PARTITION_LABEL,
  PLACE_LABEL,
  SHIELD_LABEL,
  TINCTURE_LABEL,
} from './strings';

type Kind = 'metal' | 'colour' | 'fur';
export const kindOf = (t: Tincture): Kind =>
  (METALS as readonly string[]).includes(t)
    ? 'metal'
    : (COLOURS as readonly string[]).includes(t)
      ? 'colour'
      : 'fur';

const fieldOf = (d: CrestDoc): Tincture[] =>
  d.partition === 'plain' ? [d.field] : [d.field, d.field2];

/** 上面的顏色和底下的（可能好幾個）都是同一類＝看不清楚；毛皮放哪裡都可以 */
const clash = (top: Tincture, under: readonly Tincture[]): boolean =>
  kindOf(top) !== 'fur' && under.every((u) => kindOf(u) === kindOf(top));

/** 圖案的底下是什麼 */
function under(d: CrestDoc, c: ChargeDef): Tincture[] {
  const on: Partial<Record<Ordinary, readonly Place[]>> = {
    pale: ['center'],
    fess: ['center'],
    bend: ['center'],
    bendSinister: ['center'],
    cross: ['center'],
    saltire: ['center'],
    pile: ['center', 'chief'],
    chief: ['chief', 'canton'],
    base: ['base'],
    canton: ['canton'],
  };
  const hit = on[d.ordinary]?.includes(c.place) && (c.place !== 'center' || c.count === 1);
  if (hit) return [d.ordinaryTincture];
  /* 四分的時候，一格裡只有一種底色 */
  if (d.partition === 'quarterly') {
    if (c.place === 'q1' || c.place === 'q4' || c.place === 'canton') return [d.field];
    if (c.place === 'q2' || c.place === 'q3') return [d.field2];
  }
  return fieldOf(d);
}

const why = (top: string, a: Tincture, bottom: readonly Tincture[]) =>
  `${top}（${TINCTURE_LABEL[a]}）和底下（${bottom.map((b) => TINCTURE_LABEL[b]).join('、')}）${
    kindOf(a) === 'metal' ? '都是金屬色' : '都是深色'
  }，遠看會糊在一起。`;

/** 紋章的顏色規則：金屬色（金、銀）不疊金屬色，深色不疊深色 */
export function ruleIssues(d: CrestDoc): string[] {
  const out: string[] = [];
  if (d.ordinary !== 'none' && clash(d.ordinaryTincture, fieldOf(d)))
    out.push(why(ORDINARY_LABEL[d.ordinary], d.ordinaryTincture, fieldOf(d)));
  for (const c of d.charges) {
    const u = under(d, c);
    if (clash(c.tincture, u)) out.push(why(emblemName(c.emblem), c.tincture, u));
  }
  return [...new Set(out)];
}

const COUNT = ['', '一', '兩', '三', '四', '五', '六', '七', '八'];

/** 「盾形盾，藍底……」 */
export function describe(d: CrestDoc): string {
  const t = TINCTURE_LABEL;
  const parts = [
    `${SHIELD_LABEL[d.shield]}`,
    d.partition === 'plain'
      ? `${t[d.field]}底`
      : `${PARTITION_LABEL[d.partition]}，${t[d.field]}與${t[d.field2]}`,
  ];
  if (d.ordinary !== 'none') parts.push(`${t[d.ordinaryTincture]}色${ORDINARY_LABEL[d.ordinary]}`);
  for (const c of d.charges)
    parts.push(
      `${c.place === 'center' ? '' : `${PLACE_LABEL[c.place]}有`}${COUNT[c.count]}個${t[c.tincture]}色${emblemName(c.emblem)}`,
    );
  if (d.motto.trim()) parts.push(`格言「${d.motto.trim()}」`);
  return `${parts.join('；')}。`;
}

const PARTS: readonly (readonly [Partition, number])[] = [
  ['plain', 9],
  ['perPale', 3],
  ['perFess', 3],
  ['perBend', 2],
  ['perChevron', 1.5],
  ['perSaltire', 1],
  ['quarterly', 3],
  ['gyronny', 0.7],
  ['paly', 1.2],
  ['barry', 1.2],
  ['bendy', 1],
  ['chequy', 1],
  ['lozengy', 0.7],
];
const ORDS: readonly (readonly [Ordinary, number])[] = [
  ['none', 7],
  ['pale', 1],
  ['fess', 2],
  ['bend', 2],
  ['chevron', 2.4],
  ['cross', 1.6],
  ['saltire', 1.2],
  ['chief', 2],
  ['pile', 0.8],
  ['bordure', 1.6],
  ['orle', 0.6],
];

/** 隨機一面；同一個種子一定是同一面，而且符合顏色規則。盾形、冠冕、格言等盾外的東西沿用 */
export function randomCrest(base: CrestDoc, seed: number, shuffleShield = false): CrestDoc {
  const r = createRandom(`crest-${seed}`);
  const weigh = <T>(list: readonly (readonly [T, number])[]): T => {
    let n = r.next() * list.reduce((a, [, w]) => a + w, 0);
    for (const [v, w] of list) {
      n -= w;
      if (n <= 0) return v;
    }
    return (list[0] as readonly [T, number])[0];
  };
  const metal = (): Solid => r.pick(METALS);
  const colour = (): Solid =>
    weigh([
      ['gules', 4],
      ['azure', 4],
      ['sable', 3],
      ['vert', 2.4],
      ['purpure', 1],
      ['tenne', 0.4],
      ['sanguine', 0.6],
    ] as const);
  const partition = weigh(PARTS);
  const dark = r.next() < 0.68;
  /* 條紋、方格一定要一深一淺；兩三塊的分割可以都是深色 */
  const mixed =
    ['paly', 'barry', 'bendy', 'chequy', 'lozengy', 'gyronny'].includes(partition) ||
    r.next() < 0.45;
  let field: Tincture = dark ? colour() : metal();
  if (partition === 'plain' && r.next() < 0.1) field = r.pick(['ermine', 'vair'] as const);
  let field2: Tincture = mixed ? (dark ? metal() : colour()) : dark ? colour() : metal();
  for (let i = 0; field2 === field && i < 9; i++)
    field2 = kindOf(field) === 'metal' ? (field === 'or' ? 'argent' : 'or') : colour();
  /** 和底下分得出來的顏色；avoid 是旁邊條帶的顏色，能不一樣就不一樣 */
  const contrast = (u: readonly Tincture[], avoid?: Tincture): Solid => {
    for (let i = 0; i < 6; i++) {
      const c = one(u);
      if (c !== avoid) return c;
    }
    return one(u);
  };
  const one = (u: readonly Tincture[]): Solid => {
    const kinds = u.map(kindOf);
    if (kinds.every((k) => k === 'metal')) return colour();
    if (kinds.every((k) => k === 'colour')) return metal();
    /* 毛皮、深淺都有：挑一個沒用過的深色 */
    for (let i = 0; i < 9; i++) {
      const c = colour();
      if (!u.includes(c)) return c;
    }
    return 'gules';
  };
  const under0: Tincture[] = partition === 'plain' ? [field] : [field, field2];
  const busy = ['chequy', 'lozengy', 'gyronny', 'paly', 'barry', 'bendy'].includes(partition);
  const ordinary = weigh(ORDS);
  const d: CrestDoc = {
    ...structuredClone(base),
    seed,
    partition,
    stripes: r.pick([6, 6, 8]),
    field,
    field2,
    ordinary,
    ordinaryTincture: contrast(under0),
    ordinaryWidth: 85,
    charges: [],
  };
  if (shuffleShield) d.shield = r.pick(SHIELDS.filter((s) => s !== 'banner'));
  /* 幾何圖形少一點，動物、器物多一點 */
  const pickEmblem = (): EmblemId =>
    r.pick(EMBLEM_GROUPS[r.int(0, EMBLEM_GROUPS.length - 1)]?.ids ?? ['star5']);
  const add = (place: Place, count: number, size = 100) => {
    const c: ChargeDef = {
      id: `r${d.charges.length}`,
      emblem: pickEmblem(),
      tincture: 'or',
      place,
      count,
      size,
      mirror: false,
    };
    c.tincture = contrast(under(d, c), d.ordinary === 'none' ? undefined : d.ordinaryTincture);
    d.charges.push(c);
  };
  if (partition === 'quarterly' && ordinary === 'none') {
    add('q1', 1);
    d.charges.push({ ...(d.charges[0] as ChargeDef), id: 'r1', place: 'q4' });
    add('q2', 1);
    d.charges.push({ ...(d.charges[2] as ChargeDef), id: 'r3', place: 'q3' });
  } else if (ordinary === 'chief') {
    if (r.next() < 0.7) add('chief', r.pick([1, 2, 3, 3]), 90);
    if (!busy) add('center', 1, 80);
  } else if (ordinary === 'chevron') {
    if (!busy) add('center', 3, 78);
  } else if (['pale', 'fess', 'bend', 'cross', 'saltire', 'pile'].includes(ordinary)) {
    if (r.next() < 0.6) add('center', 1, 42);
    if (
      !busy &&
      ordinary !== 'pile' &&
      ordinary !== 'fess' &&
      r.next() < 0.4 &&
      (ordinary === 'cross' || ordinary === 'pale')
    ) {
      add('dexter', 1, 75);
      d.charges.push({
        ...(d.charges[d.charges.length - 1] as ChargeDef),
        id: 'rs',
        place: 'sinister',
      });
    }
  } else if (!busy || r.next() < 0.3)
    add(
      'center',
      r.pick([1, 1, 1, 2, 3, 3, 4, 6]),
      ordinary === 'bordure' || ordinary === 'orle' ? 66 : 92,
    );
  return d;
}
