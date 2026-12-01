/**
 * 夕色染空角色卡的操作與復原（規格 F05、F20～F26、F33～F35、F50～F54）：±1 與直接修改的紀錄、使用特技、
 * 加強緣分（花費夢、兩邊一起改、花費 0 也記）、夢的分配（一次給予、一步復原）、全員幕間結算、新的場次、刪角色。
 */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  addCharacter,
  bump,
  clock,
  companions,
  deleteCharacter,
  finishResourceEdit,
  getCurrent,
  givePending,
  linkTo,
  replaceTable,
  selectCharacter,
  setBond,
  setPending,
  setResourceLive,
  setTightScope,
  settleAll,
  spendPower,
  startNewSession,
  upgradeConnection,
} from '@/tools/yuyake-sheet/actions';
import { exampleTable } from '@/tools/yuyake-sheet/example';
import { initialData } from '@/tools/yuyake-sheet/model';
import { useTable, useView } from '@/tools/yuyake-sheet/store';

const undo = () => useTable.temporal.getState().undo();
const data = () => useTable.getState().data;

beforeEach(() => {
  clock.now = () => new Date('2026-12-01T12:00:00.000Z');
  useTable.getState().replace(initialData());
  useTable.temporal.getState().clear();
  useView.getState().patch({ currentId: data().characters[0].id, pending: {} });
});

describe('點數', () => {
  it('±1 各一步復原；0 以下不減', () => {
    expect(bump('dreams', 1)).toBe(1);
    expect(bump('dreams', 1)).toBe(1);
    expect(getCurrent().resources.dreams).toBe(2);
    undo();
    expect(getCurrent().resources.dreams).toBe(1);
    expect(bump('wonder', -1)).toBe(0);
    expect(getCurrent().log.map((e) => [e.resource, e.delta, e.reason])).toEqual([
      ['dreams', 1, ''],
    ]);
  });

  it('直接修改：打字中不記，離開時記一筆（從開始的值到最後的值）', () => {
    useTable.beginGesture();
    setResourceLive('wonder', 1);
    setResourceLive('wonder', 12);
    finishResourceEdit('wonder', 0);
    useTable.endGesture();
    expect(getCurrent().resources.wonder).toBe(12);
    expect(getCurrent().log).toEqual([
      expect.objectContaining({ resource: 'wonder', delta: 12, after: 12, reason: '直接修改' }),
    ]);
    undo();
    expect(getCurrent().resources.wonder).toBe(0);
    expect(getCurrent().log).toEqual([]);
  });

  it('使用特技：奇妙不夠時不做事', () => {
    expect(spendPower('飛', 3)).toBe(false);
    bump('wonder', 5);
    expect(spendPower('飛', 3)).toBe(true);
    expect(getCurrent().resources.wonder).toBe(2);
    expect(getCurrent().log.at(-1)).toMatchObject({ delta: -3, reason: '使用《飛》' });
    expect(spendPower('  ', 2)).toBe(true);
    expect(getCurrent().log.at(-1)?.reason).toBe('使用《特技》');
  });
});

describe('緣分', () => {
  beforeEach(() => {
    replaceTable(exampleTable());
    useTable.temporal.getState().clear();
  });

  it('加強：花費夢、深度提升、連結的對方那一面跟著改、記一筆；夢不夠時不做事', () => {
    const [a, b] = data().characters;
    selectCharacter(a.id);
    const ab = a.connections[1];
    expect(upgradeConnection(ab.id, 4, 99, '小紅')).toBe(false);
    expect(upgradeConnection(ab.id, 3, 3, '小紅')).toBe(true);
    const [a2, b2] = data().characters;
    expect(a2.resources.dreams).toBe(0);
    expect(a2.connections[1].mine.depth).toBe(3);
    expect(b2.connections[1].theirs.depth).toBe(3);
    expect(a2.log.at(-1)).toMatchObject({
      resource: 'dreams',
      delta: -3,
      after: 0,
      reason: '加強緣分：小紅 深度 2→3',
    });
    /* 花費 0（第一次邂逅）也記一筆 */
    expect(upgradeConnection(ab.id, 4, 0, '小紅')).toBe(true);
    expect(data().characters[0].log.at(-1)).toMatchObject({
      delta: 0,
      reason: '加強緣分：小紅 深度 3→4',
    });
    /* 一步復原 */
    undo();
    expect(data().characters[0].connections[1].mine.depth).toBe(3);
    expect(data().characters[1].connections[1].theirs.depth).toBe(3);
    expect(b.connections[1].theirs.depth).toBe(2);
  });

  it('改深度與內容：兩邊一起改；取消連結後各自獨立', () => {
    const [a] = data().characters;
    selectCharacter(a.id);
    const ab = a.connections[1];
    setBond(ab.id, 'theirs', { depth: 5, content: '愛情' });
    expect(data().characters[1].connections[1].mine).toEqual({ content: '愛情', depth: 5 });
    linkTo(ab.id, null);
    setBond(ab.id, 'mine', { depth: 1 });
    expect(data().characters[1].connections[1].theirs.depth).toBe(2);
    expect(data().characters[1].connections[1].targetId).toBeNull();
  });

  it('刪角色：別人的緣分變成沒有連結；夢的分配的數量也拿掉', () => {
    const [a, b] = data().characters;
    setPending(b.id, 2);
    deleteCharacter(b.id);
    expect(data().characters).toHaveLength(1);
    expect(data().characters[0].connections[1]).toMatchObject({ targetId: null, name: '小紅' });
    expect(useView.getState().data.pending).toEqual({});
    expect(getCurrent().id).toBe(a.id);
    /* 只剩一個時不能刪 */
    deleteCharacter(a.id);
    expect(data().characters).toHaveLength(1);
  });
});

describe('這一桌', () => {
  it('夢的分配：記下的數量一次給予（一步復原），給完歸零；不參加的角色不給', () => {
    addCharacter();
    addCharacter();
    const [a, b, c] = data().characters;
    useTable.getState().update((d) => {
      d.characters[2].dreamShare = false;
    });
    setPending(a.id, 2);
    setPending(b.id, 3);
    setPending(c.id, 4);
    setPending(b.id, -1);
    setPending(b.id, 1);
    expect(useView.getState().data.pending).toEqual({ [a.id]: 2, [b.id]: 1, [c.id]: 4 });
    expect(givePending()).toEqual([2, 3]);
    expect(data().characters.map((x) => x.resources.dreams)).toEqual([2, 1, 0]);
    expect(useView.getState().data.pending).toEqual({});
    expect(givePending()).toEqual([0, 0]);
    undo();
    expect(data().characters.map((x) => x.resources.dreams)).toEqual([0, 0, 0]);
  });

  it('緊密的緣分算哪些：一步復原；結算跟著設定', () => {
    useTable.getState().update((d) => {
      const town = d.characters[0].connections[0];
      town.mine.depth = 5;
      town.theirs.depth = 5;
    });
    setTightScope('all');
    expect(data().rules.tightScope).toBe('all');
    expect(settleAll()).toBe(1);
    expect(getCurrent().resources.wonder).toBe(15);
    undo();
    undo();
    expect(data().rules.tightScope).toBe('noTown');
    settleAll();
    expect(getCurrent().resources.wonder).toBe(5);
  });

  it('同伴之間的緣分 → 全員幕間結算 → 新的場次', () => {
    addCharacter();
    expect(companions()).toBe(1);
    expect(settleAll()).toBe(2);
    expect(data().characters.map((x) => [x.resources.wonder, x.resources.feelings])).toEqual([
      [4, 4],
      [4, 4],
    ]);
    startNewSession();
    expect(
      data().characters.every((x) => x.resources.wonder === 0 && x.resources.feelings === 0),
    ).toBe(true);
    undo();
    expect(data().characters[0].resources.wonder).toBe(4);
  });
});
