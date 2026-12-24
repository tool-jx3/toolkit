/**
 * 每個人看得到什麼。開房的瀏覽器送出每一筆之前都先經過 `seen`：
 * 隱藏的棋子、別人的密語、祕密擲骰的結果、別人的手牌，**根本不會送到**不該看的人的電腦。
 */
import type { TableName, Tables } from './model';
import { canReadMemo } from './ops';

export interface Viewer {
  id: string;
  role: 'gm' | 'player' | 'watch';
}

type AnyRow = Tables[TableName][keyof Tables[TableName]];

/** 這個人看到的這一筆；看不到時 null */
export function seen(table: TableName, row: AnyRow, who: Viewer): unknown {
  if (who.role === 'gm') return table === 'decks' ? deckFace(row as Tables['decks'][string]) : row;
  switch (table) {
    case 'pieces': {
      const p = row as Tables['pieces'][string];
      const own = p.owner === who.id && p.owner !== '';
      if (p.hidden && !own) return null;
      if (p.shy && !own)
        return { ...p, stats: [], params: [], note: '', palette: '', init: p.init, mod: 0 };
      return p;
    }
    case 'messages': {
      const m = row as Tables['messages'][string];
      if (m.to.length && m.by !== who.id && !m.to.includes(who.id)) return null;
      if (m.secret && m.by !== who.id) return { ...m, text: '', dice: null, masked: true };
      return m;
    }
    case 'notes': {
      const n = row as Tables['notes'][string];
      if (n.hidden) return null;
      return n.open ? n : { ...n, text: '', image: '' };
    }
    case 'covers':
      /* 名字常常就是底下藏了什麼 */
      return { ...(row as Tables['covers'][string]), name: '' };
    case 'memos': {
      const m = row as Tables['memos'][string];
      return canReadMemo(m.share, who) || m.owner === who.id ? m : null;
    }
    case 'cards': {
      const c = row as Tables['cards'][string];
      if (c.open || c.hand === who.id) return c;
      return { ...c, text: '' };
    }
    case 'decks':
      return deckFace(row as Tables['decks'][string]);
    case 'dice':
      /* 名字與指令給玩家用，內容（會擲出什麼）留給 GM */
      return { ...(row as Tables['dice'][string]), text: '' };
    case 'scenes':
    case 'cutins':
      return null;
    default:
      return row;
  }
}
/** 牌組：剩下的牌是什麼、順序怎樣，GM 也看不到（不然抽牌沒有意思） */
const deckFace = (d: Tables['decks'][string]) => ({ ...d, pile: [], used: [] });

/** 蓋在還沒打開的遮罩底下（中心點在裡面）的棋子與牌子 */
export function veiled(t: Tables): Set<string> {
  const out = new Set<string>();
  const masks = Object.values(t.covers).filter((c) => c.mask && !c.open);
  if (masks.length === 0) return out;
  const under = (x: number, y: number) =>
    masks.some((c) => x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h);
  for (const p of Object.values(t.pieces))
    if (p.place === 'board' && under(p.x + p.size / 2, p.y + p.size / 2)) out.add(`pieces/${p.id}`);
  for (const n of Object.values(t.notes))
    if (under(n.x + n.w / 2, n.y + n.h / 2)) out.add(`notes/${n.id}`);
  return out;
}

/** 一次更新：改了的（看得到的樣子）與看不到了的 */
export interface Diff {
  set?: Partial<Record<TableName, Record<string, unknown>>>;
  del?: Partial<Record<TableName, string[]>>;
}

/**
 * 某個人的目前畫面：記著送過什麼，`next` 只回傳有變的。
 * 沒動到的筆在 immer 裡是同一個物件，直接略過；看得到的樣子沒變（例如遮起來的）也不送。
 */
export function createLens(who: Viewer) {
  const sent = new Map<string, string>();
  let last: Tables | null = null;
  let veil = new Set<string>();
  return {
    who,
    next(t: Tables): Diff | null {
      const diff: Diff = {};
      let any = false;
      const before = last;
      const veilWas = veil;
      if (
        who.role !== 'gm' &&
        (before?.covers !== t.covers || before.pieces !== t.pieces || before.notes !== t.notes)
      )
        veil = veiled(t);
      const veilChanged = veil !== veilWas;
      for (const table of Object.keys(t) as TableName[]) {
        const now = t[table] as Record<string, AnyRow>;
        const old = before?.[table] as Record<string, AnyRow> | undefined;
        const mask = veilChanged && (table === 'pieces' || table === 'notes');
        if (now === old && !mask) continue;
        for (const [id, row] of Object.entries(now)) {
          const key = `${table}/${id}`;
          const hide = veil.has(key);
          if (old && old[id] === row && hide === veilWas.has(key)) continue;
          const mine = 'owner' in row && row.owner !== '' && row.owner === who.id;
          const v = hide && !mine ? null : seen(table, row, who);
          const json = v === null ? '' : JSON.stringify(v);
          if ((sent.get(key) ?? '') === json) continue;
          any = true;
          if (v === null) {
            sent.delete(key);
            diff.del ??= {};
            diff.del[table] ??= [];
            diff.del[table].push(id);
          } else {
            sent.set(key, json);
            diff.set ??= {};
            diff.set[table] ??= {};
            diff.set[table][id] = v;
          }
        }
        for (const id of Object.keys(old ?? {})) {
          if (now[id] || !sent.delete(`${table}/${id}`)) continue;
          any = true;
          diff.del ??= {};
          diff.del[table] ??= [];
          diff.del[table].push(id);
        }
      }
      last = t;
      return any ? diff : null;
    },
  };
}
export type Lens = ReturnType<typeof createLens>;

/** 把一次更新套進手上的那一份（沒動到的表、筆保持同一個物件，畫面才不會全部重畫） */
export function applyDiff(t: Tables, diff: Diff): Tables {
  const out = { ...t } as unknown as Record<TableName, Record<string, unknown>>;
  for (const [table, rows] of Object.entries(diff.set ?? {}) as [
    TableName,
    Record<string, unknown>,
  ][])
    if (Object.hasOwn(t, table)) out[table] = { ...out[table], ...rows };
  for (const [table, ids] of Object.entries(diff.del ?? {}) as [TableName, string[]][]) {
    if (!Object.hasOwn(t, table)) continue;
    const rows = { ...out[table] };
    for (const id of ids) delete rows[id];
    out[table] = rows;
  }
  return out as unknown as Tables;
}
