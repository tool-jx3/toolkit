/** 只跟自己的畫面有關的狀態：鏡頭、工具、選到什麼、打開哪個視窗；喜好（立體、聲音…）記在這個瀏覽器 */
import { create } from 'zustand';
import { type Camera, fitCamera } from './board/camera';
import { type EditableName, TOOL_ID } from './model';

export type Mode = 'move' | 'measure' | 'draw' | 'erase' | 'ping' | 'mask' | 'block';
/** 可以在盤面上拖的東西 */
export type ItemTable = 'pieces' | 'areas' | 'covers' | 'notes' | 'cards';
export interface ItemRef {
  table: ItemTable;
  id: string;
}
export type DialogState =
  | { kind: 'edit'; table: EditableName; id: string | null; at?: { x: number; y: number } }
  | { kind: 'map' }
  | { kind: 'deck' }
  | { kind: 'import' }
  | { kind: 'vote' }
  | { kind: 'bell' }
  | { kind: 'invite' }
  | null;

interface BoardUi {
  camera: Camera;
  size: { w: number; h: number };
  mode: Mode;
  picked: ItemRef | null;
  /** 拖曳中、或剛放開還沒等到開房的人回應的位置 */
  moved: Record<string, { x: number; y: number; at: number }>;
  dialog: DialogState;
  pen: { color: string; width: number };
}
export const useBoard = create<BoardUi>(() => ({
  camera: { cx: 12, cy: 8, zoom: 40, tilt: 0, yaw: 0 },
  size: { w: 0, h: 0 },
  mode: 'move',
  picked: null,
  moved: {},
  dialog: null,
  pen: { color: '#e5484d', width: 0.12 },
}));
export const openDialog = (dialog: DialogState): void => useBoard.setState({ dialog });
export const setMode = (mode: Mode): void => useBoard.setState({ mode, picked: null });
export const TILT = 52;
export function fitView(cols: number, rows: number, solid = usePrefs.getState().solid): void {
  const { size } = useBoard.getState();
  if (size.w > 0)
    useBoard.setState({ camera: fitCamera(size, cols, rows, solid ? TILT : 0, solid ? 18 : 0) });
}

export interface Prefs {
  name: string;
  color: string;
  /** 立體 */
  solid: boolean;
  snap: boolean;
  /** 給別人看自己的游標、看別人的游標 */
  cursors: boolean;
  stands: boolean;
  dice3d: boolean;
  sound: boolean;
  /** 最近加入過的房間 */
  recent: { id: string; name: string; at: number }[];
}
const KEY = `trpg-toolkit:${TOOL_ID}`;
const DEFAULTS: Prefs = {
  name: '',
  color: '#3b82c4',
  solid: false,
  snap: true,
  cursors: true,
  stands: true,
  dice3d: true,
  sound: true,
  recent: [],
};
function readPrefs(): Prefs {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
    const out = { ...DEFAULTS };
    for (const k of Object.keys(DEFAULTS) as (keyof Prefs)[])
      if (typeof v[k] === typeof DEFAULTS[k] && v[k] !== null) Object.assign(out, { [k]: v[k] });
    out.name = out.name.slice(0, 20);
    if (!/^#[0-9a-f]{6}$/i.test(out.color)) out.color = DEFAULTS.color;
    out.recent = (Array.isArray(out.recent) ? out.recent : [])
      .filter((r) => typeof r?.id === 'string' && typeof r.name === 'string')
      .slice(0, 8);
    return out;
  } catch {
    return DEFAULTS;
  }
}
export const usePrefs = create<Prefs>(readPrefs);
usePrefs.subscribe((s) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* 記不住就算了 */
  }
});
export const setPrefs = (v: Partial<Prefs>): void => usePrefs.setState(v);
export function remember(id: string, name: string): void {
  const rest = usePrefs.getState().recent.filter((r) => r.id !== id);
  setPrefs({ recent: [{ id, name, at: Date.now() }, ...rest].slice(0, 8) });
}
