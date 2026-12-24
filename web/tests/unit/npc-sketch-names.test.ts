/** NPC 速寫的名字：資料下載好就用完整的，還沒好、選小名單時用原本的 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createRandom } from '@/core/timeline/random';
import { ERAS, GENDERS, initialDoc, normalize, rollNpc } from '@/tools/npc-names/npc-sketch/model';
import {
  ERA_NAMES,
  loadNames,
  nameSetLabel,
  nameSetOf,
  pickName,
} from '@/tools/npc-names/npc-sketch/names';

describe('NPC 速寫的名字', () => {
  const before = initialDoc().now;
  const early = pickName('tw-now', 'modern', 'male', createRandom('x'));
  beforeAll(async () => {
    await Promise.all(ERAS.flatMap((era) => ERA_NAMES[era].map(loadNames)));
  });
  it('資料還沒下載好也有名字；範例的人不會因為下載好了就變', () => {
    expect(early).toMatch(/^\p{sc=Han}{3}$/u);
    expect(initialDoc().now).toEqual(before);
  });
  it('每個年代的每一種名字都抽得到，說明不重複', () => {
    for (const era of ERAS) {
      const sets = ERA_NAMES[era];
      expect(new Set(sets.map((s) => nameSetLabel(s, era))).size).toBe(sets.length);
      for (const set of sets)
        for (const gender of GENDERS) {
          const names = Array.from({ length: 30 }, (_, i) =>
            pickName(set, era, gender, createRandom(`${i}`)),
          );
          expect(new Set(names).size).toBeGreaterThan(12);
          expect(names.every((n) => n.trim() && n.length <= 40)).toBe(true);
        }
    }
    expect(pickName('fantasy-elf', 'fantasy', 'female', createRandom('1'))).toMatch(
      /^[A-Z][a-z]+ /,
    );
  });
  it('換了年代、選的不適用時用那個年代的第一個；舊的存檔照預設', () => {
    expect(nameSetOf('fantasy-elf', 'modern')).toBe('tw-now');
    expect(nameSetOf('tw-now', 'twenties')).toBe('short');
    expect(normalize({ era: 'fantasy' }).names).toBe('tw-now');
    expect(rollNpc('modern', 'male', 's', undefined, 'jp-modern').name).toMatch(/\S \S/);
  });
});
