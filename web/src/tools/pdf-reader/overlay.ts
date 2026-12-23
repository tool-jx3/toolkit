/**
 * 疊在頁面上的東西：每一頁有哪些可以點的段落（範圍、裡面的行）、旁邊要排哪些文字。
 * 一段跨欄、跨頁時分成好幾塊，用同一個段落編號連起來。
 */
import type { Line, PageLayout } from '@/core/pdf/reading/columns';
import type { Paragraph } from '@/core/pdf/reading/paragraphs';

export interface HitLine {
  block: number;
  line: Line;
  /** 這一行在段落文字裡的位置 */
  start: number;
  end: number;
}

/** 頁面上一塊可以點的段落（pt） */
export interface Hit {
  para: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  lines: HitLine[];
}

/** 對照時排在頁面旁邊的一段 */
export interface SideText {
  para: number;
  start: number;
  end: number;
  text: string;
  /** 前面空一行 */
  gap: boolean;
}

export interface Overlay {
  hits: Hit[];
  side: SideText[];
}

function hitOf(para: number, lines: HitLine[], layout: PageLayout): Hit {
  const block = layout.blocks[lines[0].block];
  const all = lines.map((l) => l.line);
  const first = all[0];
  const last = all[all.length - 1];
  const pad = Math.max(...all.map((l) => l.size)) * 0.3;
  return {
    para,
    x0: Math.max(block.x0, Math.min(...all.map((l) => l.x0)) - pad),
    x1: Math.min(block.x1, Math.max(...all.map((l) => l.x1)) + pad),
    y0: Math.max(block.y0, first.baseline - first.size * 1.05),
    y1: Math.min(block.y1, last.baseline + last.size * 0.35),
    lines,
  };
}

/** 照頁碼順序的一頁一份 */
export function overlaysOf(layouts: readonly PageLayout[], paras: readonly Paragraph[]): Overlay[] {
  const out = layouts.map((): Overlay => ({ hits: [], side: [] }));
  paras.forEach((para, index) => {
    let run: HitLine[] = [];
    let page = 0;
    const flush = () => {
      if (run.length) out[page - 1].hits.push(hitOf(index, run, layouts[page - 1]));
      run = [];
    };
    for (const ref of para.lines) {
      if (ref.page !== page || ref.block !== run[0]?.block) flush();
      const newPage = ref.page !== page;
      page = ref.page;
      const line = layouts[page - 1].blocks[ref.block].lines[ref.line];
      run.push({ block: ref.block, line, start: ref.start, end: ref.end });

      const { side } = out[page - 1];
      const last = side.at(-1);
      if (newPage || !last) {
        const gap = ref.start === 0 && para.before === '\n\n';
        side.push({ para: index, start: ref.start, end: ref.end, text: '', gap });
      } else {
        last.end = ref.end;
      }
    }
    flush();
  });
  for (const { side } of out) {
    for (const s of side) s.text = paras[s.para].text.slice(s.start, s.end);
  }
  return out;
}
