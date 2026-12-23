/** 文字檔與 Markdown */
import { Marked } from 'marked';
import { escapeHtml } from '@/core/html';
import type { Doc } from '../model';
import { type Read, readHtml } from './html';

const marked = new Marked({ gfm: true, breaks: true });

/** YAML 的開頭（Obsidian 等）不是內文 */
const FRONT = /^---\r?\n[\s\S]*?\r?\n---\r?\n/;

export function readMarkdown(text: string): Read {
  return readHtml(marked.parse(text.replace(FRONT, ''), { async: false }));
}

const NUM = '[0-9０-９一二三四五六七八九十百零〇]+';
const CHAPTER = new RegExp(
  `^(第\\s*${NUM}\\s*[章幕話回節部日天]|序章|序幕|楔子|終章|終幕|尾聲|後日談|プロローグ|エピローグ|Chapter\\s*\\d+)(?=$|[\\s　:：、.．・—―-])`,
  'i',
);
const MARKED_HEAD = /^[■◆●▼★□◇]\s*(?=\S)/;

/** 這一行是不是標題：第幾章＝1、■ 之類的記號＝2 */
export function headingOf(line: string): { level: number; text: string } | null {
  const t = line.trim();
  if (!t || t.length > 40 || /[。！？」]$/.test(t)) return null;
  if (CHAPTER.test(t)) return { level: 1, text: t };
  if (MARKED_HEAD.test(t)) return { level: 2, text: t.replace(MARKED_HEAD, '') };
  return null;
}

const looksMarkdown = (text: string) => (text.match(/^#{1,6} \S/gm)?.length ?? 0) > 1;

export function readText(text: string): Read {
  if (looksMarkdown(text)) return readMarkdown(text);
  const blocks: Doc[] = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => {
      const head = headingOf(line);
      const t = head ? head.text : line.trimEnd();
      return {
        type: head ? 'heading' : 'paragraph',
        ...(head ? { attrs: { level: head.level } } : {}),
        ...(t ? { content: [{ type: 'text', text: t }] } : {}),
      };
    })
    /* 空一行只是隔開，連續的才留一個空段落 */
    .filter((b, i, all) => b.content || (i > 0 && !all[i - 1].content && all[i + 1]?.content));
  return { title: '', blocks, pictures: new Map(), notes: [] };
}

/** 給 HTML 用：每一行一段 */
export const linesHtml = (text: string): string =>
  text
    .split('\n')
    .map((l) => `<p>${escapeHtml(l)}</p>`)
    .join('');
