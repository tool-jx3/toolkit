/**
 * 技能卡產生器：角色卡與奧義卡（技能、被動、關鍵字）排成一張圖，PNG 匯出；可以載入使用者自己下載的素材包
 * （limbus-id-creator 的圖片資料夾結構）改用那些圖畫。規格：docs/refactor/specs/skill-card.md。
 */
import { Redo2, Undo2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useSaveError, useSaveStatus, useUndoRedo } from '@/core/storage';
import {
  IconButton,
  ProjectMenu,
  type Shortcut,
  Tabs,
  ToolShell,
  useToast,
  withShortcut,
} from '@/ui';
import { AssetsTab } from './AssetsTab';
import { AttrsTab } from './AttrsTab';
import { CardsPanel } from './CardsPanel';
import { CardTab } from './CardTab';
import { KeywordsTab } from './KeywordsTab';
import { initialDoc } from './model';
import { Preview } from './Preview';
import { importProject, projectImageIds } from './project';
import { SkillsTab } from './SkillsTab';
import {
  assets,
  DATA_VERSION,
  docNow,
  historyStep,
  initialPrefs,
  packAssets,
  packImageIds,
  referencedImages,
  replaceDoc,
  TOOL_ID,
  useDoc,
  useLibrary,
  usePrefs,
} from './store';
import { S, type TabId } from './strings';

/** 開頁約 5 秒後整理一次圖片庫：以前留下、目前的狀態、復原紀錄與素材庫都沒用到的圖才刪 */
function useAssetCleanup() {
  useEffect(() => {
    const t = setTimeout(() => {
      void assets.gcStale(referencedImages()).catch(() => undefined);
      void packAssets.gcStale(packImageIds()).catch(() => undefined);
    }, 5000);
    return () => clearTimeout(t);
  }, []);
}

function SaveErrorNotice() {
  const toast = useToast();
  const failed = !!useSaveError(TOOL_ID);
  useEffect(() => {
    if (failed) toast({ title: S.saveFailed, tone: 'warning' });
  }, [failed, toast]);
  return null;
}

function Settings() {
  const tab = usePrefs((p) => p.data.tab);
  const items: { value: TabId; label: string; content: React.ReactNode }[] = [
    { value: 'card', label: S.tabs.card, content: <CardTab /> },
    { value: 'skills', label: S.tabs.skills, content: <SkillsTab /> },
    { value: 'keywords', label: S.tabs.keywords, content: <KeywordsTab /> },
    { value: 'attrs', label: S.tabs.attrs, content: <AttrsTab /> },
    { value: 'assets', label: S.tabs.assets, content: <AssetsTab /> },
  ];
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <SaveErrorNotice />
      <CardsPanel />
      <Tabs<TabId>
        aria-label={S.tabsLabel}
        value={tab}
        onValueChange={(v) => usePrefs.getState().patch({ tab: v })}
        items={items}
      />
    </div>
  );
}

function ProjectActions() {
  const toast = useToast();
  const savedAt = useSaveStatus(TOOL_ID);
  const saveError = useSaveError(TOOL_ID);
  const mineInProject = useLibrary((l) => l.data.mineInProject);
  /* 沒有要附上的圖時存成 JSON（共用 ProjectMenu：給了 getFiles 就存成 ZIP） */
  const hasImages = useDoc((s) => projectImageIds(s.data, mineInProject).length > 0);
  return (
    <ProjectMenu<unknown>
      toolId={TOOL_ID}
      version={DATA_VERSION}
      getData={() => docNow()}
      getFiles={
        hasImages
          ? () =>
              assets.exportFiles(
                projectImageIds(docNow(), useLibrary.getState().data.mineInProject),
              )
          : undefined
      }
      openAccept=".zip,.json,application/zip,application/json"
      confirmOpen={{
        title: S.project.openTitle,
        description: S.project.openDesc,
        confirmLabel: S.project.openConfirm,
      }}
      onLoad={async (data, _file, files) => {
        const r = await importProject(data, files, assets);
        replaceDoc(r.doc);
        const hasPack = !!useLibrary.getState().data.pack;
        return {
          warnings: [
            r.notSaved && S.project.notSaved,
            r.packRefs && !hasPack && S.project.packRefs,
            r.missingMine && S.project.mineRefs,
          ],
        };
      }}
      onNotify={(n) => {
        if (n.kind === 'opened')
          toast(
            n.warnings
              ? { title: S.project.opened, description: n.warnings.join(''), tone: 'warning' }
              : { title: S.project.opened, description: n.fileName, tone: 'success' },
          );
        else if (n.kind === 'saved')
          toast({ title: S.project.saved, description: n.fileName, tone: 'success' });
        else if (n.kind === 'open-failed')
          toast({ title: S.project.openFailed, description: n.message, tone: 'danger' });
        else toast({ title: S.project.reset });
      }}
      onReset={() => {
        replaceDoc(initialDoc());
        usePrefs.getState().replace(initialPrefs());
      }}
      fileName={S.project.fileName}
      resetText={{
        label: S.project.resetLabel,
        confirmLabel: S.project.resetLabel,
        title: S.project.resetTitle,
        description: S.project.resetDesc,
      }}
      savedAt={savedAt}
      statusText={saveError ? S.saveFailed : undefined}
    />
  );
}

function Usage() {
  return (
    <ol className="m-0 flex flex-col gap-1.5 pl-5">
      {S.usage.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ol>
  );
}

declare global {
  interface Window {
    __skillCard?: unknown;
  }
}

/** 測試用的入口（讀狀態） */
function useTestHook() {
  useEffect(() => {
    window.__skillCard = {
      doc: () => docNow(),
      library: () => useLibrary.getState().data,
    };
  }, []);
}

export function App() {
  const { canUndo, canRedo } = useUndoRedo(useDoc);
  useAssetCleanup();
  useTestHook();
  const shortcuts = useMemo<Shortcut[]>(
    () => [
      { keys: 'mod+z', label: S.undo, group: S.groupEdit, handler: () => historyStep('undo') },
      {
        keys: ['shift+mod+z', 'mod+y'],
        label: S.redo,
        group: S.groupEdit,
        handler: () => historyStep('redo'),
      },
    ],
    [],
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
            onClick={() => historyStep('undo')}
            disabled={!canUndo}
          />
          <IconButton
            label={withShortcut(S.redo, 'shift+mod+z')}
            icon={<Redo2 />}
            onClick={() => historyStep('redo')}
            disabled={!canRedo}
          />
          <ProjectActions />
        </>
      }
      settings={<Settings />}
      preview={<Preview />}
    />
  );
}
