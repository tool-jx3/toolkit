/** 立體捏角色的寫實人體：資料檔、滑桿、穿衣服、表情、從照片對臉型、存檔。 */
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import type { FacePoint } from '@/core/vision/face';
import { faceWith } from '@/tools/avatar-studio/anime/face';
import { plainSizes } from '@/tools/avatar-studio/anime/sizes';
import {
  avatarOf,
  plainAvatar,
  plainLoaded,
  REAL_BROWS,
  REAL_LASHES,
} from '@/tools/avatar-studio/avatar';
import { SAMPLES, sampleAvatar } from '@/tools/avatar-studio/characters';
import { dressUp } from '@/tools/avatar-studio/dress';
import { NEUTRAL } from '@/tools/avatar-studio/face';
import { MOODS } from '@/tools/avatar-studio/moods';
import SPOTS from '@/tools/avatar-studio/real/data/landmarks.json';
import { grow } from '@/tools/avatar-studio/real/grow';
import { exaggerate, MATCHED, matchFace, spotsOn } from '@/tools/avatar-studio/real/match';
import {
  BODY_DETAILS,
  DETAIL_LABEL,
  FACE_DETAILS,
  PEOPLE,
  randomFace,
} from '@/tools/avatar-studio/real/people';
import { realBody, setRealFile } from '@/tools/avatar-studio/real/person';
import {
  amountsOf,
  DETAIL_KEYS,
  DETAILS,
  MAIN_KEYS,
  plainReal,
  REAL_LIMITS,
  type RealSizes,
  realOf,
} from '@/tools/avatar-studio/real/sizes';
import { skinMix } from '@/tools/avatar-studio/real/store';
import { RealTable } from '@/tools/avatar-studio/real/table';

const bytes = new Uint8Array(readFileSync('src/tools/avatar-studio/real/data/body.bin'));
const table = new RealTable(bytes);
beforeAll(() => setRealFile(bytes));
const fine = (a: ArrayLike<number>) => {
  for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false;
  return true;
};
const order = (sizes: RealSizes) => ({ sizes, lash: 'lash1', brow: 'brow1' });

describe('資料檔', () => {
  it('滑桿用到的變形都在；沒有成人的部位', () => {
    for (const pair of Object.values(DETAILS))
      for (const one of pair.flatMap((p) => p.split('+')))
        for (const name of one.includes('@') ? ['l', 'r'].map((s) => one.replace('@', s)) : [one])
          expect(table.names, name).toContain(name);
    expect(table.names.filter((n) => /genital|penis|testic|nipple|vagin/i.test(n))).toEqual([]);
  });
  it('眉毛、睫毛都有', () => {
    const names = table.cards.map((c) => c.name);
    for (const n of [...REAL_BROWS, ...REAL_LASHES.filter((v) => v !== 'none')])
      expect(names).toContain(n);
  });
});

describe('滑桿', () => {
  it('只有成人，壞掉的資料換回標準，超出範圍的夾住', () => {
    expect(realOf(null)).toEqual(plainReal());
    const s = realOf({ age: 3, height: 999, shape: 'x', more: { jaw: 400, eyeSize: 'x', no: 5 } });
    expect(s.age).toBe(18);
    expect(s.height).toBe(REAL_LIMITS.height[2]);
    expect(s.shape).toBe('none');
    expect(s.more).toEqual({ jaw: 100 });
  });
  it('每一支都有名稱，也都放在某一組裡', () => {
    const shown = [...BODY_DETAILS, ...FACE_DETAILS].flatMap((g) => g.keys);
    expect([...shown].sort()).toEqual([...DETAIL_KEYS].sort());
    for (const k of DETAIL_KEYS) expect(DETAIL_LABEL[k]).toBeTruthy();
  });
  it('每一支往兩邊拉都有變化', () => {
    for (const k of DETAIL_KEYS)
      for (const v of [-100, 100]) {
        const a = amountsOf({ ...plainReal(), more: { [k]: v } });
        expect(
          [...a.keys()].some((n) => !amountsOf(plainReal()).has(n)),
          k,
        ).toBe(true);
      }
  });
  it('身高照公分', () => {
    for (const s of [
      plainReal(),
      { ...plainReal(), height: 140 },
      { ...plainReal(), height: 210, gender: 100 },
      { ...plainReal(), height: 150, age: 90, weight: 100 },
    ]) {
      const g = grow(table, s);
      let [top, low] = [-9, 9];
      for (let i = 0; i < table.count; i++) {
        top = Math.max(top, g.points[i * 3 + 1] as number);
        low = Math.min(low, g.points[i * 3 + 1] as number);
      }
      /* 站姿的腳張開一點，會矮幾公分 */
      expect(Math.abs((top - low) * 100 - s.height)).toBeLessThan(6);
    }
  });
  it('隨機的臉不動身體', () => {
    const s = { ...plainReal(), height: 180, more: { belly: 30 } };
    const r = randomFace(s, () => 0.9);
    expect(r.height).toBe(180);
    expect(r.more.belly).toBe(30);
    expect(r.more.jaw).toBeGreaterThan(20);
  });
  it('皮膚的份量加起來是 1', () => {
    for (const p of PEOPLE)
      expect(skinMix(p.sizes).reduce((a, [, v]) => a + v, 0)).toBeCloseTo(1, 1);
  });
});

describe('做成這個工具的人', () => {
  it('標準、最大、最小、現成的樣子都做得出來，權重加起來是 1', () => {
    const all = [1, 2].map(
      (k) =>
        ({
          ...plainReal(),
          ...Object.fromEntries(MAIN_KEYS.map((m) => [m, REAL_LIMITS[m][k]])),
          more: Object.fromEntries(DETAIL_KEYS.map((d) => [d, k === 1 ? -100 : 100])),
        }) as RealSizes,
    );
    for (const s of [...all, ...PEOPLE.map((p) => p.sizes)]) {
      const b = realBody(order(s));
      if (!b?.face) throw new Error('做不出來');
      expect(fine(b.body.geo.position) && fine(b.body.geo.normal)).toBe(true);
      expect(fine(b.face.geo.position)).toBe(true);
      const { weights } = b.body.skin;
      for (const i of new Set(b.body.geo.index)) {
        const sum = [0, 1, 2, 3].reduce((a, j) => a + (weights[i * 4 + j] as number), 0);
        if (Math.abs(sum - 1) > 0.02) throw new Error(`權重 ${sum}`);
      }
      const names = b.face.parts.map((p) => p.name);
      for (const n of ['head', 'white', 'iris', 'teeth', 'tongue', 'lash', 'brow'])
        expect(names).toContain(n);
    }
  });
  it('每種表情的點數一樣，左右眼各自會動', () => {
    const face = realBody(order(plainReal()))?.face;
    if (!face) throw new Error('做不出來');
    const plain = faceWith(face, NEUTRAL);
    for (const m of MOODS) {
      const f = faceWith(face, { ...NEUTRAL, ...m.x });
      expect(f.position.length).toBe(plain.position.length);
      expect(fine(f.position)).toBe(true);
    }
    const moved = (x: Partial<typeof NEUTRAL>) => {
      const p = faceWith(face, { ...NEUTRAL, ...x }).position;
      const side = [0, 0];
      for (let i = 0; i < p.length; i += 3)
        if (Math.abs((p[i + 1] as number) - (plain.position[i + 1] as number)) > 0.05)
          side[(p[i] as number) > 0 ? 0 : 1]++;
      return side as [number, number];
    };
    const [l, r] = moved({ openL: 0 });
    expect(Math.max(l, r)).toBeGreaterThan(20);
    expect(Math.min(l, r)).toBeLessThan(Math.max(l, r) / 5);
  });
  it('現成角色的衣服穿得上，打底的一直在', () => {
    const seen = new Set<string>();
    for (const { id } of SAMPLES) {
      const a = sampleAvatar(id);
      const key = JSON.stringify(a.outfit);
      /* 每一套都看過（12 套衣服 × 不同的人），這裡只留幾套，不然要跑半分鐘 */
      if (seen.has(key) || seen.size > 6) continue;
      seen.add(key);
      const w = dressUp(
        {
          body: a.body,
          outfit: a.outfit,
          anime: null,
          real: order(PEOPLE[seen.size % PEOPLE.length]?.sizes ?? plainReal()),
        },
        true,
      );
      expect(w.face).toBeTruthy();
      expect(w.clothes.some((p) => p.slot === 'suit')).toBe(true);
      for (const p of w.clothes) for (const c of p.parts) expect(fine(c.geo.position)).toBe(true);
    }
  });
  it('沒有選寫實人體時和原本一樣；動漫人體的設定不受影響', () => {
    const a = plainAvatar();
    const plain = { body: a.body, outfit: a.outfit, anime: null };
    const one = dressUp(plain, true);
    dressUp({ ...plain, real: order(plainReal()) }, true);
    const two = dressUp(plain, true);
    expect(two.face).toBeUndefined();
    expect(two.clothes.map((p) => p.parts.map((c) => c.geo.position.length))).toEqual(
      one.clothes.map((p) => p.parts.map((c) => c.geo.position.length)),
    );
  });
});

describe('從照片對臉型', () => {
  it('478 個特徵點都在皮膚上', () => {
    expect(SPOTS.length).toBe(478);
    for (const v of SPOTS) {
      expect(v).toHaveLength(5);
      for (const p of v.slice(0, 3)) expect(p).toBeLessThan(table.count);
    }
  });
  /** 把這個人的特徵點拍成照片：轉頭、放大、往旁邊移 */
  const photo = (s: RealSizes, [x, y, z]: [number, number, number]): FacePoint[] => {
    const p = spotsOn(grow(table, s).points);
    const mid = [0, 1, 2].map((c) => {
      let v = 0;
      for (let i = c; i < p.length; i += 3) v += (p[i] as number) / (p.length / 3);
      return v;
    });
    const out: FacePoint[] = [];
    for (let i = 0; i < p.length; i += 3) {
      let [a, b, c] = [0, 1, 2].map((k) => (p[i + k] as number) - (mid[k] as number)) as [
        number,
        number,
        number,
      ];
      [a, b] = [a * Math.cos(z) - b * Math.sin(z), a * Math.sin(z) + b * Math.cos(z)];
      [a, c] = [a * Math.cos(y) + c * Math.sin(y), c * Math.cos(y) - a * Math.sin(y)];
      [b, c] = [b * Math.cos(x) - c * Math.sin(x), b * Math.sin(x) + c * Math.cos(x)];
      out.push({ x: 0.4 + a * 2, y: 0.5 - b * 2 * (800 / 1000), z: -c * 2 });
    }
    return out;
  };
  it('同一張臉：滑桿都留在中間附近', () => {
    const s = plainReal();
    const m = matchFace(table, photo(s, [0, 0, 0]), 800, 1000, s);
    expect(m.off).toBeLessThan(0.004);
    for (const k of MATCHED) expect(Math.abs(m.sizes.more[k] ?? 0)).toBeLessThan(12);
  });
  it('歪著頭的照片也對得出來，和照片的差距縮小很多', () => {
    const base = { ...plainReal(), gender: 100, height: 176 };
    const real: RealSizes = {
      ...base,
      more: {
        jaw: 70,
        noseWidth: 80,
        eyeSpacing: 60,
        mouthWidth: 50,
        chinHeight: 60,
        eyeOuter: 60,
      },
    };
    const shot = photo(real, [0.12, -0.3, 0.2]);
    const m = matchFace(table, shot, 800, 1000, base);
    expect(m.turn[1]).toBeCloseTo(-0.3, 1);
    for (const k of ['noseWidth', 'eyeSpacing', 'chinHeight', 'eyeOuter'] as const)
      expect(m.sizes.more[k] ?? 0, k).toBeGreaterThan(20);
    expect(m.off).toBeLessThan(0.006);
    /* 性別、年齡、身體不動 */
    expect(m.sizes.gender).toBe(100);
    expect(m.sizes.height).toBe(176);
  });
  it('像照片的程度：0 是沒有、200 是兩倍，不超過範圍，其他的滑桿不動', () => {
    const s = { ...plainReal(), more: { jaw: 40, eyeSize: -70, belly: 20 } };
    expect(exaggerate(s, 0).more).toEqual({ belly: 20 });
    expect(exaggerate(s, 200).more).toEqual({ jaw: 80, eyeSize: -100, belly: 20 });
  });
});

it('角色記得寫實人體的設定；壞掉的換回來，舊的動漫人體檔案照常', () => {
  const a = plainAvatar();
  a.loaded = {
    ...plainLoaded(),
    on: true,
    kind: 'real',
    real: { sizes: { ...plainReal(), age: 60, more: { jaw: 30 } }, brow: 'brow9', lash: 'none' },
  };
  expect(avatarOf(JSON.parse(JSON.stringify(a))).loaded).toEqual(a.loaded);
  const bad = avatarOf({ loaded: { on: true, kind: 'real', real: { brow: 'x', lash: 1 } } }).loaded;
  expect(bad.real).toEqual(plainLoaded().real);
  const old = avatarOf({ loaded: { on: true, sizes: plainSizes() } }).loaded;
  expect(old.kind).toBe('anime');
});
