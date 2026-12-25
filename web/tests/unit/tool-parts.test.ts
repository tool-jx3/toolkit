// @vitest-environment jsdom
/** 合併的工具：網址對到部分、舊 id 換成新的、共通的設定只帶改過的 */
import { describe, expect, it } from 'vitest';
import { linkParts, partFromUrl, rememberPart } from '@/core/parts';
import { currentIds, getTool, hrefToToolId, TOOLS } from '@/registry';

describe('registry 的 parts', () => {
  it('第一個部分就是工具自己；部分的 id 不重複，也不再是另一個工具', () => {
    const merged = TOOLS.filter((t) => t.parts);
    expect(merged.length).toBeGreaterThan(0);
    const ids = merged.flatMap((t) => (t.parts ?? []).map((p) => p.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of merged) {
      expect(t.parts?.[0]?.id).toBe(t.id);
      for (const p of t.parts ?? []) expect(getTool(p.id)).toBe(t);
    }
    const own = new Set(merged.map((t) => t.id));
    for (const id of ids) if (!own.has(id)) expect(TOOLS.some((t) => t.id === id)).toBe(false);
  });
  it('舊 id 換成合併後的，重複的只留一個，順序不變', () => {
    expect(currentIds(['toy-box', 'any-dice', 'coc-npc', 'dice-odds'])).toEqual([
      'magic-wand',
      'coc-dice',
      'coc-npc',
    ]);
    expect(hrefToToolId('range-ruler')).toContain('grid-maker/#range-ruler');
  });
});

describe('partFromUrl', () => {
  const tool = { id: 'grid-maker', parts: getTool('grid-maker')?.parts };
  it('網址寫的 → 上次看的 → 第一個', () => {
    localStorage.clear();
    expect(partFromUrl(tool, '')).toBe('grid-maker');
    expect(partFromUrl(tool, '#area-marker')).toBe('area-marker');
    rememberPart('grid-maker', 'range-ruler');
    expect(partFromUrl(tool, '')).toBe('range-ruler');
    expect(partFromUrl(tool, '#nope')).toBe('range-ruler');
    rememberPart('grid-maker', '以前有、現在沒有');
    expect(partFromUrl(tool, '')).toBe('grid-maker');
  });
});

describe('linkParts', () => {
  interface S {
    size: number;
    name: string;
  }
  const setup = () => {
    const data: Record<string, Partial<S>> = {
      a: { size: 10, name: '甲' },
      b: { size: 20, name: '乙' },
      c: { size: 30 },
    };
    const writes: string[] = [];
    const link =
      (id: string, max = 1000) =>
      async () => ({
        read: () => data[id] ?? {},
        write: (c: Partial<S>) => {
          writes.push(`${id}:${Object.keys(c).join()}`);
          const d = data[id] as Partial<S>;
          if (c.size !== undefined) d.size = Math.min(max, c.size);
          if (c.name !== undefined && 'name' in d) d.name = c.name;
        },
      });
    return { data, writes, links: linkParts<S>({ a: link('a'), b: link('b', 50), c: link('c') }) };
  };
  it('沒有改過就不寫', async () => {
    const { data, writes, links } = setup();
    await links.enter('a');
    await links.carry('a', 'b');
    await links.carry('b', 'a');
    expect(writes).toEqual([]);
    expect(data.b).toEqual({ size: 20, name: '乙' });
  });
  it('只帶改過的欄位；經過別的部分也帶得到', async () => {
    const { data, links } = setup();
    await links.enter('a');
    (data.a as S).size = 100;
    await links.carry('a', 'b');
    expect(data.b).toEqual({ size: 50, name: '乙' });
    /* 夾過的值不算在那邊改過 */
    await links.carry('b', 'c');
    expect(data.c).toEqual({ size: 100 });
    await links.carry('c', 'a');
    expect(data.a).toEqual({ size: 100, name: '甲' });
  });
  it('同一個值不寫第二次；後面改的蓋過前面的', async () => {
    const { data, writes, links } = setup();
    await links.enter('a');
    (data.a as S).size = 100;
    await links.carry('a', 'b');
    await links.carry('b', 'a');
    await links.carry('a', 'b');
    expect(writes).toEqual(['b:size']);
    (data.b as S).name = '丙';
    await links.carry('b', 'a');
    expect(data.a).toEqual({ size: 100, name: '丙' });
  });
});
