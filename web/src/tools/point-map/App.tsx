/**
 * 地點關係圖產生器：地點、路線與每個地點有什麼；玩家版與 GM 版一次做好。規格：docs/refactor/specs/point-map.md。
 *
 * 版面：設定欄三個分頁（地點、樓層、外觀）；預覽欄是可以直接編輯的地圖、檢查、匯出、列印、地點清單。
 */
import { Images, Redo2, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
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
  Button,
  Dialog,
  IconButton,
  ProjectMenu,
  type ProjectMenuHandle,
  type Shortcut,
  Tabs,
  TemplateGallery,
  type ToastOptions,
  ToolShell,
  UsageSection,
  useMediaQuery,
  useToast,
  withShortcut,
} from '@/ui';
import { duplicateItems, loadDoc, nudge, removeItems, stepPage } from './actions';
import { Board } from './Board';
import { boardHandle, finishPoly, fitBoard } from './boardHandle';
import { ExportArea, PrintArea } from './ExportArea';
import { fileBase } from './exporting';
import { useMapFonts } from './fonts';
import { ItemTab } from './ItemTab';
import { CheckPanel, ListPanel } from './ListPanel';
import { LookTab } from './LookTab';
import { DATA_VERSION, docImageIds, TOOL_ID } from './model';
import { PageTab } from './PageTab';
import { Start, sampleItems } from './Start';
import {
  assets,
  docNow,
  pageNow,
  patchView,
  readDoc,
  referencedImages,
  select,
  setTool,
  startScreen,
  type TabId,
  uiNow,
  useDoc,
  useUi,
  useView,
  viewNow,
} from './store';
import { S } from './strings';
import { PageBar, TOOL_KEYS, Toolbar } from './Toolbar';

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

/** 開頁約 5 秒後整理一次圖片庫：目前的地圖、復原紀錄、上次的作業都沒用到的圖才刪 */
function useAssetCleanup() {
  useEffect(() => {
    const timer = setTimeout(() => {
      void assets.gcStale(referencedImages()).catch(() => undefined);
    }, 5000);
    return () => clearTimeout(timer);
  }, []);
}

/** 快捷鍵在 ToolShell 的通知範圍外綁定：由頁面裡的元件把 toast 交出來 */
const toastRef: { current: ((o: ToastOptions) => void) | null } = { current: null };
const toast = (o: ToastOptions) => toastRef.current?.(o);
const warn = (reason: string | null) => {
  if (reason) toast({ title: reason, tone: 'warning', replace: true });
};

function ToastBridge() {
  const show = useToast();
  const notice = useUi((s) => s.notice);
  toastRef.current = show;
  useEffect(() => {
    if (!notice) return;
    show({ title: notice.text, tone: 'info', replace: true });
    useUi.setState({ notice: null });
  }, [notice, show]);
  return null;
}

/** Ctrl／⌘＋S：存成專案檔（有背景圖時 ZIP；先等還在存的圖） */
async function saveProjectNow() {
  try {
    const wait = imageSavesToWait();
    if (wait && !(await wait)) toast({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
    const d = docNow();
    const base = fileBase(d.title);
    const ids = docImageIds(d);
    const name = `${base}.${ids.length ? 'zip' : 'json'}`;
    if (ids.length) {
      const files = await assets.exportFiles(ids);
      downloadBytes(serializeProjectZip(TOOL_ID, DATA_VERSION, d, files), name, 'application/zip');
    } else downloadText(serializeProject(TOOL_ID, DATA_VERSION, d), name, 'application/json');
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
  const tab = useView((s) => s.data.tab);
  return (
    <Tabs<TabId>
      aria-label={S.tabs.aria}
      value={tab}
      onValueChange={(v) => patchView({ tab: v })}
      items={[
        { value: 'item', label: S.tabs.item, content: <ItemTab /> },
        { value: 'page', label: S.tabs.page, content: <PageTab /> },
        { value: 'look', label: S.tabs.look, content: <LookTab /> },
      ]}
    />
  );
}

function Examples({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      title={S.examples.title}
      size="lg"
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <TemplateGallery
        aria-label={S.examples.title}
        filter={false}
        confirm={S.examples.ask}
        templates={sampleItems()}
        onApply={(t) => {
          loadDoc(t.data.doc());
          onClose();
        }}
      />
    </Dialog>
  );
}

function buildShortcuts(undo: () => void, redo: () => void): Shortcut[] {
  const K = S.keys;
  const gm = () => viewNow().audience === 'gm';
  const arrows: [string, number, number][] = [
    ['arrowleft', -1, 0],
    ['arrowright', 1, 0],
    ['arrowup', 0, -1],
    ['arrowdown', 0, 1],
  ];
  const move = (dx: number, dy: number, big: boolean) => (e: KeyboardEvent) => {
    if (gm() && nudge(dx, dy, big, e.timeStamp)) e.preventDefault();
  };
  return [
    ...TOOL_KEYS.map(({ id, key }) => ({
      keys: key,
      label: S.tools[id],
      group: K.tools,
      handler: () => {
        if (gm()) setTool(id);
      },
    })),
    { keys: 'mod+z', label: S.undo, group: K.edit, handler: undo },
    { keys: ['shift+mod+z', 'mod+y'], label: S.redo, group: K.edit, handler: redo },
    {
      keys: 'mod+d',
      label: K.duplicate,
      group: K.edit,
      handler: (e) => {
        e.preventDefault();
        if (gm()) warn(duplicateItems(uiNow().sel));
      },
    },
    {
      keys: ['delete', 'backspace'],
      label: K.remove,
      group: K.edit,
      handler: () => {
        const { poly, sel } = uiNow();
        /* 點多邊形時：退一個角 */
        if (poly.length) useUi.setState({ poly: poly.slice(0, -1) });
        else if (gm()) removeItems(sel);
      },
    },
    {
      keys: 'mod+a',
      label: K.all,
      group: K.edit,
      handler: (e) => {
        e.preventDefault();
        const p = pageNow();
        if (gm()) select([...p.places, ...p.marks, ...p.doodles].map((x) => x.id));
      },
    },
    ...arrows.map(([k, dx, dy]) => ({
      keys: k,
      label: K.nudge,
      group: K.edit,
      handler: move(dx, dy, false),
    })),
    ...arrows.map(([k, dx, dy]) => ({
      keys: `shift+${k}`,
      label: K.nudgeBig,
      group: K.edit,
      handler: move(dx, dy, true),
    })),
    {
      keys: 'escape',
      label: K.escape,
      group: K.edit,
      handler: () => {
        const u = uiNow();
        if (u.poly.length || u.from) useUi.setState({ poly: [], from: null });
        else if (u.tool !== 'select') setTool('select');
        else if (u.sel.length) select([]);
      },
    },
    {
      keys: 'enter',
      label: K.finish,
      group: K.edit,
      handler: () => {
        if (uiNow().tool === 'poly') finishPoly.current?.();
      },
    },
    { keys: 'alt', label: K.alt, group: K.edit },
    { keys: 'shift', label: K.multi, group: K.edit },
    { keys: 'space', label: K.pan, group: K.view },
    {
      keys: 'g',
      label: S.tools.snap,
      group: K.view,
      handler: () => patchView({ snap: !viewNow().snap }),
    },
    { keys: ['f', '0'], label: S.tools.fit, group: K.view, handler: fitBoard },
    {
      keys: ['=', '+'],
      label: S.tools.zoomIn,
      group: K.view,
      handler: () => boardHandle.current?.zoomBy(1.25),
    },
    {
      keys: '-',
      label: S.tools.zoomOut,
      group: K.view,
      handler: () => boardHandle.current?.zoomBy(0.8),
    },
    {
      keys: 'pageup',
      label: S.pages.prev,
      group: K.view,
      handler: (e) => {
        e.preventDefault();
        stepPage(-1);
      },
    },
    {
      keys: 'pagedown',
      label: S.pages.next,
      group: K.view,
      handler: (e) => {
        e.preventDefault();
        stepPage(1);
      },
    },
    {
      keys: 'b',
      label: K.audience,
      group: K.view,
      handler: () => {
        setTool('select');
        patchView({ audience: gm() ? 'player' : 'gm' });
      },
    },
    {
      keys: 'mod+s',
      label: K.save,
      group: K.file,
      handler: (e) => {
        e.preventDefault();
        void saveProjectNow();
      },
      allowInInput: true,
    },
  ];
}

/** 檢查、匯出、列印、清單：寬畫面在地圖下面；窄畫面在設定的下面（地圖的正下方先是選到的東西的設定） */
function Outputs({ onExamples }: { onExamples: () => void }) {
  return (
    <>
      <CheckPanel />
      <ExportArea />
      <PrintArea />
      <ListPanel />
      <div>
        <Button size="sm" variant="ghost" icon={<Images />} onClick={onExamples}>
          {S.examples.button}
        </Button>
      </div>
    </>
  );
}

export function App() {
  const wide = useMediaQuery('(min-width: 1024px)', true);
  const doc = useDoc((s) => s.data);
  const savedAt = useSaveStatus(TOOL_ID);
  const saveError = useSaveError(TOOL_ID);
  const { undo, redo, canUndo, canRedo } = useUndoRedo(useDoc);
  const { open: starting } = startScreen.use();
  const [examples, setExamples] = useState(false);
  const menu = useRef<ProjectMenuHandle>(null);
  const hasImages = useMemo(() => docImageIds(doc).length > 0, [doc]);
  useMapFonts(doc);
  useAssetCleanup();
  const shortcuts = useMemo(() => buildShortcuts(undo, redo), [undo, redo]);

  return (
    <ToolShell
      toolId={TOOL_ID}
      usage={<Usage />}
      shortcuts={starting ? undefined : shortcuts}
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
            ref={menu}
            toolId={TOOL_ID}
            version={DATA_VERSION}
            getData={() => docNow()}
            getFiles={hasImages ? () => assets.exportFiles(docImageIds(docNow())) : undefined}
            openAccept=".json,.zip"
            fileNameFor={() => fileBase(docNow().title)}
            onLoad={async (data, _file, files) => {
              if (typeof data !== 'object' || data === null || Array.isArray(data))
                throw new Error(S.project.bad);
              const next = readDoc(data);
              const got = await importAssetFiles(assets, files.entries());
              loadDoc(next);
              startScreen.start();
              return { warnings: [got.notPersisted > 0 && S.project.notSaved] };
            }}
            onReset={() => {
              startScreen.newWork(() => resetToolStore(useDoc, { clearHistory: false }));
              useUi.setState({ sel: [], poly: [], from: null, tool: 'select' });
              patchView({ audience: 'gm', pageId: '' });
            }}
            resetText={{
              label: S.project.resetLabel,
              title: S.project.resetTitle,
              description: S.project.resetText,
              confirmLabel: S.project.resetConfirm,
            }}
            savedAt={savedAt}
            statusText={saveError ? S.saveFailed : undefined}
          />
        </>
      }
      settings={
        <div className="flex min-w-0 flex-col gap-3">
          <ToastBridge />
          <UsageSection persistKey={TOOL_ID}>
            <Usage />
          </UsageSection>
          <Settings />
          {!wide && !starting ? <Outputs onExamples={() => setExamples(true)} /> : null}
          <Examples open={examples} onClose={() => setExamples(false)} />
        </div>
      }
      preview={
        starting ? (
          <Start onOpenFile={() => menu.current?.openFile()} />
        ) : (
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex min-w-0 flex-col gap-2">
              <PageBar />
              <Toolbar />
              <Board />
            </div>
            {wide ? <Outputs onExamples={() => setExamples(true)} /> : null}
          </div>
        )
      }
    />
  );
}
