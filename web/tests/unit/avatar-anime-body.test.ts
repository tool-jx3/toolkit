/**
 * 立體捏角色載入的動漫人體（anime-body）：檔案格式、尺寸、存檔。
 * 作者不允許散布模型檔，所以這裡不放；手邊有檔案時設 ANIME_BODY_FILE=…/body_gen.bin，會多跑「真的檔案」那一組。
 */
import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { faceWith } from '@/tools/avatar-studio/anime/face';
import { animeBody, setModelFile } from '@/tools/avatar-studio/anime/person';
import {
  fitSizes,
  plainSizes,
  SIZE_KEYS,
  SIZE_LIMITS,
  sizesOf,
} from '@/tools/avatar-studio/anime/sizes';
import {
  crc32,
  looksLikeBody,
  ModelFileError,
  Tables,
  trimBody,
  writeTables,
} from '@/tools/avatar-studio/anime/table';
import { ANIME_BODY } from '@/tools/avatar-studio/anime/terms';
import { avatarOf, plainAvatar, plainLoaded } from '@/tools/avatar-studio/avatar';
import { SAMPLES, sampleAvatar } from '@/tools/avatar-studio/characters';
import { dressUp } from '@/tools/avatar-studio/dress';
import { NEUTRAL } from '@/tools/avatar-studio/face';
import { MOODS } from '@/tools/avatar-studio/moods';
import { rigOf } from '@/tools/avatar-studio/rig';

const small = () =>
  writeTables([
    { name: 'points', columns: 3, data: Float32Array.of(1, 2, 3, 4, 5, 6) },
    { name: 'bone_name', columns: 1, data: new TextEncoder().encode('Hips\nHead') },
  ]);

describe('模型檔', () => {
  it('寫出去的讀得回來', () => {
    const t = new Tables(small());
    expect([...t.f32('points', 3)]).toEqual([1, 2, 3, 4, 5, 6]);
    expect(t.names('bone_name')).toEqual(['Hips', 'Head']);
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });
  it('不是模型檔、壞掉、缺東西：說得出原因', () => {
    expect(looksLikeBody(new Uint8Array(4))).toBe(false);
    expect(() => new Tables(new Uint8Array(400))).toThrow('這不是 anime-body');
    const bad = small();
    bad[bad.length - 1] = 9;
    expect(() => new Tables(bad)).toThrow('檔案不完整');
    expect(() => new Tables(small().slice(0, 100), true)).toThrow(ModelFileError);
    expect(() => trimBody(new Tables(small()))).toThrow('這個版本');
  });
});

describe('尺寸', () => {
  it('壞掉的資料換回標準，超出範圍的夾住', () => {
    expect(sizesOf(null)).toEqual(plainSizes());
    const s = sizesOf({ height: 999, bust: 'x', eyeTilt: -99 });
    expect(s.height).toBe(SIZE_LIMITS.height[1 + 1]);
    expect(s.bust).toBe(SIZE_LIMITS.bust[0]);
    expect(s.eyeTilt).toBe(SIZE_LIMITS.eyeTilt[1]);
  });
  it('做不出來的組合移到做得出來的範圍裡，標準的不動', () => {
    const s = fitSizes(plainSizes());
    for (const k of SIZE_KEYS) expect(s[k]).toBeCloseTo(plainSizes()[k], 4);
    const odd = fitSizes({ ...plainSizes(), bust: 79.6, waist: 44.8 });
    expect(odd.bust).toBeLessThan(79.6);
  });
  it('角色記得要不要用、多大；舊的檔案沒有這一段就是內建的身體', () => {
    const a = plainAvatar();
    a.loaded = {
      ...plainLoaded(),
      on: true,
      sizes: { ...plainSizes(), height: 170 },
      ownSkin: false,
    };
    expect(avatarOf(JSON.parse(JSON.stringify(a))).loaded).toEqual(a.loaded);
    expect(avatarOf({}).loaded.on).toBe(false);
  });
});

it('出處照作者指定的寫法，下載連結是作者自己的頁面', () => {
  expect(ANIME_BODY.credit).toContain('3Dモデル: anime-body（モデルデータ利用条件 1.0）');
  expect(ANIME_BODY.credit).toContain(ANIME_BODY.page);
  expect(ANIME_BODY.credit).toContain(ANIME_BODY.terms);
  expect(ANIME_BODY.download.startsWith(`${ANIME_BODY.page}/releases/`)).toBe(true);
});
it('還沒載入時用內建的身體做', () => {
  setModelFile(null);
  const a = sampleAvatar('school');
  const w = dressUp({ body: a.body, outfit: a.outfit, anime: plainSizes() }, true);
  expect(w.face).toBeUndefined();
  expect(w.skin.length).toBeGreaterThan(0);
});

const FILE = process.env.ANIME_BODY_FILE ?? '';
describe.runIf(!!FILE && existsSync(FILE))('真的檔案', () => {
  beforeAll(() => setModelFile(trimBody(new Tables(new Uint8Array(readFileSync(FILE))))));
  const fine = (a: ArrayLike<number>) => {
    for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false;
    return true;
  };
  it('標準與最大最小都做得出來，權重加起來是 1', () => {
    for (const k of [0, 1, 2] as const) {
      const sizes = fitSizes(
        sizesOf(Object.fromEntries(SIZE_KEYS.map((s) => [s, SIZE_LIMITS[s][k]]))),
      );
      const b = animeBody(sizes);
      expect(b).not.toBeNull();
      if (!b) return;
      expect(fine(b.body.geo.position) && fine(b.body.geo.normal)).toBe(true);
      const { weights } = b.body.skin;
      for (let i = 0; i < weights.length; i += 400)
        expect(
          (weights[i] ?? 0) + (weights[i + 1] ?? 0) + (weights[i + 2] ?? 0) + (weights[i + 3] ?? 0),
        ).toBeCloseTo(1, 3);
      expect(rigOf(b.figure).m.scale).toBeGreaterThan(0);
    }
  });
  it('每一種表情都有動，點數不變', () => {
    const f = animeBody(plainSizes())?.face;
    if (!f) throw new Error('沒有臉');
    const rest = faceWith(f, NEUTRAL).position;
    for (const m of MOODS.filter((v) => !['calm', 'dazed'].includes(v.id))) {
      const p = faceWith(f, { ...NEUTRAL, ...m.x }).position;
      expect(p.length).toBe(rest.length);
      expect(p.some((v, i) => Math.abs(v - (rest[i] as number)) > 0.02)).toBe(true);
    }
  });
  it('現成的衣服都穿得上去', () => {
    for (const s of SAMPLES.slice(0, 8)) {
      const a = sampleAvatar(s.id);
      const w = dressUp({ body: a.body, outfit: a.outfit, anime: plainSizes() }, true);
      expect(w.face).toBeDefined();
      expect(w.clothes.every((c) => c.parts.every((p) => fine(p.geo.position)))).toBe(true);
    }
  });
});
