/**
 * 手冊的規則與炸彈上的機關（純計算）。規則由手冊編號決定、機關由炸彈編號決定；
 * 每個機關都用手冊的規則算出唯一的答案。
 */
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { createRandom, type Random, shuffled } from '@/core/vector/kit';

export const MODULE_KINDS = ['wires', 'symbols', 'letters', 'switches'] as const;
export type ModuleKind = (typeof MODULE_KINDS)[number];

export const COLORS = [
  { id: 'red', name: '紅', hex: '#d9342b' },
  { id: 'blue', name: '藍', hex: '#2f6fe0' },
  { id: 'yellow', name: '黃', hex: '#f0c419' },
  { id: 'green', name: '綠', hex: '#2fa84f' },
  { id: 'white', name: '白', hex: '#f3f1ea' },
  { id: 'black', name: '黑', hex: '#2a2a2e' },
] as const;
export type ColorId = (typeof COLORS)[number]['id'];
export const colorOf = (id: ColorId) => COLORS.find((c) => c.id === id)!;

export interface Bomb {
  serial: string;
  batteries: number;
}
export const lastDigit = (b: Bomb): number => Number(b.serial.at(-1));

/* ---------- 電線 ---------- */
export type WireTest =
  | { kind: 'none' | 'one' | 'many' | 'first' | 'last'; color: ColorId }
  | { kind: 'odd' }
  | { kind: 'battery'; min: number };
export type WireCut =
  | { kind: 'nth'; n: number }
  | { kind: 'last' }
  | { kind: 'firstOf' | 'lastOf'; color: ColorId };
export interface WireRule {
  test: WireTest | null;
  cut: WireCut;
}
const testWires = (t: WireTest | null, w: readonly ColorId[], b: Bomb): boolean => {
  if (!t) return true;
  switch (t.kind) {
    case 'odd':
      return lastDigit(b) % 2 === 1;
    case 'battery':
      return b.batteries >= t.min;
    case 'first':
      return w[0] === t.color;
    case 'last':
      return w.at(-1) === t.color;
  }
  const n = w.filter((c) => c === t.color).length;
  return t.kind === 'none' ? n === 0 : t.kind === 'one' ? n === 1 : n > 1;
};
/** 第一條符合的規則是第幾條、要剪哪一條線（從 0 算） */
export function solveWires(rules: readonly WireRule[], w: readonly ColorId[], b: Bomb) {
  const rule = rules.findIndex((r) => testWires(r.test, w, b));
  const c = rules[rule]!.cut;
  const cut =
    c.kind === 'nth'
      ? c.n
      : c.kind === 'last'
        ? w.length - 1
        : c.kind === 'firstOf'
          ? w.indexOf(c.color)
          : w.lastIndexOf(c.color);
  return { rule, cut };
}
function wireRules(r: Random): WireRule[] {
  const colors = shuffled(
    COLORS.map((c) => c.id),
    r,
  );
  const kinds = shuffled(['none', 'one', 'many', 'first', 'last'] as const, r).slice(0, 4);
  const tests: WireTest[] = kinds.map((kind, i) => ({ kind, color: colors[i]! }));
  tests.splice(
    r.int(1, 3),
    0,
    r.next() < 0.5 ? { kind: 'odd' } : { kind: 'battery', min: r.int(2, 3) },
  );
  const cut = (t: WireTest | null): WireCut => {
    /* 確定有那個顏色才說得出「第一條紅色的線」 */
    if (t && (t.kind === 'many' || t.kind === 'one' || t.kind === 'last' || t.kind === 'first'))
      if (r.next() < 0.45)
        return {
          kind: t.kind === 'many' ? (r.next() < 0.5 ? 'firstOf' : 'lastOf') : 'firstOf',
          color: t.color,
        };
    return r.next() < 0.25 ? { kind: 'last' } : { kind: 'nth', n: r.int(0, 3) };
  };
  return [...tests, null].map((test) => ({ test, cut: cut(test) }));
}

/* ---------- 手冊 ---------- */
export const WORDS: readonly string[] =
  `ALARM AMBER ANGEL BLADE BRICK CABIN CANDY CHAIN CLOCK CLOUD CROWN DEVIL DREAM EAGLE EARTH EMBER FLAME FLOOD
FROST GHOST GLASS GRAVE GREEN HEART HONEY HOTEL HOUSE IVORY JEWEL KNIFE LASER LEMON LIGHT MAGIC MERCY METAL MOTEL MOUSE
NIGHT NORTH OCEAN OPERA PAPER PEARL PHONE PIANO POWER QUEEN QUIET RADIO RAVEN RIVER ROUND SALTY SCALE SHADE SHARK SKULL
SMOKE SNAKE SOUTH SPACE STAGE STONE STORM SUGAR SWORD TABLE TIGER TOWER TRAIN VAULT VENOM VOICE WATCH WATER WHALE WHEAT
WHITE WITCH WORLD WOUND YOUTH ZEBRA`
    .split(/\s+/)
    .filter((w) => w.length === 5);
export const SWITCHES = 5;
export interface Manual {
  wires: WireRule[];
  symbols: { id: EmblemId; n: number }[];
  /** 序號最後一碼是奇數時由小到大（否則由大到小） */
  oddUp: boolean;
  words: string[];
  /** 每種顏色的燈提到哪幾個開關 */
  lamps: Record<ColorId, boolean[]>;
}
export function makeManual(seed: number): Manual {
  const r = createRandom(`manual-${seed}`);
  const numbers = shuffled(
    Array.from({ length: 90 }, (_, i) => i + 10),
    r,
  );
  const symbols = shuffled(EMBLEM_IDS, r)
    .slice(0, 24)
    .map((id, i) => ({ id, n: numbers[i]! }));
  const wires = wireRules(r);
  const seen = new Set<string>();
  const lamps = {} as Record<ColorId, boolean[]>;
  for (const c of COLORS) {
    let row: boolean[];
    do row = Array.from({ length: SWITCHES }, () => r.next() < 0.5);
    while (seen.has(row.join()) || row.every((v) => v) || row.every((v) => !v));
    seen.add(row.join());
    lamps[c.id] = row;
  }
  return {
    wires,
    symbols,
    oddUp: r.next() < 0.5,
    words: shuffled(WORDS, r).slice(0, 30).sort(),
    lamps,
  };
}

/* ---------- 炸彈 ---------- */
export type Module =
  | { kind: 'wires'; wires: ColorId[]; rule: number; cut: number }
  | { kind: 'symbols'; keys: { id: EmblemId; n: number }[]; order: number[] }
  | { kind: 'letters'; wheels: string[]; word: string }
  | { kind: 'switches'; lamps: [ColorId, ColorId]; start: boolean[]; up: boolean[] };

/** 轉輪拼得出來的單字 */
export const spelled = (wheels: readonly string[], words: readonly string[]): string[] =>
  words.filter((w) => [...w].every((c, i) => wheels[i]!.includes(c)));

export function makeBomb(seed: number): Bomb {
  const r = createRandom(`bomb-${seed}`);
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const c = (k: string) => k[r.int(0, k.length - 1)]!;
  return {
    serial: `${c(L)}${c(L)}${r.int(0, 9)}${c(L)}${c(L)}${r.int(0, 9)}`,
    batteries: r.int(0, 4),
  };
}

export function makeModule(kind: ModuleKind, m: Manual, b: Bomb, seed: string): Module {
  const r = createRandom(`module-${seed}-${kind}`);
  if (kind === 'wires') {
    /* 先決定要用到哪一條規則，找得到就用，免得每次都是第一條 */
    const want = r.int(0, m.wires.length - 1);
    const roll = () => Array.from({ length: r.int(4, 6) }, () => r.pick(COLORS).id);
    let wires = roll();
    for (let i = 0; i < 200 && solveWires(m.wires, wires, b).rule !== want; i++) wires = roll();
    return { kind, wires, ...solveWires(m.wires, wires, b) };
  }
  if (kind === 'symbols') {
    const keys = shuffled(m.symbols, r).slice(0, 4);
    const up = (lastDigit(b) % 2 === 1) === m.oddUp;
    const order = [0, 1, 2, 3].sort((x, y) => (keys[x]!.n - keys[y]!.n) * (up ? 1 : -1));
    return { kind, keys, order };
  }
  if (kind === 'letters') {
    const word = r.pick(m.words);
    const wheels = [...word].map((c, i) => {
      /* 其他字母也從手冊的字挑，才不會一眼看出來 */
      const others = [...new Set(m.words.map((w) => w[i]!))].filter((x) => x !== c);
      return [c, ...shuffled(others, r).slice(0, 5)];
    });
    for (;;) {
      const extra = spelled(
        wheels.map((w) => w.join('')),
        m.words,
      ).find((w) => w !== word);
      if (!extra) break;
      /* 拿掉讓別的字拼得出來的字母 */
      const at = [...extra].findIndex((c, i) => c !== word[i]);
      wheels[at] = wheels[at]!.filter((c) => c !== extra[at]);
    }
    return {
      kind,
      word,
      wheels: wheels.map((w, i) => {
        const list = shuffled(w, r);
        /* 一開始不要剛好就是答案 */
        if (list.length > 1 && list[0] === word[i]) list.push(list.shift()!);
        return list.join('');
      }),
    };
  }
  const lamps = shuffled(
    COLORS.map((c) => c.id),
    r,
  ).slice(0, 2) as [ColorId, ColorId];
  const up = m.lamps[lamps[0]].map((v, i) => v !== m.lamps[lamps[1]][i]);
  const start = up.map(() => r.next() < 0.5);
  if (start.every((v, i) => v === up[i])) start[0] = !start[0];
  return { kind, lamps, start, up };
}

/* ---------- 說明的文字 ---------- */
export function testText(t: WireTest | null): string {
  if (!t) return '以上都不是';
  if (t.kind === 'odd') return '序號最後一碼是奇數';
  if (t.kind === 'battery') return `電池有 ${t.min} 顆以上`;
  const c = colorOf(t.color).name;
  return {
    none: `沒有${c}色的線`,
    one: `${c}色的線只有一條`,
    many: `${c}色的線有兩條以上`,
    first: `第一條是${c}色`,
    last: `最後一條是${c}色`,
  }[t.kind];
}
export function cutText(c: WireCut, only = false): string {
  if (c.kind === 'nth') return `剪第 ${c.n + 1} 條`;
  if (c.kind === 'last') return '剪最後一條';
  if (only) return `剪${colorOf(c.color).name}色的那一條`;
  return `剪${c.kind === 'firstOf' ? '第一條' : '最後一條'}${colorOf(c.color).name}色的線`;
}
