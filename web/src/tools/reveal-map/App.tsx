/**
 * 地圖揭露台（GM 的頁面）：地圖一開始全部蓋著，走到哪裡揭開到哪裡；玩家視窗（`#player`，PlayerApp）只收得到揭開的部分。
 * 規格：docs/refactor/specs/reveal-map.md。
 */
import { Map as MapIcon, MapPin, MonitorPlay, Redo2, Undo2, View } from 'lucide-react';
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
  addMark,
  commitFog,
  IMAGE_ACCEPT,
  moveMark,
  paintCells,
  removeMark,
  stepParty,
} from './actions';
import {
  backPolygon,
  boardHandle,
  cancelPolygon,
  centerParty,
  clearMeasure,
  finishPolygon,
  keyCursor,
  setKeyCursor,
  useSketch,
} from './Board';
import { type Direction, placeGrid, stepCell } from './cells';
import { startEngine } from './engine';
import { MapHandoff } from './handoff';
import { startPlayerHost } from './host';
import { MapsTab } from './MapsTab';
import { MarksTab } from './MarksTab';
import { cleanDoc, DATA_VERSION, type Doc, docImageIds, mapById, TOOL_ID } from './model';
import { PlayerTab } from './PlayerTab';
import { Preview } from './Preview';
import { RevealTab } from './RevealTab';
import {
  currentMap,
  docNow,
  followOtherTabs,
  liveNow,
  mapAssets,
  patchLive,
  patchView,
  referencedImages,
  type TabId,
  useCurrentMap,
  useDoc,
  useView,
  VIEW_RANGE,
  viewNow,
} from './store';
import { S } from './strings';
import { TOOL_BUTTONS } from './Toolbar';
import { useAddMaps } from './useAddMaps';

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

const CLEANUP_MS = 5000;
/**
 * 開頁約 5 秒後整理圖片庫：以前留下、沒人用的圖才刪。另一個分頁也開著同一個作業時不整理——
 * 它的復原紀錄可能還要用到刪掉的地圖的圖（每個分頁都拿著一個共用的鎖，數得出來）。
 */
function useAssetCleanup() {
  useEffect(() => {
    const locks = navigator.locks;
    const name = `trpg-toolkit:${TOOL_ID}:open`;
    const leave = new AbortController();
    let release: (() => void) | undefined;
    void locks
      ?.request(
        name,
        { mode: 'shared', signal: leave.signal },
        () =>
          new Promise<void>((done) => {
            release = done;
          }),
      )
      .catch(() => undefined);
    const timer = setTimeout(async () => {
      const held = (await locks?.query?.().catch(() => null))?.held ?? [];
      if (held.filter((l) => l.name === name).length > 1) return;
      await mapAssets.gcStale(referencedImages()).catch(() => undefined);
    }, CLEANUP_MS);
    return () => {
      clearTimeout(timer);
      leave.abort();
      release?.();
    };
  }, []);
}

/** 專案檔的檔名（不含副檔名） */
function projectFileBase(now: Date): string {
  const p2 = (n: number) => String(n).padStart(2, '0');
  return `${S.project.fileWord}_${now.getFullYear()}${p2(now.getMonth() + 1)}${p2(now.getDate())}`;
}

/** 快捷鍵在 ToolShell 的通知範圍外綁定：由頁面裡的元件把 toast 交出來 */
const toastRef: { current: ((o: ToastOptions) => void) | null } = { current: null };
const say = (o: ToastOptions) => toastRef.current?.(o);

async function saveProjectNow() {
  try {
    const wait = imageSavesToWait();
    if (wait && !(await wait)) say({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
    const d = docNow();
    const now = new Date();
    const ids = docImageIds(d);
    const base = projectFileBase(now);
    const name = `${base}.${ids.length ? 'zip' : 'json'}`;
    if (ids.length)
      downloadBytes(
        serializeProjectZip(TOOL_ID, DATA_VERSION, d, await mapAssets.exportFiles(ids), now),
        name,
        'application/zip',
      );
    else downloadText(serializeProject(TOOL_ID, DATA_VERSION, d, now), name, 'application/json');
    say({ title: S.project.saved, description: name, tone: 'success' });
  } catch (e) {
    say({
      title: S.project.failed,
      description: e instanceof Error ? e.message : String(e),
      tone: 'danger',
    });
  }
}

/** 復原、重做改到的不是目前這張地圖時說一聲（不自動換過去：玩家視窗會跟著換） */
function withNotice(run: () => void) {
  return () => {
    const before = docNow();
    run();
    const after = docNow();
    if (before === after) return;
    const here = currentMap()?.id;
    const changed = after.maps.filter((m) => mapById(before, m.id) !== m);
    if (changed.length && !changed.some((m) => m.id === here))
      say({ title: S.undone(changed[0].name), tone: 'info', replace: true });
  };
}

function PageEffects() {
  const show = useToast();
  toastRef.current = show;
  const add = useAddMaps();
  return (
    <WindowDrop
      accept={IMAGE_ACCEPT}
      label={S.images.dropHint}
      onReject={() => show({ title: S.images.rejected, tone: 'warning' })}
      onDrop={add}
    />
  );
}

function Settings() {
  const tab = useView((s) => s.data.tab);
  const map = useCurrentMap();
  return (
    <Tabs<TabId>
      aria-label={S.tabs.aria}
      value={tab}
      onValueChange={(v) => patchView({ tab: v })}
      items={[
        { value: 'maps', label: S.tabs.maps, icon: <MapIcon />, content: <MapsTab map={map} /> },
        { value: 'reveal', label: S.tabs.reveal, icon: <View />, content: <RevealTab map={map} /> },
        { value: 'marks', label: S.tabs.marks, icon: <MapPin />, content: <MarksTab map={map} /> },
        {
          value: 'player',
          label: S.tabs.player,
          icon: <MonitorPlay />,
          content: <PlayerTab map={map} />,
        },
      ]}
    />
  );
}

/** 方向鍵：隊伍走一格、格子的游標、選取的標記微調 */
function onArrow(dir: Direction, e: KeyboardEvent) {
  const map = currentMap();
  if (!map) return;
  const v = viewNow();
  if (v.tool === 'party') stepParty(dir);
  else if (v.tool === 'cells') {
    const grid = placeGrid(map.grid);
    const { width, height } = map.image;
    const from = keyCursor() ?? grid.cellAt(map.party ?? { x: width / 2, y: height / 2 });
    const next = keyCursor() ? stepCell(map.grid.kind, from, dir) : from;
    const c = grid.center(next);
    if (c.x >= 0 && c.y >= 0 && c.x <= width && c.y <= height) {
      setKeyCursor(next);
      const r = map.grid.size;
      boardHandle.current?.scrollToWorld({ x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r });
    }
  } else if (v.tool === 'mark') {
    const k = map.marks.find((m) => m.id === v.mark);
    if (!k) return;
    const d = map.grid.size * (e.shiftKey ? 1 : 0.1);
    const dx = dir === 'left' ? -d : dir === 'right' ? d : 0;
    const dy = dir === 'up' ? -d : dir === 'down' ? d : 0;
    useDoc.repeatStep(() => moveMark(k.id, { x: k.x + dx, y: k.y + dy }), {
      at: e.timeStamp,
      key: k.id,
      ms: 700,
    });
  }
}

/** Enter：格子的游標處揭開或蓋住、完成多邊形、在畫面中央放標記 */
function onApply() {
  const map = currentMap();
  if (!map) return;
  const v = viewNow();
  if (v.tool === 'poly') finishPolygon();
  else if (v.tool === 'cells') {
    const c = keyCursor();
    if (!c) return;
    paintCells(map, [c], v.around, !v.hide);
    commitFog();
  } else if (v.tool === 'mark' && !v.mark) {
    const s = boardHandle.current?.getView().visible;
    if (s) addMark({ x: s.x + s.width / 2, y: s.y + s.height / 2 });
  }
}

function onCancel() {
  if (useSketch.getState().pts.length) {
    cancelPolygon();
    return;
  }
  clearMeasure();
  setKeyCursor(null);
  const v = viewNow();
  if (v.tool === 'align' || v.tool === 'box' || v.tool === 'frame') patchView({ tool: 'cells' });
  if (v.mark) patchView({ mark: '' });
}

/** [ ]：圓刷的大小；格子工具時是周圍幾格 */
function sizeStep(by: 1 | -1) {
  const v = viewNow();
  const clamp = (n: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, n));
  if (v.tool === 'cells') patchView({ around: clamp(v.around + by, VIEW_RANGE.around) });
  else {
    const step = v.brush + by > 3 ? 0.5 : 0.2;
    patchView({ brush: Math.round(clamp(v.brush + by * step, VIEW_RANGE.brush) * 10) / 10 });
  }
}

export function App() {
  const savedAt = useSaveStatus(TOOL_ID);
  const saveError = useSaveError(TOOL_ID);
  const { undo, redo, canUndo, canRedo } = useUndoRedo(useDoc);
  const hasImages = useDoc((s) => s.data.maps.length > 0);
  const tool = useView((s) => s.data.tool);
  const mark = useView((s) => s.data.mark);
  useEffect(() => startEngine(), []);
  useEffect(
    () =>
      startPlayerHost(() =>
        say({
          title: S.live.autoBlack,
          description: S.live.autoBlackHint,
          tone: 'info',
          replace: true,
        }),
      ),
    [],
  );
  useEffect(() => followOtherTabs(), []);
  useAssetCleanup();
  const back = useMemo(() => withNotice(undo), [undo]);
  const forward = useMemo(() => withNotice(redo), [redo]);

  const shortcuts = useMemo<Shortcut[]>(() => {
    /* 用不到方向鍵的工具不攔（留給頁面捲動） */
    const arrows = tool === 'party' || tool === 'cells' || (tool === 'mark' && !!mark);
    const arrow = (dir: Direction) => (arrows ? (e: KeyboardEvent) => onArrow(dir, e) : undefined);
    const party = S.keys.party;
    return [
      ...TOOL_BUTTONS.map((t) => ({
        keys: t.key,
        label: S.tools[t.id],
        group: S.keys.tools,
        handler: () => {
          if (t.id === 'rooms' && !currentMap()?.rooms.length) return;
          patchView({ tool: t.id });
        },
      })),
      {
        keys: 'x',
        label: S.keys.swap,
        group: S.keys.paint,
        handler: () => patchView({ hide: !viewNow().hide }),
      },
      { keys: 'alt', label: S.keys.alt, group: S.keys.paint },
      { keys: '[', label: S.keys.smaller, group: S.keys.paint, handler: () => sizeStep(-1) },
      { keys: ']', label: S.keys.bigger, group: S.keys.paint, handler: () => sizeStep(1) },
      {
        keys: 's',
        label: S.board.snap,
        group: S.keys.paint,
        handler: () => patchView({ snap: !viewNow().snap }),
      },
      {
        keys: 'enter',
        label: S.keys.apply,
        group: S.keys.paint,
        handler: tool === 'poly' || tool === 'cells' || tool === 'mark' ? onApply : undefined,
      },
      { keys: 'escape', label: S.keys.cancel, group: S.keys.paint, handler: onCancel },
      {
        keys: 'backspace',
        label: S.keys.back,
        group: S.keys.paint,
        handler: tool === 'poly' ? backPolygon : undefined,
      },
      {
        keys: ['arrowleft', 'shift+arrowleft'],
        label: S.keys.arrows,
        group: party,
        handler: arrow('left'),
      },
      {
        keys: ['arrowright', 'shift+arrowright'],
        label: S.keys.arrows,
        group: party,
        handler: arrow('right'),
      },
      {
        keys: ['arrowup', 'shift+arrowup'],
        label: S.keys.arrows,
        group: party,
        handler: arrow('up'),
      },
      {
        keys: ['arrowdown', 'shift+arrowdown'],
        label: S.keys.arrows,
        group: party,
        handler: arrow('down'),
      },
      {
        keys: 'delete',
        label: S.marks.remove,
        group: party,
        handler: mark ? () => removeMark(mark) : undefined,
      },
      {
        keys: 'f',
        label: S.keys.find,
        group: party,
        handler: () => {
          const m = currentMap();
          if (m) centerParty(m);
        },
      },
      {
        keys: 'k',
        label: S.keys.black,
        group: S.keys.view,
        handler: () => patchLive({ black: !liveNow().black }),
      },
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
      { keys: 'mod+z', label: S.undo, group: S.keys.edit, handler: back },
      { keys: ['shift+mod+z', 'mod+y'], label: S.redo, group: S.keys.edit, handler: forward },
      {
        keys: 'mod+s',
        label: S.keys.save,
        group: S.keys.file,
        handler: () => void saveProjectNow(),
        allowInInput: true,
      },
    ];
  }, [back, forward, tool, mark]);

  const headerActions = (
    <>
      <IconButton
        label={withShortcut(S.undo, 'mod+z')}
        icon={<Undo2 />}
        onClick={back}
        disabled={!canUndo}
      />
      <IconButton
        label={withShortcut(S.redo, 'shift+mod+z')}
        icon={<Redo2 />}
        onClick={forward}
        disabled={!canRedo}
      />
      <ProjectMenu<Doc>
        toolId={TOOL_ID}
        version={DATA_VERSION}
        getData={docNow}
        getFiles={hasImages ? () => mapAssets.exportFiles(docImageIds(docNow())) : undefined}
        openAccept=".json,.zip"
        fileNameFor={projectFileBase}
        onLoad={async (raw, _file, files) => {
          const next = cleanDoc(raw);
          if (!next) throw new Error(S.project.bad);
          const imported = await importAssetFiles(mapAssets, files.entries());
          useDoc.getState().replace(next);
          patchView({ map: next.maps[0]?.id ?? '', mark: '' });
          return { warnings: [imported.notPersisted > 0 && S.project.notSaved] };
        }}
        onReset={() => {
          resetToolStore(useDoc, { clearHistory: false });
          patchView({ mark: '', tab: 'maps' });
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
          <MapHandoff />
          <Preview />
        </div>
      }
    />
  );
}
