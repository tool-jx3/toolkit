/**
 * 三視錯視立體產生器：一個立體，從正面、側面、上面看是三個不同的圖（解謎道具）。
 * 規格：docs/refactor/specs/three-view.md。靈感來源：chihaya369/voxmitsu（MIT，授權全文見 UPSTREAM_LICENSE）。
 */
import { Redo2, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { useSaveError, useSaveStatus, useUndoRedo } from '@/core/storage';
import {
  IconButton,
  ProjectMenu,
  type ProjectMenuHandle,
  type Shortcut,
  Tabs,
  ToolShell,
  UsageSection,
  useToast,
  WindowDrop,
  withShortcut,
} from '@/ui';
import { FacesTab, putImage, rejectImage } from './FacesTab';
import { LookTab } from './LookTab';
import { DATA_VERSION, type Doc, TOOL_ID } from './model';
import { lookAt, Preview, togglePlay } from './Preview';
import { openProject, projectImages, projectName, saveNow, startOver, tidyImages } from './project';
import { RiddleTab } from './RiddleTab';
import { IMAGE_ACCEPT } from './raster';
import { SolidTab } from './SolidTab';
import { Start } from './Start';
import { getStage, riddlePose, setToaster } from './session';
import {
  docNow,
  patchView,
  startScreen,
  type TabId,
  useDoc,
  useSession,
  useView,
  viewNow,
} from './store';
import { S } from './strings';
import type { Pose } from './views';

declare global {
  interface Window {
    /** 測試與對等驗證用 */
    __threeView?: unknown;
  }
}

function Usage() {
  return (
    <>
      <p>{S.usage.lead}</p>
      <ol>
        {S.usage.steps.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
      <p className="mt-2 font-semibold">{S.usage.notesTitle}</p>
      <ul>
        {S.usage.notes.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p>{S.usage.source}</p>
    </>
  );
}

/** 要在 ToolShell 裡面的：通知的橋、圖片拖進視窗、存不進去的提醒 */
function PageEffects() {
  const toast = useToast();
  const saveError = useSaveError(TOOL_ID);
  useEffect(() => {
    setToaster(toast);
    return () => setToaster(null);
  }, [toast]);
  useEffect(() => {
    if (saveError) toast({ title: S.project.settingsNotSaved, tone: 'warning' });
  }, [saveError, toast]);
  return (
    <WindowDrop
      accept={IMAGE_ACCEPT}
      label={S.faces.imageDrop}
      onReject={rejectImage}
      onDrop={([file]) => (file ? putImage(viewNow().face, file) : undefined)}
    />
  );
}

function useTestHook() {
  useEffect(() => {
    window.__threeView = {
      doc: docNow,
      edit: useDoc.getState().update,
      session: () => {
        const { solid, working, trouble, webgl, exporting, playing } = useSession.getState();
        return {
          working,
          trouble,
          webgl,
          exporting,
          playing,
          stats: solid?.stats ?? null,
          hidden: solid?.hidden ?? null,
          dims: solid ? [solid.volume.nx, solid.volume.ny, solid.volume.nz] : null,
        };
      },
      masks: () => {
        const { solid } = useSession.getState();
        const list = (m: Uint8Array | null) => (m ? Array.from(m) : null);
        return (
          solid && {
            front: list(solid.masks.front),
            side: list(solid.masks.side),
            top: list(solid.masks.top),
          }
        );
      },
      pose: () => getStage()?.pose(),
      riddle: () => riddlePose(docNow()),
      jump: (p: Pose) => getStage()?.jump(p),
      /** 以平行投影畫一張，回傳每一點有沒有東西（size × size） */
      shot: (p: Pose, view: number, size: number) => {
        const stage = getStage();
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const ctx = c.getContext('2d');
        if (!stage || !ctx) return null;
        stage.beginShots();
        stage.shoot(ctx, { ...p, view }, size);
        stage.endShots();
        const { data } = ctx.getImageData(0, 0, size, size);
        return Array.from({ length: size * size }, (_, i) => (data[i * 4 + 3] > 127 ? 1 : 0));
      },
      pause: () => getStage()?.view.stop(),
    };
    return () => {
      window.__threeView = undefined;
    };
  }, []);
}

export function App() {
  const savedAt = useSaveStatus(TOOL_ID);
  const { undo, redo, canUndo, canRedo } = useUndoRedo(useDoc);
  const tab = useView((s) => s.data.tab);
  const exporting = useSession((s) => s.exporting);
  const { open: starting } = startScreen.use();
  const menu = useRef<ProjectMenuHandle>(null);
  useTestHook();
  useEffect(() => {
    void tidyImages();
  }, []);

  const shortcuts = useMemo<Shortcut[]>(
    () => [
      { keys: 'mod+z', label: S.undo, group: S.keys.edit, handler: undo },
      { keys: ['shift+mod+z', 'mod+y'], label: S.redo, group: S.keys.edit, handler: redo },
      { keys: '1', label: S.keys.riddle, group: S.keys.view, handler: () => lookAt('riddle') },
      {
        keys: '2',
        label: S.keys.face('front'),
        group: S.keys.view,
        handler: () => lookAt('front'),
      },
      { keys: '3', label: S.keys.face('side'), group: S.keys.view, handler: () => lookAt('side') },
      { keys: '4', label: S.keys.face('top'), group: S.keys.view, handler: () => lookAt('top') },
      { keys: 'p', label: S.keys.play, group: S.keys.view, handler: togglePlay },
      {
        keys: ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'],
        label: S.keys.orbit,
        group: S.keys.view,
      },
      { keys: ['+', '-'], label: S.keys.zoom, group: S.keys.view },
      { keys: 'home', label: S.keys.home, group: S.keys.view },
      {
        keys: 'mod+s',
        label: S.keys.save,
        group: S.keys.file,
        allowInInput: true,
        handler: (e) => {
          e.preventDefault();
          void saveNow();
        },
      },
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
            disabled={!canUndo || exporting}
          />
          <IconButton
            label={withShortcut(S.redo, 'shift+mod+z')}
            icon={<Redo2 />}
            onClick={redo}
            disabled={!canRedo || exporting}
          />
          <ProjectMenu<Doc>
            ref={menu}
            toolId={TOOL_ID}
            version={DATA_VERSION}
            getData={docNow}
            getFiles={projectImages}
            openAccept=".zip,.json,application/zip,application/json"
            fileNameFor={projectName}
            onLoad={async (data, _file, files) => ({ warnings: await openProject(data, files) })}
            onReset={startOver}
            resetText={{
              label: S.project.resetLabel,
              title: S.project.resetTitle,
              description: S.project.resetText,
            }}
            resetDisabled={exporting}
            openDisabled={exporting}
            savedAt={savedAt}
          />
        </>
      }
      settings={
        <div className="flex min-w-0 flex-col gap-3">
          <PageEffects />
          <Tabs<TabId>
            steps
            aria-label={S.tabsLabel}
            value={tab}
            onValueChange={(t) => patchView({ tab: t })}
            items={[
              { value: 'faces', label: S.tabs.faces, content: <FacesTab /> },
              { value: 'solid', label: S.tabs.solid, content: <SolidTab /> },
              { value: 'look', label: S.tabs.look, content: <LookTab /> },
              { value: 'riddle', label: S.tabs.riddle, content: <RiddleTab /> },
            ]}
          />
          <UsageSection persistKey={TOOL_ID}>
            <Usage />
          </UsageSection>
        </div>
      }
      preview={starting ? <Start onOpenFile={() => menu.current?.openFile()} /> : <Preview />}
    />
  );
}
