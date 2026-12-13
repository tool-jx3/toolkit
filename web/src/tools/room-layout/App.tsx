/**
 * 房間版面設計：CCFOLIA 房間的版面（骨架、人數、配色、背景與前景窗、部件、圖層）＋介面遮擋的預覽（目安）＋整個房間的 PNG。
 * 規格：docs/refactor/specs/room-layout.md。第二批（房間 ZIP、時間帶的場景組、探索地圖場景）見規格 1.10。
 *
 * 版面：設定欄三個分頁（版面、部件、圖層）；預覽欄是可以編輯的預覽、介面遮擋、選取的操作列、PNG。
 */
import { Layers, LayoutTemplate, Redo2, Shapes, Undo2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { importAssetFiles } from '@/core/assets';
import { downloadBytes, downloadText } from '@/core/files';
import {
  imageSavesToWait,
  PENDING_STALLED_NOTICE,
  resetToolStore,
  serializeProject,
  serializeProjectZip,
  useSaveError,
  useSaveStatus,
  useUndoRedo,
} from '@/core/storage';
import {
  IconButton,
  ProjectMenu,
  type Shortcut,
  Tabs,
  type ToastOptions,
  ToolShell,
  UsageSection,
  useToast,
  WindowDrop,
  withShortcut,
} from '@/ui';
import {
  copyItems,
  duplicateItems,
  hasClipboard,
  moveItems,
  pasteItems,
  removeItems,
} from './actions';
import { boardHandle } from './BoardView';
import { CutoutDialog } from './CutoutDialog';
import { normalizeDoc } from './doc';
import { useDocFonts } from './fonts';
import { addImagesFromFiles, refreshHarmonies } from './imageActions';
import { IMAGE_ACCEPT } from './images';
import { importKiin, looksLikeKiin } from './kiin';
import { LayersTab } from './LayersTab';
import { LayoutTab } from './LayoutTab';
import { DATA_VERSION, docAssetIds, TOOL_ID } from './model';
import { imagesToast, PartsTab } from './PartsTab';
import { Preview } from './Preview';
import {
  assets,
  docNow,
  referencedImages,
  select,
  type TabId,
  useDoc,
  useView,
  viewNow,
} from './store';
import { S } from './strings';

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

/** 專案檔的檔名（不含副檔名）：房間版面_YYYYMMDD */
export function projectFileBase(now: Date): string {
  const p2 = (n: number) => String(n).padStart(2, '0');
  return `${S.project.fileWord}_${now.getFullYear()}${p2(now.getMonth() + 1)}${p2(now.getDate())}`;
}

/** 快捷鍵、專案選單（在 ToolShell 的通知範圍外綁定）要跳通知時用：由頁面裡的元件把 toast 交出來 */
const toastRef: { current: ((o: ToastOptions) => void) | null } = { current: null };
const toast = (o: ToastOptions) => toastRef.current?.(o);

/** Ctrl／⌘＋S：存成專案檔（有圖片時 ZIP；先等還在存的圖） */
async function saveProjectNow() {
  try {
    const wait = imageSavesToWait();
    if (wait && !(await wait)) toast({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
    const d = docNow();
    const now = new Date();
    const base = projectFileBase(now);
    const ids = docAssetIds(d);
    let name: string;
    if (ids.length) {
      name = `${base}.zip`;
      const files = await assets.exportFiles(ids);
      downloadBytes(
        serializeProjectZip(TOOL_ID, DATA_VERSION, d, files, now),
        name,
        'application/zip',
      );
    } else {
      name = `${base}.json`;
      downloadText(serializeProject(TOOL_ID, DATA_VERSION, d, now), name, 'application/json');
    }
    toast({ title: S.project.saved, description: name, tone: 'success' });
  } catch (e) {
    toast({
      title: S.png.failed,
      description: e instanceof Error ? e.message : String(e),
      tone: 'danger',
    });
  }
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
        { value: 'layout', label: S.tabs.layout, icon: <LayoutTemplate />, content: <LayoutTab /> },
        { value: 'parts', label: S.tabs.parts, icon: <Shapes />, content: <PartsTab /> },
        { value: 'layers', label: S.tabs.layers, icon: <Layers />, content: <LayersTab /> },
      ]}
    />
  );
}

/** 貼上：剪貼簿有圖片時加入圖片，否則貼上複製的部件 */
function usePaste() {
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (document.querySelector('[role="dialog"]')) return;
      const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'));
      if (files.length) {
        e.preventDefault();
        void addImagesFromFiles(files).then((r) => toast(imagesToast(r)));
        return;
      }
      if (hasClipboard()) {
        e.preventDefault();
        const n = pasteItems();
        toast({
          title: n ? S.toast.pasted(n) : S.toast.full,
          tone: n ? 'success' : 'warning',
          replace: true,
        });
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, []);
}

/** ToolShell 裡面（有通知與確認的範圍）：通知的橋、貼上、拖進視窗、挖洞的對話框 */
function PageEffects() {
  toastRef.current = useToast();
  usePaste();
  return (
    <>
      <WindowDrop
        accept={IMAGE_ACCEPT}
        label={S.board.dropHint}
        onReject={() => toast({ title: S.board.dropReject, tone: 'warning' })}
        onDrop={async (files, at) => {
          const w = boardHandle.current?.clientToWorld(at.clientX, at.clientY) ?? undefined;
          const r = await addImagesFromFiles(files, w);
          toast(imagesToast(r));
        }}
      />
      <CutoutDialog />
    </>
  );
}

export function App() {
  const savedAt = useSaveStatus(TOOL_ID);
  const saveError = useSaveError(TOOL_ID);
  const doc = useDoc((s) => s.data);
  const hasImages = useMemo(() => docAssetIds(doc).length > 0, [doc]);
  const { undo, redo, canUndo, canRedo } = useUndoRedo(useDoc);
  useDocFonts(doc);
  useAssetCleanup();

  const shortcuts = useMemo<Shortcut[]>(() => {
    const sel = () => viewNow().selected;
    const nudge = (dx: number, dy: number) => () => {
      if (sel().length) moveItems(sel(), dx, dy);
    };
    return [
      { keys: 'space', label: S.keys.pan, group: S.keys.view },
      { keys: 'mod+z', label: S.undo, group: S.keys.edit, handler: undo },
      { keys: ['shift+mod+z', 'mod+y'], label: S.redo, group: S.keys.edit, handler: redo },
      { keys: 'arrowleft', label: S.keys.nudge, group: S.keys.edit, handler: nudge(-1, 0) },
      { keys: 'arrowright', label: S.keys.nudge, group: S.keys.edit, handler: nudge(1, 0) },
      { keys: 'arrowup', label: S.keys.nudge, group: S.keys.edit, handler: nudge(0, -1) },
      { keys: 'arrowdown', label: S.keys.nudge, group: S.keys.edit, handler: nudge(0, 1) },
      { keys: 'shift+arrowleft', label: S.keys.nudge4, group: S.keys.edit, handler: nudge(-4, 0) },
      { keys: 'shift+arrowright', label: S.keys.nudge4, group: S.keys.edit, handler: nudge(4, 0) },
      { keys: 'shift+arrowup', label: S.keys.nudge4, group: S.keys.edit, handler: nudge(0, -4) },
      { keys: 'shift+arrowdown', label: S.keys.nudge4, group: S.keys.edit, handler: nudge(0, 4) },
      {
        keys: 'mod+c',
        label: S.keys.copy,
        group: S.keys.edit,
        handler: (e) => {
          if (!sel().length || window.getSelection()?.toString()) return;
          e.preventDefault();
          const n = copyItems(sel());
          toast({ title: S.sel.copied(n), tone: 'info', replace: true });
        },
      },
      { keys: 'mod+v', label: S.keys.paste, group: S.keys.edit },
      {
        keys: 'mod+d',
        label: S.keys.duplicate,
        group: S.keys.edit,
        handler: (e) => {
          e.preventDefault();
          if (sel().length) duplicateItems(sel());
        },
      },
      {
        keys: ['delete', 'backspace'],
        label: S.keys.remove,
        group: S.keys.edit,
        handler: () => {
          const n = removeItems(sel());
          if (n) toast({ title: S.sel.removed(n), tone: 'info', replace: true });
        },
      },
      {
        keys: 'mod+a',
        label: S.keys.selectAll,
        group: S.keys.edit,
        handler: (e) => {
          e.preventDefault();
          select(
            docNow()
              .items.filter((it) => it.active || viewNow().ghosts)
              .map((it) => it.id),
          );
        },
      },
      {
        keys: 'escape',
        label: S.keys.deselect,
        group: S.keys.edit,
        handler: () => {
          if (sel().length) select([]);
        },
      },
      {
        keys: 'mod+s',
        label: S.keys.save,
        group: S.keys.file,
        handler: (e) => {
          e.preventDefault();
          void saveProjectNow();
        },
        allowInInput: true,
      },
    ];
  }, [undo, redo]);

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
          select([]);
          return { warnings: [imported.notPersisted > 0 && S.project.notSaved] };
        }}
        onForeignFile={async (_file, bytes) => {
          let json: unknown;
          try {
            json = JSON.parse(new TextDecoder().decode(bytes));
          } catch {
            return false;
          }
          if (!looksLikeKiin(json)) return false;
          const r = await importKiin(json).catch(() => null);
          if (!r) throw new Error(S.project.kiinBad);
          useDoc.getState().replace(r.doc);
          select([]);
          if (r.doc.room.fgPhoto && !r.doc.harmonies.length) void refreshHarmonies();
          toast({
            title: S.project.kiinOpened,
            description: [
              r.skipped.length ? S.project.kiinSkipped(r.skipped.join('、')) : null,
              r.failedImages ? S.project.kiinImagesFailed(r.failedImages) : null,
              r.notPersisted ? S.project.notSaved : null,
            ]
              .filter(Boolean)
              .join('\n'),
            tone: r.failedImages || r.notPersisted ? 'warning' : 'success',
            duration: 10000,
          });
          return true;
        }}
        onReset={() => {
          resetToolStore(useDoc, { clearHistory: false });
          select([]);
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
          <PageEffects />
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
