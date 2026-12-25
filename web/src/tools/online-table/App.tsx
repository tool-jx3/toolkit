import { Link2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Button, type Shortcut, ToolShell, useConfirm } from '@/ui';
import { IncomingNotice, MapInbox, usePlaceIncoming } from './incoming';
import { Doorway, goHome, Lobby, readInvite } from './Lobby';
import { Room } from './Room';
import { act, knock, saveNow, undo, useSession } from './session';
import { S } from './strings';
import { fitView, openDialog, remember, setMode, setPrefs, useBoard, usePrefs } from './ui';

export function App() {
  const phase = useSession((s) => s.phase);
  const shortcuts = useMemo<Shortcut[]>(() => {
    if (phase !== 'in') return [];
    const mode = (keys: string, m: Parameters<typeof setMode>[0], label: string): Shortcut => ({
      keys,
      label,
      group: '桌面',
      handler: () => setMode(m),
    });
    return [
      mode('v', 'move', '移動'),
      mode('m', 'measure', '量距離'),
      mode('p', 'ping', '指一下'),
      mode('d', 'draw', '畫線'),
      mode('e', 'erase', '擦掉線'),
      {
        keys: '0',
        label: '看整張地圖',
        group: '桌面',
        handler: () => {
          const { map } = useSession.getState().tables.meta;
          fitView(map.cols, map.rows);
        },
      },
      {
        keys: 'b',
        label: '立體／平面',
        group: '桌面',
        handler: () => {
          const solid = !usePrefs.getState().solid;
          setPrefs({ solid });
          const { map } = useSession.getState().tables.meta;
          fitView(map.cols, map.rows);
        },
      },
      {
        keys: 'Delete',
        label: '刪掉選到的東西',
        group: '桌面',
        handler: () => {
          const { picked } = useBoard.getState();
          if (!picked || picked.table === 'cards') return;
          act({ k: 'del', table: picked.table, id: picked.id });
          useBoard.setState({ picked: null });
        },
      },
      { keys: 'n', label: '下一位', group: '先攻', handler: () => act({ k: 'turn', go: 'next' }) },
      { keys: 'Mod+z', label: '回到桌面的上一步（開房間的人）', group: '桌面', handler: undo },
      { keys: 'Enter', label: '送出（聊天欄）；Shift+Enter 換行', group: '聊天' },
    ];
  }, [phase]);
  return (
    <ToolShell
      toolId="online-table"
      shortcuts={shortcuts}
      headerActions={
        phase === 'in' ? (
          <Button
            variant="primary"
            icon={<Link2 />}
            onClick={() => openDialog({ kind: 'invite' })}
            data-testid="invite"
          >
            邀請
          </Button>
        ) : null
      }
      usage={
        phase === 'in' ? undefined : (
          <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5">
            {S.usage.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        )
      }
      body={<Pages />}
    />
  );
}

function Pages() {
  const { phase, host, roomId } = useSession();
  const room = useSession((s) => s.tables.meta.room.name);
  const confirm = useConfirm();
  usePlaceIncoming();
  /* 打開邀請連結；在同一個分頁貼上另一個連結也算 */
  useEffect(() => {
    const read = () => {
      const id = readInvite(location.hash);
      const s = useSession.getState();
      if (id && !(s.roomId === id && s.phase !== 'lobby') && !s.host) void knock(id);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  /* 在房間裡時，關頁面前問一聲（開房的人一走大家都斷線） */
  useEffect(() => {
    if (phase !== 'in' || !host) return;
    const ask = (e: BeforeUnloadEvent) => {
      saveNow();
      const { members } = useSession.getState().tables;
      if (Object.values(members).filter((m) => m.online).length > 1) e.preventDefault();
    };
    /* 手機切走 App 時不一定有 beforeunload */
    const hide = () => {
      if (document.visibilityState === 'hidden') saveNow();
    };
    window.addEventListener('beforeunload', ask);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('beforeunload', ask);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [phase, host]);
  useEffect(() => {
    if (phase === 'in' && !host && room) remember(roomId, room);
  }, [phase, host, roomId, room]);
  useEffect(() => {
    if (phase === 'in') document.title = `${room}｜${S.name}`;
  }, [phase, room]);
  if (phase === 'lobby')
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <MapInbox />
        <IncomingNotice />
        <Lobby />
      </div>
    );
  if (phase === 'door') return <Doorway />;
  return (
    <Room
      onLeave={async () => {
        const others =
          Object.values(useSession.getState().tables.members).filter((m) => m.online).length - 1;
        if (
          host &&
          others > 0 &&
          !(await confirm({
            title: '關掉房間？',
            description: `還有 ${others} 個人在，他們會斷線。內容都會留著。`,
            confirmLabel: '關掉',
          }))
        )
          return;
        goHome();
      }}
    />
  );
}
