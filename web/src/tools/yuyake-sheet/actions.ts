/**
 * 對這一桌的操作（都經過 useTable，所以都可以復原）。目前的角色在 useView。
 * 打字以外的操作（新增、刪除、±1、結算、給予、加強）各算一步復原：就算緊接在打字之後也不會併在一起。
 */
import type { Draft } from 'immer';
import {
  addCompanionBonds,
  type Bond,
  CHARACTER_LIMIT,
  type Character,
  type Connection,
  changeResource,
  clampDepth,
  clampResource,
  clampStat,
  copyCharacter,
  currentCharacter,
  defaultRules,
  type Extra,
  linkConnection,
  mirrorConnection,
  newCharacter,
  newConnection,
  newExtra,
  newPower,
  newSession,
  type Power,
  type ResourceKey,
  ROW_LIMIT,
  removeCharacter,
  removeConnection,
  renameCharacter,
  type Settlement,
  type StatKey,
  setResource,
  settle,
  shareDreams,
  type TableData,
  type TightScope,
} from './model';
import { useTable, useView } from './store';
import { S } from './strings';

/** 紀錄的時間（測試可以換掉） */
export const clock = { now: (): Date => new Date() };
const at = () => clock.now().toISOString();

/** 一個獨立的復原步驟 */
export function step<T>(fn: () => T): T {
  useTable.beginGesture();
  try {
    return fn();
  } finally {
    useTable.endGesture();
  }
}

export function getCurrent(): Character {
  return currentCharacter(useTable.getState().data, useView.getState().data.currentId);
}

/** 改整桌（Immer） */
function edit(recipe: (d: Draft<TableData>) => void): void {
  useTable.getState().update(recipe);
}

/** 改目前的角色 */
function editCurrent(recipe: (c: Draft<Character>, d: Draft<TableData>) => void): void {
  const id = getCurrent().id;
  edit((d) => {
    const c = d.characters.find((x) => x.id === id);
    if (c) recipe(c, d);
  });
}

export function selectCharacter(id: string): void {
  useView.getState().patch({ currentId: id });
}

/* ---------- 角色 ---------- */

export function addCharacter(): boolean {
  if (useTable.getState().data.characters.length >= CHARACTER_LIMIT) return false;
  const c = newCharacter();
  step(() =>
    edit((d) => {
      d.characters.push(c);
    }),
  );
  selectCharacter(c.id);
  return true;
}

export function duplicateCharacter(id: string): boolean {
  const { characters } = useTable.getState().data;
  const src = characters.find((c) => c.id === id);
  if (!src || characters.length >= CHARACTER_LIMIT) return false;
  const copy = copyCharacter(src, characters);
  step(() =>
    edit((d) => {
      d.characters.splice(d.characters.findIndex((c) => c.id === id) + 1, 0, copy);
    }),
  );
  selectCharacter(copy.id);
  return true;
}

/** 刪除（至少留一個）；刪掉的是目前的角色時切到第一個 */
export function deleteCharacter(id: string): void {
  if (useTable.getState().data.characters.length <= 1) return;
  const wasCurrent = getCurrent().id === id;
  step(() => edit((d) => removeCharacter(d, id)));
  if (wasCurrent) selectCharacter(useTable.getState().data.characters[0].id);
  const { pending } = useView.getState().data;
  if (id in pending) {
    const { [id]: _, ...rest } = pending;
    useView.getState().patch({ pending: rest });
  }
}

/** 改名字（清單的名字欄與基本資料的名字欄；打字） */
export function setName(id: string, name: string): void {
  edit((d) => renameCharacter(d, id, name));
}

type TextKey = 'trueForm' | 'age' | 'gender' | 'player' | 'intro' | 'memo';

/** 改目前角色的文字欄（打字） */
export function setText(key: TextKey, value: string): void {
  editCurrent((c) => {
    c[key] = value;
  });
}

export function setStat(key: StatKey, value: number): void {
  editCurrent((c) => {
    c.stats[key] = clampStat(value);
  });
}

export function setDreamShare(on: boolean): void {
  step(() =>
    editCurrent((c) => {
      c.dreamShare = on;
    }),
  );
}

/* ---------- 特技 ---------- */

export function addPower(): void {
  step(() =>
    editCurrent((c) => {
      if (c.powers.length < ROW_LIMIT) c.powers.push(newPower());
    }),
  );
}

export function patchPower(id: string, patch: Partial<Omit<Power, 'id'>>): void {
  editCurrent((c) => {
    const p = c.powers.find((x) => x.id === id);
    if (p) Object.assign(p, patch);
  });
}

export function removePower(id: string): void {
  step(() =>
    editCurrent((c) => {
      c.powers = c.powers.filter((x) => x.id !== id);
    }),
  );
}

export function addExtra(): void {
  step(() =>
    editCurrent((c) => {
      if (c.extras.length < ROW_LIMIT) c.extras.push(newExtra());
    }),
  );
}

export function patchExtra(id: string, patch: Partial<Omit<Extra, 'id'>>): void {
  editCurrent((c) => {
    const x = c.extras.find((e) => e.id === id);
    if (x) Object.assign(x, patch);
  });
}

export function removeExtra(id: string): void {
  step(() =>
    editCurrent((c) => {
      c.extras = c.extras.filter((x) => x.id !== id);
    }),
  );
}

/** 使用特技：奇妙 −花費（不夠時不做事，回傳 false） */
export function spendPower(name: string, cost: number): boolean {
  const c = getCurrent();
  if (c.resources.wonder < cost) return false;
  step(() =>
    editCurrent((x) => {
      changeResource(
        x,
        'wonder',
        -cost,
        S.log.spendPower(name.trim() || S.powers.unnamedPower),
        at(),
      );
    }),
  );
  return true;
}

/* ---------- 緣分 ---------- */

export function addConnection(): boolean {
  if (getCurrent().connections.length > ROW_LIMIT) return false;
  step(() =>
    editCurrent((c) => {
      c.connections.push(newConnection());
    }),
  );
  return true;
}

/** 對象的名字、備忘（打字） */
export function patchConnection(
  id: string,
  patch: Partial<Pick<Connection, 'name' | 'memo'>>,
): void {
  editCurrent((c) => {
    const conn = c.connections.find((x) => x.id === id);
    if (conn) Object.assign(conn, patch);
  });
}

/** 內容（打字）或深度：有連結時對方那一面跟著改 */
export function setBond(id: string, side: 'mine' | 'theirs', patch: Partial<Bond>): void {
  editCurrent((c, d) => {
    const conn = c.connections.find((x) => x.id === id);
    if (!conn) return;
    if (patch.content !== undefined) conn[side].content = patch.content;
    if (patch.depth !== undefined) conn[side].depth = clampDepth(patch.depth);
    mirrorConnection(d, c.id, conn);
  });
}

export function linkTo(id: string, targetId: string | null): void {
  step(() => editCurrent((c, d) => void linkConnection(d, c.id, id, targetId)));
}

export function deleteConnection(id: string): void {
  step(() => editCurrent((c, d) => removeConnection(d, c.id, id)));
}

/** 加強緣分：花費夢（不夠時不做事，回傳 false） */
export function upgradeConnection(id: string, to: number, cost: number, name: string): boolean {
  const c = getCurrent();
  const conn = c.connections.find((x) => x.id === id);
  const target = clampDepth(to);
  const spend = clampResource(cost);
  if (!conn || target <= conn.mine.depth || c.resources.dreams < spend) return false;
  const from = conn.mine.depth;
  step(() =>
    editCurrent((x, d) => {
      const k = x.connections.find((y) => y.id === id);
      if (!k) return;
      k.mine.depth = target;
      mirrorConnection(d, x.id, k);
      /* 花費 0（第一次邂逅）也記一筆，才知道是什麼時候加強的 */
      changeResource(x, 'dreams', -spend, S.log.upgrade(name, from, target), at(), true);
    }),
  );
  return true;
}

/* ---------- 奇妙、思念、夢、回憶 ---------- */

/** ±N（一步復原；reason 空白＝按鈕的 ±1） */
export function bump(key: ResourceKey, delta: number, reason = ''): number {
  let real = 0;
  step(() =>
    editCurrent((c) => {
      real = changeResource(c, key, delta, reason, at());
    }),
  );
  return real;
}

/** 直接打數字（打字中：不記紀錄） */
export function setResourceLive(key: ResourceKey, value: number): void {
  editCurrent((c) => {
    c.resources[key] = clampResource(value);
  });
}

/** 離開數字欄：從 start 到現在的值記成一筆「直接修改」 */
export function finishResourceEdit(key: ResourceKey, start: number): void {
  editCurrent((c) => {
    const now = c.resources[key];
    if (now === start) return;
    c.resources[key] = start;
    setResource(c, key, now, S.log.direct, at());
  });
}

export function clearLog(): void {
  step(() =>
    editCurrent((c) => {
      c.log = [];
    }),
  );
}

export function settleCurrent(): Settlement {
  const { rules } = useTable.getState().data;
  let s: Settlement = { wonder: 0, feelings: 0, tight: 0, bonus: 0 };
  step(() =>
    editCurrent((c) => {
      s = settle(c, rules, at());
    }),
  );
  return s;
}

/* ---------- 這一桌 ---------- */

export function settleAll(): number {
  const { characters, rules } = useTable.getState().data;
  step(() =>
    edit((d) => {
      const t = at();
      for (const c of d.characters) settle(c, rules, t);
    }),
  );
  return characters.length;
}

export function setPending(id: string, n: number): void {
  const v = Math.max(0, Math.min(99, Math.round(n)));
  const { pending } = useView.getState().data;
  const { [id]: _, ...rest } = pending;
  useView.getState().patch({ pending: v > 0 ? { ...rest, [id]: v } : rest });
}

export function clearPending(): void {
  useView.getState().patch({ pending: {} });
}

/** 給予夢的分配；回傳 [給了幾個角色, 共幾個夢] */
export function givePending(): [number, number] {
  const { pending } = useView.getState().data;
  const { characters } = useTable.getState().data;
  const amounts: Record<string, number> = {};
  let total = 0;
  for (const c of characters)
    if (c.dreamShare && (pending[c.id] ?? 0) > 0) {
      amounts[c.id] = pending[c.id];
      total += pending[c.id];
    }
  if (!total) return [0, 0];
  let n = 0;
  step(() =>
    edit((d) => {
      n = shareDreams(d, amounts, at());
    }),
  );
  clearPending();
  return [n, total];
}

export function companions(): number {
  let n = 0;
  step(() =>
    edit((d) => {
      n = addCompanionBonds(d);
    }),
  );
  return n;
}

export function startNewSession(): void {
  step(() => edit((d) => newSession(d, at())));
}

export function setCost(index: number, value: number): void {
  edit((d) => {
    d.rules.costs[index] = Math.max(0, Math.round(value));
  });
}

export function setTightBonus(value: number): void {
  edit((d) => {
    d.rules.tightBonus = Math.max(0, Math.round(value));
  });
}

/** 緊密的緣分算哪些（一步復原） */
export function setTightScope(scope: TightScope): void {
  step(() =>
    edit((d) => {
      d.rules.tightScope = scope;
    }),
  );
}

export function resetRules(): void {
  step(() =>
    edit((d) => {
      d.rules = defaultRules();
    }),
  );
}

/** 換掉整桌（範例）：可以復原 */
export function replaceTable(data: TableData): void {
  step(() => useTable.getState().replace(data));
  selectCharacter(data.characters[0].id);
  clearPending();
}

/** 加進讀入的角色（fvtt-gss）；回傳加了幾個 */
export function appendCharacters(list: Character[]): number {
  const room = CHARACTER_LIMIT - useTable.getState().data.characters.length;
  const add = list.slice(0, Math.max(0, room));
  if (!add.length) return 0;
  step(() =>
    edit((d) => {
      d.characters.push(...add);
    }),
  );
  selectCharacter(add[add.length - 1].id);
  return add.length;
}
