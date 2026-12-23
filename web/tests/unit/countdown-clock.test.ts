/** 直播倒數時鐘：網址的格式、目標時刻與時區、節日、設定整理、離線檔的函式自給自足、每一種組合都畫得出來 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ADDRESS_MAX,
  addressHash,
  PANEL_HASH,
  readAddress,
} from '@/tools/countdown-clock/clock/address';
import { drawClock } from '@/tools/countdown-clock/clock/draw';
import { type Ctx, makeKit } from '@/tools/countdown-clock/clock/kit';
import { goalOf, runClock } from '@/tools/countdown-clock/clock/run';
import { PAINTERS } from '@/tools/countdown-clock/clock/scenes';
import {
  BASE,
  BURST_IDS,
  type ClockSpec,
  charsOf,
  cleanAt,
  cleanSpec,
  fontSheetUrl,
  LIMITS,
  LOOKS,
  lookOf,
  SCENE_IDS,
  SHAPE_IDS,
  SHAPES,
  TEXT_MAX,
  ZONE_IDS,
} from '@/tools/countdown-clock/clock/spec';
import {
  initialDoc,
  normalize,
  OCCASIONS,
  occasion,
  spanText,
  specOf,
} from '@/tools/countdown-clock/model';

const FULL: ClockSpec = {
  scene: 'eye',
  shape: 'wide',
  at: '2027-02-06T00:30',
  zone: 'Asia/Tokyo',
  early: 4.5,
  rise: 90,
  final: 5,
  from: 30,
  after: 600,
  burst: 'petals',
  units: 'words',
  now: true,
  motion: false,
  label: '距離開團還有',
  big: '開團',
  sub: '請各位玩家就位',
  accent: '#12ab34',
  font: { family: 'Noto Serif TC', weight: 900, web: true },
};

/** 只記下呼叫了什麼的假畫布 */
function recorder(): { ctx: Ctx; log: string[]; words: () => string[] } {
  const log: string[] = [];
  const gradient = {
    addColorStop: (at: number, color: string) => {
      if (!(at >= 0 && at <= 1)) throw new Error(`漸層的位置 ${at}`);
      log.push(`stop ${at} ${color}`);
    },
  };
  const state: Record<string, unknown> = { globalAlpha: 1 };
  const ctx = new Proxy(state, {
    get(target, key: string) {
      if (key in target) return target[key];
      if (key === 'measureText') return (text: string) => ({ width: Array.from(text).length * 20 });
      return (...args: unknown[]) => {
        for (const a of args)
          if (typeof a === 'number' && !Number.isFinite(a)) throw new Error(`${key}(${args})`);
        if (key === 'arc' && (args[2] as number) < 0) throw new Error('半徑是負的');
        log.push(`${key} ${args.join(',')}`);
        return key.startsWith('create') ? gradient : undefined;
      };
    },
    set(target, key: string, value) {
      if (typeof value === 'string' && /NaN|undefined/.test(value))
        throw new Error(`${key}=${value}`);
      target[key] = value;
      log.push(`${key}=${value}`);
      return true;
    },
  });
  return {
    ctx: ctx as unknown as Ctx,
    log,
    words: () => log.filter((l) => l.startsWith('fillText')).map((l) => l.split(/[ ,]/)[1]),
  };
}
const draw = (spec: ClockSpec, left: number, test = false) => {
  const r = recorder();
  drawClock(makeKit(), r.ctx, SHAPES[spec.shape], spec, lookOf(spec), PAINTERS[spec.scene], {
    left,
    clock: spec.now ? '23:58' : '',
    test,
  });
  return r;
};
const say = (spec: Partial<ClockSpec>, left: number) =>
  draw({ ...BASE, label: '還有', big: '2027', sub: '新年快樂', ...spec }, left)
    .words()
    .join('');

describe('網址', () => {
  it('寫出去再讀回來一樣；和預設相同的不寫', () => {
    expect(readAddress(addressHash(FULL))).toEqual({ ok: true, spec: FULL });
    expect(readAddress(addressHash(BASE))).toEqual({ ok: true, spec: BASE });
    expect(addressHash(BASE)).toBe('#1.e30');
    const longest = cleanSpec({
      ...FULL,
      label: '字'.repeat(99),
      big: '字'.repeat(99),
      sub: '字'.repeat(99),
      font: { family: '字'.repeat(80), weight: 900, web: false },
    });
    expect(addressHash(longest).length).toBeLessThan(ADDRESS_MAX);
    expect(readAddress(addressHash(longest))).toEqual({ ok: true, spec: longest });
  });
  it('版本 1 的網址以後都要讀得懂（已經貼進 OBS 的）', () => {
    const old =
      '#1.eyJzIjoiY2l0eSIsImYiOiJ3aWRlIiwiYSI6IjIwMjctMDItMDZUMDA6MDAiLCJlIjo1LCJsIjoi6YKE5pyJIiwiZyI6IjIwMjcifQ';
    expect(readAddress(old)).toEqual({
      ok: true,
      spec: {
        ...BASE,
        scene: 'city',
        shape: 'wide',
        at: '2027-02-06T00:00',
        early: 5,
        label: '還有',
        big: '2027',
      },
    });
  });
  it('讀不懂的說得出原因', () => {
    expect(readAddress('')).toEqual({ ok: false, reason: 'empty' });
    expect(readAddress('#2.e30')).toEqual({ ok: false, reason: 'newer' });
    for (const bad of [
      '#1.',
      '#1.W10',
      '#1.abc',
      '#x',
      PANEL_HASH,
      `#1.${'a'.repeat(ADDRESS_MAX)}`,
    ])
      expect(readAddress(bad), bad.slice(0, 20)).toEqual({ ok: false, reason: 'broken' });
  });
});

describe('設定整理', () => {
  it('怪東西變回預設，數字夾在範圍裡，字不超過長度', () => {
    expect(cleanSpec(null)).toEqual(BASE);
    const s = cleanSpec({
      scene: 'x',
      at: '2027-02-30T00:00',
      early: 999,
      rise: Number.NaN,
      label: `a\u202eb\n${'c'.repeat(99)}`,
      accent: 'red',
      font: { family: '"};body{', weight: 1 },
    });
    expect(s).toMatchObject({ scene: 'sea', at: BASE.at, early: LIMITS.early[1], rise: BASE.rise });
    expect(s.label).toHaveLength(TEXT_MAX.label);
    expect(s.label.startsWith('a b ')).toBe(true);
    expect(s.accent).toBe('');
    expect(s.font).toBeNull();
    expect(cleanAt('2028-02-29T23:59')).toBe('2028-02-29T23:59');
    for (const bad of ['2027-02-29T00:00', '2027-13-01T00:00', '2027-01-01T24:00', '2027-01-01'])
      expect(cleanAt(bad, 'no')).toBe('no');
  });
  it('字型：場景的、自己的 Google 字型、電腦字型', () => {
    expect(fontSheetUrl(BASE)).toContain('family=Noto+Serif+TC:wght@900');
    expect(
      fontSheetUrl({ ...BASE, font: { family: 'DFKai', weight: 400, web: false } }),
    ).toBeNull();
    expect(charsOf({ ...BASE, label: '還剩' })).toContain('剩');
  });
});

describe('目標時刻', () => {
  it('各個時區，夏令時間也對', () => {
    const at = (s: string) => new Date(s).toISOString();
    const goal = (when: string, zone: ClockSpec['zone']) =>
      new Date(goalOf(when, zone)).toISOString();
    expect(goal('2027-01-01T00:00', 'Asia/Taipei')).toBe(at('2026-12-31T16:00:00Z'));
    expect(goal('2027-01-01T00:00', 'Asia/Tokyo')).toBe(at('2026-12-31T15:00:00Z'));
    expect(goal('2027-01-01T00:00', 'America/New_York')).toBe(at('2027-01-01T05:00:00Z'));
    expect(goal('2027-07-01T20:00', 'America/New_York')).toBe(at('2027-07-02T00:00:00Z'));
    expect(goal('2027-01-01T00:00', 'Australia/Sydney')).toBe(at('2026-12-31T13:00:00Z'));
    /* 倫敦 2027-03-28 凌晨一點撥快一小時：前後各一個 */
    expect(goal('2027-03-28T00:30', 'Europe/London')).toBe(at('2027-03-28T00:30:00Z'));
    expect(goal('2027-03-28T03:00', 'Europe/London')).toBe(at('2027-03-28T02:00:00Z'));
    expect(goalOf('2027-01-01T00:00', 'local')).toBe(new Date(2027, 0, 1).getTime());
    for (const zone of ZONE_IDS) expect(Number.isFinite(goalOf(BASE.at, zone)), zone).toBe(true);
  });
  it('節日是下一次的那一天', () => {
    const now = new Date(2026, 11, 23, 19, 30);
    expect(OCCASIONS.map((id) => occasion(id, now).at)).toEqual([
      '2027-01-01T00:00',
      '2027-02-06T00:00',
      '2026-12-25T00:00',
      '2027-10-31T00:00',
      '2026-12-23T20:00',
    ]);
    expect(occasion('session', new Date(2026, 11, 31, 20, 0)).at).toBe('2027-01-01T20:00');
    expect(occasion('newYear', new Date(2027, 0, 1, 0, 5))).toMatchObject({
      at: '2028-01-01T00:00',
      big: '2028',
    });
    expect(occasion('lunar', new Date(2027, 5, 1)).at).toBe('2028-01-26T00:00');
  });
  it('存檔讀回來一樣；文字說明', () => {
    const d = initialDoc();
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(specOf(d).font).toBeNull();
    const own = { ...d, font: { source: 'google' as const, family: 'Noto Serif TC', weight: 850 } };
    expect(specOf(normalize(own)).font?.web).toBe(true);
    expect(spanText(8 * 86400 + 3 * 3600 + 59)).toBe('8 天 3 小時');
    expect(spanText(3600)).toBe('1 小時');
    expect(spanText(44.2)).toBe('45 秒');
    expect(spanText(-3)).toBe('0 秒');
  });
});

describe('畫面', () => {
  it('每個場景、形狀、演出在每個階段都畫得出來', () => {
    const moments = [
      1e7, 90061, 3700, 61, 59.99, 30, 10, 9.5, 0.001, 0, -0.001, -0.3, -1, -4, -9, -5000,
    ];
    SCENE_IDS.forEach((scene, i) => {
      for (const shape of SHAPE_IDS)
        for (const [j, left] of moments.entries()) {
          const burst = BURST_IDS[(i + j) % BURST_IDS.length];
          const spec = { ...FULL, scene, shape, burst, motion: j % 3 !== 0, from: 0, after: 0 };
          expect(draw(spec, left).log.length, `${scene} ${shape} ${left}`).toBeGreaterThan(20);
        }
    });
  });
  it('數字：無條件進位、大數字、天數、歸零', () => {
    expect(say({}, 61.2)).toBe('還有01:02');
    expect(say({}, 10.01)).toBe('還有00:11');
    expect(say({}, 10)).toBe('10');
    expect(say({}, 0.001)).toBe('1');
    expect(say({}, 0)).toBe('2027新年快樂');
    expect(say({ final: 0 }, 0.5)).toBe('還有00:01');
    expect(say({}, 3 * 86400 + 5)).toContain('3天00:00:05');
    expect(say({ shape: 'wide' }, 3 * 86400 + 5)).toContain('3天00:00:05');
    expect(say({ units: 'words' }, 3725)).toBe('還有1小時2分5秒');
    expect(say({ units: 'words' }, 3600)).toBe('還有1小時0分0秒');
    expect(say({ units: 'words' }, 45)).toBe('還有45秒');
  });
  it('剩幾分鐘才出現、歸零後消失；測試時一律看得到', () => {
    const spec = { ...BASE, from: 5, after: 60 };
    expect(draw(spec, 301).log).toHaveLength(0);
    expect(draw(spec, 299).log.length).toBeGreaterThan(0);
    expect(draw(spec, -59).log.length).toBeGreaterThan(0);
    expect(draw(spec, -62).log).toHaveLength(0);
    expect(draw(spec, 301, true).words()).toContain('測試中');
  });
});

describe('離線檔與 OBS 的頁面', () => {
  it('放進單檔 HTML 的函式自給自足：只靠原始碼跑出來的畫面一模一樣', () => {
    const alone = <T>(fn: T): T => new Function(`return (${String(fn)})`)() as T;
    const kit = alone(makeKit)();
    const lone = alone(drawClock);
    for (const scene of SCENE_IDS)
      for (const left of [100000, 30, 4.5, -2]) {
        const spec: ClockSpec = {
          ...FULL,
          scene,
          from: 0,
          motion: true,
          burst: BURST_IDS[Math.abs(Math.round(left)) % 5],
        };
        const r = recorder();
        const m = { left, clock: '23:58', test: false };
        lone(kit, r.ctx, SHAPES.wide, spec, lookOf(spec), alone(PAINTERS[scene]), m);
        expect(r.log, `${scene} ${left}`).toEqual(draw(spec, left).log);
      }
    expect(alone(goalOf)('2027-01-01T00:00', 'Asia/Taipei')).toBe(
      goalOf('2027-01-01T00:00', 'Asia/Taipei'),
    );
    expect(typeof alone(runClock)).toBe('function');
  });
  it('clock/ 的檔只 import 同一個資料夾的檔', () => {
    const dir = path.resolve(__dirname, '../../src/tools/countdown-clock/clock');
    const files = readdirSync(dir, { recursive: true })
      .map(String)
      .filter((f) => f.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(8);
    for (const f of files) {
      const code = readFileSync(path.join(dir, f), 'utf8');
      for (const m of code.matchAll(/(?:from|import)\s+'([^']+)'/g)) {
        const to = path.resolve(dir, path.dirname(f), m[1]);
        expect(m[1].startsWith('.') && to.startsWith(dir), `${f} → ${m[1]}`).toBe(true);
      }
    }
  });
  it('每個場景的字對字後面的暗處夠清楚', () => {
    const light = (hex: string) =>
      [1, 3, 5]
        .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    for (const id of SCENE_IDS) {
      const { ink, shade } = LOOKS[id];
      expect((light(ink) + 0.05) / (light(shade) + 0.05), id).toBeGreaterThan(7);
    }
  });
});
