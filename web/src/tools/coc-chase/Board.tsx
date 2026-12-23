/**
 * 進行的區域上半：狀態列（規則、輪、輪到誰、結束這一輪、突發險境、結束追逐、重新開始）、提醒（DEX 同值、可能逃掉、
 * 太慢、直接逃掉、簡易規則的結果）、地點軌（地點、朗讀文字、地點之間的險境與障礙、站在上面的人）。
 */
import { Flag, Plus, RotateCcw, SkipForward } from 'lucide-react';
import { Fragment } from 'react';
import { Button, cn, Notice, useConfirm, useToast } from '@/ui';
import { currentActor, doEndRound, rewindChase } from './actions';
import { LIMITS, type Member, spotLabel } from './model';
import { mvpEnd } from './simple';
import {
  confirmTie,
  contactSpots,
  findMember,
  finishChase,
  insertSpot,
  openTies,
  rollTies,
  suddenHazard,
} from './standard';
import { doStep, useChase, useUi } from './store';
import { S } from './strings';

export function StatusBar() {
  const d = useChase((s) => s.data);
  const confirm = useConfirm();
  const simple = d.mode === 'simple';
  const now = currentActor(d);
  const over = simple ? !!d.mvp.outcome : d.over;
  const running = d.round > 0;
  const T = S.status;
  return (
    <section
      className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3"
      aria-label={S.title}
      data-testid="status"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-col">
          <span className="text-xs text-muted">
            {T.mode(S.mode[d.mode])}
            {d.title ? `・${d.title}` : ''}
          </span>
          <strong className="text-lg tabular-nums" data-testid="round">
            {running ? T.round(d.round) : T.setup}
          </strong>
        </div>
        <div className="min-w-0 flex-1 text-sm font-medium" data-testid="turn" aria-live="polite">
          {over ? T.over : now ? T.turn(now.name) : running ? T.allActed : ''}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {running && !simple && !over ? (
            <Button
              size="sm"
              variant={now ? 'secondary' : 'primary'}
              icon={<SkipForward />}
              onClick={doEndRound}
              data-testid="end-round"
            >
              {T.endRound}
            </Button>
          ) : null}
          {running && !over ? (
            <Button
              size="sm"
              variant="ghost"
              icon={<Flag />}
              onClick={async () => {
                if (
                  await confirm({
                    title: T.endTitle,
                    description: T.endDesc,
                    confirmLabel: T.endChase,
                  })
                )
                  doStep((x) => (x.mode === 'simple' ? mvpEnd(x, '') : finishChase(x)));
              }}
            >
              {T.endChase}
            </Button>
          ) : null}
          {running || over ? (
            <Button
              size="sm"
              variant="ghost"
              icon={<RotateCcw />}
              onClick={async () => {
                const ok = await confirm(
                  simple
                    ? { title: T.restartTitle, description: T.restartDesc, confirmLabel: T.restart }
                    : {
                        title: T.restartStdTitle,
                        description: T.restartStdDesc,
                        confirmLabel: T.restartStd,
                      },
                );
                if (ok) rewindChase();
              }}
            >
              {simple ? T.restart : T.restartStd}
            </Button>
          ) : null}
        </div>
      </div>
      {running && !simple && !over ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2 text-sm">
          <span className="font-medium">{T.sudden}</span>
          <span className="text-muted" data-testid="sudden">
            {T.suddenNext(d.std.caller)}
          </span>
          <Button
            size="sm"
            variant="ghost"
            disabled={d.std.caller === 'players'}
            onClick={() => doStep((x) => suddenHazard(x, 'keeper'))}
          >
            {T.keeperCalls}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={d.std.caller === 'keeper'}
            onClick={() => doStep((x) => suddenHazard(x, 'players'))}
          >
            {T.playersCalls}
          </Button>
        </div>
      ) : null}
    </section>
  );
}

export function Alerts() {
  const d = useChase((s) => s.data);
  const toast = useToast();
  const A = S.alerts;
  if (d.mode === 'simple') {
    return d.mvp.outcome ? (
      <Notice tone="success">
        <span data-testid="outcome">{d.mvp.outcome}</span>
      </Notice>
    ) : null;
  }
  const name = (id: string) => findMember(d, id)?.name ?? id;
  const ties = d.round ? openTies(d) : [];
  const rows: React.ReactNode[] = [];
  for (const tie of ties) {
    const npcOnly = !tie.some((id) => findMember(d, id)?.pc);
    rows.push(
      <div key={tie.join('|')} className="flex flex-wrap items-center gap-2" data-testid="tie">
        <strong>{A.tie(tie.map(name))}</strong>
        {npcOnly ? (
          <Button
            size="sm"
            onClick={() => {
              const n = doStep((x) => rollTies(x));
              if (!n) toast({ title: S.toast.noNpcTies, tone: 'info', replace: true });
            }}
          >
            {A.rollTie}
          </Button>
        ) : null}
        <Button size="sm" variant="ghost" onClick={() => doStep((x) => confirmTie(x, tie))}>
          {A.keepTie}
        </Button>
      </div>,
    );
  }
  if (d.std.escaped.length)
    rows.push(<strong key="esc">{A.escaped(d.std.escaped.map(name))}</strong>);
  if (d.std.maybe.length) rows.push(<span key="maybe">{A.maybe(d.std.maybe.map(name))}</span>);
  if (d.std.tooSlow.length) rows.push(<span key="slow">{A.tooSlow(d.std.tooSlow)}</span>);
  if (!rows.length) return null;
  return (
    <Notice tone="warning">
      <div className="flex flex-col gap-1.5">
        {rows}
        {ties.length ? <span className="text-xs">{A.tieHint}</span> : null}
      </div>
    </Notice>
  );
}

function Chip({ m, now, simple }: { m: Member; now: boolean; simple: boolean }) {
  const out = simple && m.status !== 'active';
  return (
    <li
      className={cn(
        'inline-flex max-w-full items-center gap-1 rounded-sm px-1.5 py-0.5 text-xs',
        m.side === 'pursuer' ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent',
        now && 'ring-2 ring-accent',
        out && 'line-through opacity-70',
      )}
      data-testid="chip"
      data-name={m.name}
    >
      <span className="truncate">
        {S.sideShort[m.side]}・{m.name}
      </span>
      {simple ? <span className="tabular-nums">{m.mvp}</span> : null}
      {!simple && m.debt ? (
        <span>
          （{S.member.stat.debt} {m.debt}）
        </span>
      ) : null}
    </li>
  );
}

export function Track() {
  const d = useChase((s) => s.data);
  const toast = useToast();
  const simple = d.mode === 'simple';
  const contact = d.round && !simple ? contactSpots(d) : [];
  const now = currentActor(d);
  const P = S.spot;
  const addSpot = () => {
    if (d.spots.length >= LIMITS.spots) {
      toast({ title: S.toast.spotsFull(LIMITS.spots), tone: 'warning' });
      return;
    }
    const at = d.spots.length;
    doStep((x) => insertSpot(x, at, '', ''));
    useUi.setState({ dialog: { kind: 'spot', index: at } });
  };
  return (
    <section
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-surface p-3"
      aria-labelledby="chase-track-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="chase-track-title" className="m-0 text-base font-semibold">
          {P.title}
        </h2>
        <Button size="sm" icon={<Plus />} onClick={addSpot} data-testid="add-spot">
          {P.add}
        </Button>
      </div>
      {d.spots.length ? (
        <ol
          className="m-0 flex min-w-0 list-none items-stretch overflow-x-auto p-0 pb-2"
          data-testid="track"
        >
          {d.spots.map((s, i) => {
            const here = d.members.filter((m) => m.at === i);
            return (
              <Fragment key={s.id}>
                <li
                  className={cn(
                    'flex w-44 shrink-0 flex-col gap-1 rounded-md border bg-surface-2 p-2',
                    contact.includes(i) ? 'border-danger' : 'border-border',
                  )}
                  data-testid="spot"
                  data-index={i}
                >
                  <button
                    type="button"
                    className="focus-visible:focus-ring rounded-sm text-left text-sm font-semibold hover:underline"
                    aria-label={P.edit(i + 1, spotLabel(d.spots, i))}
                    onClick={() => useUi.setState({ dialog: { kind: 'spot', index: i } })}
                  >
                    {i + 1}. {spotLabel(d.spots, i)}
                  </button>
                  {s.text ? (
                    <p className="m-0 line-clamp-3 text-xs text-muted" title={s.text}>
                      {s.text}
                    </p>
                  ) : null}
                  {simple ? (
                    <p className="m-0 text-xs" data-testid="spot-check">
                      {P.challengeShort(s.check, s.level)}
                      {s.alt ? `／${s.alt}` : ''}
                    </p>
                  ) : null}
                  {contact.includes(i) ? (
                    <span className="self-start rounded-sm bg-danger-soft px-1 text-xs text-danger">
                      {P.contact}
                    </span>
                  ) : null}
                  {here.length ? (
                    <ul className="m-0 flex list-none flex-wrap gap-1 p-0" aria-label={P.here}>
                      {here.map((m) => (
                        <Chip key={m.id} m={m} now={now?.id === m.id} simple={simple} />
                      ))}
                    </ul>
                  ) : null}
                </li>
                {!simple ? (
                  <li
                    className="flex w-24 shrink-0 items-center justify-center px-1"
                    aria-label={P.obstacleEdit(i + 1)}
                  >
                    {s.obstacle ? (
                      <button
                        type="button"
                        className={cn(
                          'focus-visible:focus-ring w-full rounded-sm px-1 py-0.5 text-center text-xs',
                          s.obstacle.kind === 'barrier'
                            ? 'bg-surface-3 font-semibold text-fg'
                            : 'bg-warning-soft text-warning',
                        )}
                        onClick={() => useUi.setState({ dialog: { kind: 'obstacle', gap: i } })}
                        data-testid="obstacle"
                        title={[s.obstacle.skill, S.level[s.obstacle.level], s.obstacle.notes]
                          .filter(Boolean)
                          .join('・')}
                      >
                        {S.obstacle.chip(s.obstacle)}
                      </button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={P.gapAdd(i + 1)}
                        title={P.gapAdd(i + 1)}
                        icon={<Plus />}
                        onClick={() => useUi.setState({ dialog: { kind: 'obstacle', gap: i } })}
                        data-testid="gap-add"
                      >
                        {S.kind.hazard}
                      </Button>
                    )}
                  </li>
                ) : null}
              </Fragment>
            );
          })}
        </ol>
      ) : (
        <p className="m-0 text-sm text-muted">{P.empty}</p>
      )}
    </section>
  );
}
