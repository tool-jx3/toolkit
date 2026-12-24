/** 首頁記在這個瀏覽器裡的東西：釘選的工具、分類的展開與收合。讀寫失敗時只在這次開啟有效。 */
import { useState } from 'react';
import { currentIds } from '@/registry';

const PINS = 'trpg-toolkit:home-pins';
const GROUPS_OPEN = 'trpg-toolkit:home-groups';

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 記不住就算了 */
  }
}

export interface Pins {
  /** 照釘選的順序 */
  ids: readonly string[];
  toggle: (id: string) => void;
}

export function usePins(): Pins {
  const [ids, setIds] = useState<readonly string[]>(() => {
    const v = read(PINS);
    return Array.isArray(v) ? currentIds(v.filter((x) => typeof x === 'string')) : [];
  });
  return {
    ids,
    toggle: (id) => {
      const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
      setIds(next);
      write(PINS, next);
    },
  };
}

/** 窄畫面（手機）預設收合：一百多張卡片直排要滑幾十個畫面 */
const openByDefault = (): boolean => !window.matchMedia?.('(max-width: 639px)').matches;

export interface OpenGroups {
  isOpen: (group: string) => boolean;
  set: (groups: readonly string[], open: boolean) => void;
}

export function useOpenGroups(): OpenGroups {
  const [fallback] = useState(openByDefault);
  const [chosen, setChosen] = useState<Readonly<Record<string, boolean>>>(() => {
    const v = read(GROUPS_OPEN);
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === 'boolean'));
  });
  return {
    isOpen: (group) => (Object.hasOwn(chosen, group) ? !!chosen[group] : fallback),
    set: (groups, open) => {
      const next = { ...chosen, ...Object.fromEntries(groups.map((g) => [g, open])) };
      setChosen(next);
      write(GROUPS_OPEN, next);
    },
  };
}
