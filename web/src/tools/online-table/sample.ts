/** 範例房間：打開就看得到每樣東西長什麼樣子（角色與文字都是自己寫的） */
import { emptyTables, readRow, type Tables } from './model';

export function sampleTables(name: string, system: string): Tables {
  const t = emptyTables(name, system);
  Object.assign(t.meta.map, { image: 'map:dungeon', cols: 22, rows: 14 });
  const piece = (id: string, v: Record<string, unknown>) => {
    t.pieces[id] = readRow('pieces', id, v);
  };
  const stats = (hp: number, mp: number) => [
    { name: 'HP', now: hp, max: hp },
    { name: 'MP', now: mp, max: mp },
  ];
  piece('knight', {
    name: '艾琳',
    color: '#3b82c4',
    x: 5,
    y: 6,
    z: 1,
    init: 14,
    mod: 2,
    stats: stats(24, 6),
    spot: 2,
    params: [{ name: '劍術', value: '6' }],
    palette: '2D6+{劍術} 揮劍\n1D8+3 傷害\n:HP-1D6\n要上了！',
  });
  piece('mage', {
    name: '席洛',
    color: '#7a55c4',
    x: 4,
    y: 8,
    z: 2,
    init: 11,
    mod: 1,
    stats: stats(14, 20),
    spot: 4,
    params: [{ name: '奧術', value: '7' }],
    palette: '2D6+{奧術} 施法\n3D6 火球傷害\n:MP-3',
  });
  piece('scout', {
    name: '波可',
    color: '#3b9c5a',
    x: 7,
    y: 9,
    z: 3,
    init: 17,
    mod: 3,
    stats: stats(17, 8),
    spot: 6,
  });
  piece('slime1', {
    name: '史萊姆 1',
    color: '#c4473b',
    x: 14,
    y: 5,
    z: 4,
    init: 6,
    stats: stats(8, 0).slice(0, 1),
    spot: 11,
  });
  piece('slime2', {
    name: '史萊姆 2',
    color: '#c4473b',
    x: 15,
    y: 7,
    z: 5,
    init: 6,
    stats: stats(8, 0).slice(0, 1),
    marks: ['中毒'],
    spot: 11,
  });
  piece('boss', {
    name: '石像巨人',
    color: '#5d6673',
    x: 18,
    y: 5,
    z: 6,
    size: 2,
    init: 3,
    stats: stats(60, 0).slice(0, 1),
    hidden: true,
    spot: 10,
  });
  t.areas.fire = readRow('areas', 'fire', {
    name: '火球術',
    shape: 'circle',
    x: 15,
    y: 6.5,
    size: 2,
    rounds: 2,
  });
  t.notes.sign = readRow('notes', 'sign', {
    text: '「別吵醒守衛。」\n牆上刻著這句話',
    x: 9,
    y: 2,
    w: 3.5,
    h: 2,
  });
  t.covers.room = readRow('covers', 'room', {
    name: '最後的房間',
    x: 17,
    y: 2,
    w: 5,
    h: 8,
    mask: true,
  });
  t.covers.box = readRow('covers', 'box', {
    name: '木箱',
    x: 9,
    y: 11,
    w: 2,
    h: 1,
    tall: 1,
    mask: false,
    color: '#8b6b45',
  });
  t.memos.clue = readRow('memos', 'clue', {
    title: '目前的線索',
    text: '・守衛怕光\n・鑰匙在石像的手裡',
    share: ['all'],
    free: true,
  });
  t.memos.gm = readRow('memos', 'gm', {
    title: 'GM 的備忘',
    text: '石像巨人藏在遮罩底下。玩家走近時，對遮罩按右鍵 →「打開」，再對巨人按右鍵 →「給玩家看」。',
    share: ['gm'],
  });
  t.dice.loot = readRow('dice', 'loot', {
    name: '寶箱',
    cmd: '寶箱',
    text: '寶箱\n1D6\n1:空的\n2:10 枚銀幣\n3:治療藥水\n4:一把生鏽的鑰匙\n5:發光的寶石\n6:會咬人的寶箱！',
  });
  t.cutins.crit = readRow('cutins', 'crit', {
    name: '大成功',
    text: '大 成 功 ！',
    seconds: 2.5,
    spot: 'full',
    cue: '大成功！',
  });
  return t;
}
