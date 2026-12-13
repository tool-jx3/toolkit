/**
 * 雙時代地圖謎題：兩位 PL 各拿一張不同時代的同一棟建築的地圖，用說的交換線索湊出號碼。
 * 規格：docs/refactor/specs/era-map-puzzle.md。
 *
 * 版面：設定欄四個分頁（出題、地點、地圖、故事）；預覽欄是可以拖曳地點牌的 A、B 兩張地圖、檢算、試玩、匯出、GM 台本。
 */
import { FileQuestion, Map as MapIcon, MapPin, Redo2, ScrollText, Undo2 } from 'lucide-react';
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
import { nudgePin } from './actions';
import { boardHandle } from './Board';
import { useSheetFonts } from './fonts';
import { PlanHandoff } from './handoff';
import { IMAGE_ACCEPT } from './images';
import { addImages, imagesNotice, MapTab } from './MapTab';
import { DATA_VERSION, docImageIds, normalizeDoc, TOOL_ID } from './model';
import { PlacesTab } from './PlacesTab';
import { Preview } from './Preview';
import { PuzzleTab } from './PuzzleTab';
import { StoryTab } from './StoryTab';
import { firstSample } from './samples';
import {
  docNow,
  mapAssets,
  patchView,
  referencedImages,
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

/** 開頁約 5 秒後整理一次圖片庫：以前留下、目前的題目與復原紀錄都沒用到的圖才刪 */
function useAssetCleanup() {
  useEffect(() => {
    const timer = setTimeout(() => {
      void mapAssets.gcStale(referencedImages()).catch(() => undefined);
    }, 5000);
    return () => clearTimeout(timer);
  }, []);
}

/** 專案檔的檔名（不含副檔名）：雙時代地圖謎題_YYYYMMDD */
export function projectFileBase(now: Date): string {
  const p2 = (n: number) => String(n).padStart(2, '0');
  return `${S.project.fileWord}_${now.getFullYear()}${p2(now.getMonth() + 1)}${p2(now.getDate())}`;
}

/** 快捷鍵在 ToolShell 的通知範圍外綁定：由頁面裡的元件把 toast 交出來 */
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
    const ids = docImageIds(d);
    let name: string;
    if (ids.length) {
      name = `${base}.zip`;
      const files = await mapAssets.exportFiles(ids);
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
      title: S.project.failed,
      description: e instanceof Error ? e.message : String(e),
      tone: 'danger',
    });
  }
}

function Settings() {
  const current = useView((s) => s.data.tab);
  return (
    <Tabs<TabId>
      aria-label={S.tabs.aria}
      value={current}
      onValueChange={(v) => patchView({ tab: v })}
      items={[
        { value: 'puzzle', label: S.tabs.puzzle, icon: <FileQuestion />, content: <PuzzleTab /> },
        { value: 'places', label: S.tabs.places, icon: <MapPin />, content: <PlacesTab /> },
        { value: 'map', label: S.tabs.map, icon: <MapIcon />, content: <MapTab /> },
        { value: 'story', label: S.tabs.story, icon: <ScrollText />, content: <StoryTab /> },
      ]}
    />
  );
}

/** ToolShell 裡面（有通知與確認的範圍）：通知的橋、圖片拖進視窗 */
function PageEffects() {
  const show = useToast();
  toastRef.current = show;
  return (
    <WindowDrop
      accept={IMAGE_ACCEPT}
      label={S.images.dropHint}
      onReject={() => show({ title: S.images.rejected, tone: 'warning' })}
      onDrop={async (files) => {
        const r = await addImages(files, 'both');
        show(imagesNotice(r, 'both'));
      }}
    />
  );
}

export function App() {
  const savedAt = useSaveStatus(TOOL_ID);
  const saveError = useSaveError(TOOL_ID);
  const puzzle = useDoc((s) => s.data);
  const hasImages = useMemo(() => docImageIds(puzzle).length > 0, [puzzle]);
  const { undo, redo, canUndo, canRedo } = useUndoRedo(useDoc);
  useSheetFonts(puzzle);
  useAssetCleanup();

  const shortcuts = useMemo<Shortcut[]>(() => {
    const nudge = (dx: number, dy: number, shift: boolean) => (e: KeyboardEvent) => {
      const v = viewNow();
      if (v.selected < 0 || v.hand) return;
      nudgePin(v.selSide, v.selected, dx, dy, shift, e.timeStamp);
    };
    const arrows: [string, number, number][] = [
      ['arrowleft', -1, 0],
      ['arrowright', 1, 0],
      ['arrowup', 0, -1],
      ['arrowdown', 0, 1],
    ];
    return [
      { keys: 'mod+z', label: S.undo, group: S.keys.edit, handler: undo },
      { keys: ['shift+mod+z', 'mod+y'], label: S.redo, group: S.keys.edit, handler: redo },
      ...arrows.map(([k, dx, dy]) => ({
        keys: k,
        label: S.keys.nudge,
        group: S.keys.edit,
        handler: nudge(dx, dy, false),
      })),
      ...arrows.map(([k, dx, dy]) => ({
        keys: `shift+${k}`,
        label: S.keys.nudgeShift,
        group: S.keys.edit,
        handler: nudge(dx, dy, true),
      })),
      {
        keys: 'escape',
        label: S.keys.deselect,
        group: S.keys.edit,
        handler: () => {
          if (viewNow().selected >= 0) patchView({ selected: -1 });
        },
      },
      { keys: 'alt', label: S.keys.alt, group: S.keys.edit },
      { keys: 'space', label: S.keys.pan, group: S.keys.view },
      {
        keys: '0',
        label: S.keys.fit,
        group: S.keys.view,
        handler: () => boardHandle.current?.zoomTo(1),
      },
      {
        keys: ['=', '+'],
        label: S.keys.zoomIn,
        group: S.keys.view,
        handler: () => boardHandle.current?.zoomBy(1.25),
      },
      {
        keys: '-',
        label: S.keys.zoomOut,
        group: S.keys.view,
        handler: () => boardHandle.current?.zoomBy(0.8),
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
        getFiles={hasImages ? () => mapAssets.exportFiles(docImageIds(docNow())) : undefined}
        openAccept=".json,.zip"
        fileNameFor={projectFileBase}
        onLoad={async (data, _file, files) => {
          if (typeof data !== 'object' || data === null || Array.isArray(data))
            throw new Error(S.project.bad);
          const next = normalizeDoc(data, firstSample());
          const imported = await importAssetFiles(mapAssets, files.entries());
          useDoc.getState().replace(next);
          patchView({ selected: -1 });
          return { warnings: [imported.notPersisted > 0 && S.project.notSaved] };
        }}
        onReset={() => {
          resetToolStore(useDoc, { clearHistory: false });
          patchView({ selected: -1 });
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
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          {/* 室內平面圖產生器送來的圖（F117）：「正在接收…」放在預覽的上面 */}
          <PlanHandoff />
          <Preview />
        </div>
      }
    />
  );
}
