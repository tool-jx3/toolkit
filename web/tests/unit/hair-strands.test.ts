/** 頭髮模型轉髮絲（hair-strands）：長髮絲、造型、晃動、匯出、讀檔、設定。規格 docs/refactor/specs/hair-strands.md 第 6 節。 */
import { describe, expect, it } from 'vitest';
import { writeAlembic } from '@/tools/hair-strands/alembic';
import { finish } from '@/tools/hair-strands/finish';
import { guessRole, mergeParts, type Part, readModel } from '@/tools/hair-strands/load';
import {
  frameSize,
  growOptions,
  initialDoc,
  motionOf,
  normalize,
  paintOf,
  RANGE,
  styleOf,
} from '@/tools/hair-strands/model';
import { bake, MOTIONS, poseAt } from '@/tools/hair-strands/motion';
import { HUES, presetOf, STYLES } from '@/tools/hair-strands/presets';
import { makeSample } from '@/tools/hair-strands/sampleMesh';
import { SAMPLES, sampleOf } from '@/tools/hair-strands/samples';
import { makeShell } from '@/tools/hair-strands/shell';
import { grow, outOfFrame, type Strands } from '@/tools/hair-strands/solve/groom';
import { skullAt } from '@/tools/hair-strands/solve/head';
import type { RawMesh } from '@/tools/hair-strands/solve/surface';
import { thumbUrl } from '@/tools/hair-strands/thumbs';
import { tintOf } from '@/tools/hair-strands/tint';

const doc = (more = {}) => normalize({ ...initialDoc(), count: 1000, ...more });
const made = new Map<string, { strands: Strands; model: ReturnType<typeof makeSample> }>();
/** 用內建的頭髮長一頭（同一種只算一次） */
function grown(id: string) {
  let hit = made.get(id);
  if (!hit) {
    const s = sampleOf(id);
    const model = makeSample(s);
    const strands = grow(model, { ...growOptions(doc({ kind: s.kind })), front: 'z' });
    hit = { strands, model };
    made.set(id, hit);
  }
  return hit;
}
const at = (s: { pos: Float32Array; points: number }, i: number, j: number) => {
  const o = (i * s.points + j) * 3;
  return [s.pos[o]!, s.pos[o + 1]!, s.pos[o + 2]!] as [number, number, number];
};
const far = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

describe('內建的頭髮（F01）', () => {
  it('14 種，編號不重複、都有縮圖', () => {
    expect(new Set(SAMPLES.map((s) => s.id)).size).toBe(14);
    for (const s of SAMPLES) expect(thumbUrl(s.id), s.name).toBeTruthy();
  });
  it.each(SAMPLES.map((s) => [s.name, s.id] as const))('%s長得出來', (_, id) => {
    const { strands: s } = grown(id);
    expect(s.n).toBeGreaterThan(900);
    expect(s.pos.every(Number.isFinite)).toBe(true);
    expect(s.length.every((l) => l > 0.01 && l < 15)).toBe(true);
    /* 顏色從模型帶過來 */
    expect(s.tint).not.toBeNull();
  });
});

describe('長髮絲（F03）', () => {
  const { strands: s, model } = grown('hime');
  it('從頭頂往下長：髮尾比髮根低，髮根貼著頭皮', () => {
    let down = 0;
    let near = 0;
    for (let i = 0; i < s.n; i++) {
      if (at(s, i, s.points - 1)[1] < at(s, i, 0)[1]) down++;
      if (skullAt(s.skull, ...at(s, i, 0)) < 1.12) near++;
    }
    expect(down / s.n).toBeGreaterThan(0.97);
    expect(near / s.n).toBeGreaterThan(0.8);
  });
  it('沒有折回去：頭尾的距離和全長差不多', () => {
    let straight = 0;
    for (let i = 0; i < s.n; i++)
      if (far(at(s, i, 0), at(s, i, s.points - 1)) > s.length[i]! * 0.6) straight++;
    expect(straight / s.n).toBeGreaterThan(0.95);
  });
  it('換回原本的座標會和模型疊在一起', () => {
    const p = outOfFrame(s.pos.slice(), s.frame);
    const box = (v: Float32Array, k: number, f: (...n: number[]) => number) => {
      let m = v[k]!;
      for (let i = k; i < v.length; i += 3) m = f(m, v[i]!);
      return m;
    };
    for (const k of [0, 1, 2])
      for (const f of [Math.min, Math.max])
        expect(Math.abs(box(p, k, f) - box(model.hair.pos, k, f))).toBeLessThan(0.05);
  });
  it('一樣的亂數長出一樣的頭髮；鬍子可以調長短', () => {
    const m = makeSample(sampleOf('walrus'));
    const go = (length: number) =>
      grow(m, { ...growOptions(doc({ kind: 'beard', count: 1000, length })), front: 'z' });
    const [a, b, long] = [go(20), go(20), go(40)];
    expect(a.pos).toEqual(b.pos);
    const mean = (x: Strands) => x.length.reduce((n, l) => n + l, 0) / x.n;
    expect(mean(long)).toBeGreaterThan(mean(a) * 1.2);
  });
  it('分成一束一束，每一束的代表真的在那一束裡', () => {
    expect(s.lead.length).toBeGreaterThan(10);
    s.lead.forEach((i, g) => {
      expect(s.lock[i]).toBe(g);
    });
  });
  it('空的模型會說沒有面', () => {
    const none: RawMesh = { pos: new Float32Array(9), idx: Uint32Array.of(0, 1, 2) };
    expect(() => grow({ hair: none }, growOptions(doc()))).toThrow('empty');
  });
});

describe('造型（F04）', () => {
  const { strands: s } = grown('hime');
  it('一根分成幾根、留多長', () => {
    const three = finish(s, styleOf(doc({ children: 3 })), 1);
    expect(three.n).toBe(s.n * 3);
    const mean = (l: Float32Array) => l.reduce((a, b) => a + b, 0) / l.length;
    const cut = finish(s, styleOf(doc({ keep: 40, ragged: 0 })), 1);
    const full = finish(s, styleOf(doc({ ragged: 0 })), 1);
    expect(mean(cut.length) / mean(full.length)).toBeCloseTo(0.4, 1);
  });
  it('毛躁會離原本的位置更遠，全部關掉就幾乎不動', () => {
    const quiet = { children: 1, spread: 0, clump: 0, frizz: 0, stray: 0, ragged: 0 };
    const off = (more: object) => {
      const f = finish(s, styleOf(doc({ ...quiet, ...more })), 1);
      let d = 0;
      for (let i = 0; i < f.n; i++) d += far(at(f, i, 20), at(s, f.parent[i]!, 20));
      return d / f.n;
    };
    expect(off({})).toBeLessThan(0.01);
    expect(off({ frizz: 150 })).toBeGreaterThan(off({}) + 0.01);
  });
  it('現成的造型與髮色認得出來', () => {
    for (const list of [STYLES, HUES])
      for (const p of list) expect(presetOf(list, doc(p.set))).toBe(p.id);
  });
});

describe('顏色（F05）', () => {
  it('照模型的顏色，或照髮根、中間、髮尾', () => {
    const { strands: s } = grown('hime');
    const plain = { vary: 0, saturation: 100, root: '#102030', tip: '#c0d0e0' };
    const own = tintOf(s, paintOf(doc({ ...plain, source: 0 })));
    expect(own(0, 0.5, 0, 0, 0).map((v) => Math.round(v * 255))).toEqual([16, 32, 48]);
    expect(own(0, 0.5, 0, 1, s.points - 1).map((v) => Math.round(v * 255))).toEqual([
      192, 208, 224,
    ]);
    const model = tintOf(s, paintOf(doc({ ...plain, source: 100 })))(3, 0.5, 0, 0, 0);
    model.forEach((v, k) => {
      expect(v).toBeCloseTo(s.color[3 * s.points * 3 + k]!, 2);
    });
    /* 模型沒有顏色：設定寫照模型也用自己選的 */
    const none = tintOf({ ...s, tint: null }, paintOf(doc({ ...plain, source: 100 })));
    expect(none(0, 0.5, 0, 0, 0)).toEqual(own(0, 0.5, 0, 0, 0));
  });
});

describe('晃動（F08）', () => {
  it('頭的動作頭尾接得起來', () => {
    for (const id of MOTIONS) {
      const [a, b] = [poseAt({ id, power: 1 }, 0), poseAt({ id, power: 1 }, 1)];
      for (const k of ['yaw', 'pitch', 'roll', 'up'] as const) expect(a[k]).toBeCloseTo(b[k], 5);
    }
  });
  it('不動時不用算；風吹會動、數字都正常', () => {
    const { strands } = grown('hime');
    expect(bake(strands, motionOf(doc({ motion: 'still' })))).toBeNull();
    const b = bake(strands, motionOf(doc({ motion: 'wind' })))!;
    expect(b.seconds).toBe(4);
    expect(b.data.every(Number.isFinite)).toBe(true);
    expect(b.data.some((v) => Math.abs(v) > 0.05)).toBe(true);
  });
});

describe('匯出（F12、F13）', () => {
  it('Alembic：檔頭、Groom 的屬性', async () => {
    const [n, points] = [3, 4];
    const file = writeAlembic([
      {
        name: 'Hair',
        points,
        pos: Float32Array.from({ length: n * points * 3 }, (_, i) => i / 10),
        width: new Float32Array(n * points).fill(0.01),
        color: new Float32Array(n * points * 3).fill(0.5),
        group: new Int32Array(n),
        uv: new Float32Array(n * 2),
        guide: false,
      },
    ]);
    const bytes = new Uint8Array(await file.arrayBuffer());
    expect(new TextDecoder().decode(bytes.subarray(0, 5))).toBe('Ogawa');
    /* 0xff＝寫完了 */
    expect(bytes[5]).toBe(0xff);
    const text = new TextDecoder('latin1').decode(bytes);
    for (const k of ['groom_guide', 'groom_width', 'groom_root_uv', 'groom_color', 'nVertices'])
      expect(text, k).toContain(k);
  });
  it.each(['card', 'tube'] as const)('%s：每個面都指到有的點，貼圖座標在範圍裡', (kind) => {
    const { strands: s } = grown('hime');
    const f = finish(s, styleOf(doc()), 1);
    const m = makeShell(s, f, { kind, count: 60, rows: 8 });
    expect(m.locks).toBeGreaterThan(20);
    expect(m.locks).toBeLessThanOrEqual(60);
    expect(m.idx.every((i) => i < m.pos.length / 3)).toBe(true);
    expect(m.uv.every((v) => v >= 0 && v <= 1)).toBe(true);
    expect(m.pos.every(Number.isFinite)).toBe(true);
  });
});

describe('放自己的模型（F02）', () => {
  it('照名稱猜哪一塊是頭髮', () => {
    expect(guessRole('N00_000_00_HairBack_00_HAIR', 'Body')).toBe('hair');
    expect(guessRole('cap', 'Hair_1')).toBe('hair');
    expect(guessRole('hairband')).not.toBe('hair');
    expect(guessRole('Face_SKIN')).toBe('head');
    expect(guessRole('EyeIris')).toBe('skip');
    expect(guessRole('Object_4')).toBeNull();
  });
  const bytes = (s: string) => new TextEncoder().encode(s) as Uint8Array<ArrayBuffer>;
  const quad = (name: string) =>
    `o ${name}\n${Array.from({ length: 12 }, (_, i) => `v ${i % 2} ${i >> 1} 0`).join('\n')}\n`;
  const faces = (base: number) =>
    Array.from({ length: 10 }, (_, i) => `f ${base + i} ${base + i + 1} ${base + i + 2}`).join(
      '\n',
    );
  it('OBJ：分塊、猜好、沒有顏色', async () => {
    const l = await readModel(bytes(`${quad('Hair')}${faces(1)}\n${quad('Body')}${faces(13)}\n`));
    expect(l.parts.map((p) => [p.name, p.role, p.faces])).toEqual([
      ['Hair', 'hair', 10],
      ['Body', 'head', 10],
    ]);
    expect(mergeParts(l.parts, ['hair', 'head'], 'hair', 'y')!.color).toBeUndefined();
  });
  it('讀不懂、沒有面會說原因', async () => {
    await expect(readModel(bytes('hello'))).rejects.toThrow('bad');
    await expect(readModel(bytes('o x\nv 0 0 0\n'))).rejects.toThrow('empty');
  });
  it('躺著的扶起來、顛倒的翻過來', () => {
    const part: Part = {
      name: '',
      faces: 1,
      role: 'hair',
      pos: Float32Array.of(1, 2, 3),
      idx: Uint32Array.of(0, 0, 0),
      color: Float32Array.of(1, 0, 0),
    };
    const turn = (up: 'y' | 'z' | '-z' | '-y') => [
      ...mergeParts([part], ['hair'], 'hair', up)!.pos,
    ];
    expect(turn('y')).toEqual([1, 2, 3]);
    expect(turn('z')).toEqual([1, 3, -2]);
    expect(turn('-z')).toEqual([1, -3, 2]);
    expect(turn('-y')).toEqual([1, -2, -3]);
    expect(mergeParts([part], ['skip'], 'hair', 'y')).toBeNull();
  });
});

describe('設定（F10、F14）', () => {
  it('壞掉的資料換回預設，數字夾在範圍裡', () => {
    expect(normalize(null)).toEqual(initialDoc());
    const d = normalize({ sample: '沒有這個', count: 9e9, motion: 3, root: 'red', roles: ['x'] });
    expect(d.sample).toBe(SAMPLES[0]!.id);
    expect(d.count).toBe(RANGE.count[1]);
    expect(d.motion).toBe(initialDoc().motion);
    expect(d.root).toBe(initialDoc().root);
    expect(d.roles).toEqual(['skip']);
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
  it('長邊與比例', () => {
    expect(frameSize({ aspect: '3:4', long: 1200 })).toEqual({ width: 900, height: 1200 });
    expect(frameSize({ aspect: '16:9', long: 1600 })).toEqual({ width: 1600, height: 900 });
  });
});
