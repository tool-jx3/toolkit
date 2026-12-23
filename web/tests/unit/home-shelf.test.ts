// @vitest-environment jsdom
/** 首頁記在瀏覽器裡的東西：最近用過、釘選、分類的展開與收合（2026-12-23） */
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { recentTools, rememberTool } from '@/core/recent';
import { useOpenGroups, usePins } from '@/home/shelf';

beforeEach(() => localStorage.clear());

describe('最近用過', () => {
  it('最近的在前面、不重複、只留 12 個', () => {
    for (let i = 0; i < 15; i++) rememberTool(`t${i}`);
    rememberTool('t10');
    expect(recentTools().slice(0, 3)).toEqual(['t10', 't14', 't13']);
    expect(recentTools()).toHaveLength(12);
  });

  it('內容壞掉時當作沒有', () => {
    localStorage.setItem('trpg-toolkit:recent', '{"a":1}');
    expect(recentTools()).toEqual([]);
    localStorage.setItem('trpg-toolkit:recent', '{');
    expect(recentTools()).toEqual([]);
  });
});

it('釘選：照順序記住，再按一次取消', () => {
  const { result } = renderHook(() => usePins());
  act(() => result.current.toggle('b'));
  act(() => result.current.toggle('a'));
  expect(result.current.ids).toEqual(['b', 'a']);
  act(() => result.current.toggle('b'));
  expect(renderHook(() => usePins()).result.current.ids).toEqual(['a']);
});

describe('分類的展開與收合', () => {
  const width = (phone: boolean) =>
    vi.stubGlobal('matchMedia', () => ({ matches: phone }) as MediaQueryList);

  it('桌面預設展開、手機預設收合；選過的記住', () => {
    width(false);
    expect(renderHook(() => useOpenGroups()).result.current.isOpen('G1')).toBe(true);
    width(true);
    const { result } = renderHook(() => useOpenGroups());
    expect(result.current.isOpen('G1')).toBe(false);
    act(() => result.current.set(['G1'], true));
    expect(result.current.isOpen('G1')).toBe(true);
    const again = renderHook(() => useOpenGroups()).result.current;
    expect(again.isOpen('G1')).toBe(true);
    expect(again.isOpen('G2')).toBe(false);
    vi.unstubAllGlobals();
  });
});
