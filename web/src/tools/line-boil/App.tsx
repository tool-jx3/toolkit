/**
 * 線條抖動產生器（line-boil）：插圖或文字的圖做成手繪動畫的線條抖動（規格 docs/refactor/specs/line-boil.md）。
 */
import { Redo2, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { useSaveStatus, useUndoRedo } from '@/core/storage';
import {
  type ExportPanelHandle,
  IconButton,
  ProjectMenu,
  playbackShortcuts,
  type Shortcut,
  ToolShell,
  withShortcut,
} from '@/ui';
import {
  nudgeBrush,
  openProject,
  projectData,
  projectFiles,
  rerollSeed,
  resetAll,
} from './actions';
import { BRUSH_RANGE, frameAt } from './model';
import { SettingsPanel, Usage } from './Panels';
import { PreviewColumn, playbackControls } from './Preview';
import { boiler, startRuntime, useWork, workImageNow } from './runtime';
import {
  collectGarbage,
  DATA_VERSION,
  prefsNow,
  setPrefs,
  settingsNow,
  TOOL_ID,
  useSettings,
} from './store';
import { S } from './strings';

/** 暫停並移到上一張／下一張 */
function stepFrame(delta: number) {
  const pb = playbackControls.current;
  if (!pb) return;
  const p = settingsNow().params;
  const i = frameAt(pb.clock.time, p);
  const next = (i + delta + p.frames) % p.frames;
  pb.pause();
  pb.onTimeChange(next / p.fps);
}

declare global {
  interface Window {
    __lineBoil?: unknown;
  }
}

/** 測試與對等驗證用的入口（讀狀態、拿畫好的張） */
function useTestHook() {
  useEffect(() => {
    /** FNV-1a（32 位元）的十六進位 */
    const fnv = (d: ArrayLike<number>) => {
      let h = 0x811c9dc5;
      for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 0x01000193);
      return (h >>> 0).toString(16).padStart(8, '0');
    };
    const done = () => boiler.complete();
    window.__lineBoil = {
      settings: () => settingsNow(),
      prefs: () => prefsNow(),
      /** 作業圖的大小（不含像素） */
      work: () => {
        const w = workImageNow();
        if (!w) return null;
        const { rgba: _rgba, ...geometry } = w;
        return geometry;
      },
      /** 作業圖的像素（陣列；對等驗證用，很大） */
      workRgba: () => {
        const w = workImageNow();
        return w ? Array.from(w.rgba) : null;
      },
      status: () => ({ work: useWork.getState().status, boiler: boiler.status }),
      /** 目前的內容全部畫好時回傳每一張的 RGBA（陣列；很大） */
      frames: async () => (await done()).map((f) => Array.from(f.rgba)),
      /** 每一張的雜湊 */
      frameHashes: async () => (await done()).map((f) => fnv(f.rgba)),
      /** 第 i 張與第 j 張的平均差（每個通道） */
      frameDiff: async (i: number, j: number) => {
        const f = await done();
        const a = f[i].rgba;
        const b = f[j].rgba;
        let sum = 0;
        for (let k = 0; k < a.length; k++) sum += Math.abs(a[k] - b[k]);
        return sum / a.length;
      },
      /** 第 i 張 (x, y) 的 RGBA */
      framePixel: async (i: number, x: number, y: number) => {
        const f = (await done())[i];
        const o = (y * f.width + x) * 4;
        return Array.from(f.rgba.subarray(o, o + 4));
      },
      mask: () => {
        const m = useWork.getState().mask;
        return m ? Array.from(m) : null;
      },
      maskHash: () => {
        const m = useWork.getState().mask;
        return m ? fnv(m) : null;
      },
      maskAt: (i: number) => useWork.getState().mask?.[i] ?? 0,
    };
  }, []);
}

export function App() {
  const savedAt = useSaveStatus(TOOL_ID);
  const { undo, redo, canUndo, canRedo } = useUndoRedo(useSettings);
  const exportRef = useRef<ExportPanelHandle>(null);

  useTestHook();
  useEffect(() => {
    const stop = startRuntime();
    void collectGarbage({ onOpen: true });
    return stop;
  }, []);

  const shortcuts = useMemo<Shortcut[]>(
    () => [
      ...playbackShortcuts({
        toggle: () => playbackControls.current?.toggle(),
        rewind: () => {
          playbackControls.current?.pause();
          playbackControls.current?.onTimeChange(0);
        },
        group: S.keys.playback,
      }),
      { keys: ',', label: S.keys.prev, group: S.keys.playback, handler: () => stepFrame(-1) },
      { keys: '.', label: S.keys.next, group: S.keys.playback, handler: () => stepFrame(1) },
      {
        keys: 'o',
        label: S.keys.onion,
        group: S.keys.view,
        handler: () => setPrefs({ onion: !prefsNow().onion }),
      },
      {
        keys: 'b',
        label: S.keys.toggleBrush,
        group: S.keys.brush,
        handler: () => setPrefs({ brushOn: !prefsNow().brushOn }),
      },
      {
        keys: 'p',
        label: S.keys.paint,
        group: S.keys.brush,
        handler: () => setPrefs({ brushErase: false, brushOn: true }),
      },
      {
        keys: 'e',
        label: S.keys.erase,
        group: S.keys.brush,
        handler: () => setPrefs({ brushErase: true, brushOn: true }),
      },
      {
        keys: '[',
        label: S.keys.smaller,
        group: S.keys.brush,
        handler: () => nudgeBrush(-1, BRUSH_RANGE.size.min, BRUSH_RANGE.size.max),
      },
      {
        keys: ']',
        label: S.keys.bigger,
        group: S.keys.brush,
        handler: () => nudgeBrush(1, BRUSH_RANGE.size.min, BRUSH_RANGE.size.max),
      },
      { keys: 'r', label: S.keys.reroll, group: S.keys.edit, handler: () => rerollSeed() },
      { keys: 'mod+v', label: S.keys.paste, group: S.keys.edit },
      {
        keys: 'mod+s',
        label: S.keys.export,
        group: S.keys.edit,
        handler: () => exportRef.current?.exportNow(),
      },
      { keys: 'mod+z', label: S.keys.undo, group: S.keys.edit, handler: undo },
      { keys: ['shift+mod+z', 'mod+y'], label: S.keys.redo, group: S.keys.edit, handler: redo },
    ],
    [undo, redo],
  );

  return (
    <ToolShell
      toolId={TOOL_ID}
      usage={<Usage />}
      shortcuts={shortcuts}
      headerActions={
        <>
          <IconButton
            label={withShortcut(S.undo, 'mod+z')}
            icon={<Undo2 />}
            onClick={undo}
            disabled={!canUndo}
          />
          <IconButton
            label={withShortcut(S.redo, 'shift+mod+z')}
            icon={<Redo2 />}
            onClick={redo}
            disabled={!canRedo}
          />
          <ProjectMenu<unknown>
            toolId={TOOL_ID}
            version={DATA_VERSION}
            newerMessage={S.project.newer}
            getData={projectData}
            getFiles={projectFiles}
            onLoad={async (data, _file, files) => {
              const r = await openProject(data, files);
              return { warnings: [r.notSaved && S.project.notSaved] };
            }}
            onReset={resetAll}
            resetText={{
              label: S.project.resetLabel,
              title: S.project.resetTitle,
              description: S.project.resetText,
              confirmLabel: S.project.resetConfirm,
            }}
            savedAt={savedAt}
          />
        </>
      }
      settings={<SettingsPanel />}
      preview={<PreviewColumn exportRef={exportRef} />}
    />
  );
}
