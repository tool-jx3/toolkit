/**
 * 改房間的每一個動作。只在開房的人的瀏覽器執行（host.ts）：先看這個人能不能做，再改資料。
 * 其他人的瀏覽器只送出「我要做什麼」（`Op`），不能直接改；送來的內容一律不可信。
 */
import { type Draft, produce } from 'immer';
import { shuffled } from './chance';
import {
  type EditableName,
  initOrder,
  isEditable,
  isId,
  isMetaName,
  MAIN_TAB,
  MAX_ITEMS,
  MAX_PIECES,
  type Member,
  type Piece,
  type Role,
  readMetaPatch,
  readPatch,
  readRow,
  type Tables,
} from './model';

export type Op =
  | { k: 'put'; table: EditableName; id: string; v: Record<string, unknown> }
  | { k: 'del'; table: EditableName; id: string }
  | { k: 'meta'; id: string; v: Record<string, unknown> }
  /** 只改一個數值；`by`＝加減，`to`＝設成 */
  | { k: 'stat'; id: string; name: string; by?: number; to?: number }
  | { k: 'turn'; go: 'next' | 'prev' | 'start' | 'stop' }
  /** 幫有先攻的棋子重擲：每個棋子的點數由擲骰算好 */
  | { k: 'inits'; v: Record<string, number> }
  | { k: 'me'; name: string; color: string }
  | { k: 'role'; id: string; role: Role }
  | { k: 'forget'; id: string }
  | { k: 'erase'; what: 'lines' | 'mine' | 'tab' | 'areas'; tab?: string }
  | { k: 'unsay'; id: string }
  | { k: 'show'; id: string }
  | { k: 'deck'; do: 'new'; id: string; name: string; color: string; cards: string[]; mix: boolean }
  | { k: 'deck'; do: 'mix' | 'back' | 'del'; id: string }
  | { k: 'deck'; do: 'draw'; id: string; count: number; to: 'hand' | 'table' }
  | { k: 'deck'; do: 'deal'; id: string; count: number }
  | {
      k: 'card';
      id: string;
      do: 'open' | 'close' | 'table' | 'take' | 'used' | 'top';
      x?: number;
      y?: number;
    }
  | { k: 'card'; id: string; do: 'give'; who: string }
  | { k: 'card'; id: string; do: 'move'; x: number; y: number; rot?: number }
  | { k: 'scene'; do: 'save'; id: string; name: string; pieces: boolean }
  | { k: 'scene'; do: 'load' | 'del'; id: string }
  | { k: 'vote'; do: 'start'; question: string; options: string[] }
  | { k: 'vote'; do: 'answer'; pick: number }
  | { k: 'vote'; do: 'end' };

export interface Ctx {
  now: number;
  uid: () => string;
  random: () => number;
}

/** 不能做、或內容不對：給那個人看的原因 */
export class Refused extends Error {}
const refuse = (why: string): never => {
  throw new Refused(why);
};

type D = Draft<Tables>;

/** 玩家自己能加、能改的表 */
const PLAYER_TABLES: readonly EditableName[] = ['pieces', 'areas', 'notes', 'lines', 'memos'];

const topZ = (d: D) =>
  Math.max(
    0,
    ...Object.values(d.pieces).map((p) => p.z),
    ...Object.values(d.cards).map((c) => c.z),
  ) + 1;

function mayTouch(t: Tables, who: Member, table: EditableName, id: string): boolean {
  if (who.role === 'gm') return true;
  if (who.role === 'watch' || !PLAYER_TABLES.includes(table)) return false;
  const old = t[table][id];
  if (!old) return table === 'memos' || t.meta.room.freeAdd;
  if (table === 'memos') {
    const m = t.memos[id]!;
    return m.owner === who.id || (m.free && canReadMemo(m.share, who));
  }
  const owner = 'owner' in old ? old.owner : '';
  if (owner === who.id) return true;
  if ('hidden' in old && old.hidden) return false;
  if (table === 'pieces') return t.meta.room.freePieces && !t.pieces[id]!.locked;
  return table === 'notes' && owner === '' && t.meta.room.freePieces;
}
export const canReadMemo = (share: readonly string[], who: Pick<Member, 'id' | 'role'>): boolean =>
  who.role === 'gm' || share.includes('all') || share.includes(who.id);

/** 玩家不能自己改的欄位 */
const GM_ONLY: Partial<Record<EditableName, readonly string[]>> = {
  pieces: ['hidden', 'locked'],
  notes: ['hidden'],
};

function put(d: D, t: Tables, who: Member, op: Extract<Op, { k: 'put' }>, ctx: Ctx): void {
  const { table, id } = op;
  if (!mayTouch(t, who, table, id)) refuse('你不能改這個');
  const gm = who.role === 'gm';
  const old = t[table][id];
  const v = { ...op.v };
  if (!gm) for (const k of GM_ONLY[table] ?? []) delete v[k];
  if (old) {
    const patch = readPatch(table, v);
    /* 擁有者：GM 可以指定；玩家只能把沒有主人的認領成自己的、或把自己的放掉 */
    if (!gm && 'owner' in patch && patch.owner !== '' && patch.owner !== who.id) delete patch.owner;
    if (table === 'memos') patch.at = ctx.now;
    Object.assign(d[table][id]!, patch);
  } else {
    const max = table === 'pieces' ? MAX_PIECES : MAX_ITEMS;
    if (Object.keys(t[table]).length >= max) refuse(`最多 ${max} 個`);
    const row = readRow(table, id, v);
    if ('owner' in row && !gm && row.owner !== '') row.owner = who.id;
    if ((table === 'lines' || table === 'areas') && 'owner' in row) row.owner = who.id;
    if (table === 'memos') Object.assign(row, { owner: who.id, at: ctx.now });
    if (table === 'pieces') (row as Piece).z = topZ(d);
    Object.assign(d[table], { [id]: row });
  }
}

function del(d: D, t: Tables, who: Member, table: EditableName, id: string): void {
  if (!t[table][id]) return;
  if (!mayTouch(t, who, table, id)) refuse('你不能刪這個');
  if (table === 'memos' && who.role !== 'gm' && t.memos[id]!.owner !== who.id)
    refuse('只有寫的人能刪這份筆記');
  if (table === 'tabs') {
    if (id === MAIN_TAB) refuse('主要分頁不能刪');
    for (const m of Object.values(t.messages)) if (m.tab === id) delete d.messages[m.id];
  }
  delete d[table][id];
  if (table === 'pieces' && d.meta.turn.who === id) d.meta.turn.who = '';
}

/** 下一位／上一位；繞回第一位時輪數加減 1，範圍的剩餘輪數跟著少 */
function turn(d: D, t: Tables, go: 'next' | 'prev' | 'start' | 'stop'): void {
  const order = initOrder(t.pieces);
  const s = d.meta.turn;
  if (go === 'stop') {
    s.round = 0;
    s.who = '';
    return;
  }
  if (go === 'start' || s.round === 0) {
    s.round = 1;
    s.who = order[0]?.id ?? '';
    return;
  }
  const at = order.findIndex((p) => p.id === s.who);
  if (go === 'next') {
    const next = order[at + 1];
    if (next) {
      s.who = next.id;
      return;
    }
    s.round += 1;
    s.who = order[0]?.id ?? '';
    for (const a of Object.values(d.areas)) {
      if (a.rounds === 0) continue;
      a.rounds -= 1;
      if (a.rounds === 0) delete d.areas[a.id];
    }
    return;
  }
  if (at > 0) s.who = order[at - 1]!.id;
  else if (s.round > 1) {
    s.round -= 1;
    s.who = order.at(-1)?.id ?? '';
  }
}

function deck(d: D, t: Tables, who: Member, op: Extract<Op, { k: 'deck' }>, ctx: Ctx): void {
  const gm = who.role === 'gm';
  if (op.do === 'new') {
    if (!gm) refuse('只有 GM 能放新的牌組');
    if (Object.keys(t.decks).length >= 30) refuse('最多 30 副牌組');
    if (!isId(op.id) || !Array.isArray(op.cards)) return;
    const cards = op.cards
      .filter((c): c is string => typeof c === 'string' && c.trim() !== '')
      .map((c) => c.slice(0, 300))
      .slice(0, 600);
    if (cards.length === 0) refuse('牌組裡沒有牌');
    d.decks[op.id] = {
      id: op.id,
      name: String(op.name).slice(0, 40) || '牌組',
      color: /^#[0-9a-f]{6}$/i.test(String(op.color)) ? op.color : '#2f5d8a',
      pile: op.mix ? shuffled(cards, ctx.random) : [...cards].reverse(),
      left: cards.length,
      used: [],
    };
    return;
  }
  const it = d.decks[op.id];
  if (!it) return;
  if (op.do === 'del' || op.do === 'mix' || op.do === 'back' || op.do === 'deal') {
    if (!gm) refuse('只有 GM 能整理牌組');
  }
  const take = (hand: string, open: boolean, i: number) => {
    const text = it.pile.pop();
    if (text === undefined) return refuse('這副牌抽完了');
    const id = ctx.uid();
    d.cards[id] = {
      id,
      deck: it.id,
      text,
      color: it.color,
      hand,
      open,
      x: 1 + (i % 8) * 1.7,
      y: 1 + Math.floor(i / 8) * 2.3,
      rot: 0,
      z: topZ(d),
    };
    it.left = it.pile.length;
  };
  if (op.do === 'draw') {
    const n = Math.min(20, Math.max(1, Math.round(Number(op.count) || 1)));
    for (let i = 0; i < n; i++) take(op.to === 'table' ? '' : who.id, op.to === 'table', i);
  } else if (op.do === 'deal') {
    const n = Math.min(20, Math.max(1, Math.round(Number(op.count) || 1)));
    const players = Object.values(t.members).filter((m) => m.role === 'player' && m.online);
    if (players.length === 0) refuse('現在沒有玩家在房裡');
    if (it.pile.length < n * players.length) refuse('牌不夠發');
    for (let i = 0; i < n; i++) for (const p of players) take(p.id, false, i);
  } else if (op.do === 'mix') {
    it.pile = shuffled(it.pile, ctx.random);
  } else {
    /* back：手上、桌上、用過的都收回來洗牌；del：連牌組一起拿掉 */
    const out: string[] = [];
    for (const c of Object.values(t.cards)) {
      if (c.deck !== op.id) continue;
      out.push(c.text);
      delete d.cards[c.id];
    }
    if (op.do === 'del') delete d.decks[op.id];
    else {
      it.pile = shuffled([...it.pile, ...it.used, ...out], ctx.random);
      it.used = [];
      it.left = it.pile.length;
    }
  }
}

function card(d: D, t: Tables, who: Member, op: Extract<Op, { k: 'card' }>): void {
  const c = d.cards[op.id];
  if (!c) return;
  const mine = c.hand === who.id || (c.hand === '' && who.role !== 'watch') || who.role === 'gm';
  if (!mine) refuse('這張牌不在你手上');
  const place = (x: unknown, y: unknown) => {
    c.x = Math.min(160, Math.max(-100, Number(x) || 0));
    c.y = Math.min(160, Math.max(-100, Number(y) || 0));
    c.z = topZ(d);
  };
  const home = d.decks[c.deck];
  if (op.do === 'open' || op.do === 'close') c.open = op.do === 'open';
  else if (op.do === 'table') {
    c.hand = '';
    place(op.x ?? 2, op.y ?? 2);
  } else if (op.do === 'take') {
    c.hand = who.id;
    c.open = false;
  } else if (op.do === 'give') {
    if (!t.members[op.who]) return;
    c.hand = op.who;
    c.open = false;
  } else if (op.do === 'move') {
    place(op.x, op.y);
    if (op.rot !== undefined) c.rot = Number(op.rot) % 360 || 0;
  } else {
    if (home) {
      if (op.do === 'used') home.used.push(c.text);
      else home.pile.push(c.text);
      home.left = home.pile.length;
    }
    delete d.cards[op.id];
  }
}

/** 場景裡存的東西 */
const SCENE_TABLES = ['areas', 'covers', 'notes', 'lines'] as const;

function scene(d: D, t: Tables, who: Member, op: Extract<Op, { k: 'scene' }>): void {
  if (who.role !== 'gm') refuse('只有 GM 能切換場景');
  if (!isId(op.id)) return;
  if (op.do === 'del') {
    delete d.scenes[op.id];
    return;
  }
  if (op.do === 'save') {
    if (!t.scenes[op.id] && Object.keys(t.scenes).length >= 60) refuse('最多 60 個場景');
    const data = JSON.stringify({
      map: t.meta.map,
      ...Object.fromEntries(SCENE_TABLES.map((n) => [n, t[n]])),
      ...(op.pieces ? { pieces: t.pieces } : {}),
    });
    if (data.length > 2_000_000) refuse('這個場景太大了，先清掉一些畫的線');
    d.scenes[op.id] = {
      id: op.id,
      name: String(op.name).slice(0, 40) || '場景',
      pieces: op.pieces === true,
      data,
    };
    return;
  }
  const saved = t.scenes[op.id];
  if (!saved) return;
  let v: Record<string, unknown>;
  try {
    v = JSON.parse(saved.data) as Record<string, unknown>;
  } catch {
    throw new Refused('這個場景讀不出來');
  }
  Object.assign(d.meta.map, readMetaPatch('map', v.map));
  for (const n of SCENE_TABLES)
    Object.assign(d, {
      [n]: Object.fromEntries(
        Object.entries((v[n] ?? {}) as Record<string, unknown>).map(([id, r]) => [
          id,
          readRow(n, id, r),
        ]),
      ),
    });
  if (!saved.pieces || !v.pieces) return;
  /* 棋子：場景裡的回到存的位置，數值照現在的；存的時候還沒有的棋子收進待機區 */
  const kept = v.pieces as Record<string, unknown>;
  for (const p of Object.values(d.pieces)) if (!kept[p.id] && p.place === 'board') p.place = 'wait';
  for (const [id, r] of Object.entries(kept)) {
    const old = readRow('pieces', id, r);
    const now = d.pieces[id];
    if (now)
      Object.assign(now, {
        x: old.x,
        y: old.y,
        rot: old.rot,
        place: old.place,
        hidden: old.hidden,
      });
    else d.pieces[id] = old;
  }
}

function vote(d: D, t: Tables, who: Member, op: Extract<Op, { k: 'vote' }>, ctx: Ctx): void {
  if (who.role === 'watch') refuse('觀眾不能投票');
  const box = d.meta.vote;
  if (op.do === 'start') {
    const options = Array.isArray(op.options)
      ? op.options
          .map((o) => String(o).trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 8)
      : [];
    const question = String(op.question ?? '')
      .trim()
      .slice(0, 200);
    if (question && options.length < 2) refuse('投票至少要兩個選項');
    box.now = {
      id: ctx.uid(),
      by: who.id,
      question,
      options: question ? options : ['我在'],
      answers: question ? {} : { [who.id]: 0 },
      at: ctx.now,
    };
  } else if (op.do === 'answer') {
    const pick = Number(op.pick);
    if (!box.now || !Number.isInteger(pick) || !box.now.options[pick]) return;
    box.now.answers[who.id] = pick;
  } else {
    if (who.role !== 'gm' && t.meta.vote.now?.by !== who.id) refuse('只有發起的人或 GM 能結束');
    box.now = null;
  }
}

/** 做一個動作，回傳改好的資料（原本的不動）。不能做時丟 `Refused` */
export function applyOp(t: Tables, who: Member, op: Op, ctx: Ctx): Tables {
  if (!op || typeof op !== 'object') return t;
  const gm = who.role === 'gm';
  return produce(t, (d) => {
    switch (op.k) {
      case 'put':
      case 'del':
        if (!isEditable(op.table) || !isId(op.id)) return;
        if (op.k === 'put') put(d, t, who, op, ctx);
        else del(d, t, who, op.table, op.id);
        return;
      case 'meta':
        if (!isMetaName(op.id)) return;
        if (!gm) refuse('只有 GM 能改房間與地圖');
        Object.assign(d.meta[op.id], readMetaPatch(op.id, op.v));
        return;
      case 'stat': {
        if (!isId(op.id)) return;
        const p = d.pieces[op.id];
        if (!p) return;
        const own = p.owner === who.id;
        if (!mayTouch(t, who, 'pieces', op.id) || (p.shy && !own && !gm))
          refuse('你不能改這個棋子');
        const s = p.stats.find((v) => v.name === op.name);
        if (!s) return refuse(`${p.name}沒有「${String(op.name).slice(0, 20)}」`);
        const v = op.to !== undefined ? Number(op.to) : s.now + Number(op.by ?? 0);
        if (Number.isFinite(v)) s.now = Math.min(999999, Math.max(-999999, v));
        return;
      }
      case 'turn':
        if (who.role === 'watch') refuse('觀眾不能換人');
        turn(d, t, op.go);
        return;
      case 'inits':
        if (!gm) refuse('只有 GM 能幫大家擲先攻');
        for (const [id, v] of Object.entries(op.v ?? {}))
          if (isId(id) && d.pieces[id] && Number.isFinite(v)) d.pieces[id].init = v;
        return;
      case 'me': {
        const m = d.members[who.id];
        if (!m) return;
        m.name =
          String(op.name ?? '')
            .trim()
            .slice(0, 20) || m.name;
        if (/^#[0-9a-f]{6}$/i.test(String(op.color))) m.color = op.color;
        return;
      }
      case 'role': {
        if (!gm) refuse('只有 GM 能換身分');
        const m = isId(op.id) ? d.members[op.id] : undefined;
        if (m && op.id !== who.id && ['gm', 'player', 'watch'].includes(op.role)) m.role = op.role;
        return;
      }
      case 'forget':
        if (!gm) refuse('只有 GM 能請人離開');
        if (isId(op.id) && op.id !== who.id) delete d.members[op.id];
        return;
      case 'erase':
        if (op.what === 'mine') {
          for (const l of Object.values(t.lines)) if (l.owner === who.id) delete d.lines[l.id];
          return;
        }
        if (!gm) refuse('只有 GM 能全部清掉');
        if (op.what === 'lines') d.lines = {};
        else if (op.what === 'areas') d.areas = {};
        else if (op.what === 'tab')
          for (const m of Object.values(t.messages)) if (m.tab === op.tab) delete d.messages[m.id];
        return;
      case 'unsay': {
        const m = isId(op.id) ? t.messages[op.id] : undefined;
        if (!m) return;
        if (!gm && m.by !== who.id) refuse('只能刪自己說的話');
        if (!gm && m.dice) refuse('擲骰的結果只有 GM 能刪');
        delete d.messages[op.id];
        return;
      }
      case 'show': {
        const m = isId(op.id) ? d.messages[op.id] : undefined;
        if (!m?.secret) return;
        if (!gm && m.by !== who.id) refuse('只有擲的人能公開');
        m.secret = false;
        return;
      }
      case 'deck':
        if (who.role === 'watch') refuse('觀眾不能抽牌');
        deck(d, t, who, op, ctx);
        return;
      case 'card':
        if (isId(op.id)) card(d, t, who, op);
        return;
      case 'scene':
        scene(d, t, who, op);
        return;
      case 'vote':
        vote(d, t, who, op, ctx);
        return;
    }
  });
}
