/**
 * 隨機表按鈕產生器：編隨機表 → 做按鈕圖 → 排在 CCFOLIA 的盤面上 → 匯出房間 ZIP（螢幕面板＋點擊動作送出 `/roll-table`）。
 * 規格：docs/refactor/specs/table-buttons.md。
 *
 * 版面：設定欄四個分頁（隨機表、按鈕圖、盤面、匯出）；預覽欄跟著分頁換：試擲與機率、按鈕圖、盤面。
 */
import { Download, LayoutDashboard, Paintbrush, Redo2, Table2, Undo2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { importAssetFiles } from '@/core/assets';
import { resetToolStore, useSaveError, useSaveStatus, useUndoRedo } from '@/core/storage';
import {
  IconButton,
  ProjectMenu,
  type Shortcut,
  Tabs,
  ToolShell,
  UsageSection,
  withShortcut,
} from '@/ui';
import { BoardTab } from './BoardTab';
import { BoardView } from './BoardView';
import { ButtonPreview } from './ButtonPreview';
import { useTableFonts } from './images';
import { DATA_VERSION, docAssetIds, normalizeDoc, TOOL_ID } from './model';
import { OutputTab } from './OutputTab';
import { RollPanel, rollCurrent } from './RollPanel';
import { StyleTab } from './StyleTab';
import { assets, docNow, referencedImages, type TabId, useDoc, useView } from './store';
import { S } from './strings';
import { TablesTab } from './TablesTab';

function Usage() {
  return (
    <>
      <p>{S.usage.intro}</p>
      <ol>
        {S.usage.steps.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ol>
      <p className="mt-2 font-semibold">{S.usage.notesTitle}</p>
      <ul>
        {S.usage.notes.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </>
  );
}

/** 開頁約 5 秒後整理一次圖片庫：以前留下、目前的狀態與復原紀錄都沒用到的圖才刪 */
function useAssetCleanup() {
  useEffect(() => {
    const t = setTimeout(() => {
      void assets.gcStale(referencedImages()).catch(() => undefined);
    }, 5000);
    return () => clearTimeout(t);
  }, []);
}

/** 專案檔的檔名（不含副檔名）：隨機表按鈕_YYYYMMDD */
export function projectFileBase(now: Date): string {
  const p2 = (n: number) => String(n).padStart(2, '0');
  return `${S.project.fileWord}_${now.getFullYear()}${p2(now.getMonth() + 1)}${p2(now.getDate())}`;
}

function Settings() {
  const tab = useView((s) => s.data.tab);
  const patch = useView((s) => s.patch);
  return (
    <Tabs<TabId>
      aria-label={S.tabs.aria}
      value={tab}
      onValueChange={(v) => patch({ tab: v })}
      items={[
        { value: 'tables', label: S.tabs.tables, icon: <Table2 />, content: <TablesTab /> },
        { value: 'style', label: S.tabs.style, icon: <Paintbrush />, content: <StyleTab /> },
        { value: 'board', label: S.tabs.board, icon: <LayoutDashboard />, content: <BoardTab /> },
        { value: 'output', label: S.tabs.output, icon: <Download />, content: <OutputTab /> },
      ]}
    />
  );
}

function Preview() {
  const tab = useView((s) => s.data.tab);
  if (tab === 'tables') return <RollPanel />;
  if (tab === 'style') return <ButtonPreview />;
  return <BoardView />;
}

export function App() {
  const savedAt = useSaveStatus(TOOL_ID);
  const saveError = useSaveError(TOOL_ID);
  const tables = useDoc((s) => s.data.tables);
  /* 有底圖時專案檔是 ZIP（project.json＋圖），沒有時是 JSON */
  const hasImages = useDoc((s) => docAssetIds(s.data).length > 0);
  const { undo, redo, canUndo, canRedo } = useUndoRedo(useDoc);
  useTableFonts(tables);
  useAssetCleanup();
  const shortcuts = useMemo<Shortcut[]>(
    () => [
      { keys: 'mod+z', label: S.undo, group: S.keys.edit, handler: undo },
      { keys: ['shift+mod+z', 'mod+y'], label: S.redo, group: S.keys.edit, handler: redo },
      {
        keys: 'r',
        label: S.roll.shortcut,
        group: S.keys.table,
        handler: () => {
          if (useView.getState().data.tab === 'tables') rollCurrent();
        },
      },
    ],
    [undo, redo],
  );
  const headerActions = (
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
        getData={() => docNow()}
        getFiles={hasImages ? () => assets.exportFiles(docAssetIds(docNow())) : undefined}
        openAccept=".json,.zip"
        fileNameFor={projectFileBase}
        confirmOpen={{
          title: S.project.openTitle,
          description: S.project.openDesc,
          confirmLabel: S.project.openConfirm,
        }}
        onLoad={async (data, _file, files) => {
          if (typeof data !== 'object' || data === null || Array.isArray(data))
            throw new Error(S.project.bad);
          const next = normalizeDoc(data);
          const imported = await importAssetFiles(assets, files.entries());
          useDoc.getState().replace(next);
          useView.getState().patch({ table: next.tables[0]?.id ?? null, panels: [] });
          return { warnings: [imported.notPersisted > 0 && S.project.notSaved] };
        }}
        onReset={() => {
          resetToolStore(useDoc, { clearHistory: false });
          useView.getState().patch({ table: null, panels: [] });
        }}
        resetText={{
          title: S.project.resetTitle,
          description: S.project.resetDesc,
          confirmLabel: S.project.resetConfirm,
        }}
        savedAt={savedAt}
        statusText={saveError ? S.project.saveFailed : undefined}
      />
    </>
  );
  return (
    <ToolShell
      toolId={TOOL_ID}
      usage={<Usage />}
      shortcuts={shortcuts}
      headerActions={headerActions}
      settings={
        <div className="flex min-w-0 flex-col gap-3">
          <UsageSection persistKey={TOOL_ID}>
            <Usage />
          </UsageSection>
          <Settings />
        </div>
      }
      preview={<Preview />}
    />
  );
}
