/**
 * 大圖分割器：把大地圖、全景背景切成 CCFOLIA 上傳得了的塊，列出每塊在盤面上的位置，匯出 ZIP 或房間 ZIP。
 * 規格：docs/refactor/specs/image-split.md。
 */
import { Redo2, Undo2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { pickFiles } from '@/core/files';
import { useSaveError, useSaveStatus, useUndoRedo } from '@/core/storage';
import {
  IconButton,
  ProjectMenu,
  type Shortcut,
  ToolShell,
  UsageSection,
  useToast,
  useWebpSupport,
  WindowDrop,
  withShortcut,
} from '@/ui';
import { ensureSource, loadImageFile, onPlanChanged, startSplit } from './actions';
import { initialState } from './model';
import {
  BoardSection,
  ImageSection,
  LimitSection,
  OutputSection,
  ResizeSection,
  RoomSection,
} from './Panel';
import { Preview } from './Preview';
import { makePlan, type Plan } from './plan';
import { importProject, projectAssetIds } from './project';
import {
  assets,
  DATA_VERSION,
  referencedImages,
  splitNow,
  TOOL_ID,
  useRun,
  useSplit,
} from './store';
import { S } from './strings';

/** 開頁約 5 秒後整理圖片庫：以前留下、目前的狀態與復原紀錄都沒用到的圖才刪 */
function useAssetCleanup() {
  useEffect(() => {
    const t = setTimeout(() => {
      void assets.gcStale(referencedImages()).catch(() => undefined);
    }, 5000);
    return () => clearTimeout(t);
  }, []);
}

/** 目前的切法（純計算） */
function usePlan(): Plan | null {
  const state = useSplit((s) => s.data);
  const webp = useWebpSupport();
  return useMemo(() => makePlan(state, webp !== false), [state, webp]);
}

function Usage() {
  return (
    <>
      <ol className="m-0 flex flex-col gap-1.5 pl-5">
        {S.usageSteps.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
      <p className="mt-2 font-semibold">{S.usageNotesTitle}</p>
      <ul className="m-0 flex flex-col gap-1 pl-5">
        {S.usageNotes.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </>
  );
}

/** 選檔、拖放、貼上都走這裡；要在 ToolShell 裡面用（通知） */
function useImageLoader() {
  const toast = useToast();
  const load = (files: File[]) => void loadImageFile(files, (n) => toast(n));
  const pick = async () => {
    const files = await pickFiles({ accept: 'image/*' });
    if (files.length) load(files);
  };
  return { load, pick };
}

function Settings({ plan, webpOk }: { plan: Plan | null; webpOk: boolean }) {
  const loader = useImageLoader();
  const toast = useToast();
  const saveError = useSaveError(TOOL_ID);
  useEffect(() => {
    if (saveError) toast({ title: S.saveFailed, tone: 'warning' });
  }, [saveError, toast]);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <UsageSection persistKey="image-split:usage">
        <Usage />
      </UsageSection>
      <ImageSection onFiles={loader.load} onPick={() => void loader.pick()} />
      <ResizeSection plan={plan} />
      <LimitSection />
      <BoardSection plan={plan} />
      <OutputSection plan={plan} webpOk={webpOk} />
      <RoomSection />
      <WindowDrop accept="image/*" label={S.windowDrop} onDrop={(files) => loader.load(files)} />
    </div>
  );
}

export function App() {
  /* 復原／重做之前先結束還開著的手勢（數字欄剛離開、手勢的結束還沒輪到時也照樣復原） */
  const { undo, redo, canUndo, canRedo } = useUndoRedo(useSplit);
  const savedAt = useSaveStatus(TOOL_ID);
  const saveError = useSaveError(TOOL_ID);
  const webp = useWebpSupport();
  const plan = usePlan();
  const image = useSplit((s) => s.data.image);
  useAssetCleanup();

  /* 圖片換了（重新整理、復原、開專案檔）：讀回原圖 */
  useEffect(() => {
    void ensureSource(image);
  }, [image]);

  /* 設定或圖片改了：進行中的切割停下來（F31） */
  const key = plan?.key ?? null;
  const imageId = image?.id ?? null;
  useEffect(() => {
    onPlanChanged(key, imageId);
  }, [key, imageId]);

  const shortcuts: Shortcut[] = [
    { keys: 'mod+z', label: S.undo, group: S.groupEdit, handler: undo },
    { keys: ['shift+mod+z', 'mod+y'], label: S.redo, group: S.groupEdit, handler: redo },
    {
      keys: 'mod+enter',
      label: S.shortcutSplit,
      group: S.groupSplit,
      allowInInput: true,
      handler: () => {
        if (plan && useRun.getState().status !== 'running') void startSplit(plan);
      },
    },
  ];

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
            getData={() => splitNow()}
            getFiles={() => assets.exportFiles(projectAssetIds(splitNow()))}
            confirmOpen={{
              title: S.openConfirmTitle,
              description: S.openConfirmDesc,
              confirmLabel: S.openConfirmLabel,
            }}
            openedMessage={S.projectOpened}
            onLoad={async (data, _file, files) => {
              const r = await importProject(data, files);
              useSplit.getState().replace(r.state);
              useRun.setState({
                status: 'idle',
                result: null,
                progress: null,
                error: null,
                selected: null,
              });
              return { warnings: [r.notSaved && S.imageNotSaved] };
            }}
            onReset={() => {
              useSplit.getState().replace(initialState());
              useRun.setState({
                status: 'idle',
                result: null,
                progress: null,
                error: null,
                selected: null,
              });
            }}
            resetText={{ title: S.resetTitle, description: S.resetDesc }}
            savedAt={savedAt}
            statusText={saveError ? S.saveFailed : undefined}
          />
        </>
      }
      settings={<Settings plan={plan} webpOk={webp !== false} />}
      preview={<Preview plan={plan} />}
    />
  );
}
