/** PDF → 內文：照閱讀順序接成段落，比本文大的字當標題。只讀得到文字，圖片不帶進來。 */
import { createPdfClient, type PageText, PdfError, precheckSource } from '@/core/pdf';
import { type PageLayout, readPage } from '@/core/pdf/reading/columns';
import { buildParagraphs, type Paragraph } from '@/core/pdf/reading/paragraphs';
import { looksJapanese, markRunningHeads, toSheet } from '@/core/pdf/reading/runs';
import type { Doc } from '../model';
import type { Read } from './html';
import { headingOf } from './plain';

export class PdfRefused extends Error {}

const OPTIONS = {
  mode: 'auto',
  split: 0.5,
  preferFound: true,
  top: 0,
  bottom: 0,
  dropHeads: true,
  dropRuby: true,
} as const;

const step = (n: number) => Math.round(n * 2) / 2;

/** 字級 → 標題層級：比本文大一成五以上的，由大到小最多三層 */
export function headingSizes(lines: readonly { size: number; chars: number }[]): number[] {
  const weight = new Map<number, number>();
  for (const l of lines) weight.set(step(l.size), (weight.get(step(l.size)) ?? 0) + l.chars);
  const body = [...weight].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
  return [...weight.keys()]
    .filter((s) => s >= body * 1.15)
    .sort((a, b) => b - a)
    .slice(0, 3);
}

export function pdfBlocks(paras: readonly Paragraph[], layouts: readonly PageLayout[]): Doc[] {
  const sizeOf = (p: Paragraph) => {
    const l = p.lines[0];
    return l ? step(layouts[l.page - 1]?.blocks[l.block]?.lines[l.line]?.mainSize ?? 0) : 0;
  };
  const sizes = headingSizes(paras.map((p) => ({ size: sizeOf(p), chars: p.text.length })));
  const out: Doc[] = [];
  for (const p of paras) {
    const text = p.text.trim();
    if (!text) continue;
    const big = text.length <= 60 && p.lines.length <= 3 ? sizes.indexOf(sizeOf(p)) : -1;
    const head = big >= 0 ? { level: big + 1, text } : sizes.length ? null : headingOf(text);
    out.push(
      head
        ? {
            type: 'heading',
            attrs: { level: head.level },
            content: [{ type: 'text', text: head.text.replace(/\s*\n\s*/g, ' ') }],
          }
        : {
            type: 'paragraph',
            content: text
              .split('\n')
              .flatMap((t, i): Doc[] => [
                ...(i ? [{ type: 'hardBreak' }] : []),
                ...(t ? [{ type: 'text', text: t }] : []),
              ]),
          },
    );
  }
  return out;
}

export async function readPdf(
  file: File,
  onProgress: (done: number, total: number) => void,
  stopped: () => boolean,
): Promise<Read> {
  const client = createPdfClient({ name: '劇本主持台：讀 PDF' });
  try {
    await precheckSource(file).catch((e) => {
      throw e instanceof PdfError ? e : new PdfError('unreadable', String(e));
    });
    const { pages, copyAllowed } = await client.open('import', file);
    if (!copyAllowed) throw new PdfRefused();
    const texts: PageText[] = [];
    for (let n = 1; n <= pages && !stopped(); n++) {
      texts.push(await client.text('import', n));
      if (n % 5 === 0 || n === pages) onProgress(n, pages);
    }
    const japanese = looksJapanese(texts);
    const sheets = texts.map((t, i) => toSheet(i + 1, t, japanese));
    markRunningHeads(sheets);
    const layouts = sheets.map((s) => readPage(s, OPTIONS));
    const paras = buildParagraphs(
      layouts.map((layout, i) => ({ number: i + 1, layout })),
      { joinLines: true, pageMarks: false },
    );
    const notes: string[] = ['PDF 只讀得到文字，圖片與表格的框線不會帶進來。'];
    if (layouts.filter((l) => l.mostlyVertical).length > layouts.length / 2)
      notes.unshift('這個 PDF 大多是直書，文字的順序可能不對。');
    return { title: '', blocks: pdfBlocks(paras, layouts), pictures: new Map(), notes };
  } finally {
    client.terminate();
  }
}
