/**
 * 懷舊招牌產生器：昭和年代的店家招牌（琺瑯、燈箱、側掛、霓虹、木招牌、布簾、燈籠、遮雨棚）。
 * 規格：docs/refactor/specs/retro-sign.md。靈感來源：kanade0525/showa-retro-css（MIT，授權全文見 UPSTREAM_LICENSE）。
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
  withShortcut,
} from '@/ui';
import { DATA_VERSION, type Doc, TIMES, TOOL_ID } from './model';
import { PlaceTab } from './PlaceTab';
import { copyPicture, Preview, togglePlay } from './Preview';
import { openProject, projectName, saveNow, startOver } from './project';
import { SignTab } from './SignTab';
import { Start } from './Start';
import { sceneNow, setToaster } from './session';
import {
  docNow,
  patchView,
  reroll,
  startScreen,
  step,
  type TabId,
  useDoc,
  useSession,
  useView,
} from './store';
import { S } from './strings';
import { faceOf } from './text';
import { WearTab } from './WearTab';
import { WordsTab } from './WordsTab';

declare global {
  interface Window {
    /** 測試與對等驗證用 */
    __retroSign?: unknown;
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
    </>
  );
}

/** 要在 ToolShell 裡面的：通知的橋、存不進去的提醒 */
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
  return null;
}

function useTestHook() {
  useEffect(() => {
    window.__retroSign = {
      doc: docNow,
      edit: useDoc.getState().update,
      session: useSession.getState,
      plan: () => {
        const s = sceneNow();
        return s && { area: s.plan.area, unit: s.plan.unit, bounds: s.plan.piece.bounds };
      },
      /** 店名的每個字現在用哪個字型畫（沒有字型可以畫時空的） */
      faces: () => {
        const l = sceneNow()?.plan.name;
        return l && Array.from(docNow().name.replace(/\s/g, ''), (c) => faceOf(l, c)?.family ?? '');
      },
    };
    return () => {
      window.__retroSign = undefined;
    };
  }, []);
}

/** 從開頁畫面選了範本之後，原來有焦點的卡片不見了：焦點移到設定的分頁列，鍵盤才接得下去 */
function useFocusAfterStart(starting: boolean): void {
  const before = useRef(starting);
  useEffect(() => {
    const left = before.current && !starting;
    before.current = starting;
    if (!left || document.activeElement !== document.body) return;
    document
      .querySelector<HTMLElement>(
        `[role="tablist"][aria-label="${S.tabsLabel}"] [aria-selected="true"]`,
      )
      ?.focus({ preventScroll: true });
  }, [starting]);
}

export function App() {
  const savedAt = useSaveStatus(TOOL_ID);
  const { undo, redo, canUndo, canRedo } = useUndoRedo(useDoc);
  const tab = useView((s) => s.data.tab);
  const exporting = useSession((s) => s.exporting);
  const { open: starting } = startScreen.use();
  const menu = useRef<ProjectMenuHandle>(null);
  useTestHook();
  useFocusAfterStart(starting);

  const shortcuts = useMemo<Shortcut[]>(
    () => [
      { keys: 'mod+z', label: S.undo, group: S.keys.edit, handler: undo },
      { keys: ['shift+mod+z', 'mod+y'], label: S.redo, group: S.keys.edit, handler: redo },
      { keys: 'r', label: S.keys.reroll, group: S.keys.edit, handler: reroll },
      ...TIMES.map((t, i) => ({
        keys: String(i + 1),
        label: S.keys.time(S.place.times[t]),
        group: S.keys.view,
        handler: () =>
          step((d) => {
            d.time = t;
          }),
      })),
      { keys: 'p', label: S.keys.play, group: S.keys.view, handler: togglePlay },
      {
        keys: 'shift+mod+c',
        label: S.keys.copy,
        group: S.keys.file,
        handler: (e) => {
          e.preventDefault();
          void copyPicture();
        },
      },
      {
        keys: 'mod+s',
        label: S.keys.save,
        group: S.keys.file,
        allowInInput: true,
        handler: (e) => {
          e.preventDefault();
          saveNow();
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
            fileNameFor={projectName}
            onLoad={openProject}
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
            aria-label={S.tabsLabel}
            value={tab}
            onValueChange={(t) => patchView({ tab: t })}
            items={[
              { value: 'sign', label: S.tabs.sign, content: <SignTab /> },
              { value: 'words', label: S.tabs.words, content: <WordsTab /> },
              { value: 'wear', label: S.tabs.wear, content: <WearTab /> },
              { value: 'place', label: S.tabs.place, content: <PlaceTab /> },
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
