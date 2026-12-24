/** 設定圖與 3D 模型（sheet-model）的純計算。規格 docs/refactor/specs/sheet-model.md 第 6 節。 */
import { describe, expect, it } from 'vitest';
import { humanName, missingBones } from '@/tools/sheet-model/bones';
import { lopsided, mirrored, opposites, overlap } from '@/tools/sheet-model/check';
import { fitAll, scoreOf } from '@/tools/sheet-model/compare';
import { figures, type Grid2, measure } from '@/tools/sheet-model/cutting';
import { dollkitName, dollkitViews, outlineCsv } from '@/tools/sheet-model/exporting';
import { buildDraft, type HullOptions } from '@/tools/sheet-model/hull';
import { guessYaws, initialDoc, normalize, SAMPLE_VIEWS, viewsOf } from '@/tools/sheet-model/model';
import { bestGrid } from '@/tools/sheet-model/movie';
import { covered, pierced, type Skin } from '@/tools/sheet-model/pierce';
import type { PlateSet } from '@/tools/sheet-model/plates';
import { across, emptyMask, GRID, heightAt, type Mask, nameOfYaw } from '@/tools/sheet-model/space';

const FRAME = { half: 0.6 };
interface Blob3 {
  at: [number, number, number];
  r: [number, number, number];
}
/** T 字站的小人：頭、身體、兩手、兩腳；鼻子在前面 */
const DOLL: Blob3[] = [
  { at: [0, 0.78, 0], r: [0.17, 0.21, 0.17] },
  { at: [0, 0.76, 0.16], r: [0.04, 0.04, 0.06] },
  { at: [0, 0.42, 0], r: [0.13, 0.2, 0.09] },
  { at: [0.28, 0.5, 0], r: [0.22, 0.045, 0.045] },
  { at: [-0.28, 0.5, 0], r: [0.22, 0.045, 0.045] },
  { at: [0.07, 0.15, 0], r: [0.05, 0.15, 0.06] },
  { at: [-0.07, 0.15, 0], r: [0.05, 0.15, 0.06] },
];
/** 橢球從這個角度看的剪影 */
function shadow(list: readonly Blob3[], yaw: number, k = 1, dx = 0, dy = 0): Mask {
  const m = emptyMask(FRAME);
  const a = (yaw * Math.PI) / 180;
  for (const { at, r } of list) {
    const cu = across(at[0], at[2], yaw);
    const ru = Math.hypot(r[0] * Math.cos(a), r[2] * Math.sin(a));
    for (let y = 0; y < m.h; y++)
      for (let x = 0; x < m.w; x++) {
        const u = ((x - (m.w - 1) / 2) / GRID - dx) / k;
        const v = (heightAt(y) - dy) / k;
        if (((u - cu) / ru) ** 2 + ((v - at[1]) / r[1]) ** 2 <= 1) m.data[y * m.w + x] = 1;
      }
  }
  return m;
}
const view = (yaw: number, mask = shadow(DOLL, yaw)) => ({ id: `v${yaw}`, yaw, mask });
const PLAIN: HullOptions = { cells: 72, smooth: 30, round: 100, thick: 100, mirror: false };

describe('設定圖有沒有矛盾', () => {
  it('對面的兩張是鏡像：同一個立體幾乎完全一樣', () => {
    const [p] = opposites([view(45), view(225)]);
    expect(p!.match).toBeGreaterThan(0.98);
    expect(p!.ceiling).toBeGreaterThan(0.99);
    expect(p!.spot).toBeNull();
  });
  it('背面畫得比較寬：說得出是哪一段', () => {
    const wide = DOLL.map((b, i) =>
      i === 2 ? { ...b, r: [0.2, 0.2, 0.09] as [number, number, number] } : b,
    );
    const [p] = opposites([view(0), view(180, shadow(wide, 180))]);
    expect(p!.match).toBeLessThan(0.95);
    expect(p!.spot!.wider).toBeGreaterThan(0.05);
    expect(p!.spot!.low).toBeLessThan(0.45);
    expect(p!.spot!.high).toBeGreaterThan(0.2);
  });
  it('左右不一樣寬；側面不算', () => {
    const more = [...DOLL, { at: [0.2, 0.3, 0], r: [0.1, 0.1, 0.05] } as Blob3];
    expect(lopsided(view(0, shadow(more, 0)))!).toBeGreaterThan(3);
    expect(lopsided(view(180, shadow(more, 180)))!).toBeGreaterThan(3);
    expect(Math.abs(lopsided(view(0))!)).toBeLessThan(0.5);
    expect(lopsided(view(90))).toBeNull();
  });
  it('角度的名字', () => {
    expect(nameOfYaw(90)).toBe('左側');
    expect(nameOfYaw(-90)).toBe('右側');
    expect(nameOfYaw(70)).toBe('左側（70°）');
  });
});

describe('和模型比', () => {
  it('完全一樣是 100%；少一隻手說得出在哪裡', () => {
    const a = shadow(DOLL, 0);
    expect(scoreOf(a, a)).toMatchObject({ overlap: 1, mean: 0, spot: null });
    const more = shadow([...DOLL, { at: [0.35, 0.25, 0], r: [0.08, 0.08, 0.08] }], 0);
    const s = scoreOf(a, more);
    expect(s.overlap).toBeLessThan(0.95);
    expect(s.spot!.more).toBe(true);
    expect(s.spot!.x).toBeGreaterThan(0.2);
    expect(s.spot!.y).toBeLessThan(0.35);
  });
  it('大小、高低、左右不同：找得回來', () => {
    const pairs = [0, 90, 180].map((yaw, i) => ({
      sheet: shadow(DOLL, yaw, 0.92, [0.05, -0.03, 0][i], 0.03),
      model: shadow(DOLL, yaw),
    }));
    const f = fitAll(pairs);
    expect(f.score).toBeGreaterThan(0.97);
    expect(f.k).toBeCloseTo(0.92, 1);
    expect(f.dy).toBeCloseTo(0.03, 1);
    expect(f.dx[0]).toBeCloseTo(0.05, 1);
    expect(f.dx[1]).toBeCloseTo(-0.03, 1);
  });
});

/** 網格的體積：面朝外才是正的 */
function volume(p: Float32Array, index: Uint32Array): number {
  let v = 0;
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t]! * 3, index[t + 1]! * 3, index[t + 2]! * 3];
    v +=
      (p[a]! * (p[b + 1]! * p[c + 2]! - p[b + 2]! * p[c + 1]!) +
        p[a + 1]! * (p[b + 2]! * p[c]! - p[b]! * p[c + 2]!) +
        p[a + 2]! * (p[b]! * p[c + 1]! - p[b + 1]! * p[c]!)) /
      6;
  }
  return v;
}
/** 網格從這個角度看的剪影（把三角形填滿） */
function drawn(p: Float32Array, index: Uint32Array, yaw: number): Mask {
  const m = emptyMask(FRAME);
  const at = (i: number): [number, number] => [
    across(p[i * 3]!, p[i * 3 + 2]!, yaw) * GRID + (m.w - 1) / 2,
    (heightAt(0) - p[i * 3 + 1]!) * GRID,
  ];
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [at(index[t]!), at(index[t + 1]!), at(index[t + 2]!)];
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (!area) continue;
    for (let y = Math.ceil(Math.min(a[1], b[1], c[1])); y <= Math.max(a[1], b[1], c[1]); y++)
      for (let x = Math.ceil(Math.min(a[0], b[0], c[0])); x <= Math.max(a[0], b[0], c[0]); x++) {
        const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / area;
        const v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / area;
        if (u >= -0.01 && v >= -0.01 && u + v <= 1.01 && x >= 0 && y >= 0 && x < m.w && y < m.h)
          m.data[y * m.w + x] = 1;
      }
  }
  return m;
}
describe('草模', () => {
  const eight = [0, 45, 90, 135, 180, 225, 270, 315];
  const d = buildDraft(
    eight.map((y) => view(y)),
    PLAIN,
  );
  it('八個角度看起來都和設定圖很像，面都朝外', () => {
    for (const yaw of eight) {
      const s = scoreOf(shadow(DOLL, yaw), drawn(d.position, d.index, yaw));
      expect(s.overlap, `${yaw}`).toBeGreaterThan(0.9);
    }
    expect(volume(d.position, d.index)).toBeGreaterThan(0.02);
    expect(d.skipped).toEqual([]);
  });
  it('只有正面也做得出來；三視圖的側面照側面圖', () => {
    const one = buildDraft([view(0)], PLAIN);
    expect(scoreOf(shadow(DOLL, 0), drawn(one.position, one.index, 0)).overlap).toBeGreaterThan(
      0.9,
    );
    const three = buildDraft([view(0), view(90), view(180)], PLAIN);
    expect(
      scoreOf(shadow(DOLL, 90), drawn(three.position, three.index, 90)).overlap,
    ).toBeGreaterThan(0.88);
  });
  it('貼圖的位置在格子裡；朝前的面用正面那一張', () => {
    let good = 0;
    let all = 0;
    for (let i = 0; i < d.position.length / 3; i++) {
      expect(d.uv[i * 2]).toBeGreaterThanOrEqual(0);
      expect(d.uv[i * 2 + 1]).toBeLessThanOrEqual(1);
      if (d.normal[i * 3 + 2]! < 0.97) continue;
      all++;
      const tile = Math.floor(d.uv[i * 2 + 1]! * 3) * 3 + Math.floor(d.uv[i * 2]! * 3);
      if (d.views[tile] === 'v0') good++;
    }
    expect(good / all).toBeGreaterThan(0.85);
  });
  it('歪掉的斜視圖自動對齊；完全不像的不用', () => {
    const off = shadow(DOLL, 45, 1, 0.06);
    const a = buildDraft([view(0), view(90), view(45, off)], PLAIN);
    expect(a.skipped).toEqual([]);
    expect(scoreOf(shadow(DOLL, 0), drawn(a.position, a.index, 0)).overlap).toBeGreaterThan(0.88);
    const wrong = emptyMask(FRAME);
    wrong.data.fill(1, 0, wrong.w * 20);
    expect(buildDraft([view(0), view(90), view(45, wrong)], PLAIN).skipped).toEqual(['v45']);
  });
  it('沒有正面也沒有背面：說明原因', () => {
    expect(() => buildDraft([view(90)], PLAIN)).toThrow('正面');
  });
  it('鏡像兩次回到原來', () => {
    const a = shadow([...DOLL, { at: [0.2, 0.3, 0], r: [0.1, 0.1, 0.05] }], 0);
    expect(overlap(a, mirrored(mirrored(a)))).toBe(1);
    expect(overlap(a, mirrored(a))).toBeLessThan(1);
  });
});

/* ---------- 切開設定圖 ---------- */
/** 用方塊畫一張：[x, y, 寬, 高] */
function boxes(w: number, h: number, list: [number, number, number, number][]): Grid2 {
  const m: Grid2 = { w, h, data: new Uint8Array(w * h) };
  for (const [x, y, a, b] of list)
    for (let j = y; j < y + b; j++) m.data.fill(1, j * w + x, j * w + x + a);
  return m;
}
describe('切開設定圖', () => {
  it('先上後下、先左後右；貼近的零碎併進去，說明文字與色票不算', () => {
    const m = boxes(300, 260, [
      [20, 14, 40, 100],
      [120, 10, 30, 100],
      /* 髮飾：離第二個人 2 px */
      [152, 12, 6, 6],
      [20, 140, 40, 100],
      /* 色票 */
      [240, 20, 12, 12],
    ]);
    expect(figures(m)).toEqual([
      { x: 20, y: 14, w: 40, h: 100 },
      { x: 120, y: 10, w: 38, h: 100 },
      { x: 20, y: 140, w: 40, h: 100 },
    ]);
  });
  it('正面的中心軸找左右最像的，不會被單手拿的東西拉走；側面用重心', () => {
    const m = boxes(200, 120, [
      [60, 10, 40, 100],
      [100, 50, 60, 6],
    ]);
    const r = { x: 60, y: 10, w: 100, h: 100 };
    expect(measure(m, r, 0)).toEqual({ cx: 80, top: 10, foot: 110 });
    expect(measure(m, r, 90).cx).toBeGreaterThan(83);
  });
  it('照張數猜角度', () => {
    expect(guessYaws(3)).toEqual([0, 90, 180]);
    expect(guessYaws(4)).toEqual([0, 45, 90, 180]);
    expect(guessYaws(8)).toEqual([0, 45, 90, 135, 180, 225, 270, 315]);
  });
});

/* ---------- 骨頭 ---------- */
describe('認骨頭的名字', () => {
  it.each([
    ['mixamorig:LeftForeArm', 'leftLowerArm'],
    ['mixamorigRightUpLeg', 'rightUpperLeg'],
    ['mixamorigLeftLeg', 'leftLowerLeg'],
    ['mixamorigLeftHandThumb1', 'leftThumbMetacarpal'],
    ['mixamorigRightHandIndex3', 'rightIndexDistal'],
    ['J_Bip_L_UpperArm', 'leftUpperArm'],
    ['J_Bip_C_Hips', 'hips'],
    ['J_Bip_R_LowerLeg', 'rightLowerLeg'],
    ['upper_arm.L', 'leftUpperArm'],
    ['DEF-forearm.R', 'rightLowerArm'],
    ['shin.L', 'leftLowerLeg'],
    ['thigh_r', 'rightUpperLeg'],
    ['calf_l', 'leftLowerLeg'],
    ['clavicle_l', 'leftShoulder'],
    ['pelvis', 'hips'],
    ['Head', 'head'],
    ['HeadTop_End', null],
    ['J_Sec_Hair1_01', null],
    ['upperarm_twist_01_l', null],
    ['skirt_front', null],
  ])('%s → %s', (raw, want) => {
    expect(humanName(raw)).toBe(want);
  });
  it('缺的骨頭列得出來', () => {
    expect(missingBones(new Map([['hips', 1]]))).toContain('leftUpperArm');
  });
});

/* ---------- 穿模 ---------- */
/** 兩片平行的方格：裡面一層（0）、外面一層（1），朝 +z */
function layers(inner: (x: number) => number, outer: number): Skin {
  const n = 12;
  const [position, normal, pointPart, index, facePart]: number[][] = [[], [], [], [], []];
  for (const part of [0, 1]) {
    const base = position!.length / 3;
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const x = i / 100;
        position!.push(x, 0.5 + j / 100, part ? outer : inner(x));
        normal!.push(0, 0, 1);
        pointPart!.push(part);
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = base + j * (n + 1) + i;
        index!.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
        facePart!.push(part, part);
      }
  }
  return {
    position: new Float32Array(position!),
    normal: new Float32Array(normal!),
    index: new Uint32Array(index!),
    facePart: new Uint16Array(facePart!),
    pointPart: new Uint16Array(pointPart!),
  };
}
describe('找穿模', () => {
  const still = layers(() => 0, 0.01);
  const cover = covered(still);
  it('站好的時候沒有；裡面那層鼓出來的地方才算，也說得出是哪兩件', () => {
    expect(cover.point.length).toBeGreaterThan(100);
    expect(pierced(still, cover).points).toEqual([]);
    const got = pierced(
      layers((x) => (x > 0.08 ? 0.02 : 0), 0.01),
      cover,
    );
    expect(got.pairs).toHaveLength(1);
    expect(got.pairs[0]).toMatchObject({ inner: 0, outer: 1 });
    for (const i of got.points) expect(still.position[i * 3]).toBeGreaterThan(0.079);
  });
  it('整個移走（掀開）不算穿模', () => {
    expect(
      pierced(
        layers(() => 0, 0.4),
        cover,
      ).points,
    ).toEqual([]);
  });
});

/* ---------- 存檔 ---------- */
const plates = (yaws: number[]): PlateSet =>
  ({
    list: yaws.map((yaw, i) => ({
      view: { ...SAMPLE_VIEWS[0]!, id: `v${i}`, yaw },
      mask: shadow(DOLL, yaw),
    })),
  }) as unknown as PlateSet;
describe('存檔', () => {
  it('views.json：名字照 dollkit，右邊的角度寫成負的，一格一格排好', () => {
    expect([0, 45, 90, 180, 270].map((y, i) => dollkitName(y, i))).toEqual([
      'front',
      'quarter',
      'side',
      'back',
      'side_right',
    ]);
    const v = dollkitViews(plates([0, 90, 315]), { w: 700, h: 742, tall: 640, ground: 704 });
    expect(v).toMatchObject({
      ground: 704,
      scale: 0.0025,
      side_faces: 'left',
      views: {
        front: { cx: 350, yaw: 0, box: [0, 0, 700, 742] },
        side: { cx: 1050, yaw: 90 },
        view3: { cx: 1750, yaw: -45 },
      },
    });
  });
  it('輪廓表：每個角度一段，寬＝左＋右', () => {
    const rows = outlineCsv(plates([0, 90]))
      .trim()
      .split('\r\n');
    expect(rows[0]).toContain('角度,度數');
    const arm = rows
      .find((r) => r.startsWith('正面,0,50,'))!
      .split(',')
      .map(Number);
    expect(arm[3]).toBeCloseTo(50, -0.5);
    expect(arm[5]).toBeCloseTo(arm[3]! + arm[4]!, 0);
    expect(rows.some((r) => r.startsWith('左側,90,'))).toBe(true);
  });
  it('壞掉的存檔也讀得回來；沒有自己的圖就用範例', () => {
    expect(normalize(null)).toEqual(initialDoc());
    const d = normalize({
      source: 'file',
      views: [
        { id: 'a', yaw: -45, rect: { x: 0, y: 0, w: 100, h: 200 } },
        { id: 'a', yaw: 90, rect: { x: 0, y: 0, w: 100, h: 200 }, top: 50, foot: 10 },
        { id: 'c', rect: { x: 0, y: 0, w: 2, h: 200 } },
      ],
      fit: { size: 9999 },
    });
    expect(d.source).toBe('draft');
    expect(d.fit.size).toBe(160);
    expect(d.views.map((v) => v.yaw)).toEqual([315, 90]);
    expect(new Set(d.views.map((v) => v.id)).size).toBe(2);
    expect(d.views[1]!.foot).toBeGreaterThan(d.views[1]!.top);
    expect(viewsOf(initialDoc())).toBe(SAMPLE_VIEWS);
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
  it('對照的格子排得最大', () => {
    expect(bestGrid(8, 1600, 900, 1).cols).toBe(4);
    expect(bestGrid(8, 720, 1280, 1).cols).toBe(2);
  });
});
