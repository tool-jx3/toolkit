/**
 * 直播畫面包產生器：填一次團名、劇本、名單，做出開場、休息、結尾、跑團中、雜談五個成套的直播畫面，
 * 匯出 OBS 的場景群組（匯入一次全部建好）、瀏覽器來源的網址、離線包、PNG。規格：docs/refactor/specs/stream-pack.md。
 */
import { Redo2, Undo2 } from 'lucide-react';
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
  withShortcut,
} from '@/ui';
import { ContentTab } from './ContentTab';
import { HookupTab } from './HookupTab';
import { packAssets } from './images';
import { LookTab } from './LookTab';
import { DATA_VERSION, normalizePack, packImageIds, TOOL_ID } from './model';
import { Preview, replay } from './Preview';
import { ScenesTab } from './ScenesTab';
import { SCENE_IDS } from './scene/spec';
import { packNow, patchView, referencedImages, type TabId, usePack, useView } from './store';
import { S } from './strings';

const usage = (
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

/** 專案檔的檔名（不含副檔名）：直播畫面包_YYYYMMDD */
export function projectFileBase(now: Date): string {
  const pad2 = (n: number) => String(n).padStart(2, '0');
  return `${S.project.fileWord}_${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}`;
}

/** 快捷鍵綁在 ToolShell 的通知範圍外：由頁面裡的元件把 toast 交出來 */
const bridge: { toast: ((o: ToastOptions) => void) | null } = { toast: null };
function ToastBridge() {
  bridge.toast = useToast();
  return null;
}

/** Ctrl／⌘＋S：存成專案檔（有圖時 ZIP；先等還在存的圖） */
async function saveProject(): Promise<void> {
  try {
    const wait = imageSavesToWait();
    if (wait && !(await wait)) bridge.toast?.({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
    const d = packNow();
    const now = new Date();
    const ids = packImageIds(d);
    const name = `${projectFileBase(now)}.${ids.length ? 'zip' : 'json'}`;
    if (ids.length) {
      const files = await packAssets.exportFiles(ids);
      downloadBytes(
        serializeProjectZip(TOOL_ID, DATA_VERSION, d, files, now),
        name,
        'application/zip',
      );
    } else downloadText(serializeProject(TOOL_ID, DATA_VERSION, d, now), name, 'application/json');
    bridge.toast?.({ title: S.project.saved, description: name, tone: 'success' });
  } catch (e) {
    bridge.toast?.({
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
      steps
      value={tab}
      onValueChange={(v) => patchView({ tab: v })}
      items={[
        { value: 'content', label: S.tabs.content, content: <ContentTab /> },
        { value: 'scenes', label: S.tabs.scenes, content: <ScenesTab /> },
        { value: 'look', label: S.tabs.look, content: <LookTab /> },
        { value: 'hookup', label: S.tabs.hookup, content: <HookupTab /> },
      ]}
    />
  );
}

export function App() {
  const savedAt = useSaveStatus(TOOL_ID);
  const saveError = useSaveError(TOOL_ID);
  const hasImages = usePack((s) => packImageIds(s.data).length > 0);
  const { undo, redo, canUndo, canRedo } = useUndoRedo(usePack);

  /* 開頁約 5 秒後整理一次圖片庫：以前留下、內容與復原紀錄都沒用到的圖才刪 */
  useEffect(() => {
    const timer = setTimeout(() => {
      void packAssets.gcStale(referencedImages()).catch(() => undefined);
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  const shortcuts = useMemo<Shortcut[]>(
    () => [
      { keys: 'mod+z', label: S.undo, group: S.keys.edit, handler: undo },
      { keys: ['shift+mod+z', 'mod+y'], label: S.redo, group: S.keys.edit, handler: redo },
      ...SCENE_IDS.map((id, i) => ({
        keys: String(i + 1),
        label: S.keys.scene(S.scenes[id]),
        group: S.keys.view,
        handler: () => patchView({ scene: id }),
      })),
      { keys: 'r', label: S.keys.replay, group: S.keys.view, handler: () => replay.current() },
      {
        keys: 'mod+s',
        label: S.keys.save,
        group: S.keys.file,
        allowInInput: true,
        handler: (e) => {
          e.preventDefault();
          void saveProject();
        },
      },
    ],
    [undo, redo],
  );

  return (
    <ToolShell
      toolId={TOOL_ID}
      usage={usage}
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
            getData={packNow}
            getFiles={hasImages ? () => packAssets.exportFiles(packImageIds(packNow())) : undefined}
            openAccept=".json,.zip"
            fileNameFor={projectFileBase}
            onLoad={async (data, _file, files) => {
              if (typeof data !== 'object' || data === null || Array.isArray(data))
                throw new Error(S.project.bad);
              const next = normalizePack(data);
              const imported = await importAssetFiles(packAssets, files.entries());
              usePack.getState().replace(next);
              return { warnings: [imported.notPersisted > 0 && S.project.notSaved] };
            }}
            onReset={() => resetToolStore(usePack, { clearHistory: false })}
            resetText={{
              title: S.project.resetTitle,
              description: S.project.resetDesc,
              confirmLabel: S.project.resetConfirm,
            }}
            savedAt={savedAt}
            statusText={saveError ? S.project.saveFailed : undefined}
          />
        </>
      }
      settings={
        <div className="flex min-w-0 flex-col gap-3">
          <ToastBridge />
          <UsageSection persistKey={TOOL_ID}>{usage}</UsageSection>
          <Settings />
        </div>
      }
      preview={<Preview />}
    />
  );
}
