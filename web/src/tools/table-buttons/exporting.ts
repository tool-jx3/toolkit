/**
 * 匯出（規格 F60～F66、3.4、3.6、3.8、3.9）：TXT、PNG、PNG 的 ZIP、房間 ZIP、加進既有的房間 ZIP。
 */
import { packRoomImage, type RoomImageFile } from '@/ccfolia';
import { safeFileName, zipFiles } from '@/core/files';
import { renderTablePng } from './images';
import type { Doc, RollTable } from './model';
import type { PanelExport, PanelOptions } from './room';
import { S } from './strings';
import { checkTable, commandName, commandText } from './table';

/** 檔名用的表名 */
export const fileBase = (t: Pick<RollTable, 'name'>): string =>
  safeFileName(commandName(t.name), { fallback: S.fallbackLabel, maxLength: 40 });

/** ZIP 裡的 PNG 檔名：「01_表名.png」（序號＝表的順序；同名時序號不同） */
export function pngNames(tables: readonly RollTable[]): string[] {
  const pad = String(tables.length).length < 2 ? 2 : String(tables.length).length;
  return tables.map((t, i) => `${String(i + 1).padStart(pad, '0')}_${fileBase(t)}.png`);
}

export async function tablesPngZip(tables: readonly RollTable[], cellPx: number, now = new Date()) {
  const names = pngNames(tables);
  const files: { name: string; data: Uint8Array }[] = [];
  for (const [i, t] of tables.entries()) {
    const blob = await renderTablePng(t, cellPx);
    files.push({ name: names[i], data: new Uint8Array(await blob.arrayBuffer()) });
  }
  return new Blob([zipFiles(files, { level: 0, mtime: now })], { type: 'application/zip' });
}

/** 盤面上的面板用到、但有錯誤的表（有的話不能匯出房間 ZIP） */
export function blockedTables(d: Doc): RollTable[] {
  const used = new Set(d.panels.map((p) => p.tableId));
  return d.tables.filter((t) => used.has(t.id) && !checkTable(t).ok);
}

/** 面板 → 匯出用的資料（同一張表的按鈕圖只畫一次） */
export async function panelExports(d: Doc, cellPx: number): Promise<PanelExport[]> {
  const byId = new Map(d.tables.map((t) => [t.id, t]));
  const images = new Map<string, RoomImageFile>();
  const out: PanelExport[] = [];
  for (const panel of d.panels) {
    const table = byId.get(panel.tableId);
    if (!table) continue;
    const command = commandText(table);
    if (!command) throw new Error(S.output.blockedTables(commandName(table.name)));
    let image = images.get(table.id);
    if (!image) {
      image = await packRoomImage(await renderTablePng(table, cellPx), 'image/png');
      images.set(table.id, image);
    }
    out.push({ panel, table, command, image });
  }
  return out;
}

export const panelOptions = (d: Doc): PanelOptions => ({
  locked: d.output.locked,
  memo: d.output.memo,
});

/** 「原檔名_加上按鈕.zip」 */
export function appendedName(fileName: string): string {
  const base = fileName.replace(/\.zip$/i, '');
  return S.output.appendName(safeFileName(base, { fallback: 'room', maxLength: 80 }));
}
