/** 拼貼場景組的文件：共用的字、圖片、角色，加上六種版面各自的元素清單。規格：docs/refactor/specs/collage-set.md */
import type { AssetImageRef } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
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
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'collage-set';

/* ---------- 選項 ---------- */

export const BOARDS = ['scene', 'wide', 'card', 'stand', 'mini', 'cutin'] as const;
export type BoardId = (typeof BOARDS)[number];
/** 每種版面的尺寸（px） */
export const BOARD_SIZE: Record<BoardId, readonly [number, number]> = {
  scene: [1920, 1080],
  /* 橫長的房間（12:5）；寬與高都是 24 的倍數，放進 CCFOLIA 剛好 108 × 45 格 */
  wide: [2592, 1080],
  card: [1920, 1080],
  stand: [1920, 1080],
  mini: [1920, 1080],
  cutin: [1280, 640],
};
export const LAYERS = ['base', 'mid', 'front'] as const;
export type LayerId = (typeof LAYERS)[number];

/** 調色盤的五格：底、主、中間、強調、第二強調 */
export const SLOTS = [0, 1, 2, 3, 4] as const;
export type Slot = (typeof SLOTS)[number];
export type Colors = [string, string, string, string, string];

export const KINDS = [
  'photo',
  'item',
  'shape',
  'screen',
  'panels',
  'person',
  'title',
  'text',
  'hud',
  'prop',
  'emblem',
  'net',
  'fall',
  'smoke',
  'wash',
] as const;
export type Kind = (typeof KINDS)[number];

/** 圖片的質感 */
export const LOOKS = [
  'tone',
  'hard',
  'poster',
  'dots',
  'engrave',
  'flat',
  'edge',
  'color',
] as const;
export type Look = (typeof LOOKS)[number];
/** 外形（照片、圖形、框共用） */
export const MASKS = [
  'rect',
  'round',
  'circle',
  'half',
  'bowl',
  'diamond',
  'hex',
  'arch',
  'gothic',
  'slant',
  'trap',
  'tri',
  'notch',
  'torn',
  'brush',
  'heart',
  'star',
  'burst',
  'blob',
  'wavy',
  'scallop',
  'stub',
] as const;
export type Mask = (typeof MASKS)[number];
export const SHAPE_STYLES = [
  'solid',
  'fade',
  'grain',
  'outline',
  'double',
  'stripes',
  'dots',
  'hatch',
  'check',
  'grid',
  'mix',
  'holo',
  'marble',
  'crumple',
] as const;
export const FRAME_STYLES = [
  'line',
  'double',
  'metal',
  'hud',
  'glass',
  'neon',
  'shoji',
  'ornate',
  'lace',
  'monitor',
  'board',
  'film',
  'photo',
  'plain',
  'sticker',
  'window',
  'player',
  'ticket',
] as const;
export type FrameStyle = (typeof FRAME_STYLES)[number];
export const ARRANGES = ['row', 'vee', 'peak', 'arc', 'stairs', 'grid', 'split', 'column'] as const;
export type Arrange = (typeof ARRANGES)[number];
export const TITLE_STYLES = [
  'solid',
  'outline',
  'double',
  'slice',
  'duo',
  'shadow',
  'glow',
  'photo',
  'grain',
  'holo',
  'puff',
  'chrome',
  'ransom',
  'arch',
] as const;
export type TitleStyle = (typeof TITLE_STYLES)[number];
export const TEXT_STYLES = ['plain', 'box', 'strip', 'outline', 'rule'] as const;
export const NET_STYLES = ['net', 'thread', 'orbit', 'fan'] as const;
export const FALL_STYLES = [
  'snow',
  'rain',
  'petal',
  'ember',
  'dust',
  'bokeh',
  'bubble',
  'feather',
  'paper',
] as const;
export type FallStyle = (typeof FALL_STYLES)[number];
export const SMOKE_STYLES = ['fog', 'plume'] as const;
export const WASH_STYLES = ['vignette', 'grain', 'scan', 'rise', 'drop', 'rays', 'spot'] as const;
export const HUDS = [
  'brace',
  'corners',
  'angle',
  'tri',
  'tris',
  'slashes',
  'chevrons',
  'boxx',
  'xs',
  'plus',
  'dots',
  'cross',
  'radar',
  'gauge',
  'ruler',
  'barcode',
  'code',
  'table',
  'wave',
  'bars',
  'spark',
  'sparks',
  'arrow',
  'ringtext',
  'hazard',
  'dial',
  'moons',
  'divider',
  'flourish',
  'seigaiha',
  'asanoha',
  'cloud',
  'splat',
  'scratch',
  'crack',
  'chain',
  'torii',
  'sunrays',
  'heart',
  'hearts',
  'bow',
  'ribbon',
  'loops',
  'tape',
  'lacebar',
  'scribble',
  'starburst',
  'burst',
  'flower',
  'butterfly',
  'cubes',
  'confetti',
  'bubble',
  'badge',
  'postmark',
  'ticket',
  'receipt',
  'player',
  'cursor',
  'staff',
  'comet',
  'planets',
  'ink',
  'streams',
] as const;
export type Hud = (typeof HUDS)[number];

/** 有光澤、看起來立體的小東西 */
export const PROPS = [
  'heartballoon',
  'starballoon',
  'chrome',
  'capsule',
  'flask',
  'tube',
  'liquid',
  'ice',
  'gem',
  'stella',
  'disc',
  'candle',
  'tentacle',
  'apple',
] as const;
export type Prop = (typeof PROPS)[number];

/** 每種元素可以選的樣式（第一個是預設） */
export const STYLES: Record<Kind, readonly string[]> = {
  photo: LOOKS,
  item: LOOKS,
  shape: SHAPE_STYLES,
  screen: FRAME_STYLES,
  panels: FRAME_STYLES,
  person: [...FRAME_STYLES, 'cut'],
  title: TITLE_STYLES,
  text: TEXT_STYLES,
  hud: HUDS,
  prop: PROPS,
  emblem: ['solid'],
  net: NET_STYLES,
  fall: FALL_STYLES,
  smoke: SMOKE_STYLES,
  wash: WASH_STYLES,
};

export const FADES = ['none', 'all', 'bottom', 'top', 'left', 'right', 'sides', 'round'] as const;
export type Fade = (typeof FADES)[number];
export const BLENDS = ['normal', 'multiply', 'screen', 'overlay'] as const;
export type Blend = (typeof BLENDS)[number];
export const MOVES = ['none', 'float', 'sway', 'spin', 'pulse', 'blink', 'pan', 'shake'] as const;
export type Move = (typeof MOVES)[number];
export const ENTERS = [
  'none',
  'fade',
  'up',
  'down',
  'left',
  'right',
  'zoom',
  'stamp',
  'wipe',
  'letters',
  'slice',
  'type',
] as const;
export type Enter = (typeof ENTERS)[number];
export const FONT_ROLES = ['display', 'body', 'small'] as const;
export type FontRole = (typeof FONT_ROLES)[number];
export const ALIGNS = ['left', 'center', 'right'] as const;
export type Align = (typeof ALIGNS)[number];
export const NAME_POS = ['below', 'inside', 'side', 'none'] as const;
export type NamePos = (typeof NAME_POS)[number];
export const POSES = ['main', 'face1', 'face2', 'face3', 'mini'] as const;
export type Pose = (typeof POSES)[number];
/** 圖從哪裡來：元素自己的、共用的三張照片與三件物品、角色、判定結果 */
export const SRCS = ['own', 'p1', 'p2', 'p3', 'i1', 'i2', 'i3', 'cast', 'verdict'] as const;
export type Src = (typeof SRCS)[number];
export const PIC_KEYS = ['p1', 'p2', 'p3', 'i1', 'i2', 'i3'] as const;
export type PicKey = (typeof PIC_KEYS)[number];
export const FLICKERS = ['none', 'flash', 'half', 'always'] as const;
export type Flicker = (typeof FLICKERS)[number];

/* ---------- 型別 ---------- */

/** 一張圖：內建的（館藏圖、照片、程式畫的景）或自己上傳的（有上傳的就用上傳的） */
export interface Pic {
  art: string;
  image: AssetImageRef | null;
}
export interface El {
  id: string;
  kind: Kind;
  style: string;
  layer: LayerId;
  hide: boolean;
  /** 中心、大小（px）、角度 */
  x: number;
  y: number;
  w: number;
  h: number;
  turn: number;
  flip: boolean;
  opacity: number;
  blend: Blend;
  /** 主要、第二、第三個顏色 */
  a: Slot;
  b: Slot;
  c: Slot;
  /** 圖 */
  src: Src;
  pic: Pic;
  /** 角色框裡的圖用哪種質感 */
  look: Look;
  mask: Mask;
  zoom: number;
  px: number;
  py: number;
  light: number;
  contrast: number;
  blur: number;
  grain: number;
  fade: Fade;
  fadeSize: number;
  /** 線的粗細、去背圖的外框 */
  line: number;
  shadow: number;
  /** 字 */
  text: string;
  font: FontRole;
  size: number;
  align: Align;
  vertical: boolean;
  italic: boolean;
  track: number;
  /** 標題切掉下面（負的＝上面）多少（%） */
  crop: number;
  /** 標題拉寬或壓扁，剛好填滿框 */
  stretch: boolean;
  /** 角色框 */
  count: number;
  arrange: Arrange;
  gap: number;
  name: NamePos;
  /** 哪一位角色（0＝現在這一位、−1＝下一位、1～8＝固定） */
  who: number;
  pose: Pose;
  /** 數量、變化 */
  amount: number;
  seed: number;
  /** 動態：一輪動幾次 */
  move: Move;
  times: number;
  power: number;
  /** 登場（cut-in）：什麼時候開始（整段的 %） */
  enter: Enter;
  delay: number;
}
export interface Cast {
  name: string;
  tag: string;
  note: string;
  quote: string;
  line: string;
  /** 立繪、三張差分、SD */
  pics: Record<Pose, AssetImageRef | null>;
  zoom: number;
  px: number;
  py: number;
}
export interface Verdict {
  title: string;
  sub: string;
  tone: Slot;
  pic: Pic;
}
export interface Board {
  els: El[];
  /** 一輪（cut-in 是整段）幾秒 */
  seconds: number;
}
export interface Words {
  title: string;
  sub: string;
  en: string;
  line: string;
  note: string;
  no: string;
}
export interface SetDoc {
  theme: string;
  colors: Colors;
  fonts: Record<FontRole, FontValue>;
  words: Words;
  pics: Record<PicKey, Pic>;
  cast: Cast[];
  verdicts: Verdict[];
  board: BoardId;
  who: number;
  verdict: number;
  /** 不要底圖（自由排版、透明） */
  bare: boolean;
  flicker: Flicker;
  boards: Record<BoardId, Board>;
}

export const EL_MAX = 80;
export const CAST_MAX = 8;
export const VERDICTS = 6;

/* ---------- 預設與整理 ---------- */

let serial = 0;
/** 元素的號碼（同一份文件裡不重複就好） */
export const newId = (): string => {
  serial += 1;
  return `e${Date.now().toString(36)}${serial.toString(36)}`;
};
export const noPic = (art = ''): Pic => ({ art, image: null });
export type Part = Partial<Omit<El, 'pic'>> & { kind: Kind; art?: string };

/** 樣板、新增元素用：沒寫的欄位補預設 */
export function el({ art, ...p }: Part): El {
  const kind = p.kind;
  return {
    id: '',
    style: STYLES[kind][0]!,
    layer: 'mid',
    hide: false,
    x: 960,
    y: 540,
    w: 400,
    h: 400,
    turn: 0,
    flip: false,
    opacity: 100,
    blend: 'normal',
    a: 1,
    b: 0,
    c: 3,
    src: 'own',
    pic: noPic(art),
    look: 'tone',
    mask: 'rect',
    zoom: 100,
    px: 50,
    py: 50,
    light: 0,
    contrast: 0,
    blur: 0,
    grain: 0,
    fade: 'none',
    fadeSize: 40,
    line: kind === 'item' || kind === 'photo' || kind === 'title' ? 0 : 3,
    shadow: 0,
    text: '',
    font: kind === 'title' ? 'display' : kind === 'text' ? 'body' : 'small',
    size: 28,
    align: 'left',
    vertical: false,
    italic: false,
    track: 0,
    crop: 0,
    stretch: false,
    count: 4,
    arrange: 'row',
    gap: 24,
    name: 'below',
    who: 0,
    pose: 'main',
    amount: 50,
    seed: 1,
    move: 'none',
    times: 1,
    power: 50,
    enter: 'none',
    delay: 0,
    ...p,
  };
}

/** 小數一位（加 0：不要有 -0） */
const r1 = (v: number) => Math.round(v * 10) / 10 + 0;
const asPic = (raw: unknown, f: Pic): Pic => {
  const d = asRecord(raw);
  return { art: asText(d.art, f.art, 40), image: asImageRef(d.image) };
};
export const wrapTurn = (v: number): number => {
  const t = v % 360;
  return r1(t > 180 ? t - 360 : t <= -180 ? t + 360 : t);
};
/** 一個元素的每一欄都夾在範圍裡；種類認不得回傳 null */
export function fixEl(raw: unknown): El | null {
  const d = asRecord(raw);
  const kind = KINDS.find((k) => k === d.kind);
  if (!kind) return null;
  const f = el({ kind });
  const slot = (v: unknown, s: Slot) => asOneOf(v, SLOTS, s);
  const pct = (v: unknown, s: number, lo = 0, hi = 100) => asInt(v, s, lo, hi);
  return {
    id: asText(d.id, '', 40) || newId(),
    kind,
    style: asOneOf(d.style as string, STYLES[kind], f.style),
    layer: asOneOf(d.layer, LAYERS, f.layer),
    hide: asBool(d.hide, false),
    x: r1(asNumber(d.x, f.x, -4000, 6000)),
    y: r1(asNumber(d.y, f.y, -4000, 6000)),
    w: r1(asNumber(d.w, f.w, 4, 6000)),
    h: r1(asNumber(d.h, f.h, 4, 6000)),
    turn: wrapTurn(asNumber(d.turn, 0, -36000, 36000)),
    flip: asBool(d.flip, false),
    opacity: pct(d.opacity, 100),
    blend: asOneOf(d.blend, BLENDS, f.blend),
    a: slot(d.a, f.a),
    b: slot(d.b, f.b),
    c: slot(d.c, f.c),
    src: asOneOf(d.src, SRCS, f.src),
    pic: asPic(d.pic, f.pic),
    look: asOneOf(d.look, LOOKS, f.look),
    mask: asOneOf(d.mask, MASKS, f.mask),
    zoom: pct(d.zoom, 100, 50, 500),
    px: pct(d.px, 50),
    py: pct(d.py, 50),
    light: pct(d.light, 0, -100, 100),
    contrast: pct(d.contrast, 0, -100, 100),
    blur: pct(d.blur, 0),
    grain: pct(d.grain, 0),
    fade: asOneOf(d.fade, FADES, f.fade),
    fadeSize: pct(d.fadeSize, f.fadeSize),
    line: r1(asNumber(d.line, f.line, 0, 60)),
    shadow: pct(d.shadow, 0),
    text: asText(d.text, '', 1000),
    font: asOneOf(d.font, FONT_ROLES, f.font),
    size: asInt(d.size, f.size, 6, 600),
    align: asOneOf(d.align, ALIGNS, f.align),
    vertical: asBool(d.vertical, false),
    italic: asBool(d.italic, false),
    track: pct(d.track, 0, -40, 200),
    crop: pct(d.crop, 0, -80, 80),
    stretch: asBool(d.stretch, false),
    count: asInt(d.count, f.count, 1, CAST_MAX),
    arrange: asOneOf(d.arrange, ARRANGES, f.arrange),
    gap: asInt(d.gap, f.gap, -200, 400),
    name: asOneOf(d.name, NAME_POS, f.name),
    who: asInt(d.who, 0, -1, CAST_MAX),
    pose: asOneOf(d.pose, POSES, f.pose),
    amount: pct(d.amount, f.amount),
    seed: asInt(d.seed, 1, 1, 9999),
    move: asOneOf(d.move, MOVES, f.move),
    times: asInt(d.times, 1, 1, 12),
    power: pct(d.power, 50),
    enter: asOneOf(d.enter, ENTERS, f.enter),
    delay: pct(d.delay, 0, 0, 90),
  };
}
export const newCast = (name: string, tag: string): Cast => ({
  name,
  tag,
  note: '',
  quote: '',
  line: '',
  pics: { main: null, face1: null, face2: null, face3: null, mini: null },
  zoom: 100,
  px: 50,
  py: 20,
});
export function fixCast(raw: unknown): Cast {
  const d = asRecord(raw);
  const pics = asRecord(d.pics);
  return {
    name: asText(d.name, '', 30),
    tag: asText(d.tag, '', 20),
    note: asText(d.note, '', 400),
    quote: asText(d.quote, '', 80),
    line: asText(d.line, '', 120),
    pics: Object.fromEntries(POSES.map((p) => [p, asImageRef(pics[p])])) as Cast['pics'],
    zoom: asInt(d.zoom, 100, 50, 500),
    px: asInt(d.px, 50, 0, 100),
    py: asInt(d.py, 20, 0, 100),
  };
}
const asFont = (raw: unknown, f: FontValue): FontValue => {
  const d = asRecord(raw);
  return {
    source: asOneOf(d.source, ['google', 'local', 'upload'] as const, f.source),
    family: asText(d.family, f.family, 120) || f.family,
    weight: asInt(d.weight, f.weight, 100, 900),
  };
};
/** 把 16:9 的場景排成橫長的：滿版的拉寬，其他的往兩邊散開（大小不變） */
export function widen(els: readonly El[]): El[] {
  const [w, h] = BOARD_SIZE.scene;
  const [W] = BOARD_SIZE.wide;
  return els.map((e) => {
    const full = e.w >= w * 0.82;
    /* 中間的主視窗、角色框也跟著寬一點 */
    const grow = full
      ? W / w
      : (e.kind === 'screen' || e.kind === 'panels') && Math.abs(e.x - w / 2) < w * 0.1
        ? 1.18
        : 1;
    /* 圓的東西拉寬會變扁：等比放大 */
    const even = full && e.kind === 'item';
    return fixEl({
      ...e,
      id: newId(),
      x: W / 2 + ((e.x - w / 2) * W) / w,
      w: e.w * grow,
      h: e.h * (even ? grow : grow === 1.18 && e.kind === 'screen' && e.h < h * 0.6 ? 1.06 : 1),
    })!;
  });
}
export function normalizeWith(raw: unknown, f: SetDoc): SetDoc {
  const d = asRecord(raw);
  const colors = asArray(d.colors);
  const fonts = asRecord(d.fonts);
  const words = asRecord(d.words);
  const pics = asRecord(d.pics);
  const boards = asRecord(d.boards);
  const verdicts = asArray(d.verdicts);
  const elsOf = (raw: unknown): El[] | null => {
    const seen = new Set<string>();
    return Array.isArray(raw)
      ? raw
          .slice(0, EL_MAX)
          .map(fixEl)
          .filter((e) => e !== null)
          .map((e) => {
            if (seen.has(e.id)) e.id = newId();
            seen.add(e.id);
            return e;
          })
      : null;
  };
  const cast = Array.isArray(d.cast) ? d.cast.slice(0, CAST_MAX).map(fixCast) : f.cast;
  return {
    theme: asText(d.theme, f.theme, 40),
    colors: f.colors.map((c, i) => asHex(colors[i], c)) as Colors,
    fonts: {
      display: asFont(fonts.display, f.fonts.display),
      body: asFont(fonts.body, f.fonts.body),
      small: asFont(fonts.small, f.fonts.small),
    },
    words: {
      title: asText(words.title, f.words.title, 40),
      sub: asText(words.sub, f.words.sub, 60),
      en: asText(words.en, f.words.en, 60),
      line: asText(words.line, f.words.line, 120),
      note: asText(words.note, f.words.note, 400),
      no: asText(words.no, f.words.no, 30),
    },
    pics: Object.fromEntries(PIC_KEYS.map((k) => [k, asPic(pics[k], f.pics[k])])) as SetDoc['pics'],
    cast: cast.length ? cast : f.cast,
    verdicts: f.verdicts.map((v, i) => {
      const r = asRecord(verdicts[i]);
      return {
        title: asText(r.title, v.title, 30),
        sub: asText(r.sub, v.sub, 80),
        tone: asOneOf(r.tone, SLOTS, v.tone),
        pic: asPic(r.pic, v.pic),
      };
    }),
    board: asOneOf(d.board, BOARDS, f.board),
    who: asInt(d.who, 0, 0, CAST_MAX - 1),
    verdict: asInt(d.verdict, 0, 0, VERDICTS - 1),
    bare: asBool(d.bare, f.bare),
    flicker: asOneOf(d.flicker, FLICKERS, f.flicker),
    boards: Object.fromEntries(
      BOARDS.map((b) => {
        const r = asRecord(boards[b]);
        /* 還沒有橫長版的舊檔：從它自己的場景排出來 */
        const scene = b === 'wide' && !r.els ? elsOf(asRecord(boards.scene).els) : null;
        const els = elsOf(r.els) ?? (scene ? widen(scene) : f.boards[b].els);
        return [b, { els, seconds: asInt(r.seconds, f.boards[b].seconds, 1, 12) }];
      }),
    ) as SetDoc['boards'],
  };
}
/** 文件裡用到的上傳圖片 */
export function imageIds(d: SetDoc): (string | null | undefined)[] {
  return [
    ...PIC_KEYS.map((k) => d.pics[k].image?.id),
    ...d.verdicts.map((v) => v.pic.image?.id),
    ...d.cast.flatMap((c) => POSES.map((p) => c.pics[p]?.id)),
    ...BOARDS.flatMap((b) => d.boards[b].els.map((e) => e.pic.image?.id)),
  ];
}
/** 這幾個版面用到的內建圖（雕花框的木紋一定要） */
export function artIds(d: SetDoc, boards: readonly BoardId[] = BOARDS): string[] {
  const own = boards.flatMap((b) =>
    d.boards[b].els.filter((e) => e.kind !== 'emblem').map((e) => e.pic.art),
  );
  return [
    ...new Set([
      'framewide',
      ...PIC_KEYS.map((k) => d.pics[k].art),
      ...d.verdicts.map((v) => v.pic.art),
      ...own,
    ]),
  ].filter(Boolean);
}
/** 標題切成兩半，放在左右兩邊（奇數個字時前半多一個） */
const half = (t: string): [string, string] => {
  const all = [...t];
  const n = Math.ceil(all.length / 2);
  return [all.slice(0, n).join('').trim(), all.slice(n).join('').trim()];
};
/** 字裡的代號換成內容：{標題}、{名字}、{名字3}… */
export function fillWords(d: SetDoc, text: string, who = d.who): string {
  if (!text.includes('{')) return text;
  const n = d.cast.length;
  const person = (k: string): Cast | undefined => (k ? d.cast[Number(k) - 1] : d.cast[who % n]);
  const v = d.verdicts[d.verdict];
  const w = d.words;
  return text.replace(/\{([^{}\d]+)(\d?)\}/g, (all, key: string, k: string) => {
    const c = person(k);
    switch (key) {
      case '標題':
        return w.title;
      case '標題前半':
        return half(w.title)[0];
      case '標題後半':
        return half(w.title)[1];
      case '副標':
        return w.sub;
      case '英文':
        return w.en;
      case '短句':
        return w.line;
      case '簡介':
        return w.note;
      case '編號':
        return w.no;
      case '名字':
        return c?.name ?? '';
      case '代號':
        return c?.tag ?? '';
      case '設定':
        return c?.note ?? '';
      case '口號':
        return c?.quote ?? '';
      case '台詞':
        return c?.line ?? '';
      case '結果':
        return v?.title ?? '';
      case '結果小字':
        return v?.sub ?? '';
      default:
        return all;
    }
  });
}
/** 元素指的是哪一位（−1＝沒有這一位） */
export function personIndex(d: SetDoc, who: number): number {
  const n = d.cast.length;
  if (who === 0) return d.who % n;
  if (who === -1) return (d.who + 1) % n;
  return who - 1 < n ? who - 1 : -1;
}
export const makeTool = (initial: () => SetDoc) =>
  createDocTool<SetDoc>({
    id: TOOL_ID,
    initial,
    normalize: (raw) => normalizeWith(raw, initial()),
  });
