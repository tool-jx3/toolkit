/** 房間：左邊桌面、右邊面板與聊天；手機上桌面在上、所有分頁在下 */
import {
  BookOpen,
  Box,
  Eraser,
  Footprints,
  Hand,
  Layers,
  Map as MapIcon,
  Maximize,
  MessagesSquare,
  Minus,
  PanelTop,
  Pencil,
  Plus,
  RotateCcw,
  RotateCw,
  Ruler,
  Settings,
  Sparkles,
  Square,
  Swords,
  Target,
} from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { copyText } from '@/core/files';
import { isRoomId } from '@/core/peer';
import { qrMatrix } from '@/core/qr/encode';
import {
  Button,
  ColorField,
  cn,
  Dialog,
  IconButton,
  MenuButton,
  Notice,
  Slider,
  Tabs,
  TextInput,
  useMediaQuery,
  useToast,
} from '@/ui';
import { Board } from './board/Board';
import { clampCamera } from './board/camera';
import { Chat } from './Chat';
import { EditDialog } from './EditDialog';
import { CardsPanel, DeckDialog } from './panels/Cards';
import { MemosPanel } from './panels/Memos';
import { ImportDialog, PiecesPanel } from './panels/Pieces';
import { RoomPanel } from './panels/Room';
import { ScenesPanel } from './panels/Scenes';
import { BellDialog, ShowPanel, VoteCard, VoteDialog } from './panels/Show';
import { TurnButtons, TurnPanel } from './panels/Turn';
import { mayAdd } from './rights';
import { Bgm, Cutins, DiceLayer, Stands } from './Scenery';
import { errorBus, useIsGm, useMe, useSession } from './session';
import { startTalk, unread, useTalk } from './talk';
import { fitView, type Mode, openDialog, setMode, setPrefs, TILT, useBoard, usePrefs } from './ui';

type Side = 'chat' | 'pieces' | 'turn' | 'scene' | 'cards' | 'memos' | 'show' | 'room';

export function Room({ onLeave }: { onLeave: () => void }) {
  const wide = useMediaQuery('(min-width: 1024px)');
  const gm = useIsGm();
  const toast = useToast();
  const [side, setSide] = useState<Side>(wide ? 'pieces' : 'chat');
  const { dialog } = useBoard();
  const lost = useSession((s) => s.lost);
  const count = useUnread();
  /* 進房那一刻：之前的對話都算讀過 */
  const [ready, setReady] = useState(false);
  useEffect(() => {
    startTalk(useSession.getState().tables);
    setReady(true);
  }, []);
  useEffect(() => errorBus.on((text) => toast({ title: text, tone: 'danger' })), [toast]);
  const now = (wide && side === 'chat') || (!gm && side === 'scene') ? 'pieces' : side;
  const tab = (value: Side, label: string, icon: ReactNode, content: ReactNode) => ({
    value,
    label: (
      <span className="relative flex flex-col items-center gap-0.5 text-[11px] leading-none lg:text-xs [&_svg]:size-4.5">
        {icon}
        {label}
        {value === 'chat' && count ? (
          <span className="absolute -top-1.5 left-1/2 ml-1.5 rounded-full bg-accent px-1 text-[10px] leading-4 text-accent-contrast">
            {count}
          </span>
        ) : null}
      </span>
    ),
    content,
  });
  if (!ready) return null;
  return (
    <div
      className="flex flex-col gap-2 lg:h-[calc(100dvh-5.5rem)] lg:min-h-[560px] lg:flex-row"
      data-testid="room"
    >
      <div className="relative h-[52dvh] min-h-72 shrink-0 overflow-hidden rounded-lg border border-border [container-type:inline-size] lg:h-auto lg:min-w-0 lg:flex-1 lg:shrink">
        <Board>
          <Overlays />
        </Board>
        {lost ? (
          <Notice tone="warning" className="absolute inset-x-3 top-14 z-20 shadow-2">
            和 GM 斷線了。GM 回來時會自己連上，這一頁不要關。
          </Notice>
        ) : null}
      </div>
      <div className="flex h-[calc(48dvh)] min-h-96 min-w-0 flex-col gap-2 lg:h-auto lg:min-h-0 lg:w-[400px] lg:shrink-0 xl:w-[440px]">
        <div
          className={cn(
            'flex min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-surface',
            wide ? 'basis-[46%]' : 'flex-1',
          )}
        >
          <Tabs<Side>
            aria-label="房間的面板"
            value={now}
            onValueChange={setSide}
            className="flex min-h-0 flex-1 flex-col [&>[role=tabpanel]]:min-h-0 [&>[role=tabpanel]]:flex-1 [&>[role=tabpanel]]:overflow-y-auto [&>[role=tabpanel]]:pt-0"
            listClassName="shrink-0 justify-between gap-0 px-1 [&>button]:min-w-0 [&>button]:flex-1 [&>button]:px-1 [&>button]:py-2"
            items={[
              ...(wide
                ? []
                : [
                    tab(
                      'chat',
                      '聊天',
                      <MessagesSquare />,
                      <div className="flex h-full flex-col">
                        <Chat active={now === 'chat'} />
                      </div>,
                    ),
                  ]),
              tab(
                'pieces',
                '棋子',
                <Footprints />,
                <PiecesPanel onChat={() => setSide(wide ? 'pieces' : 'chat')} />,
              ),
              tab('turn', '先攻', <Swords />, <TurnPanel />),
              ...(gm ? [tab('scene', '場景', <MapIcon />, <ScenesPanel />)] : []),
              tab('cards', '牌', <Layers />, <CardsPanel />),
              tab('memos', '筆記', <BookOpen />, <MemosPanel />),
              tab('show', '演出', <Sparkles />, <ShowPanel />),
              tab('room', '房間', <Settings />, <RoomPanel onLeave={onLeave} />),
            ]}
          />
        </div>
        {wide ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-surface">
            <Chat />
          </div>
        ) : null}
      </div>
      {dialog?.kind === 'edit' ? (
        <EditDialog key={`${dialog.table}:${dialog.id}`} edit={dialog} />
      ) : null}
      {dialog?.kind === 'import' ? <ImportDialog /> : null}
      {dialog?.kind === 'deck' ? <DeckDialog /> : null}
      {dialog?.kind === 'vote' ? <VoteDialog /> : null}
      {dialog?.kind === 'bell' ? <BellDialog /> : null}
      {dialog?.kind === 'invite' ? <InviteDialog /> : null}
      <Bgm />
    </div>
  );
}
function useUnread(): number {
  const t = useSession((s) => s.tables);
  const me = useSession((s) => s.me);
  const { seen, since } = useTalk();
  return Object.keys(t.tabs).reduce((n, id) => n + unread(t, seen, since, me, id), 0);
}

/** 桌面上面的一層：立繪、骰子、切入、工具列、輪到誰、投票 */
function Overlays() {
  const stands = usePrefs((s) => s.stands);
  return (
    <>
      {stands ? <Stands /> : null}
      <DiceLayer />
      <Cutins />
      <div
        data-over
        className="absolute top-2 left-2 z-10 flex max-w-[calc(100%-1rem)] flex-col items-start gap-1.5"
      >
        <Tools />
      </div>
      <div
        data-over
        className="absolute top-2 right-2 z-10 flex flex-col items-end gap-1.5 max-sm:top-14"
      >
        <TurnBadge />
        <VoteCard />
      </div>
      <div data-over className="absolute right-2 bottom-2 z-10">
        <ViewButtons />
      </div>
    </>
  );
}
const BAR = 'flex items-center gap-0.5 rounded-lg border border-border bg-surface/95 p-1 shadow-2';

function Tools() {
  const t = useSession((s) => s.tables);
  const me = useMe();
  const { mode, pen } = useBoard();
  const gm = me.role === 'gm';
  const add = mayAdd(t, me);
  const list: [Mode, string, ReactNode][] = [
    ['move', '移動', <Hand key="i" />],
    ['measure', '量距離', <Ruler key="i" />],
    ...(me.role === 'watch'
      ? []
      : ([['ping', '指一下', <Target key="i" />]] as [Mode, string, ReactNode][])),
    ...(add
      ? ([
          ['draw', '畫線', <Pencil key="i" />],
          ['erase', gm ? '擦掉線' : '擦掉自己畫的線', <Eraser key="i" />],
        ] as [Mode, string, ReactNode][])
      : []),
  ];
  return (
    <>
      <div role="toolbar" aria-label="桌面工具" className={cn(BAR, 'flex-wrap')}>
        {list.map(([m, label, icon]) => (
          <IconButton
            key={m}
            label={label}
            icon={icon}
            size="sm"
            variant="ghost"
            pressed={mode === m}
            onClick={() => setMode(m)}
            data-testid={`mode-${m}`}
          />
        ))}
        {add ? (
          <MenuButton
            label="加"
            icon={<Plus />}
            size="sm"
            data-testid="add-menu"
            items={[
              {
                label: '棋子',
                icon: <Footprints />,
                onSelect: () => openDialog({ kind: 'edit', table: 'pieces', id: null }),
              },
              {
                label: '範圍',
                description: '法術、爆炸、視線',
                icon: <Target />,
                onSelect: () => openDialog({ kind: 'edit', table: 'areas', id: null }),
              },
              {
                label: '牌子',
                description: '寫字或放圖，可以蓋起來',
                icon: <PanelTop />,
                onSelect: () => openDialog({ kind: 'edit', table: 'notes', id: null }),
              },
              ...(gm
                ? [
                    {
                      label: '遮罩',
                      description: '在桌面上拉一個框，蓋住底下',
                      icon: <Square />,
                      onSelect: () => setMode('mask'),
                    },
                    {
                      label: '箱子、牆',
                      description: '在桌面上拉一個框，立體時有高度',
                      icon: <Box />,
                      onSelect: () => setMode('block'),
                    },
                    {
                      label: '一副牌',
                      icon: <Layers />,
                      onSelect: () => openDialog({ kind: 'deck' }),
                    },
                  ]
                : []),
            ]}
          />
        ) : null}
      </div>
      {mode === 'draw' ? (
        <div className={cn(BAR, 'gap-2 px-2')}>
          <ColorField
            className="w-32"
            aria-label="筆的顏色"
            value={pen.color}
            onChange={(color) => useBoard.setState({ pen: { ...pen, color } })}
          />
          <Slider
            className="w-32"
            aria-label="筆的粗細"
            value={pen.width}
            min={0.04}
            max={0.8}
            step={0.04}
            precision={2}
            showInput={false}
            onChange={(width) => useBoard.setState({ pen: { ...pen, width } })}
          />
        </div>
      ) : null}
      {mode === 'mask' || mode === 'block' ? (
        <p className="m-0 rounded-sm bg-black/75 px-2 py-1 text-sm text-white">
          在桌面上按住，拉出{mode === 'mask' ? '遮罩' : '箱子或牆'}的範圍
        </p>
      ) : null}
    </>
  );
}

function TurnBadge() {
  const t = useSession((s) => s.tables);
  const me = useMe();
  const { turn } = t.meta;
  if (turn.round === 0) return null;
  return (
    <div className={cn(BAR, 'gap-1.5 pl-3')} data-testid="turn-badge">
      <span className="text-sm">
        第 <b className="tabular-nums">{turn.round}</b> 輪
      </span>
      <b className="max-w-32 truncate">{t.pieces[turn.who]?.name ?? '？'}</b>
      {me.role === 'watch' ? null : <TurnButtons size="sm" />}
    </div>
  );
}

function ViewButtons() {
  const { cols, rows } = useSession((s) => s.tables.meta.map);
  const solid = usePrefs((s) => s.solid);
  const move = (v: { zoom?: number; yaw?: number }) =>
    useBoard.setState((s) => ({
      camera: clampCamera(
        { ...s.camera, zoom: s.camera.zoom * (v.zoom ?? 1), yaw: s.camera.yaw + (v.yaw ?? 0) },
        cols,
        rows,
      ),
    }));
  return (
    <div role="toolbar" aria-label="看桌面的角度" className={BAR}>
      <Button
        size="sm"
        icon={<Box />}
        pressed={solid}
        onClick={() => {
          setPrefs({ solid: !solid });
          useBoard.setState((s) => ({
            camera: { ...s.camera, tilt: solid ? 0 : TILT, yaw: solid ? 0 : 18 },
          }));
        }}
        data-testid="solid"
      >
        立體
      </Button>
      {solid ? (
        <>
          <IconButton
            label="往左轉"
            icon={<RotateCcw />}
            size="sm"
            variant="ghost"
            onClick={() => move({ yaw: 15 })}
          />
          <IconButton
            label="往右轉"
            icon={<RotateCw />}
            size="sm"
            variant="ghost"
            onClick={() => move({ yaw: -15 })}
          />
        </>
      ) : null}
      <IconButton
        label="縮小"
        icon={<Minus />}
        size="sm"
        variant="ghost"
        onClick={() => move({ zoom: 1 / 1.25 })}
      />
      <IconButton
        label="放大"
        icon={<Plus />}
        size="sm"
        variant="ghost"
        onClick={() => move({ zoom: 1.25 })}
      />
      <IconButton
        label="看整張地圖"
        icon={<Maximize />}
        size="sm"
        variant="ghost"
        onClick={() => fitView(cols, rows)}
        data-testid="fit"
      />
    </div>
  );
}

export const inviteUrl = (roomId: string): string =>
  `${location.origin}${location.pathname}#room=${roomId}`;
function InviteDialog() {
  const { roomId, net, host } = useSession();
  const toast = useToast();
  const field = useRef<HTMLInputElement>(null);
  const ok = isRoomId(roomId) && (!host || net === 'ready');
  const url = inviteUrl(roomId);
  const qr = ok ? qrMatrix(url) : null;
  return (
    <Dialog open size="sm" title="邀請玩家" onOpenChange={(open) => !open && openDialog(null)}>
      {ok ? (
        <div className="flex flex-col gap-3">
          <p className="m-0">把連結傳給玩家，打開就能進來。同一間房間的連結不會變，下次還能用。</p>
          <div className="flex gap-1.5">
            <TextInput
              ref={field}
              readOnly
              className="min-w-0 flex-1"
              aria-label="邀請連結"
              value={url}
              onFocus={(e) => e.currentTarget.select()}
              data-testid="invite-url"
            />
            <Button
              variant="primary"
              onClick={async () => {
                if (await copyText(url)) toast({ title: '連結複製好了', tone: 'success' });
                else field.current?.select();
              }}
            >
              複製連結
            </Button>
          </div>
          {qr ? (
            <svg
              viewBox={`-3 -3 ${qr.size + 6} ${qr.size + 6}`}
              className="size-48 self-center rounded-sm bg-white"
              shapeRendering="crispEdges"
              role="img"
              aria-label="邀請連結的 QR code"
            >
              <path
                fill="#000"
                d={Array.from(
                  { length: qr.size * qr.size },
                  (_, i) => [i % qr.size, Math.floor(i / qr.size)] as const,
                )
                  .filter(([x, y]) => qr.dark(y, x))
                  .map(([x, y]) => `M${x} ${y}h1v1h-1z`)
                  .join('')}
              />
            </svg>
          ) : null}
          <p className="m-0 text-sm text-text-muted">
            只傳給認識的人：有連結的人都進得來，要擋人就在「房間」分頁設密碼。
          </p>
        </div>
      ) : net === 'off' ? (
        <Notice tone="danger">
          連不上配對用的伺服器，現在只有這個瀏覽器的其他分頁進得來。檢查網路後，把房間關掉再打開一次。
        </Notice>
      ) : (
        <p className="m-0" aria-live="polite">
          正在準備連結…
        </p>
      )}
    </Dialog>
  );
}
