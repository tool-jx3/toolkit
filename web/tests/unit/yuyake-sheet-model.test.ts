/**
 * 夕色染空角色卡的資料模型（規格第 3 節）：新角色、幕間結算、加強緣分的花費、內容的提醒、點數與紀錄、
 * 同桌角色的連結（兩邊一起改）、同伴之間的緣分、夢的分配、新的場次、讀檔的整理、專案檔往返與壞檔。
 */
import { describe, expect, it } from 'vitest';
import { ProjectFileError, parseProject, serializeProject } from '@/core/storage';
import { exampleTable } from '@/tools/yuyake-sheet/example';
import {
  addCompanionBonds,
  backConnection,
  bondIssues,
  type Character,
  changeResource,
  copyCharacter,
  DATA_VERSION,
  DEFAULT_COSTS,
  defaultRules,
  initialData,
  isTight,
  LOG_LIMIT,
  linkConnection,
  mirrorConnection,
  newCharacter,
  newConnection,
  newSession,
  numericCost,
  readProject,
  removeCharacter,
  removeConnection,
  renameCharacter,
  sanitizeData,
  setResource,
  settle,
  settlement,
  shareDreams,
  type TableData,
  TOOL_ID,
  upgradeCost,
} from '@/tools/yuyake-sheet/model';

const AT = '2026-12-01T12:00:00.000Z';

function table(...names: string[]): TableData {
  return { characters: names.map((n) => newCharacter(n)), rules: defaultRules() };
}

describe('新角色與預設值', () => {
  it('小鎮固定在第一列：你→小鎮 深度 2、小鎮→你 接納 深度 2', () => {
    const c = newCharacter('栗栗');
    expect(c.connections).toHaveLength(1);
    expect(c.connections[0]).toMatchObject({
      town: true,
      name: '小鎮',
      targetId: null,
      mine: { content: '', depth: 2 },
      theirs: { content: '接納', depth: 2 },
    });
    expect(c.stats).toEqual({ henge: 0, kemono: 0, otona: 0, kodomo: 0 });
    expect(c.resources).toEqual({ wonder: 0, feelings: 0, dreams: 0, memories: 0 });
    expect(c.dreamShare).toBe(true);
  });

  it('規則的預設值：深度 1～5 各 5、5、5、8、12，緊密的緣分 +10', () => {
    expect(defaultRules()).toEqual({
      costs: [5, 5, 5, 8, 12],
      tightBonus: 10,
      tightScope: 'noTown',
    });
    expect(DEFAULT_COSTS).toEqual([5, 5, 5, 8, 12]);
    expect(initialData().characters).toHaveLength(1);
  });
});

describe('幕間結算（3.3）', () => {
  it('奇妙＝你→對方的深度合計、思念＝對方→你的深度合計', () => {
    const c = newCharacter('a');
    c.connections.push(
      { ...newConnection('b'), mine: { content: '', depth: 3 }, theirs: { content: '', depth: 1 } },
      { ...newConnection('c'), mine: { content: '', depth: 0 }, theirs: { content: '', depth: 4 } },
    );
    expect(settlement(c, defaultRules())).toEqual({ wonder: 5, feelings: 7, tight: 0, bonus: 0 });
  });

  it('雙方都是深度 5 的緊密的緣分：每條各加成（設定的值）', () => {
    const c = newCharacter('a');
    c.connections.push(
      { ...newConnection('b'), mine: { content: '', depth: 5 }, theirs: { content: '', depth: 5 } },
      { ...newConnection('c'), mine: { content: '', depth: 5 }, theirs: { content: '', depth: 4 } },
    );
    expect(settlement(c, defaultRules())).toEqual({
      wonder: 12,
      feelings: 11,
      tight: 1,
      bonus: 10,
    });
    expect(settlement(c, { ...defaultRules(), tightBonus: 3 }).bonus).toBe(3);
  });

  it('settle：奇妙、思念加上去，各記一筆（原因寫緊密的緣分）', () => {
    const c = newCharacter('a');
    c.connections.push({
      ...newConnection('b'),
      mine: { content: '', depth: 5 },
      theirs: { content: '', depth: 5 },
    });
    c.resources.wonder = 4;
    settle(c, defaultRules(), AT);
    expect(c.resources).toMatchObject({ wonder: 4 + 7 + 10, feelings: 7 + 10 });
    expect(c.log.map((e) => [e.resource, e.delta, e.after, e.reason])).toEqual([
      ['wonder', 17, 21, '幕間結算（緊密的緣分 1 條 +10）'],
      ['feelings', 17, 17, '幕間結算（緊密的緣分 1 條 +10）'],
    ]);
    expect(c.log[0].at).toBe(AT);
  });
});

describe('緊密的緣分算哪些（3.3，規則設定）', () => {
  /** 小鎮、NPC、同桌的角色都是雙方 5 的一桌 */
  function tightTable(): TableData {
    const d = table('a', 'b');
    const [a, b] = d.characters;
    a.connections[0].mine.depth = 5;
    a.connections[0].theirs.depth = 5;
    a.connections.push({
      ...newConnection('NPC'),
      mine: { content: '', depth: 5 },
      theirs: { content: '', depth: 5 },
    });
    const ab = {
      ...newConnection(),
      mine: { content: '', depth: 5 },
      theirs: { content: '', depth: 5 },
    };
    a.connections.push(ab);
    linkConnection(d, a.id, ab.id, b.id);
    return d;
  }

  it('小鎮不算（預設）：NPC 與同桌的角色算、小鎮不算', () => {
    const d = tightTable();
    const a = d.characters[0];
    expect(d.rules.tightScope).toBe('noTown');
    expect(settlement(a, d.rules)).toEqual({ wonder: 15, feelings: 15, tight: 2, bonus: 20 });
    expect(a.connections.map((c) => isTight(c, d.rules))).toEqual([false, true, true]);
  });

  it('都算：小鎮也算', () => {
    const d = tightTable();
    const rules = { ...d.rules, tightScope: 'all' as const };
    expect(settlement(d.characters[0], rules)).toMatchObject({ tight: 3, bonus: 30 });
  });

  it('只算同桌的角色之間：小鎮與 NPC 都不算', () => {
    const d = tightTable();
    const rules = { ...d.rules, tightScope: 'linked' as const };
    const a = d.characters[0];
    expect(settlement(a, rules)).toMatchObject({ tight: 1, bonus: 10 });
    expect(a.connections.map((c) => isTight(c, rules))).toEqual([false, false, true]);
    /* 對方那邊（連結回來的緣分）也算 */
    expect(settlement(d.characters[1], rules)).toMatchObject({ tight: 1, bonus: 10 });
  });

  it('只有一邊是 5 的不算', () => {
    const c = newConnection();
    c.mine.depth = 5;
    c.theirs.depth = 4;
    for (const tightScope of ['noTown', 'all', 'linked'] as const)
      expect(isTight(c, { tightScope })).toBe(false);
  });
});

describe('加強緣分的花費（3.4）', () => {
  it('每一階的合計', () => {
    const costs = DEFAULT_COSTS;
    expect(upgradeCost(1, 2, costs)).toBe(5);
    expect(upgradeCost(2, 3, costs)).toBe(5);
    expect(upgradeCost(3, 4, costs)).toBe(8);
    expect(upgradeCost(4, 5, costs)).toBe(12);
    expect(upgradeCost(1, 5, costs)).toBe(30);
    expect(upgradeCost(0, 2, costs)).toBe(10);
    expect(upgradeCost(3, 3, costs)).toBe(0);
    expect(upgradeCost(4, 2, costs)).toBe(0);
    expect(upgradeCost(4, 9, costs)).toBe(12);
    expect(upgradeCost(1, 3, [1, 2, 3, 4, 5])).toBe(5);
  });

  it('花費是不是數字（使用特技）', () => {
    expect(numericCost('4')).toBe(4);
    expect(numericCost(' ４ ')).toBe(4);
    expect(numericCost('12')).toBe(12);
    expect(numericCost('0')).toBeNull();
    expect(numericCost('4+')).toBeNull();
    expect(numericCost('變身花費')).toBeNull();
    expect(numericCost('')).toBeNull();
    expect(numericCost('-3')).toBeNull();
  });
});

describe('內容與深度的提醒（3.5）', () => {
  it('好感 3 以上、戀慕 1 以下、自己的接納（譯名：使用者 2026-12-01 決定）', () => {
    expect(bondIssues({ content: '好感', depth: 2 }, 'mine')).toEqual([]);
    expect(bondIssues({ content: '好感', depth: 3 }, 'mine')).toEqual(['likeMax']);
    expect(bondIssues({ content: ' 好感 ', depth: 5 }, 'theirs')).toEqual(['likeMax']);
    expect(bondIssues({ content: '戀慕', depth: 1 }, 'theirs')).toEqual(['loveMin']);
    expect(bondIssues({ content: '戀慕', depth: 2 }, 'mine')).toEqual([]);
    /* glossary 的舊譯名不再比對 */
    expect(bondIssues({ content: '好意', depth: 3 }, 'mine')).toEqual([]);
    expect(bondIssues({ content: '戀', depth: 1 }, 'mine')).toEqual([]);
    expect(bondIssues({ content: '接納', depth: 2 }, 'mine')).toEqual(['acceptOnly']);
    expect(bondIssues({ content: '接納', depth: 2 }, 'theirs')).toEqual([]);
    expect(bondIssues({ content: '愛情', depth: 0 }, 'mine')).toEqual([]);
  });
});

describe('點數與紀錄（3.2）', () => {
  it('夾在 0～9999，記實際的增減；沒有變化時不記', () => {
    const c = newCharacter('a');
    expect(changeResource(c, 'dreams', 3, '', AT)).toBe(3);
    expect(changeResource(c, 'dreams', -5, '用掉', AT)).toBe(-3);
    expect(changeResource(c, 'dreams', -1, '', AT)).toBe(0);
    expect(changeResource(c, 'wonder', 20000, '', AT)).toBe(9999);
    expect(c.log.map((e) => [e.resource, e.delta, e.after, e.reason])).toEqual([
      ['dreams', 3, 3, ''],
      ['dreams', -3, 0, '用掉'],
      ['wonder', 9999, 9999, ''],
    ]);
    /* logZero：0 也記（第一次邂逅不花夢的加強） */
    changeResource(c, 'dreams', 0, '加強', AT, true);
    expect(c.log.at(-1)).toMatchObject({ resource: 'dreams', delta: 0, after: 0 });
    setResource(c, 'memories', 2, '直接修改', AT);
    expect(c.log.at(-1)).toMatchObject({ resource: 'memories', delta: 2, after: 2 });
    setResource(c, 'memories', 2, '直接修改', AT);
    expect(c.log).toHaveLength(5);
  });

  it(`最多留 ${LOG_LIMIT} 筆，刪最舊的`, () => {
    const c = newCharacter('a');
    for (let i = 0; i < LOG_LIMIT + 5; i++) changeResource(c, 'dreams', 1, `#${i}`, AT);
    expect(c.log).toHaveLength(LOG_LIMIT);
    expect(c.log[0].reason).toBe('#5');
    expect(c.resources.dreams).toBe(LOG_LIMIT + 5);
  });
});

describe('同桌角色的連結（3.4）', () => {
  it('對方還沒有回頭的緣分：在對方那裡新增，雙方的兩面一致', () => {
    const d = table('栗栗', '小紅');
    const [a, b] = d.characters;
    const conn = {
      ...newConnection('隨便'),
      mine: { content: '好感', depth: 2 },
      theirs: { content: '保護', depth: 1 },
    };
    a.connections.push(conn);
    expect(linkConnection(d, a.id, conn.id, b.id)).toBe(true);
    expect(conn).toMatchObject({ targetId: b.id, name: '小紅' });
    const back = backConnection(d, a.id, conn);
    expect(back).toMatchObject({
      targetId: a.id,
      name: '栗栗',
      mine: { content: '保護', depth: 1 },
      theirs: { content: '好感', depth: 2 },
    });
    expect(b.connections).toHaveLength(2);
    /* 改一邊、另一邊跟著改 */
    conn.mine = { content: '愛情', depth: 3 };
    mirrorConnection(d, a.id, conn);
    expect(back?.theirs).toEqual({ content: '愛情', depth: 3 });
    conn.theirs = { content: '信賴', depth: 4 };
    mirrorConnection(d, a.id, conn);
    expect(back?.mine).toEqual({ content: '信賴', depth: 4 });
  });

  it('對方已經有回頭的緣分（只有一邊連結的資料）：各自的「你→對方」為準、不再新增', () => {
    const d = table('a', 'b');
    const [a, b] = d.characters;
    const ab = {
      ...newConnection('b'),
      mine: { content: '好感', depth: 2 },
      theirs: { content: 'x', depth: 0 },
    };
    const ba = {
      ...newConnection('a'),
      targetId: a.id,
      mine: { content: '尊敬', depth: 3 },
      theirs: { content: 'y', depth: 0 },
    };
    a.connections.push(ab);
    b.connections.push(ba);
    expect(linkConnection(d, a.id, ab.id, b.id)).toBe(true);
    expect(b.connections).toHaveLength(2);
    expect(ab.theirs).toEqual({ content: '尊敬', depth: 3 });
    expect(ba.theirs).toEqual({ content: '好感', depth: 2 });
    expect(backConnection(d, a.id, ab)).toBe(ba);
    /* 換連結的對象：原本的對象那條變成沒有連結 */
    const d2 = table('a', 'b', 'c');
    const [x, y, z] = d2.characters;
    const xy = newConnection();
    x.connections.push(xy);
    linkConnection(d2, x.id, xy.id, y.id);
    const yx = y.connections[1];
    expect(linkConnection(d2, x.id, xy.id, z.id)).toBe(true);
    expect(yx).toMatchObject({ targetId: null, name: 'a' });
    expect(xy).toMatchObject({ targetId: z.id, name: 'c' });
    expect(z.connections[1].targetId).toBe(x.id);
  });

  it('不能連到自己、小鎮不能連、同一個對象不能連兩條', () => {
    const d = table('a', 'b');
    const [a, b] = d.characters;
    const c1 = newConnection();
    const c2 = newConnection();
    a.connections.push(c1, c2);
    expect(linkConnection(d, a.id, c1.id, a.id)).toBe(false);
    expect(linkConnection(d, a.id, a.connections[0].id, b.id)).toBe(false);
    expect(linkConnection(d, a.id, c1.id, b.id)).toBe(true);
    expect(linkConnection(d, a.id, c2.id, b.id)).toBe(false);
    expect(linkConnection(d, a.id, c1.id, 'nobody')).toBe(false);
  });

  it('取消連結、刪緣分、刪角色、改名字、複製角色', () => {
    const d = table('a', 'b', 'c');
    const [a, b, c] = d.characters;
    expect(addCompanionBonds(d)).toBe(3);
    const ab = a.connections.find((x) => x.targetId === b.id);
    const ba = b.connections.find((x) => x.targetId === a.id);
    if (!ab || !ba) throw new Error('沒有建立');
    /* 改名字：連結的名字跟著改 */
    renameCharacter(d, b.id, '小紅');
    expect(ab.name).toBe('小紅');
    /* 取消連結：兩邊都沒有連結、名字留著 */
    linkConnection(d, a.id, ab.id, null);
    expect([ab.targetId, ab.name, ba.targetId, ba.name]).toEqual([null, '小紅', null, 'a']);
    /* 刪緣分：對方那條變成沒有連結 */
    const ac = a.connections.find((x) => x.targetId === c.id);
    const ca = c.connections.find((x) => x.targetId === a.id);
    if (!ac || !ca) throw new Error('沒有建立');
    removeConnection(d, a.id, ac.id);
    expect(a.connections.some((x) => x.id === ac.id)).toBe(false);
    expect(ca.targetId).toBeNull();
    /* 小鎮不能刪 */
    removeConnection(d, a.id, a.connections[0].id);
    expect(a.connections[0].town).toBe(true);
    /* 刪角色：別人指著它的緣分沒有連結、名字留著 */
    const bc = b.connections.find((x) => x.targetId === c.id);
    removeCharacter(d, c.id);
    expect(d.characters.map((x) => x.name)).toEqual(['a', '小紅']);
    expect(bc).toMatchObject({ targetId: null, name: 'c' });
    /* 複製：新 id、名字「（複本）」、緣分不連結、紀錄不帶 */
    changeResource(b, 'dreams', 2, '', AT);
    const copy = copyCharacter(b, d.characters);
    expect(copy.id).not.toBe(b.id);
    expect(copy.name).toBe('小紅（複本）');
    expect(copy.connections.every((x) => x.targetId === null)).toBe(true);
    expect(copy.connections.map((x) => x.id)).not.toEqual(b.connections.map((x) => x.id));
    expect(copy.log).toEqual([]);
    expect(copy.resources.dreams).toBe(2);
  });
});

describe('同伴之間的緣分（3.6）', () => {
  it('兩個角色：深度 2；三個以上：深度 1；已經連結的不重複', () => {
    const two = table('a', 'b');
    expect(addCompanionBonds(two)).toBe(1);
    expect(two.characters[0].connections[1]).toMatchObject({
      targetId: two.characters[1].id,
      mine: { depth: 2 },
      theirs: { depth: 2 },
    });
    expect(addCompanionBonds(two)).toBe(0);
    const four = table('a', 'b', 'c', 'd');
    expect(addCompanionBonds(four)).toBe(6);
    for (const c of four.characters) {
      expect(c.connections).toHaveLength(4);
      expect(c.connections.slice(1).every((x) => x.mine.depth === 1 && x.theirs.depth === 1)).toBe(
        true,
      );
    }
    expect(addCompanionBonds(table('a'))).toBe(0);
  });
});

describe('夢的分配與新的場次（3.6）', () => {
  it('給予：每個角色加上自己的數量、各記一筆', () => {
    const d = table('a', 'b', 'c');
    const [a, b, c] = d.characters;
    b.resources.dreams = 2;
    expect(shareDreams(d, { [a.id]: 3, [b.id]: 1, [c.id]: 0, nobody: 5 }, AT)).toBe(2);
    expect(d.characters.map((x) => x.resources.dreams)).toEqual([3, 3, 0]);
    expect(b.log).toEqual([
      expect.objectContaining({ resource: 'dreams', delta: 1, after: 3, reason: '夢的分配' }),
    ]);
  });

  it('新的場次：奇妙、思念、夢歸零（回憶留著），有變化的才記', () => {
    const d = table('a', 'b');
    const [a, b] = d.characters;
    a.resources = { wonder: 5, feelings: 3, dreams: 2, memories: 4 };
    newSession(d, AT);
    expect(a.resources).toEqual({ wonder: 0, feelings: 0, dreams: 0, memories: 4 });
    expect(a.log.map((e) => [e.resource, e.delta, e.reason])).toEqual([
      ['wonder', -5, '新的場次'],
      ['feelings', -3, '新的場次'],
      ['dreams', -2, '新的場次'],
    ]);
    expect(b.log).toEqual([]);
  });
});

describe('讀檔的整理（3.8）', () => {
  it('不是這個工具的資料：null', () => {
    for (const raw of [null, 1, 'x', [], {}, { characters: 'x' }, { npcs: [] }])
      expect(sanitizeData(raw)).toBeNull();
  });

  it('壞掉的欄位用預設值；小鎮固定在第一列；範圍外的數字夾住', () => {
    const d = sanitizeData({
      characters: [
        null,
        {
          id: 'A',
          name: 42,
          stats: { henge: 120, kemono: -3, otona: '2', kodomo: 2.6 },
          resources: { wonder: -1, dreams: 99999, feelings: 'x' },
          powers: [{ name: '飛', cost: 4 }, 'bad'],
          extras: [{ name: 'x', weakness: 'y' }],
          connections: [
            { id: 'c1', name: 'NPC', mine: { content: '好感', depth: 9 }, theirs: null },
            { id: 't', town: true, name: '一名町', mine: { depth: 3 } },
            { id: 't2', town: true },
          ],
          log: [
            { resource: 'dreams', delta: 1, after: 1, reason: 'ok', at: AT },
            { resource: 'gold', delta: 1, after: 1 },
            { resource: 'wonder', delta: 'x', after: 1 },
          ],
          dreamShare: 0,
        },
      ],
      rules: { costs: [1, 'x', -2, 200], tightBonus: 'x' },
    });
    expect(d).not.toBeNull();
    const c = d?.characters[0] as Character;
    expect(d?.characters).toHaveLength(1);
    expect(c.id).toBe('A');
    expect(c.name).toBe('');
    expect(c.stats).toEqual({ henge: 99, kemono: 0, otona: 0, kodomo: 3 });
    expect(c.resources).toEqual({ wonder: 0, feelings: 0, dreams: 9999, memories: 0 });
    expect(c.powers).toEqual([{ id: expect.any(String), name: '飛', cost: '', effect: '' }]);
    expect(c.extras[0]).toMatchObject({ name: 'x', weakness: 'y', weaknessEffect: '' });
    expect(c.connections.map((x) => [x.id, x.town, x.name, x.mine.depth, x.theirs.depth])).toEqual([
      ['t', true, '一名町', 3, 2],
      ['c1', false, 'NPC', 5, 1],
    ]);
    expect(c.log).toEqual([
      { id: expect.any(String), at: AT, resource: 'dreams', delta: 1, after: 1, reason: 'ok' },
    ]);
    expect(c.dreamShare).toBe(true);
    expect(d?.rules).toEqual({ costs: [1, 5, 0, 99, 12], tightBonus: 10, tightScope: 'noTown' });
    expect(
      sanitizeData({ characters: [], rules: { tightScope: 'linked' } })?.rules.tightScope,
    ).toBe('linked');
    expect(sanitizeData({ characters: [], rules: { tightScope: 'town' } })?.rules.tightScope).toBe(
      'noTown',
    );
  });

  it('沒有小鎮時補上；空的清單補一個新角色；重複的 id 重新編號', () => {
    expect(sanitizeData({ characters: [] })?.characters).toHaveLength(1);
    const d = sanitizeData({ characters: [{ id: 'x' }, { id: 'x' }] });
    expect(d?.characters[0].connections[0].town).toBe(true);
    expect(new Set(d?.characters.map((c) => c.id)).size).toBe(2);
  });

  it('連結整理成雙方一致：不存在、自己、單方面的取消；各自的「你→對方」為準', () => {
    const d = sanitizeData({
      characters: [
        {
          id: 'A',
          name: 'a',
          connections: [
            {
              id: 'ab',
              targetId: 'B',
              mine: { content: '好感', depth: 2 },
              theirs: { content: '?', depth: 0 },
            },
            { id: 'aa', targetId: 'A' },
            { id: 'az', targetId: 'Z' },
            { id: 'ab2', targetId: 'B' },
          ],
        },
        {
          id: 'B',
          name: 'b',
          connections: [
            {
              id: 'ba',
              targetId: 'A',
              mine: { content: '保護', depth: 4 },
              theirs: { content: '?', depth: 5 },
            },
          ],
        },
        { id: 'C', name: 'c', connections: [{ id: 'ca', targetId: 'A' }] },
      ],
    });
    const [a, b, c] = d?.characters ?? [];
    expect(a.connections.map((x) => [x.id, x.targetId])).toEqual([
      [a.connections[0].id, null],
      ['ab', 'B'],
      ['aa', null],
      ['az', null],
      ['ab2', null],
    ]);
    expect(a.connections[1].theirs).toEqual({ content: '保護', depth: 4 });
    expect(b.connections[1].theirs).toEqual({ content: '好感', depth: 2 });
    expect(c.connections[1].targetId).toBeNull();
  });
});

describe('專案檔（3.8）', () => {
  it('往返：存成專案檔再讀回，內容與目前的角色相同', () => {
    const data = exampleTable();
    const text = serializeProject(TOOL_ID, DATA_VERSION, {
      ...data,
      currentId: data.characters[1].id,
    });
    const file = parseProject<unknown>(text, TOOL_ID);
    expect(file.version).toBe(1);
    const p = readProject(file.data);
    expect(p?.currentId).toBe(data.characters[1].id);
    expect({ characters: p?.characters, rules: p?.rules }).toEqual(data);
  });

  it('目前的角色找不到時第一個；壞檔', () => {
    const data = exampleTable();
    expect(readProject({ ...data, currentId: 'nope' })?.currentId).toBe(data.characters[0].id);
    expect(readProject({ foo: 1 })).toBeNull();
    expect(() => parseProject('{', TOOL_ID)).toThrow(ProjectFileError);
    expect(() => parseProject(serializeProject('coc-sheet', 1, { sheets: [] }), TOOL_ID)).toThrow(
      ProjectFileError,
    );
  });

  it('範例：兩個角色互相連結（兩人時深度 2），另有一位 NPC', () => {
    const d = exampleTable();
    const [a, b] = d.characters;
    expect(a.connections.map((x) => x.targetId)).toEqual([null, b.id, null]);
    expect(b.connections.map((x) => x.targetId)).toEqual([null, a.id]);
    const copy = structuredClone(d);
    const clean = sanitizeData(copy);
    expect(clean).toEqual(d);
    expect(settlement(a, d.rules)).toMatchObject({ wonder: 5, feelings: 5 });
  });
});
