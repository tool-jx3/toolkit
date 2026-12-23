/** 礦石培育：種得出什麼、晶體是不是封閉的、存檔、玩家的網頁、STL */
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { cardOverflows, cardPicture } from '@/tools/mineral-garden/card';
import { randomLook } from '@/tools/mineral-garden/dress';
import { gemEngine } from '@/tools/mineral-garden/engine';
import { growthAt, turnAt } from '@/tools/mineral-garden/exporting';
import { growKit } from '@/tools/mineral-garden/grow';
import { ARRANGES, HABITS, PLAIN_LOOK, ROCKS, STAGES } from '@/tools/mineral-garden/look';
import { gemMesh } from '@/tools/mineral-garden/mesh';
import {
  CARDS,
  gemOf,
  initialDoc,
  kindsOf,
  normalize,
  normalLook,
  type OwnGem,
  playKinds,
  speciesKind,
} from '@/tools/mineral-garden/model';
import { mountGarden } from '@/tools/mineral-garden/player';
import { buildHtml, playConfig } from '@/tools/mineral-garden/playHtml';
import { sceneryKit } from '@/tools/mineral-garden/scenery';
import { crystalKit } from '@/tools/mineral-garden/solids';
import { FEEDS, type FeedId, SEEDS, SPECIES, speciesLook } from '@/tools/mineral-garden/species';
import { gemStl } from '@/tools/mineral-garden/stl';

const grow = growKit();
const BOOK = SPECIES.map(speciesKind);
const kit = crystalKit();
const own = (o: Partial<OwnGem> = {}): OwnGem => ({
  ...gemOf(SPECIES[0] as (typeof SPECIES)[number]),
  name: '鑰匙石',
  id: 'own-1',
  seed: 'dew',
  need: { water: 1 },
  ...o,
});
/** 每一條邊剛好被兩個方向相反的三角形用到＝封閉 */
function openEdges(points: ArrayLike<number>, step = 3): number {
  const key = (i: number) =>
    [0, 1, 2].map((k) => Math.round((points[i * step + k] as number) * 2e3)).join();
  const seen = new Map<string, number>();
  for (let t = 0; t < points.length / step / 3; t++) {
    const v = [0, 1, 2].map((k) => key(t * 3 + k)) as [string, string, string];
    if (v[0] === v[1] || v[1] === v[2] || v[2] === v[0]) continue;
    for (const [a, b] of [
      [v[0], v[1]],
      [v[1], v[2]],
      [v[2], v[0]],
    ] as const) {
      const [k, n] = a < b ? [`${a}|${b}`, 1] : [`${b}|${a}`, -1];
      seen.set(k, (seen.get(k) ?? 0) + n);
    }
  }
  return [...seen.values()].filter(Boolean).length;
}

describe('種得出什麼', () => {
  it('66 種都有名字、說明與縮圖，沒有重複', () => {
    expect(SPECIES).toHaveLength(66);
    expect(new Set(SPECIES.map((s) => s.id)).size).toBe(66);
    expect(new Set(SPECIES.map((s) => s.name)).size).toBe(66);
    const files = readdirSync(resolve(__dirname, '../../src/tools/mineral-garden/thumbs'));
    expect(files.sort()).toEqual(SPECIES.map((s) => `${s.id}.webp`).sort());
  });
  it('照著配方餵，一定種出那一種；五天以內都做得到', () => {
    for (const s of SPECIES) {
      const feeds = FEEDS.flatMap((f) => Array<FeedId>(s.need[f] ?? 0).fill(f));
      expect(feeds.length).toBeLessThanOrEqual(5);
      expect(grow.grown(BOOK, s.seed ?? 'dew', feeds)?.id, s.name).toBe(s.id);
    }
  });
  it('每一種種子不管怎麼餵都會長出東西，跟順序沒有關係', () => {
    for (const seed of SEEDS)
      for (const a of FEEDS)
        for (const b of FEEDS)
          for (const c of FEEDS) {
            const one = grow.grown(BOOK, seed, [a, b, c]);
            expect(one).not.toBeNull();
            expect(grow.grown(BOOK, seed, [c, a, b])?.id).toBe(one?.id);
          }
  });
  it('自己做的礦石：要求一樣多時優先；養分不夠時不會長出來', () => {
    const mine = own({ need: { water: 1, iron: 1 } });
    const list = kindsOf([mine]);
    expect(grow.grown(list, 'dew', ['water', 'iron'])?.id).toBe('own-1');
    expect(grow.grown(list, 'dew', ['water', 'water'])?.id).not.toBe('own-1');
    expect(grow.grown(kindsOf([mine], 'own'), 'dew', ['water'])).toBeNull();
  });
});

describe('晶體', () => {
  it('每一種晶形都是封閉的凸多面體，中心在裡面', () => {
    for (const habit of HABITS) {
      const solids = kit.shape(habit, PLAIN_LOOK, () => 0.5);
      expect(solids.length, habit).toBeGreaterThan(0);
      for (const s of solids) {
        if (s.round) continue;
        expect(s.planes.length, habit).toBeLessThanOrEqual(36);
        for (const p of s.planes) expect(p[3], habit).toBeGreaterThan(0);
        const tris = kit
          .faces(s.planes)
          .flatMap((f) =>
            f.ring.slice(1, -1).flatMap((_, k) => [f.ring[0], f.ring[k + 1], f.ring[k + 2]]),
          )
          .flatMap((p) => [...(p as readonly number[])]);
        expect(openEdges(tris), habit).toBe(0);
      }
    }
  });
  it('每一種排法都放得進畫面，同一個號碼做出一樣的', () => {
    for (const arrange of ARRANGES)
      for (const habit of ['quartz', 'cube', 'needle', 'bubble'] as const) {
        const look = { ...PLAIN_LOOK, arrange, habit };
        const g = kit.cluster(look);
        expect(g.crystals.length).toBeGreaterThan(0);
        expect(g.top).toBeGreaterThan(0.1);
        expect(g.top).toBeLessThan(2.6);
        expect(JSON.stringify(kit.cluster(look))).toBe(JSON.stringify(g));
      }
  });
  it('隨機做出來的都合規則', () => {
    for (let i = 0; i < 60; i++) {
      const look = randomLook(kit.random(i + 1));
      expect(normalLook(look)).toEqual(look);
    }
  });
  it('場景與石頭的頂點都是有效的數字', () => {
    const s = sceneryKit(kit);
    for (const stage of STAGES) {
      const v = s.stage(stage);
      if (stage === 'none') continue;
      expect(v?.data.length ?? 0, stage).toBeGreaterThan(300);
      expect((v?.data ?? new Float32Array()).every(Number.isFinite), stage).toBe(true);
    }
  });
});

describe('STL', () => {
  it('每一種晶形與石頭都是封閉的，最低的地方是 0，高度對', () => {
    for (const habit of HABITS) {
      const buf = gemStl(
        { ...PLAIN_LOOK, habit, arrange: 'single', druse: 0, rock: ROCKS[2] as 'lime' },
        60,
      );
      const v = new DataView(buf);
      const n = v.getUint32(80, true);
      expect(buf.byteLength).toBe(84 + n * 50);
      const pts: number[] = [];
      for (let t = 0; t < n; t++)
        for (let i = 3; i < 12; i++) pts.push(v.getFloat32(84 + t * 50 + i * 4, true));
      const z = pts.filter((_, i) => i % 3 === 2);
      const low = z.reduce((a, b) => Math.min(a, b));
      const high = z.reduce((a, b) => Math.max(a, b));
      expect(low).toBeCloseTo(0, 3);
      expect(high, habit).toBeCloseTo(60, 2);
      expect(openEdges(pts), habit).toBe(0);
    }
  });
});

describe('GLB 與 STL 的形狀', () => {
  it('地面以下的切掉，只有飄浮和晶洞不切；圓球的法線向外', () => {
    const lowest = (look: Partial<typeof PLAIN_LOOK>) =>
      gemMesh({ ...PLAIN_LOOK, ...look }, 60).shells.reduce(
        (a, s) => Math.min(a, ...s.points.filter((_, i) => i % 3 === 1)),
        9,
      );
    expect(lowest({ arrange: 'cluster' })).toBeCloseTo(-0.07, 4);
    expect(lowest({ arrange: 'crowd', habit: 'bubble' })).toBeGreaterThan(-0.071);
    const ball = gemMesh({ ...PLAIN_LOOK, habit: 'bubble', arrange: 'float', druse: 0 }, 60)
      .shells[0];
    expect(ball?.smooth).toHaveLength(ball?.points.length ?? 0);
  });
});

describe('存檔', () => {
  it('存了讀回來一模一樣；壞資料整理成可以用的', () => {
    const d = { ...initialDoc(), own: [own()] };
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(normalize(null)).toEqual(initialDoc());
    const bad = normalize({
      gem: { rarity: 99, look: { habit: 'x', size: 9999, low: 'red' } },
      own: [{ id: 'amethyst', need: { water: 99, junk: 3 } }, { id: 'a' }, { id: 'a' }, 7],
      play: { seeds: ['nope'], days: 40 },
    });
    expect(bad.gem.rarity).toBe(5);
    expect(bad.gem.look.size).toBe(140);
    expect(bad.gem.look.habit).toBe(initialDoc().gem.look.habit);
    expect(bad.own[0]?.need).toEqual({ water: 7 });
    expect(new Set([...bad.own.map((o) => o.id), 'amethyst']).size).toBe(5);
    expect(bad.play.seeds).toEqual([...SEEDS]);
    expect(bad.play.days).toBe(7);
  });
});

describe('道具卡與動畫', () => {
  it('圖鑑裡的說明在三種卡片上都放得下', () => {
    for (const s of SPECIES)
      for (const c of CARDS)
        expect(cardOverflows(gemOf(s), c, '某人'), `${s.name} ${c}`).toBe(false);
  });
  it('太長的說明會提醒；圖還沒好也畫得出來', () => {
    const gem = { ...gemOf(SPECIES[0] as (typeof SPECIES)[number]), text: '很長的字'.repeat(60) };
    for (const style of CARDS) {
      expect(cardOverflows(gem, style, '')).toBe(true);
      const p = cardPicture({ gem, style, color: '#7a4fc0', maker: '某人', image: null });
      expect([p.width, p.height]).toEqual([800, 1120]);
      expect(p.items.length).toBeGreaterThan(8);
    }
  });
  it('轉一圈、左右擺頭尾接得起來；長出來從小到大', () => {
    expect(turnAt({ move: 'turn' }, 1) % 360).toBe(0);
    expect(turnAt({ move: 'sway' }, 1)).toBeCloseTo(turnAt({ move: 'sway' }, 0), 6);
    expect(growthAt({ move: 'turn' }, 0)).toBe(1);
    expect(growthAt({ move: 'grow' }, 0)).toBeLessThan(0.05);
    expect(growthAt({ move: 'grow' }, 0.8)).toBe(1);
    expect(turnAt({ move: 'grow' }, 0.9)).toBeCloseTo(0, 6);
  });
});

describe('玩家的網頁', () => {
  it('畫面的程式都是自給自足的：單獨拿出來也能跑', () => {
    for (const f of [crystalKit, sceneryKit, gemEngine, growKit, mountGarden])
      expect(() => runInNewContext(`(${f.toString()})`)).not.toThrow();
    const n = runInNewContext(
      `const k=(${crystalKit.toString()})();const s=(${sceneryKit.toString()})(k);
       k.cluster(look).crystals.length+s.stage('island').data.length`,
      { look: { ...PLAIN_LOOK }, Math, Float32Array },
    );
    expect(n).toBeGreaterThan(300);
  });
  it('關掉的種子、只有我的，都照設定；沒有外部的程式', () => {
    const d = initialDoc();
    d.own = [own({ seed: 'moss' })];
    d.play.seeds = ['dew'];
    expect(playKinds(d).every((k) => !k.seed || k.seed === 'dew')).toBe(true);
    d.play.pool = 'own';
    expect(playKinds(d)).toHaveLength(0);
    d.play.seeds = ['moss'];
    d.play.title = '</script><b>x';
    expect(playConfig(d).kinds.map((k) => k.name)).toEqual(['鑰匙石']);
    const { standalone: file } = buildHtml(d);
    expect(file).not.toMatch(/<script[^>]+src=/);
    expect(file).not.toContain('</script><b>x');
    expect(file).toContain('鑰匙石');
  });
  it('圖鑑的外觀都是完整的', () => {
    for (const s of SPECIES) expect(normalLook(speciesLook(s))).toEqual(speciesLook(s));
    expect(existsSync(resolve(__dirname, '../../src/tools/mineral-garden/UPSTREAM_LICENSE'))).toBe(
      false,
    );
  });
});
