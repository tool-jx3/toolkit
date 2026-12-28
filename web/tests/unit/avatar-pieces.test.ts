/** 立體捏角色：載入別人的髮型與服裝（pieces/）。用本站自己的衣服、頭髮當作「別人的檔案」。規格 docs/refactor/specs/avatar-studio.md 第 6 節 F31～F34。 */
import { afterEach, describe, expect, it } from 'vitest';
import { avatarOf, plainAvatar, plainPin, wornOutfit } from '@/tools/avatar-studio/avatar';
import { roll, sampleAvatar } from '@/tools/avatar-studio/characters';
import { dressUp } from '@/tools/avatar-studio/dress';
import { headModel } from '@/tools/avatar-studio/head';
import { HUMAN_BONES } from '@/tools/avatar-studio/modeling';
import { fitHair } from '@/tools/avatar-studio/pieces/hair';
import { SOURCES } from '@/tools/avatar-studio/pieces/links';
import { setRaw } from '@/tools/avatar-studio/pieces/now';
import { newHair, newWear, partsFor } from '@/tools/avatar-studio/pieces/pick';
import {
  covering,
  kindOf,
  labelOf,
  markSkirts,
  type Raw,
  type RawPart,
  type V3,
} from '@/tools/avatar-studio/pieces/raw';
import { termsOf } from '@/tools/avatar-studio/pieces/read';
import { refine } from '@/tools/avatar-studio/pieces/refine';
import { fleshOf, wearPiece } from '@/tools/avatar-studio/pieces/wear';
import { BONES, type Rig, rigOf } from '@/tools/avatar-studio/rig';
import { CHAIN, looseSprings } from '@/tools/avatar-studio/springs';
import { nearest } from '@/tools/hair-strands/solve/bvh';

const NAMES = Object.fromEntries(Object.entries(HUMAN_BONES).filter(([, n]) => n)) as Record<
  string,
  string
>;
const base = plainAvatar();
const outfit = (bottom: string) => ({
  ...base.outfit,
  top: { ...base.outfit.top, on: true },
  bottom: { ...base.outfit.bottom, kind: bottom as 'pants', joined: false },
  shoes: 'loafer' as const,
});
/** 每根骨頭的位置（手指也有） */
const place = (rig: Rig) =>
  Object.fromEntries(
    BONES.flatMap((b, i) => {
      const n = NAMES[b.name];
      const e = rig.matrices[i]?.elements;
      return n && e ? [[n, [e[12], e[13], e[14]] as V3]] : [];
    }),
  );
/** 把本站的一身衣服改成「讀進來的檔案」：放大一倍半、換一個原點，像是別的軟體做的 */
function fileOf(bottom: string, k = 1): Raw {
  const w = dressUp({ body: base.body, outfit: outfit(bottom) }, true);
  const joints = Object.values(NAMES);
  const slot = BONES.map((b) => joints.indexOf(NAMES[b.name] as string));
  const parts = w.clothes
    .filter((c) => ['top', 'bottom', 'shoes'].includes(c.slot))
    .flatMap((c) =>
      c.parts.map((p, i): RawPart => {
        const n = p.geo.position.length / 3;
        return {
          id: `${c.slot}${i}`,
          label: c.slot,
          kind: 'wear',
          faces: p.geo.index.length / 3,
          position: p.geo.position.map((v) => v * k),
          normal: p.geo.normal,
          uv: p.geo.uv,
          index: p.geo.index,
          joint: Uint8Array.from(p.skin.bones, (b) => slot[b] as number),
          weight: p.skin.weights,
          loose: new Float32Array(n),
          hole: new Uint8Array(n),
        };
      }),
    );
  const at = place(rigOf(base.body));
  for (const p of Object.values(at)) for (let i = 0; i < 3; i++) p[i] = (p[i] as number) * k;
  const raw: Raw = { id: 'file', joints, at, head: null, parts };
  markSkirts(raw);
  return raw;
}
const order = (raw: Raw) => ({
  file: raw.id,
  parts: raw.parts.map((p) => p.id),
  fit: 100,
  up: 0,
  pin: plainPin(),
});

describe('從名稱認出是頭髮、衣服還是身體', () => {
  it('VRoid 的材質、日文、中文都認得；身體的皮膚不會當成衣服', () => {
    expect(kindOf('N00_002_03_Tops_01_CLOTH', 'Body')).toBe('wear');
    expect(kindOf('N00_000_00_HairBack_00_HAIR', 'Body')).toBe('hair');
    expect(kindOf('N00_000_00_Body_00_SKIN', 'Body')).toBe('body');
    expect(kindOf('body_bake', 'huku')).toBe('body');
    expect(kindOf('前髪', '')).toBe('hair');
    expect(kindOf('制服', '')).toBe('wear');
    expect(kindOf('hairband', '')).toBe('wear');
    expect(kindOf('Material.001', 'Cube')).toBe('wear');
    /* 這個工具自己存的 VRM */
    expect(kindOf('top:shirt:0', 'Body')).toBe('wear');
    expect(kindOf('suit:suit:0', 'Body')).toBe('body');
    expect(kindOf('irisL', 'Face')).toBe('body');
  });
  it('名稱換成中文，認不出來的照檔案寫的', () => {
    expect(labelOf('N00_Tops_CLOTH', '', 'wear')).toBe('上衣');
    expect(labelOf('F00_Shoes_CLOTH', '', 'wear')).toBe('鞋子');
    expect(labelOf('F00_HairBack_HAIR', '', 'hair')).toBe('頭髮（底層）');
    expect(labelOf('arm_mat', '', 'wear')).toBe('arm_mat');
    expect(labelOf('outer:coat:1', 'Body', 'wear')).toBe('外套');
  });
});

describe('檔案寫的使用條件', () => {
  it('VRM 1.0 與 0.x；不是 VRM 就沒有', () => {
    const now = termsOf({
      extensions: {
        VRMC_vrm: {
          meta: { name: 'A', authors: ['某人'], licenseUrl: 'https://vrm.dev/licenses/1.0/' },
        },
      },
    });
    expect(now?.authors).toEqual(['某人']);
    expect(now?.notes.join()).toContain('不可以再散布');
    expect(now?.notes.join()).toContain('不可以商用');
    const old = termsOf({ extensions: { VRM: { meta: { title: 'B', licenseName: 'CC0' } } } });
    expect(old?.notes.join()).toContain('CC0');
    expect(termsOf({})).toBeNull();
    /* 網址只收 http(s) */
    const bad = termsOf({
      extensions: {
        VRM: { meta: { title: 'C', licenseName: 'Other', otherLicenseUrl: 'javascript:alert(1)' } },
      },
    });
    expect(bad?.url).toBe('');
  });
});

describe('切開太長的邊', () => {
  it('每一條邊都夠短、面積不變、沒有裂縫、權重加起來是 1', () => {
    const part = fileOf('pants').parts[0] as RawPart;
    const big: RawPart = { ...part, position: part.position.map((v) => v * 6) };
    const out = refine(big, 12);
    const area = (p: RawPart) => {
      let s = 0;
      for (let i = 0; i < p.index.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => {
          const v = p.index[i + k] as number;
          return p.position.subarray(v * 3, v * 3 + 3);
        }) as [Float32Array, Float32Array, Float32Array];
        const u = [0, 1, 2].map((k) => (b[k] as number) - (a[k] as number)) as V3;
        const w = [0, 1, 2].map((k) => (c[k] as number) - (a[k] as number)) as V3;
        s +=
          Math.hypot(
            u[1] * w[2] - u[2] * w[1],
            u[2] * w[0] - u[0] * w[2],
            u[0] * w[1] - u[1] * w[0],
          ) / 2;
      }
      return s;
    };
    expect(out.index.length).toBeGreaterThan(big.index.length);
    expect(area(out) / area(big)).toBeCloseTo(1, 3);
    const borders = (p: RawPart) => {
      const edges = new Map<string, number>();
      const at = (v: number) =>
        [0, 1, 2].map((k) => (p.position[v * 3 + k] as number).toFixed(2)).join();
      for (let i = 0; i < p.index.length; i += 3)
        for (let k = 0; k < 3; k++) {
          const e = [at(p.index[i + k] as number), at(p.index[i + ((k + 1) % 3)] as number)];
          const key = e.sort().join('|');
          edges.set(key, (edges.get(key) ?? 0) + 1);
        }
      let long = 0;
      for (const [k, n] of edges) {
        if (n !== 1) continue;
        const [a, b] = k.split('|').map((s) => s.split(',').map(Number)) as [number[], number[]];
        long += Math.hypot(...a.map((v, j) => v - (b[j] as number)));
      }
      return long;
    };
    /* 只有一片的邊（開口）加起來一樣長＝沒有多出裂縫 */
    expect(borders(out) / borders(big)).toBeCloseTo(1, 2);
    for (let i = 0; i < out.weight.length; i += 4)
      expect(out.weight.slice(i, i + 4).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 4);
  });
});

describe('穿別人的衣服', () => {
  it('比例差很多的檔案，穿上去以後都在身體外面、權重正確', () => {
    const raw = fileOf('pants', 1.6);
    for (const body of [base.body, sampleAvatar('knight').body]) {
      const w = dressUp({ body, outfit: { ...base.outfit, shoes: 'none', socks: 'none' } }, true);
      const flesh = fleshOf(w.skin);
      const worn = wearPiece(raw, rigOf(body), order(raw), flesh);
      expect(worn.length).toBe(raw.parts.length);
      let [deep, points] = [0, 0];
      for (const p of worn) {
        const { position } = p.geo;
        for (let i = 0; i < position.length; i += 3) {
          expect(Number.isFinite(position[i] as number)).toBe(true);
          const sum = p.skin.weights.slice((i / 3) * 4, (i / 3) * 4 + 4).reduce((a, b) => a + b, 0);
          expect(sum).toBeCloseTo(1, 3);
          points++;
          const [x, y, z] = position.subarray(i, i + 3) as unknown as V3;
          const hit = nearest(flesh.tree, x, y, z, 3);
          if (!hit || p.part.startsWith('shoes')) continue;
          const v = flesh.tree.tri[hit.face * 3] as number;
          const s = [x - hit.x, y - hit.y, z - hit.z].reduce(
            (a, d, k) => a + d * (flesh.normal[v * 3 + k] as number),
            0,
          );
          if (s < -0.6) deep++;
        }
      }
      expect(deep / points).toBeLessThan(0.01);
    }
  });
  it('裙子會飄、褲子不會；蓋到哪裡決定脫掉內建的哪幾件', () => {
    const skirt = fileOf('flare');
    const pants = fileOf('pants');
    const loose = (r: Raw, id: string) =>
      Math.max(...(r.parts.find((p) => p.id.startsWith(id)) as RawPart).loose);
    expect(loose(skirt, 'bottom')).toBeGreaterThan(0.8);
    expect(loose(pants, 'bottom')).toBe(0);
    expect(loose(skirt, 'top')).toBe(0);
    expect(covering(pants, order(pants).parts)).toEqual(
      expect.arrayContaining(['top', 'bottom', 'shoes']),
    );
    const wear = newWear(pants, '測試');
    expect(wear.off).toEqual(expect.arrayContaining(['top', 'bottom', 'shoes', 'waist']));
    const a = { ...base, own: { hair: null, wear: [wear] } };
    expect(wornOutfit(a, () => true).top.on).toBe(false);
    expect(wornOutfit(a, () => true).shoes).toBe('none');
    /* 檔案還沒打開：照內建的 */
    expect(wornOutfit(a, () => false)).toBe(a.outfit);
  });
  it('沒有骨架的檔案固定在一個地方，大小照設定', () => {
    const raw: Raw = { ...fileOf('pants'), joints: [], at: {} };
    const w = dressUp({ body: base.body, outfit: base.outfit }, true);
    const worn = wearPiece(
      raw,
      rigOf(base.body),
      { ...order(raw), pin: { ...plainPin(), at: 'handL', size: 20 } },
      fleshOf(w.skin),
    );
    const [lo, hi] = [
      [9e9, 9e9, 9e9],
      [-9e9, -9e9, -9e9],
    ];
    for (const p of worn)
      p.geo.position.forEach((v, i) => {
        lo[i % 3] = Math.min(lo[i % 3] as number, v);
        hi[i % 3] = Math.max(hi[i % 3] as number, v);
      });
    expect(Math.max(...hi.map((v, i) => v - (lo[i] as number)))).toBeCloseTo(20, 1);
    expect(new Set(worn.flatMap((p) => [...p.skin.weights.filter((v) => v > 0)]))).toEqual(
      new Set([1]),
    );
  });
  afterEach(() => setRaw('file', null));
  it('整套流程：打開的檔案穿在身上，被蓋住的皮膚不畫；沒打開就當作沒有', () => {
    const raw = fileOf('pants');
    const wear = newWear(raw, '測試');
    const o = {
      body: base.body,
      outfit: { ...base.outfit, top: { ...base.outfit.top, on: false } },
      own: [wear],
    };
    const bare = dressUp(o, true);
    expect(bare.own).toEqual([]);
    setRaw('file', raw);
    const on = dressUp(o, true);
    expect(on.own.length).toBe(raw.parts.length);
    const faces = (w: typeof on) => w.skin.reduce((s, p) => s + p.geo.index.length / 3, 0);
    expect(faces(on)).toBeLessThan(faces(bare) * 0.9);
  });
});

describe('戴別人的頭髮', () => {
  const head = headModel(base.head);
  /** 一片從頭頂披到肩膀的頭髮：半徑 20（比例和本站不一樣） */
  const cap = (): Raw => {
    const [pos, nor, uv, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
    for (let i = 0; i <= 12; i++)
      for (let j = 0; j <= 24; j++) {
        const a = (j / 24) * Math.PI * 2;
        const t = (i / 12) * Math.PI * 0.5;
        const y = i < 8 ? Math.cos(t * 1.4) * 20 : -(i - 7) * 8;
        const r = i < 8 ? Math.sin(t * 1.4) * 20 : 19;
        pos.push(Math.sin(a) * r, y, Math.cos(a) * r);
        nor.push(Math.sin(a), 0, Math.cos(a));
        uv.push(j / 24, i / 12);
        if (i && j) idx.push(i * 25 + j, i * 25 + j - 1, (i - 1) * 25 + j);
      }
    const n = pos.length / 3;
    return {
      id: 'hair',
      joints: [],
      at: {},
      head: { by: 'skull', center: [0, 0, 0], radius: 18 },
      parts: [
        {
          id: 'p0',
          label: '頭髮',
          kind: 'wear',
          faces: idx.length / 3,
          position: Float32Array.from(pos),
          normal: Float32Array.from(nor),
          uv: Float32Array.from(uv),
          index: Uint32Array.from(idx),
          joint: new Uint8Array(n * 4),
          weight: new Float32Array(n * 4),
          loose: new Float32Array(n),
          hole: new Uint8Array(n),
        },
      ],
    };
  };
  const seat = { at: [0, 150, 0] as V3, k: 1 };
  const put = (o: Partial<ReturnType<typeof newHair>>) =>
    fitHair(cap(), { ...newHair(cap(), 'x'), ...o }, head, seat, 5, () => [
      [4, 1],
    ])[0] as ReturnType<typeof fitHair>[number];
  it('大小對到頭上，不會穿進頭皮', () => {
    const { geo } = put({ bangs: 0 });
    for (let i = 0; i < geo.position.length; i += 3) {
      const [x, y, z] = [0, 1, 2].map(
        (k) =>
          (geo.position[i + k] as number) - (seat.at[k] as number) - (head.center[k] as number),
      ) as V3;
      if (y > -6) expect(Math.hypot(x, y, z)).toBeGreaterThan(head.reach(x, y, z) - 0.02);
    }
  });
  it('瀏海往上收：只動眼睛前面，後面不變', () => {
    const [a, b] = [put({ bangs: 0 }).geo.position, put({ bangs: 100 }).geo.position];
    let [front, back] = [0, 0];
    for (let i = 0; i < a.length; i += 3) {
      const d = (b[i + 1] as number) - (a[i + 1] as number);
      if ((a[i + 2] as number) - (head.center[2] as number) > 7) front = Math.max(front, d);
      if ((a[i + 2] as number) < (head.center[2] as number)) back = Math.max(back, Math.abs(d));
    }
    expect(front).toBeGreaterThan(3);
    expect(back).toBeLessThan(1e-4);
  });
  it('沒有骨架的檔案：全部都能當頭髮，瀏海先收一點', () => {
    expect(partsFor(cap(), 'hair').length).toBe(1);
    expect(newHair(cap(), 'x').bangs).toBeGreaterThan(0);
    expect(newWear(cap(), 'x').off).toEqual([]);
  });
  it('存 VRM：垂下來的分成幾串，每一點的權重加起來是 1', () => {
    const { geo } = put({});
    const s = looseSprings(geo.position, [0, 150 + (head.center[1] as number), 0], 3);
    expect(s?.chains.length).toBe(12);
    for (let i = 0; i < geo.position.length; i += 3) {
      const [x, y, z] = geo.position.subarray(i, i + 3) as unknown as V3;
      const w = s?.bind(x, y, z, [[4, 1]]) ?? [];
      expect(w.reduce((n, [, v]) => n + v, 0)).toBeCloseTo(1, 5);
      for (const [b] of w) expect(b === 4 || b >= CHAIN + 3 * 16).toBe(true);
    }
  });
});

describe('存檔與換角色', () => {
  it('設定讀得回來；超出範圍、亂寫的會改回來', () => {
    const a = plainAvatar();
    a.own.hair = { ...newHair(fileOf('pants'), '髮型'), parts: ['p1'], size: 130 };
    a.own.wear = [{ ...newWear(fileOf('pants'), '衣服'), dye: '#ff0000' }];
    expect(avatarOf(JSON.parse(JSON.stringify(a))).own).toEqual(a.own);
    const bad = avatarOf({
      own: {
        hair: { file: '../x', size: 9 },
        wear: [{ file: 'ok', fit: 9999, off: ['nope'], dye: 'red' }],
      },
    });
    expect(bad.own.hair).toBeNull();
    expect(bad.own.wear[0]?.fit).toBe(150);
    expect(bad.own.wear[0]?.off).toEqual([]);
    expect(avatarOf({}).own).toEqual({ hair: null, wear: [] });
  });
  it('隨機換髮型或衣服時，載入的先拿下來', () => {
    const a = plainAvatar();
    const raw = fileOf('pants');
    a.own = { hair: newHair(raw, 'x'), wear: [newWear(raw, 'x')] };
    expect(roll(1, a, 'hair').own.hair).toBeNull();
    expect(roll(1, a, 'hair').own.wear.length).toBe(1);
    expect(roll(1, a, 'wear').own.wear).toEqual([]);
    expect(roll(1, a, 'face').own.hair).not.toBeNull();
  });
  it('下載連結都是 https，兩個分頁都有，也寫了授權', () => {
    for (const s of SOURCES) {
      expect(s.url).toMatch(/^https:\/\//);
      expect(s.license.length).toBeGreaterThan(2);
    }
    expect(new Set(SOURCES.map((s) => s.kind))).toEqual(new Set(['hair', 'wear']));
  });
});
