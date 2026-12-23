/**
 * 首頁的工具清單（web/src/home/entries.ts）：從 registry 產生卡片、依群組分段、搜尋、靈感來源。
 */
import { Wrench } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import {
  EXTERNAL,
  type HomeEntry,
  homeEntries,
  inspirations,
  LEGACY,
  matchEntry,
  sections,
} from '@/home/entries';
import { toolIcon } from '@/home/icons';
import { KEYWORDS } from '@/home/keywords';
import { TOOLS } from '@/registry';
import { SUMMARIES } from '@/summaries';

const live = TOOLS.filter((t) => t.status === 'live');

describe('homeEntries', () => {
  it('正式版：列出已上線的工具（連到 tools/<id>/）、還沒上線的舊版工具與其他網站，不列重寫中的', () => {
    const list = homeEntries(SUMMARIES);
    for (const t of live) {
      expect(list).toContainEqual(
        expect.objectContaining({ id: t.id, href: `./tools/${t.id}/`, kind: 'live' }),
      );
    }
    for (const t of TOOLS.filter((t) => t.status === 'next')) {
      expect(list.some((e) => e.id === t.id && e.kind === 'next')).toBe(false);
    }
    expect(list.some((e) => e.id === '_gallery')).toBe(false);
    for (const e of EXTERNAL) expect(list).toContainEqual(e);
    for (const e of LEGACY) {
      expect(list.some((x) => x === e)).toBe(!live.some((t) => t.id === e.id));
    }
    const ids = list.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('開發伺服器：連到原始碼的頁面，也列出重寫中的工具與開發用頁面', () => {
    const list = homeEntries(SUMMARIES, true);
    expect(list).toContainEqual(
      expect.objectContaining({ id: '_gallery', href: './tools/_gallery/', kind: 'next' }),
    );
    for (const t of TOOLS)
      expect(list.some((e) => e.id === t.id && e.kind === t.status)).toBe(true);
  });

  it('舊版工具的新版上線後，自動換成新版（不重複列）', () => {
    for (const e of LEGACY) {
      if (live.some((t) => t.id === e.id)) {
        expect(homeEntries(SUMMARIES).filter((x) => x.id === e.id)).toEqual([
          expect.objectContaining({ kind: 'live' }),
        ]);
      }
    }
  });

  it('每個工具都有一句說明，也沒有多的', () => {
    expect(Object.keys(SUMMARIES).sort()).toEqual(TOOLS.map((t) => t.id).sort());
    for (const [id, text] of Object.entries(SUMMARIES)) expect(text.trim(), id).not.toBe('');
  });

  it('每個工具都有搜尋用的同義詞，也沒有多的（新增工具時記得在 home/keywords.ts 加上）', () => {
    const known = new Set([...TOOLS, ...LEGACY, ...EXTERNAL].map((e) => e.id));
    for (const t of TOOLS.filter((t) => t.status === 'live'))
      expect(KEYWORDS[t.id]?.trim(), t.id).toBeTruthy();
    for (const id of Object.keys(KEYWORDS)) expect(known.has(id), id).toBe(true);
  });

  it('每個工具都有自己的圖示（新增工具時記得在 home/icons.tsx 加上）', () => {
    for (const e of homeEntries(SUMMARIES, true)) expect(toolIcon(e.id), e.id).not.toBe(Wrench);
  });
});

const entry = (over: Partial<HomeEntry>): HomeEntry => ({
  id: 'x',
  name: '名稱',
  summary: '說明',
  href: './tools/x/',
  group: 'G1',
  kind: 'live',
  ...over,
});

describe('sections', () => {
  it('依 registry 的 GROUPS 順序分段（G11、G12 在 G6 後面、開發用與其他網站放最後），沒有工具的群組不列', () => {
    const list = [
      entry({ id: 'a', group: 'G10' }),
      entry({ id: 'b', group: 'dev' }),
      entry({ id: 'c', group: null, kind: 'external' }),
      entry({ id: 'd', group: 'G2' }),
      entry({ id: 'e', group: 'G9' }),
      entry({ id: 'f', group: 'G2' }),
      entry({ id: 'g', group: 'G7' }),
      entry({ id: 'h', group: 'G11' }),
    ];
    expect(sections(list).map((s) => [s.group, s.title, s.entries.map((e) => e.id)])).toEqual([
      ['G2', '轉場與動態', ['d', 'f']],
      ['G11', '謎題與機關', ['h']],
      ['G7', '介紹圖與宣傳', ['g']],
      ['G9', '跑團輔助', ['e']],
      ['G10', '地圖與網格', ['a']],
      ['dev', '開發用', ['b']],
      [null, '其他網站', ['c']],
    ]);
  });

  it('正式版的分段涵蓋每一張卡片', () => {
    const list = homeEntries(SUMMARIES);
    expect(sections(list).flatMap((s) => s.entries)).toHaveLength(list.length);
  });
});

describe('matchEntry', () => {
  const e = entry({
    name: '狀態條產生器',
    summary: '把 CCFOLIA 角色的 HP 顯示在 OBS 上',
    group: 'G4',
  });

  it('空白分開的每個詞都要出現（名稱、說明或群組名稱）', () => {
    expect(matchEntry(e, '')).toBe(true);
    expect(matchEntry(e, '  ')).toBe(true);
    expect(matchEntry(e, '狀態')).toBe(true);
    expect(matchEntry(e, '狀態 hp')).toBe(true);
    expect(matchEntry(e, '狀態 立繪')).toBe(false);
    expect(matchEntry(e, '疊加')).toBe(true);
  });

  it('不分大小寫與全形、半形', () => {
    expect(matchEntry(e, 'ccfolia')).toBe(true);
    expect(matchEntry(e, 'ＯＢＳ')).toBe(true);
    expect(matchEntry(e, 'Hp')).toBe(true);
  });

  it('其他網站的工具可以用「其他網站」找到', () => {
    expect(matchEntry(entry({ group: null, kind: 'external' }), '其他網站')).toBe(true);
  });
});

describe('同義詞', () => {
  const list = homeEntries(SUMMARIES);
  const find = (q: string) => list.filter((e) => matchEntry(e, q, KEYWORDS[e.id])).map((e) => e.id);

  it('只出現在同義詞裡的詞也找得到，可以和名稱混著打', () => {
    const e = entry({ name: '圓形棋子' });
    expect(matchEntry(e, 'token')).toBe(false);
    expect(matchEntry(e, 'TOKEN', 'token 頭像')).toBe(true);
    expect(matchEntry(e, '圓形 頭像', 'token 頭像')).toBe(true);
    expect(matchEntry(e, '方形 頭像', 'token 頭像')).toBe(false);
  });

  it.each([
    ['大頭貼', 'token-maker'],
    ['token', 'token-maker'],
    ['血條', 'status-bar'],
    ['抽籤', 'spin-wheel'],
    ['密室', 'lock-maker'],
    ['克蘇魯', 'coc-sheet'],
    ['聊天紀錄', 'log-converter'],
  ])('搜尋「%s」找得到 %s', (q, id) => {
    expect(find(q)).toContain(id);
  });
});

describe('inspirations', () => {
  it('依工具順序，名稱相同的只列一次；原創工具不列', () => {
    const k = { name: 'くま。', url: 'https://example.com/k' };
    const list = [
      entry({ id: 'a', inspiration: k }),
      entry({ id: 'b' }),
      entry({ id: 'c', inspiration: { name: '出處不明' } }),
      entry({ id: 'd', inspiration: k }),
    ];
    expect(inspirations(list)).toEqual([k, { name: '出處不明' }]);
  });

  it('正式版列出每個已上線工具的靈感來源', () => {
    const names = inspirations(homeEntries(SUMMARIES)).map((i) => i.name);
    for (const t of live) if (t.inspiration) expect(names).toContain(t.inspiration.name);
  });
});
