/**
 * 版面的操作（每個函式＝一步復原，拖曳中的手勢除外）。
 */

import { canFlip } from './draw/items';
import {
  between,
  COORD_MAX,
  COORD_MIN,
  type Doc,
  FIELD_MAX,
  FIELD_MIN,
  type HarmonyId,
  type ImageRef,
  ITEM_MAX,
  type Item,
  newId,
  type PlayerMode,
  SIZE_MAX,
  type SkeletonId,
  type ThemeId,
  type WindowVariant,
  Z_MAX,
  Z_MIN,
} from './model';
import { createImageItem, createPart, type PartKind } from './parts';
import { applyThemeStyles, rebuildForSkeleton, setStandby, switchPlayers } from './skeletons';
import { docNow, edit, patchOverlay, select, viewNow } from './store';
import { S } from './strings';
import { THEME_PALETTES } from './themes';

const byIds = (d: Doc, ids: readonly string[]) => {
  const set = new Set(ids);
  return d.items.filter((it) => set.has(it.id));
};

/* ---------- 版面 ---------- */

/**
 * 換骨架。探索地圖場景照原作：換到地圖併用時打開；換到別的骨架時，已經放了地圖就維持原狀，沒有地圖就關掉。
 */
export function setSkeleton(skeleton: SkeletonId, variant: WindowVariant = 'main'): void {
  edit((d) => {
    rebuildForSkeleton(d, skeleton, variant);
    if (skeleton === 'mapMix') d.mapScene.enabled = true;
    else if (!d.mapScene.image) d.mapScene.enabled = false;
  });
  select([]);
}

/** 換人數（CCFOLIA 介面遮擋的角色清單人數跟著換：4 人＝4，其他＝2） */
export function setPlayers(mode: PlayerMode): void {
  if (docNow().players === mode) return;
  edit((d) => switchPlayers(d, mode));
  patchOverlay({ players: mode === 'four' ? 4 : 2 });
}

export function setStandbyOn(on: boolean): void {
  edit((d) => setStandby(d, on));
}

/** 換主題：自動配色取消、強調色與單色背景回到主題的，外框與規則帶的樣式跟著換 */
export function setTheme(theme: ThemeId): void {
  edit((d) => {
    d.theme = theme;
    d.palette = null;
    d.accent = THEME_PALETTES[theme].accent;
    d.room.bgColor = THEME_PALETTES[theme].bg;
    applyThemeStyles(d);
  });
}

/** 套用自動配色的一組：強調色與單色背景照它 */
export function applyHarmony(id: HarmonyId): boolean {
  const h = docNow().harmonies.find((x) => x.id === id);
  if (!h) return false;
  edit((d) => {
    d.palette = structuredClone(h.palette);
    d.accent = h.palette.accent.slice(0, 7);
    d.room.bgColor = h.palette.bg.slice(0, 7);
  });
  return true;
}

/** 回到主題的配色 */
export function resetPalette(): void {
  edit((d) => {
    d.palette = null;
    d.accent = THEME_PALETTES[d.theme].accent;
    d.room.bgColor = THEME_PALETTES[d.theme].bg;
  });
}

export function setField(width: number, height: number): void {
  edit((d) => {
    d.room.fieldWidth = between(Math.round(width), FIELD_MIN, FIELD_MAX);
    d.room.fieldHeight = between(Math.round(height), FIELD_MIN, FIELD_MAX);
  });
}

/* ---------- 部件 ---------- */

/** 加一個內建部件（選取它）；滿了回傳 false */
export function addPart(kind: PartKind): boolean {
  const d = docNow();
  if (d.items.length >= ITEM_MAX) return false;
  const it = createPart(kind, d.theme);
  edit((x) => {
    x.items.push(it);
  });
  select([it.id]);
  return true;
}

/** 加入圖片部件（放在 at，格；選取它們）；回傳加了幾張（滿了的不加） */
export function addImageItems(refs: readonly ImageRef[], at?: { x: number; y: number }): number {
  const room = ITEM_MAX - docNow().items.length;
  const list = refs
    .slice(0, Math.max(0, room))
    .map((r, i) =>
      createImageItem(
        r,
        at ? { x: at.x + i * 2, y: at.y + i * 2 } : i ? { x: i * 2, y: i * 2 } : undefined,
      ),
    );
  if (!list.length) return 0;
  edit((d) => {
    d.items.push(...list);
  });
  select(list.map((it) => it.id));
  return list.length;
}

const clampPos = (v: number, size: number) => between(v, COORD_MIN, COORD_MAX - size);

/** 移動（格） */
export function moveItems(ids: readonly string[], dx: number, dy: number): void {
  if (!ids.length || (!dx && !dy)) return;
  edit((d) => {
    for (const it of byIds(d, ids)) {
      it.x = clampPos(Math.round(it.x + dx), it.width);
      it.y = clampPos(Math.round(it.y + dy), it.height);
    }
  });
}

/** 位置與大小（格，整數；寬高至少 1） */
export function setRect(
  id: string,
  r: { x: number; y: number; width: number; height: number },
): void {
  edit((d) => {
    const it = d.items.find((x) => x.id === id);
    if (!it) return;
    it.width = between(Math.round(r.width), 1, SIZE_MAX);
    it.height = between(Math.round(r.height), 1, SIZE_MAX);
    it.x = clampPos(Math.round(r.x), it.width);
    it.y = clampPos(Math.round(r.y), it.height);
  });
}

/** 堆疊順序 ±1（0～200；超出時不動） */
export function shiftZ(ids: readonly string[], delta: number): void {
  if (!ids.length) return;
  edit((d) => {
    for (const it of byIds(d, ids)) it.z = between(it.z + delta, Z_MIN, Z_MAX);
  });
}

export function setZ(ids: readonly string[], z: number): void {
  edit((d) => {
    for (const it of byIds(d, ids)) it.z = between(Math.round(z), Z_MIN, Z_MAX);
  });
}

/**
 * 翻轉：外框與保留原樣的動態 PNG 不翻（回傳略過了哪些種類）。
 */
export function flipItems(
  ids: readonly string[],
  axis: 'h' | 'v',
): { flipped: number; frames: number; apngs: number } {
  const picked = byIds(docNow(), ids);
  const turn = new Set(picked.filter(canFlip).map((it) => it.id));
  const frames = picked.filter((it) => it.kind === 'frame').length;
  const result = { flipped: turn.size, frames, apngs: picked.length - turn.size - frames };
  if (turn.size === 0) return result;
  const flag = axis === 'h' ? 'flipH' : 'flipV';
  edit((d) => {
    for (const it of d.items) if (turn.has(it.id)) it[flag] = !it[flag];
  });
  return result;
}

/** 複本（往右下 2 格、名稱加「（複本）」，不再是骨架的部件）；選取複本 */
function clones(src: readonly Item[], offset: number): Item[] {
  return src.map((it) => {
    const copy = structuredClone(it) as Item;
    copy.id = newId('d');
    delete copy.role;
    copy.name = S.parts.copyName(it.name);
    copy.x = clampPos(it.x + offset, it.width);
    copy.y = clampPos(it.y + offset, it.height);
    return copy;
  });
}

export function duplicateItems(ids: readonly string[]): number {
  const d0 = docNow();
  const src = byIds(d0, ids).slice(0, Math.max(0, ITEM_MAX - d0.items.length));
  if (!src.length) return 0;
  const list = clones(src, 2);
  edit((d) => {
    d.items.push(...list);
  });
  select(list.map((it) => it.id));
  return list.length;
}

export function removeItems(ids: readonly string[]): number {
  const set = new Set(ids);
  const n = docNow().items.filter((it) => set.has(it.id)).length;
  if (!n) return 0;
  edit((d) => {
    d.items = d.items.filter((it) => !set.has(it.id));
  });
  select([]);
  return n;
}

/** 一開始顯示（active）切換 */
export function toggleActive(ids: readonly string[]): void {
  if (!ids.length) return;
  edit((d) => {
    for (const it of byIds(d, ids)) it.active = !it.active;
  });
}

/* ---------- 複製／貼上（這一頁之內） ---------- */

let clipboard: Item[] = [];

export function copyItems(ids: readonly string[]): number {
  clipboard = byIds(docNow(), ids).map((it) => structuredClone(it) as Item);
  return clipboard.length;
}

export const hasClipboard = (): boolean => clipboard.length > 0;

export function pasteItems(): number {
  const d0 = docNow();
  const src = clipboard.slice(0, Math.max(0, ITEM_MAX - d0.items.length));
  if (!src.length) return 0;
  const list = clones(src, 2).map((it) => ({ ...it, name: it.name }));
  edit((d) => {
    d.items.push(...list);
  });
  /* 再貼一次時繼續往右下 */
  clipboard = list.map((it) => structuredClone(it) as Item);
  select(list.map((it) => it.id));
  return list.length;
}

/* ---------- 對齊與等間隔（多選） ---------- */

export type AlignMode = 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom';

/** 對齊：每一種對到選取範圍的哪個方向、哪個位置（0＝起點、0.5＝中央、1＝終點） */
const ALIGN_TO: Record<AlignMode, { axis: 'x' | 'y'; at: number }> = {
  left: { axis: 'x', at: 0 },
  centerX: { axis: 'x', at: 0.5 },
  right: { axis: 'x', at: 1 },
  top: { axis: 'y', at: 0 },
  centerY: { axis: 'y', at: 0.5 },
  bottom: { axis: 'y', at: 1 },
};

const lengthOf = (axis: 'x' | 'y') => (axis === 'x' ? 'width' : 'height');

export function alignItems(ids: readonly string[], mode: AlignMode): void {
  const picked = byIds(docNow(), ids);
  if (picked.length < 2) return;
  const { axis, at } = ALIGN_TO[mode];
  const len = lengthOf(axis);
  const lo = Math.min(...picked.map((it) => it[axis]));
  const hi = Math.max(...picked.map((it) => it[axis] + it[len]));
  const anchor = lo + (hi - lo) * at;
  edit((d) => {
    for (const it of byIds(d, ids)) it[axis] = Math.round(anchor - it[len] * at);
  });
}

/** 平均分布：頭尾不動，中間的部件之間空一樣寬 */
export function distributeItems(ids: readonly string[], dir: 'h' | 'v'): void {
  const picked = byIds(docNow(), ids);
  if (picked.length < 3) return;
  const axis = dir === 'h' ? 'x' : 'y';
  const len = lengthOf(axis);
  const order = picked.slice().sort((a, b) => a[axis] - b[axis]);
  const head = order[0][axis];
  const tail = order[order.length - 1];
  const filled = order.reduce((sum, it) => sum + it[len], 0);
  const space = (tail[axis] + tail[len] - head - filled) / (order.length - 1);
  const placed = new Map<string, number>();
  order.reduce((at, it) => {
    placed.set(it.id, Math.round(at));
    return at + it[len] + space;
  }, head);
  edit((d) => {
    for (const it of d.items) {
      const v = placed.get(it.id);
      if (v !== undefined) it[axis] = v;
    }
  });
}

/* ---------- 選取 ---------- */

export const selectedItems = (): Item[] => byIds(docNow(), viewNow().selected);

/** 改一個部件（一步復原；手勢中併進手勢） */
export function updateItem(id: string, recipe: (it: Item) => void): void {
  edit((d) => {
    const it = d.items.find((x) => x.id === id);
    if (it) recipe(it);
  });
}
