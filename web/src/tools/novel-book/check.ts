/** 匯出前的檢查：頁數、邊界、字級、圖片解析度、沒用到的插圖 */
import { mmToPx } from '@/core/paged/units';
import type { IssueItem } from '@/ui/IssueList';
import { type Book, colophonRows, imageRect, type Mark, qrState } from './book';
import { marginsOf, paperOf } from './model';

/** 圖片照這個大小印出來的 dpi */
export const imageDpi = (px: number, cssPx: number): number => Math.round((px / cssPx) * 96);

export const MARK_LABEL: Record<Mark['kind'], string> = {
  head: '行首是標點',
  small: '行首是小假名、長音',
  tail: '行尾的句號被擠到下一行前',
  loose: '字距被拉得太開',
  tag: '記號沒有成對或看不懂',
  value: '記號的數值不對',
  image: '找不到這個編號的插圖',
};

/** 印刷前要看一下的地方 */
export function printIssues(b: Book): IssueItem[] {
  const out: IssueItem[] = [];
  const { doc: d } = b;
  const m = marginsOf(d.page);
  const paper = paperOf(d.page);
  const inner = b.pages.filter((p) => p.side !== null).length;
  if (b.error) out.push({ level: 'error', message: b.error });
  if (b.truncated)
    out.push({ level: 'error', message: '頁數太多，後面的內容沒有排進去。分成幾冊。' });
  if (!b.pages.length && !b.error) out.push({ level: 'info', message: '還沒有內容。' });
  if (!b.pages.length) return out;
  if (inner % 4)
    out.push({
      level: 'info',
      message:
        inner % 2
          ? `內頁 ${inner} 頁。印成書至少要是雙數，騎馬釘要是 4 的倍數（再 ${4 - (inner % 4)} 頁）。`
          : `內頁 ${inner} 頁。膠裝可以；騎馬釘要是 4 的倍數（再 ${4 - (inner % 4)} 頁）。`,
    });
  if (d.text.size < 7)
    out.push({ level: 'warning', message: `內文 ${d.text.size} pt 印出來很小，建議 7 pt 以上。` });
  if (m.gutter < 10 && inner > 60)
    out.push({
      level: 'warning',
      message: `訂口 ${m.gutter} mm，${inner} 頁的書翻開時靠中間的字會看不到，建議 12 mm 以上。`,
    });
  if (Math.min(m.top, m.bottom, m.outer) < 5)
    out.push({ level: 'warning', message: '有一邊的邊界不到 5 mm，裁切時可能切到字。' });
  const full = d.images.some((i) => i.fit === 'bleed' && b.pages.some((p) => p.image === i));
  if (full && !d.output.bleed)
    out.push({
      level: 'warning',
      message: '有滿版的圖，但沒有出血。送印時在「匯出」把出血打開，不然裁切後可能露白邊。',
    });
  if (
    d.output.bleed &&
    d.output.covers &&
    b.pages.some((p) => p.kind === 'cover' || p.kind === 'back')
  )
    out.push({
      level: 'info',
      message:
        '封面、封底也在 PDF 裡。印刷廠多半要封面另外給，只要內文時把「包含封面和封底」關掉。',
    });
  const seen = new Set<number>();
  for (const p of b.pages) {
    const img = p.image;
    if (!img || seen.has(img.no)) continue;
    seen.add(img.no);
    const dpi = imageDpi(img.image.width, imageRect(b, img, p.side).w);
    if (dpi < 300)
      out.push({
        level: dpi < 180 ? 'warning' : 'info',
        message: `圖 ${img.no}（${img.image.name}）印出來是 ${dpi} dpi，${dpi < 180 ? '會糊' : '建議 300 以上'}。`,
      });
  }
  for (const i of d.images)
    if (i.place === 'inline' && !seen.has(i.no))
      out.push({
        level: 'warning',
        message: `圖 ${i.no}（${i.image.name}）沒有放進內文。在要出現的地方寫一行 [插圖:${i.no}]。`,
      });
  if (d.colophon.on) {
    if (!colophonRows(d).length && !d.colophon.note.trim())
      out.push({ level: 'info', message: '版權頁還是空的。' });
    if (d.colophon.qr.some((q) => qrState(q.text) === 'long'))
      out.push({ level: 'error', message: '版權頁的 QR code 內容太長，做不出來。' });
  }
  if (mmToPx(Math.max(paper.w, paper.h)) > 1900)
    out.push({ level: 'info', message: '紙比 A3 還大，一般的印刷廠可能不收。' });
  return out;
}
