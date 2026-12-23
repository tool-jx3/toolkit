/**
 * 原稿的記號 → 一段一段、一格一格的字。
 *
 * - `｜漢字《讀音》`：注音或假名；中間用空白隔開、和字數相同時一個字配一個。
 * - `《《文字》》`：著重號。
 * - `[粗體]…[/粗體]`、`[大小=1.5]`、`[偏移=下,0.5]`、`[鏡像]`、`[塗黑]`、`[反白]`（英文名稱也收，見 TAGS）。
 * - 一行只有 `[插圖:1]`、`[換頁]`；一行開頭的 `[置中]`、`[置尾]`。
 *
 * 書名號《》在中文是常用標點，所以「漢字《讀音》」要加｜才算注音（bareRuby 打開時才照日文的寫法）。
 */
import { isWide, NO_LINE_END, ROTATE_V, SMALL_KANA } from '@/core/typeset/chars';

export type ShiftDir = 'up' | 'down' | 'left' | 'right';
export interface Style {
  scale: number;
  bold: boolean;
  dots: boolean;
  /** 下面四個：套用範圍的編號（同一段記號同一個），0＝沒有 */
  mirror: number;
  black: number;
  invert: number;
  shift: { id: number; dir: ShiftDir; strength: number } | null;
}
export const PLAIN: Style = {
  scale: 1,
  bold: false,
  dots: false,
  mirror: 0,
  black: 0,
  invert: 0,
  shift: null,
};

/** upright 正立、rotate 直書時轉 90°、tcy 縱中橫、word 英數字詞、space 空白、dash／dots 用線與點畫 */
export type UnitKind = 'upright' | 'rotate' | 'tcy' | 'word' | 'space' | 'dash' | 'dots';

export interface Ruby {
  text: string;
  /** 注音符號（排在字的右邊） */
  bopomofo: boolean;
  /** 這個注音蓋住幾格 */
  count: number;
}

export interface Unit {
  text: string;
  kind: UnitKind;
  style: Style;
  /** 在這一章原稿的位置 */
  src: number;
  /** 不能和前一格分開 */
  glue: boolean;
  /** 從這一格開始的注音 */
  ruby?: Ruby;
  /** 這一格被注音蓋住（不是第一格） */
  rubyIn?: boolean;
  voiced?: '゛' | '゜';
}

export type Block =
  | { kind: 'text'; units: Unit[]; align: 'start' | 'center' | 'end'; src: number; end: number }
  | { kind: 'image'; no: number; src: number }
  | { kind: 'break'; src: number };

export interface Problem {
  kind: 'tag' | 'value';
  src: number;
  text: string;
}
export interface Parsed {
  blocks: Block[];
  problems: Problem[];
  /** 不含記號與換行的字數 */
  count: number;
}

export interface ParseOptions {
  dir: 'v' | 'h';
  punct: 'tw' | 'jp';
  tcy: number;
  bareRuby: boolean;
}

type TagName = 'bold' | 'size' | 'shift' | 'mirror' | 'black' | 'invert';
/** 記號的名稱：第一個是編輯按鈕寫進去的，其他也讀 */
export const TAGS: Record<TagName, readonly string[]> = {
  bold: ['粗體', 'bold', 'b'],
  size: ['大小', 'size'],
  shift: ['偏移', 'shift'],
  mirror: ['鏡像', 'mirror'],
  black: ['塗黑', 'blackout'],
  invert: ['反白', 'invert'],
};
const TAG_OF = new Map(
  Object.entries(TAGS).flatMap(([k, names]) => names.map((n) => [n, k as TagName] as const)),
);
const NAMES = [...TAG_OF.keys()].join('|');
const DIRS: Record<string, ShiftDir> = {
  上: 'up',
  下: 'down',
  左: 'left',
  右: 'right',
  up: 'up',
  down: 'down',
  left: 'left',
  right: 'right',
};

export const SCALE_MIN = 0.5;
export const SCALE_MAX = 3;
export function readScale(v: string | undefined): number | null {
  const n = v && /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : Number.NaN;
  return n >= SCALE_MIN && n <= SCALE_MAX ? n : null;
}
export function readShift(v: string | undefined): { dir: ShiftDir; strength: number } | null {
  const m = /^\s*([^,，\s]+)\s*[,，]\s*(\d+(?:\.\d+)?)\s*$/.exec(v ?? '');
  const dir = m && DIRS[m[1]];
  const n = Number(m?.[2]);
  return dir && n > 0 && n <= 1 ? { dir, strength: n } : null;
}

interface Tag {
  at: number;
  end: number;
  name: TagName;
  close: boolean;
  value?: string;
}

/** 有頭有尾、數值看得懂的記號才算數；其他照原文印出來並回報 */
function readTags(body: string, problems: Problem[]): Map<number, Tag> {
  const out = new Map<number, Tag>();
  const open: Tag[] = [];
  const re = new RegExp(`\\[(/?)(${NAMES})(?:=([^\\]\\n]*))?\\]`, 'g');
  for (let m = re.exec(body); m; m = re.exec(body)) {
    const tag: Tag = {
      at: m.index,
      end: re.lastIndex,
      name: TAG_OF.get(m[2]) as TagName,
      close: !!m[1],
      value: m[3],
    };
    if (!tag.close) {
      open.push(tag);
      continue;
    }
    let i = open.length - 1;
    while (i >= 0 && open[i].name !== tag.name) i--;
    if (i < 0) {
      problems.push({ kind: 'tag', src: tag.at, text: m[0] });
      continue;
    }
    const [start] = open.splice(i, 1);
    const bad =
      (start.name === 'size' && readScale(start.value) === null) ||
      (start.name === 'shift' && readShift(start.value) === null);
    if (bad) {
      problems.push({ kind: 'value', src: start.at, text: body.slice(start.at, start.end) });
      continue;
    }
    out.set(start.at, start);
    out.set(tag.at, tag);
  }
  for (const t of open) problems.push({ kind: 'tag', src: t.at, text: body.slice(t.at, t.end) });
  return out;
}

const COMBINING =
  /^[\u0300-\u036f\u20d0-\u20ff\ufe00-\ufe0f\u200d]$|^[\u{e0100}-\u{e01ef}]$|^[\u{1f3fb}-\u{1f3ff}]$/u;
/** 切成看起來的一個字（異體字選擇符、組合記號跟著前一個字） */
export function splitGlyphs(s: string): string[] {
  const out: string[] = [];
  let join = false;
  for (const ch of s) {
    if (out.length && (join || COMBINING.test(ch))) out[out.length - 1] += ch;
    else out.push(ch);
    join = ch === '\u200d';
  }
  return out;
}

const DASH = /^[—―─]$/;
const DOTS = /^[…‥⋯]$/;
const KANA = /^[ぁ-ゖァ-ヺ]$/;
const BOPOMOFO = /^˙?[\u3105-\u312f\u31a0-\u31bf]{1,4}[ˊˇˋ˙]?$/;
/** 台灣的直書：冒號、分號不轉（日文會轉） */
const TW_UPRIGHT = new Set('：；');
const isSpace = (ch: string) => ch === ' ' || ch === '\t' || ch === '\u00a0';

/** 一串同樣式的字 → 一格一格 */
function pushText(out: Unit[], text: string, src: number, style: Style, o: ParseOptions): void {
  const chars = splitGlyphs(text);
  let at = src;
  const add = (t: string, kind: UnitKind, glue = false) => {
    out.push({ text: t, kind, style, src: at, glue });
    at += t.length;
  };
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (isSpace(ch)) {
      add(' ', 'space');
      continue;
    }
    if (DASH.test(ch) || DOTS.test(ch)) {
      /* 兩個連著的破折號、刪節號不拆開 */
      const prev = out[out.length - 1];
      const pair = i > 0 && chars[i - 1] === ch && prev && !prev.glue;
      add(ch, DASH.test(ch) ? 'dash' : 'dots', !!pair);
      continue;
    }
    if ((ch === '゛' || ch === '゜') && i > 0 && KANA.test(chars[i - 1])) {
      out[out.length - 1].voiced = ch;
      at += ch.length;
      continue;
    }
    if (isWide(ch) || ch === '　') {
      const turn = o.dir === 'v' && ROTATE_V.has(ch) && !(o.punct === 'tw' && TW_UPRIGHT.has(ch));
      add(ch, turn ? 'rotate' : 'upright');
      continue;
    }
    let j = i + 1;
    while (j < chars.length && !isWide(chars[j]) && !isSpace(chars[j]) && !DOTS.test(chars[j])) {
      if (DASH.test(chars[j]) || chars[j] === '　') break;
      j++;
    }
    const word = chars.slice(i, j).join('');
    if (o.dir === 'v' && tcyOk(word, o.tcy)) add(word, 'tcy');
    else if (o.dir === 'v' && ROTATE_V.has(ch) && word.length === 1) add(word, 'rotate');
    else add(word, 'word');
    i = j - 1;
  }
}

const tcyOk = (w: string, max: number): boolean =>
  max > 0 && ((/^\d+$/.test(w) && w.length <= max) || /^[!?]{1,2}$/.test(w));

const RUBY = /《《([^《》\n]+)》》|[｜|]([^｜|《》\n]+)《([^《》\n]+)》/g;
const RUBY_BARE =
  /《《([^《》\n]+)》》|(?:[｜|]([^｜|《》\n]+)|([\u4e00-\u9fff々〆ヵヶ]+))《([^《》\n]+)》/g;

const SYLLABLE = /˙?(?:[ㄅ-ㄙ][ㄧㄨㄩ]?[ㄚ-ㄦ]?|[ㄧㄨㄩ][ㄚ-ㄦ]?|[ㄚ-ㄦ])[ˊˇˋ]?/g;

function pushRuby(
  out: Unit[],
  base: string,
  src: number,
  ruby: string,
  st: Style,
  o: ParseOptions,
) {
  const from = out.length;
  pushText(out, base, src, st, o);
  const units = out.slice(from);
  if (!units.length) return;
  const parts = ruby.trim().split(/[ 　]+/);
  if (parts.length > 1 && parts.length === units.length) {
    units.forEach((u, i) => {
      u.ruby = { text: parts[i], bopomofo: BOPOMOFO.test(parts[i]), count: 1 };
    });
    return;
  }
  const one = parts.join('');
  /* 注音符號沒有用空白隔開：照音節切得剛好一字一個時，各自排在字旁邊 */
  const syllables = units.length > 1 ? one.match(SYLLABLE) : null;
  if (syllables?.length === units.length && syllables.join('') === one) {
    units.forEach((u, i) => {
      u.ruby = { text: syllables[i], bopomofo: true, count: 1 };
    });
    return;
  }
  units[0].ruby = {
    text: one,
    bopomofo: units.length === 1 && BOPOMOFO.test(one),
    count: units.length,
  };
  for (const u of units.slice(1)) {
    u.rubyIn = true;
    u.glue = true;
  }
}

/** 一段（沒有記號邊界的）文字：著重號、注音、其他 */
function pushRun(out: Unit[], text: string, src: number, st: Style, o: ParseOptions): void {
  const re = o.bareRuby ? RUBY_BARE : RUBY;
  re.lastIndex = 0;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    pushText(out, text.slice(last, m.index), src + last, st, o);
    const at = src + m.index;
    if (m[1] !== undefined) pushText(out, m[1], at + 2, { ...st, dots: true }, o);
    else {
      const base = m[2] ?? (o.bareRuby ? m[3] : '');
      const reading = o.bareRuby ? m[4] : m[3];
      pushRuby(out, base, at + (m[2] !== undefined ? 1 : 0), reading, st, o);
    }
    last = re.lastIndex;
  }
  pushText(out, text.slice(last), src + last, st, o);
}

const IMAGE_LINE = /^\s*\[(?:插圖|挿絵|image)[:：](\d+)\]\s*$/;
const BREAK_LINE = /^\s*\[(?:換頁|改ページ|page)\]\s*$/;
const ALIGN = /^(\s*)\[(置中|置尾|center|end)\]/;

export function parseBody(body: string, o: ParseOptions): Parsed {
  const problems: Problem[] = [];
  const tags = readTags(body, problems);
  const blocks: Block[] = [];
  let style = PLAIN;
  const stack: { name: TagName; before: Style }[] = [];
  let count = 0;
  let lineStart = 0;
  for (const raw of body.split('\n')) {
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
    const start = lineStart;
    lineStart += raw.length + 1;
    const image = IMAGE_LINE.exec(line);
    if (image) {
      blocks.push({ kind: 'image', no: Number(image[1]), src: start });
      continue;
    }
    if (BREAK_LINE.test(line)) {
      blocks.push({ kind: 'break', src: start });
      continue;
    }
    const align = ALIGN.exec(line);
    const units: Unit[] = [];
    let at = align ? align[0].length : 0;
    let from = at;
    let marked = false;
    while (at <= line.length) {
      const tag = at < line.length ? tags.get(start + at) : undefined;
      if (at < line.length && !tag) {
        at++;
        continue;
      }
      if (at > from) pushRun(units, line.slice(from, at), start + from, style, o);
      if (!tag) break;
      marked = true;
      if (!tag.close) {
        stack.push({ name: tag.name, before: style });
        style = applyTag(style, tag);
      } else {
        const i = stack.map((s) => s.name).lastIndexOf(tag.name);
        const rest = stack.splice(i);
        style = undo(style, rest[0].before, tag.name);
        stack.push(...rest.slice(1));
      }
      at += tag.end - tag.at;
      from = at;
    }
    /* 只有記號的一行不佔位置 */
    if (marked && !units.length && !line.replace(/\[[^\]]*\]/g, '').trim()) continue;
    for (const u of units)
      if (u.kind !== 'space' && u.text !== '　') count += splitGlyphs(u.text).length;
    blocks.push({
      kind: 'text',
      units,
      align: align ? (/中|center/.test(align[2]) ? 'center' : 'end') : 'start',
      src: start,
      end: start + line.length,
    });
  }
  return { blocks, problems, count };
}

function applyTag(s: Style, t: Tag): Style {
  /* 範圍的編號用記號的位置，同一章裡不會重複 */
  const id = t.at + 1;
  switch (t.name) {
    case 'bold':
      return { ...s, bold: true };
    case 'size':
      return { ...s, scale: readScale(t.value) ?? 1 };
    case 'shift': {
      const v = readShift(t.value);
      return { ...s, shift: v && { id, ...v } };
    }
    default:
      return { ...s, [t.name]: id };
  }
}
/** 關掉一個記號：只把那一項改回打開之前的樣子（記號交錯時其他的留著） */
function undo(now: Style, before: Style, name: TagName): Style {
  switch (name) {
    case 'bold':
      return { ...now, bold: before.bold };
    case 'size':
      return { ...now, scale: before.scale };
    default:
      return { ...now, [name]: before[name] };
  }
}

/** 一行字（題名、書名、頁碼）：只看注音與著重號 */
export function parseLine(text: string, style: Partial<Style>, o: ParseOptions): Unit[] {
  const out: Unit[] = [];
  pushRun(out, text, 0, { ...PLAIN, ...style }, o);
  return out;
}

/** 原稿裡所有的記號（上色用；注音整個一起，第 1、2 組是字與讀音） */
export const NOTATION = new RegExp(
  `\\[/?(?:${NAMES})(?:=[^\\]\\n]*)?\\]|\\[(?:插圖|挿絵|image)[:：]\\d+\\]|\\[(?:換頁|改ページ|page|置中|置尾|center|end)\\]|《《|》》|[｜|]([^｜|《》\\n]+)(《[^《》\\n]+》)`,
  'g',
);

/** 拿掉記號，只留看得到的字（目錄、書眉、檔名） */
export function plainText(s: string): string {
  return s
    .replace(new RegExp(`\\[/?(?:${NAMES})(?:=[^\\]\\n]*)?\\]`, 'g'), '')
    .replace(/《《([^《》\n]+)》》/g, '$1')
    .replace(/[｜|]([^｜|《》\n]+)《[^《》\n]+》/g, '$1');
}

/* ---------- 避頭尾 ---------- */

const HEAD_EXTRA = new Set('゛゜ゝゞヽヾ〻々％‰℃．・·!?,.:;)]}');
const NO_HEAD = new Set('，。、；：！？」』）】》〉〕〗〙〛｝］”’ー～〜');
/** 不能放在行首 */
export const badHead = (u: Unit): boolean => {
  if (u.kind === 'dash' || u.kind === 'dots' || u.kind === 'space') return false;
  const ch = u.text[0];
  return NO_HEAD.has(ch) || HEAD_EXTRA.has(ch) || SMALL_KANA.has(ch);
};
export const smallHead = (u: Unit): boolean => SMALL_KANA.has(u.text[0]);
/** 不能放在行尾 */
export const badTail = (u: Unit): boolean => NO_LINE_END.has(u.text[u.text.length - 1]);
/** 可以掛在行尾外面的句讀 */
export const canHang = (u: Unit): boolean => /^[，。、．]$/.test(u.text);
export const isTalk = (u: Unit | undefined): boolean =>
  !!u && /^[「『（【〈《〔［｛“‘([]/.test(u.text);
