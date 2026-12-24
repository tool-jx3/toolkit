/** 架空恆星系：和真的太陽系比對、軌道、駕駛、範本、隨機、玩家的網頁、動畫頭尾 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { aboutAll, settingText } from '@/tools/planet-system/about';
import { shotAt, tourStops } from '@/tools/planet-system/exporting';
import { randomSystem } from '@/tools/planet-system/generate';
import { labelKit } from '@/tools/planet-system/labels';
import {
  initialDoc,
  MAX_BODIES,
  normalizeDoc,
  ordered,
  type SystemDoc,
  systemOf,
} from '@/tools/planet-system/model';
import { orbitKit, type V3 } from '@/tools/planet-system/orbits';
import { livable, moonCycle, sunDay } from '@/tools/planet-system/physics';
import { pilotKit } from '@/tools/planet-system/pilot';
import { mountSky } from '@/tools/planet-system/player';
import { playConfig, playLibs } from '@/tools/planet-system/playHtml';
import { SAMPLES } from '@/tools/planet-system/samples';
import { WORLD_GROUPS } from '@/tools/planet-system/strings';
import { WORLDS } from '@/tools/planet-system/worlds';

const sample = (id: string): SystemDoc =>
  normalizeDoc(SAMPLES.find((s) => s.id === id)?.data ?? null);
const orbits = orbitKit();
const len = (a: V3) => Math.hypot(...a);
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const near = (got: number, want: number, part: number) =>
  expect(Math.abs(got / want - 1), `${got} 對 ${want}`).toBeLessThan(part);

describe('和真的太陽系比對', () => {
  const doc = sample('solar');
  const { sys, list } = aboutAll(doc);
  const body = (name: string) => sys.bodies.find((b) => b.name === name)!;
  const fact = (name: string, k: string) =>
    list.find((a) => a.name === name)?.facts.find((f) => f.k === k)?.v ?? '';
  it('一圈多久', () => {
    for (const [name, days] of [
      ['水星', 87.97],
      ['地球', 365.26],
      ['土星', 10759],
      ['冥王星', 90560],
      ['月球', 27.32],
      ['木衛一', 1.769],
      ['土衛六', 15.95],
      ['海衛一', 5.877],
    ] as const)
      near(body(name).period, days, 0.06);
  });
  it('氣溫、重力、看起來多大', () => {
    const heat = (n: string) => list.find((a) => a.name === n)?.heat ?? Number.NaN;
    expect(Math.abs(heat('地球') - 15)).toBeLessThan(5);
    expect(Math.abs(heat('火星') + 63)).toBeLessThan(10);
    expect(Math.abs(heat('金星') - 464)).toBeLessThan(40);
    expect(fact('月球', '重力')).toBe('地球的 0.17 倍');
    expect(fact('木星', '重力')).toMatch(/2\.[5-9]/);
    expect(fact('土星', '重力')).toMatch(/1\.[0-3]/);
    expect(fact('月球', '從母星上看')).toContain('0.52');
    expect(fact('地球', '太陽看起來')).toContain('0.53');
    expect(list.filter((a) => a.mild).map((a) => a.name)).toEqual(['地球', '月球']);
    expect(livable(1)[0]).toBeLessThan(1);
  });
  it('一天與月相', () => {
    near(sunDay(0.99727, 365.256), 1, 0.001);
    near(moonCycle(27.3217, 365.256), 29.53, 0.001);
    expect(sunDay(0, 100)).toBe(Infinity);
  });
});

describe('軌道', () => {
  it('兩種比例都排得開：「看得清楚」裡誰都不會碰到誰', () => {
    for (const s of SAMPLES) {
      const sys = systemOf(normalizeDoc(s.data));
      const put = orbits.place(sys, 'show');
      for (const day of [0, 37, 511]) {
        const at = orbits.where(sys, put, day);
        for (const [i, a] of sys.bodies.entries())
          for (const [k, b] of sys.bodies.entries()) {
            if (k <= i || [a.type, b.type].some((t) => t === 'belt' || t === 'comet')) continue;
            expect(
              len(sub(at[i], at[k])),
              `${s.id}：${a.name}、${b.name}，第 ${day} 天`,
            ).toBeGreaterThan(put[i].r + put[k].r);
          }
      }
    }
  });
  it('過了一圈回到原位；離心率照算', () => {
    const sys = systemOf(sample('solar'));
    const put = orbits.place(sys, 'real');
    const i = sys.bodies.findIndex((b) => b.name === '哈雷彗星');
    const b = sys.bodies[i];
    const start = orbits.onOrbit(b, put[i], orbits.anomaly(b, put[i], 0));
    const again = orbits.onOrbit(b, put[i], orbits.anomaly(b, put[i], b.period));
    expect(len(sub(start, again)) / b.a).toBeLessThan(1e-6);
    near(len(orbits.onOrbit(b, put[i], 0)), b.a * (1 - b.e), 1e-9);
    near(len(orbits.onOrbit(b, put[i], Math.PI)), b.a * (1 + b.e), 1e-9);
  });
  it('兩顆恆星在中心的兩邊，重的離中心近', () => {
    const sys = systemOf(sample('twins'));
    const at = orbits.where(sys, orbits.place(sys, 'real'), 12);
    const [a, b] = at;
    expect(len(a)).toBeLessThan(len(b));
    expect(a[0] * b[0] + a[2] * b[2]).toBeLessThan(0);
  });
  it('永遠同一面：母星一直在經度 0 的方向', () => {
    const sys = systemOf(sample('solar'));
    const put = orbits.place(sys, 'real');
    const i = sys.bodies.findIndex((b) => b.name === '木衛一');
    const k = sys.bodies.findIndex((b) => b.name === '木星');
    for (const day of [0, 3.3, 900]) {
      const at = orbits.where(sys, put, day);
      const m = orbits.facing(sys, i, at, { day, turn: 0 });
      const d = orbits.turnBack(m, sub(at[k], at[i]));
      expect(d[0] / len(d)).toBeGreaterThan(0.95);
    }
  });
});

describe('駕駛', () => {
  const fly = (id = 'solar', calm = false) => {
    const p = pilotKit().create(orbits, calm);
    p.setSystem(systemOf(sample(id)));
    p.speed = 0;
    return p;
  };
  it('飛過去：中途換目的地也會到；不要動畫時直接到', () => {
    const p = fly();
    p.go('b3');
    p.step(0.5);
    expect(p.cam.from?.at).toBe('all');
    p.go('b6');
    for (let i = 0; i < 80; i++) p.step(0.1);
    expect(p.cam.at).toBe('b6');
    expect(p.cam.from).toBeNull();
    expect(p.step(0.1)).toBe(false);
    const q = fly('solar', true);
    q.go('b3');
    q.step(0.01);
    expect(q.cam.from).toBeNull();
  });
  it('快轉時軌道照走，自轉有上限', () => {
    const p = fly();
    p.go('b3', true);
    p.speed = 365;
    p.step(0.1);
    expect(p.day).toBeCloseTo(36.5);
    expect(p.turn).toBeLessThan(0.05);
  });
  it('站在地面：換時刻，太陽在對的位置；離開、看不見的不能站', () => {
    for (const [id, at] of [
      ['solar', 'b3'],
      ['solar', 'b2'],
      ['solar', 'm1'],
      ['dusk', 'b4'],
    ] as const) {
      const p = fly(id);
      p.go(at, true);
      p.stand();
      expect(p.cam.ground, `${id} ${at}`).toBeTruthy();
      for (const h of [12, 18, 3]) {
        p.setHour(h);
        const gap = Math.abs(p.hour() - h);
        expect(Math.min(gap, 24 - gap), `${id} ${at} ${h} 點`).toBeLessThan(0.1);
      }
      p.leave();
      expect(p.cam.ground).toBeUndefined();
    }
    const p = fly();
    for (const at of ['sun', 'b5', 'c1', 'all']) expect(p.canStand(at)).toBe(false);
  });
  it('傍晚著陸：太陽在地平線上一點', () => {
    const p = fly();
    p.go('b3', true);
    p.stand();
    expect(p.hour()).toBeGreaterThan(15);
    expect(p.hour()).toBeLessThan(19);
  });
});

describe('畫不動的裝置', () => {
  const run = (cost: number, frames: number, ground: boolean) => {
    const q = pilotKit().quality();
    let fine = 1;
    for (let i = 0; i < frames; i++) fine = q.next(cost * fine * fine, true, false, ground);
    return { q, fine };
  };
  it('慢的時候幾格內就降低細緻度，停下來補一張清楚的', () => {
    expect(run(0.016, 200, true).fine).toBe(1);
    const { q, fine } = run(1, 12, true);
    expect(fine).toBeLessThan(0.6);
    expect(q.next(0.02, true, false, false)).toBe(1);
    const after = Array.from({ length: 40 }, () => q.next(0.016, false, false, true));
    expect(after.filter((v) => v > 0)).toHaveLength(1);
    expect(Math.max(...after)).toBeGreaterThan(fine);
    expect(run(4, 40, false).q.slow()).toBeGreaterThan(0.16);
  });
});

describe('範本與隨機', () => {
  it('範本：都有縮圖，整理兩次一樣，沒有被丟掉的東西', () => {
    expect(new Set(SAMPLES.map((s) => s.id)).size).toBe(SAMPLES.length);
    for (const s of SAMPLES) {
      const doc = normalizeDoc(s.data);
      expect(normalizeDoc(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
      const raw = s.data.bodies as { id: string; host?: string }[];
      expect(doc.bodies.map((b) => [b.id, b.host])).toEqual(raw.map((b) => [b.id, b.host ?? '']));
      const thumb = `../../src/tools/planet-system/thumbs/samples/${s.id}.webp`;
      expect(existsSync(resolve(import.meta.dirname, thumb)), s.id).toBe(true);
    }
    expect(initialDoc().title).toBe('提燈星系');
  });
  it('隨機 200 個：合規則、名字不重複、由裡到外，同一個號碼一樣', () => {
    const base = initialDoc();
    for (let n = 1; n <= 200; n++) {
      const d = randomSystem(n, base);
      const clean = normalizeDoc(JSON.parse(JSON.stringify(d)));
      expect(clean.bodies, String(n)).toEqual(d.bodies);
      expect(clean.stars, String(n)).toEqual(d.stars);
      expect(d.bodies.length).toBeGreaterThan(3);
      expect(d.bodies.length).toBeLessThanOrEqual(MAX_BODIES);
      const names = d.bodies.filter((b) => b.type === 'world').map((b) => b.name);
      expect(new Set(names).size, String(n)).toBe(names.length);
      const tops = d.bodies.filter((b) => !b.host && b.type !== 'comet').map((b) => b.au);
      expect([...tops].sort((a, b) => a - b)).toEqual(tops);
    }
    expect(randomSystem(7, base)).toEqual(randomSystem(7, base));
  });
  it('壞掉的資料整理成可以用的', () => {
    const d = normalizeDoc({
      stars: [{ id: 'x', kind: '???', size: -3 }, { id: 'x' }],
      bodies: [
        { id: 'x', kind: 'nope', host: 'gone', au: 'a' },
        { id: 'p' },
        { id: 'm', host: 'p' },
        { id: 'mm', host: 'm' },
        { id: 'all' },
      ],
    });
    const ids = [...d.stars, ...d.bodies].map((v) => v.id);
    expect(new Set(ids).size).toBe(7);
    expect(ids).not.toContain('all');
    expect(d.bodies.find((b) => b.id === 'm')?.host).toBe('p');
    expect(d.bodies.find((b) => b.id === 'mm')?.host).toBe('');
    expect(normalizeDoc(null).stars).toHaveLength(1);
    expect(ordered(d.bodies)).toHaveLength(5);
  });
  it('每一種星球都在選單裡，只有一次', () => {
    expect(WORLD_GROUPS.flatMap((g) => g.kinds).sort()).toEqual([...WORLDS].sort());
  });
});

describe('輸出', () => {
  it('玩家的版本沒有秘密的天體與它的衛星', () => {
    const doc = sample('colony');
    expect(settingText(doc, false)).toContain('監獄');
    expect(settingText(doc, true)).not.toContain('監獄');
    const text = JSON.stringify(playConfig(doc, [{ id: 'm2', url: 'data:x' }]));
    expect(text).not.toContain('監獄');
    expect(text).not.toContain('官方星圖');
    expect(text).not.toContain('data:x');
    for (const b of doc.bodies) if (b.id === 'b2') b.secret = true;
    expect(settingText(doc, true)).not.toContain('船塢');
  });
  it('放進網頁的函式不靠外面的東西', () => {
    for (const [name, f] of Object.entries({ ...playLibs, mountSky })) {
      const again = new Function(`return (${f.toString()})`)() as typeof f;
      expect(typeof again, name).toBe('function');
    }
    const make = <T>(f: () => T): T => new Function(`return (${f.toString()})()`)() as T;
    const o = make(orbitKit);
    const sys = systemOf(sample('solar'));
    expect(o.where(sys, o.place(sys, 'show'), 5)).toEqual(
      orbits.where(sys, orbits.place(sys, 'show'), 5),
    );
    const p = make(pilotKit).create(o, true);
    p.setSystem(sys);
    p.go('b3', true);
    p.stand();
    expect(p.cam.ground).toBeTruthy();
    expect(make(playLibs.shaders).WORLD).toContain('void main');
  });
  it('繞一圈、自轉一圈：頭尾是同一個畫面', () => {
    const sys = systemOf(sample('lantern'));
    const p = pilotKit().create(orbits, true);
    p.setSystem(sys);
    const angle = (v: number) => ((v % 360) + 360) % 360;
    for (const at of ['all', 'b3', 'b2'])
      for (const move of ['around', 'spin'] as const) {
        p.go(at, true);
        const base = p.shot({ orbits: true, fill: 0 });
        const d = { move, seconds: 6, days: 60 };
        const [a, b] = [0, 1].map((t) => shotAt(d, sys, base, t, 1.6));
        expect([b.day, b.clock, b.drift]).toEqual([a.day, a.clock, a.drift]);
        expect(angle(b.cam.yaw)).toBeCloseTo(angle(a.cam.yaw));
        const spin = sys.bodies.find((x) => x.id === at)?.spin || 1;
        expect(Math.abs(Math.sin(((b.turn - a.turn) / spin) * Math.PI))).toBeLessThan(1e-9);
        expect(b.cam.yaw !== a.cam.yaw || b.turn !== a.turn).toBe(true);
      }
    expect(tourStops(sys)[0]).toBe('all');
    expect(tourStops(sys).length).toBeLessThanOrEqual(8);
  });
  it('名字不疊在一起；點名字、點天體都選得到', () => {
    const kit = labelKit();
    const ctx = new Proxy(
      { measureText: (t: string) => ({ width: t.length * 14 }) },
      { get: (o, k) => (k in o ? o[k as 'measureText'] : () => undefined), set: () => true },
    ) as unknown as CanvasRenderingContext2D;
    const mark = (id: string, x: number, y: number) => ({
      id,
      spot: -1,
      name: `星球${id}`,
      x,
      y,
      r: 0.02,
      far: 10,
      type: 'world' as const,
      parent: '',
      color: '#ffffff',
    });
    const marks = Array.from({ length: 30 }, (_, i) =>
      mark(String(i), 0.3 + (i % 6) * 0.03, 0.4 + Math.floor(i / 6) * 0.03),
    );
    const look = { weight: 500, family: 'serif', size: 100, focus: '7' };
    const boxes = kit.draw(ctx, 800, 450, marks, look);
    expect(boxes.some((b) => b.mark.id === '7')).toBe(true);
    for (const [i, a] of boxes.entries())
      for (const b of boxes.slice(i + 1))
        expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).toBe(
          false,
        );
    const b = boxes[0];
    expect(kit.pick(marks, boxes, (b.x + 2) / 800, (b.y + 2) / 450, 800, 450, 16)?.id).toBe(
      b.mark.id,
    );
    expect(kit.pick([mark('a', 0.5, 0.5)], [], 0.51, 0.51, 800, 450, 16)?.id).toBe('a');
    expect(kit.pick([mark('a', 0.5, 0.5)], [], 0.7, 0.5, 800, 450, 16)).toBeNull();
  });
});
