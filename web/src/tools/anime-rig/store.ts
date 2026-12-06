/**
 * 狀態：
 * - `useEdit`：這個模型的調整（參數、表情預設、背景、錨點位移、圖層設定），有復原／重做（最多 150 步），不自動存
 *   （「儲存調整」才存，依模型指紋分開；規格 F76、D5）。
 * - `useAuto`：自動動作的開關（存進模型的設定，但不列入復原；攝影機、麥克風不存）。
 * - `usePrefs`：每個瀏覽器一份的偏好設定（追蹤的靈敏度、匯出、收合的區塊、校正），自動存（第一次開啟時搬舊版的 anime25d.prefs）。
 * - `useSession`：畫面的狀態（模型資訊、讀入中、訊息、暫停、錨點編輯、錄影、攝影機…），不存。
 */
import { create } from 'zustand';
import { createPreviewStore, createToolStore } from '@/core/storage';
import type { LimbFault } from './arms';
import { defaultExtras, type ExpressionLayers, type Extras } from './expression';
import {
  type AnchorOffsets,
  AUTO_DEFAULTS,
  type AutoState,
  type BackgroundId,
  defaultParams,
  defaultPrefs,
  normalizePrefs,
  type Params,
  type Prefs,
  type PresetId,
  TOOL_ID,
} from './params';
import type { PartGroup, PartPhys, Side } from './rigger';
import type { RigWarning } from './rigText';
import type { LayerSetting, SeeThroughSetting } from './runtime';
import type { DepthIssue } from './seeThrough';

/* ---------- 模型的調整（復原／重做） ---------- */

export interface EditState {
  params: Params;
  preset: PresetId | null;
  background: BackgroundId;
  anchors: AnchorOffsets;
  /** 繪製順序（第一個在最後面） */
  layers: LayerSetting[];
  /** see-through 的深度（深度 PSD／.psd.json 讀進來的值與開關、強度；規格 1.15）；沒有時 null */
  seeThrough: SeeThroughSetting | null;
  /** still2rig-psd 的表情圖層的強度與「手放在身前」（規格 1.16）；沒有那些圖層時全部 0、不寫進設定 */
  extra: Extras;
}

export const initialEdit = (): EditState => ({
  params: defaultParams(),
  preset: null,
  background: 'checker',
  anchors: {},
  layers: [],
  seeThrough: null,
  extra: defaultExtras(),
});

export const useEdit = createToolStore<EditState>(TOOL_ID, initialEdit(), {
  persist: false,
  historyLimit: 150,
  coalesceMs: 0,
});

/** 一步復原的修改 */
export function edit(recipe: (d: EditState) => void): void {
  useEdit.getState().update(recipe);
}

/* ---------- 自動動作 ---------- */

export interface AutoStore extends AutoState {
  cam: boolean;
  mic: boolean;
  /** 姿勢待機（規格 F112；有分開的手臂的模型預設開，其他預設關） */
  act: boolean;
}

export const useAuto = create<AutoStore>(() => ({
  ...AUTO_DEFAULTS,
  cam: false,
  mic: false,
  act: false,
}));

/* ---------- 偏好設定 ---------- */

export const LEGACY_PREFS_KEY = 'anime25d.prefs';
export const PREFS_KEY = `trpg-toolkit:${TOOL_ID}:preview`;

/** 新版還沒有偏好設定、舊版有時，搬過來（規格 F85；舊的不刪） */
export function migrateLegacyPrefs(storage: Storage | null = safeLocalStorage()): boolean {
  if (!storage) return false;
  try {
    if (storage.getItem(PREFS_KEY) !== null) return false;
    const raw = storage.getItem(LEGACY_PREFS_KEY);
    if (!raw) return false;
    const prefs = normalizePrefs(JSON.parse(raw));
    storage.setItem(PREFS_KEY, JSON.stringify({ state: { data: prefs }, version: 1 }));
    return true;
  } catch {
    return false;
  }
}

function safeLocalStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

migrateLegacyPrefs();

export const usePrefs = createPreviewStore<Prefs>(TOOL_ID, defaultPrefs());

export function setPrefs(partial: Partial<Prefs>): void {
  usePrefs.getState().patch(partial);
}

/* ---------- 畫面的狀態 ---------- */

/** 圖層清單用的部件資訊 */
export interface LayerInfo {
  id: string;
  name: string;
  source: string;
  bn: string;
  side: Side | null;
  group: PartGroup;
  phys: PartPhys | null;
  strands: number;
  synthetic: boolean;
  unknown: boolean;
  /** 沒有表情的眼或嘴圖層時照舊一直顯示（照未分類跟著頭部或身體）的眼淚、汗、生氣符號：部位名（規格 D17） */
  plain?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 縮圖（data URL，最長 64 px） */
  thumb: string;
  defaultOpacity: number;
  /** 部位表的深度（綁定時的深度；see-through 的深度另外混合，規格 3.7） */
  defaultDepth: number;
  /** 來自第幾個圖像圖層（深度 PSD 的對應；內建差分 -1） */
  src: number;
}

export interface ModelInfo {
  id: string;
  name: string;
  width: number;
  height: number;
  layers: LayerInfo[];
  warnings: RigWarning[];
  noise: { noisy: number; layers: number } | null;
  hasTopwear: boolean;
  /** 眼睛的錨點（錨點編輯的閉眼位置用） */
  eyes: { L: boolean; R: boolean };
  /** 名稱已經分好左右的部件數（規格 F99） */
  presplit: number;
  /** still2rig-psd 的表情圖層與「手放在身前」（規格 1.16） */
  expr: ExpressionLayers;
  /** 量得到肩膀、會轉的一般手臂（arm_right／arm_left）數（規格 F111） */
  arms: number;
  /** 分開的手臂量肩膀的結果（診斷用，規格 F115） */
  limbs: LimbReport;
}

/** 分開的手臂：找不到肩膀的部件、有「手放在身前」的圖的邊 */
export interface LimbReport {
  faults: { name: string; bn: string; side: Side | null; fault: LimbFault }[];
  /** 量得到的「手放在身前」的圖在哪一邊（畫面上） */
  frontSides: Side[];
  /** 量得到的一般手臂在哪一邊 */
  hangSides: Side[];
}

/** 這次讀的深度檔和彩色 PSD 的對應結果（畫面顯示用，不存） */
export interface DepthReport {
  file: string;
  matched: number;
  total: number;
  issues: DepthIssue[];
  /** 深度 PSD 讀不了的原因 */
  error: string | null;
}

export type StatusTone = 'info' | 'success' | 'warning' | 'danger';
export type DeviceState = 'off' | 'loading' | 'on';

export interface SessionState {
  model: ModelInfo | null;
  /** 讀入中的進度訊息 */
  loading: string | null;
  status: { text: string; tone: StatusTone; id: number } | null;
  paused: boolean;
  anchorMode: boolean;
  /** 錄影中 */
  recording: { t: number; total: number } | null;
  pngBusy: boolean;
  /** 上次儲存（或讀入）時的設定（比對是否有未儲存的變更） */
  savedSnapshot: string | null;
  cam: DeviceState;
  mic: DeviceState;
  /** 攝影機有臉的追蹤值 */
  camLive: boolean;
  calibrating: boolean;
  /** 預覽標出範圍的圖層 */
  highlight: string | null;
  fps: number;
  /** 麥克風輸入（0～1） */
  micRaw: number;
  search: string;
  /** 「要先下載臉部追蹤模型」 */
  needFaceModel: boolean;
  /** 最近一次讀的深度檔（換模型時清掉） */
  depthReport: DepthReport | null;
  /** 正在讀深度檔 */
  depthBusy: boolean;
}

export const useSession = create<SessionState>(() => ({
  model: null,
  loading: null,
  status: null,
  paused: false,
  anchorMode: false,
  recording: null,
  pngBusy: false,
  savedSnapshot: null,
  cam: 'off',
  mic: 'off',
  camLive: false,
  calibrating: false,
  highlight: null,
  fps: 0,
  micRaw: 0,
  search: '',
  needFaceModel: false,
  depthReport: null,
  depthBusy: false,
}));

let statusId = 0;

/** 狀態訊息（一般訊息 6 秒後淡出，錯誤保留；規格 F92） */
export function setStatus(text: string, tone: StatusTone = 'info'): void {
  useSession.setState({ status: { text, tone, id: ++statusId } });
}
