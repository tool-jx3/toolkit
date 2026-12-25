/**
 * 字數（3.12）與段落的純文字（F065）。
 */
import { allBlocks } from './blocks';
import { plainCount } from './rich';
import { rubyPlain } from './text';
import type { Block, Doc } from './types';

/** 文件裡每一段打出來的字：本文、彈出視窗與儲存格、圖片的說明、流程圖、對話的名字、表格的名字 */
function* texts(
  doc: Pick<Doc, 'blocks'> & Partial<Pick<Doc, 'pageImgs'>>,
): Generator<string | null | undefined> {
  /* 頁面圖片的說明（2026-10；以前的自由配置圖片是段落，一樣算） */
  for (const o of doc.pageImgs ?? []) yield o.cap;
  for (const b of allBlocks(doc)) {
    if (b.type === 'flow') {
      if (Array.isArray(b.flow?.nodes))
        for (const nd of b.flow.nodes) {
          yield nd.t;
          yield nd.t2;
        }
      else yield b.text;
    } else if (b.type !== 'break' && b.type !== 'colbr' && b.type !== 'toc') yield b.text;
    if (b.type === 'image') yield b.cap;
    if (b.type === 'dialog') yield b.sp;
    if (b.type === 'popup' && b.pop) {
      yield b.pop.label;
      if (!Array.isArray(b.pop.blocks)) yield b.pop.body;
    }
    if (b.type === 'table' && b.tbl) yield b.tbl.name;
  }
}
/** 所有段落（與頁面圖片的說明）的字數（記號、表格的直線、注音的讀音、空白不算） */
export function docCharCount(doc: Pick<Doc, 'blocks'> & Partial<Pick<Doc, 'pageImgs'>>): number {
  let n = 0;
  for (const t of texts(doc)) n += plainCount(t);
  return n;
}
/** 整份文件的字（檢查年代用）：一段一行，注音只留本文字，加上 NPC 卡 */
export function docText(doc: Doc): string {
  const out: string[] = [];
  for (const t of texts(doc)) if (t?.trim()) out.push(rubyPlain(t));
  for (const b of allBlocks(doc)) if (b.type === 'npc') out.push(blockPlainText(b));
  return out.join('\n');
}

/** 千位加逗號 */
export const formatCount = (n: number): string => n.toLocaleString('en-US');

/**
 * 段落的純文字（複製文字用）：換頁與目錄略過、圖片取說明、NPC 卡取名字／立場／備忘；
 * 段落裡的段落接在後面（一行一段，空白的略過；第三批，同原作 v3.19）
 */
export function blockPlainText(b: Block): string {
  if (b.type === 'break' || b.type === 'toc') return '';
  if (b.type === 'image') return String(b.cap ?? '').trim();
  if (b.type === 'npc') {
    const np = b.npc;
    return [np?.name, np?.role, np?.memo]
      .map((x) => String(x ?? '').trim())
      .filter(Boolean)
      .join('\n');
  }
  if (Array.isArray(b.kids) && b.kids.length)
    return [String(b.text ?? ''), ...b.kids.map(blockPlainText)]
      .filter((x) => x.trim() !== '')
      .join('\n');
  return String(b.text ?? '');
}

/**
 * 情報區塊、手冊在匯出 HTML 裡按一下複製的內文（F259）：注音只留本文字、結尾的換行去掉；
 * 不含標題語、編號、題名；變數維持 {名稱}（匯出檔的腳本複製時才換成填的值）。
 */
export function copyBodyText(b: Pick<Block, 'text'>): string {
  return rubyPlain(String(b.text ?? '')).replace(/\n+$/, '');
}

/**
 * 「按一下複製」的特殊區塊（第三批，上游 v3.25.0）：內文與裡面的段落的文字（注音只留本文字、結尾的換行去掉）。
 */
export function procCopyText(b: Block): string {
  return rubyPlain(blockPlainText(b)).replace(/\n+$/, '');
}

/** 幾個段落的純文字以空行接起來（空白的略過） */
export function blocksPlainText(list: readonly Block[]): string {
  return list
    .map(blockPlainText)
    .filter((x) => x.trim() !== '')
    .join('\n\n');
}
