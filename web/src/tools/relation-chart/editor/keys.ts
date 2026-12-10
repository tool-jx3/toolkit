/**
 * 鍵盤操作（規格 1.13）。說明表交給共用外框（按 ? 打開）；實際處理在 handleKeyDown（有些按鍵要看狀態才攔）。
 */
import { isEditableTarget, isFormControlTarget, type Shortcut } from '@/ui';
import { clampToCanvas, sheetCtx } from '../engine/geom';
import type { Sheet } from '../model/types';
import { deleteChars, endLink } from '../state/actions';
import { activeSheet, setUi, updateProject, useProject, useUi } from '../state/store';
import { S } from '../strings';
import { saveProjectFile } from './files';
import { setReadonly } from './readonly';
import { redo, undo } from './undo';
import { fitView, zoomBy } from './view';

const K = S.keys;

export const SHORTCUT_HELP: Shortcut[] = [
  { keys: 'mod+z', label: K.undo, group: K.edit },
  { keys: ['shift+mod+z', 'mod+y'], label: K.redo, group: K.edit },
  { keys: ['delete', 'backspace'], label: K.del, group: K.edit },
  { keys: 'mod+a', label: K.selectAll, group: K.edit },
  { keys: ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'], label: K.nudge, group: K.edit },
  { keys: 'escape', label: K.esc, group: K.edit },
  { keys: 'mod+s', label: K.save, group: K.file },
  { keys: ['+', '='], label: K.zoomIn, group: K.view },
  { keys: '-', label: K.zoomOut, group: K.view },
  { keys: '0', label: K.fit, group: K.view },
];

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const inDialog = (t: EventTarget | null) =>
  t instanceof Element &&
  !!t.closest('[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"]');
const dialogOpen = () =>
  !!useUi.getState().dialog || !!document.querySelector('[role="dialog"],[role="alertdialog"]');

/** 方向鍵連按：和上一下相隔這麼久以內（按鍵的時間，毫秒）算一步 */
export const NUDGE_MERGE_MS = 500;

/**
 * 連續方向鍵算一步：和上一下相隔 0.5 秒以內（看按鍵的時間，鍵盤事件的 timeStamp）、選取相同、中間沒有別的變更就併成一步
 * （共用 store 的 repeatStep：第一下就記好一步，還沒停就按復原、重做時退的就是這一串，D84；復原、重做之後的按鍵另算一串）。
 * 2026-12-09 以前停 0.5 秒才記（計時器）：重畫慢時按鍵處理得晚，計時器先跑就一下變成一步。
 */
export function nudge(dx: number, dy: number, at = performance.now()): void {
  const ids = useUi.getState().sel;
  if (!ids.length) return;
  const sel = new Set(ids);
  useProject.repeatStep(
    () =>
      updateProject((p) => {
        const s = p.sheets[Math.min(p.sheets.length - 1, Math.max(0, p.active))] as Sheet;
        const ctx = sheetCtx(s);
        for (const c of s.chars) {
          if (!sel.has(c.id)) continue;
          c.x += dx;
          c.y += dy;
          clampToCanvas(ctx, c);
        }
      }),
    { at, ms: NUDGE_MERGE_MS, key: ids.join(',') },
  );
}

/** Esc：結束建立關係 → 退出唯讀瀏覽 → 關掉編輯面板 → 取消聚焦 → 結束交換位置、檔案庫的模式 → 取消選取 */
function escapeChain(): boolean {
  const u = useUi.getState();
  if (u.link) endLink();
  else if (u.readonly) setReadonly(false);
  else if (u.panel) setUi({ panel: null });
  else if (u.focus || u.hover) setUi({ focus: null, hover: null });
  else if (u.swap) setUi({ swap: null });
  else if (u.libMode || u.libLabelPick)
    setUi({ libMode: null, libEdit: null, libLabelPick: false });
  else if (u.sel.length) setUi({ sel: [] });
  else return false;
  return true;
}

export function handleKeyDown(e: KeyboardEvent): void {
  if (e.defaultPrevented || e.isComposing) return;
  const t = e.target;
  const mod = e.ctrlKey || e.metaKey;
  /* Ctrl＋S 在輸入欄裡也可以 */
  if (mod && !e.altKey && e.code === 'KeyS' && !inDialog(t)) {
    e.preventDefault();
    void saveProjectFile();
    return;
  }
  if (inDialog(t) || dialogOpen()) return;
  if (e.key === 'Escape') {
    if (isEditableTarget(t)) return;
    if (escapeChain()) e.preventDefault();
    return;
  }
  if (isEditableTarget(t)) return;
  /* 唯讀瀏覽：只留存檔（上面）、Esc 與縮放 */
  const ro = useUi.getState().readonly;
  if (mod) {
    if (e.altKey || ro) return;
    if (e.code === 'KeyZ') {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    } else if (e.code === 'KeyY') {
      e.preventDefault();
      redo();
    } else if (e.code === 'KeyA') {
      e.preventDefault();
      setUi({ sel: activeSheet().chars.map((c) => c.id), panel: null });
    }
    return;
  }
  if (e.altKey || isFormControlTarget(t)) return;
  if (ro && (e.key === 'Delete' || e.key === 'Backspace' || ARROWS[e.key])) return;
  if (e.key === 'Delete' || e.key === 'Backspace') {
    const sel = useUi.getState().sel;
    if (!sel.length) return;
    e.preventDefault();
    deleteChars(sel);
    setUi({ sel: [] });
    return;
  }
  const arrow = ARROWS[e.key];
  if (arrow) {
    if (!useUi.getState().sel.length) return;
    e.preventDefault();
    const k = e.shiftKey ? 10 : 1;
    /* 連按看按鍵的時間（timeStamp），不是處理的時間 */
    nudge(arrow[0] * k, arrow[1] * k, e.timeStamp);
    return;
  }
  if (e.key === '+' || e.key === '=') {
    e.preventDefault();
    zoomBy(1.25);
  } else if (e.key === '-') {
    e.preventDefault();
    zoomBy(1 / 1.25);
  } else if (e.key === '0') {
    e.preventDefault();
    fitView();
  }
}
