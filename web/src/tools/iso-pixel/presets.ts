/** 現成的場景：用程式排，同一個編號排出來一樣 */
import { type Cell, type Ground, type Item, place } from './grid';
import type { IsoDoc } from './model';
import { THING, type ThingId } from './things';

type Made = Pick<IsoDoc, 'w' | 'h' | 'cells' | 'items'>;
export interface Scene {
  id: string;
  label: string;
  make: (seed: number) => Made;
  set: Partial<IsoDoc>;
}
class Plan {
  readonly cells: Cell[];
  items: Item[] = [];
  private s: number;
  constructor(
    readonly w: number,
    readonly h: number,
    g: Ground,
    z: number,
    seed: number,
  ) {
    this.cells = Array.from({ length: w * h }, () => ({ g, z }));
    this.s = (seed * 2654435761) >>> 0;
  }
  rnd(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  in(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  at(x: number, y: number): Cell | undefined {
    return this.in(x, y) ? this.cells[y * this.w + x] : undefined;
  }
  set(x: number, y: number, g: Ground, z?: number): void {
    const c = this.at(x, y);
    if (!c) return;
    c.g = g;
    if (z !== undefined) c.z = z;
  }
  rect(x0: number, y0: number, x1: number, y1: number, g: Ground, z?: number): this {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, g, z);
    return this;
  }
  put(k: ThingId, x: number, y: number, r = 0, c = 0): this {
    if (this.in(x, y)) place(this, { k, x, y, r, c });
    return this;
  }
  /** 撒在 where 的空地上 */
  scatter(
    list: readonly ThingId[],
    chance: number,
    where: (c: Cell, x: number, y: number) => boolean,
  ): this {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const c = this.at(x, y)!;
        if (!where(c, x, y) || this.rnd() > chance) continue;
        const k = list[Math.floor(this.rnd() * list.length)]!;
        const n = THING[k].colors?.length ?? 1;
        if (
          this.items.some(
            (i) => i.x <= x && i.y <= y && x < i.x + THING[i.k].w + 0 && y < i.y + THING[i.k].h,
          )
        )
          continue;
        this.put(k, x, y, Math.floor(this.rnd() * 4), Math.floor(this.rnd() * n));
      }
    return this;
  }
  done(): Made {
    return { w: this.w, h: this.h, cells: this.cells, items: this.items };
  }
}
/** 靠裡面的兩面牆（x＝0 與 y＝0） */
function room(
  p: Plan,
  color: number,
  windows: readonly number[],
  o: { wall?: ThingId; window?: ThingId } = {},
): void {
  const wall = o.wall ?? 'roomwall';
  const win = o.window ?? 'windowwall';
  p.put(wall === 'roomwall' ? 'cornerwall' : wall, 0, 0, 0, color);
  for (let x = 1; x < p.w; x++) p.put(windows.includes(x) ? win : wall, x, 0, 0, color);
  for (let y = 1; y < p.h; y++) p.put(windows.includes(y) ? win : wall, 0, y, 3, color);
}

export const SCENES: readonly Scene[] = [
  {
    id: 'island',
    label: '小島',
    set: { season: 'summer', time: 'day', weather: 'none', base: 2, back: '#cfe3e6' },
    make: (seed) => {
      const p = new Plan(16, 16, 'water', 1, seed);
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
          const d = Math.hypot(x - 7.5, y - 7.5) + (p.rnd() - 0.5) * 0.9;
          if (d < 6.2) p.set(x, y, 'sand', 1);
          if (d < 4.9) p.set(x, y, 'grass', 2);
          if (Math.hypot(x - 5.5, y - 5) < 2.4) p.set(x, y, 'grass', 4);
        }
      p.put('lighthouse', 5, 4, 0, 0).put('cottage', 8, 8, 0, 1);
      p.rect(10, 10, 10, 11, 'path');
      p.rect(9, 10, 9, 10, 'path');
      for (let y = 11; y < 16; y++) p.put('pier', 9, y);
      p.put('boat', 11, 14, 1, 1).put('barrel', 8, 11).put('fence', 7, 10).put('hero', 9, 12, 0, 1);
      p.scatter(['palm', 'rock', 'bush'], 0.24, (c, _, y) => c.g === 'sand' && y < 14);
      p.scatter(['tree', 'flowers', 'bush', 'flowers', 'pine'], 0.42, (c) => c.g === 'grass');
      return p.done();
    },
  },
  {
    id: 'valley',
    label: '溪谷瀑布',
    set: { season: 'spring', time: 'day', weather: 'petals', base: 2, back: '#dfe9e0' },
    make: (seed) => {
      const p = new Plan(16, 16, 'grass', 2, seed);
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
          const up = x + y < 9 ? 8 : x + y < 13 ? 5 : 2;
          p.set(x, y, 'grass', up);
        }
      for (let i = 0; i < 16; i++)
        for (const k of [0, 1]) {
          const x = Math.min(15, i + k);
          const c = p.at(x, i)!;
          p.set(x, i, 'water', c.z - (i > 6 ? 0 : 0));
          if (i > 0) p.set(x, i - 1, 'water');
        }
      p.rect(8, 8, 11, 11, 'water', 2);
      for (const [x, y] of [
        [7, 10],
        [8, 12],
        [12, 9],
        [11, 12],
      ] as const)
        if (p.at(x, y)?.g === 'grass') p.set(x, y, 'sand');
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++)
          if (p.at(x, y)!.g !== 'water' && x + y > 25 && Math.abs(x - y) < 3)
            p.set(x, y, 'sand', 2);
      p.put('sakura', 5, 10)
        .put('sakura', 13, 7, 0, 1)
        .put('sakura', 2, 5)
        .put('bench', 5, 12)
        .put('hero', 6, 11, 0, 3)
        .put('cat', 4, 13);
      for (const [x, y] of [
        [9, 9],
        [10, 11],
      ] as const)
        p.put('lily', x, y);
      p.scatter(
        ['pine', 'tree', 'pine'],
        0.3,
        (c, x, y) => c.g === 'grass' && c.z > 2 && Math.abs(x - y) > 1,
      );
      p.scatter(['flowers', 'bush', 'rock', 'sakura', 'reeds'], 0.24, (c) => c.g === 'grass');
      return p.done();
    },
  },
  {
    id: 'town',
    label: '石板小鎮',
    set: { season: 'summer', time: 'dusk', weather: 'none', base: 2, back: '#e8c9b0' },
    make: (seed) => {
      const p = new Plan(18, 18, 'grass', 2, seed);
      p.rect(0, 8, 17, 10, 'cobble').rect(8, 0, 10, 17, 'cobble').rect(6, 6, 12, 12, 'cobble');
      p.put('fountain', 8, 8);
      p.put('house', 2, 5, 0, 0)
        .put('brickhouse', 12, 4, 0, 1)
        .put('cottage', 4, 12, 3, 4)
        .put('cottage', 13, 13, 0, 2)
        .put('tower', 5, 1, 0, 2)
        .put('brickhouse', 13, 1, 0, 5)
        .put('windmill', 1, 14, 0, 0);
      p.put('stall', 11, 11, 0, 0)
        .put('stall', 6, 12, 0, 1)
        .put('board', 11, 7)
        .put('cart', 14, 9, 0);
      for (const [x, y] of [
        [7, 7],
        [11, 6],
        [7, 11],
        [10, 14],
        [16, 8],
        [2, 10],
      ] as const)
        p.put('lamp', x, y);
      p.put('villager', 10, 11, 0, 2)
        .put('villager', 7, 9, 0, 3)
        .put('hero', 9, 13, 0, 0)
        .put('dog', 10, 12)
        .put('knight', 9, 5, 0, 1)
        .put('bench', 11, 9, 1);
      p.put('planter', 5, 7, 0, 0)
        .put('planter', 4, 7, 0, 1)
        .put('barrel', 14, 6)
        .put('crates', 6, 14);
      p.scatter(['tree', 'bush', 'flowers', 'flowers', 'bush'], 0.2, (c) => c.g === 'grass');
      return p.done();
    },
  },
  {
    id: 'tavern',
    label: '冒險者酒館',
    set: { season: 'autumn', time: 'night', weather: 'none', base: 1, back: '#2a2030' },
    make: (seed) => {
      const p = new Plan(13, 12, 'planks', 1, seed);
      room(p, 0, [3, 8]);
      p.put('fireplace', 5, 1)
        .put('rug', 5, 3, 0, 0)
        .put('chair', 5, 3, 2, 1)
        .put('chair', 7, 4, 1, 1)
        .put('dog', 6, 3);
      p.put('shelf', 9, 1).put('shelf', 10, 1).put('shelf', 11, 1).put('barrel', 12, 1);
      for (let x = 8; x < 12; x++) p.put('counter', x, 3);
      p.put('villager', 10, 2, 0, 5);
      for (let x = 8; x < 12; x++) p.put('stool', x, 4);
      for (const [x, y] of [
        [2, 6],
        [7, 7],
        [3, 9],
      ] as const)
        p.put('table', x, y)
          .put('stool', x, y + 1)
          .put('stool', x + 1, y + 1)
          .put('stool', x, y - 1)
          .put('stool', x + 1, y - 1);
      p.put('hero', 2, 7, 0, 0)
        .put('mage', 8, 8, 0, 0)
        .put('knight', 7, 6, 0, 3)
        .put('hooded', 11, 10, 0, 0)
        .put('roundtable', 10, 9)
        .put('chair', 10, 10, 2, 0);
      p.put('bookshelf', 1, 3, 3)
        .put('barrel', 1, 1)
        .put('crates', 1, 2)
        .put('candles', 1, 5)
        .put('plant', 1, 11)
        .put('candles', 12, 7)
        .put('chandelier', 5, 8)
        .put('chandelier', 9, 6)
        .put('board', 1, 8, 3)
        .put('barrel', 12, 11)
        .put('barrel', 12, 10);
      return p.done();
    },
  },
  {
    id: 'harbor',
    label: '港口',
    set: { season: 'summer', time: 'day', weather: 'none', base: 2, back: '#d3e4ea' },
    make: (seed) => {
      const p = new Plan(18, 16, 'water', 1, seed);
      p.rect(0, 0, 17, 6, 'cobble', 2).rect(0, 0, 17, 1, 'grass', 3);
      p.put('brickhouse', 1, 2, 0, 1)
        .put('house', 5, 2, 0, 0)
        .put('brickhouse', 10, 2, 0, 4)
        .put('stall', 14, 4, 0, 5);
      for (const x of [4, 12])
        for (let y = 7; y < 14; y++) p.put('pier', x, y).put('pier', x + 1, y);
      p.put('boat', 7, 9, 1, 1)
        .put('boat', 9, 11, 1, 0)
        .put('boat', 14, 9, 1, 2)
        .put('boat', 1, 10, 1, 3);
      p.put('crates', 4, 8)
        .put('barrel', 5, 7)
        .put('crates', 13, 10)
        .put('crates', 9, 5)
        .put('barrel', 8, 6)
        .put('barrel', 9, 6);
      p.put('hero', 5, 12, 0, 3)
        .put('villager', 12, 9, 0, 1)
        .put('cat', 13, 7, 0, 0)
        .put('villager', 3, 5, 0, 5);
      p.put('lamp', 4, 6).put('lamp', 13, 6).put('flag', 17, 5, 0, 1).put('cart', 15, 6);
      p.scatter(['tree', 'bush', 'tree', 'flowers'], 0.5, (c) => c.g === 'grass');
      return p.done();
    },
  },
  {
    id: 'grave',
    label: '荒廢的墓園',
    set: {
      season: 'autumn',
      time: 'night',
      weather: 'fireflies',
      amount: 60,
      base: 2,
      back: '#1f2233',
    },
    make: (seed) => {
      const p = new Plan(15, 15, 'grass', 2, seed);
      p.rect(7, 4, 7, 14, 'path').rect(3, 8, 11, 8, 'path').rect(5, 1, 9, 4, 'stone', 3);
      p.put('altar', 6, 3, 0, 1)
        .put('statue', 7, 1)
        .put('pillar', 5, 1)
        .put('ruin', 9, 1)
        .put('ruin', 5, 4)
        .put('pillar', 9, 4);
      for (const y of [6, 10, 12])
        for (const x of [2, 4, 9, 11, 13])
          if (p.rnd() > 0.18) p.put(p.rnd() > 0.3 ? 'grave' : 'cross', x, y);
      for (let x = 0; x < 15; x++)
        if (x < 6 || x > 8) p.put(p.rnd() > 0.2 ? 'stonewall' : 'rock', x, 14);
      p.put('coffin', 12, 7)
        .put('lantern', 6, 9)
        .put('lantern', 8, 9)
        .put('lantern', 6, 13)
        .put('lantern', 8, 13)
        .put('ghost', 10, 9)
        .put('hooded', 7, 6, 0, 0)
        .put('ghost', 3, 11);
      p.scatter(
        ['bare', 'pine', 'bush', 'rock', 'bare', 'mushroom'],
        0.17,
        (c, _, y) => c.g === 'grass' && y < 14,
      );
      return p.done();
    },
  },
  {
    id: 'snow',
    label: '雪村',
    set: { season: 'winter', time: 'night', weather: 'snow', amount: 55, base: 2, back: '#33405e' },
    make: (seed) => {
      const p = new Plan(16, 16, 'snow', 2, seed);
      p.rect(0, 0, 15, 3, 'snow', 4)
        .rect(0, 0, 4, 6, 'snow', 4)
        .rect(7, 4, 8, 15, 'path')
        .rect(3, 9, 13, 9, 'path');
      p.rect(10, 11, 14, 14, 'ice', 2);
      p.put('cabin', 4, 7, 0, 0)
        .put('cottage', 10, 6, 0, 0)
        .put('cabin', 3, 11, 0, 1)
        .put('hut', 11, 1);
      p.put('campfire', 8, 11)
        .put('log', 9, 12)
        .put('lamp', 6, 9)
        .put('lamp', 9, 7)
        .put('villager', 7, 12, 0, 0)
        .put('hooded', 9, 10, 0, 3)
        .put('dog', 10, 10);
      p.scatter(['pine', 'pine', 'tree', 'rock'], 0.3, (c) => c.g === 'snow');
      return p.done();
    },
  },
  {
    id: 'shrine',
    label: '山上的神社',
    set: {
      season: 'autumn',
      time: 'dusk',
      weather: 'leaves',
      amount: 45,
      base: 2,
      back: '#e9c7a2',
    },
    make: (seed) => {
      const p = new Plan(15, 17, 'grass', 2, seed);
      p.rect(0, 0, 14, 6, 'grass', 6)
        .rect(0, 7, 14, 10, 'grass', 4)
        .rect(4, 1, 10, 6, 'stone', 6)
        .rect(7, 7, 8, 16, 'cobble');
      p.put('shrine', 6, 2, 0, 0).put('torii', 7, 14, 0, 0).put('torii', 7, 9, 0, 0);
      p.rect(7, 7, 8, 7, 'cobble', 5)
        .rect(7, 8, 8, 10, 'cobble', 4)
        .rect(7, 11, 8, 11, 'cobble', 3);
      p.put('lantern', 6, 6)
        .put('lantern', 9, 6)
        .put('lantern', 6, 13)
        .put('lantern', 9, 13)
        .put('hooded', 8, 5, 0, 3)
        .put('cat', 5, 5, 0, 2)
        .put('hero', 8, 12, 0, 2);
      p.scatter(['bamboo'], 0.7, (c, x) => c.g === 'grass' && x < 3);
      p.scatter(['tree', 'tree', 'bush', 'rock', 'pine'], 0.36, (c) => c.g === 'grass');
      return p.done();
    },
  },
  {
    id: 'market',
    label: '夜市',
    set: { season: 'summer', time: 'night', weather: 'none', base: 1, back: '#201c30' },
    make: (seed) => {
      const p = new Plan(16, 14, 'cobble', 1, seed);
      p.rect(0, 0, 15, 1, 'stone', 1).rect(0, 12, 15, 13, 'road', 1);
      for (let i = 0; i < 5; i++) p.put('stall', i * 3 + 1, 3, 0, [0, 3, 1, 4, 2][i]!);
      for (let i = 0; i < 4; i++) p.put('stall', i * 3 + 3, 8, 2, [6, 0, 5, 3][i]!);
      for (let i = 0; i < 4; i++) p.put('papers', i * 4 + 1, 5, 0, i % 2);
      p.put('vending', 1, 1, 0, 0)
        .put('vending', 2, 1, 0, 1)
        .put('vending', 13, 1, 0, 0)
        .put('brickwall', 4, 0)
        .put('brickwall', 5, 0)
        .put('brickwall', 6, 0)
        .put('board', 8, 1)
        .put('car', 10, 12, 0, 0)
        .put('car', 3, 12, 0, 2);
      for (const [x, y, c] of [
        [3, 6, 0],
        [6, 7, 3],
        [9, 6, 2],
        [12, 7, 7],
        [5, 5, 5],
        [14, 6, 1],
        [2, 10, 4],
      ] as const)
        p.put('villager', x, y, 0, c);
      p.put('cat', 8, 11, 0, 0)
        .put('hooded', 15, 10, 0, 1)
        .put('lamp', 0, 11)
        .put('lamp', 15, 11)
        .put('barrel', 0, 4)
        .put('crates', 0, 5);
      return p.done();
    },
  },
  {
    id: 'library',
    label: '圖書館',
    set: { season: 'spring', time: 'day', weather: 'none', base: 1, back: '#e8dcc8' },
    make: (seed) => {
      const p = new Plan(14, 13, 'planks', 1, seed);
      p.rect(0, 0, 13, 4, 'planks', 3);
      room(p, 1, [2, 5, 8, 11]);
      for (const x of [1, 3, 4, 6, 7, 9, 10, 12, 13]) p.put('bookshelf', x, 1);
      for (const y of [6, 7, 9, 10]) p.put('bookshelf', 1, y, 3);
      p.rect(6, 4, 7, 4, 'planks', 2)
        .put('rug', 6, 7, 0, 1)
        .put('roundtable', 6, 7)
        .put('chair', 7, 7, 1, 2)
        .put('chair', 5, 7, 3, 2)
        .put('chair', 6, 8, 2, 2);
      p.put('table', 10, 7)
        .put('chair', 10, 8, 2, 0)
        .put('chair', 11, 8, 2, 0)
        .put('candles', 9, 7)
        .put('table', 10, 10)
        .put('chair', 11, 11, 2, 0);
      for (let x = 3; x < 6; x++) p.put('bookshelf', x, 11, 2);
      p.put('plant', 1, 5)
        .put('plant', 13, 5)
        .put('sofa', 2, 3, 0, 2)
        .put('sofa', 10, 3, 0, 4)
        .put('villager', 7, 10, 0, 2)
        .put('mage', 3, 6, 0, 0)
        .put('cat', 8, 9, 0, 1)
        .put('candles', 1, 12)
        .put('statue', 13, 12);
      return p.done();
    },
  },
  {
    id: 'dungeon',
    label: '地城的房間',
    set: { season: 'summer', time: 'night', weather: 'none', base: 1, back: '#17141d' },
    make: (seed) => {
      const p = new Plan(14, 13, 'stone', 1, seed);
      for (let x = 0; x < 14; x++) if (x !== 6 && x !== 7) p.put('battlement', x, 0);
      p.put('gate', 6, 0);
      for (let y = 1; y < 13; y++) p.put('battlement', 0, y, 3);
      p.rect(9, 7, 12, 10, 'lava', 1).rect(5, 1, 8, 3, 'stone', 2).put('portal', 6, 1, 0, 0);
      for (const [x, y] of [
        [3, 3],
        [10, 3],
        [3, 9],
        [7, 9],
      ] as const)
        p.put(p.rnd() > 0.35 ? 'pillar' : 'ruin', x, y);
      for (const [x, y] of [
        [2, 1],
        [12, 1],
        [1, 6],
        [1, 11],
      ] as const)
        p.put('torch', x, y);
      p.put('chest', 4, 11)
        .put('chest', 12, 4)
        .put('skull', 10, 5)
        .put('coffin', 2, 7)
        .put('sword', 5, 7)
        .put('hero', 6, 6, 0, 0)
        .put('mage', 5, 9, 0, 1)
        .put('knight', 7, 5, 0, 1)
        .put('slime', 9, 5, 0, 0)
        .put('slime', 8, 6, 0, 2)
        .put('cauldron', 12, 12, 0, 0)
        .put('barrel', 1, 1);
      p.scatter(['rock', 'mushroom', 'crystal'], 0.05, (c) => c.g === 'stone' && c.z === 1);
      return p.done();
    },
  },
  {
    id: 'desert',
    label: '沙漠遺跡',
    set: { season: 'summer', time: 'day', weather: 'none', base: 2, back: '#f3e2c0' },
    make: (seed) => {
      const p = new Plan(16, 15, 'sand', 2, seed);
      for (let y = 0; y < 15; y++)
        for (let x = 0; x < 16; x++)
          if (Math.sin(x * 0.7 + y * 0.35 + seed) > 0.72) p.set(x, y, 'sand', 3);
      p.rect(3, 1, 10, 6, 'stone', 3)
        .rect(5, 2, 8, 4, 'stone', 4)
        .put('altar', 6, 2, 0, 2)
        .put('gate', 6, 6);
      for (const x of [3, 5, 8, 10]) p.put(p.rnd() > 0.4 ? 'pillar' : 'ruin', x, 6);
      for (const y of [1, 3]) p.put('pillar', 3, y).put(y === 1 ? 'pillar' : 'ruin', 10, y);
      p.rect(11, 9, 13, 11, 'water', 2)
        .put('palm', 10, 9)
        .put('palm', 14, 10)
        .put('palm', 12, 8)
        .put('reeds', 13, 12)
        .put('reeds', 10, 11);
      p.put('tent', 3, 10, 0, 3)
        .put('campfire', 6, 11)
        .put('hero', 7, 9, 0, 0)
        .put('villager', 7, 12, 0, 5)
        .put('crates', 2, 12)
        .put('skull', 1, 8)
        .put('statue', 1, 3);
      p.scatter(['rock', 'bare', 'rock'], 0.07, (c) => c.g === 'sand');
      return p.done();
    },
  },
  {
    id: 'camp',
    label: '森林裡的營地',
    set: {
      season: 'summer',
      time: 'night',
      weather: 'fireflies',
      amount: 45,
      base: 2,
      back: '#1b2a35',
    },
    make: (seed) => {
      const p = new Plan(14, 14, 'grass', 2, seed);
      p.rect(5, 5, 9, 9, 'dirt')
        .rect(0, 11, 13, 12, 'water', 2)
        .rect(6, 10, 7, 13, 'dirt', 2)
        .rect(6, 11, 7, 12, 'water', 2)
        .put('bridge', 6, 11, 1)
        .put('bridge', 6, 12, 1);
      p.put('campfire', 7, 7)
        .put('tent', 3, 4, 3, 2)
        .put('tent', 7, 2, 0, 0)
        .put('log', 7, 9)
        .put('log', 5, 7, 1)
        .put('hero', 6, 8, 0, 0)
        .put('mage', 8, 6, 0, 0)
        .put('knight', 9, 8, 0, 3)
        .put('dog', 6, 6)
        .put('crates', 10, 5)
        .put('sign', 5, 10);
      p.scatter(
        ['pine', 'tree', 'pine', 'bush', 'mushroom', 'stump'],
        0.42,
        (c, x, y) => c.g === 'grass' && (x < 3 || y < 4 || x > 10 || y > 12),
      );
      p.scatter(['flowers', 'bush', 'rock'], 0.14, (c) => c.g === 'grass');
      return p.done();
    },
  },
  {
    id: 'meadow',
    label: '空的草地',
    set: { season: 'spring', time: 'day', weather: 'none', base: 2, back: '#dfe9e0' },
    make: (seed) => new Plan(12, 12, 'grass', 2, seed).done(),
  },
];
