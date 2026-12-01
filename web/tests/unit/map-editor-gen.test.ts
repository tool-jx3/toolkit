/**
 * 地圖編輯器的隨機產生（web/src/tools/map-editor/gen/，規格 F200～F209、3.7）：
 * - 同一個種子同一張地圖、不同的種子不同；設定的整理；
 * - 村鎮：建築不重疊、不壓到道路與水、道路連通、大門通到道路、每種建築的房間與擺設、二樓、屋外、圍牆與城門、田；
 * - 城市：區（數量、名字）、街道、房子、城牆與城門（在輪廓上、道路出城的地方）、城堡、河與橋、名稱、市集村；
 * - 樓層的格子模型（牆、門、窗的規則）、城牆開城門。
 */
import { describe, expect, it } from 'vitest';
import { DECORS } from '@/tools/map-editor/decorCatalog';
import { planCity } from '@/tools/map-editor/gen/city';
import { Dice, freshSeed } from '@/tools/map-editor/gen/dice';
import { QUARTER_NAMES, SEED_WORDS } from '@/tools/map-editor/gen/names';
import {
  CITY_DEFAULTS,
  type CityOptions,
  readCityOptions,
  readVillageOptions,
  VILLAGE_DEFAULTS,
  type VillageOptions,
} from '@/tools/map-editor/gen/params';
import { PLAN_DECORS, STAMPS } from '@/tools/map-editor/gen/props';
import { gapToSegment, pointInRing, ringSegments, xy } from '@/tools/map-editor/gen/shapes';
import { boundaryOf, MARK, readStorey, StoreyGrid } from '@/tools/map-editor/gen/storey';
import {
  type BuildingKind,
  type GenPlan,
  type PlanBuilding,
  type PlanRampart,
  type PropKind,
  type TerrainId,
  terrainAt,
} from '@/tools/map-editor/gen/types';
import { planVillage } from '@/tools/map-editor/gen/village';
import { type Bastion, openGateway, settleWall } from '@/tools/map-editor/gen/walls';

const village = (p: Partial<VillageOptions> = {}) => planVillage({ ...VILLAGE_DEFAULTS, ...p });
const city = (p: Partial<CityOptions> = {}) => planCity({ ...CITY_DEFAULTS, ...p });

/** Uint8Array 換成一般陣列再比（訊息比較好讀） */
const plain = (plan: GenPlan) =>
  JSON.parse(JSON.stringify({ ...plan, terrain: [...plan.terrain] }));

const kindsOf = (b: PlanBuilding, level: 'ground' | 'upper' = 'ground') =>
  new Set((b[level]?.props ?? []).map((p) => p.kind));

const cellsOf = (plan: GenPlan) =>
  [...plan.terrain].map((_, i) => terrainAt(plan, i % plan.cols, Math.floor(i / plan.cols)));

/** 收集好幾個種子的建築，直到每一種都有 */
function buildingsOfEveryKind(): Map<BuildingKind, PlanBuilding[]> {
  const out = new Map<BuildingKind, PlanBuilding[]>();
  for (let i = 0; i < 40; i++) {
    for (const paved of [false, true]) {
      const plan = village({ seed: `kinds-${i}`, paved, houses: 24, width: 80, height: 60 });
      for (const b of plan.buildings) {
        const list = out.get(b.kind) ?? [];
        list.push(b);
        out.set(b.kind, list);
      }
    }
  }
  return out;
}

const ROADS: TerrainId[] = ['road', 'path'];

/** 城牆的每一段 */
const rampartSegments = (r: PlanRampart) => {
  const pts = [];
  for (let i = 0; i < r.pts.length; i += 2)
    pts.push(xy(r.pts[i] as number, r.pts[i + 1] as number));
  return ringSegments(pts, r.closed);
};

describe('隨機產生：種子與設定', () => {
  it('同一個種子、同樣的設定是同一張；換種子、換設定就不同', () => {
    expect(plain(village())).toEqual(plain(village()));
    expect(plain(village({ paved: true, hasRiver: true, enclosure: 'stone' }))).toEqual(
      plain(village({ paved: true, hasRiver: true, enclosure: 'stone' })),
    );
    expect(plain(city())).toEqual(plain(city()));
    expect(plain(city({ scale: 'market' }))).toEqual(plain(city({ scale: 'market' })));
    expect(plain(village({ seed: '另一個' }))).not.toEqual(plain(village()));
    expect(plain(city({ seed: '另一個' }))).not.toEqual(plain(city()));
    /* 中文種子也可以 */
    expect(village({ seed: '霧之村' }).buildings.length).toBeGreaterThan(0);
  });

  it('名稱開關只影響標籤（建築、房間、擺設不變）', () => {
    const a = village({ seed: 'names', labels: true });
    const b = village({ seed: 'names', labels: false });
    expect(a.labels.length).toBe(a.buildings.length);
    expect(b.labels).toEqual([]);
    expect(plain({ ...a, labels: [] })).toEqual(plain(b));
  });

  it('屋頂開關只決定要不要做屋頂的圖層', () => {
    const a = village({ seed: 'roof', roofLayer: true });
    const b = village({ seed: 'roof', roofLayer: false });
    expect(a.roofs).toBe(true);
    expect(b.roofs).toBe(false);
    expect(plain({ ...a, roofs: false })).toEqual(plain(b));
  });

  it('設定的整理：範圍外夾回、型別不對用預設；種子去掉前後的空白', () => {
    expect(readVillageOptions(null)).toEqual(VILLAGE_DEFAULTS);
    expect(readCityOptions(undefined)).toEqual(CITY_DEFAULTS);
    const v = readVillageOptions({
      width: 999,
      height: 1,
      houses: 2.6,
      farmland: 3,
      woods: -1,
      enclosure: 'x',
      seed: 5,
    });
    expect(v).toMatchObject({
      width: 160,
      height: 12,
      houses: 3,
      farmland: 1,
      woods: 0,
      enclosure: 'none',
      seed: VILLAGE_DEFAULTS.seed,
    });
    const c = readCityOptions({ width: 10, height: 999, quarters: 99, scale: 'huge', crowding: 2 });
    expect(c).toMatchObject({ width: 60, height: 200, quarters: 30, scale: 'city', crowding: 1 });
    expect(readVillageOptions({ seed: 'x'.repeat(80) }).seed).toHaveLength(40);
    /* 前後的空白不算：「 石橋 」與「石橋」是同一張 */
    expect(readVillageOptions({ seed: '  石橋 ' }).seed).toBe('石橋');
    expect(readCityOptions({ seed: '\t白鷺 ' }).seed).toBe('白鷺');
    expect(plain(planVillage(readVillageOptions({ ...VILLAGE_DEFAULTS, seed: ' 霧 ' })))).toEqual(
      plain(village({ seed: '霧' })),
    );
  });

  it('骰子：整數兩端都含、加權、洗牌是決定性的；換一個種子是「詞-四位數」', () => {
    const r = new Dice('test');
    const seen = new Set<number>();
    for (let i = 0; i < 400; i++) seen.add(r.roll(1, 3));
    expect([...seen].sort()).toEqual([1, 2, 3]);
    const a = new Dice('s').shuffled([1, 2, 3, 4, 5, 6]);
    expect(new Dice('s').shuffled([1, 2, 3, 4, 5, 6])).toEqual(a);
    expect([...a].sort()).toEqual([1, 2, 3, 4, 5, 6]);
    expect(
      new Dice('w').byWeight([
        { value: 'a', weight: 0 },
        { value: 'b', weight: 1 },
      ]),
    ).toBe('b');
    const seed = freshSeed(SEED_WORDS, () => 0.5);
    expect(seed).toMatch(/^.+-\d{4}$/);
    expect(SEED_WORDS).toContain(seed.split('-')[0]);
  });
});

describe('隨機產生：村鎮', () => {
  const seeds = Array.from({ length: 8 }, (_, i) => `v-${i}`);

  it('建築數量照設定（放得下時）、彼此不重疊而且至少隔一格', () => {
    for (const seed of seeds)
      for (const paved of [false, true]) {
        const plan = village({ seed, paved, houses: 12, width: 80, height: 60 });
        expect(plan.buildings.length, seed).toBeGreaterThan(4);
        expect(plan.buildings.length).toBeLessThanOrEqual(12);
        const bs = plan.buildings;
        for (let i = 0; i < bs.length; i++)
          for (let j = i + 1; j < bs.length; j++) {
            const a = bs[i] as PlanBuilding;
            const b = bs[j] as PlanBuilding;
            const apart =
              a.x + a.w + 1 <= b.x ||
              b.x + b.w + 1 <= a.x ||
              a.y + a.h + 1 <= b.y ||
              b.y + b.h + 1 <= a.y;
            expect(apart, `${seed} ${a.name}/${b.name}`).toBe(true);
          }
      }
  });

  it('建築不壓到道路、水；擺設在建築裡面', () => {
    for (const seed of seeds) {
      const plan = village({ seed, hasRiver: true, houses: 14, width: 80, height: 60 });
      for (const b of plan.buildings) {
        for (let y = b.y; y < b.y + b.h; y++)
          for (let x = b.x; x < b.x + b.w; x++)
            expect(['road', 'path', 'water', 'deep'], `${seed} ${b.name} ${x},${y}`).not.toContain(
              terrainAt(plan, x, y),
            );
        for (const p of [...b.ground.props, ...(b.upper?.props ?? [])]) {
          expect(p.x).toBeGreaterThanOrEqual(b.x);
          expect(p.x).toBeLessThanOrEqual(b.x + b.w);
          expect(p.y).toBeGreaterThanOrEqual(b.y);
          expect(p.y).toBeLessThanOrEqual(b.y + b.h);
        }
      }
    }
  });

  it('道路（含大門前的小路）全部連在一起', () => {
    for (const seed of seeds)
      for (const paved of [false, true]) {
        const plan = village({ seed, paved, houses: 12, width: 70, height: 50 });
        const road = (x: number, y: number) =>
          x >= 0 &&
          y >= 0 &&
          x < plan.cols &&
          y < plan.rows &&
          ROADS.includes(terrainAt(plan, x, y));
        const cells: [number, number][] = [];
        for (let y = 0; y < plan.rows; y++)
          for (let x = 0; x < plan.cols; x++) if (road(x, y)) cells.push([x, y]);
        expect(cells.length).toBeGreaterThan(0);
        const first = cells[0] as [number, number];
        const seen = new Set<string>([first.join()]);
        const q = [first];
        while (q.length) {
          const [x, y] = q.pop() as [number, number];
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ] as const) {
            const k = `${x + dx},${y + dy}`;
            if (!seen.has(k) && road(x + dx, y + dy)) {
              seen.add(k);
              q.push([x + dx, y + dy]);
            }
          }
        }
        expect(seen.size, `${seed} paved=${paved}`).toBe(cells.length);
      }
  });

  it('每棟建築的大門開在外牆上，門外就是道路', () => {
    for (const seed of seeds) {
      const plan = village({ seed, houses: 12, width: 70, height: 50 });
      for (const b of plan.buildings) {
        const outer = b.ground.openings.filter(
          (o) =>
            o.kind === 'door' &&
            ((o.horizontal && (o.y === b.y || o.y === b.y + b.h)) ||
              (!o.horizontal && (o.x === b.x || o.x === b.x + b.w))),
        );
        expect(outer.length, `${seed} ${b.name}`).toBeGreaterThan(0);
        /* 至少一扇門的門外（離牆半格）是道路 */
        const toRoad = outer.some((o) => {
          const cands: [number, number][] = o.horizontal
            ? [
                [Math.floor(o.x), o.y],
                [Math.floor(o.x), o.y - 1],
              ]
            : [
                [o.x, Math.floor(o.y)],
                [o.x - 1, Math.floor(o.y)],
              ];
          return cands.some(
            ([x, y]) =>
              (x < b.x || x >= b.x + b.w || y < b.y || y >= b.y + b.h) &&
              ROADS.includes(terrainAt(plan, x, y)),
          );
        });
        expect(toRoad, `${seed} ${b.name}`).toBe(true);
      }
    }
  });

  it('牆圍住地板：外牆沒有缺口（門、窗除外），地板都在建築裡', () => {
    const plan = village({ seed: 'walls', houses: 12 });
    for (const b of plan.buildings) {
      const floorCells = new Set(
        b.ground.floors.flatMap((f) => f.cells.map((c) => `${c.col},${c.row}`)),
      );
      expect(floorCells.size).toBe(b.w * b.h);
      /* 外框每一格邊：牆段覆蓋、或是門窗 */
      const covered = (x1: number, y1: number, x2: number, y2: number) =>
        b.ground.walls.some((w) =>
          y1 === y2
            ? w.y1 === y1 && w.y2 === y1 && Math.min(w.x1, w.x2) <= x1 && Math.max(w.x1, w.x2) >= x2
            : w.x1 === x1 &&
              w.x2 === x1 &&
              Math.min(w.y1, w.y2) <= y1 &&
              Math.max(w.y1, w.y2) >= y2,
        ) ||
        b.ground.openings.some((o) =>
          y1 === y2
            ? o.horizontal && o.y === y1 && o.x === x1 + 0.5
            : !o.horizontal && o.x === x1 && o.y === y1 + 0.5,
        );
      for (let x = b.x; x < b.x + b.w; x++) {
        expect(covered(x, b.y, x + 1, b.y), `${b.name} 上 ${x}`).toBe(true);
        expect(covered(x, b.y + b.h, x + 1, b.y + b.h), `${b.name} 下 ${x}`).toBe(true);
      }
      for (let y = b.y; y < b.y + b.h; y++) {
        expect(covered(b.x, y, b.x, y + 1), `${b.name} 左 ${y}`).toBe(true);
        expect(covered(b.x + b.w, y, b.x + b.w, y + 1), `${b.name} 右 ${y}`).toBe(true);
      }
    }
  });

  describe('每種建築的房間與擺設', () => {
    const all = buildingsOfEveryKind();
    const kinds: BuildingKind[] = [
      'house',
      'tavern',
      'smithy',
      'shop',
      'chapel',
      'barn',
      'warehouse',
    ];

    it('七種建築都產生得出來，大小照原作', () => {
      for (const k of kinds) expect(all.get(k)?.length ?? 0, k).toBeGreaterThan(0);
      for (const b of all.get('tavern') ?? []) {
        expect(Math.max(b.w, b.h)).toBeGreaterThanOrEqual(10);
        expect(Math.max(b.w, b.h)).toBeLessThanOrEqual(13);
        expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(8);
      }
      for (const b of all.get('chapel') ?? []) {
        expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(7);
        expect(Math.max(b.w, b.h)).toBeLessThanOrEqual(13);
      }
    });

    /** 至少 ratio 的建築有這個擺設（原作有些擺設放不下就不放，例如被大門前的走道擋住） */
    const share = (list: PlanBuilding[], kind: PropKind) =>
      list.filter((b) => kindsOf(b).has(kind)).length / Math.max(1, list.length);

    it('酒館：大廳（木地板、吧台、凳子、壁爐、桌子）、廚房（磁磚、烤爐、工作台、大鍋）、倉庫（酒桶）；一定有二樓（客房的床、樓梯在同一個位置）', () => {
      const list = all.get('tavern') ?? [];
      for (const b of list) {
        const k = kindsOf(b);
        for (const need of [
          'bar',
          'stool',
          'oven',
          'worktable',
          'cauldron',
          'keg',
          'stairs',
        ] as PropKind[])
          expect(k.has(need), `${b.name} ${need}`).toBe(true);
        expect(b.ground.floors.map((f) => f.floor).sort()).toEqual(['tiles', 'wood']);
        expect(b.upper).not.toBeNull();
        expect(kindsOf(b, 'upper').has('bed')).toBe(true);
        const s1 = b.ground.props.find((p) => p.kind === 'stairs');
        const s2 = b.upper?.props.find((p) => p.kind === 'stairs');
        expect(s2).toMatchObject({ x: s1?.x, y: s1?.y, rot: s1?.rot });
        /* 隔間：大廳／廚房／倉庫之間有門 */
        expect(b.ground.openings.filter((o) => o.kind === 'door').length).toBeGreaterThanOrEqual(3);
      }
      expect(share(list, 'hearth')).toBeGreaterThan(0.9);
      expect(
        list.filter((b) => kindsOf(b).has('table') || kindsOf(b).has('round-table')).length /
          list.length,
      ).toBeGreaterThan(0.6);
    });

    it('鐵匠鋪：石地板的工坊（鍛爐、武器架、工作台、鐵砧、兩扇並排的大門），夠深時後面是住處（木地板、床）', () => {
      const list = all.get('smithy') ?? [];
      for (const b of list) {
        const k = kindsOf(b);
        for (const need of ['forge', 'rack', 'worktable'] as PropKind[])
          expect(k.has(need), `${b.name} ${need}`).toBe(true);
        expect(b.ground.floors.some((f) => f.floor === 'stone')).toBe(true);
        if (b.ground.floors.some((f) => f.floor === 'wood')) expect(k.has('bed')).toBe(true);
        expect(b.ground.openings.filter((o) => o.kind === 'door').length).toBeGreaterThanOrEqual(2);
      }
      expect(share(list, 'anvil')).toBeGreaterThan(0.8);
    });

    it('禮拜堂：石地板、地毯的走道、祭壇、兩側長椅、講經台、燭台、雕像；旁邊有墓碑', () => {
      const list = all.get('chapel') ?? [];
      for (const b of list) {
        const k = kindsOf(b);
        for (const need of ['altar', 'pew', 'lectern', 'candles', 'statue'] as PropKind[])
          expect(k.has(need), `${b.name} ${need}`).toBe(true);
        expect(b.ground.floors.map((f) => f.floor).sort()).toEqual(['carpet', 'stone']);
        expect(b.upper).toBeNull();
      }
      expect(
        list.filter((b) => b.yard.some((p) => p.kind === 'grave')).length / list.length,
      ).toBeGreaterThan(0.9);
    });

    it('民宅：起居室（層架、壁爐）、夠深時後面有臥室（床）；商店：櫃台與層架；穀倉：泥地、畜欄、水槽、乾草；倉庫：一排排的貨', () => {
      const houses = all.get('house') ?? [];
      for (const b of houses) {
        const k = kindsOf(b);
        expect(k.has('shelf'), b.name).toBe(true);
        if (Math.min(b.w, b.h) >= 6) expect(k.has('bed') || k.has('double-bed'), b.name).toBe(true);
      }
      expect(share(houses, 'hearth')).toBeGreaterThan(0.85);
      for (const b of all.get('shop') ?? []) {
        const k = kindsOf(b);
        expect(k.has('bar')).toBe(true);
        expect(k.has('shelf')).toBe(true);
      }
      const barns = all.get('barn') ?? [];
      for (const b of barns) {
        const k = kindsOf(b);
        for (const need of ['fence', 'trough', 'hay'] as PropKind[])
          expect(k.has(need), need).toBe(true);
        expect(b.ground.floors.map((f) => f.floor)).toEqual(['dirt']);
      }
      expect(barns.some((b) => kindsOf(b).has('cart'))).toBe(true);
      for (const b of all.get('warehouse') ?? []) expect(kindsOf(b).has('crate')).toBe(true);
    });

    it('有二樓的只有酒館、民宅、商店；酒館的二樓有客房（床、寶箱）與隔間的門', () => {
      for (const k of kinds)
        for (const b of all.get(k) ?? [])
          if (b.upper) expect(['tavern', 'house', 'shop']).toContain(k);
      for (const b of all.get('tavern') ?? []) {
        expect(kindsOf(b, 'upper').has('chest'), b.name).toBe(true);
        expect(
          b.upper?.openings.filter((o) => o.kind === 'door').length ?? 0,
        ).toBeGreaterThanOrEqual(2);
      }
    });

    it('室內擺設 0：只有地板、牆與門窗', () => {
      const plan = village({ seed: 'empty', furnishing: 0 });
      for (const b of plan.buildings) {
        expect(b.ground.props).toEqual([]);
        expect(b.ground.floors.length).toBe(1);
      }
    });
  });

  it('廣場：村莊是井、城鎮是噴泉加四個攤位；都有路標', () => {
    const v = village({ seed: 'sq' });
    expect(v.props.filter((p) => p.kind === 'well')).toHaveLength(1);
    expect(v.props.some((p) => p.kind === 'signpost')).toBe(true);
    const t = village({ seed: 'sq', paved: true });
    expect(t.props.filter((p) => p.kind === 'fountain')).toHaveLength(1);
    expect(t.props.filter((p) => p.kind === 'stall')).toHaveLength(4);
    /* 城鎮的路是石板路、村莊是泥土路 */
    expect(cellsOf(t)).toContain('road');
    expect(cellsOf(v)).toContain('path');
    expect(cellsOf(v)).not.toContain('road');
  });

  it('河：深水、淺水與沙岸，每條穿過河的道路有一座橋', () => {
    let bridges = 0;
    for (const seed of seeds) {
      const plan = village({ seed, hasRiver: true });
      expect(cellsOf(plan)).toContain('deep');
      bridges += plan.props.filter((p) => p.kind === 'bridge').length;
    }
    expect(bridges).toBeGreaterThan(0);
  });

  it('圍牆：圍住所有建築，道路穿過的地方開城門（石牆＝城門、木柵欄＝柵門），角上有塔', () => {
    for (const [enclosure, gate] of [
      ['stone', 'stone-gate'],
      ['palisade', 'wood-gate'],
    ] as const) {
      const plan = village({ seed: 'wall', enclosure, houses: 8 });
      expect(plan.ramparts.length).toBeGreaterThan(0);
      expect(plan.gates.length).toBeGreaterThan(0);
      for (const g of plan.gates) expect(g.kind).toBe(gate);
      /* 每座城門把圍牆切開：開放的折線數＝城門數（封閉的圍牆開一個門變成一條） */
      expect(plan.ramparts.length).toBe(plan.gates.length);
      expect(plan.ramparts.every((r) => !r.closed)).toBe(true);
      expect(plan.ramparts.flatMap((r) => r.towers).length).toBe(8);
      for (const r of plan.ramparts) expect(r.style).toBe(enclosure);
      /* 所有建築在圍牆裡面 */
      const xs = plan.ramparts.flatMap((r) => r.pts.filter((_, i) => i % 2 === 0));
      const ys = plan.ramparts.flatMap((r) => r.pts.filter((_, i) => i % 2 === 1));
      for (const b of plan.buildings) {
        expect(b.x).toBeGreaterThan(Math.min(...xs));
        expect(b.y).toBeGreaterThan(Math.min(...ys));
        expect(b.x + b.w).toBeLessThan(Math.max(...xs));
        expect(b.y + b.h).toBeLessThan(Math.max(...ys));
      }
    }
    expect(village({ seed: 'wall' }).ramparts).toEqual([]);
  });

  it('有圍牆時建築離地圖邊夠遠：圍牆與塔不會壓到建築（種子 village-wall-stone-0 等）', () => {
    const list = ['village-wall-stone-0', ...Array.from({ length: 30 }, (_, i) => `edge-${i}`)];
    let checked = 0;
    for (const seed of list)
      for (const enclosure of ['stone', 'palisade'] as const)
        for (const paved of [false, true]) {
          const plan = village({ seed, enclosure, paved });
          for (const r of plan.ramparts) {
            const segs = rampartSegments(r);
            for (const b of plan.buildings) {
              /* 建築的外框（四邊各取幾個點）到牆的中線：超過半個牆寬＋0.5 格 */
              const probes = [];
              for (let k = 0; k <= 8; k++) {
                const f = k / 8;
                probes.push(xy(b.x + b.w * f, b.y), xy(b.x + b.w * f, b.y + b.h));
                probes.push(xy(b.x, b.y + b.h * f), xy(b.x + b.w, b.y + b.h * f));
              }
              for (const p of probes) {
                const gap = Math.min(...segs.map(([a, c]) => gapToSegment(p, a, c)));
                expect(gap, `${seed} ${enclosure} ${b.name}`).toBeGreaterThan(r.width / 2 + 0.5);
              }
              for (let i = 0; i < r.towers.length; i += 2) {
                const tx = r.towers[i] as number;
                const ty = r.towers[i + 1] as number;
                const nx = Math.max(b.x, Math.min(tx, b.x + b.w));
                const ny = Math.max(b.y, Math.min(ty, b.y + b.h));
                expect(Math.hypot(tx - nx, ty - ny), `${seed} 塔`).toBeGreaterThan(r.towerSize);
              }
              checked++;
            }
          }
        }
    expect(checked).toBeGreaterThan(100);
  });

  it('田：村莊才有，田地的格子四周有柵欄；城鎮沒有田', () => {
    const v = village({ seed: 'fields', farmland: 1, width: 90, height: 70 });
    expect(cellsOf(v)).toContain('field');
    expect(v.props.filter((p) => p.kind === 'fence').length).toBeGreaterThan(8);
    const t = village({ seed: 'fields', farmland: 1, paved: true });
    expect(t.props.filter((p) => p.kind === 'fence')).toHaveLength(0);
  });

  it('樹：樹的數量跟著設定；0 時沒有樹', () => {
    expect(village({ seed: 't', woods: 0 }).trees).toEqual([]);
    expect(village({ seed: 't', woods: 1 }).trees.length).toBeGreaterThan(
      village({ seed: 't', woods: 0.3 }).trees.length,
    );
  });

  it('比例：1 格＝1.5 m、顯示網格；城市 1 格＝5 m、不顯示網格', () => {
    expect(village()).toMatchObject({
      cellMeters: 1.5,
      showGrid: true,
      kind: 'village',
      missing: [],
    });
    expect(city()).toMatchObject({ cellMeters: 5, showGrid: false, kind: 'city' });
  });
});

describe('隨機產生：城市', () => {
  it('城塞都市：區的數量照設定、名字不重複、每區的中心在城裡', () => {
    for (const seed of ['c-1', 'c-2', 'c-3']) {
      const plan = city({ seed, quarters: 10 });
      expect(plan.quarters.length).toBeGreaterThanOrEqual(4);
      expect(plan.quarters.length).toBeLessThanOrEqual(10);
      expect(new Set(plan.quarters.map((d) => d.name)).size).toBe(plan.quarters.length);
      for (const d of plan.quarters) {
        expect(QUARTER_NAMES).toContain(d.name);
        expect(pointInRing(plan.outline, xy(d.x, d.y))).toBe(true);
      }
    }
    /* 城鎮的區比較少（× 0.75） */
    expect(city({ seed: 'c-1', scale: 'town', quarters: 20 }).quarters.length).toBeLessThanOrEqual(
      15,
    );
  });

  it('區很多時名字也不重複（區名清單 30 個以上）', () => {
    expect(QUARTER_NAMES.length).toBeGreaterThanOrEqual(30);
    expect(new Set(QUARTER_NAMES).size).toBe(QUARTER_NAMES.length);
    for (const seed of ['many-1', 'many-2']) {
      const plan = city({ seed, quarters: 30, width: 260, height: 200 });
      expect(plan.quarters.length).toBeGreaterThan(16);
      expect(new Set(plan.quarters.map((d) => d.name)).size).toBe(plan.quarters.length);
    }
  });

  it('城牆沿著城市的輪廓，城門在輪廓上、而且是道路出城的地方', () => {
    for (const seed of ['g-1', 'g-2', 'g-3', 'g-4']) {
      const plan = city({ seed, keep: false });
      expect(plan.gates.length, seed).toBeGreaterThanOrEqual(1);
      expect(plan.gates.length).toBeLessThanOrEqual(4);
      for (const g of plan.gates) {
        expect(g.kind).toBe('stone-gate');
        const d = Math.min(
          ...ringSegments(plan.outline, true).map(([a, b]) => gapToSegment(xy(g.x, g.y), a, b)),
        );
        expect(d, seed).toBeLessThan(0.7);
        /* 城門附近是路 */
        let near = false;
        for (let dy = -2; dy <= 2; dy++)
          for (let dx = -2; dx <= 2; dx++)
            if (ROADS.includes(terrainAt(plan, Math.floor(g.x) + dx, Math.floor(g.y) + dy)))
              near = true;
        expect(near, seed).toBe(true);
      }
      /* 一座城門切開一次：開放的城牆＝城門數 */
      expect(plan.ramparts.length).toBe(plan.gates.length);
    }
    const none = city({ seed: 'g-1', walled: false, keep: false });
    expect(none.ramparts).toEqual([]);
    expect(none.gates).toEqual([]);
  });

  it('城堡：9 × 9 的岩地、四周石牆與 4 座塔、中間的主塔、名稱', () => {
    const plan = city({ seed: 'castle', walled: false });
    const ring = plan.ramparts.find((r) => r.closed);
    expect(ring).toBeDefined();
    expect(ring?.towers).toHaveLength(8);
    const xs = (ring?.pts ?? []).filter((_, i) => i % 2 === 0);
    expect(Math.max(...xs) - Math.min(...xs)).toBe(8);
    const x0 = Math.min(...xs) - 0.5;
    const y0 = Math.min(...(ring?.pts ?? []).filter((_, i) => i % 2 === 1)) - 0.5;
    expect(terrainAt(plan, x0 + 4, y0 + 4)).toBe('rocky');
    expect(plan.lots.some((l) => l.w === 4 && l.h === 4 && l.roof === 'slate')).toBe(true);
    expect(plan.labels.map((l) => l.text)).toContain('城堡');
    expect(plan.missing).toEqual([]);
  });

  it('放不下的地標列在 missing，而且沒有它的名稱', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const plan = city({ seed: `tight-${i}`, width: 60, height: 50, crowding: 1 });
      for (const m of plan.missing) {
        seen.add(m);
        expect(plan.labels.map((l) => l.text)).not.toContain(m);
      }
    }
    for (const m of seen) expect(['大教堂', '城堡', '禮拜堂']).toContain(m);
  });

  it('房子：沿街、不重疊、在地圖裡；大教堂在廣場附近', () => {
    const plan = city({ seed: 'lots' });
    expect(plan.lots.length).toBeGreaterThan(100);
    const occ = new Set<string>();
    for (const l of plan.lots) {
      expect(l.x).toBeGreaterThan(0);
      expect(l.y).toBeGreaterThan(0);
      expect(l.x + l.w).toBeLessThan(plan.cols);
      expect(l.y + l.h).toBeLessThan(plan.rows);
      for (let y = Math.floor(l.y); y < Math.ceil(l.y + l.h); y++)
        for (let x = Math.floor(l.x); x < Math.ceil(l.x + l.w); x++) {
          const k = `${x},${y}`;
          expect(occ.has(k), k).toBe(false);
          occ.add(k);
          expect(ROADS).not.toContain(terrainAt(plan, x, y));
        }
    }
    expect(plan.labels.map((l) => l.text)).toContain('大教堂');
  });

  it('河與橋：有河時有深水，每條過河的主要道路有一座橋', () => {
    const plan = city({ seed: 'river' });
    expect(cellsOf(plan)).toContain('deep');
    expect(plan.props.filter((p) => p.kind === 'bridge').length).toBeGreaterThan(0);
    const dry = city({ seed: 'river', hasRiver: false });
    expect(dry.props.filter((p) => p.kind === 'bridge')).toHaveLength(0);
  });

  it('周圍的田園：田、樹林；0 時沒有', () => {
    const plan = city({ seed: 'farm', farmland: 1 });
    expect(cellsOf(plan)).toContain('field');
    expect(cellsOf(plan)).toContain('forest');
    expect(cellsOf(city({ seed: 'farm', farmland: 0 }))).not.toContain('field');
  });

  it('名稱：城市名（大字）與一半的區名；關掉時沒有', () => {
    const plan = city({ seed: 'names' });
    expect(plan.labels.some((l) => l.text === plan.name && l.size === 2.4)).toBe(true);
    expect(city({ seed: 'names', labels: false }).labels).toEqual([]);
  });

  it('市集村：沒有區、沒有城牆與城堡；廣場是井、禮拜堂', () => {
    const plan = city({ seed: 'm', scale: 'market' });
    expect(plan.quarters).toEqual([]);
    expect(plan.ramparts).toEqual([]);
    expect(plan.props.some((p) => p.kind === 'well')).toBe(true);
    expect(plan.labels.map((l) => l.text)).toContain('禮拜堂');
  });
});

describe('隨機產生：樓層的格子模型與城牆', () => {
  it('格線的規則：有地板與沒地板之間自動是牆；兩邊都有地板要明確標記', () => {
    expect(boundaryOf(true, false, MARK.none)).toBe('wall');
    expect(boundaryOf(false, true, MARK.door)).toBe('door');
    expect(boundaryOf(true, false, MARK.window)).toBe('window');
    expect(boundaryOf(true, true, MARK.none)).toBeNull();
    expect(boundaryOf(true, true, MARK.wall)).toBe('wall');
    expect(boundaryOf(false, false, MARK.wall)).toBeNull();
  });

  it('3 × 2 的房間：外牆合成 4 段（門的地方斷開）、隔間牆、門的位置', () => {
    const g = new StoreyGrid(10, 10);
    for (let y = 2; y < 4; y++) for (let x = 2; x < 5; x++) g.pave(x, y, 'wood');
    g.mark('h', 3, 2, MARK.door); /* 上牆中間開門 */
    g.mark('v', 4, 2, MARK.wall); /* x＝4 的隔間牆（上面一格） */
    const lv = readStorey(g, { left: 2, top: 2, w: 3, h: 2 }, []);
    expect(lv.floors).toEqual([
      { floor: 'wood', cells: expect.arrayContaining([{ col: 2, row: 2 }]) },
    ]);
    expect(lv.floors[0]?.cells).toHaveLength(6);
    expect(lv.openings).toEqual([{ kind: 'door', x: 3.5, y: 2, horizontal: true }]);
    expect(lv.walls).toEqual(
      expect.arrayContaining([
        { x1: 2, y1: 2, x2: 3, y2: 2 },
        { x1: 4, y1: 2, x2: 5, y2: 2 },
        { x1: 2, y1: 4, x2: 5, y2: 4 },
        { x1: 2, y1: 2, x2: 2, y2: 4 },
        { x1: 4, y1: 2, x2: 4, y2: 3 },
        { x1: 5, y1: 2, x2: 5, y2: 4 },
      ]),
    );
    expect(lv.walls).toHaveLength(6);
  });

  it('城門：封閉的城牆開一個門變成一條開放的折線（門兩端沒有塔），城門的方向沿著牆', () => {
    const r: Bastion = {
      path: [xy(0, 0), xy(20, 0), xy(20, 10), xy(0, 10)],
      loop: true,
      style: 'stone',
      width: 1,
      towers: true,
      capped: [true, true],
    };
    const cut = openGateway(r, xy(10, 0.2));
    expect(cut).not.toBeNull();
    expect(cut?.gate).toMatchObject({ kind: 'stone-gate', x: 10, y: 0, rot: 0, w: 4 });
    expect(cut?.pieces).toHaveLength(1);
    const piece = cut?.pieces[0] as Bastion;
    expect(piece.loop).toBe(false);
    expect(piece.path[0]).toEqual(xy(11.4, 0));
    expect(piece.path.at(-1)).toEqual(xy(8.6, 0));
    const done = settleWall(piece);
    /* 塔：原本的 4 個角，門的兩端沒有 */
    expect(done.towers).toEqual([20, 0, 20, 10, 0, 10, 0, 0]);
    /* 離太遠、段太短：不開 */
    expect(openGateway(r, xy(10, 5))).toBeNull();
    expect(
      openGateway({ ...r, path: [xy(0, 0), xy(2, 0), xy(2, 2), xy(0, 2)] }, xy(1, 0)),
    ).toBeNull();
    /* 木柵欄的門 */
    expect(openGateway({ ...r, style: 'palisade', width: 0.6 }, xy(0, 5))?.gate).toMatchObject({
      kind: 'wood-gate',
      rot: 270,
    });
  });
});

describe('隨機產生：擺設與圖章', () => {
  it('每種擺設都對到內建的裝飾圖章；本站的平面擺設 42 個都在裝飾清單的「平面擺設」分類', () => {
    const ids = new Set(DECORS.map((d) => d.id));
    for (const [k, def] of Object.entries(STAMPS)) {
      expect(ids.has(def.decor), k).toBe(true);
      expect(def.w).toBeGreaterThan(0);
      expect(def.fill).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(PLAN_DECORS).toHaveLength(42);
    for (const d of PLAN_DECORS)
      expect(DECORS.find((x) => x.id === d.id)?.genres).toEqual(['plan']);
  });
});
