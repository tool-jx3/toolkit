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
    window.__lineBoil = {
      settings: () => settingsNow(),
      prefs: () => prefsNow(),
      work: () => {
        const w = workImageNow();
        return w ? { ...w, rgba: Array.from(w.rgba) } : null;
      },
      status: () => ({ work: useWork.getState().status, boiler: boiler.status }),
      /** 目前的內容全部畫好時回傳每一張的 RGBA（陣列） */
      frames: async () => (await boiler.complete()).map((f) => Array.from(f.rgba)),
      mask: () => {
        const m = useWork.getState().mask;
        return m ? Array.from(m) : null;
      },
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
