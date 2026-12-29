/** 立體捏角色的 VRoid 素體與 Siroino 素體：資料檔、身材、穿衣服、表情、存檔。 */
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { amountsOf, faceWith } from '@/tools/avatar-studio/anime/face';
import { avatarOf, plainAvatar, plainLoaded } from '@/tools/avatar-studio/avatar';
import { SAMPLES, sampleAvatar } from '@/tools/avatar-studio/characters';
import { dressUp } from '@/tools/avatar-studio/dress';
import { NEUTRAL } from '@/tools/avatar-studio/face';
import { finer, type Geo, keep } from '@/tools/avatar-studio/mesh';
import { MOODS } from '@/tools/avatar-studio/moods';
import { setVroidFile, shaped, vroidBody } from '@/tools/avatar-studio/vroid/person';
import {
  fits,
  plainVroid,
  SEXES,
  type Sex,
  SHAPE_OF,
  VROID_KEYS,
  VROID_LIMITS,
  type VroidBody,
  vroidOf,
} from '@/tools/avatar-studio/vroid/sizes';
import { VROID_PARTS, VroidTable } from '@/tools/avatar-studio/vroid/table';

const bytes = (sex: Sex) =>
  new Uint8Array(readFileSync(`src/tools/avatar-studio/vroid/data/${sex}.bin`));
beforeAll(() => {
  for (const sex of SEXES) setVroidFile(sex, bytes(sex));
});
const fine = (a: ArrayLike<number>) => {
  for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false;
  return true;
};
const made = (s: VroidBody) => {
  const b = vroidBody(s);
  if (!b) throw new Error('做不出來');
  return b;
};
const edge = (sex: Sex, k: 1 | 2) =>
  ({
    sex,
    ...Object.fromEntries(VROID_KEYS.map((m) => [m, VROID_LIMITS[m][k]])),
  }) as unknown as VroidBody;

describe('資料檔', () => {
  it.each(SEXES)('%s：零件、骨頭、表情都在，每一點的份量加起來是 1', (sex) => {
    const t = new VroidTable(bytes(sex));
    expect(t.parts.map((p) => p.name)).toEqual([...VROID_PARTS]);
    for (const n of ['hips', 'neck', 'head', 'leftHand', 'rightFoot', 'leftThumbMetacarpal'])
      expect(t.bones).toContain(n);
    const moves = t.moves.map((m) => m.name);
    /* 表情用到的名稱（看左看右是程式算的） */
    const used = MOODS.flatMap((m) => Object.keys(amountsOf({ ...NEUTRAL, ...m.x })));
    for (const n of new Set(used)) if (!n.startsWith('look')) expect(moves).toContain(n);
    for (let i = 0; i < t.count; i++) {
      const sum = [0, 1, 2, 3].reduce((a, j) => a + (t.boneWeight[i * 4 + j] as number), 0);
      if (Math.abs(sum - 1) > 0.01) throw new Error(`份量 ${sum}`);
    }
  });
});

describe('身材', () => {
  it('壞掉的資料換回標準，超出範圍的夾住', () => {
    expect(vroidOf(null)).toEqual(plainVroid());
    expect(vroidOf({ sex: 'x', height: 999, bust: 'x' })).toEqual({
      ...plainVroid(),
      height: VROID_LIMITS.height[2],
    });
    expect(vroidOf({ sex: 'male' }).height).toBe(175);
  });
  it.each(SEXES)('%s：標準、最大、最小都做得出來，量到的身高照滑桿', (sex) => {
    for (const s of [plainVroid(sex), edge(sex, 1), edge(sex, 2)]) {
      const b = made(s);
      expect(fine(b.body.geo.position) && fine(b.body.geo.normal)).toBe(true);
      expect(fine(b.face.geo.position)).toBe(true);
      const { weights } = b.body.skin;
      for (const i of new Set(b.body.geo.index)) {
        const sum = [0, 1, 2, 3].reduce((a, j) => a + (weights[i * 4 + j] as number), 0);
        if (Math.abs(sum - 1) > 0.02) throw new Error(`權重 ${sum}`);
      }
      const names = b.face.parts.map((p) => p.name);
      for (const n of ['head', 'white', 'iris', 'teeth', 'lash', 'brow'])
        expect(names).toContain(n);
      expect(names).not.toContain('body');
    }
  });
  it.each(['female', 'siroino'] as const)('%s：用得到的滑桿都有變化，用不到的沒有', (sex) => {
    const plain = plainVroid(sex);
    for (const k of VROID_KEYS)
      for (const side of [1, 2] as const) {
        const a = made(plain).body.geo.position;
        const b = made({ ...plain, [k]: VROID_LIMITS[k][side] });
        const far = a.reduce(
          (m, v, i) => Math.max(m, Math.abs(v - (b.body.geo.position[i] as number))),
          0,
        );
        /* 身高只換比例尺，畫面上的單位都一樣高 */
        if (k === 'height') expect(b.figure).not.toEqual(made(plain).figure);
        else if (!fits(k, sex)) expect(far, `${k} ${side}`).toBe(0);
        else expect(far, `${k} ${side}`).toBeGreaterThan(0.5);
      }
  });
});

describe('Siroino 素體', () => {
  const t = new VroidTable(bytes('siroino'));
  const body = t.parts.find((p) => p.name === 'body')?.index as Uint32Array;
  const spot = (i: number) =>
    [...t.points.subarray(i * 3, i * 3 + 3)].map((v) => Math.round(v * 5000)).join();
  it('脖子接起來沒有洞：每一條邊都有兩個三角形，只有臉和手腳以外的邊界例外', () => {
    const edges = new Map<string, { n: number; y: number }>();
    const all = [...body, ...t.parts.slice(1, 3).flatMap((p) => [...p.index])];
    for (let i = 0; i < all.length; i += 3)
      for (let k = 0; k < 3; k++) {
        const [a, b] = [all[i + k] as number, all[i + ((k + 1) % 3)] as number];
        const id = [spot(a), spot(b)].sort().join('|');
        const y = ((t.points[a * 3 + 1] as number) + (t.points[b * 3 + 1] as number)) / 2;
        edges.set(id, { n: (edges.get(id)?.n ?? 0) + 1, y });
      }
    /* 脖子這一段 */
    const open = [...edges.values()].filter((e) => e.n === 1 && e.y > 1.28 && e.y < 1.35);
    expect(open).toEqual([]);
  });
  it('接縫的面朝外', () => {
    const at = (i: number) => [...t.points.subarray(i * 3, i * 3 + 3)] as [number, number, number];
    let count = 0;
    for (let i = 0; i < body.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => at(body[i + k] as number)) as [
        [number, number, number],
        [number, number, number],
        [number, number, number],
      ];
      const y = (a[1] + b[1] + c[1]) / 3;
      if (y < 1.325 || y > 1.345) continue;
      count++;
      const [u, v] = [b.map((q, k) => q - (a[k] as number)), c.map((q, k) => q - (a[k] as number))];
      const [ux, uy, uz] = u as [number, number, number];
      const [vx, vy, vz] = v as [number, number, number];
      const out = (uy * vz - uz * vy) * a[0] + (ux * vy - uy * vx) * (a[2] + 0.01);
      if (out < -1e-9) throw new Error(`面朝裡 ${a}`);
    }
    expect(count).toBeGreaterThan(20);
  });
  it('每一種體型變形都在，法線還是單位長', () => {
    for (const n of Object.values(SHAPE_OF))
      for (const end of ['Less', 'More']) expect(t.shapes.map((s) => s.name)).toContain(n + end);
    const { normal } = shaped(t, edge('siroino', 2));
    for (const i of new Set(body)) {
      const l = Math.hypot(...normal.subarray(i * 3, i * 3 + 3));
      if (Math.abs(l - 1) > 0.03) throw new Error(`法線 ${l}`);
    }
  });
});

describe('做成這個工具的人', () => {
  it('左右對稱：左手在 +x', () => {
    const { position } = made(plainVroid()).body.geo;
    let [low, high] = [0, 0];
    for (let i = 0; i < position.length; i += 3) {
      low = Math.min(low, position[i] as number);
      high = Math.max(high, position[i] as number);
    }
    expect(high + low).toBeCloseTo(0, 0);
  });
  it('每種表情都算得出來，左右眼各自會動，看左邊時眼睛往左', () => {
    const { face } = made(plainVroid());
    const plain = faceWith(face, NEUTRAL);
    for (const m of MOODS) {
      const f = faceWith(face, { ...NEUTRAL, ...m.x });
      expect(f.position.length).toBe(plain.position.length);
      expect(fine(f.position)).toBe(true);
    }
    const moved = (x: Partial<typeof NEUTRAL>) => {
      const p = faceWith(face, { ...NEUTRAL, ...x }).position;
      const side = { l: 0, r: 0 };
      for (let i = 0; i < p.length; i += 3)
        if (Math.abs((p[i + 1] as number) - (plain.position[i + 1] as number)) > 0.05)
          side[(p[i] as number) > 0 ? 'l' : 'r']++;
      return side;
    };
    const left = moved({ openL: 0 });
    expect(left.l).toBeGreaterThan(20);
    /* 正中間有幾個點左右共用 */
    expect(left.r).toBeLessThan(5);
    expect(moved({ openR: 0 }).l).toBeLessThan(5);
    const iris = face.parts.find((p) => p.name === 'iris')?.index ?? [];
    const at = (x: Partial<typeof NEUTRAL>) => {
      const p = faceWith(face, { ...NEUTRAL, ...x }).position;
      return [...iris].reduce((s, i) => s + (p[i * 3] as number), 0) / iris.length;
    };
    expect(at({ gazeX: 1 })).toBeGreaterThan(at({}) + 0.1);
  });
  it('現成角色的衣服穿得上，打底的一直在', () => {
    const seen = new Set<string>();
    for (const { id } of SAMPLES) {
      const a = sampleAvatar(id);
      const key = JSON.stringify(a.outfit);
      /* 每一套都看過，這裡只留幾套，不然要跑很久 */
      if (seen.has(key) || seen.size > 5) continue;
      seen.add(key);
      const vroid = plainVroid(SEXES[seen.size % 3]);
      const w = dressUp({ body: a.body, outfit: a.outfit, anime: null, vroid }, true);
      expect(w.face).toBeTruthy();
      expect(w.clothes.some((p) => p.slot === 'suit')).toBe(true);
      for (const p of w.clothes) for (const c of p.parts) expect(fine(c.geo.position)).toBe(true);
    }
  });
  it('脫掉衣服：打底的從胸口包到大腿，前後左右都有', () => {
    const a = plainAvatar();
    const outfit = structuredClone(a.outfit);
    outfit.top.on = false;
    outfit.bottom.kind = 'none';
    outfit.outer.kind = 'none';
    for (const s of [...SEXES.map((x) => plainVroid(x)), edge('female', 2), edge('siroino', 2)]) {
      const w = dressUp({ body: a.body, outfit, anime: null, vroid: s }, true);
      const suit = w.clothes.find((p) => p.slot === 'suit')?.parts[0]?.geo.position;
      if (!suit) throw new Error('沒有打底的衣服');
      const range = (axis: number) => {
        let [low, high] = [999, -999];
        for (let i = axis; i < suit.length; i += 3) {
          low = Math.min(low, suit[i] as number);
          high = Math.max(high, suit[i] as number);
        }
        return high - low;
      };
      expect(range(0)).toBeGreaterThan(18);
      expect(range(1)).toBeGreaterThan(45);
      expect(range(2)).toBeGreaterThan(10);
      const top = Math.max(...suit.filter((_, i) => i % 3 === 1));
      /* 腰到胸口這一段的軀幹不可以露出皮膚 */
      const skin = w.skin[0];
      if (!skin) throw new Error('沒有皮膚');
      const p = skin.geo.position;
      for (let i = 0; i < p.length; i += 3) {
        const [x, y] = [Math.abs(p[i] as number), p[i + 1] as number];
        if (y < top - 22 && y > top - 40 && x < 6) throw new Error(`腰的皮膚露出來 ${x} ${y}`);
      }
    }
  });
  it('沒有選時和原本一樣', () => {
    const a = plainAvatar();
    const plain = { body: a.body, outfit: a.outfit, anime: null };
    const count = (w: ReturnType<typeof dressUp>) =>
      w.clothes.map((p) => p.parts.map((c) => c.geo.position.length));
    const one = dressUp(plain, true);
    dressUp({ ...plain, vroid: plainVroid() }, true);
    const two = dressUp(plain, true);
    expect(two.face).toBeUndefined();
    expect(count(two)).toEqual(count(one));
  });
});

it('切細：大的三角形只在邊界附近變多，切出來的邊離要的線更近', () => {
  const g: Geo = {
    position: Float32Array.from([0, 0, 0, 10, 0, 0, 10, 10, 0, 0, 10, 0]),
    normal: Float32Array.from([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    uv: new Float32Array(8),
    index: Uint32Array.from([0, 1, 2, 0, 2, 3]),
  };
  const round = (x: number, y: number) => Math.hypot(x, y) - 7;
  /* 四分之一圓的面積 */
  const off = (v: Geo) => {
    let area = 0;
    for (let i = 0; i < v.index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => {
        const p = (v.index[i + k] as number) * 3;
        return [v.position[p] as number, v.position[p + 1] as number];
      }) as [[number, number], [number, number], [number, number]];
      area += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
    }
    return Math.abs(area - (Math.PI * 49) / 4);
  };
  expect(off(keep(finer(g, round, 3), round))).toBeLessThan(off(keep(g, round)) / 3);
  expect(finer(g, () => 99, 3).index.length).toBe(6);
});

it('角色記得素體的設定；壞掉的換回來，舊的檔案照常', () => {
  const a = plainAvatar();
  a.loaded = {
    ...plainLoaded(),
    on: true,
    kind: 'vroid',
    vroid: { ...plainVroid('male'), height: 190, shoulder: 110 },
  };
  expect(avatarOf(JSON.parse(JSON.stringify(a))).loaded).toEqual(a.loaded);
  const old = avatarOf({ loaded: { on: true, kind: 'real' } }).loaded;
  expect(old.kind).toBe('real');
  expect(old.vroid).toEqual(plainVroid());
});
