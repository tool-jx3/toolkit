/**
 * 探索回合與隨機遭遇：系統通用的「時間經過＋隨機事件」。推進回合（遊戲時間、時間軌）、每 N 回合的遭遇檢定、
 * 從遭遇表抽一列並擲好數量、計時器（真實時間／遊戲時間）、5e 的 XP 分配（選用）。
 *
 * 版面：ToolShell 的設定欄（回合與檢定｜遭遇表｜5e 的 XP）＋進行的區域（預覽欄；窄畫面在上面）。
 * 規格：docs/refactor/specs/explore-turns.md。
 */
import { Redo2, Undo2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { downloadText } from '@/core/files';
import { resetToolStore, serializeProject, useSaveStatus, useUndoRedo } from '@/core/storage';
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
import { doAdvance } from './actions';
import { DATA_VERSION, type ExploreData, sanitizeData, TOOL_ID } from './model';
import { PlayPanel } from './PlayPanel';
import { silent, startTabSync, useExplore, useUi } from './store';
import { S } from './strings';
import { TablesPanel } from './TablesPanel';
import { TurnSettings } from './TurnSettings';
import { XpPanel } from './XpPanel';

function Usage() {
  return (
    <>
      <p>{S.usage.intro}</p>
      <ol>
        {S.usage.steps.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ol>
    </>
  );
}

const fileName = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${S.project.fileName}_${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`;
};

/** 快捷鍵在 ToolShell 的通知範圍外綁定：由頁面裡的元件把 toast 交出來 */
const toastRef: { current: ((o: ToastOptions) => void) | null } = { current: null };
function ToastBridge() {
  toastRef.current = useToast();
  return null;
}

function saveProjectNow() {
  try {
    const name = fileName();
    downloadText(
      serializeProject(TOOL_ID, DATA_VERSION, useExplore.getState().data),
      name,
      'application/json',
    );
    toastRef.current?.({ title: S.toast.saved, description: name, tone: 'success' });
  } catch (e) {
    toastRef.current?.({
      title: S.toast.saveFailed,
      description: e instanceof Error ? e.message : String(e),
      tone: 'danger',
    });
  }
}

/**
 * 真實時間的計時器到時間了：記成結束（不列入復原）並通知。開頁時發現離開期間結束的，通知「離開的時候…結束了」。
 * 同一個計時器的同一次倒數只通知一次（復原回到還在跑的狀態時不再通知）。
 */
function useRealTimerWatch() {
  useEffect(() => {
    const told = new Set<string>();
    let first = true;
    const tick = () => {
      const now = Date.now();
      const due = useExplore
        .getState()
        .data.timers.filter((t) => t.mode === 'real' && t.endsAt !== null && t.endsAt <= now);
      const away = first;
      first = false;
      if (!due.length) return;
      const fresh = due.filter((t) => !told.has(`${t.id}:${t.endsAt}`));
      for (const t of due) told.add(`${t.id}:${t.endsAt}`);
      const ids = new Set(due.map((t) => t.id));
      silent((d) => {
        for (const t of d.timers) {
          if (!ids.has(t.id)) continue;
          t.left = 0;
          t.endsAt = null;
        }
      });
      if (fresh.length)
        toastRef.current?.({
          title: (away ? S.toast.endedAway : S.toast.ended)(fresh.map((t) => t.name)),
          tone: 'warning',
          duration: 10_000,
        });
    };
    /* 第一次等通知的元件掛好再檢查 */
    const first0 = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first0);
      clearInterval(id);
    };
  }, []);
}

export function App() {
  const savedAt = useSaveStatus(TOOL_ID);
  const { undo, redo, canUndo, canRedo } = useUndoRedo(useExplore);
  useEffect(() => startTabSync(), []);
  useRealTimerWatch();

  const shortcuts = useMemo<Shortcut[]>(
    () => [
      {
        keys: 'space',
        label: S.keys.advance,
        group: S.keys.play,
        handler: (e) => {
          if ((e as KeyboardEvent | undefined)?.repeat) return;
          if (toastRef.current) doAdvance(toastRef.current);
        },
      },
      { keys: 'mod+z', label: S.undo, group: S.keys.edit, handler: undo },
      { keys: ['shift+mod+z', 'mod+y'], label: S.redo, group: S.keys.edit, handler: redo },
      {
        keys: 'mod+s',
        label: S.keys.save,
        group: S.keys.file,
        handler: saveProjectNow,
        allowInInput: true,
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
      <ProjectMenu<ExploreData>
        toolId={TOOL_ID}
        version={DATA_VERSION}
        maxVersion={DATA_VERSION}
        getData={() => useExplore.getState().data}
        saveFileName={fileName}
        onLoad={(raw) => {
          const d = sanitizeData(raw);
          if (!d) return false;
          useExplore.getState().replace(d);
          useUi.setState({ rolling: null, editing: null });
          return true;
        }}
        onReset={() => {
          resetToolStore(useExplore, { clearHistory: false });
          useUi.setState({ rolling: null, editing: null });
        }}
        savedAt={savedAt}
        resetText={{
          label: S.project.resetLabel,
          title: S.project.resetTitle,
          description: S.project.resetDescription,
        }}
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
        <>
          <ToastBridge />
          <UsageSection persistKey={TOOL_ID}>
            <Usage />
          </UsageSection>
          <Tabs
            aria-label={S.settings.aria}
            items={[
              { value: 'turn', label: S.settings.tabs.turn, content: <TurnSettings /> },
              { value: 'tables', label: S.settings.tabs.tables, content: <TablesPanel /> },
              { value: 'xp', label: S.settings.tabs.xp, content: <XpPanel /> },
            ]}
          />
        </>
      }
      preview={<PlayPanel />}
    />
  );
}
