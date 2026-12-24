/** 玻璃光影（glass-light）：形狀、材質、擺放、範本、讀回來的檔案。規格 docs/refactor/specs/glass-light.md 第 6 節。 */
import { describe, expect, it } from 'vitest';
import { bodyOf, buildScene, camOf, footprint, frameAll, spread } from '@/tools/glass-light/build';
import { DRINKS } from '@/tools/glass-light/drinks';
import { eyeOf } from '@/tools/glass-light/engine';
import { MAX_SIDE, sceneAt, viewSize } from '@/tools/glass-light/exporting';
import { EXTRAS } from '@/tools/glass-light/extras';
import { CUTS, GLASSES } from '@/tools/glass-light/glasses';
import {
  ASPECTS,
  type GlassDoc,
  imageIds,
  initialDoc,
  LABELS,
  MAX_PROPS,
  MOVES,
  normalizeDoc,
  propFrom,
  setLight,
  setTable,
} from '@/tools/glass-light/model';
import { LIGHTS, STUDIOS, TABLES } from '@/tools/glass-light/rooms';
import { SAMPLE_TAGS, SAMPLES } from '@/tools/glass-light/samples';
import { CAPS, SHAPES } from '@/tools/glass-light/shapes';
import { LABEL_NAME, MOVE_LABEL } from '@/tools/glass-light/strings';
import { thumbUrl } from '@/tools/glass-light/thumbs';

const docWith = (...seeds: Parameters<typeof propFrom>[0][]): GlassDoc => {
  const d = initialDoc();
  d.props = seeds.map((s, i) => propFrom({ id: `g${i + 1}`, ...s }));
  return d;
};
const numbers = (v: unknown): number[] =>
  typeof v === 'number' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(numbers) : [];
const ids = (list: readonly { id: string }[]) => list.map((v) => v.id);

describe('清單', () => {
  it('編號不重複，名稱都有，縮圖都拍了', () => {
    for (const [kind, list] of [
      ['shape', SHAPES],
      ['glass', GLASSES],
      ['drink', DRINKS],
      ['extra', EXTRAS],
      ['sample', SAMPLES],
    ] as const) {
      expect(new Set(ids(list)).size).toBe(list.length);
      expect(new Set(list.map((v) => v.name)).size).toBe(list.length);
      for (const v of list) expect(thumbUrl(kind, v.id), `${kind}-${v.id}`).toBeTruthy();
    }
    for (const id of Object.keys(TABLES))
      if (id !== 'none') expect(thumbUrl('table', id), id).toBeTruthy();
    for (const id of Object.keys(STUDIOS))
      if (id !== 'image') expect(thumbUrl('studio', id), id).toBeTruthy();
    for (const id of LABELS) expect(LABEL_NAME[id]).toBeTruthy();
    for (const id of MOVES) expect(MOVE_LABEL[id]).toBeTruthy();
  });
  it('換飲料、材質時認得出選到哪一個：每一筆的內容都不同', () => {
    for (const list of [GLASSES, DRINKS])
      expect(new Set(list.map((v) => JSON.stringify(v.look))).size).toBe(list.length);
  });
});

describe('形狀', () => {
  it('每一種形狀、每一種雕花與瓶塞都算得出數字，裡面比外面小', () => {
    for (const s of SHAPES) {
      const p = propFrom({ shape: s.id, drink: 'water', extras: ['ice'], cap: 'cork' });
      const scene = buildScene(docWith({ ...p, cut: 'diamond' }));
      expect(numbers(scene).every(Number.isFinite), s.id).toBe(true);
      const b = bodyOf(p);
      expect(b.height, s.id).toBeGreaterThan(1.5);
      if (!s.solid) {
        const up = b.height * 0.9;
        const inner = b.inside(up);
        expect(inner, s.id).toBeGreaterThan(0);
        expect(inner, s.id).toBeLessThan(b.radius);
      }
    }
    for (const cut of CUTS)
      for (const cap of CAPS)
        expect(
          numbers(buildScene(docWith({ shape: 'hex', cut, cap }))).every(Number.isFinite),
        ).toBe(true);
  });
  it('大小、胖瘦、高矮、倒下來', () => {
    const at = (o: object) => bodyOf(propFrom({ shape: 'tumbler', ...o }));
    const plain = at({});
    expect(at({ size: 200 }).height).toBeCloseTo(plain.height * 2, 1);
    expect(at({ wide: 150 }).radius).toBeCloseTo(plain.radius * 1.5, 1);
    expect(at({ tall: 150 }).height).toBeCloseTo(plain.height * 1.5, 1);
    /* 躺著佔的地方比較大 */
    expect(footprint(propFrom({ shape: 'wine-bottle', lean: 90 })).r).toBeGreaterThan(
      footprint(propFrom({ shape: 'wine-bottle' })).r * 2,
    );
  });
  it('放在裡面的東西不會超過著色器裝得下的數量', () => {
    const extras = EXTRAS.slice(0, 5).map((e) => ({ kind: e.id, count: 24 }));
    const d = docWith(
      ...Array.from({ length: MAX_PROPS }, () => ({ shape: 'jar', drink: 'water', extras })),
    );
    const scene = buildScene(d);
    expect(scene.items.length).toBeLessThanOrEqual(64);
    expect(scene.props).toHaveLength(MAX_PROPS);
  });
});

describe('擺放', () => {
  const apart = (d: GlassDoc) => {
    const f = d.props.map(footprint);
    let least = Number.POSITIVE_INFINITY;
    for (let i = 0; i < f.length; i++)
      for (let j = i + 1; j < f.length; j++) {
        const [a, b] = [f[i]!, f[j]!];
        least = Math.min(least, Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r);
      }
    return least;
  };
  it('疊在一起的會讓開，正在搬的那一個留在原地', () => {
    const d = docWith(
      { shape: 'mug' },
      { shape: 'tumbler', x: 1 },
      { shape: 'flask', x: -2, z: 1 },
      { shape: 'wine' },
    );
    d.props[1]!.x = 3;
    spread(d.props, 'g2');
    expect(d.props[1]).toMatchObject({ x: 3, z: 0 });
    expect(apart(d)).toBeGreaterThan(-0.05);
  });
  it('插著的檸檬片、吸管也算進寬度：畫的時候外框不重疊', () => {
    const d = docWith(
      { shape: 'highball', extras: ['straw'], x: -4 },
      { shape: 'coupe', x: 4 },
      { shape: 'highball', extras: ['lemon'], x: 11 },
    );
    expect(footprint(d.props[0]!).r).toBeGreaterThan(
      footprint(docWith({ shape: 'highball' }).props[0]!).r + 0.5,
    );
    /* 列 0 是位置，列 2 的最後一個是圓柱的半徑 */
    const rows = buildScene(d).props.map((p) => p.rows);
    for (let i = 0; i < rows.length; i++)
      for (let j = i + 1; j < rows.length; j++) {
        const [a, b] = [rows[i]!, rows[j]!];
        const far = Math.hypot(a[0]![0]! - b[0]![0]!, a[0]![2]! - b[0]![2]!);
        expect(far).toBeGreaterThanOrEqual(a[2]![3]! + b[2]![3]!);
      }
  });
  it('「全部放進畫面」之後，每個角落都在畫面裡', () => {
    for (const aspect of ASPECTS) {
      const d = docWith({ shape: 'wine-bottle', x: -14 }, { shape: 'bowl', x: 12, z: 6 });
      d.aspect = aspect;
      d.cam = frameAll(d);
      const [w, h] = aspect.split(':').map(Number) as [number, number];
      const e = eyeOf(camOf(d), w / h);
      for (const p of d.props) {
        const f = footprint(p);
        const high = bodyOf(p).height;
        for (const [x, y, z] of [
          [f.x - f.r, 0, f.z],
          [f.x + f.r, 0, f.z],
          [f.x, high, f.z],
          [f.x, 0, f.z + f.r],
        ] as const) {
          const v = [x - e.pos[0], y - e.pos[1], z - e.pos[2]];
          const dot = (a: readonly number[]) => a.reduce((n, c, i) => n + c * v[i]!, 0);
          const deep = dot(e.fwd);
          expect(Math.abs(dot(e.right) / deep / e.tan[0]), aspect).toBeLessThan(1);
          expect(Math.abs(dot(e.up) / deep / e.tan[1]), aspect).toBeLessThan(1);
        }
      }
    }
  });
});

describe('場景與範本', () => {
  it('每個範本讀回來都一樣，東西沒有疊在一起', () => {
    expect(new Set(SAMPLES.map((s) => s.tag))).toEqual(new Set(SAMPLE_TAGS));
    for (const s of SAMPLES) {
      const d = s.data();
      expect(normalizeDoc(JSON.parse(JSON.stringify(d))), s.id).toEqual(d);
      expect(numbers(buildScene(d)).every(Number.isFinite), s.id).toBe(true);
      const f = d.props.map(footprint);
      for (let i = 0; i < f.length; i++)
        for (let j = i + 1; j < f.length; j++)
          expect(
            Math.hypot(f[i]!.x - f[j]!.x, f[i]!.z - f[j]!.z) - f[i]!.r - f[j]!.r,
            `${s.id} ${i} ${j}`,
          ).toBeGreaterThan(-0.05);
    }
  });
  it('換桌面、換光時，連帶的設定也換；讀回來不變', () => {
    const d = initialDoc();
    for (const id of Object.keys(TABLES) as (keyof typeof TABLES)[]) {
      setTable(d, id);
      expect(d.table).toMatchObject({ kind: id, color: TABLES[id].a });
      expect(normalizeDoc(d).table).toEqual(d.table);
    }
    for (const id of Object.keys(LIGHTS) as (keyof typeof LIGHTS)[]) {
      setLight(d, id);
      expect(normalizeDoc(d).sun).toEqual(d.sun);
    }
    setTable(d, 'none');
    expect(buildScene(d).table.on).toBe(false);
  });
  it('壞掉的專案檔：不認得的換回預設，數字夾在範圍裡', () => {
    const d = normalizeDoc({
      props: [
        { id: 'a', shape: '沒有這種', size: 9999, glass: { bend: -3, color: 'red' }, fill: 'x' },
        { id: 'a', shape: 'wine', extras: [{ kind: 'zzz', count: 999 }], label: { mark: '??' } },
        ...Array.from({ length: 20 }, () => ({})),
      ],
      table: { kind: 'lava' },
      cam: { dist: -5, pitch: 400 },
      quality: 1e9,
    });
    expect(d.props).toHaveLength(MAX_PROPS);
    expect(new Set(ids(d.props)).size).toBe(MAX_PROPS);
    expect(d.props[0]).toMatchObject({ shape: 'rocks', size: 200 });
    expect(d.props[0]!.glass.color).toBe('#f8fbfa');
    expect(d.props[1]!.extras[0]!.kind).toBe('ice');
    expect(d.props[1]!.label.mark).toBe('');
    expect(d.table.kind).toBe('stone');
    expect(d.cam.pitch).toBe(89);
    expect(d.quality).toBeLessThanOrEqual(600);
    expect(normalizeDoc(null).props.length).toBeGreaterThan(0);
  });
  it('用到的圖片：標籤與背景', () => {
    const d = docWith({ shape: 'wine' });
    const image = { id: 'pic', name: 'a.png', width: 4, height: 4 } as never;
    d.props[0]!.label = { ...d.props[0]!.label, style: 'image', image };
    d.studio = { ...d.studio, kind: 'image', image: { ...(image as object), id: 'sky' } as never };
    expect([...imageIds(d)].sort()).toEqual(['pic', 'sky']);
  });
});

describe('匯出', () => {
  it('五種比例的大小', () => {
    for (const aspect of ASPECTS) {
      const still = viewSize({ aspect }, 'png');
      expect(Math.max(still.width, still.height)).toBe(1920);
      expect(Math.max(still.width, still.height) * 2).toBeLessThanOrEqual(MAX_SIDE);
      const [w, h] = aspect.split(':').map(Number) as [number, number];
      expect(still.width / still.height).toBeCloseTo(w / h, 2);
      expect(Math.max(...Object.values(viewSize({ aspect }, 'gif')))).toBeLessThan(700);
    }
  });
  it('會動的圖頭尾接得起來，中間真的有動', () => {
    for (const move of MOVES) {
      const d = { ...initialDoc(), move };
      const view = (p: number) => {
        const { scene, cam } = sceneAt(d, p);
        const a = (cam.yaw * Math.PI) / 180;
        return [Math.sin(a), Math.cos(a), scene.sun.az, scene.clock % 1];
      };
      view(1).forEach((v, i) => {
        expect(v, move).toBeCloseTo(view(0)[i]!, 6);
      });
      expect(view(0.25), move).not.toEqual(view(0));
    }
  });
});
