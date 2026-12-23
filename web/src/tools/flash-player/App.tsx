import { type ReactNode, useEffect, useMemo } from 'react';
import { playbackShortcuts, type Shortcut, Tabs, ToolShell, useToast } from '@/ui';
import { reload, setTab, setToaster, togglePlay } from './actions';
import { ClipView, clipKeys } from './ClipView';
import { Contents } from './Contents';
import { Player } from './Player';
import { FilePanel, Landing, RecordPanel, TrimPanel } from './panels';
import { type PanelTab, TOOL_ID, useSession, useSettings } from './store';
import { S } from './strings';

const USAGE = (
  <>
    <ol>
      {S.usage.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ol>
    <p>{S.about}</p>
  </>
);

/** 把 ToolShell 裡的通知交給 actions（錄製不在元件裡進行） */
function ToastBridge() {
  const toast = useToast();
  useEffect(() => {
    setToaster(toast);
    return () => setToaster(null);
  }, [toast]);
  return null;
}

function Settings() {
  const tab = useSession((s) => s.tab);
  const hasClip = useSession((s) => !!s.clip);
  const page = (content: ReactNode) => <div className="flex flex-col gap-3">{content}</div>;
  return (
    <Tabs<PanelTab>
      aria-label={S.tabsLabel}
      value={tab}
      onValueChange={setTab}
      items={[
        { value: 'file', label: S.tabs.file, content: page(<FilePanel />) },
        { value: 'record', label: S.tabs.record, content: page(<RecordPanel />) },
        { value: 'trim', label: S.tabs.trim, content: page(<TrimPanel />), disabled: !hasClip },
        { value: 'contents', label: S.tabs.contents, content: page(<Contents />) },
      ]}
    />
  );
}

declare global {
  interface Window {
    __flashPlayer?: unknown;
  }
}

export function App() {
  const open = useSession((s) => !!s.movie);
  const trimming = useSession((s) => s.tab === 'trim' && !!s.clip);

  /* 測試與對等驗證用 */
  useEffect(() => {
    window.__flashPlayer = {
      session: useSession.getState,
      settings: () => useSettings.getState().data,
    };
  }, []);

  const shortcuts = useMemo<Shortcut[]>(
    () =>
      playbackShortcuts({
        toggle: () => (clipKeys.toggle ?? togglePlay)(),
        rewind: () => {
          if (clipKeys.rewind) clipKeys.rewind();
          else if (!useSession.getState().recording) void reload(false);
        },
      }),
    [],
  );

  return (
    <ToolShell
      toolId={TOOL_ID}
      usage={USAGE}
      shortcuts={shortcuts}
      body={
        open ? undefined : (
          <>
            <ToastBridge />
            <Landing />
          </>
        )
      }
      settings={
        <>
          <ToastBridge />
          <Settings />
        </>
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          {trimming ? <ClipView /> : null}
          <Player hidden={trimming} />
        </div>
      }
    />
  );
}
