/**
 * 狀態與動作：
 * - useDoc：卡片、屬性、關鍵字（自動儲存、可以復原；文字欄從聚焦到離開、滑桿放開才記一步）；
 * - usePrefs：分頁、選取中的技能與關鍵字（自動儲存，不列入復原）；
 * - useLibrary：素材包的對照表、「我的圖示」、用不用素材包、專案檔附不附「我的圖示」（存在這個瀏覽器，不列入復原，
 *   「全部重來」也不清）；
 * - 圖：自己上傳的與「我的圖示」在資產庫 `assets`，素材包在另一個資產庫 `packAssets`，狀態只記 id。
 */
import type { Draft } from 'immer';
import { create } from 'zustand';
import { createAssetStore, referencedAssetIds } from '@/core/assets';
import { detectImageType } from '@/core/image';
import { createPreviewStore, createToolStore, historyGesture } from '@/core/storage';
import { createRefImages } from './images';
import {
  CARD_LIMIT,
  type Card,
  type CardKind,
  currentCard,
  DATA_VERSION,
  defaultAttrs,
  defaultKeywords,
  docRefs,
  initialDoc,
  KEYWORD_LIMIT,
  type Keyword,
  MINE_LIMIT,
  newCard,
  newSkill,
  normalizeDoc,
  refIds,
  SKILL_LIMIT,
  type Skill,
  type SkillCardDoc,
  type SkillKind,
  TOOL_ID,
  uid,
} from './model';
import { type PackManifest, packDirsOf, packStatusIndex } from './pack';
import type { LooseImage, PackRead } from './packio';
import { S, type TabId } from './strings';

export { DATA_VERSION, TOOL_ID };

export const assets = createAssetStore(TOOL_ID);
export const packAssets = createAssetStore(TOOL_ID, { name: 'pack' });

export const useDoc = createToolStore<SkillCardDoc>(TOOL_ID, initialDoc(), {
  version: DATA_VERSION,
  migrate: (persisted) => normalizeDoc(persisted),
  coalesceMs: 0,
  historyLimit: 150,
});

/* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），清空復原紀錄 */
{
  const cur = useDoc.getState().data;
  const fixed = normalizeDoc(cur);
  if (JSON.stringify(fixed) !== JSON.stringify(cur)) useDoc.getState().replace(fixed);
  useDoc.temporal.getState().clear();
}

/** 文字欄、滑桿：放開（離開）才記一步 */
export const gesture = historyGesture(useDoc);

export const docNow = (): SkillCardDoc => useDoc.getState().data;
export const cardNow = (): Card => currentCard(docNow());

export function historyStep(dir: 'undo' | 'redo'): void {
  useDoc.endGesture();
  const t = useDoc.temporal.getState();
  if (dir === 'undo') t.undo();
  else t.redo();
}

/* ---------- 偏好（不列入復原） ---------- */

export interface Prefs {
  tab: TabId;
  /** 每張卡選取中的技能 */
  skill: Record<string, string>;
  keyword: string;
}

export const initialPrefs = (): Prefs => ({ tab: 'card', skill: {}, keyword: '' });
export const usePrefs = createPreviewStore<Prefs>(TOOL_ID, initialPrefs());
export const setTab = (tab: TabId) => usePrefs.getState().patch({ tab });

/* ---------- 素材庫（這個瀏覽器的；不列入復原） ---------- */

export interface MineIcon {
  id: string;
  name: string;
}

export interface Library {
  pack: PackManifest | null;
  usePack: boolean;
  mine: MineIcon[];
  mineInProject: boolean;
}

export const useLibrary = createPreviewStore<Library>(`${TOOL_ID}-library`, {
  pack: null,
  usePack: true,
  mine: [],
  mineInProject: false,
});

/** 畫卡片時用的素材包（關掉時 null） */
export const activePack = (lib: Library = useLibrary.getState().data): PackManifest | null =>
  lib.usePack ? lib.pack : null;

export const images = createRefImages(assets, packAssets, () => activePack());

/** 素材包的狀態效果（依對照表快取） */
let statusCache: { pack: PackManifest | null; map: ReturnType<typeof packStatusIndex> } | null =
  null;
export function packStatusOf(pack: PackManifest | null) {
  if (!statusCache || statusCache.pack !== pack) statusCache = { pack, map: packStatusIndex(pack) };
  return statusCache.map;
}

/* ---------- 只在這次開頁有效的狀態 ---------- */

export interface Ui {
  /** 調整立繪位置的對話框 */
  frameOpen: boolean;
  /** 讀素材中（進度） */
  loading: { done: number; all: number } | null;
}
export const useUi = create<Ui>(() => ({ frameOpen: false, loading: null }));

/* ---------- 卡片 ---------- */

const edit = (recipe: (d: Draft<SkillCardDoc>) => void) => useDoc.getState().update(recipe);
const editCard = (recipe: (c: Draft<Card>) => void) =>
  edit((d) => {
    const c = d.cards.find((x) => x.id === d.currentId) ?? d.cards[0];
    recipe(c);
  });

export const updateCard = editCard;

export function selectCard(id: string): void {
  if (docNow().currentId === id) return;
  edit((d) => {
    d.currentId = id;
  });
}

export function addCard(kind: CardKind): boolean {
  if (docNow().cards.length >= CARD_LIMIT) return false;
  const c = newCard(kind, { name: S.cards.newName[kind], title: '' });
  edit((d) => {
    const i = d.cards.findIndex((x) => x.id === d.currentId);
    d.cards.splice(i + 1, 0, c);
    d.currentId = c.id;
  });
  return true;
}

export function duplicateCard(): boolean {
  const d = docNow();
  if (d.cards.length >= CARD_LIMIT) return false;
  const src = currentCard(d);
  const copy: Card = structuredClone(src);
  copy.id = uid('c');
  copy.name = (src.name || S.cards.unnamed).slice(0, 34) + S.cards.copySuffix;
  copy.skills = copy.skills.map((s) => ({ ...s, id: uid('s') }));
  edit((x) => {
    const i = x.cards.findIndex((c) => c.id === src.id);
    x.cards.splice(i + 1, 0, copy);
    x.currentId = copy.id;
  });
  return true;
}

export function removeCard(id: string): void {
  edit((d) => {
    const i = d.cards.findIndex((c) => c.id === id);
    if (i < 0) return;
    d.cards.splice(i, 1);
    if (!d.cards.length) d.cards.push(newCard('character'));
    if (d.currentId === id) d.currentId = d.cards[Math.min(i, d.cards.length - 1)].id;
  });
}

export function moveCard(id: string, dir: -1 | 1): void {
  edit((d) => {
    const i = d.cards.findIndex((c) => c.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= d.cards.length) return;
    const [c] = d.cards.splice(i, 1);
    d.cards.splice(j, 0, c);
  });
}

/* ---------- 技能 ---------- */

export function selectedSkillId(
  card: Card,
  prefs: Prefs = usePrefs.getState().data,
): string | null {
  const id = prefs.skill[card.id];
  if (id && card.skills.some((s) => s.id === id)) return id;
  return card.skills[0]?.id ?? null;
}

export function selectSkill(cardId: string, skillId: string): void {
  usePrefs.getState().update((p) => {
    p.skill[cardId] = skillId;
  });
}

/** 新的一格的小標：攻擊技能依序編號 */
function nextLabel(card: Card, kind: SkillKind): string {
  if (kind === 'attack')
    return `${S.skills.labels.attack} ${card.skills.filter((s) => s.kind === 'attack').length + 1}`;
  return S.skills.labels[kind];
}

export function addSkill(kind: SkillKind): boolean {
  const card = cardNow();
  if (card.skills.length >= SKILL_LIMIT) return false;
  const kws = docNow().keywords;
  const s = newSkill(kind, {
    label: nextLabel(card, kind),
    name: S.skills.defaults[kind],
    keywordId: kind === 'keyword' ? (kws.find((k) => k.desc.trim())?.id ?? kws[0]?.id ?? '') : '',
  });
  const sel = selectedSkillId(card);
  editCard((c) => {
    const i = sel ? c.skills.findIndex((x) => x.id === sel) : -1;
    c.skills.splice(i < 0 ? c.skills.length : i + 1, 0, s);
  });
  selectSkill(card.id, s.id);
  return true;
}

export function duplicateSkill(id: string): boolean {
  const card = cardNow();
  if (card.skills.length >= SKILL_LIMIT) return false;
  const src = card.skills.find((s) => s.id === id);
  if (!src) return false;
  const copy: Skill = { ...structuredClone(src), id: uid('s') };
  editCard((c) => {
    const i = c.skills.findIndex((s) => s.id === id);
    c.skills.splice(i + 1, 0, copy);
  });
  selectSkill(card.id, copy.id);
  return true;
}

export function removeSkill(id: string): void {
  const card = cardNow();
  const i = card.skills.findIndex((s) => s.id === id);
  editCard((c) => {
    c.skills = c.skills.filter((s) => s.id !== id);
  });
  const rest = card.skills.filter((s) => s.id !== id);
  if (rest.length) selectSkill(card.id, rest[Math.min(i, rest.length - 1)].id);
}

export function moveSkill(id: string, dir: -1 | 1): void {
  editCard((c) => {
    const i = c.skills.findIndex((s) => s.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= c.skills.length) return;
    const [s] = c.skills.splice(i, 1);
    c.skills.splice(j, 0, s);
  });
}

export function updateSkill(id: string, recipe: (s: Draft<Skill>) => void): void {
  editCard((c) => {
    const s = c.skills.find((x) => x.id === id);
    if (s) recipe(s);
  });
}

/* ---------- 關鍵字、屬性 ---------- */

export function addKeyword(): string | null {
  if (docNow().keywords.length >= KEYWORD_LIMIT) return null;
  const k: Keyword = {
    id: uid('k'),
    name: S.keywords.newName,
    color: '#e0d6c2',
    icon: '',
    desc: '',
  };
  edit((d) => {
    d.keywords.push(k);
  });
  usePrefs.getState().patch({ keyword: k.id });
  return k.id;
}

export function updateKeyword(id: string, recipe: (k: Draft<Keyword>) => void): void {
  edit((d) => {
    const k = d.keywords.find((x) => x.id === id);
    if (k) recipe(k);
  });
}

export function removeKeyword(id: string): void {
  edit((d) => {
    d.keywords = d.keywords.filter((k) => k.id !== id);
    for (const c of d.cards) for (const s of c.skills) if (s.keywordId === id) s.keywordId = '';
  });
}

export function resetKeywords(): void {
  edit((d) => {
    d.keywords = defaultKeywords();
    for (const c of d.cards) for (const s of c.skills) s.keywordId = '';
  });
}

export function resetAttrs(): void {
  edit((d) => {
    d.attrs = defaultAttrs();
  });
}

/* ---------- 整份換掉 ---------- */

export function replaceDoc(next: SkillCardDoc): void {
  useDoc.getState().replace(next);
  images.reset();
}

/* ---------- 素材包 ---------- */

const typeOf = (bytes: Uint8Array): string => {
  const t = detectImageType(bytes);
  return t === 'jpeg' ? 'image/jpeg' : t === 'apng' || !t ? 'image/png' : `image/${t}`;
};

/** 讀好的素材包存進這個瀏覽器（先清掉舊的） */
export async function storePack(
  read: PackRead,
  source: string,
  onProgress: (done: number, all: number) => void,
): Promise<{ count: number; notSaved: boolean }> {
  await packAssets.clear();
  const files: PackManifest['files'] = {};
  let notSaved = false;
  const all = read.scan.entries.length;
  let done = 0;
  for (const e of read.scan.entries) {
    const bytes = read.images.get(e.path);
    if (bytes) {
      const r = await packAssets.add(
        new Blob([bytes as Uint8Array<ArrayBuffer>], { type: typeOf(bytes) }),
      );
      files[e.key] = { id: r.id, name: e.stem };
      if (!r.persisted) notSaved = true;
    }
    done++;
    if (done % 20 === 0 || done === all) onProgress(done, all);
  }
  const dirs = packDirsOf(read.scan.entries.filter((e) => files[e.key]).map((e) => e.dir));
  const pack: PackManifest = { source, loadedAt: Date.now(), files, dirs };
  useLibrary.getState().patch({ pack, usePack: true });
  images.reset();
  return { count: Object.keys(files).length, notSaved };
}

export async function clearPack(): Promise<void> {
  useLibrary.getState().patch({ pack: null });
  await packAssets.clear();
  images.reset();
}

/* ---------- 我的圖示 ---------- */

export async function addMine(
  list: readonly LooseImage[],
): Promise<{ added: number; full: boolean; notSaved: boolean }> {
  const lib = useLibrary.getState().data;
  const room = Math.max(0, MINE_LIMIT - lib.mine.length);
  const have = new Set(lib.mine.map((m) => m.id));
  const added: MineIcon[] = [];
  let notSaved = false;
  for (const img of list) {
    if (added.length >= room) break;
    const r = await assets.add(
      new Blob([img.data as Uint8Array<ArrayBuffer>], { type: typeOf(img.data) }),
    );
    if (!r.persisted) notSaved = true;
    if (have.has(r.id)) continue;
    have.add(r.id);
    added.push({ id: r.id, name: img.name.slice(0, 60) });
  }
  useLibrary.getState().update((l) => {
    l.mine.push(...added);
  });
  images.reset();
  return { added: added.length, full: list.length > room, notSaved };
}

export function removeMine(id: string): void {
  useLibrary.getState().update((l) => {
    l.mine = l.mine.filter((m) => m.id !== id);
  });
}

export function clearMine(): void {
  useLibrary.getState().patch({ mine: [] });
}

/* ---------- 圖片的整理 ---------- */

/** 目前與復原紀錄裡用到的圖（含「我的圖示」） */
export function referencedImages(): Set<string> {
  const ids = referencedAssetIds(useDoc, (d) => {
    const refs = docRefs(d);
    return [...refIds(refs, 'asset'), ...refIds(refs, 'mine')];
  });
  for (const m of useLibrary.getState().data.mine) ids.add(m.id);
  return ids;
}

export function packImageIds(): string[] {
  return Object.values(useLibrary.getState().data.pack?.files ?? {}).map((f) => f.id);
}
