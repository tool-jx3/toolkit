/** 從原始碼找出每一節、它往哪裡去；不編譯也看得懂（編輯器的清單、地圖、上色用） */
export interface Node {
  /** 節的名字；小節是「節.小節」；開頭（第一節之前）是空字串 */
  id: string;
  /** 第幾行（0 起算） */
  line: number;
  isFunction: boolean;
  to: string[];
  /** 走得到 END 或 DONE */
  ends: boolean;
  words: number;
}
const WORD = '[\\p{L}\\p{N}_]+';
const KNOT = new RegExp(`^\\s*={2,}\\s*(function\\s+)?(${WORD})`, 'u');
const STITCH = new RegExp(`^\\s*=\\s*(${WORD})`, 'u');
const GOTO = new RegExp(`(?:->|<-)\\s*(${WORD}(?:\\.${WORD})*)`, 'gu');
const LABEL = new RegExp(`^[\\s*+-]*\\(\\s*(${WORD})\\s*\\)`, 'u');

/** 拿掉註解，行數不變 */
export function bare(source: string): string[] {
  const out: string[] = [];
  let inside = false;
  for (const raw of source.split('\n')) {
    let line = '';
    for (let i = 0; i < raw.length; i++) {
      if (inside) {
        if (raw.startsWith('*/', i)) {
          inside = false;
          i++;
        }
      } else if (raw.startsWith('/*', i)) {
        inside = true;
        i++;
      } else if (raw.startsWith('//', i)) break;
      else line += raw[i];
    }
    out.push(line);
  }
  return out;
}
export function scan(source: string): Node[] {
  const lines = bare(source);
  const nodes: Node[] = [{ id: '', line: 0, isFunction: false, to: [], ends: false, words: 0 }];
  /** 標籤 → 在哪一節 */
  const labels = new Map<string, string>();
  const raw: { from: number; name: string; knot: string }[] = [];
  let knot = '';
  let now = nodes[0]!;
  lines.forEach((line, i) => {
    const k = KNOT.exec(line);
    const s = k ? null : knot ? STITCH.exec(line) : null;
    if (k || s) {
      if (k) knot = k[2]!;
      now = {
        id: k ? knot : `${knot}.${s![1]}`,
        line: i,
        isFunction: k ? !!k[1] : now.isFunction,
        to: [],
        ends: false,
        words: 0,
      };
      nodes.push(now);
      return;
    }
    const l = LABEL.exec(line);
    if (l) {
      labels.set(`${knot}.${l[1]}`, now.id);
      if (!labels.has(l[1]!)) labels.set(l[1]!, now.id);
    }
    for (const m of line.matchAll(GOTO)) {
      if (m[1] === 'END' || m[1] === 'DONE') now.ends = true;
      else raw.push({ from: nodes.length - 1, name: m[1]!, knot });
    }
    if (!/^\s*(~|VAR |CONST |LIST |INCLUDE |EXTERNAL )/.test(line))
      now.words += line
        .replace(/#.*$/, '')
        .replace(/->.*$/, '')
        .replace(/[\s*+\-[\]{}|]/g, '').length;
  });
  const ids = new Set(nodes.map((n) => n.id));
  for (const { from, name, knot: k } of raw) {
    const to = ids.has(`${k}.${name}`)
      ? `${k}.${name}`
      : ids.has(name)
        ? name
        : (labels.get(`${k}.${name}`) ?? labels.get(name));
    const n = nodes[from]!;
    if (to !== undefined && !n.to.includes(to)) n.to.push(to);
  }
  /* 節一開頭就是小節：自己走進第一個小節 */
  nodes.forEach((n, i) => {
    const next = nodes[i + 1];
    if (n.id && !n.words && !n.to.length && next?.id.startsWith(`${n.id}.`)) n.to.push(next.id);
  });
  return nodes.filter((n) => n.id || n.words || n.to.length);
}
/** 游標在哪一節 */
export const nodeAt = (nodes: readonly Node[], line: number): Node | undefined =>
  [...nodes].reverse().find((n) => n.line <= line);
/** 用到的變數（VAR、LIST） */
export function varsOf(source: string): string[] {
  const out = new Set<string>();
  for (const l of bare(source)) {
    const m = new RegExp(`^\\s*(?:VAR|LIST)\\s+(${WORD})\\s*=`, 'u').exec(l);
    if (m) out.add(m[1]!);
  }
  return [...out];
}
/** 「名字：台詞」的名字，多的排前面 */
export function speakersOf(source: string): string[] {
  const n = new Map<string, number>();
  for (const l of bare(source)) {
    const m = /^[\s*+-]*([^\s：:{}[\]*+~=#|，。！？「」-]{1,12})：/.exec(l);
    if (m) n.set(m[1]!, (n.get(m[1]!) ?? 0) + 1);
  }
  return [...n].sort((a, b) => b[1] - a[1]).map(([k]) => k);
}
/** 標籤「# 某某: 名字」用到的名字 */
function named(source: string, keys: string): string[] {
  const out = new Set<string>();
  const re = new RegExp(`#\\s*(?:${keys})\\s*[:：]\\s*([^#\\]\\n]+)`, 'gi');
  for (const l of bare(source))
    for (const m of l.matchAll(re)) {
      const t = m[1]!.trim();
      if (t && t !== '無') out.add(t);
    }
  return [...out];
}
export const picsOf = (source: string): string[] => named(source, '圖|背景圖|image|background');
export const puzzlesOf = (source: string): string[] => named(source, '謎題|puzzle');

export type Tone = 'head' | 'choice' | 'gather' | 'go' | 'logic' | 'tag' | 'note' | 'text';
export interface Piece {
  tone: Tone;
  text: string;
}
/** 一行分成幾段上色；字一個都不能少 */
export function pieces(line: string, inside: boolean): { list: Piece[]; inside: boolean } {
  const list: Piece[] = [];
  const add = (tone: Tone, text: string) => {
    if (!text) return;
    const last = list[list.length - 1];
    if (last?.tone === tone) last.text += text;
    else list.push({ tone, text });
  };
  let i = 0;
  let block = inside;
  if (!block) {
    if (
      /^\s*=/.test(line) ||
      /^\s*(VAR|CONST|LIST|INCLUDE|EXTERNAL)\s/.test(line) ||
      /^\s*~/.test(line)
    ) {
      const cut = line.indexOf('//');
      add(/^\s*=/.test(line) ? 'head' : 'logic', cut < 0 ? line : line.slice(0, cut));
      add('note', cut < 0 ? '' : line.slice(cut));
      return { list, inside: false };
    }
    const lead = /^(\s*(?:[*+]\s*)+|\s*(?:-(?!>)\s*)+)/.exec(line);
    if (lead) {
      add(/[*+]/.test(lead[0]) ? 'choice' : 'gather', lead[0]);
      i = lead[0].length;
    }
  }
  let depth = 0;
  while (i < line.length) {
    const rest = line.slice(i);
    if (block) {
      const end = rest.indexOf('*/');
      add('note', end < 0 ? rest : rest.slice(0, end + 2));
      if (end < 0) return { list, inside: true };
      block = false;
      i += end + 2;
      continue;
    }
    if (rest.startsWith('/*')) {
      block = true;
      continue;
    }
    if (rest.startsWith('//')) {
      add('note', rest);
      break;
    }
    const go = /^(->->|->|<-)\s*[\p{L}\p{N}_.]*/u.exec(rest);
    if (go) {
      add('go', go[0]);
      i += go[0].length;
      continue;
    }
    if (rest[0] === '#') {
      const end = rest.search(/\/\/|\]/);
      add('tag', end < 0 ? rest : rest.slice(0, end));
      i += end < 0 ? rest.length : end;
      if (end === 0) i++;
      continue;
    }
    if (rest[0] === '{') depth++;
    add(depth ? 'logic' : /[[\]]/.test(rest[0]!) ? 'choice' : 'text', rest[0]!);
    if (rest[0] === '}') depth = Math.max(0, depth - 1);
    i++;
  }
  return { list, inside: block };
}
