/** 聊天：分頁、訊息、輸入欄、骰子與聊天面板 */
import { ArrowDown, Dices, Eye, ListChecks, Lock, Send, Trash2 } from 'lucide-react';
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { COMMON, openSystem, QUICK, useGuides } from '@/core/bcdice';
import { Button, cn, IconButton, Notice, Select, TextArea } from '@/ui';
import type { Message, Outcome, Piece } from './model';
import { Avatar } from './picture';
import { canSpeakAs } from './say';
import { act, talk, useMe, useSession } from './session';
import { inTab, putText, unread, useTalk } from './talk';

const PAGE = 120;
const TONE: Record<Outcome, string> = {
  critical: 'border-warning bg-warning-soft',
  success: 'border-success bg-success-soft',
  failure: 'border-border-strong bg-surface-2',
  fumble: 'border-danger bg-danger-soft',
  plain: 'border-border bg-surface-2',
};
const clock = (at: number) =>
  new Date(at).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });

const Said = memo(function Said({
  m,
  mine,
  gm,
  names,
}: {
  m: Message;
  mine: boolean;
  gm: boolean;
  names: string;
}) {
  if (!m.by)
    return (
      <li className="py-0.5 text-center text-xs text-text-muted" data-testid="message">
        {m.text}
      </li>
    );
  const whisper = m.to.length > 0;
  return (
    <li
      data-testid="message"
      className={cn(
        'group relative flex gap-2 rounded-sm px-1.5 py-1 hover:bg-surface-2/60',
        whisper && 'bg-accent-soft',
      )}
    >
      <Avatar image={m.image} name={m.name} color={m.color} size={34} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-1.5 text-sm">
          <span
            className="size-2 shrink-0 self-center rounded-full"
            style={{ background: m.color }}
            aria-hidden
          />
          <span className="min-w-0 truncate font-bold">{m.name}</span>
          {whisper ? <span className="shrink-0 text-xs text-accent">只給 {names}</span> : null}
          <span className="ml-auto shrink-0 text-xs text-text-muted tabular-nums">
            {clock(m.at)}
          </span>
        </div>
        {m.text ? (
          <p className="m-0 leading-relaxed break-words whitespace-pre-wrap">{m.text}</p>
        ) : null}
        {m.masked ? (
          <p className="m-0 text-text-muted">祕密擲骰（只有本人和 GM 看得到結果）</p>
        ) : m.dice ? (
          <p
            data-testid="dice-result"
            data-outcome={m.dice.outcome}
            className={cn(
              'm-0 mt-0.5 rounded-sm border-l-3 px-2 py-1 leading-snug break-words whitespace-pre-wrap',
              TONE[m.dice.outcome],
            )}
          >
            {m.dice.text}
          </p>
        ) : null}
        {m.secret && !m.masked ? (
          <div className="mt-1 flex items-center gap-2 text-xs text-text-muted">
            <Lock className="size-3.5" aria-hidden />
            祕密擲骰
            {mine || gm ? (
              <Button size="sm" icon={<Eye />} onClick={() => act({ k: 'show', id: m.id })}>
                公開結果
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      {gm || (mine && !m.dice) ? (
        <IconButton
          label="刪掉這一則"
          icon={<Trash2 />}
          size="sm"
          className="absolute top-0.5 right-10 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          onClick={() => act({ k: 'unsay', id: m.id })}
        />
      ) : null}
    </li>
  );
});

export function Chat({ active = true }: { active?: boolean }) {
  const t = useSession((s) => s.tables);
  const me = useMe();
  const { tab, seen, since } = useTalk();
  const tabs = Object.values(t.tabs).sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1));
  const now = t.tabs[tab] ? tab : (tabs[0]?.id ?? 'main');
  const list = inTab(t, now);
  const [pages, setPages] = useState(1);
  const shown = list.slice(-PAGE * pages);
  const box = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const [away, setAway] = useState(false);
  const last = list.at(-1);

  // biome-ignore lint/correctness/useExhaustiveDependencies: 有新的一則、換分頁、打開聊天時捲到底
  useLayoutEffect(() => {
    if (box.current && (stick.current || last?.by === me.id))
      box.current.scrollTop = box.current.scrollHeight;
  }, [last?.id, now, active]);
  useEffect(() => {
    if (active && last && last.n > (useTalk.getState().seen[now] ?? 0))
      useTalk.setState((s) => ({ seen: { ...s.seen, [now]: last.n } }));
  }, [active, last, now]);

  const pickTab = (id: string) => {
    stick.current = true;
    setPages(1);
    setAway(false);
    useTalk.setState({ tab: id });
  };
  return (
    <section className="flex min-h-0 flex-1 flex-col" aria-label="聊天">
      <div
        role="tablist"
        aria-label="聊天分頁"
        className="flex shrink-0 gap-1 overflow-x-auto border-b border-border px-2 pt-1.5"
      >
        {tabs.map((v, i) => {
          const n = v.id === now && active ? 0 : unread(t, seen, since, me.id, v.id);
          return (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={v.id === now}
              tabIndex={v.id === now ? 0 : -1}
              className={cn(
                'flex min-h-9 shrink-0 items-center gap-1 rounded-t-sm border border-b-0 px-3 text-sm',
                v.id === now
                  ? 'border-border bg-surface-2 font-bold'
                  : 'border-transparent text-text-muted hover:text-text',
              )}
              onClick={() => pickTab(v.id)}
              onKeyDown={(e) => {
                const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
                if (!d) return;
                pickTab(tabs[(i + d + tabs.length) % tabs.length]!.id);
                (
                  (d > 0
                    ? e.currentTarget.nextElementSibling
                    : e.currentTarget.previousElementSibling) as HTMLElement | null
                )?.focus();
              }}
            >
              {v.name}
              {n ? (
                <span className="rounded-full bg-accent px-1.5 text-xs text-accent-contrast tabular-nums">
                  {n}
                  <span className="sr-only">則沒讀</span>
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <div className="relative min-h-0 flex-1">
        <div
          ref={box}
          className="absolute inset-0 overflow-y-auto overscroll-contain px-1 py-2"
          onScroll={(e) => {
            const b = e.currentTarget;
            stick.current = b.scrollHeight - b.scrollTop - b.clientHeight < 60;
            setAway(!stick.current);
          }}
        >
          {list.length > shown.length ? (
            <div className="pb-2 text-center">
              <Button size="sm" onClick={() => setPages((v) => v + 2)}>
                看更早的（還有 {list.length - shown.length} 則）
              </Button>
            </div>
          ) : null}
          {list.length === 0 ? (
            <p className="m-0 px-3 py-6 text-center text-text-muted">
              還沒有人說話。直接打字，或打 2D6 擲骰。
            </p>
          ) : null}
          <ol
            className="m-0 flex list-none flex-col gap-1 p-0"
            aria-live="polite"
            data-testid="messages"
          >
            {shown.map((m) => (
              <Said
                key={m.id}
                m={m}
                mine={m.by === me.id}
                gm={me.role === 'gm'}
                names={m.to
                  .map((id) => (id === me.id ? '你' : (t.members[id]?.name ?? '離開的人')))
                  .join('、')}
              />
            ))}
          </ol>
        </div>
        {away ? (
          <Button
            size="sm"
            icon={<ArrowDown />}
            className="absolute bottom-2 left-1/2 -translate-x-1/2 shadow-2"
            onClick={() =>
              box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' })
            }
          >
            到最新的
          </Button>
        ) : null}
      </div>
      <Composer tab={now} />
    </section>
  );
}

const sentBefore: string[] = [];

function Composer({ tab }: { tab: string }) {
  const t = useSession((s) => s.tables);
  const me = useMe();
  const { piece, to, text, focus } = useTalk();
  const [tray, setTray] = useState<'dice' | 'palette' | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const back = useRef(0);
  useEffect(() => {
    if (focus > 0) field.current?.focus();
  }, [focus]);
  const voices = Object.values(t.pieces)
    .filter((p) => p.place !== 'grave' && canSpeakAs(p, me))
    .sort(
      (a, b) =>
        Number(b.owner === me.id) - Number(a.owner === me.id) ||
        a.name.localeCompare(b.name, 'zh-Hant'),
    );
  const as = voices.find((p) => p.id === piece) ?? null;
  const others = Object.values(t.members).filter(
    (m) => m.id !== me.id && (m.online || to.includes(m.id)),
  );
  if (me.role === 'watch' && !t.tabs[tab]?.open)
    return (
      <p className="m-0 border-t border-border p-3 text-center text-text-muted">
        觀眾只能看這個分頁。
      </p>
    );

  const say = (what: string) => {
    const line = what.trim();
    if (!line) return;
    talk({ tab, piece: as?.id ?? '', text: line, to });
    if (sentBefore.at(-1) !== line) sentBefore.push(line);
    if (sentBefore.length > 50) sentBefore.shift();
    back.current = 0;
  };
  const send = () => {
    say(text);
    useTalk.setState({ text: '' });
  };
  return (
    <div className="flex shrink-0 flex-col gap-1.5 border-t border-border p-2">
      {tray === 'dice' ? <DiceTray onPick={say} /> : null}
      {tray === 'palette' && as ? <PaletteTray p={as} onPick={say} /> : null}
      <div className="flex items-center gap-1.5">
        <Avatar
          image={as?.image ?? ''}
          name={as?.name ?? me.name}
          color={as?.color ?? me.color}
          size={32}
        />
        <Select
          size="sm"
          className="min-w-0 flex-1"
          aria-label="用誰說話"
          value={as?.id ?? 'me'}
          onValueChange={(v) => useTalk.setState({ piece: v === 'me' ? '' : v })}
          options={[
            { value: 'me', label: `${me.name}（自己）` },
            ...voices.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
        <Select
          size="sm"
          className={cn('min-w-0 flex-1', to.length > 0 && 'border-accent')}
          aria-label="說給誰聽"
          value={to[0] ?? 'all'}
          onValueChange={(v) => useTalk.setState({ to: v === 'all' ? [] : [v] })}
          options={[
            { value: 'all', label: '說給大家' },
            ...others.map((m) => ({ value: m.id, label: `只給 ${m.name}` })),
          ]}
        />
        <IconButton
          label="骰子與指令"
          icon={<Dices />}
          pressed={tray === 'dice'}
          onClick={() => setTray(tray === 'dice' ? null : 'dice')}
        />
        {as?.palette.trim() ? (
          <IconButton
            label={`${as.name}的聊天面板`}
            icon={<ListChecks />}
            pressed={tray === 'palette'}
            onClick={() => setTray(tray === 'palette' ? null : 'palette')}
          />
        ) : null}
      </div>
      <div className="flex items-end gap-1.5">
        <TextArea
          ref={field}
          rows={2}
          className="min-h-0 flex-1 resize-none"
          aria-label="要說的話或擲骰指令"
          placeholder="說話，或打 2D6+3 擲骰"
          value={text}
          maxLength={4000}
          onChange={(e) => useTalk.setState({ text: e.target.value })}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            } else if (
              e.key === 'ArrowUp' &&
              (text === '' || back.current > 0) &&
              back.current < sentBefore.length
            ) {
              e.preventDefault();
              back.current += 1;
              useTalk.setState({ text: sentBefore.at(-back.current)! });
            } else if (e.key === 'ArrowDown' && back.current > 0) {
              e.preventDefault();
              back.current -= 1;
              useTalk.setState({ text: back.current ? sentBefore.at(-back.current)! : '' });
            }
          }}
        />
        <Button
          variant="primary"
          icon={<Send />}
          onClick={send}
          disabled={!text.trim()}
          data-testid="say"
        >
          送出
        </Button>
      </div>
    </div>
  );
}

const SIDES = [4, 6, 8, 10, 12, 20, 100] as const;
function DiceTray({ onPick }: { onPick: (command: string) => void }) {
  const system = useSession((s) => s.tables.meta.room.system);
  const own = useSession((s) => s.tables.dice);
  const { guides, error } = useGuides();
  const [count, setCount] = useState(1);
  const [more, setMore] = useState(false);
  useEffect(() => {
    if (more) void openSystem(system);
  }, [more, system]);
  const quick = QUICK[system] ?? COMMON;
  const cell =
    'rounded-sm border border-border bg-surface-2 px-2 py-1 text-left hover:border-accent';
  return (
    <div
      className="flex max-h-56 flex-col gap-2 overflow-y-auto rounded-sm border border-border p-2 text-sm"
      data-testid="dice-tray"
    >
      <div className="flex flex-wrap items-center gap-1">
        <Select
          size="sm"
          className="w-20"
          aria-label="幾顆"
          value={String(count)}
          onValueChange={(v) => setCount(Number(v))}
          options={[1, 2, 3, 4, 5, 6, 8, 10].map((n) => ({ value: String(n), label: `${n} 顆` }))}
        />
        {SIDES.map((s) => (
          <button
            key={s}
            type="button"
            className={cn(cell, 'min-h-8 min-w-11 text-center font-bold')}
            onClick={() => onPick(`${count}D${s}`)}
          >
            D{s}
          </button>
        ))}
      </div>
      <ul className="m-0 grid list-none grid-cols-1 gap-1 p-0 min-[420px]:grid-cols-2">
        {quick.map(([command, what]) => (
          <li key={command} className="contents">
            <button
              type="button"
              className={cn(cell, 'flex min-w-0 flex-col')}
              onClick={() => putText(command)}
            >
              <span className="truncate font-mono font-bold">{command}</span>
              <span className="truncate text-xs text-text-muted">{what}</span>
            </button>
          </li>
        ))}
        {Object.values(own)
          .filter((d) => d.cmd)
          .map((d) => (
            <li key={d.id} className="contents">
              <button
                type="button"
                className={cn(cell, 'flex min-w-0 flex-col')}
                onClick={() => onPick(d.cmd)}
              >
                <span className="truncate font-bold">{d.cmd}</span>
                <span className="truncate text-xs text-text-muted">自訂表：{d.name}</span>
              </button>
            </li>
          ))}
      </ul>
      <Button size="sm" onClick={() => setMore(!more)} aria-expanded={more}>
        {more ? '收起說明' : '這個系統的完整說明'}
      </Button>
      {more ? (
        guides[system] ? (
          <pre className="m-0 text-xs whitespace-pre-wrap">{guides[system].help}</pre>
        ) : error ? (
          <Notice tone="danger">{error}</Notice>
        ) : (
          <p className="m-0 text-text-muted">載入中…</p>
        )
      ) : null}
    </div>
  );
}

/** 棋子的聊天面板：按一行放進輸入框，按兩下直接送出 */
function PaletteTray({ p, onPick }: { p: Piece; onPick: (line: string) => void }) {
  const lines = p.palette
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^\/\//.test(l));
  return (
    <ul
      className="m-0 flex max-h-56 list-none flex-col gap-px overflow-y-auto rounded-sm border border-border p-1"
      data-testid="palette"
    >
      {lines.map((l, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 同一行可以出現兩次，順序就是身分
        <li key={i} className="flex items-stretch">
          <button
            type="button"
            className="min-w-0 flex-1 truncate rounded-sm px-2 py-1 text-left text-sm hover:bg-surface-2"
            onClick={() => putText(l)}
          >
            {l}
          </button>
          <IconButton
            label={`送出「${l.slice(0, 30)}」`}
            icon={<Send />}
            size="sm"
            noTooltip
            variant="ghost"
            onClick={() => onPick(l)}
          />
        </li>
      ))}
    </ul>
  );
}
