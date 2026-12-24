/** 立體冒險者棋子：每一種零件都是一整塊封閉的模型 */
import { describe, expect, it } from 'vitest';
import { openEdges } from '@/core/sdf';
import { type Hero, type MiniSpec, meshOf } from '@/tools/hero-mini/figure';
import { EMBLEMS, ITEMS, SHIELDS } from '@/tools/hero-mini/gear';
import { BEARDS, HAIRS } from '@/tools/hero-mini/head';
import { CELL, samplePiece } from '@/tools/hero-mini/model';
import { POSES } from '@/tools/hero-mini/poses';
import { type Look, rollLook, SAMPLES } from '@/tools/hero-mini/presets';
import { BUILDS, RACES } from '@/tools/hero-mini/races';
import {
  BACKS,
  BELTS,
  BOTTOMS,
  GLOVES,
  HATS,
  SHOES,
  SHOULDERS,
  TOPS,
} from '@/tools/hero-mini/wear';

const plain: Hero = {
  race: 'human',
  form: 'm',
  build: 'normal',
  pose: 'stand',
  hair: 'short',
  beard: 'none',
  hat: 'none',
  top: 'tunic',
  bottom: 'pants',
  shoes: 'boots',
  gloves: 'none',
  shoulders: 'none',
  belt: 'none',
  back: 'none',
  right: 'none',
  left: 'none',
  emblem: 'none',
};
const spec = (hero: Partial<Hero>, more: Partial<MiniSpec> = {}): MiniSpec => ({
  hero: { ...plain, ...hero },
  base: { shape: 'round', ground: 'plain', size: 28, magnet: 0, depth: 2, seed: 5 },
  human: 32,
  ...more,
});
/** 粗的格子就夠看有沒有斷掉、有沒有洞 */
const check = (s: MiniSpec, cell = 0.32) => {
  const m = meshOf(s, cell);
  return { ...m.stats, open: openEdges(m.mesh), mesh: m.mesh };
};
/** 一整批一起看，壞掉的列出是哪一個 */
function sound(list: readonly Partial<Hero>[]) {
  const bad = list.flatMap((h) => {
    let r = check(spec(h));
    /* 粗的格子接不起來的，用匯出時最粗的格子（0.18 mm）再看一次 */
    if (r.pieces !== 1) r = check(spec(h), CELL.draft);
    return r.open || r.pieces !== 1 ? [`${r.pieces} 塊、${r.open} 個洞：${JSON.stringify(h)}`] : [];
  });
  expect(bad.join('\n')).toBe('');
}
/** 不同部位一起換，每一種都至少出現一次；斷掉的會多出一塊 */
const at = <T>(list: readonly T[], i: number): T => list[i % list.length] as T;
const many = (n: number, one: (i: number) => Partial<Hero>) =>
  Array.from({ length: n }, (_, i) => one(i));

describe('每一種零件都是一整塊、沒有洞', () => {
  it('種族、體型、性別', () =>
    sound(
      many(RACES.length * 2, (i) => ({
        race: at(RACES, i),
        form: i < RACES.length ? 'm' : 'f',
        build: at(BUILDS, i),
        right: at(ITEMS, i),
        pose: 'guard',
      })),
    ));
  it('頭髮、鬍子、上衣、褲子、鞋子、背上的', () =>
    sound(
      many(HAIRS.length, (i) => ({
        form: i % 2 ? 'f' : 'm',
        hair: at(HAIRS, i),
        beard: at(BEARDS, i),
        top: at(TOPS, i),
        bottom: at(BOTTOMS, i),
        shoes: at(SHOES, i),
        back: at(BACKS, i),
      })),
    ));
  it('帽子、肩甲、腰帶、手套', () =>
    sound(
      many(HATS.length, (i) => ({
        hat: at(HATS, i),
        shoulders: at(SHOULDERS, i),
        belt: at(BELTS, i),
        gloves: at(GLOVES, i),
      })),
    ));
  it('手上拿的、盾牌的紋章', () =>
    sound(
      many(Math.ceil(ITEMS.length / 2), (i) => ({
        pose: 'guard',
        right: at(ITEMS, i * 2),
        left: at(ITEMS, i * 2 + 1),
      })).concat(
        many(EMBLEMS.length, (i) => ({
          pose: 'guard',
          left: at(SHIELDS, i),
          emblem: at(EMBLEMS, i),
        })),
      ),
    ));
  it('姿勢', () =>
    sound(POSES.map((p) => ({ pose: p.id, right: p.two ? 'great' : 'sword', left: 'dagger' }))));
  it('範例', () => sound(SAMPLES.map((s) => s.hero)));
  it('隨便抽的', () => {
    let look: Look = { hero: { ...plain }, colors: samplePiece(0).colors, ground: 'plain' };
    sound(
      many(16, (i) => {
        look = rollLook((i + 1) * 7919, look);
        return look.hero;
      }),
    );
  });
});
