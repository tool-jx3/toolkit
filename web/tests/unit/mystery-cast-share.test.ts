/**
 * 謀殺之謎配役的填寫連結與回覆碼（share.ts）與資料的整理（model.ts）：
 * - 填寫連結的往返；只有公開的資訊（GM 備註、必選、玩家與希望不在裡面）；壞掉、太長、版本不對、被改過的內容；
 * - 回覆碼的往返；沒有底線（Discord 的斜體）；夾在聊天文字裡、一次好幾個、讀不出來的；解壓縮炸彈；
 * - 貼上回覆碼：新加、依填寫者更新、依名字更新、沒有變動、別份配役、角色已經刪掉、玩家滿了；
 * - 存檔與專案檔的整理：id、字數、重複的鎖定、不存在的角色。
 */
import { deflateSync, strToU8 } from 'fflate';
import { describe, expect, it } from 'vitest';
import { encodeShareHash, readShareHash, toBase64Url } from '@/core/share';
import { type CastData, normalizeData, PLAYER_MAX } from '@/tools/mystery-cast/model';
import {
  decodeReplyBody,
  encodeForm,
  encodeReply,
  FORM_KEY,
  FORM_MAX_LENGTH,
  formOf,
  formUrl,
  mergeReplies,
  REPLY_PREFIX,
  type ReplyData,
  readForm,
  repliesInText,
} from '@/tools/mystery-cast/share';

function sample(): CastData {
  return normalizeData({
    title: '霧雨山莊',
    formNote: '週五前回覆',
    formId: 'form01',
    method: 'optimal',
    seed: 'abc',
    roles: [
      {
        id: 'r1',
        name: '管家',
        intro: '三十年',
        gender: 'male',
        difficulty: 'normal',
        required: true,
        note: '祕密',
      },
      { id: 'r2', name: '女主人', intro: '', gender: 'female', difficulty: 'hard', note: '犯人' },
      { id: 'r3', name: '記者', intro: '筆記本', gender: 'any', difficulty: 'easy' },
    ],
    players: [
      { id: 'p1', name: '小林', prefs: ['r3', 'r1'], ng: ['r2'] },
      { id: 'p2', name: 'Ana', prefs: [], ng: [], lock: 'r2' },
    ],
  });
}

const reply = (over: Partial<ReplyData> = {}): ReplyData => ({
  formId: 'form01',
  replyId: 'rid12345',
  name: '阿哲',
  prefs: ['r1', 'r3'],
  ng: ['r2'],
  message: '都可以',
  ...over,
});

describe('填寫連結', () => {
  it('往返：劇本名、說明、角色的公開資訊', () => {
    const d = sample();
    const f = readForm(encodeForm(formOf(d)));
    expect(f).toEqual({
      formId: 'form01',
      title: '霧雨山莊',
      note: '週五前回覆',
      roles: [
        { id: 'r1', name: '管家', intro: '三十年', gender: 'male', difficulty: 'normal' },
        { id: 'r2', name: '女主人', intro: '', gender: 'female', difficulty: 'hard' },
        { id: 'r3', name: '記者', intro: '筆記本', gender: 'any', difficulty: 'easy' },
      ],
    });
    const url = formUrl(formOf(d), 'https://example.com/next/mystery-cast/?x=1#old');
    expect(url.startsWith('https://example.com/next/mystery-cast/?x=1#f=')).toBe(true);
  });

  it('連結裡沒有 GM 備註、必選、玩家的名字與希望', () => {
    const raw = JSON.stringify(
      readShareHash(encodeForm(formOf(sample())), { version: 1, key: FORM_KEY }),
    );
    for (const secret of ['祕密', '犯人', '小林', 'Ana', 'required', 'p1', 'abc'])
      expect(raw).not.toContain(secret);
  });

  it('沒有 #f：none；壞掉、太長、版本不對、沒有角色、識別碼不對：broken', () => {
    expect(readForm('')).toBe('none');
    expect(readForm('#s=abc')).toBe('none');
    expect(readForm('#f=@@@')).toBe('broken');
    expect(readForm(`#f=${'A'.repeat(FORM_MAX_LENGTH)}`)).toBe('broken');
    expect(
      readForm(encodeShareHash({ i: 'form01', r: [{ i: 'a', n: 'x' }] }, { version: 2, key: 'f' })),
    ).toBe('broken');
    expect(readForm(encodeShareHash({ i: 'form01', r: [] }, { version: 1, key: 'f' }))).toBe(
      'broken',
    );
    expect(
      readForm(encodeShareHash({ i: 'BAD!', r: [{ i: 'a' }] }, { version: 1, key: 'f' })),
    ).toBe('broken');
  });

  it('被改過的內容照樣整理：字數截斷、換行拿掉、id 不對或重複的角色丟掉、未知的選項換成未填、最多 30 個', () => {
    const roles = [
      { i: 'a', n: `${'長'.repeat(50)}\n第二行`, d: 7, g: 'robot', l: 'easy' },
      { i: 'a', n: '重複' },
      { i: 'B C', n: '壞的 id' },
      ...Array.from({ length: 40 }, (_, k) => ({ i: `x${k}`, n: `角色${k}` })),
    ];
    const f = readForm(
      encodeShareHash({ i: 'form01', t: 5, m: 'a\nb', r: roles }, { version: 1, key: 'f' }),
    );
    if (typeof f !== 'object') throw new Error('應該讀得出來');
    expect(f.title).toBe('');
    expect(f.note).toBe('a\nb');
    expect(f.roles[0]).toEqual({
      id: 'a',
      name: '長'.repeat(30),
      intro: '',
      gender: '',
      difficulty: 'easy',
    });
    expect(f.roles.map((r) => r.id)).not.toContain('B C');
    expect(f.roles.filter((r) => r.id === 'a')).toHaveLength(1);
    expect(f.roles.length).toBeLessThanOrEqual(30);
  });

  it('解開後很大的連結當成讀不出來（解壓縮炸彈）', () => {
    const json = JSON.stringify({
      v: 1,
      d: { i: 'form01', r: [{ i: 'a', n: 'x'.repeat(200_000) }] },
    });
    const hash = `#f=${toBase64Url(deflateSync(strToU8(json), { level: 9 }))}`;
    expect(hash.length).toBeLessThan(FORM_MAX_LENGTH);
    expect(readForm(hash)).toBe('broken');
  });
});

describe('回覆碼', () => {
  it('往返；前綴 MCR1-；沒有底線（Discord 會當成斜體）', () => {
    for (let k = 0; k < 200; k++) {
      const r = reply({
        name: `玩家_${k}`,
        message: `~~${k}~~ __${'x'.repeat(k % 150)}__`,
        replyId: `rid${String(k).padStart(5, '0')}`,
      });
      const code = encodeReply(r);
      expect(code.startsWith(REPLY_PREFIX)).toBe(true);
      expect(code).not.toContain('_');
      expect(code).toMatch(/^MCR1-[A-Za-z0-9.-]+$/);
      expect(decodeReplyBody(code.slice(REPLY_PREFIX.length))).toEqual(r);
    }
  });

  it('夾在聊天文字裡、反引號包著、一次好幾個；讀不出來的另外算', () => {
    const a = encodeReply(reply({ name: 'A', replyId: 'aaaa1111' }));
    const b = encodeReply(reply({ name: 'B', replyId: 'bbbb2222' }));
    const text = `小林：我填好了\n回覆碼：\`${a}\`\n\n阿哲：${b}。謝謝\nMCR1-broken!!`;
    const r = repliesInText(text);
    expect(r.found).toBe(3);
    expect(r.replies.map((x) => x.name)).toEqual(['A', 'B']);
    expect(r.broken).toBe(1);
  });

  it('被改過的回覆照樣整理：同一個角色在希望與不想要裡時算希望、id 不對的丟掉、字數截斷', () => {
    const hash = encodeShareHash(
      {
        f: 'form01',
        p: 'x',
        n: `  ${'名'.repeat(40)} `,
        r: ['r1', 'r1', 'BAD', 5],
        x: ['r1', 'r2'],
        m: 'a\n'.repeat(20),
      },
      { version: 1, key: 'r' },
    );
    const r = decodeReplyBody(hash.slice(3).replace(/_/g, '.'));
    expect(r).toEqual({
      formId: 'form01',
      replyId: '',
      name: '名'.repeat(30),
      prefs: ['r1'],
      ng: ['r2'],
      message: 'a\na\na\na\na\na',
    });
  });

  it('解開後很大的回覆碼讀不出來', () => {
    const json = JSON.stringify({ v: 1, d: { f: 'form01', n: 'x', m: 'y'.repeat(100_000) } });
    const body = toBase64Url(deflateSync(strToU8(json), { level: 9 })).replace(/_/g, '.');
    expect(body.length).toBeLessThan(4000);
    expect(decodeReplyBody(body)).toBe(null);
    expect(decodeReplyBody('')).toBe(null);
    expect(decodeReplyBody('a'.repeat(5000))).toBe(null);
  });
});

describe('貼上回覆碼', () => {
  it('新加；再貼一次同一位（同一個填寫者）更新，換了名字也一樣；內容一樣時沒有變動', () => {
    const d = sample();
    const a = mergeReplies(d, [reply()]);
    expect(a.added).toEqual(['阿哲']);
    const p = a.data.players[2];
    expect(p).toMatchObject({
      name: '阿哲',
      prefs: ['r1', 'r3'],
      ng: ['r2'],
      message: '都可以',
      replyId: 'rid12345',
      lock: null,
    });
    const b = mergeReplies(a.data, [reply({ name: '阿哲哲', prefs: ['r3'] })]);
    expect(b.updated).toEqual(['阿哲哲']);
    expect(b.data.players).toHaveLength(3);
    expect(b.data.players[2]).toMatchObject({ id: p.id, name: '阿哲哲', prefs: ['r3'] });
    const c = mergeReplies(b.data, [reply({ name: '阿哲哲', prefs: ['r3'] })]);
    expect(c.unchanged).toEqual(['阿哲哲']);
    expect(c.data).toBe(b.data);
  });

  it('GM 先加好的同名玩家（全形、大小寫不同也算）：更新那一位，鎖定照舊', () => {
    const d = sample();
    const r = mergeReplies(d, [reply({ name: 'ａｎａ', replyId: 'zzzz9999' })]);
    expect(r.updated).toEqual(['ａｎａ']);
    expect(r.data.players).toHaveLength(2);
    expect(r.data.players[1]).toMatchObject({
      id: 'p2',
      lock: 'r2',
      replyId: 'zzzz9999',
      prefs: ['r1', 'r3'],
    });
  });

  it('別份配役的回覆不讀；已經刪掉的角色略過；玩家滿了加不進去', () => {
    const d = sample();
    const r = mergeReplies(d, [
      reply({ formId: 'other1' }),
      reply({ prefs: ['r1', 'gone'], ng: ['old'] }),
    ]);
    expect(r.otherForm).toBe(1);
    expect(r.droppedRoles).toBe(2);
    expect(r.data.players[2].prefs).toEqual(['r1']);
    const full = normalizeData({
      ...d,
      players: Array.from({ length: PLAYER_MAX }, (_, i) => ({ id: `q${i}`, name: `Q${i}` })),
    });
    const f = mergeReplies(full, [reply({ name: '新人' })]);
    expect(f.full).toEqual(['新人']);
    expect(f.data.players).toHaveLength(PLAYER_MAX);
  });
});

describe('資料的整理（存檔、專案檔）', () => {
  it('看不懂的東西用預設值；id 重複或不合格時換新的；希望與不想要只留存在的角色', () => {
    const d = normalizeData({
      title: 123,
      roles: [{ id: 'a', name: 'A' }, { id: 'a', name: 'A2' }, { id: '大寫', name: 'B' }, null],
      players: [
        { id: 'p', name: 'x', prefs: ['a', 'zz', 'a'], ng: ['a', 'zz'], lock: 'a' },
        { id: 'p', name: 'y', lock: 'a' },
      ],
      method: 'magic',
    });
    expect(d.title).toBe('');
    expect(d.method).toBe('optimal');
    expect(d.roles).toHaveLength(4);
    expect(new Set(d.roles.map((r) => r.id)).size).toBe(4);
    expect(d.roles[0].id).toBe('a');
    expect(d.roles.every((r) => /^[a-z0-9]+$/.test(r.id))).toBe(true);
    expect(d.players[0]).toMatchObject({ prefs: ['a'], ng: [], lock: 'a' });
    expect(d.players[1].id).not.toBe('p');
    /* 同一個角色只能鎖給一位 */
    expect(d.players[1].lock).toBe(null);
    expect(d.formId).toMatch(/^[a-z0-9]{6}$/);
  });

  it('種子：空白（或只有空白）時補一個新的 6 字種子；有寫的照舊（去頭尾空白）', () => {
    for (const seed of [undefined, '', '   ', 5]) {
      expect(normalizeData({ seed }).seed).toMatch(/^[a-z2-9]{6}$/);
    }
    expect(normalizeData({ seed: '  abc ' }).seed).toBe('abc');
  });

  it('上限：角色 30、玩家 30、字數', () => {
    const d = normalizeData({
      title: 't'.repeat(100),
      roles: Array.from({ length: 40 }, (_, i) => ({
        id: `r${i}`,
        name: 'n'.repeat(50),
        intro: 'i'.repeat(200),
      })),
      players: Array.from({ length: 40 }, (_, i) => ({
        id: `p${i}`,
        name: 'p'.repeat(50),
        message: 'm'.repeat(300),
      })),
    });
    expect(d.title).toHaveLength(60);
    expect(d.roles).toHaveLength(30);
    expect(d.players).toHaveLength(30);
    expect(d.roles[0].name).toHaveLength(30);
    expect(d.roles[0].intro).toHaveLength(120);
    expect(d.players[0].message).toHaveLength(200);
  });
});
