/**
 * 開房的那一邊：整間房間的資料在這裡，別人送來的動作在這裡檢查、執行，再把看得到的部分送給每個人。
 * 房間自動存在這個瀏覽器（IndexedDB），關掉再打開可以繼續，邀請連結也不變。
 */
import { assetIdFor } from '@/core/assets';
import { type HostLink, type LinkHandlers, openRoom, type TurnServer } from '@/core/peer';
import { secureRandom, uid } from './chance';
import { type Ask, askSchema, type Fx } from './live';
import { hashLock } from './lock';
import {
  MAX_MEMBERS,
  MAX_MESSAGES,
  type Member,
  type Message,
  type Role,
  type SavedRoom,
  type Tables,
  usedAssets,
  WIRE_VERSION,
} from './model';
import { applyOp, type Ctx, type Op, Refused } from './ops';
import { type RollDice, type RollTable, type Speech, speak } from './say';
import { createLens, type Lens } from './view';

/** 圖與音檔放在哪裡（畫面用同一個資產庫） */
export interface Files {
  get(id: string): Promise<Blob | undefined>;
  put(id: string, blob: Blob): Promise<unknown>;
}
export interface HostEvents {
  onTables(t: Tables): void;
  onFx(fx: Fx): void;
  onSave(room: SavedRoom): void;
  onAsset(id: string): void;
  onRefused(why: string): void;
}
export interface HostDeps {
  files: Files;
  dice: { roll: RollDice; table: RollTable };
  open?: (base: string, on: LinkHandlers, turn: TurnServer[]) => HostLink;
  turn?: TurnServer[];
}
interface Seat {
  peer: string;
  member: string;
  lens: Lens;
}
const COLORS = [
  '#3b82c4',
  '#c2413b',
  '#2f8f5b',
  '#b5792a',
  '#7d57c2',
  '#2a8c9c',
  '#b0477f',
  '#6b7a2e',
];
/** 一個人每秒最多幾個動作（防止壞掉的網頁灌爆房間） */
const RATE = 60;

export class Host {
  private tables: Tables;
  private readonly link: HostLink;
  private readonly seats = new Map<string, Seat>();
  private readonly waiting = new Map<string, string>();
  private readonly rate = new Map<string, { at: number; n: number }>();
  private readonly banned: Set<string>;
  private readonly past: Tables[] = [];
  /** 還沒收到的圖 → 誰在等 */
  private readonly wanted = new Map<string, Set<string>>();
  private talk: Promise<unknown> = Promise.resolve();
  private seq: number;
  private readonly bells = new Set<number>();
  readonly me: string;

  constructor(
    private readonly saved: SavedRoom,
    me: { name: string; color: string },
    private readonly deps: HostDeps,
    private readonly on: HostEvents,
  ) {
    const seat = saved.seats.host ?? uid();
    saved.seats.host = seat;
    this.me = seat;
    this.banned = new Set(saved.banned);
    const members = Object.fromEntries(
      Object.values(saved.tables.members).map((m) => [m.id, { ...m, online: false }]),
    );
    members[seat] = { id: seat, name: me.name || 'GM', color: me.color, role: 'gm', online: true };
    this.tables = { ...saved.tables, members };
    this.seq = Math.max(0, ...Object.values(this.tables.messages).map((m) => m.n));
    this.link = (deps.open ?? openRoom)(saved.base, this.handlers(), deps.turn ?? []);
    on.onTables(this.tables);
    this.keep();
  }

  get roomId(): Promise<string> {
    return this.link.roomId;
  }
  get now(): Tables {
    return this.tables;
  }

  /* ---------- 連線 ---------- */

  private handlers(): LinkHandlers {
    return {
      onPeer: (p) => {
        this.waiting.set(p.id, p.identity);
        this.link.send(p.id, {
          t: 'door',
          v: WIRE_VERSION,
          room: this.tables.meta.room.name,
          lock: this.saved.lock !== '',
          watch: this.tables.meta.room.watch,
          full: this.online() >= MAX_MEMBERS,
        });
      },
      onGone: (id) => {
        this.waiting.delete(id);
        this.rate.delete(id);
        const seat = this.seats.get(id);
        if (!seat) return;
        this.seats.delete(id);
        /* 同一個人重新整理時，新的連線可能比舊的先到 */
        if ([...this.seats.values()].some((s) => s.member === seat.member)) return;
        const m = this.tables.members[seat.member];
        if (!m) return;
        this.commit({
          ...this.tables,
          members: { ...this.tables.members, [m.id]: { ...m, online: false } },
        });
        this.system(`${m.name} 離開了`);
      },
      onMessage: (id, m) => void this.receive(id, m),
      onBytes: (id, name, bytes) => void this.gotFile(id, name, bytes),
    };
  }
  private online(): number {
    return new Set([...this.seats.values()].map((s) => s.member)).size + 1;
  }

  private async receive(peer: string, raw: unknown): Promise<void> {
    if (!raw || typeof raw !== 'object') return;
    const m = raw as { t?: unknown } & Record<string, unknown>;
    if (m.t === 'hi') return this.enter(peer, m);
    const seat = this.seats.get(peer);
    const who = seat && this.tables.members[seat.member];
    if (!seat || !who) return;
    const now = Date.now();
    const r = this.rate.get(peer);
    if (!r || now - r.at > 1000) this.rate.set(peer, { at: now, n: 1 });
    else if (++r.n > RATE && m.t !== 'want') return;
    if (m.t === 'op') this.run(who, m.op as Op, peer);
    else if (m.t === 'say') this.say(who, readSpeech(m.s), peer);
    else if (m.t === 'ask') this.ask(who, askSchema.parse(m.a), peer);
    else if (m.t === 'want' && Array.isArray(m.ids))
      for (const id of m.ids.slice(0, 200))
        if (typeof id === 'string') void this.sendFile(peer, id);
  }

  private async enter(peer: string, m: Record<string, unknown>): Promise<void> {
    const identity = this.waiting.get(peer);
    if (!identity || this.seats.has(peer)) return;
    const no = (why: string) => this.link.send(peer, { t: 'no', why });
    const seatNo = Math.min(9, Math.max(0, Math.round(Number(m.seat) || 0)));
    const key = identity.startsWith('net:') ? `${identity}:${seatNo}` : identity;
    if (this.banned.has(key)) return no('kicked');
    if (Number(m.v) !== WIRE_VERSION) return no('version');
    if (
      this.saved.lock &&
      (await hashLock(this.saved.base, String(m.pass ?? ''))) !== this.saved.lock
    )
      return no('pass');
    if (!this.waiting.has(peer) || this.seats.has(peer)) return;
    const old = this.tables.members[this.saved.seats[key] ?? ''];
    const again = old && [...this.seats.values()].some((s) => s.member === old.id);
    if (!again && this.online() >= MAX_MEMBERS) return no('full');
    const wantWatch = m.role === 'watch';
    if (wantWatch && !this.tables.meta.room.watch) return no('watch');
    const id = old?.id ?? uid();
    this.saved.seats[key] = id;
    const used = Object.values(this.tables.members).length;
    const role: Role = old?.role === 'gm' ? 'gm' : wantWatch ? 'watch' : 'player';
    const member: Member = {
      id,
      name:
        String(m.name ?? '')
          .trim()
          .slice(0, 20) ||
        old?.name ||
        `玩家 ${used}`,
      color: /^#[0-9a-f]{6}$/i.test(String(m.color))
        ? String(m.color)
        : (old?.color ?? COLORS[used % COLORS.length]!),
      role,
      online: true,
    };
    const lens = createLens({ id, role });
    this.seats.set(peer, { peer, member: id, lens });
    this.link.send(peer, { t: 'in', me: id, all: lens.next(this.tables) });
    this.commit({ ...this.tables, members: { ...this.tables.members, [id]: member } });
    if (!again) this.system(`${member.name} ${role === 'watch' ? '來看了' : '進來了'}`);
  }

  /* ---------- 動作 ---------- */

  private ctx(): Ctx {
    return { now: Date.now(), uid, random: secureRandom };
  }

  /** 做一個動作；不能做時告訴那個人原因 */
  private run(who: Member, op: Op, peer: string | null): boolean {
    try {
      const next = applyOp(this.tables, who, op, this.ctx());
      if (next === this.tables) return true;
      if (undoable(op)) {
        this.past.push(this.tables);
        if (this.past.length > 40) this.past.shift();
      }
      this.commit(next);
      this.after(who, op);
      return true;
    } catch (e) {
      if (!(e instanceof Refused)) {
        console.error(e);
        return false;
      }
      if (peer) this.link.send(peer, { t: 'err', text: e.message });
      else this.on.onRefused(e.message);
      return false;
    }
  }
  private after(who: Member, op: Op): void {
    if (op.k === 'role' || op.k === 'forget') {
      for (const s of [...this.seats.values()]) {
        if (s.member !== op.id) continue;
        const m = this.tables.members[op.id];
        if (!m) {
          this.link.send(s.peer, { t: 'no', why: 'kicked' });
          for (const [key, id] of Object.entries(this.saved.seats))
            if (id === op.id) this.banned.add(key);
          this.saved.banned = [...this.banned];
          this.on.onTables(this.tables);
          this.seats.delete(s.peer);
          this.waiting.delete(s.peer);
          setTimeout(() => this.link.drop(s.peer), 500);
        } else if (m.role !== s.lens.who.role) {
          /* 身分變了：看得到的東西全部重算 */
          s.lens = createLens({ id: m.id, role: m.role });
          this.link.send(s.peer, { t: 'in', me: m.id, all: s.lens.next(this.tables) });
        }
      }
    } else if (op.k === 'turn') {
      const { round, who: id } = this.tables.meta.turn;
      const p = this.tables.pieces[id];
      if (round === 0) this.system('戰鬥結束');
      else if (op.go !== 'prev')
        this.system(`第 ${round} 輪${p && !p.hidden ? `：輪到 ${p.name}` : ''}`);
    } else if (op.k === 'deck' && op.do === 'draw') {
      const d = this.tables.decks[op.id];
      if (d) this.system(`${who.name} 從「${d.name}」抽了 ${op.count} 張，剩 ${d.left} 張`);
    } else if (op.k === 'deck' && (op.do === 'mix' || op.do === 'back' || op.do === 'deal')) {
      const name = this.tables.decks[op.id]?.name;
      const did = {
        mix: '洗牌',
        back: '全部收回來洗牌',
        deal: `發給每個玩家 ${'count' in op ? op.count : 1} 張`,
      };
      if (name) this.system(`「${name}」${did[op.do]}`);
    }
  }

  /** 自己（開房的人）做的動作 */
  send(op: Op): void {
    this.run(this.tables.members[this.me]!, op, null);
  }
  speak(s: Speech): void {
    this.say(this.tables.members[this.me]!, s, null);
  }
  request(a: Ask): void {
    this.ask(this.tables.members[this.me]!, a, null);
  }
  /** 回到上一步（聊天、在場的人不動） */
  undo(): boolean {
    const last = this.past.pop();
    if (!last) return false;
    const { messages, members, meta } = this.tables;
    this.commit({ ...last, messages, members, meta: { ...last.meta, vote: meta.vote } });
    return true;
  }
  /** 請出去的有幾個人 */
  get outside(): number {
    return this.banned.size;
  }
  /** 讓請出去的人可以再進來 */
  forgive(): void {
    this.banned.clear();
    this.saved.banned = [];
    this.on.onTables(this.tables);
    this.saveNow();
  }
  get canUndo(): boolean {
    return this.past.length > 0;
  }

  /* ---------- 聊天 ---------- */

  private say(who: Member, s: Speech, peer: string | null): void {
    /* 一句一句照順序來：擲骰要等 Worker */
    this.talk = this.talk.then(async () => {
      const m = this.tables.members[who.id];
      if (!m) return;
      if (m.role === 'watch' && !this.tables.tabs[s.tab]?.open) {
        if (peer) this.link.send(peer, { t: 'err', text: '觀眾不能在這個分頁說話' });
        return;
      }
      try {
        const spoken = await speak(this.tables, m, s, this.deps.dice);
        if (!spoken) return;
        const piece = this.tables.pieces[s.piece];
        if (spoken.face !== null && piece && piece.face !== spoken.face)
          this.run(m, { k: 'put', table: 'pieces', id: piece.id, v: { face: spoken.face } }, peer);
        const { stat } = spoken;
        if (stat && !this.run(m, { k: 'stat', id: stat.id, name: stat.name, to: stat.to }, peer))
          return;
        this.post(spoken.message);
        const { dice, secret, to } = spoken.message;
        if (dice?.faces.length && !secret && to.length === 0)
          this.fx({
            t: 'dice',
            faces: dice.faces.slice(0, 30),
            color: spoken.message.color,
            name: spoken.message.name,
          });
        if (to.length === 0 && !dice) this.cue(spoken.message.text);
      } catch (e) {
        const text = e instanceof Error ? e.message : '擲骰失敗，請再試一次';
        if (peer) this.link.send(peer, { t: 'err', text });
        else this.on.onRefused(text);
      }
    });
  }
  private post(m: Omit<Message, 'id' | 'n' | 'at'>): void {
    this.seq += 1;
    const id = uid();
    const messages = { ...this.tables.messages, [id]: { ...m, id, n: this.seq, at: Date.now() } };
    const ids = Object.keys(messages);
    if (ids.length > MAX_MESSAGES)
      for (const old of ids.slice(0, ids.length - MAX_MESSAGES)) delete messages[old];
    this.commit({ ...this.tables, messages });
  }
  private system(text: string): void {
    this.post({
      tab: 'main',
      by: '',
      name: '',
      color: '#8896a5',
      image: '',
      spot: 0,
      text,
      to: [],
      dice: null,
      secret: false,
      masked: false,
    });
  }

  /* ---------- 一閃而過的 ---------- */

  private fx(fx: Fx, only?: string): void {
    if (!only || only === this.me) this.on.onFx(fx);
    for (const s of this.seats.values())
      if ((!only || s.member === only) && !(fx.t === 'cursor' && s.member === fx.id))
        this.link.send(s.peer, { t: 'fx', fx });
  }
  private cue(text: string): void {
    const hit = Object.values(this.tables.cutins).find((c) => c.cue && text.endsWith(c.cue));
    if (hit) this.fx({ t: 'cutin', cutin: hit });
  }
  private ask(who: Member, a: Ask, peer: string | null): void {
    if (who.role === 'watch') return;
    if (a.t === 'cursor') this.fx({ t: 'cursor', id: who.id, x: a.x, y: a.y });
    else if (a.t === 'ping')
      this.fx({ t: 'ping', x: a.x, y: a.y, color: who.color, name: who.name });
    else if (a.t === 'bell') {
      const ring = () => this.fx({ t: 'bell', name: who.name, text: a.text }, a.to || undefined);
      if (a.seconds === 0) ring();
      else {
        const timer = window.setTimeout(() => {
          this.bells.delete(timer);
          ring();
        }, a.seconds * 1000);
        this.bells.add(timer);
      }
    } else {
      const c = this.tables.cutins[a.id];
      if (c && who.role === 'gm') this.fx({ t: 'cutin', cutin: c });
      else if (peer) this.link.send(peer, { t: 'err', text: '只有 GM 能放切入' });
    }
  }

  /* ---------- 圖與音檔 ---------- */

  private async sendFile(peer: string, id: string): Promise<void> {
    const blob = /^[0-9a-f]{8,64}$/.test(id) ? await this.deps.files.get(id) : undefined;
    if (!blob) {
      /* 可能還在上傳：等收到再送 */
      const set = this.wanted.get(id) ?? new Set();
      set.add(peer);
      this.wanted.set(id, set);
      return;
    }
    if (!this.seats.has(peer)) return;
    await this.link
      .sendBytes(peer, `${id}|${blob.type}`, new Uint8Array(await blob.arrayBuffer()))
      .catch(() => {});
  }
  private async gotFile(peer: string, name: string, bytes: Uint8Array<ArrayBuffer>): Promise<void> {
    const seat = this.seats.get(peer);
    const who = seat && this.tables.members[seat.member];
    if (!who || who.role === 'watch') return;
    const file = readFileName(name);
    if (!file || (await assetIdFor(bytes)) !== file.id) return;
    await this.deps.files.put(file.id, new Blob([bytes], { type: file.type }));
    this.on.onAsset(file.id);
    this.fileReady(file.id);
  }
  /** 自己放進來一張新的圖，或收到了別人的：給在等的人 */
  fileReady(id: string): void {
    const waiting = this.wanted.get(id);
    this.wanted.delete(id);
    for (const p of waiting ?? []) void this.sendFile(p, id);
  }

  /* ---------- 存檔與送出 ---------- */

  private commit(next: Tables): void {
    this.tables = next;
    this.on.onTables(next);
    for (const s of this.seats.values()) {
      const d = s.lens.next(next);
      if (d) this.link.send(s.peer, { t: 'up', d });
    }
    this.keep();
  }
  private timer = 0;
  private keep(): void {
    if (this.timer) return;
    this.timer = window.setTimeout(() => this.saveNow(), 800);
  }
  saveNow(): void {
    clearTimeout(this.timer);
    this.timer = 0;
    this.on.onSave({ ...this.saved, tables: this.tables, at: Date.now() });
  }
  async setLock(pass: string): Promise<void> {
    this.saved.lock = pass ? await hashLock(this.saved.base, pass) : '';
    this.keep();
  }
  get locked(): boolean {
    return this.saved.lock !== '';
  }
  /** 匯出用：整間房間與用到的圖 */
  snapshot(): { room: SavedRoom; files: string[] } {
    return {
      room: { ...this.saved, tables: this.tables, at: Date.now() },
      files: usedAssets(this.tables),
    };
  }
  close(): void {
    this.saveNow();
    for (const b of this.bells) clearTimeout(b);
    for (const s of this.seats.values()) this.link.send(s.peer, { t: 'bye' });
    /* 給最後一則一點時間送出去 */
    setTimeout(() => this.link.close(), 200);
  }
}

/** 這些動作可以用「復原」退回 */
const undoable = (op: Op): boolean =>
  ['put', 'del', 'meta', 'stat', 'turn', 'inits', 'erase', 'deck', 'card', 'scene'].includes(op.k);

export function readSpeech(v: unknown): Speech {
  const s = (v ?? {}) as Record<string, unknown>;
  const str = (x: unknown, max: number) => (typeof x === 'string' ? x.slice(0, max) : '');
  return {
    tab: str(s.tab, 40),
    piece: str(s.piece, 40),
    text: str(s.text, 4000),
    to: Array.isArray(s.to)
      ? s.to.filter((x): x is string => typeof x === 'string').slice(0, 30)
      : [],
  };
}

const TYPES = /^(image\/(png|jpeg|webp|gif|avif|bmp)|audio\/[\w.+-]{1,20})$/;
/** 檔案的名稱：`<資產代號>|<類型>`；不是圖或聲音就不收（SVG 也不收，裡面可以放程式） */
export function readFileName(name: string): { id: string; type: string } | null {
  const [id = '', type = ''] = name.split('|');
  return /^[0-9a-f]{8,64}$/.test(id) && TYPES.test(type) ? { id, type } : null;
}
