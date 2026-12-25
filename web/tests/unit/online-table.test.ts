/** 線上跑團桌：權限、看得到什麼、說話與擲骰、開房與加入的對話（用假的連線） */
import { describe, expect, it, vi } from 'vitest';
import type { Roll } from '@/core/bcdice';
import type { HostLink, Link, LinkHandlers } from '@/core/peer';
import { inside } from '@/tools/online-table/board/shapes';
import { labelsFor, simulate, toRolling } from '@/tools/online-table/dice3d';
import { Guest } from '@/tools/online-table/guest';
import { Host } from '@/tools/online-table/host';
import type { Fx } from '@/tools/online-table/live';
import {
  emptyTables,
  fillValues,
  initOrder,
  type Member,
  readRow,
  readTables,
  type SavedRoom,
  type Tables,
  usedAssets,
} from '@/tools/online-table/model';
import { applyOp, type Ctx, type Op, Refused } from '@/tools/online-table/ops';
import { looksLikeDice, readFace, readStatChange, speak } from '@/tools/online-table/say';
import { applyDiff, createLens } from '@/tools/online-table/view';

/* host.ts 用 window.setTimeout；單元測試在 Node 裡跑 */
vi.stubGlobal('window', globalThis);

const member = (id: string, role: Member['role']): Member => ({
  id,
  role,
  name: id,
  color: '#336699',
  online: true,
});
const GM = member('gm', 'gm');
const ANN = member('ann', 'player');
const BOB = member('bob', 'player');
const EYE = member('eye', 'watch');
let n = 0;
const ctx: Ctx = { now: 1000, uid: () => `id${++n}`, random: () => 0.5 };
const room = (): Tables => ({
  ...emptyTables('測試', 'DiceBot'),
  members: { gm: GM, ann: ANN, bob: BOB, eye: EYE },
});
const run = (t: Tables, ...list: [Member, Op][]) =>
  list.reduce((v, [who, op]) => applyOp(v, who, op, ctx), t);
const put = (table: 'pieces' | 'notes' | 'covers' | 'memos' | 'areas', id: string, v = {}): Op => ({
  k: 'put',
  table,
  id,
  v,
});

describe('權限', () => {
  it('觀眾不能動桌面；玩家不能改房間、遮罩、藏起來的東西', () => {
    const t = run(room(), [GM, put('pieces', 'a', { name: '甲' })]);
    expect(() => run(t, [EYE, put('pieces', 'a', { x: 3 })])).toThrow(Refused);
    expect(() => run(t, [ANN, { k: 'meta', id: 'room', v: { name: 'x' } }])).toThrow(Refused);
    expect(() => run(t, [ANN, put('covers', 'c', {})])).toThrow(Refused);
    expect(() => run(t, [ANN, { k: 'role', id: 'ann', role: 'gm' }])).toThrow(Refused);
    expect(
      run(t, [ANN, put('pieces', 'a', { x: 3, hidden: true, locked: true })]).pieces.a,
    ).toMatchObject({
      x: 3,
      hidden: false,
      locked: false,
    });
  });
  it('「玩家可以動所有的棋子」關掉之後只能動自己的；不能把別人的棋子認走', () => {
    let t = run(
      room(),
      [GM, put('pieces', 'a', { owner: 'ann' })],
      [GM, put('pieces', 'n', {})],
      [GM, { k: 'meta', id: 'room', v: { freePieces: false } }],
    );
    expect(() => run(t, [BOB, put('pieces', 'a', { x: 1 })])).toThrow(Refused);
    expect(() => run(t, [BOB, put('pieces', 'n', { x: 1 })])).toThrow(Refused);
    t = run(t, [ANN, put('pieces', 'a', { x: 2, owner: 'bob' })]);
    expect(t.pieces.a).toMatchObject({ x: 2, owner: 'ann' });
  });
  it('送來的數字、文字、圖都夾在範圍裡；不收外部的圖片網址', () => {
    const t = run(room(), [
      ANN,
      put('pieces', 'a', {
        x: 1e9,
        size: -5,
        name: 'x'.repeat(500),
        image: 'https://example.com/a.png',
      }),
    ]);
    expect(t.pieces.a).toMatchObject({ x: 160, size: 0.25, image: '' });
    expect(t.pieces.a!.name).toHaveLength(40);
    expect(run(t, [ANN, put('pieces', '__proto__', {})])).toBe(t);
    expect(run(t, [ANN, { k: 'nope' } as unknown as Op])).toBe(t);
  });
  it('筆記：只給某個人的別人改不了；大家可以改的不能刪', () => {
    const t = run(room(), [ANN, put('memos', 'm', { title: '密', share: ['bob'], free: true })]);
    expect(t.memos.m!.owner).toBe('ann');
    expect(run(t, [BOB, put('memos', 'm', { text: '好' })]).memos.m!.text).toBe('好');
    expect(() => run(t, [BOB, { k: 'del', table: 'memos', id: 'm' }])).toThrow(Refused);
  });
});

describe('先攻、牌組、場景、投票', () => {
  it('先攻大的先，同分比修正；繞一圈加一輪，範圍的剩餘輪數跟著少', () => {
    let t = run(
      room(),
      [GM, put('pieces', 'a', { init: 5 })],
      [GM, put('pieces', 'b', { init: 9, mod: 1 })],
      [GM, put('pieces', 'c', { init: 9, mod: 3 })],
      [GM, put('pieces', 'd', { init: 99, place: 'wait' })],
      [GM, put('areas', 'f', { rounds: 1 })],
      [GM, { k: 'turn', go: 'start' }],
    );
    expect(initOrder(t.pieces).map((p) => p.id)).toEqual(['c', 'b', 'a']);
    expect(t.meta.turn).toMatchObject({ round: 1, who: 'c' });
    t = run(t, [ANN, { k: 'turn', go: 'next' }], [ANN, { k: 'turn', go: 'next' }]);
    expect(t.meta.turn.who).toBe('a');
    t = run(t, [ANN, { k: 'turn', go: 'next' }]);
    expect(t.meta.turn).toMatchObject({ round: 2, who: 'c' });
    expect(t.areas).toEqual({});
    expect(run(t, [ANN, { k: 'turn', go: 'prev' }]).meta.turn).toMatchObject({
      round: 1,
      who: 'a',
    });
  });
  it('抽牌、發牌、出牌、收回來：總張數不變', () => {
    const cards = Array.from({ length: 10 }, (_, i) => `牌${i}`);
    let t = run(
      room(),
      [GM, { k: 'deck', do: 'new', id: 'd', name: '牌', color: '#112233', cards, mix: true }],
      [ANN, { k: 'deck', do: 'draw', id: 'd', count: 2, to: 'hand' }],
      [GM, { k: 'deck', do: 'deal', id: 'd', count: 1 }],
    );
    const hand = (who: string) => Object.values(t.cards).filter((c) => c.hand === who);
    expect([hand('ann').length, hand('bob').length, hand('eye').length, t.decks.d!.left]).toEqual([
      3, 1, 0, 6,
    ]);
    const mine = hand('bob')[0]!;
    expect(() => run(t, [ANN, { k: 'card', id: mine.id, do: 'table', x: 1, y: 1 }])).toThrow(
      Refused,
    );
    t = run(t, [BOB, { k: 'card', id: mine.id, do: 'used' }]);
    expect(t.decks.d!.used).toEqual([mine.text]);
    expect(() => run(t, [ANN, { k: 'deck', do: 'draw', id: 'd', count: 7, to: 'hand' }])).toThrow(
      '抽完',
    );
    t = run(t, [GM, { k: 'deck', do: 'back', id: 'd' }]);
    expect(t.cards).toEqual({});
    expect([...t.decks.d!.pile].sort()).toEqual([...cards].sort());
  });
  it('場景：換回去時棋子回到存的位置，數值照現在的；後來才加的收進待機區', () => {
    let t = run(
      room(),
      [GM, put('pieces', 'a', { x: 1, stats: [{ name: 'HP', now: 10, max: 10 }] })],
      [GM, put('covers', 'c', { x: 2 })],
      [GM, { k: 'scene', do: 'save', id: 's', name: '酒館', pieces: true }],
      [GM, put('pieces', 'a', { x: 9 })],
      [GM, { k: 'stat', id: 'a', name: 'HP', by: -4 }],
      [GM, put('pieces', 'b', {})],
      [GM, { k: 'del', table: 'covers', id: 'c' }],
      [GM, { k: 'meta', id: 'map', v: { cols: 40, image: 'map:snow' } }],
    );
    t = run(t, [GM, { k: 'scene', do: 'load', id: 's' }]);
    expect(t.pieces.a).toMatchObject({ x: 1, stats: [{ now: 6 }] });
    expect(t.pieces.b!.place).toBe('wait');
    expect(t.covers.c!.x).toBe(2);
    expect(t.meta.map).toMatchObject({ cols: 24, image: 'map:meadow' });
  });
  it('投票要兩個以上的選項；觀眾不能投；別人不能結束', () => {
    const t = run(room(), [
      ANN,
      { k: 'vote', do: 'start', question: '進去？', options: ['好', '不要'] },
    ]);
    expect(run(t, [BOB, { k: 'vote', do: 'answer', pick: 1 }]).meta.vote.now!.answers).toEqual({
      bob: 1,
    });
    expect(run(t, [BOB, { k: 'vote', do: 'answer', pick: 9 }]).meta.vote.now!.answers).toEqual({});
    expect(() => run(t, [EYE, { k: 'vote', do: 'answer', pick: 0 }])).toThrow(Refused);
    expect(() => run(t, [BOB, { k: 'vote', do: 'end' }])).toThrow(Refused);
    expect(() => run(t, [ANN, { k: 'vote', do: 'start', question: 'x', options: ['一'] }])).toThrow(
      Refused,
    );
  });
});

describe('誰看得到什麼', () => {
  const secret = () => {
    const t = run(
      room(),
      [GM, put('pieces', 'boss', { name: '魔王', hidden: true })],
      [GM, put('pieces', 'under', { name: '埋伏', x: 5, y: 5 })],
      [
        GM,
        put('pieces', 'shy', {
          name: '商人',
          shy: true,
          note: '其實是龍',
          stats: [{ name: 'HP', now: 8765, max: 8765 }],
        }),
      ],
      [GM, put('covers', 'mask', { name: '藏寶室', x: 4, y: 4, w: 3, h: 3, mask: true })],
      [GM, put('notes', 'back', { text: '兇手是管家', open: false })],
      [GM, put('memos', 'gmonly', { title: '真相', share: ['gm'] })],
      [
        GM,
        {
          k: 'deck',
          do: 'new',
          id: 'd',
          name: '牌',
          color: '#112233',
          cards: ['王牌甲', '王牌乙'],
          mix: false,
        },
      ],
      [ANN, { k: 'deck', do: 'draw', id: 'd', count: 1, to: 'hand' }],
      [GM, { k: 'scene', do: 'save', id: 's', name: '下一幕', pieces: true }],
    );
    const say = {
      at: 1,
      tab: 'main',
      name: 'x',
      color: '#000000',
      image: '',
      spot: 0,
      masked: false,
    };
    const messages: Tables['messages'] = {
      w: {
        ...say,
        id: 'w',
        n: 1,
        by: 'gm',
        text: '只有你知道',
        to: ['ann'],
        dice: null,
        secret: false,
      },
      s: {
        ...say,
        id: 's',
        n: 2,
        by: 'ann',
        text: 'S1D100',
        to: [],
        dice: { text: '結果四十二', outcome: 'plain', faces: [] },
        secret: true,
      },
    };
    return { ...t, messages };
  };
  it('不該看的完全不會送出去', () => {
    const t = secret();
    const bob = JSON.stringify(createLens(BOB).next(t));
    for (const word of [
      '魔王',
      '埋伏',
      '其實是龍',
      '8765',
      '藏寶室',
      '兇手是管家',
      '真相',
      '王牌',
      '只有你知道',
      '結果四十二',
      'S1D100',
      '下一幕',
    ])
      expect(bob, word).not.toContain(word);
    expect(bob).toContain('商人');
    const ann = JSON.stringify(createLens(ANN).next(t));
    for (const word of ['只有你知道', '結果四十二']) expect(ann).toContain(word);
    expect(ann).toMatch(/王牌[甲乙]/);
    const gm = JSON.stringify(createLens(GM).next(t));
    for (const word of ['魔王', '埋伏', '只有你知道', '結果四十二', '下一幕'])
      expect(gm).toContain(word);
    /* 牌堆裡剩什麼，GM 也看不到 */
    expect(createLens(GM).next(t)!.set!.decks!.d).toMatchObject({ pile: [], left: 1 });
  });
  it('打開遮罩、翻開牌子、公開擲骰之後才送；蓋回去會收走', () => {
    let t = secret();
    const lens = createLens(BOB);
    let view = applyDiff(emptyTables('', ''), lens.next(t)!);
    const step = (op: Op, who = GM) => {
      t = run(t, [who, op]);
      const d = lens.next(t);
      if (d) view = applyDiff(view, d);
      return d;
    };
    expect(view.pieces.under).toBeUndefined();
    step(put('covers', 'mask', { open: true }));
    expect(view.pieces.under?.name).toBe('埋伏');
    step(put('covers', 'mask', { open: false }));
    expect(view.pieces.under).toBeUndefined();
    step(put('pieces', 'under', { x: 0, y: 0 }));
    expect(view.pieces.under?.name).toBe('埋伏');
    step(put('notes', 'back', { open: true }));
    expect(view.notes.back!.text).toBe('兇手是管家');
    step({ k: 'show', id: 's' }, ANN);
    expect(view.messages.s!.dice!.text).toBe('結果四十二');
    /* 看不到的東西改了，不會有任何動靜 */
    expect(step(put('pieces', 'boss', { x: 7 }))).toBeNull();
  });
});

const rolled = (text: string, more: Partial<Roll> = {}): Roll => ({
  text,
  outcome: 'plain',
  secret: false,
  dice: [],
  ...more,
});
describe('說話', () => {
  const dice = {
    roll: async (_: string, c: string) =>
      /^S?\d*D\d+/i.test(c) ? rolled(`(${c}) ＞ 4`, { secret: c.startsWith('S') }) : null,
    table: async () => '寶箱(3) ＞ 藥水',
  };
  const t = {
    ...run(room(), [
      GM,
      put('pieces', 'k', {
        name: '騎士',
        owner: 'ann',
        params: [
          { name: '劍', value: '{力}+1' },
          { name: '力', value: '6' },
        ],
        stats: [{ name: 'HP', now: 10, max: 12 }],
        faces: [{ label: '怒', image: `a:${'a'.repeat(16)}` }],
      }),
    ]),
    dice: { x: { id: 'x', name: '寶箱', cmd: '寶箱', text: '' } },
  };
  const say = (text: string, who = ANN, piece = 'k') =>
    speak(t, who, { tab: 'main', piece, text, to: [] }, dice);
  it('換掉 {名稱}、結尾的 @差分、改數值、自訂表、祕密擲骰', async () => {
    expect(fillValues('2D6+{劍} HP{HP}/{HP上限} {沒有}', t.pieces.k!)).toBe(
      '2D6+6+1 HP10/12 {沒有}',
    );
    expect(readFace('納命來 @怒', t.pieces.k!)).toEqual({ text: '納命來', face: '怒' });
    expect(readFace('寄到 a@b', t.pieces.k!)).toEqual({ text: '寄到 a@b', face: null });
    expect(readStatChange(':HP-3')).toEqual({ name: 'HP', sign: '-', amount: '3' });
    expect((await say(':HP-3'))!.stat).toMatchObject({ name: 'HP', to: 7 });
    expect((await say(':HP-1D6'))!.stat).toMatchObject({ to: 6 });
    expect((await say(':HP=12'))!.stat).toMatchObject({ to: 12 });
    expect((await say('寶箱'))!.message.dice!.text).toBe('寶箱(3) ＞ 藥水');
    expect((await say('S1D6'))!.message.secret).toBe(true);
    expect((await say('大家好'))!.message.dice).toBeNull();
    expect(looksLikeDice('https://example.com/2D6')).toBe(false);
  });
  it('不能用別人的棋子說話', async () => {
    expect((await say('嘿', BOB))!.message.name).toBe('bob');
    expect((await say('嘿', GM))!.message.name).toBe('騎士');
  });
});

/* ---------- 開房與加入 ---------- */

const settle = () => new Promise((r) => setTimeout(r, 15));
/** 假的連線：訊息轉成 JSON 再送，和真的一樣只有資料過得去 */
function wire() {
  let host!: LinkHandlers;
  const guests = new Map<string, LinkHandlers>();
  const copy = (v: unknown) => JSON.parse(JSON.stringify(v)) as unknown;
  let count = 0;
  return {
    open: (_: string, on: LinkHandlers): HostLink => {
      host = on;
      return {
        roomId: Promise.resolve('room'),
        send: (id, m) => void setTimeout(() => guests.get(id)?.onMessage('host', copy(m)), 0),
        sendBytes: async (id, name, bytes) => guests.get(id)?.onBytes('host', name, bytes),
        drop: (id) => {
          guests.get(id)?.onGone('host');
          guests.delete(id);
        },
        close: () => {},
      } as HostLink;
    },
    enter:
      (identity: string) =>
      (_: string, _seat: number, on: LinkHandlers): Link => {
        const id = `p${++count}`;
        guests.set(id, on);
        setTimeout(() => {
          host.onPeer({ id, identity, via: 'tab' });
          on.onPeer({ id: 'host', identity: 'host', via: 'tab' });
        }, 0);
        return {
          send: (_to, m) => host.onMessage(id, copy(m)),
          sendBytes: async (_to, name, bytes) => host.onBytes(id, name, bytes),
          drop: () => {},
          close: () => {
            guests.delete(id);
            host.onGone(id);
          },
        } as Link;
      },
  };
}
function files() {
  const all = new Map<string, Blob>();
  return {
    all,
    get: async (id: string) => all.get(id),
    put: async (id: string, b: Blob) => all.set(id, b),
  };
}
function start(tables = room(), over: Partial<SavedRoom> = {}) {
  tables.members = {};
  const net = wire();
  const saved: SavedRoom = {
    v: 1,
    base: 'abcdefabcdef',
    seats: {},
    lock: '',
    tables,
    at: 0,
    ...over,
  };
  const store = files();
  const refused: string[] = [];
  const host = new Host(
    saved,
    { name: '主持', color: '#112233' },
    {
      files: store,
      open: net.open,
      dice: {
        roll: async (_, c) =>
          /D/.test(c) ? rolled(`${c} ＞ 5`, { dice: [{ sides: 6, value: 5 }] }) : null,
        table: async () => null,
      },
    },
    {
      onTables: () => {},
      onFx: () => {},
      onSave: () => {},
      onAsset: () => {},
      onRefused: (w) => refused.push(w),
    },
  );
  const join = async (
    identity: string,
    hello: Partial<{ name: string; role: 'player' | 'watch'; pass: string }> = {},
  ) => {
    const seen = {
      me: '',
      t: emptyTables('', ''),
      no: [] as string[],
      err: [] as string[],
      fx: [] as Fx[],
      lost: 0,
    };
    const own = files();
    const guest = new Guest(
      'room',
      0,
      own,
      {
        onDoor: () => {},
        onIn: (me, t) => Object.assign(seen, { me, t }),
        onTables: (t) => Object.assign(seen, { t }),
        onNo: (w) => seen.no.push(w),
        onFx: (f) => seen.fx.push(f),
        onError: (e) => seen.err.push(e),
        onAsset: () => {},
        onLost: () => seen.lost++,
        onBlocked: () => {},
      },
      net.enter(identity),
    );
    guest.enter({ name: identity, color: '#445566', role: 'player', pass: '', ...hello });
    /* 密碼的雜湊在背景算，機器忙的時候會慢：等到真的有回音，不要猜時間 */
    await vi.waitFor(() => expect(seen.me !== '' || seen.no.length > 0).toBe(true));
    await settle();
    return { guest, seen, files: own };
  };
  return { host, join, store, refused, saved };
}
describe('開房與加入', () => {
  it('進房、互相看得到動作；離開後再進來是同一個人', async () => {
    const { host, join } = start();
    const a = await join('甲');
    const b = await join('乙');
    expect(
      Object.values(a.seen.t.members)
        .map((m) => m.name)
        .sort(),
    ).toEqual(['主持', '乙', '甲'].sort());
    a.guest.send(put('pieces', 'k', { name: '騎士', x: 3 }));
    await settle();
    expect(b.seen.t.pieces.k).toMatchObject({ name: '騎士', x: 3 });
    b.guest.send({ k: 'meta', id: 'room', v: { name: '我的' } });
    await settle();
    expect(b.seen.err).toHaveLength(1);
    expect(host.now.meta.room.name).toBe('測試');
    const was = a.seen.me;
    a.guest.close();
    await settle();
    expect(b.seen.t.members[was]!.online).toBe(false);
    expect((await join('甲')).seen.me).toBe(was);
  });
  it('擲骰在開房的那邊擲；密語只到對方；祕密擲骰別人只看到有擲', async () => {
    const { join } = start();
    const a = await join('甲');
    const b = await join('乙');
    const c = await join('丙');
    a.guest.speak({ tab: 'main', piece: '', text: '1D6', to: [] });
    a.guest.speak({ tab: 'main', piece: '', text: '嘘', to: [b.seen.me] });
    await settle();
    const texts = (g: typeof a) => Object.values(g.seen.t.messages).map((m) => m.text);
    expect(Object.values(c.seen.t.messages).find((m) => m.dice)?.dice?.text).toBe('1D6 ＞ 5');
    expect(c.seen.fx).toContainEqual(
      expect.objectContaining({ t: 'dice', faces: [{ sides: 6, value: 5 }] }),
    );
    expect(texts(b)).toContain('嘘');
    expect(texts(c)).not.toContain('嘘');
  });
  it('密碼、觀眾、踢人、換身分', async () => {
    const { host, join } = start();
    await host.setLock('1234');
    expect((await join('丁', { pass: '9' })).seen.no).toEqual(['pass']);
    const a = await join('甲', { pass: '1234' });
    expect(a.seen.me).not.toBe('');
    const w = await join('觀', { pass: '1234', role: 'watch' });
    w.guest.speak({ tab: 'main', piece: '', text: '我說', to: [] });
    w.guest.send(put('pieces', 'z', {}));
    await settle();
    expect(host.now.pieces.z).toBeUndefined();
    expect(Object.values(host.now.messages).some((m) => m.text === '我說')).toBe(false);
    host.send(put('pieces', 'boss', { name: '魔王', hidden: true }));
    await settle();
    expect(a.seen.t.pieces.boss).toBeUndefined();
    host.send({ k: 'role', id: a.seen.me, role: 'gm' });
    await settle();
    expect(a.seen.t.pieces.boss?.name).toBe('魔王');
    host.send({ k: 'forget', id: a.seen.me });
    await settle();
    expect(a.seen.no).toEqual(['kicked']);
    expect((await join('甲', { pass: '1234' })).seen.no).toEqual(['kicked']);
    /* 關掉再開同一間房間還是進不來；讓對方回來之後就可以 */
    const { room: kept } = host.snapshot();
    const again = start({ ...kept.tables }, { seats: kept.seats, banned: kept.banned });
    expect((await again.join('甲')).seen.no).toEqual(['kicked']);
    expect(again.host.outside).toBe(1);
    again.host.forgive();
    expect((await again.join('甲')).seen.me).not.toBe('');
    expect(again.host.snapshot().room.banned).toEqual([]);
  });
  it('回到上一步：桌面退回去，聊天留著', async () => {
    const { host } = start();
    host.send(put('pieces', 'k', { x: 1 }));
    host.send(put('pieces', 'k', { x: 5 }));
    host.speak({ tab: 'main', piece: '', text: '走了', to: [] });
    await settle();
    host.undo();
    expect(host.now.pieces.k!.x).toBe(1);
    expect(Object.values(host.now.messages).some((m) => m.text === '走了')).toBe(true);
  });
});

describe('存檔與小計算', () => {
  it('壞掉的房間檔不會讓畫面當掉', () => {
    expect(readTables(null)).toBeNull();
    const t = readTables({
      meta: { map: { cols: 'x' } },
      pieces: { a: { x: 'NaN' }, 'bad id': {} },
      messages: { m: 3 },
    })!;
    expect(t.meta.map.cols).toBe(24);
    expect(Object.keys(t.pieces)).toEqual(['a']);
    expect(t.tabs.main).toBeTruthy();
    const full = run(
      room(),
      [GM, put('pieces', 'a', { image: `a:${'b'.repeat(16)}` })],
      [GM, { k: 'scene', do: 'save', id: 's', name: 'x', pieces: true }],
    );
    expect(readTables(JSON.parse(JSON.stringify(full)))!.pieces).toEqual(full.pieces);
    expect(usedAssets({ ...full, pieces: {} })).toEqual(['b'.repeat(16)]);
  });
  it('範圍蓋到的格子', () => {
    const a = readRow('areas', 'a', { shape: 'cone', size: 4, rot: 90 });
    expect([inside(a, 0, 3), inside(a, 0, -3), inside(a, 3, 0)]).toEqual([true, false, false]);
    expect(inside({ ...a, shape: 'diamond', size: 2 }, 1.5, 1)).toBe(false);
    expect(inside({ ...a, shape: 'line', wide: 1, size: 5, rot: 0 }, 4, 0.4)).toBe(true);
  });
  it('立體骰子：滾出來朝上的一定是擲到的數字；百分骰拆成十位和個位', () => {
    expect(toRolling([{ sides: 100, value: 47 }]).map((r) => r.label)).toEqual(['40', '7']);
    expect(toRolling([{ sides: 100, value: 100 }]).map((r) => r.label)).toEqual(['00', '0']);
    expect(toRolling([{ sides: 7, value: 3 }])).toEqual([]);
    for (const sides of [4, 6, 8, 10, 12, 20] as const) {
      const { tracks, steps } = simulate([{ sides, value: 2 }], { x: 6, z: 4 }, () => 0.37);
      const labels = labelsFor(sides, tracks[0]!.top, 2);
      expect(labels[tracks[0]!.top]).toBe(2);
      expect([...labels].sort((x, y) => x - y)).toEqual(
        Array.from({ length: sides }, (_, i) => i + 1),
      );
      /* 真的停下來了，不是滾到一半就切斷 */
      const p = tracks[0]!.p;
      expect(Math.abs(p[(steps - 1) * 3]! - p[(steps - 5) * 3]!), `D${sides}`).toBeLessThan(0.05);
    }
  });
});
