/**
 * 狀態：
 * - useDoc：作業（自動儲存 `trpg-toolkit:retro-sign`、復原／重做、專案檔）。
 * - useView：不列入復原的畫面狀態（分頁、匯出的格式、倍率、每秒格數…）。
 * - useSession：這次開頁的東西（畫好了沒、字型的提醒、播放）。
 */
import { create } from 'zustand';
import {
  createPreviewStore,
  createStartScreen,
  createToolStore,
  historyGesture,
} from '@/core/storage';
import { DATA_VERSION, type Doc, newDoc, normalizeDoc, SEED_MAX, TOOL_ID } from './model';

export const useDoc = createToolStore<Doc>(TOOL_ID, newDoc(), {
  version: DATA_VERSION,
  migrate: (persisted) => normalizeDoc(persisted),
});

/** 開頁的範本畫面（第一次造訪、全部重來之後） */
export const startScreen = createStartScreen(useDoc);

/* 存檔可能缺欄位或被改壞：開頁時整理一次（沒有變化時不寫回），清空復原紀錄 */
{
  const now = useDoc.getState().data;
  const tidy = normalizeDoc(now);
  if (JSON.stringify(tidy) !== JSON.stringify(now)) useDoc.getState().replace(tidy);
  useDoc.temporal.getState().clear();
}

export const docNow = (): Doc => useDoc.getState().data;

/** 連續的調整（拉桿、打字）：0.4 秒內的變更併成一步 */
export function tweak(recipe: (d: Doc) => void): void {
  useDoc.getState().update((d) => recipe(d as Doc));
}

/** 一次做完的動作（按鈕、選單、開關）：自己算一步 */
export function step(recipe: (d: Doc) => void): void {
  if (useDoc.inGesture()) {
    tweak(recipe);
    return;
  }
  useDoc.beginGesture();
  try {
    tweak(recipe);
  } finally {
    useDoc.endGesture();
  }
}

/** 文字欄：從進入到離開算一步 */
export const gesture = historyGesture(useDoc);

export function openDoc(d: Doc): void {
  useDoc.beginGesture();
  try {
    useDoc.getState().replace(d);
  } finally {
    useDoc.endGesture();
  }
}

/** 換一個樣子：種子換成別的 */
export const reroll = (): void =>
  step((d) => {
    d.seed = (d.seed + 1 + Math.floor(Math.random() * (SEED_MAX - 1))) % (SEED_MAX + 1);
  });

/* ---------- 不列入復原的畫面狀態 ---------- */

export const TABS = ['sign', 'words', 'wear', 'place'] as const;
export type TabId = (typeof TABS)[number];
export const EXPORT_IDS = ['png', 'times', 'apng', 'webp', 'gif'] as const;
export type ExportId = (typeof EXPORT_IDS)[number];
export const FPS_CHOICES = [10, 12, 15, 20, 24] as const;
export const SCALE_CHOICES = [0.25, 0.5, 0.75, 1, 1.5, 2] as const;

export interface ViewState {
  tab: TabId;
  format: ExportId;
  fps: number;
  plays: number;
  /** 一張圖與動圖各記各的倍率 */
  scale: number;
  motionScale: number;
  quantize: boolean;
}

const VIEW: ViewState = {
  tab: 'sign',
  format: 'png',
  fps: 15,
  plays: 0,
  scale: 1,
  motionScale: 0.5,
  quantize: true,
};

export const useView = createPreviewStore<ViewState>(TOOL_ID, VIEW);

{
  const v = useView.getState().data as Partial<ViewState>;
  const pick = <T>(value: unknown, list: readonly T[], or: T): T =>
    list.includes(value as T) ? (value as T) : or;
  const tidy: ViewState = {
    tab: pick(v.tab, TABS, VIEW.tab),
    format: pick(v.format, EXPORT_IDS, VIEW.format),
    fps: pick<number>(v.fps, FPS_CHOICES, VIEW.fps),
    plays:
      Number.isInteger(v.plays) && (v.plays as number) >= 0 ? Math.min(99, v.plays as number) : 0,
    scale: pick<number>(v.scale, SCALE_CHOICES, VIEW.scale),
    motionScale: pick<number>(v.motionScale, SCALE_CHOICES, VIEW.motionScale),
    quantize: v.quantize !== false,
  };
  if (JSON.stringify(tidy) !== JSON.stringify(v)) useView.getState().replace(tidy);
}

export const viewNow = (): ViewState => useView.getState().data;
export const patchView = (p: Partial<ViewState>): void => useView.getState().patch(p);

/* ---------- 這次開頁 ---------- */

/** 字型的提醒（店名、小字各一份） */
export interface FontNote {
  family: string;
  swapped: { chars: string; stand: string }[];
  lost: string;
  /** 這台電腦沒有這個字型（專案檔是別的電腦存的） */
  absent: boolean;
  failed: boolean;
  /** 霓虹：店名改照哪個字型彎（沒有換時空的） */
  bent: string;
  /** 平頭粗線改照哪個字型寫（空白＝沒有換） */
  redrawn: string;
}

export interface Session {
  /** 100% 的大小（還沒畫好時 null） */
  size: { w: number; h: number } | null;
  /** 正式的圖畫好了，而且就是目前的設定 */
  ready: boolean;
  failed: boolean;
  /** 上一次正式的圖花多久（ms）：畫材質、算光 */
  took: { build: number; frame: number } | null;
  notes: { name: FontNote | null; small: FontNote | null };
  playing: boolean;
  exporting: boolean;
}

export const useSession = create<Session>(() => ({
  size: null,
  ready: false,
  failed: false,
  took: null,
  notes: { name: null, small: null },
  playing: false,
  exporting: false,
}));
