/**
 * 探索回合與隨機遭遇：推進與檢定、鎖住、處理、撤回、新的探索（規格 3.1～3.4）；計時器（3.5）；5e 的 XP（3.6）；
 * 存檔與專案檔的整理（3.8）；範例情境；紀錄的文字。
 */
import { describe, expect, it } from 'vitest';
import { fixedRandom, randomForFace } from '@/core/coc';
import { levelForXp, XP_FOR_LEVEL, xpAtLevel, xpForNextLevel } from '@/core/srd5/srd52/advancement';
import { logText } from '@/tools/explore-turns/actions';
import { readDice } from '@/tools/explore-turns/dice';
import { SCENES } from '@/tools/explore-turns/examples';
import {
  type ExploreData,
  exampleTables,
  initialData,
  LIMITS,
  type Player,
  sanitizeData,
  type Timer,
} from '@/tools/explore-turns/model';
import { clockText, duration, realText, trackLabel } from '@/tools/explore-turns/strings';
import {
  gameTimersEnded,
  makeTimer,
  pauseTimer,
  remaining,
  resetTimer,
  startTimer,
  timerStatus,
} from '@/tools/explore-turns/timers';
import {
  advance,
  checkNow,
  isCheckTurn,
  isLocked,
  newExploration,
  nextCheckTurn,
  reroll,
  resolve,
  trackState,
  undoLast,
} from '@/tools/explore-turns/turns';
import {
  crXp,
  difficultyOf,
  distributeXp,
  partyBudget,
  restoreXp,
  setLevel,
  shareXp,
  xpForEncounter,
} from '@/tools/explore-turns/xp';

/** d100 擲出 v、遭遇表（地城 1D12）擲出 t、數量的骰子都擲 1 */
const rolls = (...faces: [number, number][]) =>
  fixedRandom(faces.map(([f, s]) => randomForFace(f, s)));

function fresh(): ExploreData {
  const d = initialData();
  d.timers = [];
  return d;
}

describe('推進一回合', () => {
  it('回合、遊戲時間；沒命中時平安無事', () => {
    const d = fresh();
    const r = advance(d, rolls([80, 100]));
    expect(r).toMatchObject({ encounter: false, ended: [], skipped: null });
    expect(r?.check).toMatchObject({ dice: '1D100', value: 80, op: 'le', target: 35, hit: false });
    expect([d.turn, d.minute, d.log.length, d.pending]).toEqual([1, 10, 1, null]);
    expect(d.log[0]).toMatchObject({ kind: 'turn', turn: 1, minute: 10, len: 10, enc: null });
  });
  it('命中：從目前的表抽一列、數量先擲好、成為處理中的遭遇', () => {
    const d = fresh();
    /* 1D100＝12（命中）、1D12＝3（苔光鼠 2D4）、2D4＝2＋3 */
    const r = advance(d, rolls([12, 100], [3, 12], [2, 4], [3, 4]));
    expect(r?.encounter).toBe(true);
    const e = d.log[0];
    expect(d.pending).toBe(e.id);
    expect(e.enc).toMatchObject({
      tableId: 'ex-dungeon',
      tableDice: '1D12',
      roll: 3,
      name: '苔光鼠',
      count: 5,
      countExpr: '2D4',
      countDetail: '2D4[2,3]',
      state: 'open',
      missed: false,
    });
  });
  it('每 N 回合檢定：不檢定的回合沒有骰子', () => {
    const d = fresh();
    d.settings.every = 3;
    advance(d, rolls([1, 100]));
    advance(d, rolls([1, 100]));
    expect(d.log.map((e) => e.check)).toEqual([null, null]);
    expect(nextCheckTurn(2, 3)).toBe(3);
    advance(d, rolls([90, 100]));
    expect(d.log[2].check?.value).toBe(90);
    expect([isCheckTurn(3, 3), isCheckTurn(4, 3), isCheckTurn(0, 1)]).toEqual([true, false, false]);
  });
  it('門檻以上（≥）', () => {
    const d = fresh();
    d.settings.checkDice = '1D6';
    d.settings.op = 'ge';
    d.settings.target = 6;
    advance(d, rolls([5, 6]));
    expect(d.log[0].check?.hit).toBe(false);
    advance(d, rolls([6, 6], [1, 12]));
    expect(d.log[1].check?.hit).toBe(true);
  });
  it('遭遇沒處理完時鎖住；關掉鎖住時推進就當作結束（沒處理完）、撤回時重新打開', () => {
    const d = fresh();
    advance(d, rolls([1, 100], [1, 12]));
    expect(isLocked(d)).toBe(true);
    expect(advance(d, rolls([1, 100]))).toBeNull();
    expect(checkNow(d, rolls([1, 100]))).toBeNull();
    expect(d.turn).toBe(1);
    d.settings.lock = false;
    const first = d.log[0].id;
    const r = advance(d, rolls([90, 100]));
    expect(r?.skipped).toBe('落石');
    expect(d.log[0].enc?.state).toBe('skipped');
    expect(d.pending).toBeNull();
    undoLast(d);
    expect(d.pending).toBe(first);
    expect(d.log[0].enc?.state).toBe('open');
    expect(d.turn).toBe(1);
  });
  it('只檢定：不推進時間', () => {
    const d = fresh();
    advance(d, rolls([90, 100]));
    const r = checkNow(d, rolls([2, 100], [12, 12], [1, 4], [1, 4]));
    expect(r?.encounter).toBe(true);
    expect([d.turn, d.minute]).toEqual([1, 10]);
    expect(d.log[1]).toMatchObject({ kind: 'check', turn: 1, minute: 10, len: 0 });
    expect(d.log[1].enc).toMatchObject({ name: '另一支冒險隊', count: 2, countExpr: '1D4+1' });
    undoLast(d);
    expect([d.turn, d.minute, d.log.length, d.pending]).toEqual([1, 10, 1, null]);
  });
  it('遭遇表是空的、沒有表', () => {
    const d = fresh();
    d.tables[0].rows = [];
    advance(d, rolls([1, 100]));
    expect(d.log[0].enc).toMatchObject({ noRow: true, name: '' });
    const e = fresh();
    e.tables = [];
    e.active = '';
    advance(e, rolls([1, 100]));
    expect(e.log[0].enc?.noRow).toBe(true);
  });
  it('紀錄最多 500 筆（舊的丟掉，回合照算）', () => {
    const d = fresh();
    for (let i = 0; i < LIMITS.log + 20; i++) advance(d, rolls([90, 100]));
    expect(d.log).toHaveLength(LIMITS.log);
    expect(d.turn).toBe(LIMITS.log + 20);
    expect(d.log[0].turn).toBe(21);
  });
});

describe('處理遭遇', () => {
  it('處理完畢、重擲遭遇表', () => {
    const d = fresh();
    advance(d, rolls([1, 100], [2, 12], [1, 3]));
    expect(d.log[0].enc?.name).toBe('拾荒者');
    expect(reroll(d, rolls([9, 12]))).toBe('地底商人');
    expect(d.log[0].enc).toMatchObject({ roll: 9, state: 'open', count: 1 });
    expect(resolve(d, 'done')).toMatchObject({ name: '地底商人', xp: null, promoted: [] });
    expect([d.log[0].enc?.state, d.pending]).toEqual(['done', null]);
    expect(resolve(d, 'done')).toBeNull();
  });
  it('擊敗並分配 XP（5e 開著）：CR 的經驗值 × 數量平分、升級；撤回時退回', () => {
    const d = fresh();
    d.settings.xp = true;
    d.party[0].xp = 250;
    /* 骨窩蜘蛛 CR 1/2（100 XP）× 2 隻＝200；4 人各 50 */
    advance(d, rolls([1, 100], [6, 12], [2, 2]));
    expect(d.log[0].enc).toMatchObject({ name: '骨窩蜘蛛', count: 2, cr: '1/2' });
    const r = resolve(d, 'defeated');
    expect(r?.xp).toEqual({ total: 200, each: 50 });
    expect(r?.promoted).toEqual([{ name: '角色 1', level: 2 }]);
    expect(d.party.map((p) => [p.level, p.xp])).toEqual([
      [2, 300],
      [1, 50],
      [1, 50],
      [1, 50],
    ]);
    expect(d.log[0].enc?.state).toBe('defeated');
    undoLast(d);
    expect(d.party.map((p) => [p.level, p.xp])).toEqual([
      [1, 250],
      [1, 0],
      [1, 0],
      [1, 0],
    ]);
  });
  it('沒有可以讀的 CR：標成擊敗但不分配；5e 關著時擊敗＝處理完畢', () => {
    const d = fresh();
    d.settings.xp = true;
    advance(d, rolls([1, 100], [1, 12]));
    expect(resolve(d, 'defeated')).toMatchObject({ xp: { total: null, each: 0 } });
    expect(d.party.every((p) => p.xp === 0)).toBe(true);
    const e = fresh();
    advance(e, rolls([1, 100], [6, 12], [1, 2]));
    expect(resolve(e, 'defeated')?.xp).toBeNull();
    expect(e.log[0].enc?.state).toBe('done');
  });
});

describe('新的探索與時間軌', () => {
  it('回合、時間、紀錄歸零；表、計時器、隊伍留著', () => {
    const d = fresh();
    advance(d, rolls([90, 100]));
    d.party[0].xp = 500;
    newExploration(d);
    expect([d.turn, d.minute, d.log.length, d.pending]).toEqual([0, 0, 0, null]);
    expect(d.tables).toHaveLength(5);
    expect(d.party[0].xp).toBe(500);
  });
  it('時間軌：第幾段、走過幾格、有遭遇的格', () => {
    const d = fresh();
    d.settings.lock = false;
    for (const v of [90, 1, 90, 90, 90, 90, 1]) advance(d, rolls([v, 100], [1, 12]));
    expect(trackState(d)).toEqual({
      index: 2,
      filled: 1,
      marks: [true, false, false, false, false, false],
    });
    undoLast(d);
    expect(trackState(d)).toEqual({
      index: 1,
      filled: 6,
      marks: [false, true, false, false, false, false],
    });
  });
});

describe('計時器', () => {
  const real = (): Timer => makeTimer('火把', 'real', 3600_000);
  it('真實時間：開始、照現在的時刻算、暫停、繼續、結束、重來', () => {
    const t = real();
    expect(timerStatus(t, 0, 0)).toBe('ready');
    startTimer(t, 1000, 0);
    expect(t.endsAt).toBe(3601_000);
    expect(remaining(t, 61_000, 0)).toBe(3540_000);
    expect(timerStatus(t, 61_000, 0)).toBe('running');
    pauseTimer(t, 61_000, 0);
    expect([t.left, t.endsAt, timerStatus(t, 999_999, 0)]).toEqual([3540_000, null, 'paused']);
    startTimer(t, 100_000, 0);
    expect(t.endsAt).toBe(3640_000);
    expect(timerStatus(t, 4000_000, 0)).toBe('ended');
    expect(remaining(t, 4000_000, 0)).toBe(0);
    startTimer(t, 5000_000, 0);
    expect(t.endsAt).toBe(8600_000);
    resetTimer(t);
    expect([t.left, t.endsAt]).toEqual([3600_000, null]);
  });
  it('遊戲時間：跟著推進的回合倒數；結束寫進紀錄；撤回時退回', () => {
    const d = fresh();
    d.settings.every = 99;
    const t = makeTimer('提燈', 'game', 25);
    startTimer(t, 0, d.minute);
    d.timers.push(t);
    advance(d);
    advance(d);
    expect(remaining(d.timers[0], 0, d.minute)).toBe(5);
    const r = advance(d);
    expect(r?.ended).toEqual(['提燈']);
    expect(d.log[2].ended).toEqual(['提燈']);
    expect(timerStatus(d.timers[0], 0, d.minute)).toBe('ended');
    expect(advance(d)?.ended).toEqual([]);
    undoLast(d);
    undoLast(d);
    expect(remaining(d.timers[0], 0, d.minute)).toBe(5);
    expect(gameTimersEnded(d.timers, 20, 30).map((x) => x.name)).toEqual(['提燈']);
  });
  it('新的探索：跑著的遊戲時間計時器保留剩下的時間', () => {
    const d = fresh();
    d.settings.every = 99;
    advance(d);
    const t = makeTimer('法術', 'game', 60);
    startTimer(t, 0, d.minute);
    d.timers.push(t);
    advance(d);
    newExploration(d);
    expect(remaining(d.timers[0], 0, d.minute)).toBe(50);
  });
  it('長度夾在範圍裡、名稱 20 字', () => {
    expect(makeTimer('x', 'real', 10).total).toBe(1000);
    expect(makeTimer('x', 'game', 1e9).total).toBe(30 * 1440);
    expect(
      Array.from(makeTimer('一二三四五六七八九十一二三四五六七八九十多', 'game', 5).name),
    ).toHaveLength(20);
  });
});

describe('5e 的 XP（SRD 5.2.1）', () => {
  it('等級需要的經驗值（Character Advancement）', () => {
    expect(XP_FOR_LEVEL.slice(1)).toEqual([
      0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000,
      165000, 195000, 225000, 265000, 305000, 355000,
    ]);
    expect([
      levelForXp(0),
      levelForXp(299),
      levelForXp(300),
      levelForXp(355000),
      levelForXp(1e9),
    ]).toEqual([1, 1, 2, 20, 20]);
    expect([xpAtLevel(5), xpForNextLevel(19), xpForNextLevel(20)]).toEqual([6500, 355000, null]);
  });
  it('CR → 經驗值、遭遇的總和', () => {
    expect([
      crXp('0'),
      crXp('1/8'),
      crXp('½'),
      crXp('CR 2'),
      crXp('30'),
      crXp('31'),
      crXp(''),
    ]).toEqual([10, 25, 100, 450, 155000, null, null]);
    expect(xpForEncounter('1/4', 6)).toBe(300);
    expect(xpForEncounter('abc', 2)).toBeNull();
  });
  it('平分（無條件捨去）、一次升好幾級、20 級封頂、還原', () => {
    expect(shareXp(450, 4)).toBe(112);
    expect(shareXp(10, 0)).toBe(0);
    const party: Player[] = [
      { id: 'a', name: '甲', level: 1, xp: 0 },
      { id: 'b', name: '乙', level: 19, xp: 354000 },
    ];
    const r = distributeXp(party, 5400);
    expect(r.award).toEqual({
      total: 5400,
      each: 2700,
      players: [
        { id: 'a', xp: 0, level: 1 },
        { id: 'b', xp: 354000, level: 19 },
      ],
    });
    expect(r.promoted).toEqual([
      { name: '甲', level: 4 },
      { name: '乙', level: 20 },
    ]);
    restoreXp(party, r.award);
    expect(party.map((p) => [p.level, p.xp])).toEqual([
      [1, 0],
      [19, 354000],
    ]);
    setLevel(party[0], 5);
    expect([party[0].level, party[0].xp]).toEqual([5, 6500]);
    setLevel(party[0], 25);
    expect(party[0].level).toBe(20);
  });
  it('XP 預算與難度（同 5e 速查計算）', () => {
    const party: Player[] = [1, 1, 1, 1].map((l, i) => ({
      id: `p${i}`,
      name: '',
      level: l,
      xp: 0,
    }));
    const b = partyBudget(party);
    expect(b).toEqual({ low: 200, moderate: 300, high: 400 });
    expect([0, 150, 200, 250, 400, 401].map((x) => difficultyOf(x, b))).toEqual([
      'none',
      'low',
      'low',
      'moderate',
      'high',
      'over',
    ]);
  });
});

describe('整理讀進來的資料', () => {
  it('不是物件時 null；空物件用預設值', () => {
    expect(sanitizeData(null)).toBeNull();
    expect(sanitizeData('x')).toBeNull();
    expect(sanitizeData([])).toBeNull();
    const d = sanitizeData({}) as ExploreData;
    expect(d).toMatchObject({ turn: 0, minute: 0, log: [], pending: null, timers: [] });
    expect(d.tables.map((t) => t.id)).toEqual(exampleTables().map((t) => t.id));
    expect(d.active).toBe('ex-dungeon');
    expect(d.party).toHaveLength(1);
    expect(d.settings.checkDice).toBe('1D100');
  });
  it('tables 不是陣列時當作沒有這個欄位：用範例的表；空的陣列照舊是沒有表（驗證 L2）', () => {
    const d = sanitizeData({
      turn: 'x',
      tables: 'no',
      party: [],
      settings: { checkDice: '1D20', target: 7 },
    }) as ExploreData;
    expect(d.turn).toBe(0);
    expect(d.tables).toEqual(exampleTables());
    expect(d.active).toBe('ex-dungeon');
    expect(d.party).toHaveLength(1);
    expect(d.settings).toMatchObject({ checkDice: '1D20', target: 7 });
    for (const bad of [null, 5, { a: 1 }]) {
      expect((sanitizeData({ tables: bad }) as ExploreData).tables).toHaveLength(5);
    }
    const empty = sanitizeData({ tables: [], active: 'ex-dungeon' }) as ExploreData;
    expect([empty.tables, empty.active]).toEqual([[], '']);
  });
  it('剛打開的資料讀回來不變', () => {
    const d = initialData();
    expect(sanitizeData(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
  it('壞掉的欄位：數值夾在範圍、看不懂的丟掉、重複的 id 換新的、門檻夾在骰子的範圍', () => {
    const d = sanitizeData({
      turn: -5,
      minute: 'x',
      settings: { checkDice: '1D6', target: 50, op: 'zz', every: 0, track: 100, turnUnit: 'week' },
      tables: [
        {
          id: 'a',
          name: '甲',
          dice: '1D6',
          rows: [{ id: 'r', name: 'x', hp: 1e9, ac: -3 }, 5, { id: 'r', name: 'y' }],
        },
        { id: 'a', name: '乙', rows: 'nope' },
        null,
      ],
      timers: [
        { mode: 'game', total: 1e12, left: -1 },
        { mode: 'real', total: 5 },
      ],
      party: [{ name: '', level: 99, xp: -1 }],
      log: [
        { id: 'e1', enc: { name: 'x', state: 'open' } },
        { id: 'e1', enc: { name: 'y', state: 'open' } },
      ],
      pending: 'e1',
      active: 'zzz',
    }) as ExploreData;
    expect([d.turn, d.minute]).toEqual([0, 0]);
    expect(d.settings).toMatchObject({
      checkDice: '1D6',
      target: 6,
      op: 'le',
      every: 1,
      track: 24,
      turnUnit: 'min',
    });
    expect(d.tables.map((t) => t.id)).toHaveLength(2);
    expect(new Set(d.tables.map((t) => t.id)).size).toBe(2);
    expect(d.tables[0].rows.map((r) => [r.name, r.hp, r.ac])).toEqual([
      ['x', 99999, 0],
      ['y', null, null],
    ]);
    expect(new Set(d.tables[0].rows.map((r) => r.id)).size).toBe(2);
    expect(d.tables[1].rows).toEqual([]);
    expect(d.active).toBe('a');
    expect(d.timers.map((t) => [t.mode, t.total, t.left])).toEqual([
      ['game', 43200, 0],
      ['real', 1000, 1000],
    ]);
    expect(d.party[0]).toMatchObject({ name: '角色 1', level: 20, xp: 0 });
    /* 只有 pending 指到的那一筆是處理中；重複的 id 換新的 */
    expect(d.log.map((e) => e.enc?.state)).toEqual(['open', 'done']);
    expect(d.pending).toBe(d.log[0].id);
    expect(d.log[0].id).not.toBe(d.log[1].id);
  });
  it('看不懂的骰子用預設', () => {
    const d = sanitizeData({ settings: { checkDice: '六面骰', target: 3 } }) as ExploreData;
    expect(d.settings.checkDice).toBe('1D100');
    expect(d.settings.target).toBe(3);
  });
});

describe('範例情境', () => {
  it('每個情境的表都存在、骰子看得懂、門檻在範圍裡', () => {
    const tables = new Set(initialData().tables.map((t) => t.id));
    for (const s of SCENES) {
      expect(tables.has(s.table), s.name).toBe(true);
      const shape = readDice(s.settings.checkDice);
      expect(shape?.code, s.name).toBe(s.settings.checkDice);
      expect(s.settings.target).toBeGreaterThanOrEqual(shape?.min ?? 0);
      expect(s.settings.target).toBeLessThanOrEqual(shape?.max ?? 0);
    }
  });
});

describe('時間與紀錄的文字', () => {
  it('長度、時刻、時間軌、真實時間', () => {
    expect([duration(0), duration(10), duration(80), duration(1440 + 240), duration(2885)]).toEqual(
      ['0 分', '10 分', '1 小時 20 分', '1 天 4 小時', '2 天 5 分'],
    );
    expect(clockText(1, 23 * 60, 90)).toBe('第 2 天 00:30');
    expect([trackLabel(3, 60), trackLabel(2, 1440), trackLabel(4, 180)]).toEqual([
      '第 3 小時',
      '第 2 天',
      '第 4 段',
    ]);
    expect([realText(3600_000), realText(59_001), realText(58_500), realText(0)]).toEqual([
      '1:00:00',
      '01:00',
      '00:59',
      '00:00',
    ]);
  });
  it('複製的紀錄', () => {
    const d = fresh();
    advance(d, rolls([80, 100]));
    advance(d, rolls([12, 100], [3, 12], [2, 4], [3, 4]));
    expect(logText(d).split('\n')).toEqual([
      '探索紀錄（第 1 天 08:00 起）',
      '第 1 回合（08:10）　1D100 擲出 80（35 以下有遭遇）　平安無事',
      '第 2 回合（08:20）　1D100 擲出 12（35 以下有遭遇）　遭遇：苔光鼠 × 5（2D4）［地城（淺層）・1D12＝3］　處理中',
      '第 2 回合・經過 20 分・第 1 天 08:20',
    ]);
  });
});
