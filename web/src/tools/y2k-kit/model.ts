import { type AssetImageRef, createAssetStore } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import { withPolish } from '@/core/polish';
import {
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { createRandom } from '@/core/vector/kit';
import {
  type Arrange,
  CORNERS,
  FAMILIES,
  FAMILY_IDS,
  type FamilyId,
  FINISH_IDS,
  FINISHES,
  type FinishId,
  isPiece,
  type Knobs,
  type Look,
  PIECE_IDS,
  PLAIN,
  piecesOf,
  REPEATS,
  rollKnobs,
  SET_IDS,
  STYLES,
  startKnobs,
  TONES,
} from '@/core/y2k';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'y2k-kit';

export const MODES = { piece: '圖案', shape: '自己調', layout: '版面' } as const;
export type Mode = keyof typeof MODES;

export const BACKS = {
  none: '透明',
  plain: '單色',
  fade: '漸層',
  grid: '網格',
  dots: '網點',
  rays: '放射',
  floor: '網格地板',
  scan: '掃描線',
  stars: '星空',
} as const;
export type BackId = keyof typeof BACKS;

/** 版面：名字、寬、高、預設的底 */
export const LAYOUTS = {
  title: ['標題', 1600, 900, 'none'],
  poster: ['海報', 1080, 1350, 'floor'],
  frame: ['立繪框', 1000, 1400, 'grid'],
  plate: ['角色名牌', 1200, 675, 'dots'],
  token: ['圓形棋子框', 600, 600, 'fade'],
  disc: ['光碟貼', 1000, 1000, 'rays'],
  divider: ['分隔線', 1600, 240, 'none'],
  sheet: ['素材表', 1600, 1600, 'plain'],
  pattern: ['無縫底紋', 800, 800, 'plain'],
} as const satisfies Record<string, readonly [string, number, number, BackId]>;
export type LayoutId = keyof typeof LAYOUTS;
export const LAYOUT_IDS = Object.keys(LAYOUTS) as LayoutId[];
/** 放得下自己的圖的版面 */
export const HOLDS_IMAGE: ReadonlySet<LayoutId> = new Set([
  'poster',
  'frame',
  'plate',
  'token',
  'disc',
]);

export const ARTS = { piece: '圖案', shape: '自己調的形狀' } as const;
export type ArtId = keyof typeof ARTS;

export const SMALLS = {
  wide: ['寬體', 'Michroma', 400],
  tech: ['科技', 'Orbitron', 700],
  pixel: ['像素', 'Silkscreen', 400],
  plain: ['黑體', 'Noto Sans TC', 700],
} as const satisfies Record<string, readonly [string, string, number]>;
export type SmallId = keyof typeof SMALLS;
export const smallFont = (id: SmallId): FontValue => ({
  source: 'google',
  family: SMALLS[id][1],
  weight: SMALLS[id][2],
});

export const MOTIONS = {
  shine: '流光',
  twinkle: '一閃一閃',
  spin: '轉圈',
  flip: '翻面',
  float: '漂浮',
} as const;
export type MotionId = keyof typeof MOTIONS;

export const STYLE_NAMES = STYLES.map(([name]) => name);

/** 每一種質感用到哪些設定；amount 在各種質感的名字不同 */
export const USES: Record<
  FinishId,
  {
    colors: readonly ('main' | 'sub' | 'accent')[];
    line?: boolean;
    amount?: string;
    angle?: string;
    corner?: boolean;
    tone?: boolean;
  }
> = {
  solid: { colors: ['main'] },
  gradient: { colors: ['main', 'sub', 'accent'], angle: '漸層的方向' },
  outline: { colors: ['main'], line: true },
  double: { colors: ['main', 'sub'], line: true, amount: '離多遠', corner: true },
  echo: { colors: ['main', 'sub', 'accent'], line: true, amount: '離多遠', corner: true },
  extrude: { colors: ['main', 'sub'], line: true, amount: '厚度', angle: '往哪邊長' },
  slats: { colors: ['main', 'sub'], amount: '條數', angle: '橫條的方向' },
  dots: { colors: ['main'], line: true, amount: '點的密度', angle: '往哪邊變小' },
  grid: { colors: ['main', 'sub'], line: true, amount: '格子的密度' },
  glitch: { colors: ['main', 'sub', 'accent'], line: true, amount: '錯開多遠' },
  chrome: { colors: [], amount: '鼓起來的厚度', angle: '光從哪裡來', tone: true },
  jelly: { colors: ['main', 'sub'], amount: '鼓起來的厚度', angle: '光從哪裡來' },
  glow: { colors: ['main', 'sub'], amount: '光有多大' },
  pixel: { colors: ['main', 'sub'], amount: '格子的大小' },
};

export const PACKS = {
  set: '這一類的圖案',
  all: '全部的圖案',
  finishes: '每一種質感',
  styles: '每一種風格',
  layouts: '九種版面',
} as const;
export type PackId = keyof typeof PACKS;

/* ---------- 文件 ---------- */

export interface Y2kDoc {
  name: string;
  mode: Mode;
  piece: string;
  family: FamilyId;
  knobs: Knobs;
  seed: number;
  arrange: Arrange;
  look: Look;
  layout: LayoutId;
  bg: BackId;
  back: string;
  back2: string;
  ink: string;
  /** 圖案、自己調的也鋪底 */
  backed: boolean;
  /** 版面的主角 */
  art: ArtId;
  /** 點綴用的小圖案、多少、質感（same＝和主角一樣） */
  deco: string;
  decoAmount: number;
  decoFinish: FinishId | 'same';
  image: AssetImageRef | null;
  title: string;
  sub: string;
  body: string;
  number: string;
  font: FontValue;
  small: SmallId;
  wide: number;
  skew: number;
  gap: number;
  /** 標題外面繞一圈 */
  ring: boolean;
  motion: MotionId;
  /** 一輪幾秒 */
  loop: number;
  /** 輸出的長邊 */
  side: number;
  pack: PackId;
}
export type TextKey = 'title' | 'sub' | 'body' | 'number';
export const TEXT_KEYS: readonly TextKey[] = ['title', 'sub', 'body', 'number'];

export const TEXTS: Record<LayoutId, Pick<Y2kDoc, TextKey>> = {
  title: { title: '千禧電波', sub: 'SIGNAL FROM 2000', body: '', number: '' },
  poster: {
    title: '星間通訊',
    sub: 'CALL OF CTHULHU',
    body: '2–4 人・約 4 小時\n語音團・新手歡迎',
    number: '00',
  },
  frame: { title: '角色名字', sub: 'PLAYER ONE', body: '', number: '01' },
  plate: {
    title: '角色名字',
    sub: 'CHARACTER FILE',
    body: '職業：私家偵探\n年齡：27\n專長：駭客、開鎖',
    number: '07',
  },
  token: { title: '名字', sub: '', body: '', number: '' },
  disc: {
    title: '第一幕',
    sub: 'ORIGINAL SESSION SOUND',
    body: '1 序幕\n2 追逐\n3 真相',
    number: '01',
  },
  divider: { title: '', sub: '', body: '', number: '' },
  sheet: { title: 'Y2K ASSETS', sub: 'FREE THE SHAPES', body: '', number: '' },
  pattern: { title: '', sub: '', body: '', number: '' },
};
/** 每種版面有哪些字、叫什麼名字 */
export const WORDS: Record<LayoutId, Partial<Record<TextKey, string>>> = {
  title: { title: '標題', sub: '下面的小字' },
  poster: { title: '標題', sub: '上面的小字', body: '說明（一行一句）', number: '大數字' },
  frame: { title: '名字', sub: '小字', number: '編號' },
  plate: { title: '名字', sub: '上面的小字', body: '資料（一行一項）', number: '編號' },
  token: { title: '名字' },
  disc: { title: '標題', sub: '小字', body: '曲目（一行一首）', number: '編號' },
  divider: {},
  sheet: { title: '標題', sub: '小字' },
  pattern: {},
};

const styled = (name: string) => STYLES.find(([n]) => n === name)?.[1];
export const initialDoc = (): Y2kDoc => {
  const { look, back, back2, ink } = STYLES[0]![1];
  return {
    name: '',
    mode: 'piece',
    piece: 'spark-planet',
    family: 'spark',
    knobs: startKnobs(),
    seed: 1,
    arrange: { ...PLAIN },
    look: { ...look },
    layout: 'title',
    bg: LAYOUTS.title[3],
    back,
    back2,
    ink,
    backed: false,
    art: 'piece',
    deco: 'spark-full',
    decoAmount: 60,
    decoFinish: 'same',
    image: null,
    ...TEXTS.title,
    font: { source: 'google', family: 'Dela Gothic One', weight: 400 },
    small: 'wide',
    wide: 112,
    skew: 12,
    gap: -2,
    ring: true,
    motion: 'shine',
    loop: 3,
    side: 1000,
    pack: 'set',
  };
};

const keys = <K extends string>(o: Record<K, unknown>) => Object.keys(o) as K[];
function asKnobs(raw: unknown): Knobs {
  const d = asRecord(raw);
  const f = startKnobs();
  for (const id of FAMILY_IDS) {
    const list = Array.isArray(d[id]) ? d[id] : [];
    f[id] = FAMILIES[id].knobs.map(([, min, max, start], i) => asInt(list[i], start, min, max));
  }
  return f;
}
function asLook(raw: unknown, f: Look): Look {
  const d = asRecord(raw);
  return {
    finish: asOneOf(d.finish, FINISH_IDS, f.finish),
    main: asHex(d.main, f.main),
    sub: asHex(d.sub, f.sub),
    accent: asHex(d.accent, f.accent),
    line: asInt(d.line, f.line, 1, 20),
    amount: asInt(d.amount, f.amount, 0, 100),
    angle: asInt(d.angle, f.angle, -180, 180),
    tone: asOneOf(d.tone, keys(TONES), f.tone),
    corner: asOneOf(d.corner, keys(CORNERS), f.corner),
    border: asInt(d.border, f.border, 0, 20),
    borderColor: asHex(d.borderColor, f.borderColor),
  };
}
function asArrange(raw: unknown): Arrange {
  const d = asRecord(raw);
  return {
    wide: asInt(d.wide, PLAIN.wide, 20, 300),
    tall: asInt(d.tall, PLAIN.tall, 20, 300),
    skew: asInt(d.skew, PLAIN.skew, -50, 50),
    turn: asInt(d.turn, PLAIN.turn, -180, 180),
    repeat: asOneOf(d.repeat, keys(REPEATS), PLAIN.repeat),
    count: asInt(d.count, PLAIN.count, 2, 16),
    gap: asInt(d.gap, PLAIN.gap, -60, 100),
  };
}
function asFont(raw: unknown, f: FontValue): FontValue {
  const v = asRecord(raw);
  const family = asText(v.family, '', 120).trim();
  if (!family) return f;
  return {
    source: asOneOf(v.source, ['google', 'local', 'upload'] as const, f.source),
    family,
    weight: asInt(v.weight, f.weight, 100, 900),
  };
}
export function normalize(raw: unknown): Y2kDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    name: asText(d.name, f.name, 30),
    mode: asOneOf(d.mode, keys(MODES), f.mode),
    piece: isPiece(d.piece) ? d.piece : f.piece,
    family: asOneOf(d.family, FAMILY_IDS, f.family),
    knobs: asKnobs(d.knobs),
    seed: asInt(d.seed, 1, 1, 99999),
    arrange: asArrange(d.arrange),
    look: asLook(d.look, f.look),
    layout: asOneOf(d.layout, LAYOUT_IDS, f.layout),
    bg: asOneOf(d.bg, keys(BACKS), f.bg),
    back: asHex(d.back, f.back),
    back2: asHex(d.back2, f.back2),
    ink: asHex(d.ink, f.ink),
    backed: asBool(d.backed, f.backed),
    art: asOneOf(d.art, keys(ARTS), f.art),
    deco: isPiece(d.deco) ? d.deco : f.deco,
    decoAmount: asInt(d.decoAmount, f.decoAmount, 0, 100),
    decoFinish: asOneOf(d.decoFinish, ['same', ...FINISH_IDS] as const, f.decoFinish),
    image: asImageRef(d.image),
    title: asText(d.title, f.title, 40),
    sub: asText(d.sub, f.sub, 60),
    body: asText(d.body, f.body, 300),
    number: asText(d.number, f.number, 6),
    font: asFont(d.font, f.font),
    small: asOneOf(d.small, keys(SMALLS), f.small),
    wide: asInt(d.wide, f.wide, 60, 200),
    skew: asInt(d.skew, f.skew, -30, 30),
    gap: asInt(d.gap, f.gap, -20, 60),
    ring: asBool(d.ring, f.ring),
    motion: asOneOf(d.motion, keys(MOTIONS), f.motion),
    loop: asNumber(d.loop, f.loop, 1, 6),
    side: asInt(d.side, f.side, 200, 3000),
    pack: asOneOf(d.pack, keys(PACKS), f.pack),
  };
}
export const tool = createDocTool(
  withPolish<Y2kDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: Y2kDoc) => [d.image?.id];

/* ---------- 動作 ---------- */

const same = (a: object, b: object) =>
  Object.entries(a).every(([k, v]) => (b as Record<string, unknown>)[k] === v);
/** 現在是哪一種現成風格（外圍的邊不算） */
export const styleOf = (d: Y2kDoc): string =>
  STYLES.find(
    ([, v]) =>
      same({ ...v.look, border: 0, borderColor: '' }, { ...d.look, border: 0, borderColor: '' }) &&
      v.back === d.back &&
      v.back2 === d.back2 &&
      v.ink === d.ink,
  )?.[0] ?? '';
export function applyStyle(d: Y2kDoc, name: string): void {
  const v = styled(name);
  if (!v) return;
  const { border, borderColor } = d.look;
  d.look = { ...v.look, border, borderColor };
  d.back = v.back;
  d.back2 = v.back2;
  d.ink = v.ink;
}
/** 換版面：字、底沒改過就換成新版面的範例 */
export function applyLayout(d: Y2kDoc, id: LayoutId): void {
  const old = TEXTS[d.layout];
  for (const k of TEXT_KEYS) if (d[k] === old[k]) d[k] = TEXTS[id][k];
  if (d.bg === LAYOUTS[d.layout][3]) d.bg = LAYOUTS[id][3];
  d.layout = id;
}
export const reseed = (d: Y2kDoc): void => {
  d.seed = (d.seed % 99999) + 1;
};
/** 自己調：每個滑桿隨機一個值 */
export function reroll(d: Y2kDoc): void {
  reseed(d);
  d.knobs[d.family] = rollKnobs(d.family, d.seed);
}
/** 適合當點綴的種類 */
const DECO_SETS = ['spark', 'star', 'flower', 'heart'] as const;
/** 隨機配一個：換圖案或形狀、風格、點綴；字與版面不動 */
export function shuffle(d: Y2kDoc): void {
  reseed(d);
  const r = createRandom(`y2k-kit-${d.seed}`);
  applyStyle(d, r.pick(STYLE_NAMES));
  if (d.mode === 'shape' || (d.mode === 'layout' && d.art === 'shape')) {
    d.family = r.pick(FAMILY_IDS);
    d.knobs[d.family] = rollKnobs(d.family, d.seed);
  } else {
    /* 先抽種類，每一類機會一樣 */
    d.piece = r.pick(piecesOf(r.pick(SET_IDS.filter((id) => id !== 'line'))));
  }
  d.deco = r.pick(piecesOf(r.pick(DECO_SETS)));
}
export const ALL_COUNT = PIECE_IDS.length;
export const finishName = (id: FinishId): string => FINISHES[id];
