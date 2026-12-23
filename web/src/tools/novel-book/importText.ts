/** 讀現成的稿：TXT／Markdown 切成一章一章；原作（ビブリオPDF）存的 JSON */
import { asArray, asInt, asRecord, asText } from '@/core/storage';
import { type BookDoc, CHAPTERS_MAX, type Chapter, initial, newChapter, QR_MAX } from './model';

const NUM = '[0-9０-９一二三四五六七八九十百千〇零兩两]+';
/** 單獨一行的「第三章 雨夜」「序章」「Chapter 3」也當成章名 */
const HEAD = new RegExp(
  `^(?:第\\s*${NUM}\\s*[章話话回幕節节部卷夜].{0,40}|(?:序章|序幕|楔子|終章|尾聲|後記|番外|プロローグ|エピローグ|あとがき)(?:[\\s　：:].{0,40})?|(?:chapter|episode)\\s*\\d+.{0,40})$`,
  'i',
);
/** 句子（「第一章是…。」）不是章名 */
const SENTENCE = /[。，、；！？!?」』]$/;

const trimBody = (lines: readonly string[]): string =>
  lines
    .join('\n')
    .replace(/^(?:[ \t　]*\n)+/, '')
    .replace(/\s+$/, '');

/** Markdown 的粗體 → 本工具的記號 */
const fromMarkdown = (s: string): string =>
  s.replace(/\*\*([^*\n]+)\*\*/g, '[粗體]$1[/粗體]').replace(/^\s*(?:-{3,}|\*{3,})\s*$/, '[換頁]');

export interface ImportedText {
  /** `# 書名` 只有一個、下面都是 `##` 時 */
  title: string;
  chapters: Pick<Chapter, 'title' | 'body'>[];
}

export function splitChapters(source: string): ImportedText {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const marks = lines.map((l) => /^(#{1,3})\s+(.+?)\s*#*$/.exec(l.trim()));
  const level = (n: number) => marks.filter((m) => m?.[1].length === n).length;
  const markdown = marks.some(Boolean);
  let title = '';
  let use = 1;
  if (level(1) === 1 && level(2) > 0) {
    title = marks.find((m) => m?.[1].length === 1)?.[2] ?? '';
    use = 2;
  } else if (!level(1)) use = level(2) ? 2 : 3;
  const out: { title: string; lines: string[] }[] = [{ title: '', lines: [] }];
  lines.forEach((l, i) => {
    const m = marks[i];
    const t = l.trim();
    if (m && m[1].length < use) return;
    const head = m
      ? m[1].length === use
        ? m[2]
        : null
      : !markdown && t.length <= 50 && HEAD.test(t) && !SENTENCE.test(t)
        ? t
        : null;
    if (head !== null) out.push({ title: head.slice(0, 200), lines: [] });
    else
      out[out.length - 1].lines.push(markdown ? (m ? `[粗體]${m[2]}[/粗體]` : fromMarkdown(l)) : l);
  });
  const chapters = out
    .map((c) => ({ title: c.title, body: trimBody(c.lines) }))
    .filter((c) => c.title || c.body)
    .slice(0, CHAPTERS_MAX);
  return { title, chapters };
}

/* ---------- 原作的原稿檔 ---------- */

/** 是不是ビブリオPDF 存的檔 */
export const isBiblio = (v: unknown): boolean => {
  const r = asRecord(v);
  return Array.isArray(r.chapters) && typeof r.bookTitle === 'string' && 'mode' in r;
};

const num = (v: unknown, fb: number, min: number, max: number): number => {
  const n = Number(v);
  return v !== '' && v !== null && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb;
};
const pick = <T extends string>(v: unknown, list: readonly T[], fb: T): T =>
  list.includes(v as T) ? (v as T) : fb;

/** 原作的檔 → 本工具的文件（圖片不讀：編號留在內文裡，照著再放一次） */
export function fromBiblio(v: unknown): BookDoc {
  const r = asRecord(v);
  const d = initial();
  const [folio, head, title, end, col, toc, dakuten] = [
    r.folio,
    r.runningHead,
    r.chapterTitle,
    r.endMark,
    r.colophon,
    r.toc,
    r.dakuten,
  ].map(asRecord);
  d.title = asText(r.bookTitle, '', 300);
  const chapters = asArray(r.chapters)
    .slice(0, CHAPTERS_MAX)
    .map((c) => {
      const o = asRecord(c);
      return newChapter(asText(o.title, '', 200), asText(o.body, '', 1_000_000));
    });
  if (chapters.length) d.chapters = chapters;
  d.page.paper = r.paper === 'a6' ? 'a6' : 'a5';
  d.page.landscape = r.orientation === 'landscape';
  d.page.dir = r.mode === 'horizontal' ? 'h' : 'v';
  d.page.columns = r.mode === 'vertical2' ? 2 : 1;
  d.page.margin = pick(r.margin, ['narrow', 'normal', 'wide'], 'normal');
  if (r.bindingDirectionExplicit === true)
    d.page.binding = pick(r.bindingDirection, ['right', 'left'], 'right');
  /* 原作的字級是 px */
  d.text.size = Math.round(num(r.font, 14, 8, 26) * 0.75 * 4) / 4;
  d.text.leading = num(r.line, 1.9, 1.2, 3);
  d.text.indent = r.indent === false ? 0 : 1;
  d.text.tight = false;
  d.text.punct = 'jp';
  d.text.bareRuby = true;
  d.text.font = { source: 'google', family: 'Noto Serif JP', weight: 400 };
  d.text.voiced = {
    size: num(dakuten.size, d.text.voiced.size, 0.4, 1.3),
    right: num(dakuten.right, d.text.voiced.right, -0.5, 1),
    top: num(dakuten.top, d.text.voiced.top, -0.7, 0.7),
  };
  d.chapter.start = r.chapterPageBreak === false ? 'flow' : 'page';
  d.chapter.showTitle = title.enabled !== false;
  d.chapter.scale = title.size === 'same' ? 1 : num(title.size, 1, 1, 2.5);
  d.chapter.bold = title.bold === true;
  d.chapter.gap = Math.round(num(title.gap, 1.8, 0, 10));
  d.titlePage.on = r.includeTitlePage === true;
  d.toc.on = toc.enabled === true;
  d.toc.columns = asInt(toc.columns, 1, 1, 3);
  d.folio.on = folio.enabled !== false;
  d.folio.position = pick(folio.position, ['center', 'outside', 'inside'], 'center');
  d.folio.deco = pick(folio.style, ['dash', 'plain', 'paren'], 'dash');
  d.folio.start = Math.trunc(num(folio.start, 1, 1, 99999));
  d.folio.hideFirst = folio.hideFirst === true;
  d.head.on = head.enabled === true;
  d.head.content = pick(head.content, ['book', 'chapter', 'both'], 'book');
  d.head.position = pick(head.position, ['outside', 'inside', 'center'], 'outside');
  d.head.hide = pick(head.hideMode, ['none', 'first', 'chapter'], 'first');
  d.ending = { on: end.enabled === true, text: asText(end.text, '完', 30) };
  const c = d.colophon;
  c.on = col.enabled === true;
  c.dir = col.writing === 'vertical' ? 'v' : 'h';
  c.size = num(col.fontSize, 12, 8, 21) * 0.75;
  c.date = asText(col.date, '', 100);
  c.circle = asText(col.circle, '', 200);
  c.printer = asText(col.printer, '', 200);
  c.contact = asText(col.contact, '', 500);
  d.author = asText(col.author, '', 200);
  const qr = [
    { on: col.qrEnabled, text: col.qrUrl, label: col.qrLabel, size: col.qrSize },
    { on: col.qr2Enabled, text: col.qr2Url, label: col.qr2Label, size: col.qr2Size },
  ];
  c.qr = qr
    .filter((q) => q.on === true)
    .slice(0, QR_MAX)
    .map((q) => ({
      text: asText(q.text, '', 1000),
      label: asText(q.label, '', 60),
      size: num(q.size, 22, 10, 50),
    }));
  return d;
}
