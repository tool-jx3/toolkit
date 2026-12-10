/**
 * CoC 追逐面板：簡易規則（移動點數；規格 1.7、3.7）。
 * 案例照 ModifyGG-cyber/coc7-mvp-chase（MIT）的 `src/__tests__/chaseState.test.ts` 改寫：同樣的骰值 → 同樣的狀態。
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
  type Side,
  type Spot,
} from '@/tools/coc-chase/model';
import { levelTarget } from '@/tools/coc-chase/rolls';
import {
  checkKind,
  checkValue,
  dexStandIn,
  mvpActor,
  mvpAdjust,
  mvpBegin,
  mvpChallenge,
  mvpEnlist,
  mvpFromMov,
  mvpHelp,
  mvpLose,
  mvpLuck,
  mvpNudge,
  mvpOrder,
  mvpPush,
  mvpRestart,
  mvpRoll,
  mvpSkip,
  mvpSpotBlocker,
  mvpWithdraw,
  mvpWound,
} from '@/tools/coc-chase/simple';
import { deleteSpot } from '@/tools/coc-chase/standard';

let d: ChaseData;
function run<R>(fn: (x: ChaseData) => R): R {
  let out: R | undefined;
  d = produce(d, (x) => {
    out = fn(x as ChaseData);
  });
  return out as R;
}

function blank(): void {
  d = blankChase();
  d.mode = 'simple';
}

function racer(
  name: string,
  side: Side,
  dex: number,
  mov = 8,
  wounded = false,
  luck: number | null = 50,
): Member {
  return {
    ...memberFrom({ ...blankProfile(), name, dex, mov, luck }, side, name),
    wounded,
  };
}
const enter = (m: Member) => run((x) => mvpEnlist(x, m));
const byId = (id: string) => d.members.find((m) => m.id === id) as Member;
function setSpot(i: number, patch: Partial<Spot>) {
  run((x) => {
    while (x.spots.length <= i)
      x.spots.push({
        id: `s${x.spots.length}`,
        name: '',
        text: '',
        obstacle: null,
        check: '',
        alt: '',
        level: 'regular',
      });
    Object.assign(x.spots[i], patch);
  });
}

/** 目前輪到的人對地點的挑戰擲出 total（值 value；照原作：骰值 ≤ 門檻＝通過） */
function rollNow(total: number, value: number) {
  const m = mvpActor(d) as Member;
  const c = run((x) =>
    mvpChallenge(x, x.members.find((y) => y.id === m.id) as Member),
  ) as NonNullable<ReturnType<typeof mvpChallenge>>;
  const target = levelTarget(value, c.level);
  return run((x) =>
    mvpRoll(x, {
      check: c.check,
      level: c.level,
      bonus: c.bonus,
      total,
      value,
      passed: total <= target,
    }),
  );
}

describe('簡易規則：移動點數與順序', () => {
  it('移動點數＝MOV，開始時重傷減半', () => {
    blank();
    enter(racer('a', 'fleeing', 50, 9));
    enter(racer('b', 'pursuer', 50, 9, true));
    expect([byId('a').mvp, byId('b').mvp]).toEqual([9, 4]);
    expect(mvpFromMov(7, true)).toBe(3);
    expect(d.log.at(-1)?.text).toBe('b（追的一方）加入，移動點數 4（重傷減半）');
  });

  it('逃的一方先、追的一方後，各自 DEX 高的先', () => {
    blank();
    enter(racer('p-slow', 'pursuer', 40));
    enter(racer('q-slow', 'fleeing', 30));
    enter(racer('p-fast', 'pursuer', 80));
    enter(racer('q-fast', 'fleeing', 70));
    expect(mvpOrder(d)).toEqual(['q-fast', 'q-slow', 'p-fast', 'p-slow']);
  });

  it('從第幾個地點起預設困難（新補的地點）', () => {
    blank();
    run((x) => {
      x.mvp.hardFrom = 3;
    });
    enter(racer('q', 'fleeing', 60));
    run((x) => mvpNudge(x, 'q', 1));
    run((x) => mvpNudge(x, 'q', 1));
    expect(d.spots.map((s) => s.level)).toEqual(['regular', 'regular', 'hard']);
  });

  it('要兩邊都有人才能開始', () => {
    blank();
    enter(racer('q', 'fleeing', 60));
    expect(run((x) => mvpBegin(x))).toBe(false);
    enter(racer('p', 'pursuer', 50));
    expect(run((x) => mvpBegin(x))).toBe(true);
    expect(d.round).toBe(1);
    expect(mvpActor(d)?.id).toBe('q');
  });
});

describe('簡易規則：挑戰的結果', () => {
  it('開羅市集的例子：打手退出、Julian 逃脫', () => {
    blank();
    enter(racer('Julian', 'fleeing', 60));
    enter(racer('Thug', 'pursuer', 55));
    run((x) => mvpBegin(x));
    setSpot(0, { name: '香料巷', check: 'DEX' });
    expect(rollNow(34, 60)).toBe('moved');
    setSpot(0, { level: 'hard' });
    expect(rollNow(71, 55)).toBe('pending');
    expect(d.mvp.failed?.target).toBe(27);
    expect(run((x) => mvpLose(x, 3))).toBe('moved');
    expect(d.round).toBe(2);
    setSpot(1, { name: '擁擠的廣場', check: '閃避' });
    expect(rollNow(62, 45)).toBe('pending');
    run((x) => mvpLose(x, 4));
    expect(rollNow(22, 40)).toBe('moved');
    setSpot(2, { name: '高牆', check: '攀爬', level: 'hard' });
    expect(rollNow(15, 40)).toBe('moved');
    expect(rollNow(48, 50)).toBe('pending');
    expect(run((x) => mvpLose(x, 5))).toBe('down');
    expect(byId('Julian')).toMatchObject({ mvp: 4, at: 3, status: 'escaped' });
    expect(byId('Thug')).toMatchObject({ mvp: 0, at: 2, status: 'out' });
    expect(d.mvp.outcome).toMatch(/Julian 逃脫/);
  });

  it('逃的人移動點數歸零馬上被抓，追的人不用擲', () => {
    blank();
    enter(racer('Q', 'fleeing', 60, 3));
    enter(racer('P', 'pursuer', 50));
    run((x) => mvpBegin(x));
    setSpot(0, { check: 'DEX' });
    rollNow(90, 60);
    expect(run((x) => mvpLose(x, 4))).toBe('down');
    expect(d.mvp.outcome).toMatch(/Q 被抓/);
    expect(mvpActor(d)).toBeNull();
  });

  it('另一個追的人還有移動點數時追逐繼續', () => {
    blank();
    enter(racer('Q', 'fleeing', 60));
    enter(racer('P1', 'pursuer', 50, 2));
    enter(racer('P2', 'pursuer', 40));
    run((x) => mvpBegin(x));
    setSpot(0, { check: 'DEX' });
    rollNow(10, 60);
    rollNow(99, 50);
    run((x) => mvpLose(x, 6));
    expect(d.mvp.outcome).toBe('');
    expect(mvpActor(d)?.id).toBe('P2');
  });

  it('花幸運補差通過（扣掉幸運）', () => {
    blank();
    enter(racer('Q', 'fleeing', 60));
    enter(racer('P', 'pursuer', 50));
    run((x) => mvpBegin(x));
    setSpot(0, { check: '閃避' });
    run((x) => {
      (x.members[0] as Member).skills = [{ name: '閃避', value: 45 }];
    });
    rollNow(62, 45);
    expect(d.mvp.failed?.luck).toBe(17);
    expect(run((x) => mvpLuck(x))).toBe(true);
    expect(byId('Q')).toMatchObject({ mvp: 8, at: 1, luck: 33 });
  });

  it('幸運不夠時不能花', () => {
    blank();
    enter(racer('Q', 'fleeing', 60, 8, false, 10));
    enter(racer('P', 'pursuer', 50));
    run((x) => mvpBegin(x));
    setSpot(0, { check: 'DEX' });
    rollNow(90, 60);
    expect(run((x) => mvpLuck(x))).toBe(false);
    expect(d.mvp.failed?.id).toBe('Q');
  });

  it('孤注一擲又失敗：退出（逃的人被抓），移動點數不扣', () => {
    blank();
    enter(racer('Q', 'fleeing', 60));
    enter(racer('P', 'pursuer', 50));
    run((x) => mvpBegin(x));
    setSpot(0, { check: '攀爬' });
    rollNow(70, 40);
    expect(d.mvp.failed?.canPush).toBe(true);
    expect(run((x) => mvpPush(x))).toBe(true);
    expect(d.mvp.pushed?.check).toBe('攀爬');
    expect(rollNow(80, 40)).toBe('out');
    expect(byId('Q')).toMatchObject({ status: 'caught', mvp: 8 });
  });

  it('屬性的挑戰不能孤注一擲；幸運檢定不能花幸運', () => {
    blank();
    enter(racer('Q', 'fleeing', 60));
    enter(racer('P', 'pursuer', 50));
    run((x) => mvpBegin(x));
    setSpot(0, { check: 'DEX' });
    rollNow(90, 60);
    expect(run((x) => mvpPush(x))).toBe(false);
    run((x) => mvpLose(x, 1));
    setSpot(0, { check: '幸運' });
    rollNow(90, 50);
    expect(d.mvp.failed).toMatchObject({ luck: null, canPush: false });
  });

  it('只按了「失敗」（沒有骰值）時不能花幸運', () => {
    blank();
    enter(racer('Q', 'fleeing', 60));
    enter(racer('P', 'pursuer', 50));
    run((x) => mvpBegin(x));
    setSpot(0, { check: '閃避' });
    run((x) =>
      mvpRoll(x, {
        check: '閃避',
        level: 'regular',
        bonus: 0,
        total: null,
        value: null,
        passed: false,
      }),
    );
    expect(d.mvp.failed).toMatchObject({ luck: null, canPush: true });
  });

  it('先跑了一段：追的一方只有第一個挑戰 1 顆懲罰骰；邊跑邊開槍再 1 顆', () => {
    blank();
    enter(racer('Q', 'fleeing', 60));
    enter(racer('P', 'pursuer', 50));
    run((x) => {
      x.mvp.headStart = true;
    });
    run((x) => mvpBegin(x));
    setSpot(0, { check: 'DEX' });
    rollNow(10, 60);
    const p = mvpActor(d) as Member;
    expect(mvpChallenge(d, p)?.bonus).toBe(-1);
    expect(mvpChallenge(d, p, { shooting: true, bonus: -1 })?.bonus).toBe(-2);
    rollNow(10, 50);
    setSpot(1, { check: 'DEX' });
    rollNow(10, 60);
    expect(mvpChallenge(d, mvpActor(d) as Member)?.bonus).toBe(0);
  });

  it('幫忙倒下的同伴：幫忙的人付 1 點、下一個挑戰 1 顆懲罰骰', () => {
    blank();
    enter(racer('Q1', 'fleeing', 70, 2));
    enter(racer('Q2', 'fleeing', 60));
    enter(racer('P', 'pursuer', 50));
    run((x) => mvpBegin(x));
    setSpot(0, { check: 'DEX' });
    rollNow(99, 70);
    run((x) => mvpLose(x, 5));
    expect(byId('Q1').status).toBe('caught');
    expect(run((x) => mvpHelp(x, 'Q2', 'Q1'))).toBeNull();
    expect(byId('Q1')).toMatchObject({ status: 'active', mvp: 1 });
    expect(byId('Q2')).toMatchObject({ mvp: 7, nextPenalty: 1 });
    expect(mvpActor(d)?.id).toBe('Q2');
    expect(run((x) => mvpHelp(x, 'Q2', 'P'))).toBe('只能幫同一邊的人。');
  });

  it('追逐中受了重傷：移動點數減半', () => {
    blank();
    enter(racer('Q', 'fleeing', 60, 7));
    enter(racer('P', 'pursuer', 50));
    run((x) => mvpBegin(x));
    run((x) => mvpWound(x, 'Q'));
    expect(byId('Q').mvp).toBe(3);
    expect(d.log.at(-1)?.text).toBe('Q 受了重傷：移動點數 7 → 3');
  });

  it('不移動、離開與 KP 調整都照順序走', () => {
    blank();
    enter(racer('Q', 'fleeing', 60));
    enter(racer('P1', 'pursuer', 50));
    enter(racer('P2', 'pursuer', 40));
    run((x) => mvpBegin(x));
    run((x) => mvpSkip(x, '躲起來'));
    expect(mvpActor(d)?.id).toBe('P1');
    expect(d.log.at(-1)?.text).toBe('Q 這一回合不移動：躲起來');
    run((x) => mvpWithdraw(x, 'P1'));
    expect(mvpActor(d)?.id).toBe('P2');
    run((x) => mvpAdjust(x, 'P2', { status: 'out' }));
    expect(d.mvp.outcome).toMatch(/Q 逃脫/);
  });

  it('重新開始：同樣的人與地點，回到地點 1、移動點數回滿；KP 往前往後挪', () => {
    blank();
    setSpot(0, { check: 'DEX' });
    setSpot(1, { name: '牆', check: '攀爬', level: 'hard' });
    enter(racer('q', 'fleeing', 60, 8));
    enter(racer('p', 'pursuer', 50, 7));
    run((x) => {
      x.mvp.headStart = true;
    });
    run((x) => mvpBegin(x));
    rollNow(10, 60);
    rollNow(99, 50);
    run((x) => mvpLose(x, 7));
    expect(d.mvp.outcome).toMatch(/逃脫/);
    run((x) => mvpNudge(x, 'q', -1));
    expect(byId('q').at).toBe(0);
    expect(run((x) => mvpNudge(x, 'q', -1))).toBe(false);
    run((x) => mvpNudge(x, 'q', 1));
    expect(byId('q').at).toBe(1);
    run((x) => mvpRestart(x));
    expect(d.round).toBe(0);
    expect(d.mvp.outcome).toBe('');
    expect(d.members.map((m) => [m.id, m.at, m.mvp, m.status, m.nextPenalty])).toEqual([
      ['q', 0, 8, 'active', 0],
      ['p', 0, 7, 'active', 0],
    ]);
    expect(d.spots[1]).toMatchObject({ name: '牆', level: 'hard' });
    run((x) => mvpBegin(x));
    expect(mvpActor(d)?.id).toBe('q');
  });

  it('刪地點：後面的往前補；有人站著、只剩一個時不行', () => {
    blank();
    setSpot(0, { check: 'DEX' });
    setSpot(1, { check: '攀爬' });
    setSpot(2, { name: '運河', check: '閃避' });
    setSpot(3, { check: 'DEX' });
    enter(racer('q', 'fleeing', 60));
    enter(racer('p', 'pursuer', 50, 7));
    run((x) => {
      (x.members[0] as Member).at = 2;
    });
    expect(mvpSpotBlocker(d, 0)).toBe('p 還在這個地點，先把人移開。');
    expect(mvpSpotBlocker(d, 1)).toBeNull();
    run((x) => deleteSpot(x, 1));
    expect(d.spots.map((s) => [s.name, s.check])).toEqual([
      ['', 'DEX'],
      ['運河', '閃避'],
      ['', 'DEX'],
    ]);
    expect(d.members.map((m) => m.at)).toEqual([1, 0]);
  });
});

describe('簡易規則：挑戰的值', () => {
  const m = {
    ...memberFrom(
      {
        ...blankProfile(),
        name: 'x',
        dex: 65,
        luck: 40,
        chars: { CON: 55 },
        skills: [
          { name: '閃避', value: 32 },
          { name: '汽車駕駛', value: 45 },
        ],
      },
      'fleeing',
    ),
  };

  it('屬性、幸運、技能（完全相同或唯一包含）', () => {
    expect(checkKind('DEX')).toBe('char');
    expect(checkKind('敏捷')).toBe('char');
    expect(checkKind('幸運')).toBe('luck');
    expect(checkKind('攀爬')).toBe('skill');
    expect(checkValue(m, 'dex').value).toBe(65);
    expect(checkValue(m, 'CON').value).toBe(55);
    expect(checkValue(m, 'STR').value).toBeNull();
    expect(checkValue(m, '幸運').value).toBe(40);
    expect(checkValue(m, '閃避').value).toBe(32);
    expect(checkValue(m, '駕駛').value).toBe(45);
  });

  it('沒有這項技能：NPC 用 DEX 代替（全部、一半、五分之一），調查員由 KP 填', () => {
    expect(dexStandIn(65, 'full')).toBe(65);
    expect(dexStandIn(65, 'half')).toBe(32);
    expect(dexStandIn(65, 'fifth')).toBe(13);
    expect(checkValue(m, '攀爬')).toEqual({ value: 32, standIn: true });
    expect(checkValue({ ...m, pc: true }, '攀爬')).toEqual({ value: null, standIn: false });
  });

  it('失去 1D6 沒填時擲骰（寫進日誌）', () => {
    blank();
    enter(racer('Q', 'fleeing', 60));
    enter(racer('P', 'pursuer', 50));
    run((x) => mvpBegin(x));
    setSpot(0, { check: 'DEX' });
    rollNow(90, 60);
    const four: RandomSource = () => (4 - 0.5) / 6;
    run((x) => mvpLose(x, null, four));
    expect(byId('Q').mvp).toBe(4);
    expect(d.log.slice(-2).map((l) => l.text)).toEqual([
      'Q 失去的移動點數：1D6＝4',
      'Q 失去 4 點移動點數（8 → 4），照樣前進',
    ]);
  });
});
