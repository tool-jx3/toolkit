/**
 * 改資料的動作（都經過 useTachie，所以可以復原）。
 */
import type { Draft } from 'immer';
import { historyGesture } from '@/core/storage';
import {
  addUser as addUserTo,
  createPreset,
  createSeat,
  type Preset,
  removePreset as removePresetFrom,
  removeUser as removeUserFrom,
  resetPresetOptions,
  type Seat,
  saveCombo as saveComboIn,
  seatHasUser,
  type TachieData,
} from './model';
import { useTachie, useView } from './store';

const set = (fn: (d: TachieData) => TachieData) =>
  useTachie.getState().replace(fn(useTachie.getState().data));

export const gesture = historyGesture(useTachie);

/**
 * 連續的變更（拖曳調色盤）合併成一步：第一次變更開始手勢，停下 500 ms 後才記成一步。
 */
let idleTimer: ReturnType<typeof setTimeout> | null = null;
export function liveIdle<A extends unknown[]>(fn: (...args: A) => void) {
  return (...args: A): void => {
    useTachie.beginGesture();
    fn(...args);
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      idleTimer = null;
      useTachie.endGesture();
    }, 500);
  };
}

export function addUser(input: { id: string; memo: string; name: string }) {
  const r = addUserTo(useTachie.getState().data, input);
  if (!r.error) useTachie.getState().replace(r.data);
  return r;
}

export const removeUser = (id: string) => set((d) => removeUserFrom(d, id));

export function setUserName(id: string, name: string) {
  useTachie.getState().update((d) => {
    const u = d.users.find((x) => x.id === id);
    if (u) u.name = name;
  });
}

export function addPreset(): string {
  const p = createPreset();
  useTachie.getState().update((d) => {
    d.presets.push(p);
  });
  useView.getState().patch({ editingId: p.id });
  return p.id;
}

export function removePreset(id: string) {
  set((d) => removePresetFrom(d, id));
}

/** 改一個預設集（Immer 寫法） */
export function updatePreset(id: string, recipe: (p: Draft<Preset>) => void) {
  useTachie.getState().update((d) => {
    const p = d.presets.find((x) => x.id === id);
    if (p) recipe(p);
  });
}

export function resetOptions(id: string) {
  useTachie.getState().update((d) => {
    const i = d.presets.findIndex((x) => x.id === id);
    if (i >= 0) d.presets[i] = resetPresetOptions(d.presets[i] as Preset);
  });
}

export function setCurrent(patch: Partial<TachieData['current']>) {
  useTachie.getState().update((d) => {
    Object.assign(d.current, patch);
  });
}

export const saveCombo = () => set(saveComboIn);

export function removeCombo(userId: string, presetId: string) {
  useTachie.getState().update((d) => {
    d.saved = d.saved.filter((s) => !(s.userId === userId && s.presetId === presetId));
  });
}

/* ---------- 嘴型（2026-12-06） ---------- */

/** 拿掉張嘴的圖（張嘴次數一起回到預設） */
export function removeMouth(id: string) {
  updatePreset(id, (p) => {
    delete p.mouth;
    delete p.mouthCount;
  });
}

/** 每個週期張嘴幾次（2＝預設，不留欄位） */
export function setMouthCount(id: string, n: number) {
  updatePreset(id, (p) => {
    if (n === 2) delete p.mouthCount;
    else p.mouthCount = n;
  });
}

/* ---------- 席位（2026-12-06） ---------- */

function updateSeat(id: string, recipe: (s: Draft<Seat>) => void) {
  useTachie.getState().update((d) => {
    const s = d.seats?.find((x) => x.id === id);
    if (s) recipe(s);
  });
}

export function appendSeat(): string {
  const s = createSeat();
  useTachie.getState().update((d) => {
    d.seats = [...(d.seats ?? []), s];
  });
  useView.getState().patch({ seatId: s.id });
  return s.id;
}

/** 刪除席位；最後一個也刪掉時拿掉整個欄位（和沒用過席位的存檔相同） */
export function dropSeat(id: string) {
  useTachie.getState().update((d) => {
    const left = (d.seats ?? []).filter((s) => s.id !== id);
    if (left.length) d.seats = left;
    else delete d.seats;
  });
}

export function setSeat(
  id: string,
  patch: Partial<Pick<Seat, 'name' | 'anchor' | 'offsetX' | 'offsetY'>>,
) {
  updateSeat(id, (s) => {
    Object.assign(s, patch);
  });
}

/** 加入候選人（同一個人已經在這個席位時不加） */
export function enlistCandidate(seatId: string, userId: string, presetId: string) {
  updateSeat(seatId, (s) => {
    if (!seatHasUser(s, userId)) s.candidates.push({ userId, presetId });
  });
}

export function reorderCandidate(seatId: string, from: number, to: number) {
  updateSeat(seatId, (s) => {
    if (from === to || from < 0 || to < 0 || from >= s.candidates.length) return;
    const [c] = s.candidates.splice(from, 1);
    s.candidates.splice(Math.min(to, s.candidates.length), 0, c);
  });
}

export function dropCandidate(seatId: string, index: number) {
  updateSeat(seatId, (s) => {
    s.candidates.splice(index, 1);
  });
}

/** 換一位候選人的預設集 */
export function setCandidatePreset(seatId: string, index: number, presetId: string) {
  updateSeat(seatId, (s) => {
    const c = s.candidates[index];
    if (c) c.presetId = presetId;
  });
}
