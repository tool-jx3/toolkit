/** 史萊姆捏捏樂：造型、軟體物理、手勢、動作的頭尾、錄影、範本、隨機、玩家的網頁 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { faceKit } from '@/tools/slime-squish/face';
import { randomDoc } from '@/tools/slime-squish/generate';
import { jellyKit, type Lattice, type V3 } from '@/tools/slime-squish/jelly';
import { initialDoc, normalizeDoc, withSample } from '@/tools/slime-squish/model';
import { MOVES, playKit, TOOLS, type Toy } from '@/tools/slime-squish/play';
import { mountSlime } from '@/tools/slime-squish/player';
import { playConfig, playLibs } from '@/tools/slime-squish/playHtml';
import { SAMPLES } from '@/tools/slime-squish/samples';
import { CAM } from '@/tools/slime-squish/session';
import { BODIES, CORES, HATS, shapeKit } from '@/tools/slime-squish/shapes';

const shapes = shapeKit();
const jellies = jellyKit();
const kit = playKit();
const doc = initialDoc();
const fresh = (over: Partial<typeof doc.feel> = {}, body: (typeof BODIES)[number] = 'dome') => {
  const toy = kit.create(shapes, jellies);
  toy.setLook({ ...doc.look, body });
  toy.setFeel({ ...doc.feel, ...over });
  toy.setPlay('still', 60, true);
  toy.reset();
  return toy;
};
const points = (l: Lattice): Float32Array => Float32Array.from(l.data);
/** 兩格差最多的那一點差多少 */
const gap = (a: Float32Array, b: Float32Array): number => {
  let most = 0;
  for (let i = 0; i < a.length; i++) most = Math.max(most, Math.abs(a[i] - b[i]));
  return most;
};
const run = (toy: Toy, n: number) => {
  for (let i = 0; i < n; i++) toy.tick();
};
const now = (toy: Toy) => points(toy.shot(CAM, 'skin').lattice);
const top = (toy: Toy) => toy.hit([0, 6, 0], [0, -1, 0])?.at[1] ?? 0;
const front = (toy: Toy) => toy.hit([0, toy.body.hi[1] * 0.45, 8], [0, 0, -1]);
const lastOf = <T>(list: readonly T[]): T => list[list.length - 1];

describe('造型', () => {
  it('每一種身體都是封閉的，站在地上', () => {
    for (const kind of BODIES) {
      const b = shapes.body(kind, 1, 1);
      const m = shapes.mesh(b.sdf, b.lo, b.hi, 40);
      const edges = new Map<string, number>();
      for (let i = 0; i < m.idx.length; i += 3)
        for (let k = 0; k < 3; k++) {
          const [p, q] = [m.idx[i + k], m.idx[i + ((k + 1) % 3)]];
          const key = p < q ? `${p}_${q}` : `${q}_${p}`;
          edges.set(key, (edges.get(key) ?? 0) + 1);
        }
      /* 只有一面用到的邊＝破洞；兩塊剛好碰在一起的地方可以是四面 */
      expect([...edges.values()].filter((n) => n % 2).length, kind).toBe(0);
      let low = 9;
      for (let i = 1; i < m.pos.length; i += 3) low = Math.min(low, m.pos[i]);
      expect(Math.abs(low), `${kind} 的底`).toBeLessThan(0.09);
    }
  });
  it('肚子裡的東西、頭上戴的都有形狀', () => {
    for (const k of CORES)
      expect(shapes.core(k).length > 0, k).toBe(k !== 'none' && k !== 'picture');
    for (const k of HATS) expect(shapes.hat(k).length > 0, k).toBe(k !== 'none');
  });
});

describe('軟體物理', () => {
  it('五種手勢都會變形，放開會回到原來的樣子', () => {
    for (const tool of TOOLS) {
      const toy = fresh();
      run(toy, 60);
      const calm = now(toy);
      const h = front(toy);
      expect(h, tool).not.toBeNull();
      if (!h) return;
      toy.down(1, tool, h, [0, 0, -1], 0.6, 0.35);
      if (tool === 'pull' || tool === 'pinch') toy.drag(1, [h.at[0] + 0.6, h.at[1] + 0.5, 1.6]);
      run(toy, tool === 'slap' ? 4 : 30);
      expect(gap(now(toy), calm), `${tool} 變形`).toBeGreaterThan(0.08);
      toy.up(1);
      run(toy, 420);
      expect(gap(now(toy), calm), `${tool} 回來`).toBeLessThan(0.05);
    }
  });
  it('軟的陷得比較深；再軟再硬、再用力都不會算壞', () => {
    const deep = [5, 50, 95].map((firm) => {
      const toy = fresh({ firm });
      run(toy, 40);
      const h = front(toy);
      if (!h) return 0;
      toy.down(1, 'poke', h, [0, 0, -1], 1, 0.3);
      run(toy, 40);
      return h.at[2] - (front(toy)?.at[2] ?? 0);
    });
    expect(deep[0]).toBeGreaterThan(deep[2]);
    for (const firm of [0, 100])
      for (const tool of TOOLS) {
        const toy = fresh({ firm, damp: 0, sag: 100 });
        const h = front(toy);
        if (!h) continue;
        toy.down(1, tool, h, [0, -0.3, -1], 1, 1);
        toy.drag(1, [6, 5, 3]);
        run(toy, 90);
        toy.up(1);
        run(toy, 240);
        const data = now(toy);
        expect(data.every(Number.isFinite), `${tool} ${firm}`).toBe(true);
        expect(top(toy), `${tool} ${firm}`).toBeGreaterThan(0.4);
      }
  });
  it('黏在地上就拉不起來', () => {
    const lift = (sticky: boolean) => {
      const toy = fresh({ sticky });
      const h = toy.hit([0, 6, 0.01], [0, -1, 0]);
      if (!h) return 0;
      toy.down(1, 'pull', h, [0, -1, 0], 1, 1);
      toy.drag(1, [0, 5, 0]);
      run(toy, 90);
      const { lattice } = toy.shot(CAM, 'skin');
      /* 最底下一層格點離地多高 */
      const row: number[] = [];
      const [nx, , nz] = lattice.size;
      for (let z = 0; z < nz; z++)
        for (let x = 0; x < nx; x++)
          row.push(lattice.data[(x + nx * lattice.size[1] * z + nx) * 4 + 1]);
      return Math.max(...row);
    };
    expect(lift(true)).toBeLessThan(lift(false));
  });
});

describe('動作與錄影', () => {
  it('會循環的動作頭尾接得起來，動作真的有動', () => {
    for (const move of MOVES) {
      const info = kit.moves[move];
      const toy = fresh();
      const shots = toy.bake({ move, take: null, fps: 20, laps: 1, cam: CAM });
      expect(shots, move).toHaveLength(Math.round(info.seconds * 20));
      const all = shots.map((s) => points(s.lattice));
      const step = Math.max(...all.slice(1).map((a, i) => gap(a, all[i])));
      if (move !== 'still' && move !== 'spin') expect(step, `${move} 有動`).toBeGreaterThan(0.004);
      if (info.loop) expect(gap(lastOf(all), all[0]), move).toBeLessThan(step * 1.6 + 0.004);
    }
  });
  it('同一段錄影重播兩次完全一樣，存進檔案再讀回來也一樣', () => {
    const toy = fresh();
    run(toy, 30);
    toy.record(true);
    const h = front(toy);
    if (!h) throw new Error('沒戳到');
    toy.down(1, 'pull', h, [0, 0, -1], 0.7, 0.4);
    for (let i = 0; i < 40; i++) {
      toy.drag(1, [h.at[0] + i * 0.02, h.at[1] + i * 0.02, h.at[2] + 0.3] as V3);
      toy.tick();
    }
    toy.up(1);
    run(toy, 60);
    const take = toy.record(false);
    expect(take?.ticks).toBe(100);
    const saved = normalizeDoc(JSON.parse(JSON.stringify({ ...doc, take })));
    expect(saved.take?.steps).toEqual(take?.steps);
    const play = () =>
      fresh()
        .bake({ move: 'still', take: saved.take, fps: 30, laps: 1, cam: CAM })
        .map((s) => points(s.lattice));
    const [a, b] = [play(), play()];
    expect(Math.max(...a.map((f, i) => gap(f, b[i])))).toBe(0);
    expect(Math.max(...a.map((f) => gap(f, a[0])))).toBeGreaterThan(0.1);
  });
  it('壞掉的錄影步驟整步丟掉', () => {
    const steps = [[3, 2, 1], [1, 0, 1, 0], [2, 9, 1], [2, 1, 1, Number.NaN, 0, 0], 'x'];
    expect(normalizeDoc({ ...doc, take: { ticks: 9e9, steps } }).take).toEqual({
      ticks: 900,
      steps: [[3, 2, 1]],
    });
  });
  it('碰到時換表情，可以關掉', () => {
    const mood = (react: boolean) => {
      const toy = fresh();
      toy.setPlay('still', 60, react);
      const h = front(toy);
      if (h) toy.down(1, 'poke', h, [0, 0, -1], 0.8, 0.3);
      run(toy, 20);
      return toy.shot(CAM, 'skin').mood;
    };
    expect(mood(true)).not.toBe('normal');
    expect(mood(false)).toBe('normal');
  });
});

describe('範本與隨機', () => {
  it('範本整理後不變、都有縮圖；套用時背景開關與玩家網頁的設定留著', () => {
    const mine = normalizeDoc({ ...doc, aspect: '16:9', play: { ...doc.play, goal: 7 } });
    mine.look.backdrop = 'fade';
    for (const s of SAMPLES) {
      const d = withSample(mine, s.data);
      expect(normalizeDoc(JSON.parse(JSON.stringify(d))), s.id).toEqual(d);
      expect({ ...d.look, ...s.data.look, face: null }, s.id).toEqual({ ...d.look, face: null });
      expect([d.look.backdrop, d.aspect, d.play.goal]).toEqual(['fade', '16:9', 7]);
      const thumb = `../../src/tools/slime-squish/thumbs/samples/${s.id}.webp`;
      expect(existsSync(resolve(import.meta.dirname, thumb)), thumb).toBe(true);
    }
    expect(new Set(SAMPLES.map((s) => s.id)).size).toBe(SAMPLES.length);
  });
  it('隨機 300 隻都合規則；裡面有東西時看得見', () => {
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const bodies = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const d = randomDoc(doc, random);
      expect(normalizeDoc(JSON.parse(JSON.stringify(d)))).toEqual(d);
      if (d.look.core !== 'none') expect(d.look.clear).toBeGreaterThanOrEqual(55);
      bodies.add(d.look.body);
    }
    expect(bodies.size).toBe(BODIES.length);
  });
  it('亂七八糟的資料也讀得成一份', () => {
    for (const raw of [null, 3, 'x', [], { look: 5, take: 'a', play: [1], feel: null }]) {
      const d = normalizeDoc(raw);
      expect(normalizeDoc(d)).toEqual(d);
    }
    expect(normalizeDoc({ look: { wide: 99, clear: -5 }, laps: 40 })).toMatchObject({
      look: { wide: 1.5, clear: 0 },
      laps: 6,
    });
  });
});

describe('玩家的網頁', () => {
  it('每一塊程式都不靠外面的東西', () => {
    for (const [name, fn] of Object.entries({ ...playLibs, mountSlime })) {
      /* 用嚴格模式重新做一次：漏掉的名字在執行時就會丟錯 */
      const again = new Function(`'use strict';return (${fn.toString()})`)();
      expect(typeof again, name).toBe('function');
      expect(fn.toString(), name).not.toMatch(/__vi|import\(/);
    }
    const make = <T>(fn: () => T): T => new Function(`'use strict';return (${fn.toString()})()`)();
    const toy = make(playKit).create(make(shapeKit), make(jellyKit));
    toy.setLook(doc.look);
    toy.setFeel(doc.feel);
    toy.setPlay('bounce', 60, true);
    run(toy, 60);
    expect(now(toy).every(Number.isFinite)).toBe(true);
    expect(typeof make(faceKit).draw).toBe('function');
  });
  it('OBS 的版本沒有按鈕、文字，背景透明', () => {
    const d = normalizeDoc({ ...doc, play: { ...doc.play, goal: 5, goalText: '鑰匙' } });
    d.look.backdrop = 'fade';
    const full = playConfig(d, CAM);
    expect([full.lines.length, full.goal, full.goalText]).toEqual([4, 5, '鑰匙']);
    expect(full.look.backdrop).toBe('fade');
    const bare = playConfig(d, CAM, '', true);
    expect([bare.lines, bare.moves, bare.goal, bare.goalText]).toEqual([[], [], 0, '']);
    expect(bare.look.backdrop).toBe('none');
  });
});
