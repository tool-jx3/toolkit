/** 顏文字的組合、拆解、隨機產生與「換個樣子」：都是純函式 */
import { BLANK, centeredLine, cleanArt, emWidth, isCommon, shuffle } from '@/core/textart';
import { createRandom, type Random } from '@/core/timeline/random';
import {
  ANIMALS,
  BARE_BEST,
  CHEEKS,
  DECOS,
  type DecoGroup,
  EARS,
  EYES,
  type Eyes,
  GENRE_RULES,
  type Genre,
  MOOD_DECOS,
  MOODS,
  MOUTHS,
  type Mood,
  type Mouth,
  NO_DECO,
  NO_PAIR,
  type Pair,
  POSES,
  type Pose,
  type SameEyes,
  SHELLS,
  TOPS,
} from './parts';

/** 一張臉。耳朵、臉頰、輪廓記左邊的符號，右邊從表裡查 */
export interface Head {
  shell: string;
  ears: string;
  top: string;
  cheeks: string;
  eyes: [string, string];
  mouth: string;
  /** 眼睛和嘴巴中間空一格 */
  gap: boolean;
  /** 臉和輪廓中間空一格 */
  pad: boolean;
  /** 拆不開的顏文字：整段照原樣（這時上面的零件都不用） */
  raw: string | null;
}
export interface Face {
  a: Head;
  /** 兩個人的動作才用到 */
  b: Head;
  pose: string;
  deco: string;
}
export type Side = 'a' | 'b';

export const MAX_TEXT = 200;
const POSE_BY_ID = new Map(POSES.map((p) => [p.id, p]));
export const poseOf = (f: Face): Pose => POSE_BY_ID.get(f.pose) ?? POSES[0]!;
export const isDuo = (f: Face): boolean => poseOf(f).group === 'duo';
export const pairOf = (list: readonly Pair[], key: string): Pair =>
  list.find((p) => p.key === key) ?? NO_PAIR;

export const makeHead = (over: Partial<Head> = {}): Head => ({
  shell: '(',
  ears: '',
  top: '',
  cheeks: '',
  eyes: ['˙', '˙'],
  mouth: 'ᵕ',
  gap: false,
  pad: false,
  raw: null,
  ...over,
});
export const makeFace = (over: Partial<Face> = {}): Face => ({
  a: makeHead(),
  b: makeHead({ shell: '₍', ears: 'ᐢ' }),
  pose: 'none',
  deco: NO_DECO,
  ...over,
});

/* ---------- 組合 ---------- */
function headText(h: Head, p: Pose): string {
  if (h.raw !== null) return p.inL + h.raw + p.inR;
  const [shell, ears, cheeks] = [
    pairOf(SHELLS, h.shell),
    pairOf(EARS, h.ears),
    pairOf(CHEEKS, h.cheeks),
  ];
  const [g, d] = [h.gap ? ' ' : '', h.pad ? ' ' : ''];
  const middle = h.mouth ? `${g}${h.mouth}${g}` : ' ';
  return [
    shell.l,
    ears.l,
    p.inL,
    d,
    cheeks.l,
    h.eyes[0],
    middle,
    h.eyes[1],
    cheeks.r,
    d,
    p.inR,
    ears.r,
    shell.r,
  ].join('');
}

export function compose(f: Face): string {
  const p = poseOf(f);
  const at = f.deco.indexOf('%');
  const [left, right] = at < 0 ? ['', ''] : [f.deco.slice(0, at), f.deco.slice(at + 1)];
  const start = left + p.before;
  const one = headText(f.a, p);
  if (p.group !== 'duo' && f.a.raw?.includes('\n')) {
    /* 好幾行的原文：手和裝飾加在第二行（第一行通常是耳朵） */
    const lines = one.split('\n');
    lines[1] = start + lines[1] + p.after + right;
    return lines.join('\n');
  }
  const two = p.group === 'duo' ? headText(f.b, p) : '';
  const body = start + one + p.mid + two + p.after + right;
  const centerA = emWidth(start) + emWidth(one) / 2;
  const centerB = emWidth(start + one + p.mid) + emWidth(two) / 2;
  const top = centeredLine([
    { text: f.a.raw === null ? f.a.top : '', center: centerA },
    { text: two && f.b.raw === null ? f.b.top : '', center: centerB },
  ]);
  const low = centeredLine([{ text: p.low, center: centerA }]);
  return [top, body, low].filter(Boolean).join('\n');
}

/* ---------- 拆解 ---------- */
/** 一個看得到的字（連同疊在上面的符號） */
const glyphs = (s: string): string[] => s.match(/\P{M}\p{M}*/gu) ?? [];
/** 眼睛要兩個字以上的組合（例如 ╬ಠ）先比 */
const LONG_EYES = EYES.filter((e) => glyphs(e.l).length > 1 || glyphs(e.r).length > 1);
const PAIR_ORDER = (list: readonly Pair[]) =>
  [...list].sort((x, y) => y.l.length + y.r.length - x.l.length - x.r.length);
const EARS_BY_LENGTH = PAIR_ORDER(EARS);
const CHEEKS_BY_LENGTH = PAIR_ORDER(CHEEKS);
const inside = (s: string, l: string, r: string): string | null =>
  s.length >= l.length + r.length && s.startsWith(l) && s.endsWith(r)
    ? s.slice(l.length, s.length - r.length)
    : null;

/** 輪廓裡面的部分拆成耳朵、臉頰、眼睛、嘴巴；拆不開是 null */
function parseInner(text: string, shell: string, p: Pose): Head | null {
  for (const ears of EARS_BY_LENGTH) {
    const e = inside(text, ears.l + p.inL, p.inR + ears.r);
    if (e === null) continue;
    for (const pad of e.startsWith(' ') && e.endsWith(' ') ? [true] : [false]) {
      const d = pad ? e.slice(1, -1) : e;
      for (const cheeks of CHEEKS_BY_LENGTH) {
        const c = inside(d, cheeks.l, cheeks.r);
        if (c === null) continue;
        const g = glyphs(c);
        const long = LONG_EYES.find((x) => inside(c, x.l, x.r) !== null);
        const eyes: [string, string] = long ? [long.l, long.r] : [g[0] ?? '', g.at(-1) ?? ''];
        const rest = inside(c, eyes[0], eyes[1]);
        if (rest === null || !eyes[0].trim() || !eyes[1].trim()) continue;
        const gap = rest.length > 2 && rest.startsWith(' ') && rest.endsWith(' ');
        const mouth = rest.trim();
        if (glyphs(mouth).length > 3) continue;
        const h = makeHead({ shell, ears: ears.key, cheeks: cheeks.key, eyes, mouth, gap, pad });
        if (headText(h, p) === shell + text + pairOf(SHELLS, shell).r) return h;
      }
    }
  }
  return null;
}
function parseHead(text: string, p: Pose): Head | null {
  for (const s of SHELLS) {
    if (!s.l) continue;
    const t = inside(text, s.l, s.r);
    if (t !== null) return parseInner(t, s.l, p);
  }
  return null;
}
/** 沒有輪廓的（T_T、^_^） */
const parseBare = (text: string): Head | null => {
  const g = glyphs(text);
  if (g.length < 3 || g.length > 5) return null;
  const h = parseInner(text, '', POSES[0]!);
  /* 都是字母的（ㅇㅅㅇ、TㅅT）要認得眼睛和嘴巴才算，不然一般的單字也會被拆開 */
  const word = /[\p{L}\p{N}]{3}/u.test(text);
  return h && word && !(eyesOf(h) && mouthOf(h)) ? null : h;
};

const cleanText = (raw: string): string => cleanArt(raw, MAX_TEXT, 6);

/**
 * 把一段文字拆成零件；拆不開的整段放進 `raw`。不管哪一種，`compose` 之後都和原本的文字一樣。
 */
export function parse(raw: string): Face {
  const text = cleanText(raw);
  let best: Face | null = null;
  let score = -Infinity;
  const keep = (f: Face, s: number) => {
    if (s > score && compose(f) === text) {
      best = f;
      score = s;
    }
  };
  const lines = text.split('\n');
  for (const [i, line] of lines.entries()) {
    const strip = (s?: string) => (s ?? '').replaceAll(BLANK, ' ').trim();
    const [above, below] = [strip(lines[i - 1]), strip(lines[i + 1])];
    if (i > 1 || lines.length > i + 2) continue;
    const top = TOPS.find((t) => t.text === above);
    if (!top && (i > 0 || above)) continue;
    for (const p of POSES) {
      if (p.low !== below || (p.group === 'duo' && lines.length > 1)) continue;
      for (const s of SHELLS) {
        if (!s.l) continue;
        const from = line.indexOf(p.before + s.l);
        if (from < 0) continue;
        const bodyAt = from + p.before.length;
        if (p.group === 'duo') {
          const mid = line.indexOf(s.r + p.mid, bodyAt);
          if (mid < 0) continue;
          const a = parseHead(line.slice(bodyAt, mid + s.r.length), p);
          const restAt = mid + s.r.length + p.mid.length;
          const s2 = SHELLS.find((x) => x.l && line.startsWith(x.l, restAt));
          const end = s2 ? line.lastIndexOf(s2.r + p.after) : -1;
          if (!a || !s2 || end < 0) continue;
          const b = parseHead(line.slice(restAt, end + s2.r.length), p);
          if (!b) continue;
          const out = line.slice(end + s2.r.length + p.after.length);
          const deco = `${line.slice(0, from)}%${out}`;
          keep(makeFace({ a, b, pose: p.id, deco }), 100 - deco.length * 2);
          continue;
        }
        const end = line.lastIndexOf(s.r + p.after);
        if (end < bodyAt) continue;
        const a = parseHead(line.slice(bodyAt, end + s.r.length), p);
        if (!a) continue;
        const deco = `${line.slice(0, from)}%${line.slice(end + s.r.length + p.after.length)}`;
        const hands = p.before + p.inL + p.inR + p.after;
        keep(
          makeFace({ a: { ...a, top: top?.text ?? '' }, pose: p.id, deco }),
          hands.length * 2 - deco.length,
        );
      }
    }
  }
  if (best) return best;
  const bare = lines.length === 1 ? parseBare(text) : null;
  if (bare) keep(makeFace({ a: bare }), 0);
  return best ?? makeFace({ a: makeHead({ raw: text }) });
}

/* ---------- 隨機產生 ---------- */
const allOf = <T>(list: readonly T[], ok: (x: T) => boolean): readonly T[] => {
  const hit = list.filter(ok);
  return hit.length ? hit : list;
};
/** 排在前面的比較好看，多抽一點 */
const early = <T>(list: readonly T[], r: Random): T =>
  list[Math.floor(list.length * r.next() ** 1.5)]!;
/** 看起來都是同一個字、分不出五官的（- - -、ᵕᵕᵕ、^^.^^） */
const SAME = [
  '-–ー－￣_',
  '.･·・˙｡•◦',
  'ᵕ◡⌣‿ᴗ﹀∪⌄',
  'ᴖ⌒︵◠∩',
  '^ˆ＾ᵔ',
  'oоO0○ＯОㅇᵒ°',
  '♡♥',
  '✿',
  '=≡',
  '×xⓧ',
  '"\'`´;',
];
const alike = (x: string, y: string): boolean =>
  SAME.some((s) => [...x].some((c) => s.includes(c)) && [...y].some((c) => s.includes(c)));
const clashes = (h: Head): boolean =>
  h.eyes.some(
    (e) =>
      alike(e, h.mouth) ||
      alike(e, pairOf(CHEEKS, h.cheeks).l) ||
      (!h.cheeks && alike(e, pairOf(EARS, h.ears).l)),
  ) || alike(pairOf(CHEEKS, h.cheeks).l, pairOf(EARS, h.ears).l);
function randomHead(genre: Genre, mood: Mood, common: boolean, r: Random): Head {
  let head = drawHead(genre, mood, common, r);
  for (let n = 0; n < 12 && clashes(head); n++) head = drawHead(genre, mood, common, r);
  return head;
}
function drawHead(genre: Genre, mood: Mood, common: boolean, r: Random): Head {
  const g = GENRE_RULES[genre];
  const see = (s: string) => !common || isCommon(s);
  const eyePool = EYES.filter((e) => g.eyes.includes(e.group) && see(e.l + e.r));
  const eyes = early(
    allOf(eyePool, (e) => e.moods.includes(mood)),
    r,
  );
  const only = g.mouths;
  const mouthPool = MOUTHS.filter(
    (m) =>
      (g.retro === 'both' || m.retro === !!g.retro) &&
      see(m.text) &&
      (g.animal || !m.animal) &&
      (!only || only.includes(m.text)),
  );
  const spare = mouthPool.length ? mouthPool : MOUTHS.filter((m) => !m.animal && see(m.text));
  const mouth = early(
    allOf(spare, (m) => m.moods.includes(mood)),
    r,
  );
  /* 符號不好顯示的耳朵、輪廓換成最接近的 */
  const from = (list: readonly string[] | undefined, table: readonly Pair[], spare: string) => {
    const usable = (list ?? ['']).filter((k) => see(pairOf(table, k).l + pairOf(table, k).r));
    return usable.length ? r.pick(usable) : spare;
  };
  const head = makeHead({
    shell: from(g.shells, SHELLS, '('),
    ears: from(g.ears, EARS, ''),
    cheeks: from(g.cheeks, CHEEKS, ''),
    eyes: [eyes.l, eyes.r],
    mouth: mouth.text,
    gap: !g.retro && r.next() < 0.3,
  });
  head.pad = !g.retro && (head.cheeks !== '' || head.gap) && r.next() < 0.6;
  if (g.tops) head.top = r.pick(allOf(g.tops, see));
  if (common && !head.ears && !head.top && ['bunny', 'dog', 'bear'].includes(genre))
    head.top = { bunny: '/)＿/)', dog: 'へ　へ', bear: '∩＿∩' }[genre as 'bunny'] ?? '';
  return head;
}
export function randomFace(genre: Genre, mood: Mood, common: boolean, r: Random): Face {
  const g = GENRE_RULES[genre];
  const see = (p: Pose) => !common || isCommon(p.before + p.inL + p.inR + p.after + p.mid + p.low);
  const poses = POSES.filter((p) => p.id !== 'none' && g.poses.includes(p.group) && see(p));
  const fit = allOf(poses, (p) => p.moods.includes(mood));
  const pose = r.next() < g.still ? 'none' : r.pick(fit).id;
  const decos = MOOD_DECOS[mood].filter((d) => !common || isCommon(d));
  const a = randomHead(genre, mood, common, r);
  /* 有耳朵那一行時，一行的動作與裝飾照樣可以用 */
  return makeFace({
    a,
    b: randomHead(genre, mood, common, r),
    pose,
    deco: decos.length && r.next() < g.deco ? r.pick(decos) : NO_DECO,
  });
}
/** 只有五官、同一雙眼睛：每一種嘴巴一個，合心情的在前面，其中好看的再往前 */
function sameEyes(o: { mood: Mood | 'all'; common: boolean }, eyes: string, r: Random): Face[] {
  const [l = '', right = ''] = eyes.split(' ');
  const fits = (m: Mouth) => o.mood === 'all' || m.moods.includes(o.mood);
  const usable = shuffle(
    MOUTHS.filter((m) => m.text !== l && (!o.common || isCommon(m.text))),
    r,
  );
  const rank = (m: Mouth) => (fits(m) ? 0 : 2) + (BARE_BEST.includes(m.text) ? 0 : 1);
  return usable
    .sort((x, y) => rank(x) - rank(y))
    .map((m) => makeFace({ a: makeHead({ shell: '', eyes: [l, right], mouth: m.text }) }));
}
/** 一頁：不重複、不太長；心情不指定時輪流出。`eyes` 只有「只有五官」用到 */
export function rollFaces(
  o: { genre: Genre; mood: Mood | 'all'; common: boolean; seed: number; eyes?: SameEyes | 'any' },
  count: number,
): Face[] {
  const r = createRandom(`kaomoji-${o.genre}-${o.mood}-${o.common}-${o.seed}`);
  if (o.genre === 'bare' && o.eyes && o.eyes !== 'any')
    return sameEyes(o, o.eyes, r).slice(0, count);
  const seen = new Set<string>();
  const out: Face[] = [];
  for (let n = 0; out.length < count && n < count * 40; n++) {
    const mood = o.mood === 'all' ? MOODS[(out.length + o.seed * 5) % MOODS.length]! : o.mood;
    const f = randomFace(o.genre, mood, o.common, r);
    const text = compose(f);
    if (seen.has(text)) continue;
    seen.add(text);
    out.push(f);
  }
  return out;
}

/* ---------- 換個樣子 ---------- */
export const CHANGES = ['look', 'animal', 'pose', 'deco', 'like'] as const;
export type Change = (typeof CHANGES)[number];
export type LookPart = 'both' | 'eyes' | 'mouth';
export const eyesOf = (h: Head): Eyes | undefined =>
  EYES.find((e) => e.l === h.eyes[0] && e.r === h.eyes[1]);
export const mouthOf = (h: Head): Mouth | undefined => MOUTHS.find((m) => m.text === h.mouth);
/** 這張臉的心情（看眼睛和嘴巴都合的，沒有就看眼睛） */
export function moodsOf(h: Head): readonly Mood[] {
  const [e, m] = [eyesOf(h)?.moods ?? [], mouthOf(h)?.moods ?? []];
  const both = e.filter((x) => m.includes(x));
  return both.length ? both : e.length ? e : m.length ? m : MOODS;
}
export const withHead = (f: Face, side: Side, over: Partial<Head>): Face => ({
  ...f,
  [side]: { ...f[side], ...over },
});
export interface ChangeOptions {
  side: Side;
  look: LookPart;
  deco: DecoGroup;
  common: boolean;
}
/** 可以換的樣子（照合不合這張臉的心情排，合的在前面），不含現在這個 */
export function changesOf(f: Face, change: Change, o: ChangeOptions, seed = 0): Face[] {
  const h = f[o.side];
  const r = createRandom(`kaomoji-${change}-${seed}`);
  const mood = moodsOf(h);
  const fits = (x: { moods: readonly Mood[] }) => x.moods.some((m) => mood.includes(m));
  /** 合的先，各自洗牌 */
  const ranked = <T extends { moods: readonly Mood[] }>(list: readonly T[]): T[] => [
    ...shuffle(list.filter(fits), r),
    ...shuffle(
      list.filter((x) => !fits(x)),
      r,
    ),
  ];
  let list: Face[] = [];
  if (change === 'look' && h.raw === null) {
    const eyes = ranked(EYES).map((e) => withHead(f, o.side, { eyes: [e.l, e.r] }));
    const lips = ranked(MOUTHS).map((m) => withHead(f, o.side, { mouth: m.text }));
    list =
      o.look === 'eyes'
        ? eyes
        : o.look === 'mouth'
          ? lips
          : eyes.flatMap((e, i) => (lips[i] ? [e, lips[i]] : [e]));
  } else if (change === 'animal' && h.raw === null) {
    list = shuffle(ANIMALS, r).map((a) =>
      withHead(f, o.side, {
        ears: a.ears,
        shell: a.shell,
        top: a.top ?? '',
        ...(a.mouth ? { mouth: a.mouth } : {}),
      }),
    );
  } else if (change === 'pose') {
    list = ranked(POSES).map((p) => ({ ...f, pose: p.id }));
  } else if (change === 'deco') {
    list = shuffle(DECOS[o.deco], r).map((deco) => ({ ...f, deco }));
  } else if (change === 'like' && h.raw === null) {
    const groups = new Set([eyesOf(h)?.group]);
    const retro = groups.has('retro');
    const eyes = EYES.filter((e) => fits(e) && (e.group === 'retro') === retro);
    const lips = MOUTHS.filter(
      (m) => fits(m) && m.retro === retro && (!m.animal || mouthOf(h)?.animal),
    );
    for (let n = 0; n < 60 && eyes.length && lips.length; n++) {
      const [e, m] = [r.pick(eyes), r.pick(lips)];
      const cheeks = n % 3 === 0 ? r.pick(CHEEKS).key : h.cheeks;
      list.push(withHead(f, o.side, { eyes: [e.l, e.r], mouth: m.text, cheeks }));
    }
  }
  const now = compose(f);
  const seen = new Set([now]);
  /* 原本就用到不常見的符號時，新換上去的部分才看 */
  const base = new Set(now);
  return list.filter((x) => {
    const t = compose(x);
    if (seen.has(t) || (o.common && !isCommon([...t].filter((c) => !base.has(c)).join(''))))
      return false;
    seen.add(t);
    return true;
  });
}
