/**
 * 編輯動作（每個呼叫＝一步復原）：表的增刪、列、讀入、樣式、盤面上的面板。
 */
import {
  type AlignMode,
  alignBoxes,
  arrangeBoxes,
  distributeBoxes,
  movePanels,
  type PanelBox,
  panelBoxes,
  placeNewBoxes,
} from './board';
import { exampleDoc } from './examples';
import {
  type ButtonStyle,
  type Doc,
  defaultStyle,
  newTable,
  PANEL_MAX,
  RANGES,
  ROW_MAX,
  type RollTable,
  TABLE_MAX,
  uniqueId,
} from './model';
import { applyPreset, type StylePreset } from './presets';
import { docNow, edit, selectPanels, selectTable, useDoc, viewNow } from './store';
import { S } from './strings';
import { missingRows, type ParsedTable, sortRows } from './table';

const tableIds = (d: Doc) => new Set(d.tables.map((t) => t.id));
const findTable = (d: Doc, id: string) => d.tables.find((t) => t.id === id);

/* ---------- 表 ---------- */

/** 新增一張表（樣式照目前這張表）；回傳新表的 id（滿了時 null） */
export function addTable(): string | null {
  const d = docNow();
  if (d.tables.length >= TABLE_MAX) return null;
  const cur = findTable(d, viewNow().table ?? '') ?? d.tables[0];
  const id = uniqueId(tableIds(d));
  const style = cur ? cur.style : defaultStyle();
  edit((x) => {
    const t = newTable(id, S.newTableName(x.tables.length + 1), style);
    if (cur) t.icon = cur.icon;
    x.tables.push(t);
  });
  selectTable(id);
  return id;
}

export function duplicateTable(id: string): string | null {
  const d = docNow();
  const src = findTable(d, id);
  if (!src || d.tables.length >= TABLE_MAX) return null;
  const nid = uniqueId(tableIds(d));
  edit((x) => {
    const at = x.tables.findIndex((t) => t.id === id);
    const rowIds = new Set<string>();
    const copy: RollTable = {
      ...structuredClone(src),
      id: nid,
      name: Array.from(`${src.name}${S.copySuffix}`).slice(0, 60).join(''),
      rows: src.rows.map((r) => ({ ...r, id: uniqueId(rowIds) })),
    };
    x.tables.splice(at + 1, 0, copy);
  });
  selectTable(nid);
  return nid;
}

/** 刪除一張表與用它的面板 */
export function removeTable(id: string): void {
  const d = docNow();
  const at = d.tables.findIndex((t) => t.id === id);
  if (at < 0) return;
  edit((x) => {
    x.tables = x.tables.filter((t) => t.id !== id);
    x.panels = x.panels.filter((p) => p.tableId !== id);
  });
  const next = d.tables[at + 1] ?? d.tables[at - 1] ?? null;
  selectTable(next?.id ?? null);
  const gone = new Set(d.panels.filter((p) => p.tableId === id).map((p) => p.id));
  selectPanels(viewNow().panels.filter((p) => !gone.has(p)));
}

export function moveTable(from: number, to: number): void {
  edit((x) => {
    if (from < 0 || from >= x.tables.length || to < 0 || to >= x.tables.length) return;
    const [t] = x.tables.splice(from, 1);
    x.tables.splice(to, 0, t);
  });
}

export function updateTable(id: string, recipe: (t: RollTable) => void): void {
  edit((x) => {
    const t = findTable(x, id);
    if (t) recipe(t);
  });
}

/* ---------- 列 ---------- */

/** 加一列（骰值接在最大的後面）；回傳新列的 id */
export function addRow(id: string): string | null {
  const t = findTable(docNow(), id);
  if (!t || t.rows.length >= ROW_MAX) return null;
  const rid = uniqueId(new Set(t.rows.map((r) => r.id)));
  updateTable(id, (x) => {
    x.rows.push({ id: rid, range: '', text: '' });
  });
  return rid;
}

export function removeRow(id: string, rowId: string): void {
  updateTable(id, (t) => {
    t.rows = t.rows.filter((r) => r.id !== rowId);
  });
}

/** 補上缺的骰值；回傳加了幾列 */
export function fillMissing(id: string): number {
  const t = findTable(docNow(), id);
  if (!t) return 0;
  const add = missingRows(t).slice(0, Math.max(0, ROW_MAX - t.rows.length));
  if (!add.length) return 0;
  updateTable(id, (x) => {
    const used = new Set(x.rows.map((r) => r.id));
    for (const r of add) x.rows.push({ id: uniqueId(used), ...r });
    x.rows = sortRows(x.rows);
  });
  return add.length;
}

export function sortTableRows(id: string): void {
  updateTable(id, (t) => {
    t.rows = sortRows(t.rows);
  });
}

/** 讀入的表：加成新的表，或取代目前這張表的表名、骰子算式與列（樣式不變） */
export function importTables(parsed: readonly ParsedTable[], mode: 'add' | 'replace'): number {
  const d = docNow();
  if (!parsed.length) return 0;
  const cur = findTable(d, viewNow().table ?? '') ?? d.tables[0];
  if (mode === 'replace' && cur) {
    const p = parsed[0];
    updateTable(cur.id, (t) => {
      const used = new Set<string>();
      t.name = p.name;
      t.dice = p.dice;
      t.rows = p.rows.map((r) => ({ id: uniqueId(used), ...r }));
    });
    return 1;
  }
  const room = Math.max(0, TABLE_MAX - d.tables.length);
  const list = parsed.slice(0, room);
  const ids = tableIds(d);
  const style = cur ? cur.style : defaultStyle();
  const made: RollTable[] = list.map((p) => {
    const t = newTable(uniqueId(ids), p.name, style);
    const used = new Set<string>();
    t.dice = p.dice;
    t.rows = p.rows.map((r) => ({ id: uniqueId(used), ...r }));
    if (cur) t.icon = cur.icon;
    return t;
  });
  edit((x) => {
    x.tables.push(...made);
  });
  if (made.length) selectTable(made[0].id);
  return made.length;
}

export function loadExample(): void {
  const next = exampleDoc(docNow());
  useDoc.getState().replace(next);
  selectTable(next.tables[0]?.id ?? null);
  selectPanels([]);
}

/* ---------- 樣式 ---------- */

export function patchStyle(id: string, patch: Partial<ButtonStyle>): void {
  updateTable(id, (t) => {
    Object.assign(t.style, patch);
  });
}

export function applyStylePreset(id: string, preset: StylePreset): void {
  updateTable(id, (t) => {
    t.style = applyPreset(t.style, preset);
  });
}

/** 這張的樣式套用到其他每一張（按鈕上的字、副標、圖示不變）；回傳套用了幾張 */
export function applyStyleToAll(id: string): number {
  const src = findTable(docNow(), id);
  if (!src) return 0;
  const n = docNow().tables.length - 1;
  edit((x) => {
    for (const t of x.tables) if (t.id !== id) t.style = structuredClone(src.style);
  });
  return n;
}

/* ---------- 盤面 ---------- */

function sizesOf(d: Doc, ids: readonly string[]) {
  return ids.map((tid) => {
    const s = findTable(d, tid)?.style;
    return { w: s?.w ?? 1, h: s?.h ?? 1 };
  });
}

/** 把這些表放到盤面上（接在現有面板的下面）；回傳新面板的 id */
export function addPanels(tableIdsToAdd: readonly string[]): string[] {
  const d = docNow();
  const list = tableIdsToAdd
    .filter((id) => findTable(d, id))
    .slice(0, Math.max(0, PANEL_MAX - d.panels.length));
  if (!list.length) return [];
  const pos = placeNewBoxes(panelBoxes(d), sizesOf(d, list), d.board.gap, d.board.columns);
  const used = new Set(d.panels.map((p) => p.id));
  const made = list.map((tableId, i) => ({ id: uniqueId(used), tableId, ...pos[i] }));
  edit((x) => {
    x.panels.push(...made);
  });
  selectPanels(made.map((p) => p.id));
  return made.map((p) => p.id);
}

/** 還沒放上盤面的表 */
export const unplacedTables = (d: Doc): RollTable[] => {
  const placed = new Set(d.panels.map((p) => p.tableId));
  return d.tables.filter((t) => !placed.has(t.id));
};

export function removePanels(ids: readonly string[]): void {
  const set = new Set(ids);
  edit((x) => {
    x.panels = x.panels.filter((p) => !set.has(p.id));
  });
  selectPanels(viewNow().panels.filter((p) => !set.has(p)));
}

export function nudgePanels(ids: readonly string[], dx: number, dy: number): void {
  if (!ids.length || (!dx && !dy)) return;
  edit((x) => movePanels(x.panels, new Set(ids), dx, dy));
}

export function setPanelPos(id: string, pos: { x?: number; y?: number }): void {
  edit((x) => {
    const p = x.panels.find((q) => q.id === id);
    if (!p) return;
    const clamp = (v: number) => Math.min(RANGES.pos[1], Math.max(RANGES.pos[0], Math.round(v)));
    if (pos.x !== undefined && Number.isFinite(pos.x)) p.x = clamp(pos.x);
    if (pos.y !== undefined && Number.isFinite(pos.y)) p.y = clamp(pos.y);
  });
}

export function setPanelTable(id: string, tableId: string): void {
  edit((x) => {
    const p = x.panels.find((q) => q.id === id);
    if (p && findTable(x, tableId)) p.tableId = tableId;
  });
}

function applyPositions(map: Map<string, { x: number; y: number }>): void {
  if (!map.size) return;
  edit((x) => {
    for (const p of x.panels) {
      const to = map.get(p.id);
      if (to) {
        p.x = to.x;
        p.y = to.y;
      }
    }
  });
}

const selectedBoxes = (ids: readonly string[]): PanelBox[] => {
  const set = new Set(ids);
  return panelBoxes(docNow()).filter((b) => set.has(b.id));
};

export const alignPanels = (ids: readonly string[], mode: AlignMode): void =>
  applyPositions(alignBoxes(selectedBoxes(ids), mode));

export const distributePanels = (ids: readonly string[], axis: 'x' | 'y'): void =>
  applyPositions(distributeBoxes(selectedBoxes(ids), axis));

/**
 * 自動排列：選取的面板照盤面清單的順序排，中心放在它們原本的中心；全部排時中心是盤面中央。
 */
export function arrangePanels(ids: readonly string[] | 'all'): void {
  const d = docNow();
  const boxes = ids === 'all' ? panelBoxes(d) : selectedBoxes(ids);
  if (!boxes.length) return;
  let center = { x: 0, y: 0 };
  if (ids !== 'all') {
    const left = Math.min(...boxes.map((b) => b.x));
    const top = Math.min(...boxes.map((b) => b.y));
    const right = Math.max(...boxes.map((b) => b.x + b.w));
    const bottom = Math.max(...boxes.map((b) => b.y + b.h));
    center = { x: (left + right) / 2, y: (top + bottom) / 2 };
  }
  applyPositions(arrangeBoxes(boxes, d.board.columns, d.board.gap, center));
}
