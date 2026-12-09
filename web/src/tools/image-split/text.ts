/**
 * 檔名（規格 3.6）與位置清單的文字（3.7）。純函式。
 */
import { safeFileName, splitExtension } from '@/core/files';
import { cellText, type PlacedTile } from './grid';
import { PREFIX_MAX } from './model';

/** 檔名開頭：設定的開頭，空白時用圖片的檔名（去掉副檔名）；清理後空白時「大圖」 */
export function filePrefix(setting: string, imageName: string): string {
  const raw = setting.trim() || splitExtension(imageName).base || '';
  const clean = safeFileName(raw, { fallback: '', maxLength: PREFIX_MAX });
  return clean || '大圖';
}

/** 編號補 0 到 max(2, 塊數的位數) */
export function tileNumber(index: number, count: number): string {
  return String(index + 1).padStart(Math.max(2, String(count).length), '0');
}

/** 每塊的檔名 */
export function tileFileName(prefix: string, index: number, count: number, ext: string): string {
  return `${prefix}_${tileNumber(index, count)}.${ext}`;
}

export const zipFileName = (prefix: string): string => `${prefix}_分割.zip`;
export const roomZipFileName = (prefix: string): string => `${prefix}_房間.zip`;
export const listFileName = (prefix: string): string => `${prefix}_位置.txt`;

export interface ListInput {
  imageName: string;
  /** 原圖 */
  source: { width: number; height: number };
  /** 縮放後 */
  scaled: { width: number; height: number };
  /** 整張圖（補邊後） */
  total: { width: number; height: number };
  cellPx: number;
  rows: number;
  cols: number;
  limit: { width: number; height: number; kb: number };
  /** 依大小多切過 */
  refined: boolean;
  /** 相鄰的塊相差幾格（第一欄、第一列的塊的大小） */
  step: { x: number; y: number };
  tiles: readonly (PlacedTile & { fileName: string })[];
}

const fmt = (n: number): string => n.toLocaleString('en-US');

/** 位置清單（3.7）：給擺放用；負號用半形「-」 */
export function positionsText(o: ListInput): string {
  const lines: string[] = [];
  lines.push(`大圖分割：${o.imageName}`);
  let head =
    `整張圖 ${o.total.width} × ${o.total.height} px` +
    `（盤面上 ${cellText(o.total.width / o.cellPx)} × ${cellText(o.total.height / o.cellPx)} 格，1 格＝${o.cellPx} px）`;
  if (o.scaled.width !== o.source.width || o.scaled.height !== o.source.height)
    head += `；原圖 ${o.source.width} × ${o.source.height} px，縮放成 ${o.scaled.width} × ${o.scaled.height} px`;
  if (o.total.width !== o.scaled.width || o.total.height !== o.scaled.height)
    head += '；右邊、下面補到整格';
  lines.push(head);
  lines.push(
    `切成 ${o.rows} 列 × ${o.cols} 欄，共 ${o.tiles.length} 塊（每塊 ${o.limit.width} × ${o.limit.height} px 以內、未滿 ${fmt(o.limit.kb)} KB）` +
      (o.refined ? '；有塊超過大小，自動多切' : ''),
  );
  lines.push('座標是每塊左上角在盤面上的位置（格）：盤面中央是 0, 0，往右、往下為正');
  const steps: string[] = [];
  if (o.cols > 1) steps.push(`往右一欄 X 加 ${cellText(o.step.x)}`);
  if (o.rows > 1) steps.push(`往下一列 Y 加 ${cellText(o.step.y)}`);
  if (steps.length) lines.push(`相鄰的塊：${steps.join('，')}`);
  lines.push('');
  for (const t of o.tiles) {
    lines.push(
      [
        tileNumber(t.index, o.tiles.length),
        t.fileName,
        `X ${cellText(t.cx)}`,
        `Y ${cellText(t.cy)}`,
        `寬 ${cellText(t.cw)}`,
        `高 ${cellText(t.ch)}`,
      ].join('  '),
    );
  }
  return `${lines.join('\n')}\n`;
}
