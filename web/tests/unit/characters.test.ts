import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readCharacters, statOf } from '@/core/characters';
import { charaFrom } from '@/tools/chara-theater/model';
import { pieceFromCharacter } from '@/tools/online-table/ccfolia';
import { pcFrom } from '@/tools/pc-roster/model';

const kept = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => kept.get(k) ?? null,
  setItem: (k: string, v: string) => void kept.set(k, v),
  removeItem: (k: string) => void kept.delete(k),
});
const put = (tool: string, data: unknown) =>
  kept.set(`trpg-toolkit:${tool}`, JSON.stringify({ state: { data }, version: 1 }));

beforeEach(() => {
  kept.clear();
  put('coc-sheet', {
    sheets: [
      {
        info: { name: '林 默', player: '小夏', occupation: '記者', age: '27' },
        stats: { STR: 50, CON: 60 },
        hp: { max: 12 },
        portrait: { assetId: 'p1' },
      },
    ],
  });
  put('height-board', { characters: [{ name: '林默', height: 172.5, imageId: 'h1' }] });
  put('relation-chart', {
    sheets: [{ chars: [{ name: '林・默', color: '#AA3344', avatar: null }, { name: '阿遙' }] }],
  });
});

describe('我的角色', () => {
  it('同一位在好幾個工具裡：合成一位，缺的互相補', () => {
    const all = readCharacters();
    expect(all.map((c) => c.name)).toEqual(['林 默', '阿遙']);
    expect(all[0]).toMatchObject({
      player: '小夏',
      job: '記者',
      age: 27,
      height: 172.5,
      hp: 12,
      color: '#aa3344',
      image: { tool: 'coc-sheet', id: 'p1' },
      from: ['coc-sheet', 'relation-chart', 'height-board'],
    });
    expect(statOf(all[0]!, 'con')).toBe(60);
  });
  it('自己的角色不列；壞掉的存檔跳過；範例角色不算', () => {
    kept.set('trpg-toolkit:token-maker', '{');
    put('character-select', { characters: [{ name: '範例', demo: true, image: 'x' }] });
    put('pc-roster', {
      people: [
        { name: '霧原澪', image: null },
        { name: '小圓', values: {} },
      ],
    });
    expect(readCharacters('coc-sheet').map((c) => c.name)).toEqual(['小圓', '林・默', '阿遙']);
  });
  it('帶進名冊、線上跑團桌、角色檔案劇場', () => {
    const c = readCharacters()[0]!;
    expect(pcFrom(c, null)).toMatchObject({
      name: '林 默',
      job: '記者',
      age: 27,
      height: 172.5,
      edition: '7',
      values: { STR: 50, CON: 60 },
    });
    const old = {
      ...c,
      stats: [
        { label: 'STR', value: 12 },
        { label: 'POW', value: 15 },
      ],
    };
    expect(pcFrom(old, null).edition).toBe('6');
    expect(pieceFromCharacter(c, 'a:1')).toMatchObject({
      image: 'a:1',
      color: '#aa3344',
      stats: [{ name: 'HP', now: 12, max: 12 }],
      params: [
        { name: 'STR', value: '50' },
        { name: 'CON', value: '60' },
      ],
    });
    expect(charaFrom(c, null, 1)).toMatchObject({
      facts: '年齡：27 歲\n身高：172.5 cm\n職業：記者',
      stats: 'STR：50\nCON：60',
    });
  });
});
