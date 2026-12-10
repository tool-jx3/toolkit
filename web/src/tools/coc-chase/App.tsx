/**
 * CoC 追逐面板：《克蘇魯的呼喚》7 版追逐規則的 KP 輔助工具。標準規則（規則書第 7 章：速度檢定、地點軌、
 * 依 DEX 的順序、移動行動與欠下的行動、險境與障礙、衝突、載具、中途加入）與簡易規則（《Keeper Companion》的
 * 移動點數）。每一步都寫進日誌、都能復原；面板內擲骰或複製 CCFOLIA 的指令讓玩家擲、再填回骰值。
 *
 * 版面：≥ 1024 px 兩欄（狀態、地點軌、輪到的人、參與者｜日誌、擲骰、卡庫、準備檔、速查；右欄固定在畫面上）；
 * 更窄時由上而下。規格：docs/refactor/specs/coc-chase.md。
 */
import { Redo2, Undo2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { downloadText } from '@/core/files';
import { resetToolStore, serializeProject, useSaveStatus, useUndoRedo } from '@/core/storage';
import {
  IconButton,
  ProjectMenu,
  type Shortcut,
  type ToastOptions,
  ToolShell,
  UsageSection,
  useToast,
  withShortcut,
} from '@/ui';
import { doEndRound, doMoveCurrent } from './actions';
import { Alerts, StatusBar, Track } from './Board';
import { Dialogs } from './Dialogs';
import { Members } from './Members';
import { type ChaseData, DATA_VERSION, sanitizeData, TOOL_ID } from './model';
import { SetupPanel, SimpleTurn, TurnPanel } from './Play';
import { SidePanel } from './SidePanel';
import { startTabSync, useChase, useUi } from './store';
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
      <p>{S.usage.note}</p>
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
      serializeProject(TOOL_ID, DATA_VERSION, useChase.getState().data),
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

function PlayArea() {
  const mode = useChase((s) => s.data.mode);
  const round = useChase((s) => s.data.round);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <StatusBar />
      <Alerts />
      <Track />
      {!round ? <SetupPanel /> : mode === 'simple' ? <SimpleTurn /> : <TurnPanel />}
      <Members />
    </div>
  );
}

export function App() {
  const savedAt = useSaveStatus(TOOL_ID);
  const { undo, redo, canUndo, canRedo } = useUndoRedo(useChase);
  useEffect(() => startTabSync(), []);

  const shortcuts = useMemo<Shortcut[]>(
    () => [
      {
        keys: 'm',
        label: S.keys.move,
        group: S.keys.play,
        handler: (e) => {
          if ((e as KeyboardEvent | undefined)?.repeat) return;
          doMoveCurrent();
        },
      },
      {
        keys: 'e',
        label: S.keys.endRound,
        group: S.keys.play,
        handler: (e) => {
          if ((e as KeyboardEvent | undefined)?.repeat) return;
          const d = useChase.getState().data;
          if (d.mode === 'standard' && d.round && !d.over) doEndRound();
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
      <ProjectMenu<ChaseData>
        toolId={TOOL_ID}
        version={DATA_VERSION}
        maxVersion={DATA_VERSION}
        getData={() => useChase.getState().data}
        saveFileName={fileName}
        onLoad={(raw) => {
          const d = sanitizeData(raw);
          if (!d) return false;
          useChase.getState().replace(d);
          useUi.setState({ dialog: null, hint: null });
          return true;
        }}
        onReset={() => {
          resetToolStore(useChase, { clearHistory: false });
          useUi.setState({ dialog: null, hint: null });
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
      body={
        <>
          <ToastBridge />
          <UsageSection persistKey={TOOL_ID}>
            <Usage />
          </UsageSection>
          <div className="grid min-w-0 grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
            <PlayArea />
            <div className="flex min-w-0 flex-col gap-3 lg:sticky-pane">
              <SidePanel />
            </div>
          </div>
          <Dialogs />
        </>
      }
    />
  );
}
