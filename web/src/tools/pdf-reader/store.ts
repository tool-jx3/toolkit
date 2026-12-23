/**
 * 狀態：
 * - useSettings：分欄、文字、顯示的設定（存在瀏覽器）。
 * - useReader：這次開頁的 PDF（不存：PDF、每頁單獨的分欄都只在這一頁的記憶體裡）。
 */
import { create } from 'zustand';
import type { ColumnMode } from '@/core/pdf/reading/columns';
import type { Sheet } from '@/core/pdf/reading/runs';
import { asBool, asNumber, asOneOf, asRecord, createToolStore } from '@/core/storage';

export const TOOL_ID = 'pdf-reader';

export const VIEWS = ['page', 'both', 'text'] as const;
export type View = (typeof VIEWS)[number];
export const MODES = ['auto', 'one', 'two'] as const satisfies readonly ColumnMode[];

export const RANGES = {
  split: { min: 30, max: 70, step: 1 },
  margin: { min: 0, max: 15, step: 0.5 },
  pageWidth: { min: 40, max: 100, step: 5 },
  fontSize: { min: 12, max: 24, step: 1 },
} as const;

export interface Settings {
  view: View;
  mode: ColumnMode;
  /** 以下四個是 % */
  split: number;
  top: number;
  bottom: number;
  pageWidth: number;
  /** px */
  fontSize: number;
  dropHeads: boolean;
  joinLines: boolean;
  dropRuby: boolean;
  pageMarks: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  view: 'page',
  mode: 'auto',
  split: 50,
  top: 0,
  bottom: 0,
  pageWidth: 100,
  fontSize: 15,
  dropHeads: true,
  joinLines: true,
  dropRuby: true,
  pageMarks: false,
};

/** 存檔被改壞、缺欄位時補成可以用的 */
export function normalizeSettings(raw: unknown): Settings {
  const r = asRecord(raw);
  const d = DEFAULT_SETTINGS;
  const num = (v: unknown, fallback: number, range: { min: number; max: number }) =>
    asNumber(v, fallback, range.min, range.max);
  return {
    view: asOneOf(r.view, VIEWS, d.view),
    mode: asOneOf(r.mode, MODES, d.mode),
    split: num(r.split, d.split, RANGES.split),
    top: num(r.top, d.top, RANGES.margin),
    bottom: num(r.bottom, d.bottom, RANGES.margin),
    pageWidth: num(r.pageWidth, d.pageWidth, RANGES.pageWidth),
    fontSize: num(r.fontSize, d.fontSize, RANGES.fontSize),
    dropHeads: asBool(r.dropHeads, d.dropHeads),
    joinLines: asBool(r.joinLines, d.joinLines),
    dropRuby: asBool(r.dropRuby, d.dropRuby),
    pageMarks: asBool(r.pageMarks, d.pageMarks),
  };
}

export const useSettings = createToolStore<Settings>(TOOL_ID, DEFAULT_SETTINGS);

{
  const saved = useSettings.getState().data;
  const fixed = normalizeSettings(saved);
  if (JSON.stringify(fixed) !== JSON.stringify({ ...DEFAULT_SETTINGS, ...saved })) {
    useSettings.getState().patch(fixed);
  }
}

/** 單獨改過的頁面：頁碼 → 一欄或兩欄 */
export type Overrides = Readonly<Record<number, 'one' | 'two'>>;

export interface Book {
  /** 引擎裡的編號（畫頁面用） */
  id: string;
  name: string;
  sheets: readonly Sheet[];
}

export interface ReaderState {
  book: Book | null;
  overrides: Overrides;
  /** 開啟中：讀到第幾頁（total 0＝還不知道頁數） */
  loading: { done: number; total: number } | null;
  error: string | null;
}

export const useReader = create<ReaderState>(() => ({
  book: null,
  overrides: {},
  loading: null,
  error: null,
}));

export function setOverride(page: number, mode: 'one' | 'two' | null): void {
  useReader.setState((s) => {
    const { [page]: _, ...rest } = s.overrides;
    return { overrides: mode ? { ...rest, [page]: mode } : rest };
  });
}
