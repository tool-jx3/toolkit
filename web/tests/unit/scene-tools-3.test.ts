/** 2026-12-23 第十～十一批的計算：日期、書封、音效、天氣粒子、日月、NPC、範圍 */
import { describe, expect, it } from 'vitest';
import { parseCharacterClipboard } from '@/ccfolia/characterData';
import {
  daysIn,
  han,
  lunar,
  lunarCell,
  lunarDay,
  monthGrid,
  weekday,
  yearText,
} from '@/core/civilDate';
import { lunarFestivals } from '@/core/holidays';
import { type Picture, pictureSvg } from '@/core/vector';
import * as book from '@/tools/book-cover/model';
import { PRESETS } from '@/tools/book-cover/strings';
import { extent, hitCells, inside } from '@/tools/grid-maker/area-marker/geometry';
import * as area from '@/tools/grid-maker/area-marker/model';
import * as npc from '@/tools/npc-names/npc-sketch/model';
import { ccfoliaNpc, npcText, shownFields } from '@/tools/npc-names/npc-sketch/strings';
import { initialDoc as skyDoc } from '@/tools/sky-almanac/model';
import { PLACES } from '@/tools/sky-almanac/places';
import {
  clock,
  dayOf,
  direction,
  momentOf,
  monthDays,
  nextPhase,
  PHASES,
  phaseIndex,
  shiftDay,
} from '@/tools/sky-almanac/sky';
import { RATE, SOUND_IDS, synth } from '@/tools/sound-board/synth';
import { glints, poseAt, RECIPES } from '@/tools/weather-overlay/glints';
import { lightTint, SPECTRUM, shineOf, tone } from '@/tools/weather-overlay/lightSprites';
import * as weather from '@/tools/weather-overlay/model';
import { flash, pace, progress, tracks } from '@/tools/weather-overlay/particles';
import { KIND_COLOR, LIGHT_ANGLE, LIGHT_SECOND } from '@/tools/weather-overlay/strings';

describe('西曆日期', () => {
  it('星期、天數、一個月的格子', () => {
    expect(weekday(2026, 12, 23)).toBe(3);
    expect([daysIn(1900, 2), daysIn(2000, 2), daysIn(2024, 2), daysIn(2026, 4)]).toEqual([
      28, 29, 29, 30,
    ]);
    for (const first of [0, 1] as const)
      for (const [y, m] of [
        [1928, 10],
        [2026, 2],
        [2027, 5],
      ] as const) {
        const days = monthGrid(y, m, first).flat();
        expect(days.filter(Boolean)).toEqual(Array.from({ length: daysIn(y, m) }, (_, i) => i + 1));
        expect((days.indexOf(1) + first) % 7).toBe(weekday(y, m, 1));
        expect(days.length % 7).toBe(0);
      }
  });
  it('年號與中文數字', () => {
    expect([1, 10, 11, 20, 58, 99].map(han)).toEqual([
      '一',
      '十',
      '十一',
      '二十',
      '五十八',
      '九十九',
    ]);
    expect(yearText(1969, 'roc')).toBe('民國五十八年');
    expect(yearText(1912, 'roc')).toBe('民國元年');
    expect(yearText(1911, 'roc')).toBe('民國前一年');
    expect(yearText(1923, 'taisho')).toBe('大正十二年');
    expect(yearText(2026, 'reiwa')).toBe('令和八年');
    expect(yearText(1928, 'ad')).toBe('1928');
    expect(yearText(1928, 'none')).toBe('');
  });
  it('農曆：春節、中秋、閏月', () => {
    expect(lunar(2026, 2, 17)).toEqual({ month: '正月', day: 1 });
    expect(lunarCell(2026, 2, 17)).toBe('正月');
    expect(lunar(2026, 9, 25)).toEqual({ month: '八月', day: 15 });
    expect(lunar(2025, 7, 25)).toMatchObject({ month: '閏六月', day: 1 });
    expect([1, 10, 11, 20, 21, 30].map(lunarDay)).toEqual([
      '初一',
      '初十',
      '十一',
      '二十',
      '廿一',
      '三十',
    ]);
  });
  it('農曆：新月接近午夜的月份照天文台的對照表（瀏覽器的 Intl 會差一天）', () => {
    const FIRST_DAYS: [number, number, number, string][] = [
      [1890, 1, 21, '正月'],
      [1896, 2, 13, '正月'],
      [1897, 7, 29, '七月'],
      [1917, 3, 23, '閏二月'],
      [1922, 6, 25, '閏五月'],
      [1954, 2, 3, '正月'],
      [1955, 2, 22, '二月'],
      [1987, 7, 26, '閏六月'],
      [1999, 1, 17, '臘月'],
      [2012, 8, 17, '七月'],
      [2018, 11, 8, '十月'],
      [2027, 2, 6, '正月'],
      [2030, 2, 3, '正月'],
      [2057, 9, 28, '九月'],
      [2070, 3, 12, '二月'],
    ];
    for (const [y, m, d, month] of FIRST_DAYS)
      expect(lunar(y, m, d), `${y}-${m}-${d}`).toEqual({ month, day: 1 });
    /* 冬月有閏月的年份、表的頭尾 */
    expect(lunar(2033, 12, 22)).toEqual({ month: '閏冬月', day: 1 });
    expect(lunar(1850, 1, 1)).toEqual({ month: '冬月', day: 19 });
    expect(lunar(2099, 12, 31)).toEqual({ month: '冬月', day: 20 });
    expect(() => lunar(1849, 12, 31)).toThrow();
    expect(() => lunar(2100, 1, 1)).toThrow();
  });
  it('農曆：1850～2099 年每天都接得上，節日和國定假日的表（另一個來源）一致', () => {
    let prev = lunar(1850, 1, 1);
    for (let t = Date.UTC(1850, 0, 2); t < Date.UTC(2100, 0, 1); t += 86_400_000) {
      const at = new Date(t);
      const now = lunar(at.getUTCFullYear(), at.getUTCMonth() + 1, at.getUTCDate());
      const next = now.month === prev.month && now.day === prev.day + 1;
      const turn = now.month !== prev.month && now.day === 1 && prev.day >= 29;
      if (!next && !turn) throw new Error(at.toISOString());
      prev = now;
    }
    const on = (date: string) => {
      const [y, m, d] = date.split('-').map(Number);
      return lunar(y!, m!, d!);
    };
    for (let y = 2017; y <= 2099; y++) {
      const f = lunarFestivals(y)!;
      expect(on(f.newYear), f.newYear).toEqual({ month: '正月', day: 1 });
      expect(on(f.dragonBoat), f.dragonBoat).toEqual({ month: '五月', day: 5 });
      expect(on(f.midAutumn), f.midAutumn).toEqual({ month: '八月', day: 15 });
    }
  });
});

it('書封：換種類時只換沒改過的字', () => {
  const d = book.initialDoc();
  d.title = '我自己的書名';
  book.changeKind(d, 'novel');
  expect(d.kind).toBe('novel');
  expect(d.title).toBe('我自己的書名');
  expect(d.author).toBe(PRESETS.novel.author);
  expect(d.color).toBe(PRESETS.novel.color);
});

describe('音效板的聲音', () => {
  it.each(SOUND_IDS)('%s：有聲音、不爆音、頭尾是安靜的', (id) => {
    const x = synth(id);
    expect(x.length).toBeGreaterThan(RATE * 0.08);
    expect(x.length).toBeLessThan(RATE * 12);
    let peak = 0;
    let bad = 0;
    for (const v of x) {
      if (!Number.isFinite(v)) bad++;
      peak = Math.max(peak, Math.abs(v));
    }
    expect(bad).toBe(0);
    expect(peak).toBeGreaterThan(0.3);
    expect(peak).toBeLessThanOrEqual(1);
    expect(Math.abs(x[0]!)).toBeLessThan(0.05);
    expect(Math.abs(x.at(-1)!)).toBeLessThan(0.02);
    expect(synth(id)).toBe(x);
  });
});

describe('天氣粒子', () => {
  it.each(weather.KINDS)('%s：一輪走完剛好接回開頭，數字都正常', (kind) => {
    for (const over of [{}, { wind: -40, speed: 40, seconds: 4 }, { amount: 200, speed: 250 }]) {
      const d = weather.normalize({ ...weather.initialDoc(), kind, ...over });
      const list = tracks(d);
      expect(list.length).toBeGreaterThan(0);
      expect(list.length).toBeLessThan(4000);
      for (const k of list) {
        for (const [name, v] of Object.entries(k)) expect(Number.isFinite(v), name).toBe(true);
        const at = (t: number) =>
          Array.from({ length: k.copies }, (_, j) => progress(k, j, t, d.seconds)).sort(
            (a, b) => a - b,
          );
        const [head, tail] = [at(0), at(d.seconds)];
        for (const [i, v] of head.entries()) {
          const gap = Math.abs(v - tail[i]!);
          expect(Math.min(gap, 1 - gap)).toBeLessThan(1e-6);
        }
      }
      expect(tracks(d)).toEqual(list);
    }
  });
  it('慢的好幾顆排在同一條路上，快的一輪走好幾趟', () => {
    expect(pace(100, 200, 6)).toEqual({ copies: 1, turns: 12 });
    const slow = pace(1000, 20, 5);
    expect(slow.copies).toBeGreaterThan(1);
    expect(slow.turns * slow.copies).toBeCloseTo(1);
  });
  it('打雷：頭尾都是暗的，中間閃一下', () => {
    expect(flash(0, 6)).toBe(0);
    expect(flash(6, 6)).toBe(0);
    expect(flash(6 * 0.55 + 0.17, 6)).toBeGreaterThan(0.5);
  });
});

describe('彩光粒子', () => {
  it.each(weather.LIGHTS)('%s：一輪走完剛好接回開頭，數字都正常', (kind) => {
    for (const over of [
      {},
      { angle: 200, speed: 20, seconds: 2, dof: 100 },
      { amount: 250, speed: 250, size: 250, seconds: 12, width: 1920, height: 1920 },
      { amount: 10, width: 200, height: 200, dof: 0 },
    ]) {
      const d = weather.normalize({ ...weather.initialDoc(), kind, ...over });
      const list = glints(d, kind);
      expect(list.length).toBeGreaterThan(0);
      expect(list.length).toBeLessThan(9000);
      const T = d.seconds;
      for (const g of list) {
        const at = (t: number) =>
          Array.from({ length: g.copies }, (_, j) => poseAt(g, j, t, T)).sort((a, b) => a.y - b.y);
        const [head, tail] = [at(0), at(T)];
        for (const [i, p] of head.entries())
          for (const [k, v] of Object.entries(p)) {
            expect(Number.isFinite(v), k).toBe(true);
            expect(Math.abs(v - tail[i]![k as keyof typeof p]), k).toBeLessThan(1e-6);
          }
        /* 出現與消失的那一刻是全暗的，不會突然跳出來 */
        expect(poseAt(g, 0, g.birth * T, T).alpha).toBeLessThan(1e-3);
      }
      expect(glints(d, kind)).toEqual(list);
    }
  });
  it('快慢不影響畫面裡的顆數：走得快的從畫面外開始排', () => {
    const shown = (speed: number) => {
      const d = weather.normalize({ ...weather.initialDoc(), kind: 'prism', speed, seconds: 8 });
      let n = 0;
      for (const g of glints(d, 'prism'))
        for (let t = 0; t < 8; t++) {
          const p = poseAt(g, 0, t, 8);
          if (p.x > 0 && p.x < d.width && p.y > 0 && p.y < d.height) n++;
        }
      return n / 8;
    };
    const want = RECIPES.prism.layers.reduce((s, l) => s + l.count, 0);
    for (const speed of [20, 100, 250]) {
      expect(shown(speed)).toBeGreaterThan(want * 0.7);
      expect(shown(speed)).toBeLessThan(want * 1.35);
    }
  });
  it('光譜：三個顏色收到的光一樣多，紅在一頭、藍在另一頭', () => {
    for (const c of [0, 1, 2])
      expect(SPECTRUM.reduce((s, v) => s + v.weight[c]!, 0)).toBeCloseTo(1);
    const [red, , blue] = [0, 1, 2].map((c) =>
      SPECTRUM.reduce((s, v) => s + v.at * v.weight[c]!, 0),
    );
    expect(red).toBeLessThan(-0.5);
    expect(blue).toBeGreaterThan(0.5);
  });
  it('亮度收得進 0～1；碎片側面比正面亮；黑色也看得見', () => {
    expect(tone(0)).toBe(0);
    expect(tone(50)).toBeLessThanOrEqual(1);
    expect(shineOf('shard', 0.1)).toBeGreaterThan(shineOf('shard', 1) * 4);
    expect(Math.max(...lightTint('#000000', 20))).toBeGreaterThan(0.1);
  });
  it('換種類：沒改過的顏色與方向跟著換，改過的留著', () => {
    const d = weather.initialDoc();
    weather.setKind(d, 'gold');
    expect([d.color, d.second, d.angle]).toEqual([
      KIND_COLOR.gold,
      LIGHT_SECOND.gold,
      LIGHT_ANGLE.gold,
    ]);
    d.second = '#123456';
    weather.setKind(d, 'rain');
    weather.setKind(d, 'glass');
    expect([d.color, d.second, d.angle]).toEqual([KIND_COLOR.glass, '#123456', LIGHT_ANGLE.glass]);
  });
  it('以前存的專案沒有彩光的欄位，讀進來不變', () => {
    const { second, angle, chroma, dof, back, backColor, image, ...old } = weather.initialDoc();
    expect(weather.normalize({ ...old, kind: 'snow' })).toMatchObject({
      kind: 'snow',
      back: 'none',
    });
    expect(image).toBeNull();
    expect([second, angle, chroma, dof, back, backColor]).toHaveLength(6);
  });
});

describe('那一天的天空', () => {
  const at = (place: string, year: number, month: number, day: number) => ({
    ...skyDoc(),
    place,
    year,
    month,
    day,
  });
  const near = (v: number | null, h: number, m: number, off = 4) => {
    expect(v).not.toBeNull();
    expect(Math.abs(v! - (h * 60 + m)), clock(v)).toBeLessThanOrEqual(off);
  };
  it('台北 2026 年夏至、冬至的日出日落（和中央氣象署公布的差不到幾分鐘）', () => {
    const s = dayOf(at('taipei', 2026, 6, 21));
    near(s.sunrise, 5, 4);
    near(s.sunset, 18, 47);
    const w = dayOf(at('taipei', 2026, 12, 22));
    near(w.sunrise, 6, 35);
    near(w.sunset, 17, 9);
    expect(s.offset).toBe(480);
  });
  it('滿月、新月的日子', () => {
    expect(PHASES[phaseIndex(dayOf(at('boston', 1928, 10, 28)).phase)]).toBe('滿月');
    expect(PHASES[phaseIndex(dayOf(at('taipei', 2024, 4, 9)).phase)]).toBe('新月');
    expect(nextPhase(at('taipei', 2026, 12, 23), 0.5)).toEqual({ year: 2026, month: 12, day: 24 });
    expect(phaseIndex(0.999)).toBe(0);
    expect(phaseIndex(0.1)).toBe(1);
  });
  it('北極圈：永晝與永夜；南半球夏天在十二月', () => {
    expect(dayOf(at('tromso', 2026, 6, 21)).sun).toBe('up');
    expect(dayOf(at('tromso', 2026, 12, 21)).sun).toBe('down');
    const long = (m: number) => {
      const d = dayOf(at('sydney', 2026, m, 21));
      return d.sunset! - d.sunrise!;
    };
    expect(long(12)).toBeGreaterThan(long(6) + 180);
  });
  it('每個城市每個月都算得出來', () => {
    for (const p of PLACES)
      for (const [y, m] of [
        [1890, 1],
        [2026, 7],
      ] as const)
        for (const d of monthDays(at(p.id, y, m, 1))) {
          expect(Number.isFinite(d.offset)).toBe(true);
          if (d.sun === 'normal') expect(d.sunrise ?? d.sunset, `${p.id} ${y}-${m}`).not.toBeNull();
          expect(d.fraction).toBeGreaterThanOrEqual(0);
          expect(d.fraction).toBeLessThanOrEqual(1);
        }
  });
  it('正午太陽在南邊、方位的叫法、跨年', () => {
    const d = at('taipei', 2026, 12, 22);
    const day = dayOf(d);
    const noon = momentOf(d, day.start, day.noon!);
    expect(direction(noon.sun.azimuth)).toBe('南');
    expect(noon.sun.altitude).toBeCloseTo(90 - 25.04 - 23.43, 0);
    expect([0, 44, 90, -90, 359].map(direction)).toEqual(['北', '東北', '東', '西', '北']);
    expect(shiftDay({ year: 2026, month: 12, day: 31 }, 1)).toEqual({
      year: 2027,
      month: 1,
      day: 1,
    });
  });
});

describe('NPC 速寫', () => {
  it('鎖起來的留著，其他的重抽；名字留著時性別也留著', () => {
    const first = npc.rollNpc('modern', 'any', 1);
    for (let i = 2; i < 40; i++) {
      const n = npc.rollNpc('fantasy', 'any', i, { npc: first, locks: ['name', 'secret'] });
      expect(n.name).toBe(first.name);
      expect(n.secret).toBe(first.secret);
      expect(n.gender).toBe(first.gender);
    }
    const all = new Set(Array.from({ length: 40 }, (_, i) => npc.rollNpc('scifi', 'any', i).name));
    expect(all.size).toBeGreaterThan(20);
  });
  it('給玩家看的不寫想要什麼、瞞著什麼；CCFOLIA 的角色讀得回來', () => {
    const n = npc.rollNpc('twenties', 'female', 'x');
    expect(shownFields(false)).not.toContain('secret');
    expect(npcText(n, true)).toContain(n.secret);
    expect(npcText(n, false)).not.toContain(n.secret);
    expect(npcText(n, false)).not.toContain(n.want);
    const back = parseCharacterClipboard(ccfoliaNpc(n, false));
    if (!back.ok) throw new Error(back.error);
    expect(back.character.name).toBe(n.name);
    expect(back.character.memo).toContain(n.job);
    expect(back.character.memo).not.toContain(n.secret);
  });
});

describe('範圍的格子', () => {
  const shape = (over: Partial<area.AreaDoc>) => ({ ...area.initialDoc(), ...over });
  it('半徑 4 格的圓（從格子的角）是 52 格，上下左右對稱', () => {
    const d = shape({ kind: 'circle', size: 4, origin: 'corner' });
    const n = extent(d);
    expect(n).toBe(8);
    const cells = hitCells(d);
    expect(cells).toHaveLength(52);
    const has = new Set(cells.map(String));
    for (const [x, y] of cells) {
      expect(has.has(String([n - 1 - x, y]))).toBe(true);
      expect(has.has(String([y, x]))).toBe(true);
    }
  });
  it('直線、方形不管奇數偶數都蓋滿整格', () => {
    for (const origin of ['corner', 'cell'] as const)
      for (const size of [2, 3, 5, 6])
        expect(hitCells(shape({ kind: 'square', size, origin }))).toHaveLength(size * size);
    for (const width of [1, 2, 3])
      expect(
        hitCells(shape({ kind: 'line', size: 6, width, turn: 0, origin: 'corner' })),
      ).toHaveLength(6 * width);
  });
  it('圖的格數：從角出發是偶數、從格子中間是奇數，而且裝得下', () => {
    for (const kind of area.AREA_KINDS)
      for (const origin of ['corner', 'cell'] as const)
        for (const size of [1, 4, 7]) {
          const d = shape({ kind, origin, size });
          expect(extent(d) % 2).toBe(origin === 'corner' ? 0 : 1);
          for (const [x, y] of hitCells(d)) {
            expect(x).toBeLessThan(extent(d));
            expect(y).toBeLessThan(extent(d));
          }
        }
  });
  it('扇形朝哪邊、環形中間是空的', () => {
    const cone = shape({ kind: 'cone', size: 6, angle: 60, turn: 90 });
    expect(inside(cone, 0, 3)).toBe(true);
    expect(inside(cone, 0, -3)).toBe(false);
    expect(inside(shape({ kind: 'ring', size: 5, width: 3 }), 0, 0)).toBe(false);
  });
});

it('SVG 的漸層與裁切：同樣的內容同一個 id，不同的不會撞在一起', () => {
  const pic = (color: string): Picture => ({
    width: 100,
    height: 100,
    items: [
      {
        type: 'group',
        clip: 'M0 0H50V50H0Z',
        items: [
          {
            type: 'path',
            d: 'M0 0H100V100H0Z',
            fill: {
              kind: 'linear',
              x1: 0,
              y1: 0,
              x2: 0,
              y2: 100,
              stops: [
                [0, color],
                [1, '#000000'],
              ],
            },
          },
        ],
      },
    ],
  });
  const ids = (s: string) => [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]!);
  const [a, b, again] = [pic('#ff0000'), pic('#00ff00'), pic('#ff0000')].map((p) =>
    ids(pictureSvg(p)),
  );
  expect(a).toEqual(again);
  expect(a).toHaveLength(2);
  expect(b![0] === a![0] && b![1] === a![1]).toBe(false);
  for (const id of a!) expect(pictureSvg(pic('#ff0000'))).toContain(`url(#${id})`);
});
