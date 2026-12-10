/**
 * CoC 追逐面板：標準規則（規格 1.3～1.6、3.3～3.6）。
 * 案例照 mkapornaky/coc-chase-manager（MIT）的 tests/ 改寫：同樣的骰子結果 → 同樣的狀態
 * （原作的 FixedRng 依序給 randint 的值；百分骰先個位骰、再十位骰，和本站 `rollPercentile` 的取用順序相同）。
 */

import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import type { RandomSource } from '@/core/coc';
import {
  blankChase,
  blankProfile,
  type ChaseData,
  type Member,
  memberFrom,
  type Obstacle,
  type Profile,
  type Side,
  type SpeedResult,
  sanitizeData,
  spotLabel,
} from '@/tools/coc-chase/model';
import {
  ccCommand,
  levelTarget,
  meetsLevel,
  percentile,
  rollSum,
  runCheck,
  standIn,
} from '@/tools/coc-chase/rolls';
import {
  actionsPerRound,
  canLaunch,
  clearObstacle,
  confirmTie,
  contactSpots,
  crossObstacle,
  declareAttack,
  deleteSpot,
  editMember,
  effMov,
  enlist,
  FLOOR_IT_RANGE,
  finishChase,
  floorIt,
  freeAction,
  hasActed,
  holdBack,
  insertSpot,
  landManeuver,
  lateJoin,
  launch,
  markSpeed,
  navigateFor,
  nextRound,
  obstacleAhead,
  openTies,
  opponentsOf,
  placeAt,
  placeObstacle,
  pruneTies,
  randomObstacle,
  rankByDex,
  rollTies,
  roundOrder,
  setActionsLeft,
  setOrder,
  setOwed,
  setVehicleBuild,
  smashBarrier,
  speedRoll,
  stepForward,
  suddenHazard,
  tagsFor,
  updateSpot,
  whoseTurn,
  withdraw,
} from '@/tools/coc-chase/standard';

/* ---------- 骰子 ---------- */

/** 原作 FixedRng 的值：百分骰的一位數字（0～9）→ 本站 d10 的亂數 */
const digit = (v: number) => (v + 0.5) / 10;
/** NdM 的一顆骰 v（1～sides） */
const face = (v: number, sides: number) => (v - 0.5) / sides;
function seq(...values: number[]): RandomSource {
  const list = [...values];
  return () => {
    if (!list.length) throw new Error('亂數用完了');
    return list.shift() as number;
  };
}
const digits = (...ds: number[]) => seq(...ds.map(digit));

/* ---------- 小工具（每個動作照 store 的 act：做完整理 DEX 同值） ---------- */

let d: ChaseData;
function run<R>(fn: (x: ChaseData) => R): R {
  let out: R | undefined;
  d = produce(d, (x) => {
    out = fn(x as ChaseData);
    pruneTies(x as ChaseData);
  });
  return out as R;
}

const ids = new Map<string, string>();
function racer(
  name: string,
  side: Side,
  p: Partial<Profile> = {},
  extra: Partial<Member> = {},
): Member {
  const m = { ...memberFrom({ ...blankProfile(), name, ...p }, side, `id-${name}`), ...extra };
  ids.set(name, m.id);
  return m;
}
const car = (name: string, side: Side, p: Partial<Profile> = {}) =>
  racer(name, side, { dex: 50, mov: 14, speed: 50, build: 5, buildMax: 5, ...p });
const id = (name: string) => ids.get(name) as string;
const byName = (name: string) => d.members.find((m) => m.id === id(name)) as Member;
const at = () => Object.fromEntries(d.members.map((m) => [m.name, m.at]));
const order = () => rankByDex(d).map((m) => m.name);
const last = (n = 1) => d.log.slice(-n).map((l) => l.text);

function enter(...list: Member[]) {
  run((x) => {
    for (const m of list) enlist(x, m);
  });
}
function speeds(...pairs: [string, SpeedResult][]) {
  run((x) => {
    for (const [n, r] of pairs) markSpeed(x, id(n), r);
  });
}

/** Harvey（逃，MOV 6）對農夫（追，MOV 7） */
function duel(h: SpeedResult, f: SpeedResult) {
  d = blankChase();
  enter(
    racer('Harvey', 'fleeing', { dex: 55, mov: 6, speed: 60 }),
    racer('Farmer', 'pursuer', { dex: 50, mov: 7, speed: 50, hp: 12, hpMax: 12 }),
  );
  speeds(['Harvey', h], ['Farmer', f]);
  run((x) => launch(x, 2, 0));
}

/** 泥巴在農夫前面的空隙（地點 2 之後） */
function mudLane() {
  duel('fail', 'fail');
  run((x) =>
    placeObstacle(x, 1, {
      kind: 'hazard',
      name: 'mud',
      skill: 'DEX',
      level: 'regular',
      notes: 'slippery',
      hp: null,
      hpMax: null,
    }),
  );
}

const barrier = (name: string, hp: number): Obstacle => ({
  kind: 'barrier',
  name,
  skill: 'Climb',
  level: 'regular',
  notes: '',
  hp,
  hpMax: hp,
});

function fenceLane() {
  duel('fail', 'fail');
  run((x) => placeObstacle(x, 2, barrier('fence', 5)));
}

/** 規則書的例子：Brian、Scott、Harvey 被三個信徒追 */
function apartmentScene(range: 1 | 2 = 2, start = 0) {
  d = blankChase();
  const rows: [string, Side, number, number, SpeedResult][] = [
    ['Harvey', 'fleeing', 55, 6, 'fail'],
    ['Brian', 'fleeing', 70, 8, 'success'],
    ['Scott', 'fleeing', 60, 9, 'extreme'],
    ['Cultist A', 'pursuer', 50, 8, 'fail'],
    ['Cultist B', 'pursuer', 50, 8, 'fail'],
    ['Cultist C', 'pursuer', 50, 8, 'extreme'],
  ];
  for (const [name, side, dex, mov, r] of rows) {
    enter(racer(name, side, { dex, mov, speed: 50 }));
    speeds([name, r]);
  }
  run((x) => launch(x, range, start));
}

describe('擲骰（規格 3.2）', () => {
  it('獎勵骰取小的、懲罰骰取大的；00＋0 是 100', () => {
    expect(percentile(1, digits(3, 7, 2)).value).toBe(23);
    expect(percentile(-1, digits(3, 7, 2)).value).toBe(73);
    expect(percentile(0, digits(0, 0)).value).toBe(100);
    expect(percentile(1, digits(0, 0, 3)).value).toBe(30);
  });

  it('檢定寫進日誌：獎勵骰、成功等級、通過與否；外部的骰值也一樣', () => {
    d = blankChase();
    const r = run((x) =>
      runCheck(
        x,
        { who: 'Farmer', label: 'Jump', target: 40, bonus: -1, need: 'regular' },
        digits(3, 7, 2),
      ),
    );
    expect(r).toMatchObject({ value: 73, level: 'failure', pass: false, rolled: true });
    expect(last()[0]).toBe('Farmer：Jump D100 對 40（1 顆懲罰骰）：73［70／20＋3］ 失敗 → 失敗');
    const e = run((x) =>
      runCheck(x, { who: 'Harvey', label: '閃避', target: 50, bonus: 0, need: 'hard', value: 23 }),
    );
    expect(e).toMatchObject({ value: 23, level: 'hard', pass: true, rolled: false });
    expect(last()[0]).toBe('Harvey：閃避（困難） D100 對 50：23 困難成功 → 通過（外部的骰值）');
  });

  it('難度：困難＝困難成功以上、極限＝極限成功以上；門檻 ⌊÷2⌋、⌊÷5⌋', () => {
    expect(meetsLevel('regular', 'hard')).toBe(false);
    expect(meetsLevel('critical', 'extreme')).toBe(true);
    expect(levelTarget(55, 'hard')).toBe(27);
    expect(levelTarget(55, 'extreme')).toBe(11);
    expect(standIn(55)).toEqual({ full: 55, half: 27, fifth: 11 });
  });

  it('NdM 依序擲、寫進日誌', () => {
    d = blankChase();
    expect(run((x) => rollSum(x, 2, 10, '', seq(face(4, 10), face(10, 10))))).toBe(14);
    expect(last()[0]).toBe('2D10＝14（4＋10）');
  });

  it('CCFOLIA 的指令：獎勵骰 CC(1)、懲罰骰 CC(-1)，困難寫在名稱後面', () => {
    expect(ccCommand(55, 0, '閃避', 'regular')).toBe('CC<=55 閃避');
    expect(ccCommand(55, 1, '閃避', 'hard')).toBe('CC(1)<=55 閃避（困難）');
    expect(ccCommand(60, -2, '速度檢定', 'regular')).toBe('CC(-2)<=60 速度檢定');
  });

  it('NPC 的速度檢定：05 對 50 是極限成功，MOV＋1', () => {
    d = blankChase();
    enter(racer('Cultist', 'pursuer', { dex: 50, mov: 8, speed: 50 }));
    run((x) => speedRoll(x, id('Cultist'), digits(5, 0)));
    expect(byName('Cultist').speedResult).toBe('extreme');
    expect(effMov(byName('Cultist'))).toBe(9);
    expect(last(2)[0]).toBe('Cultist：速度檢定 D100 對 50：5 極限成功');
  });
});

describe('開始追逐（規格 3.3）', () => {
  it('一對一、逃的人比較快：直接逃掉，不跑追逐', () => {
    duel('extreme', 'fail');
    expect(effMov(byName('Harvey'))).toBe(7);
    expect(effMov(byName('Farmer'))).toBe(6);
    expect(d.std.escaped).toEqual([id('Harvey')]);
    expect(d.spots).toEqual([]);
    expect(d.round).toBe(0);
  });

  it('比較慢的逃的人在前方 2 個地點；移動行動 1＋MOV−最慢的 MOV', () => {
    duel('fail', 'fail');
    expect(byName('Harvey').at - byName('Farmer').at).toBe(2);
    expect(d.spots.length).toBeGreaterThan(byName('Harvey').at);
    expect(actionsPerRound(d, byName('Farmer'))).toBe(2);
    expect(actionsPerRound(d, byName('Harvey'))).toBe(1);
    expect(order()).toEqual(['Harvey', 'Farmer']);
    expect(whoseTurn(d)?.name).toBe('Harvey');
    expect(d.round).toBe(1);
  });

  it('第一輪把距離拉近到 1；下一輪移動行動重新算', () => {
    duel('fail', 'fail');
    run((x) => stepForward(x, id('Harvey')));
    expect(whoseTurn(d)?.name).toBe('Farmer');
    run((x) => stepForward(x, id('Farmer')));
    run((x) => stepForward(x, id('Farmer')));
    expect(whoseTurn(d)).toBeNull();
    expect(byName('Harvey').at - byName('Farmer').at).toBe(1);
    run((x) => nextRound(x));
    expect(d.round).toBe(2);
    expect(byName('Harvey').actions).toBe(1);
    expect(byName('Farmer').actions).toBe(2);
    expect(whoseTurn(d)?.name).toBe('Harvey');
  });

  it('走過最後一個地點時自動補一個地點；日誌寫輪數', () => {
    duel('fail', 'fail');
    run((x) => {
      const h = x.members.find((m) => m.name === 'Harvey') as Member;
      h.at = x.spots.length - 1;
    });
    run((x) => stepForward(x, id('Harvey')));
    expect(byName('Harvey').at).toBe(d.spots.length - 1);
    run((x) => stepForward(x, id('Farmer')));
    expect(d.log.at(-1)).toMatchObject({ round: 1, text: 'Farmer 移動 → 地點 2' });
    expect(d.log[0]).toMatchObject({ round: 0, text: 'Harvey（逃的一方）加入' });
  });

  it('規則書的例子：一群人的位置與移動行動', () => {
    apartmentScene();
    expect(at()).toEqual({
      Harvey: 4,
      Brian: 7,
      Scott: 9,
      'Cultist A': 0,
      'Cultist B': 0,
      'Cultist C': 2,
    });
    expect(
      ['Harvey', 'Cultist A', 'Brian', 'Cultist C'].map((n) => actionsPerRound(d, byName(n))),
    ).toEqual([1, 3, 4, 5]);
    expect(d.spots.length).toBeGreaterThan(9);
    expect(d.std.maybe).toEqual([id('Scott')]);
    expect(d.std.escaped).toEqual([]);
  });

  it('距離 1、從地點 4 出發', () => {
    apartmentScene(1, 3);
    expect(at()).toEqual({
      'Cultist A': 3,
      'Cultist B': 3,
      'Cultist C': 5,
      Harvey: 6,
      Brian: 9,
      Scott: 11,
    });
  });

  it('比逃的一方最慢的人還慢的追的人被甩開（準備檔照樣存）', () => {
    d = blankChase();
    enter(
      racer('Harvey', 'fleeing', { dex: 55, mov: 6 }),
      racer('Hound', 'pursuer', { dex: 60, mov: 8 }),
      racer('Ghoul', 'pursuer', { dex: 40, mov: 5 }),
    );
    speeds(['Harvey', 'success'], ['Hound', 'success'], ['Ghoul', 'success']);
    run((x) => launch(x));
    expect(d.members.map((m) => m.name)).toEqual(['Harvey', 'Hound']);
    expect(d.std.benched.map((m) => m.name)).toEqual(['Ghoul']);
    expect(at()).toEqual({ Hound: 0, Harvey: 2 });
    expect(d.log.some((l) => l.text === 'Ghoul 太慢，被甩開了')).toBe(true);
  });

  it('一群人時比較快的逃的人只標「可能逃掉」，追逐照樣開始', () => {
    d = blankChase();
    enter(
      racer('Harvey', 'fleeing', { dex: 55, mov: 9 }),
      racer('Hound', 'pursuer', { dex: 60, mov: 8 }),
      racer('Ghoul', 'pursuer', { dex: 40, mov: 7 }),
    );
    speeds(['Harvey', 'success'], ['Hound', 'success'], ['Ghoul', 'success']);
    run((x) => launch(x));
    expect(d.std.escaped).toEqual([]);
    expect(d.std.maybe).toEqual([id('Harvey')]);
    expect(d.round).toBe(1);
  });

  it('一對一的判斷不算乘客；要兩邊都有人、每個人（乘客除外）都有速度檢定', () => {
    d = blankChase();
    enter(
      car('Harvey', 'fleeing', { mov: 14 }),
      racer('Hilda', 'fleeing', { dex: 60, mov: 7, speed: 0 }, { rider: 'id-Harvey' }),
    );
    expect(canLaunch(d)).toBe(false);
    enter(car('Police', 'pursuer', { mov: 13 }));
    speeds(['Harvey', 'success']);
    expect(canLaunch(d)).toBe(false);
    speeds(['Police', 'success']);
    expect(canLaunch(d)).toBe(true);
    run((x) => launch(x));
    expect(d.std.escaped).toEqual([id('Harvey')]);
  });
});

describe('行動順序與 DEX 同值（規格 3.4）', () => {
  it('同值標出來；KP 排過就算裁定', () => {
    apartmentScene();
    expect(openTies(d)).toEqual([[id('Cultist A'), id('Cultist B'), id('Cultist C')]]);
    run((x) =>
      setOrder(x, ['Brian', 'Scott', 'Harvey', 'Cultist C', 'Cultist A', 'Cultist B'].map(id)),
    );
    expect(order()).toEqual(['Brian', 'Scott', 'Harvey', 'Cultist C', 'Cultist A', 'Cultist B']);
    expect(openTies(d)).toEqual([]);
    expect(last()[0]).toBe('行動順序：Brian、Scott、Harvey、Cultist C、Cultist A、Cultist B');
  });

  it('KP 可以完全不照 DEX 排', () => {
    apartmentScene();
    run((x) =>
      setOrder(x, ['Harvey', 'Brian', 'Scott', 'Cultist A', 'Cultist B', 'Cultist C'].map(id)),
    );
    expect(whoseTurn(d)?.name).toBe('Harvey');
  });

  it('對抗 DEX：成功等級好的先，同等級時骰值小的先', () => {
    apartmentScene();
    /* A 80（失敗）、B 05（極限）、C 30（一般） */
    run((x) => rollTies(x, digits(0, 8, 5, 0, 0, 3)));
    expect(order()).toEqual(['Brian', 'Scott', 'Harvey', 'Cultist B', 'Cultist C', 'Cultist A']);
    expect(openTies(d)).toEqual([]);
  });

  it('結果完全相同的只在彼此之間再擲', () => {
    apartmentScene();
    /* A、B 都是 30，C 05；再擲：A 80、B 10 */
    run((x) => rollTies(x, digits(0, 3, 0, 3, 5, 0, 0, 8, 0, 1)));
    expect(order().slice(3)).toEqual(['Cultist C', 'Cultist B', 'Cultist A']);
  });

  const tied = (...people: [string, number][]) => {
    d = blankChase();
    enter(...people.map(([n, dex]) => racer(n, 'pursuer', { dex, pc: n.startsWith('Inv') })));
  };

  it('有調查員的同值不擲（寫一行日誌）', () => {
    tied(['Inv Harvey', 50], ['Cultist', 50]);
    run((x) => rollTies(x));
    expect(d.log.some((l) => l.text.includes('對抗 DEX'))).toBe(false);
    expect(openTies(d)).toEqual([[id('Inv Harvey'), id('Cultist')]]);
    expect(last()[0]).toBe('沒有只由 NPC 組成的 DEX 同值可以擲');
  });

  it('KP 排順序只裁定相對順序變了的同值；保持順序也算裁定，可以復原', () => {
    tied(['A', 50], ['B', 50], ['C', 40], ['D', 40]);
    run((x) => setOrder(x, ['A', 'B', 'D', 'C'].map(id)));
    expect(openTies(d)).toEqual([[id('A'), id('B')]]);
    tied(['A', 50], ['B', 50], ['C', 60]);
    run((x) => setOrder(x, ['A', 'B', 'C'].map(id)));
    expect(openTies(d)).toEqual([[id('A'), id('B')]]);
    const before = d;
    run((x) => confirmTie(x, [id('A'), id('B')]));
    expect(openTies(d)).toEqual([]);
    expect(last()[0]).toBe('DEX 同值照目前的順序：A、B');
    d = before;
    expect(openTies(d)).toEqual([[id('A'), id('B')]]);
  });

  it('同值的成員變了就是新的同值；改名不影響裁定', () => {
    tied(['A', 50], ['B', 50]);
    run((x) => confirmTie(x, [id('A'), id('B')]));
    enter(racer('C', 'pursuer', { dex: 50 }));
    expect(openTies(d)).toEqual([[id('A'), id('B'), id('C')]]);
    run((x) => withdraw(x, id('C')));
    expect(openTies(d)).toEqual([[id('A'), id('B')]]);
    tied(['A', 50], ['B', 50]);
    run((x) => confirmTie(x, [id('A'), id('B')]));
    run((x) => editMember(x, id('A'), { name: 'Alf' }));
    expect(openTies(d)).toEqual([]);
  });

  it.each([
    [50, ['Harvey', 'Brian', 'New', 'Cultist']],
    [20, ['Harvey', 'Brian', 'Cultist', 'New']],
    [90, ['New', 'Harvey', 'Brian', 'Cultist']],
    [70, ['Harvey', 'Brian', 'New', 'Cultist']],
  ])('中途加入（DEX %i）插在 DEX 相同或更高的最後一人之後', (dex, expected) => {
    d = blankChase();
    enter(
      racer('Harvey', 'fleeing', { dex: 40 }),
      racer('Brian', 'fleeing', { dex: 70 }),
      racer('Cultist', 'fleeing', { dex: 30 }),
    );
    run((x) => setOrder(x, ['Harvey', 'Brian', 'Cultist'].map(id)));
    enter(racer('New', 'pursuer', { dex }));
    expect(order()).toEqual(expected);
    expect(openTies(d)).toEqual(dex === 70 ? [[id('Brian'), id('New')]] : []);
  });

  it('沒有排過時 DEX 高的先；中途加入的人插在同 DEX 的人後面', () => {
    d = blankChase();
    enter(
      racer('Harvey', 'fleeing', { dex: 40 }),
      racer('Brian', 'fleeing', { dex: 70 }),
      racer('Cultist', 'fleeing', { dex: 30 }),
    );
    expect(order()).toEqual(['Brian', 'Harvey', 'Cultist']);
    d = blankChase();
    enter(racer('A', 'fleeing', { dex: 50 }), racer('B', 'fleeing', { dex: 80 }));
    run((x) => setOrder(x, ['A', 'B'].map(id)));
    enter(racer('New', 'pursuer', { dex: 50 }));
    expect(order()).toEqual(['A', 'New', 'B']);
  });

  it('延後行動只在這一輪；行動過的標示', () => {
    mudLane();
    expect(hasActed(d, id('Harvey')) || hasActed(d, id('Farmer'))).toBe(false);
    run((x) => holdBack(x, id('Harvey')));
    expect(whoseTurn(d)?.name).toBe('Farmer');
    expect(roundOrder(d).map((m) => m.name)).toEqual(['Farmer', 'Harvey']);
    expect(hasActed(d, id('Harvey'))).toBe(false);
    run((x) => declareAttack(x, id('Farmer'), id('Harvey')));
    run((x) => freeAction(x, id('Farmer'), 'shouts'));
    expect(hasActed(d, id('Farmer'))).toBe(true);
    expect(hasActed(d, id('Harvey'))).toBe(false);
    run((x) => nextRound(x));
    expect(whoseTurn(d)?.name).toBe('Harvey');
    expect(hasActed(d, id('Farmer'))).toBe(false);
  });
});

describe('險境與障礙（規格 3.5）', () => {
  it('泥巴：農夫沒有行動了還失敗，欠 1 個；下一輪先還', () => {
    mudLane();
    run((x) => stepForward(x, id('Harvey')));
    run((x) => stepForward(x, id('Farmer')));
    expect(obstacleAhead(d, byName('Farmer'))?.name).toBe('mud');
    run((x) => crossObstacle(x, id('Farmer'), false, 0, 1, 2));
    const f = byName('Farmer');
    expect([f.at, f.actions, f.debt, f.hp]).toEqual([2, 0, 1, 10]);
    run((x) => nextRound(x));
    expect([byName('Farmer').actions, byName('Farmer').debt]).toEqual([1, 0]);
  });

  it('謹慎的獎勵骰每顆 1 個行動，最多 2 顆', () => {
    mudLane();
    run((x) => {
      const f = x.members.find((m) => m.name === 'Farmer') as Member;
      f.at = 1;
      f.actions = 5;
    });
    run((x) => crossObstacle(x, id('Farmer'), true, 3));
    expect([byName('Farmer').actions, byName('Farmer').at, byName('Farmer').debt]).toEqual([
      2, 2, 0,
    ]);
    expect(last()[0]).toBe('Farmer 通過險境「mud」（謹慎：2 顆獎勵骰）');
  });

  it('謹慎的獎勵骰不超過通過後剩下的行動，不會欠', () => {
    mudLane();
    run((x) => {
      const f = x.members.find((m) => m.name === 'Farmer') as Member;
      f.at = 1;
      f.actions = 2;
    });
    run((x) => crossObstacle(x, id('Farmer'), true, 2));
    expect([byName('Farmer').actions, byName('Farmer').debt]).toEqual([0, 0]);
    expect(last()[0]).toContain('（謹慎：1 顆獎勵骰）');
  });

  it('沒填失去幾個行動時擲 1D3（寫進日誌）', () => {
    mudLane();
    run((x) => {
      (x.members.find((m) => m.name === 'Farmer') as Member).at = 1;
    });
    run((x) => crossObstacle(x, id('Farmer'), false, 0, null, 0, seq(face(3, 3))));
    expect([byName('Farmer').actions, byName('Farmer').debt, byName('Farmer').at]).toEqual([
      0, 2, 2,
    ]);
    expect(last(2)).toEqual([
      'Farmer 失去的行動：1D3＝3',
      'Farmer 沒通過險境「mud」，失去 3 個行動，欠 2 個行動',
    ]);
  });

  it('欠下的行動超過一輪的份照樣帶到下一輪', () => {
    mudLane();
    run((x) => {
      (x.members.find((m) => m.name === 'Farmer') as Member).debt = 3;
    });
    run((x) => nextRound(x));
    expect([byName('Farmer').actions, byName('Farmer').debt]).toEqual([0, 1]);
  });

  it('KP 改欠下的行動：下一輪先還、寫進日誌', () => {
    mudLane();
    run((x) => setOwed(x, id('Farmer'), 1));
    expect(last()[0]).toBe('Farmer 欠下的行動改成 1');
    run((x) => nextRound(x));
    expect([byName('Farmer').actions, byName('Farmer').debt]).toEqual([1, 0]);
  });

  it('障礙：打 3 點剩 2、人留在原地；打到 0 就不見了', () => {
    fenceLane();
    run((x) => smashBarrier(x, id('Harvey'), 3));
    expect(obstacleAhead(d, byName('Harvey'))?.hp).toBe(2);
    expect([byName('Harvey').at, byName('Harvey').actions]).toEqual([2, 0]);
    expect(last()[0]).toBe('Harvey 對障礙「fence」造成 3 點傷害（剩 2／5）');
    fenceLane();
    run((x) => smashBarrier(x, id('Harvey'), 7));
    expect(obstacleAhead(d, byName('Harvey'))).toBeNull();
    expect(last()[0]).toBe('Harvey 對障礙「fence」造成 7 點傷害（剩 0／5），打破了');
  });

  it('障礙失敗：預設不擲 1D3、停在原地；通過就前進', () => {
    fenceLane();
    run((x) => crossObstacle(x, id('Harvey'), false));
    expect([byName('Harvey').at, byName('Harvey').actions, byName('Harvey').debt]).toEqual([
      2, 0, 0,
    ]);
    expect(last()[0]).toBe('Harvey 沒通過障礙「fence」');
    fenceLane();
    run((x) => crossObstacle(x, id('Harvey'), true));
    expect(byName('Harvey').at).toBe(3);
  });

  it('插入、編輯、刪除地點：後面的人跟著挪、險境跟著地點', () => {
    fenceLane();
    run((x) => insertSpot(x, 1, 'Barn', 'Smells of hay'));
    expect(d.spots[1]).toMatchObject({ name: 'Barn', text: 'Smells of hay', obstacle: null });
    expect([byName('Harvey').at, byName('Farmer').at]).toEqual([3, 0]);
    expect(obstacleAhead(d, byName('Harvey'))?.name).toBe('fence');
    run((x) => updateSpot(x, 1, 'Old barn', 'Roof caved in'));
    expect(d.spots[1]).toMatchObject({ name: 'Old barn', text: 'Roof caved in' });
    run((x) => deleteSpot(x, 1));
    expect(d.spots.some((s) => s.name === 'Old barn')).toBe(false);
    expect(byName('Harvey').at).toBe(2);
    expect(obstacleAhead(d, byName('Harvey'))?.name).toBe('fence');
  });

  it('刪掉地點時它之後的險境一起刪；沒名字的地點顯示號碼', () => {
    d = blankChase();
    run((x) => {
      insertSpot(x, 0, 'Market', '');
      insertSpot(x, 1, 'Alley', 'Dark');
      insertSpot(x, 2, 'Docks', '');
      placeObstacle(x, 0, { ...barrier('Crowd', 0), kind: 'hazard', hp: null, hpMax: null });
      placeObstacle(x, 2, barrier('Gate', 10));
      insertSpot(x, 0, 'Square', '');
      deleteSpot(x, 1);
    });
    expect(d.spots.map((s) => [s.name, s.obstacle?.name ?? null])).toEqual([
      ['Square', null],
      ['Alley', null],
      ['Docks', 'Gate'],
    ]);
    d = blankChase();
    run((x) => {
      insertSpot(x, 0, '', '');
      insertSpot(x, 0, '  ', '');
    });
    expect(d.spots.map((_, i) => spotLabel(d.spots, i))).toEqual(['地點 1', '地點 2']);
    expect(last()[0]).toBe('加了地點「地點 1」');
  });

  it('拿掉險境：停在前面全速前進的人加速結束', () => {
    fenceLane();
    run((x) => placeObstacle(x, 2, barrier('wall', 25)));
    expect(obstacleAhead(d, byName('Harvey'))?.name).toBe('wall');
    run((x) => clearObstacle(x, 2));
    expect(obstacleAhead(d, byName('Harvey'))).toBeNull();
    expect(last()[0]).toBe('拿掉「地點 3」之後的障礙「wall」');
  });

  it('隨機險境：85 是困難；懲罰骰取大的；沒事時原本的險境留著', () => {
    fenceLane();
    run((x) => randomObstacle(x, 0, 0, digits(5, 8)));
    expect(d.spots[0].obstacle?.level).toBe('hard');
    expect(last()[0]).toBe('「地點 1」之後的隨機險境：D100＝85，困難的險境');
    run((x) => randomObstacle(x, 1, -1, digits(6, 9, 2)));
    expect(d.spots[1].obstacle?.level).toBe('extreme');
    run((x) => randomObstacle(x, 1, 1, digits(9, 5, 0)));
    expect(d.spots[1].obstacle?.level).toBe('extreme');
    expect(last()[0]).toBe('「地點 2」之後的隨機險境（1 顆獎勵骰）：D100＝9，沒事');
  });
});

describe('衝突（規格 3.5）', () => {
  it('戰技：使用者 1 個行動，對象失去行動（不夠的欠下）並受傷，不移動', () => {
    mudLane();
    run((x) => {
      const f = x.members.find((m) => m.name === 'Farmer') as Member;
      const h = x.members.find((m) => m.name === 'Harvey') as Member;
      f.at = h.at;
      f.actions = 1;
      h.actions = 1;
      h.hp = 10;
    });
    run((x) => landManeuver(x, id('Farmer'), id('Harvey'), 3, 2));
    expect(byName('Farmer').actions).toBe(0);
    expect([
      byName('Harvey').actions,
      byName('Harvey').debt,
      byName('Harvey').at,
      byName('Harvey').hp,
    ]).toEqual([0, 2, 2, 8]);
    run((x) => nextRound(x));
    expect([byName('Harvey').actions, byName('Harvey').debt]).toEqual([0, 1]);
  });

  it('攻擊與其他行動各花 1 個行動、寫進日誌', () => {
    mudLane();
    run((x) => {
      (x.members.find((m) => m.name === 'Farmer') as Member).actions = 2;
    });
    run((x) => declareAttack(x, id('Farmer'), id('Harvey')));
    run((x) => freeAction(x, id('Farmer'), '開鎖'));
    expect([byName('Farmer').actions, byName('Farmer').at]).toEqual([0, 0]);
    expect(last(2)).toEqual(['Farmer 攻擊 Harvey', 'Farmer：開鎖']);
  });

  it('突發險境兩邊輪流（一開始誰都可以）', () => {
    mudLane();
    expect(d.std.caller).toBeNull();
    run((x) => suddenHazard(x, 'players'));
    expect(d.std.caller).toBe('keeper');
    run((x) => suddenHazard(x, 'keeper'));
    expect(d.std.caller).toBe('players');
  });

  it('結束追逐：之後沒有人輪到，也不能結束這一輪', () => {
    mudLane();
    run((x) => finishChase(x));
    expect(whoseTurn(d)).toBeNull();
    run((x) => nextRound(x));
    expect(d.round).toBe(1);
  });

  it('對象＝另一邊的每個人；同一地點與標示', () => {
    apartmentScene();
    expect(opponentsOf(d, id('Harvey')).map((m) => m.name)).toEqual([
      'Cultist A',
      'Cultist B',
      'Cultist C',
    ]);
    expect(opponentsOf(d, id('Cultist A')).map((m) => m.name)).toEqual([
      'Harvey',
      'Brian',
      'Scott',
    ]);
    expect(contactSpots(d)).toEqual([]);
    run((x) => placeAt(x, id('Cultist C'), 4));
    expect(contactSpots(d)).toEqual([4]);
    run((x) => {
      placeAt(x, id('Cultist A'), 2);
      placeAt(x, id('Cultist B'), 2);
    });
    expect(contactSpots(d)).toEqual([4]);
    expect(tagsFor(d, id('Scott'))).toContainEqual({ kind: 'maybe' });
    mudLane();
    run((x) => placeAt(x, id('Farmer'), byName('Harvey').at));
    run((x) => holdBack(x, id('Harvey')));
    expect(tagsFor(d, id('Harvey'))).toEqual([{ kind: 'contact' }, { kind: 'delayed' }]);
  });

  it('KP 改地點與移動行動：寫進日誌、補地點', () => {
    apartmentScene();
    run((x) => placeAt(x, id('Brian'), 12));
    run((x) => setActionsLeft(x, id('Harvey'), 2));
    expect(byName('Brian').at).toBe(12);
    expect(d.spots.length).toBeGreaterThan(12);
    expect(last(2)).toEqual(['Brian 放到「地點 13」', 'Harvey 這一輪剩下的移動行動改成 2']);
  });
});

describe('載具（規格 3.6）', () => {
  /** 規則書 p.140：Harvey（1 個行動）被兩輛警車（2 個行動）追 */
  function policeScene() {
    d = blankChase();
    enter(
      car('Harvey', 'fleeing', { dex: 70, mov: 14 }),
      car('Police 1', 'pursuer', { dex: 50, mov: 15 }),
      car('Police 2', 'pursuer', { dex: 40, mov: 15 }),
    );
    speeds(['Harvey', 'success'], ['Police 1', 'success'], ['Police 2', 'success']);
    run((x) => {
      launch(x);
      placeAt(x, id('Police 1'), 0);
      placeAt(x, id('Police 2'), 1);
      placeAt(x, id('Harvey'), 3);
      placeObstacle(x, 1, {
        kind: 'hazard',
        name: 'delivery truck',
        skill: 'Drive Auto',
        level: 'regular',
        notes: '',
        hp: null,
        hpMax: null,
      });
    });
  }

  it('體格一半以下受損（1 顆懲罰骰）、0 以下無法駕駛', () => {
    d = blankChase();
    enter(car('Police 1', 'pursuer', { build: 5, buildMax: 5 }));
    run((x) => setVehicleBuild(x, id('Police 1'), 3));
    expect(tagsFor(d, id('Police 1'))).toEqual([]);
    run((x) => setVehicleBuild(x, id('Police 1'), 2));
    expect(tagsFor(d, id('Police 1'))).toEqual([{ kind: 'impaired' }]);
    run((x) => setVehicleBuild(x, id('Police 1'), 0));
    expect(tagsFor(d, id('Police 1'))).toEqual([{ kind: 'wrecked' }]);
    expect(last()[0]).toBe('Police 1 的體格改成 0');
  });

  it('警車的例子：全速前進、碰到險境停下、通過後不另外花行動走完', () => {
    policeScene();
    expect([
      byName('Harvey').actions,
      byName('Police 1').actions,
      byName('Police 2').actions,
    ]).toEqual([1, 2, 2]);
    run((x) => floorIt(x, id('Harvey'), 2));
    expect([byName('Harvey').at, byName('Harvey').actions]).toEqual([5, 0]);
    expect(last()[0]).toBe('Harvey 全速前進 2 個地點（險境 1 顆懲罰骰） → 地點 6');
    run((x) => crossObstacle(x, id('Police 2'), false, 0, 2, 1));
    expect([byName('Police 2').at, byName('Police 2').build, byName('Police 2').debt]).toEqual([
      2, 4, 1,
    ]);
    run((x) => floorIt(x, id('Police 1'), 3));
    expect(byName('Police 1').at).toBe(1);
    expect(tagsFor(d, id('Police 1'))).toEqual([{ kind: 'pedal', dice: 1 }]);
    run((x) => crossObstacle(x, id('Police 1'), true));
    expect([byName('Police 1').at, byName('Police 1').actions]).toEqual([3, 1]);
    expect(tagsFor(d, id('Police 1'))).toEqual([]);
    run((x) => floorIt(x, id('Police 1'), 2));
    expect([byName('Police 1').at, byName('Police 1').actions]).toEqual([byName('Harvey').at, 0]);
  });

  it('全速前進失敗就停下；4～5 個地點 2 顆懲罰骰', () => {
    policeScene();
    run((x) => floorIt(x, id('Police 1'), 5));
    expect(tagsFor(d, id('Police 1'))).toEqual([{ kind: 'pedal', dice: 2 }]);
    run((x) => crossObstacle(x, id('Police 1'), false, 0, 0));
    expect([byName('Police 1').at, byName('Police 1').actions]).toEqual([2, 1]);
    expect(tagsFor(d, id('Police 1'))).toEqual([]);
    run((x) => stepForward(x, id('Police 1')));
    expect([byName('Police 1').at, byName('Police 1').actions]).toEqual([3, 0]);
  });

  it('衝撞障礙：每 1 點體格擲 1D10', () => {
    policeScene();
    run((x) => placeObstacle(x, 0, barrier('roadblock', 30)));
    run((x) =>
      smashBarrier(x, id('Police 1'), null, seq(...[3, 4, 5, 6, 7].map((v) => face(v, 10)))),
    );
    expect(d.spots[0].obstacle?.hp).toBe(5);
    expect(last(2)[0]).toBe('Police 1 衝撞障礙：5D10＝25（3＋4＋5＋6＋7）');
  });

  it('停在險境前的載具還是輪到它；通過後走完全速前進', () => {
    policeScene();
    run((x) =>
      placeObstacle(x, 3, {
        kind: 'hazard',
        name: 'roadworks',
        skill: '',
        level: 'regular',
        notes: '',
        hp: null,
        hpMax: null,
      }),
    );
    run((x) => floorIt(x, id('Harvey'), 3));
    expect([byName('Harvey').at, byName('Harvey').actions]).toEqual([3, 0]);
    expect(whoseTurn(d)?.name).toBe('Harvey');
    run((x) => crossObstacle(x, id('Harvey'), true));
    expect([byName('Harvey').at, byName('Harvey').actions, byName('Harvey').debt]).toEqual([
      6, 0, 0,
    ]);
    expect(whoseTurn(d)?.name).toBe('Police 1');
  });

  it.each([
    ['打破障礙', (x: ChaseData) => smashBarrier(x, id('Police 1'), 5)],
    ['其他行動', (x: ChaseData) => freeAction(x, id('Police 1'), 'fires')],
    ['下一輪', (x: ChaseData) => nextRound(x)],
    ['拿掉險境', (x: ChaseData) => clearObstacle(x, 1)],
    ['放到別的地點', (x: ChaseData) => placeAt(x, id('Police 1'), 4)],
    ['移動', (x: ChaseData) => stepForward(x, id('Police 1'))],
  ])('全速前進停下之後，%s就結束加速', (_name, end) => {
    policeScene();
    run((x) => floorIt(x, id('Police 1'), 3));
    expect(byName('Police 1').pedal).toBe(2);
    run((x) => {
      x.spots[1].obstacle = barrier('gate', 20);
    });
    run((x) => end(x));
    expect(byName('Police 1').pedal).toBe(0);
    expect(tagsFor(d, id('Police 1')).some((t) => t.kind === 'pedal')).toBe(false);
  });

  /** 警車追 Harvey，Hilda 搭 Harvey 的車 */
  function riderScene() {
    d = blankChase();
    enter(
      car('Harvey', 'fleeing', { dex: 70, mov: 14 }),
      racer('Hilda', 'fleeing', { dex: 60, mov: 7, speed: 0 }, { rider: 'id-Harvey' }),
      car('Police 1', 'pursuer', { dex: 50, mov: 15 }),
    );
    speeds(['Harvey', 'success'], ['Police 1', 'success']);
    run((x) => launch(x));
  }

  it('乘客不算最慢的 MOV、跟著載具、依 DEX 行動一次', () => {
    riderScene();
    expect(d.std.slowest).toBe(14);
    expect([byName('Harvey').actions, byName('Police 1').actions, byName('Hilda').actions]).toEqual(
      [1, 2, 0],
    );
    expect(actionsPerRound(d, byName('Hilda'))).toBe(0);
    expect(byName('Hilda').riderAction).toBe(true);
    expect(byName('Hilda').at).toBe(byName('Harvey').at);
    expect(tagsFor(d, id('Hilda'))).toEqual([{ kind: 'rider', car: 'Harvey', ready: true }]);
    expect(order()).toEqual(['Harvey', 'Hilda', 'Police 1']);
    run((x) => stepForward(x, id('Harvey')));
    expect(byName('Hilda').at).toBe(byName('Harvey').at);
    expect(whoseTurn(d)?.name).toBe('Hilda');
  });

  it('乘客導航成功：下一次全速前進少 1 顆懲罰骰（用過就沒了）', () => {
    riderScene();
    run((x) => navigateFor(x, id('Hilda'), true));
    expect(byName('Hilda').riderAction).toBe(false);
    expect(last()[0]).toBe('Hilda 幫 Harvey 導航成功：下一次全速前進少 1 顆懲罰骰');
    run((x) => floorIt(x, id('Harvey'), 4));
    expect(last()[0]).toContain('（險境 1 顆懲罰骰）');
    run((x) => nextRound(x));
    run((x) => floorIt(x, id('Harvey'), 4));
    expect(last()[0]).toContain('（險境 2 顆懲罰骰）');
  });

  it('乘客的行動用一次就結束這一輪，不會欠', () => {
    riderScene();
    run((x) => stepForward(x, id('Harvey')));
    expect(whoseTurn(d)?.name).toBe('Hilda');
    run((x) => freeAction(x, id('Hilda'), 'fires at the police'));
    expect([byName('Hilda').actions, byName('Hilda').debt, byName('Hilda').riderAction]).toEqual([
      0,
      0,
      false,
    ]);
    expect(whoseTurn(d)?.name).toBe('Police 1');
    run((x) => nextRound(x));
    expect(byName('Hilda').riderAction).toBe(true);
  });

  it('乘客的標示：準備中不寫行動；用過了寫「用掉了」', () => {
    d = blankChase();
    enter(
      car('Harvey', 'fleeing', { dex: 70 }),
      racer('Hilda', 'fleeing', { dex: 60, mov: 7 }, { rider: 'id-Harvey' }),
    );
    expect(tagsFor(d, id('Hilda'))).toEqual([{ kind: 'rider', car: 'Harvey', ready: null }]);
    riderScene();
    run((x) => navigateFor(x, id('Hilda'), true));
    expect(tagsFor(d, id('Hilda'))).toEqual([{ kind: 'rider', car: 'Harvey', ready: false }]);
  });

  it('改地點時乘客跟著（一步）；改體格與 HP 時沒有最大值的當成最大值', () => {
    riderScene();
    const start = byName('Harvey').at;
    run((x) => editMember(x, id('Harvey'), { at: start + 3, debt: 1 }));
    expect([byName('Harvey').at, byName('Hilda').at, byName('Harvey').debt]).toEqual([
      start + 3,
      start + 3,
      1,
    ]);
    expect(last()[0]).toBe(`Harvey 的資料改了：地點 地點 ${start + 4}、欠下的行動 1`);
    d = blankChase();
    enter(racer('Harvey', 'fleeing', { dex: 55, mov: 8, speed: 50 }));
    run((x) => editMember(x, id('Harvey'), { build: 4, hp: 10 }));
    expect([byName('Harvey').buildMax, byName('Harvey').hpMax]).toEqual([4, 10]);
  });

  it('FLOOR_IT_RANGE 是 2～5', () => {
    expect([...FLOOR_IT_RANGE]).toEqual([2, 3, 4, 5]);
  });
});

describe('中途加入（規格 3.4）', () => {
  it('新的最慢的人：大家的移動行動跟著加，已經用掉的照樣用掉', () => {
    apartmentScene();
    run((x) => stepForward(x, id('Cultist A')));
    run((x) => lateJoin(x, racer('Old Man', 'fleeing', { dex: 40, mov: 5, speed: 40 }), 6, 'fail'));
    const old = byName('Old Man');
    expect(old.at).toBe(6);
    expect(effMov(old)).toBe(4);
    expect(actionsPerRound(d, byName('Cultist A'))).toBe(4);
    expect(byName('Cultist A').actions).toBe(3);
    expect(byName('Harvey').actions).toBe(2);
    expect(old.actions).toBe(1);
  });

  it('太慢的追的人加入不了（不改任何東西）', () => {
    apartmentScene();
    expect(
      run((x) => lateJoin(x, racer('Cultist D', 'pursuer', { dex: 50, mov: 5 }), 0, 'fail')),
    ).toBe('too-slow');
    expect(d.std.tooSlow).toEqual(['Cultist D']);
    expect(d.members.some((m) => m.name === 'Cultist D')).toBe(false);
    expect(d.std.slowest).toBe(5);
    expect(byName('Harvey').actions).toBe(1);
  });

  it('和逃的一方最慢的人一樣快的追的人可以加入', () => {
    apartmentScene();
    run((x) => lateJoin(x, racer('Cultist D', 'pursuer', { dex: 50, mov: 5 }), 1, 'success'));
    expect(d.std.tooSlow).toEqual([]);
    expect(byName('Cultist D').actions).toBe(1);
  });

  it('離開不重算移動行動', () => {
    apartmentScene();
    run((x) => withdraw(x, id('Harvey')));
    expect(d.members.some((m) => m.name === 'Harvey')).toBe(false);
    expect(d.std.slowest).toBe(5);
    expect(byName('Cultist A').actions).toBe(3);
    run((x) => nextRound(x));
    expect(byName('Cultist A').actions).toBe(3);
    expect(last(2)[0]).toBe('Harvey 離開追逐');
  });

  it('KP 排過順序之後中途加入的人照 DEX 插進去', () => {
    d = blankChase();
    enter(racer('Harvey', 'fleeing', { dex: 55 }), racer('Cultist', 'pursuer', { dex: 30 }));
    speeds(['Harvey', 'success'], ['Cultist', 'success']);
    run((x) => launch(x));
    run((x) => setOrder(x, ['Harvey', 'Cultist'].map(id)));
    run((x) => lateJoin(x, racer('Ghoul', 'pursuer', { dex: 90 }), 0, 'success'));
    expect(order()).toEqual(['Ghoul', 'Harvey', 'Cultist']);
  });

  it('NPC 中途加入時面板內擲速度檢定', () => {
    apartmentScene();
    run((x) =>
      lateJoin(
        x,
        racer('Hound', 'pursuer', { dex: 60, mov: 10, speed: 50 }),
        0,
        null,
        digits(5, 0),
      ),
    );
    expect(byName('Hound').speedResult).toBe('extreme');
  });

  it('乘客中途加入：不改最慢的 MOV，跟著載具；新的最慢的人不給乘客移動行動', () => {
    d = blankChase();
    enter(
      car('Harvey', 'fleeing', { dex: 70, mov: 14 }),
      car('Police 1', 'pursuer', { dex: 50, mov: 15 }),
    );
    speeds(['Harvey', 'success'], ['Police 1', 'success']);
    run((x) => launch(x));
    run((x) =>
      lateJoin(x, racer('Hilda', 'fleeing', { dex: 60, mov: 7 }, { rider: id('Harvey') }), 0, null),
    );
    expect(d.std.slowest).toBe(14);
    expect(byName('Hilda').at).toBe(byName('Harvey').at);
    expect([byName('Hilda').actions, byName('Hilda').riderAction]).toEqual([0, true]);
    run((x) => lateJoin(x, car('Truck', 'fleeing', { mov: 12 }), 0, 'success'));
    expect(byName('Police 1').actions).toBe(4);
    expect(byName('Hilda').actions).toBe(0);
  });

  it('判斷太慢時不算乘客', () => {
    d = blankChase();
    enter(
      car('Harvey', 'fleeing', { dex: 70, mov: 14 }),
      racer('Hilda', 'fleeing', { dex: 60, mov: 7 }, { rider: 'id-Harvey' }),
      car('Police 1', 'pursuer', { dex: 50, mov: 15 }),
    );
    speeds(['Harvey', 'success'], ['Police 1', 'success']);
    run((x) => launch(x));
    run((x) => lateJoin(x, racer('Biker', 'pursuer', { dex: 50, mov: 10 }), 0, 'success'));
    expect(d.std.tooSlow).toEqual(['Biker']);
  });
});

describe('存檔（規格 3.8）', () => {
  it('進行中的狀態存檔讀回來相同', () => {
    apartmentScene();
    run((x) => stepForward(x, id('Harvey')));
    run((x) => confirmTie(x, [id('Cultist A'), id('Cultist B'), id('Cultist C')]));
    const back = sanitizeData(JSON.parse(JSON.stringify(d)));
    expect(back).toEqual(d);
  });

  it('壞掉的值整理掉：乘客搭的不是載具、地點超出範圍', () => {
    duel('fail', 'fail');
    const raw = JSON.parse(JSON.stringify(d));
    raw.members[0].rider = raw.members[1].id;
    raw.members[1].at = 999;
    raw.std.order = ['nobody', raw.members[0].id];
    const back = sanitizeData(raw) as ChaseData;
    expect(back.members[0].rider).toBeNull();
    expect(back.members[1].at).toBe(back.spots.length - 1);
    expect(back.std.order).toEqual([raw.members[0].id]);
    expect(sanitizeData('x')).toBeNull();
  });
});
