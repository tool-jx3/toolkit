/**
 * 行 → 段落：同一段的行接起來（跨欄、跨頁也接），並記住每一行在段落文字裡的位置，
 * 頁面上點的、選的才能換回文字。判斷的方法與門檻參考原作（MIT，見 tools/pdf-reader/UPSTREAM_LICENSE）。
 */
import { LATIN_END, LATIN_START, type Line, type PageLayout, quantile } from './columns';

/** 段落裡的一行：第幾頁、第幾塊、第幾行，對應段落文字的 start～end */
export interface LineRef {
  page: number;
  block: number;
  line: number;
  start: number;
  end: number;
}

export interface Paragraph {
  text: string;
  /** 和前一段之間的換行 */
  before: string;
  /** 空的：頁碼標記 */
  lines: LineRef[];
}

export interface ParagraphOptions {
  joinLines: boolean;
  pageMarks: boolean;
}

/** 排成一列的行，附上它那一塊的左右端與行距 */
interface FlowLine {
  text: string;
  size: number;
  mainSize: number;
  ref: Omit<LineRef, 'start' | 'end'>;
  wide: boolean;
  /** 離這一塊文字的左端多遠、右端還差多遠 */
  indent: number;
  shortBy: number;
  /** 沒有寫滿就換行了：下一行是新的一段 */
  short: boolean;
  /** 到同一塊下一行的距離；null＝這一塊的最後一行 */
  gap: number | null;
  /** 這一塊的行距（中位數） */
  pitch: number;
}

const BULLET = /^[　・●○■□◆◇▼▽▲△▶▷※★☆•◎◉➤→\-–①-⑳]/;
const NUMBERED = /^[0-9０-９]+[.．)）、]/;
/** 「第三章」是標題，「第二天」不是（原作看到「第」就分段，D5） */
const CHAPTER = /^第[0-9０-９〇一二三四五六七八九十百]+[章節幕話回部篇卷場]/;
const startsItem = (text: string) => BULLET.test(text) || NUMBERED.test(text) || CHAPTER.test(text);

/* 這些開頭常是新的一段（對話；技能、標籤、旁白），但也常是上一行的句子接下來 */
const TALK = /^[「『]/;
const ASIDE = /^[【〈《（(—―]/;
const SENTENCE_END = /[。．.！？!?…‥—―][」』】〉》）)]*$|[」』]$/;
/** 頁碼、目錄的一行、數值 */
const NUMBER_END = /[0-9０-９][\s\-–—―]*$/;

/** 英文字放不下會整個換到下一行，右端本來就不齊：空出來的地方要比那個字還寬才算沒寫滿（D6） */
const firstWord = (text: string) => /^[A-Za-z0-9'’,.-]+/.exec(text)?.[0].length ?? 0;
const markShort = (flow: readonly FlowLine[]) =>
  flow.forEach((l, i) => {
    l.short = l.shortBy > (1.5 + 0.5 * firstWord(flow[i + 1]?.text ?? '')) * l.size;
  });
const isIndented = (l: FlowLine) => l.indent > 0.6 * l.size;
/** 標題與內文：字的大小差很多（原作不看，標題會和下面的內文接起來，D8） */
const resized = (a: FlowLine, b: FlowLine) =>
  Math.max(a.mainSize, b.mainSize) > 1.25 * Math.min(a.mainSize, b.mainSize);
const hasWideGap = (l: FlowLine) => l.gap !== null && l.gap > 1.7 * l.pitch;

function flowOf(page: number, layout: PageLayout): FlowLine[] {
  return layout.blocks.flatMap((block, b) => {
    const { lines } = block;
    if (!lines.length) return [];
    /* 用分位數：凸出去的一兩行（頁碼）不會改變左右端 */
    const left = quantile(
      lines.map((l) => l.x0),
      0.1,
    );
    const right = quantile(
      lines.map((l) => l.x1),
      0.75,
    );
    const gapAfter = (l: Line, i: number) =>
      i + 1 < lines.length ? lines[i + 1].baseline - l.baseline : null;
    const gaps = lines.map(gapAfter);
    const pitch =
      quantile(
        gaps.filter((g) => g !== null),
        0.5,
      ) || lines[0].size * 1.5;
    return lines.map((l, i) => ({
      text: l.text,
      size: l.size,
      mainSize: l.mainSize,
      ref: { page, block: b, line: i },
      wide: block.wide,
      indent: l.x0 - left,
      shortBy: right - l.x1,
      short: false,
      gap: gaps[i],
      pitch,
    }));
  });
}

/* ---------- 這份文件怎麼標示段落的開頭 ---------- */

type Marking = 'indent' | 'space' | null;

interface Style {
  talk: Marking;
  other: Marking;
  /** 這一行下面的距離比一般的行距大 */
  setApart(l: FlowLine): boolean;
}

/**
 * 上一行沒寫滿時，下一行一定是新的一段：數這些地方是縮排、還是多空一點。
 * 對話分開數（常常不縮排）。少於 4 處看不出來。
 */
function styleOf(flow: readonly FlowLine[]): Style {
  /* 一行一段的欄，行距的中位數就是段距，所以另外看寫滿的行 */
  const running = quantile(
    flow.flatMap((l) => (l.gap !== null && !l.short ? [l.gap / l.size] : [])),
    0.5,
  );
  const setApart = (l: FlowLine) =>
    l.gap !== null && l.gap > 1.15 * Math.min(l.pitch, running * l.size);

  const marking = (talk: boolean): Marking => {
    let starts = 0;
    let indented = 0;
    let spaced = 0;
    flow.forEach((l, i) => {
      if (l.ref.line === 0 || TALK.test(l.text) !== talk) return;
      if (!flow[i - 1].short || startsItem(l.text)) return;
      starts++;
      if (isIndented(l)) indented++;
      else if (setApart(flow[i - 1])) spaced++;
    });
    if (starts < 4) return null;
    if (indented > (starts * 2) / 3) return 'indent';
    return indented + spaced > (starts * 2) / 3 ? 'space' : null;
  };
  return { talk: marking(true), other: marking(false), setApart };
}

/** b 是不是新的一段 */
function startsParagraph(a: FlowLine, b: FlowLine, style: Style): boolean {
  if (a.short || isIndented(b) || startsItem(b.text) || hasWideGap(a) || resized(a, b)) return true;
  const talk = TALK.test(b.text);
  if (!talk && !ASIDE.test(b.text)) return false;
  if (NUMBER_END.test(a.text)) return true;
  if (!SENTENCE_END.test(a.text)) return false;
  /* 句子結束了，但這份文件的新段落會縮排或空一點，這裡沒有：是同一段（跨欄看不出空多少） */
  const marking = talk ? style.talk : style.other;
  const wouldShow = marking === 'indent' || (marking === 'space' && a.gap !== null);
  return !wouldShow || style.setApart(a);
}

/* ---------- 組成段落 ---------- */

/** 同一段的兩行怎麼接：英文斷字拿掉連字號、英文單字之間補空格，其他直接接 */
function joint(a: string, b: string): 'hyphen' | 'space' | 'none' {
  if (/[a-z]-$/.test(a) && /^[a-z]/.test(b)) return 'hyphen';
  return LATIN_END.test(a) && LATIN_START.test(b) ? 'space' : 'none';
}

export function buildParagraphs(
  pages: readonly { number: number; layout: PageLayout }[],
  { joinLines, pageMarks }: ParagraphOptions,
): Paragraph[] {
  const byPage = pages.map((p) => ({ number: p.number, flow: flowOf(p.number, p.layout) }));
  const flow = byPage.flatMap((p) => p.flow);
  markShort(flow);
  const style = styleOf(flow);
  const out: Paragraph[] = [];
  let current: Paragraph | null = null;
  let prev: FlowLine | null = null;

  const begin = (before: string) => {
    const para: Paragraph = { text: '', before, lines: [] };
    out.push(para);
    return para;
  };

  for (const page of byPage) {
    if (pageMarks) {
      out.push({ text: `[p.${page.number}]`, before: '\n\n', lines: [] });
      current = null;
      prev = null;
    }
    for (const line of page.flow) {
      let para: Paragraph | null = current;
      if (!para || !prev) {
        para = begin('\n');
      } else {
        const newBlock = line.ref.line === 0;
        const heading = newBlock && (line.wide || prev.wide);
        const fresh = heading || startsParagraph(prev, line, style);
        if (fresh) {
          const blank = joinLines ? heading || hasWideGap(prev) : newBlock;
          para = begin(blank ? '\n\n' : '\n');
        } else if (!joinLines) {
          para.text += newBlock ? '\n\n' : '\n';
        } else {
          const how = joint(prev.text, line.text);
          if (how === 'space') para.text += ' ';
          if (how === 'hyphen') {
            para.text = para.text.slice(0, -1);
            const last = para.lines.at(-1);
            if (last) last.end--;
          }
        }
      }
      const start = para.text.length;
      para.text += line.text;
      para.lines.push({ ...line.ref, start, end: para.text.length });
      current = para;
      prev = line;
    }
  }
  return out;
}

const tidy = (text: string) => text.replace(/\n{3,}/g, '\n\n');

/** 全部的文字 */
export function wholeText(paras: readonly Paragraph[]): string {
  return tidy(paras.map((p, i) => (i ? p.before : '') + p.text).join('')).trim();
}

/** 從一個位置到另一個位置的文字（可以跨段落） */
export function textBetween(
  paras: readonly Paragraph[],
  from: { para: number; at: number },
  to: { para: number; at: number },
): string {
  let text = '';
  for (let i = from.para; i <= to.para; i++) {
    const p = paras[i];
    if (i > from.para) text += p.before;
    text += p.text.slice(i === from.para ? from.at : 0, i === to.para ? to.at : undefined);
  }
  return tidy(text);
}
