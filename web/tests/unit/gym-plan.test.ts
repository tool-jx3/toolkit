/** 訓練表與紀錄（gym-plan）：排一週、換動作、份量、啞鈴重量、紀錄、圖與文字。規格 docs/refactor/specs/gym-plan.md 第 6 節。 */
import { describe, expect, it } from 'vitest';
import { clipOf, TOOLS } from '@/tools/gym-motion/catalog';
import { planText, progressPicture, ticksOf, weekPicture } from '@/tools/gym-motion/gym-plan/art';
import {
  addClip,
  addEntry,
  bestByDay,
  initialDoc,
  isDate,
  lastOf,
  normalize,
  type PlanDoc,
  replan,
  swapItem,
  today,
} from '@/tools/gym-motion/gym-plan/model';
import {
  doseText,
  GOALS,
  KITS,
  MAX_DAYS,
  MAX_ITEMS,
  MIN_DAYS,
  makePlan,
  oftenOf,
  POOLS,
  SLOTS,
  slotOf,
  swapFor,
} from '@/tools/gym-motion/gym-plan/program';
import {
  forReps,
  LEVELS,
  LIFTS,
  oneRep,
  pairsFor,
  startFor,
  startWith,
  toKg,
  toUnit,
  usefulWeight,
} from '@/tools/gym-motion/gym-plan/weights';

let n = 0;
const id = () => `i${n++}`;
const clip = (v: string) => clipOf(v)!;
const set = (d: PlanDoc, more: Partial<PlanDoc>): PlanDoc => {
  Object.assign(d, more);
  replan(d);
  return d;
};

describe('排一週', () => {
  it('表裡的動作都在動作庫；徒手的不用重量，有啞鈴的不用槓鈴、滑輪、機器', () => {
    const has = (v: string, names: string[]) =>
      clip(v).tools.some((i) => names.includes(TOOLS[i]!));
    for (const s of SLOTS)
      for (const k of KITS)
        for (const v of POOLS[s][k]) {
          expect(clipOf(v), v).toBeTruthy();
          if (k === 'none') expect(has(v, ['槓鈴', '啞鈴', '壺鈴', '滑輪', '機器']), v).toBe(false);
          if (k === 'dumbbell') expect(has(v, ['槓鈴', '滑輪', '機器']), v).toBe(false);
        }
  });
  it('每一種設定：天數對、一天裡不重複、大肌群一週都練得到', () => {
    for (const kit of KITS)
      for (const goal of GOALS)
        for (let days = MIN_DAYS; days <= MAX_DAYS; days++)
          for (const turn of [0, 1, 2, 7]) {
            const plan = makePlan({ days, kit, goal, turn }, [], id);
            const what = [kit, goal, days, turn].join();
            expect(plan, what).toHaveLength(days);
            for (const d of plan) {
              const ids = d.items.map((x) => x.clip);
              expect(new Set(ids).size, what).toBe(ids.length);
              expect(ids.length, what).toBeGreaterThanOrEqual(5);
            }
            for (const o of oftenOf(plan)) expect(o.days, `${what} ${o.name}`).toBeGreaterThan(0);
          }
  });
  it('換一批會換動作；自己加的留著、份量也留著', () => {
    const d = initialDoc();
    const before = d.plan.flatMap((x) => x.items.map((i) => i.clip));
    set(d, { turn: 1 });
    expect(d.plan.flatMap((x) => x.items.map((i) => i.clip))).not.toEqual(before);
    expect(addClip(d, 'barbell-squat')).toMatch(/^第 \d 天/);
    d.plan.flatMap((x) => x.items).find((i) => i.clip === 'barbell-squat')!.own = '5 × 5';
    for (const days of [2, 5, 3]) {
      set(d, { days });
      const mine = d.plan.flatMap((x) => x.items).filter((i) => i.clip === 'barbell-squat');
      expect(mine).toHaveLength(1);
      expect(mine[0]).toMatchObject({ pick: true, own: '5 × 5' });
    }
  });
  it('都滿了就加不進去', () => {
    const d = set(initialDoc(), { days: 2 });
    for (const day of d.plan)
      while (day.items.length < MAX_ITEMS)
        day.items.push({ id: id(), clip: 'push-up', pick: false, own: '' });
    expect(addClip(d, 'barbell-squat')).toBeNull();
  });
  it('換一個：同一種、今天沒有的；每一格都換得了', () => {
    for (const kit of KITS)
      for (const s of SLOTS)
        for (const v of POOLS[s][kit]) expect(swapFor(v, kit, [v]), `${kit} ${v}`).toBeTruthy();
    const d = initialDoc();
    const day = d.plan[0]!;
    const old = day.items[0]!.clip;
    swapItem(d, day.id, day.items[0]!.id);
    expect(day.items[0]!.clip).not.toBe(old);
    expect(slotOf(clip(day.items[0]!.clip))).toBe(slotOf(clip(old)));
  });
  it('份量：目標不同、大小動作不同、單邊、秒數', () => {
    expect(doseText(clip('barbell-squat'), 'muscle')).toBe('3 組 × 8～12 下');
    expect(doseText(clip('barbell-squat'), 'strength')).toBe('4 組 × 4～6 下');
    expect(doseText(clip('barbell-curl'), 'fit')).toBe('2 組 × 12～15 下');
    expect(doseText(clip('dumbbell-single-arm-row'), 'muscle')).toBe('3 組 × 每邊 8～12 下');
    expect(doseText(clip('front-plank-on-elbows'), 'muscle')).toBe('3 組 × 30～45 秒');
    expect(doseText(clip('steady-state-ride'), 'fit')).toBe('15 分鐘');
    expect(doseText(clip('push-up'), 'muscle')).toBe('4 組 × 做到快做不動');
  });
});

describe('該拿多重', () => {
  const me = { sex: 'male', level: 'new', weight: 65, height: 170 } as const;
  it('練越久越重、大動作不比小動作輕；體重超過的部分只算一些', () => {
    for (const sex of ['male', 'female'] as const)
      for (const unit of ['kg', 'lb'] as const)
        for (const lift of LIFTS) {
          const w = LEVELS.map((level) => startWith({ ...me, sex, level }, lift, unit));
          expect(w).toEqual([...w].sort((a, b) => a - b));
          expect(w[0]).toBeGreaterThan(0);
        }
    expect(usefulWeight(me)).toBe(65);
    expect(usefulWeight({ weight: 120, height: 170 })).toBeCloseTo(91.35, 1);
    const pairs = pairsFor(me, 'kg');
    expect(pairs.map((p) => p.size)).toEqual([2, 4, 6, 9]);
    expect(pairs.flatMap((p) => p.lifts)).toEqual([...LIFTS]);
  });
  it('只有啞鈴動作才估；公斤與磅換來換去不會跑掉', () => {
    expect(startFor(clip('dumbbell-bench-press'), me, 'kg')).toBe(9);
    expect(startFor(clip('barbell-bench-press'), me, 'kg')).toBeNull();
    for (let lb = 5; lb < 500; lb += 5) expect(toUnit(toKg(lb, 'lb'), 'lb')).toBe(lb);
  });
  it('只做一下大約舉多重', () => {
    expect(oneRep(60, 10)).toBeCloseTo(80);
    expect(oneRep(100, 1)).toBe(100);
    expect(forReps(oneRep(60, 10), 10)).toBeCloseTo(60);
  });
});

describe('紀錄', () => {
  const log = (d: PlanDoc, c: string, date: string, kg: number, reps: number) =>
    addEntry(d, { clip: c, date, kg, n: reps });
  it('第一次不算新紀錄；變重、變多下才算；有重量和沒重量的不比', () => {
    const d = initialDoc();
    expect(log(d, 'barbell-squat', '2026-12-01', 60, 10)).toBe(false);
    expect(log(d, 'barbell-squat', '2026-12-03', 60, 10)).toBe(false);
    expect(log(d, 'barbell-squat', '2026-12-05', 70, 8)).toBe(true);
    expect(log(d, 'barbell-squat', '2026-12-05', 60, 11)).toBe(false);
    expect(log(d, 'push-up', '2026-12-05', 0, 12)).toBe(false);
    expect(log(d, 'push-up', '2026-12-06', 0, 15)).toBe(true);
    expect(log(d, 'push-up', '2026-12-07', 10, 8)).toBe(false);
    expect(log(d, 'push-up', '2026-12-08', 0, 40)).toBe(false);
    expect(bestByDay(d.log, 'push-up').map((p) => p.date)).toEqual(['2026-12-07']);
    expect(bestByDay(d.log, 'barbell-squat').map((p) => p.entry.kg)).toEqual([60, 60, 70]);
    expect(lastOf(d.log, 'barbell-squat')).toMatchObject({ kg: 70, n: 8 });
    expect(lastOf(d.log, 'pull-ups')).toBeNull();
  });
  it('補記以前的日期，順序還是由早到晚；秒數的動作看秒數', () => {
    const d = initialDoc();
    log(d, 'front-plank-on-elbows', '2026-12-05', 0, 60);
    log(d, 'front-plank-on-elbows', '2026-11-05', 0, 30);
    expect(bestByDay(d.log, 'front-plank-on-elbows').map((p) => p.score)).toEqual([30, 60]);
  });
  it('日期', () => {
    expect(today(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(isDate('2026-12-29')).toBe(true);
    expect(isDate('2026-13-40')).toBe(false);
  });
});

describe('專案檔', () => {
  it('壞的資料換回預設；不認得的動作、日期拿掉；存讀不變', () => {
    expect(normalize(null).plan).toHaveLength(3);
    const d = normalize({
      days: 9,
      kit: 'x',
      me: { weight: 9999, height: 'a' },
      log: [
        { clip: 'nope', date: '2026-12-01', n: 5 },
        { clip: 'push-up', date: '昨天', n: 5 },
        { clip: 'push-up', date: '2026-12-01', n: 5, kg: -3 },
      ],
    });
    expect(d.days).toBe(5);
    expect(d.plan).toHaveLength(5);
    expect(d.me).toMatchObject({ weight: 250, height: 170 });
    expect(d.log).toHaveLength(1);
    expect(d.log[0]).toMatchObject({ clip: 'push-up', kg: 0, n: 5 });
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
  it('gym-toolkit 才有的動作：這裡不顯示，原樣留在 kept，再存讀也不會不見', () => {
    const yoga = { id: 'a', clip: 'yoga-tree', date: '2027-01-02', kg: 0, n: 30 };
    const item = { id: 'b', clip: 'yoga-tree', pick: true, own: '' };
    const base = initialDoc();
    const day = base.plan[0]!;
    const d = normalize({
      ...base,
      log: [yoga],
      plan: [{ ...day, items: [...day.items, item] }, ...base.plan.slice(1)],
    });
    expect(d.log).toEqual([]);
    expect(d.plan).toEqual(base.plan);
    expect(d.kept).toEqual({ log: [yoga], items: [{ day: day.id, item }] });
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(normalize(base)).not.toHaveProperty('kept');
  });
});

describe('圖與文字', () => {
  it('一週的表是 A4；每種天數都放得下', () => {
    for (let days = MIN_DAYS; days <= MAX_DAYS; days++) {
      const d = set(initialDoc(), { days, goal: 'fit' });
      for (const day of d.plan)
        while (day.items.length < MAX_ITEMS)
          day.items.push({ id: id(), clip: 'push-up', pick: false, own: '' });
      const p = weekPicture(d);
      expect([p.width, p.height]).toEqual([1240, 1754]);
    }
  });
  it('進步的圖：沒有紀錄、一天、很多天都畫得出來；刻度包住資料', () => {
    const d = initialDoc();
    const c = clip('barbell-squat');
    expect(() => progressPicture(c, [], 'kg')).not.toThrow();
    for (let i = 1; i <= 28; i++) {
      addEntry(d, { clip: c.id, date: `2026-11-${String(i).padStart(2, '0')}`, kg: 40 + i, n: 8 });
      expect(() => progressPicture(c, bestByDay(d.log, c.id), 'lb')).not.toThrow();
    }
    for (const [lo, hi] of [
      [0, 1],
      [50, 60],
      [60, 60],
      [3, 987],
    ] as const) {
      const t = ticksOf(lo, hi);
      expect(t[0]).toBeLessThanOrEqual(lo);
      expect(t.at(-1)).toBeGreaterThanOrEqual(hi);
      expect(t.length).toBeGreaterThanOrEqual(2);
      expect(t.length).toBeLessThanOrEqual(7);
    }
  });
  it('複製成文字：標題、每一天、休息', () => {
    const text = planText(initialDoc());
    expect(text).toContain('一週的訓練表（一週 3 天・有啞鈴・練肌肉）');
    expect(text).toContain('【第 3 天　全身 C】');
    expect(text).toContain('・啞鈴高腳杯深蹲　3 組 × 8～12 下');
  });
});
