/**
 * 進行的區域（預覽欄）：目前的回合與時間軌、推進與檢定、這一回合的結果（遭遇卡或平安無事）、計時器、紀錄。
 */
import { ChevronRight, Dices, Footprints, RefreshCw, Swords } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Button, cn, Kbd, Select, useToast } from '@/ui';
import { doAdvance, doCheck, doReroll, doResolve, sendPending } from './actions';
import { bcdiceText, hitChance, readDice } from './dice';
import { LogPanel } from './LogPanel';
import { type Entry, type ExploreData, pendingEntry } from './model';
import { edit, useExplore, useUi } from './store';
import { clockText, duration, S, trackLabel } from './strings';
import { summaryKeys } from './summaryKeys';
import { TimersPanel } from './TimersPanel';
import { isLocked, nextCheckTurn, trackState } from './turns';
import { crXp, difficultyOf, partyBudget } from './xp';

export const ADVANCE_ID = 'explore-advance';

function TurnHeader({ d }: { d: ExploreData }) {
  const s = d.settings;
  const { index, filled, marks } = trackState(d);
  const span = s.track * s.turnMinutes;
  const encounters = d.log.filter((e) => e.enc).length;
  return (
    <section
      aria-label={S.play.turn}
      className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3"
      data-testid="turn-header"
    >
      <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
        <div className="flex items-baseline gap-2">
          <span className="text-sm text-muted">{S.play.turn}</span>
          <output
            className="text-[2.5rem] font-semibold tabular-nums leading-none"
            data-testid="turn"
          >
            {d.turn}
          </output>
        </div>
        <div className="min-w-0 text-sm">
          <div className="font-semibold tabular-nums" data-testid="clock">
            {clockText(s.startDay, s.startMinute, d.minute)}
          </div>
          <div className="text-muted">
            <span data-testid="elapsed">
              {d.turn ? S.play.elapsed(duration(d.minute)) : S.play.notStarted}
            </span>
            {encounters ? (
              <span data-testid="enc-total">・{S.play.encounters(encounters)}</span>
            ) : null}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <ol
          className="m-0 flex list-none flex-wrap gap-1 p-0"
          aria-label={S.play.track}
          data-testid="track"
        >
          {marks.map((enc, i) => {
            const done = i < filled;
            return (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: 時間軌的格子就是位置
                key={i}
                aria-label={S.play.trackCell(i + 1, done, enc)}
                data-done={done || undefined}
                data-enc={enc || undefined}
                className={cn(
                  'size-4 rounded-sm border',
                  enc
                    ? 'border-danger bg-danger'
                    : done
                      ? 'border-accent bg-accent'
                      : 'border-border-strong bg-transparent',
                )}
              />
            );
          })}
        </ol>
        <span className="text-xs text-muted" data-testid="track-label">
          {trackLabel(index, span)}・{S.play.trackHint(s.track, duration(span))}
        </span>
      </div>
    </section>
  );
}

function ActionBar({ d }: { d: ExploreData }) {
  const toast = useToast();
  const rolling = useUi((u) => u.rolling !== null);
  const s = d.settings;
  const shape = readDice(s.checkDice);
  const p = shape ? hitChance(shape, s.op, s.target) : 0;
  const locked = isLocked(d);
  const tables = d.tables;
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3">
      <div className="flex flex-wrap items-center gap-2">
        {tables.length ? (
          <Select
            aria-label={S.play.table}
            value={d.active}
            onValueChange={(v) =>
              edit((dd) => {
                dd.active = v;
              })
            }
            options={tables.map((t) => ({
              value: t.id,
              label: t.name || S.tables.untitled,
              description: S.tables.rows(t.dice, t.rows.length),
            }))}
            className="min-w-0 flex-1 sm:max-w-72"
            data-testid="active-table"
          />
        ) : (
          <span className="text-sm text-muted">{S.play.noTable}</span>
        )}
        <span className="text-xs text-muted" data-testid="check-summary">
          <code className="font-mono text-fg">{bcdiceText(s.checkDice, s.op, s.target)}</code>・
          {S.play.chance(p)}・{S.play.every(s.every, nextCheckTurn(d.turn, s.every))}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          id={ADVANCE_ID}
          data-testid="advance"
          variant="primary"
          size="lg"
          icon={<Footprints />}
          disabled={locked || rolling}
          onClick={() => doAdvance(toast)}
        >
          {S.play.advance}
          <Kbd>{S.keys.space}</Kbd>
        </Button>
        <Button
          icon={<Dices />}
          disabled={locked || rolling}
          title={S.play.checkNowHint}
          onClick={() => doCheck(toast)}
        >
          {S.play.checkNow}
        </Button>
      </div>
      {locked ? (
        <p className="m-0 text-sm text-warning" data-testid="locked">
          {S.play.lockedNote}
        </p>
      ) : null}
      <TableView d={d} />
    </section>
  );
}

/** 目前的遭遇表一覽（可展開）；處理中的遭遇抽到的那一列標出來 */
function TableView({ d }: { d: ExploreData }) {
  const t = d.tables.find((x) => x.id === d.active) ?? d.tables[0];
  if (!t) return null;
  const enc = pendingEntry(d)?.enc;
  const hit = enc && enc.tableId === t.id ? enc.rowId : '';
  const uniform = !t.dice;
  return (
    <details className="group" data-testid="table-view">
      <summary
        {...summaryKeys}
        className="flex cursor-pointer list-none items-center gap-1 text-sm text-muted"
      >
        <ChevronRight aria-hidden className="size-4 transition-transform group-open:rotate-90" />
        {S.play.tableView(t.name || S.tables.untitled, t.dice)}
      </summary>
      {t.rows.length ? (
        <div className="mt-2 max-h-80 overflow-auto rounded-md border border-border">
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 bg-surface-2 text-left text-xs text-muted">
              <tr>
                {uniform ? null : <th className="px-2 py-1 font-normal">{S.editor.roll}</th>}
                <th className="px-2 py-1 font-normal">{S.editor.rowName}</th>
                <th className="px-2 py-1 font-normal">{S.editor.count}</th>
                <th className="px-2 py-1 font-normal">{S.editor.note}</th>
              </tr>
            </thead>
            <tbody>
              {t.rows.map((r) => (
                <tr
                  key={r.id}
                  className={cn(
                    'border-t border-border align-top',
                    r.id === hit && 'bg-danger-soft',
                  )}
                  aria-current={r.id === hit ? 'true' : undefined}
                  title={r.id === hit ? S.play.rolledRow : undefined}
                  data-hit={r.id === hit || undefined}
                >
                  {uniform ? null : (
                    <td className="whitespace-nowrap px-2 py-1 tabular-nums">{r.roll}</td>
                  )}
                  <td className="break-words px-2 py-1 font-semibold">{r.name}</td>
                  <td className="whitespace-nowrap px-2 py-1">{r.count}</td>
                  <td className="break-words px-2 py-1 text-muted">{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="m-0 mt-2 text-sm text-muted">{S.play.tableEmpty}</p>
      )}
    </details>
  );
}

/** 擲骰中跳動的數字（假的亂數，不用擲骰的亂數來源） */
function RollingNumber({ min, max }: { min: number; max: number }) {
  const [v, setV] = useState(max);
  useEffect(() => {
    const id = setInterval(() => setV(min + Math.floor(Math.random() * (max - min + 1))), 60);
    return () => clearInterval(id);
  }, [min, max]);
  return <span className="tabular-nums">{v}</span>;
}

function CheckChip({ e }: { e: Entry }) {
  if (!e.check) return null;
  const c = e.check;
  return (
    <p className="m-0 text-sm" data-testid="check-line">
      <span
        className={cn(
          'mr-2 inline-flex items-center rounded-sm px-1.5 py-0.5 font-mono text-xs',
          c.hit ? 'bg-danger-soft text-danger' : 'bg-surface-3 text-muted',
        )}
      >
        {c.dice}＝{c.value}
      </span>
      {S.play.checkLine(c.dice, c.value, c.op, c.target)}
    </p>
  );
}

function EncounterCard({ e, d }: { e: Entry; d: ExploreData }) {
  const toast = useToast();
  const enc = e.enc;
  if (!enc) return null;
  const xpOn = d.settings.xp;
  const one = xpOn && enc.cr ? crXp(enc.cr) : null;
  const total = one !== null ? one * enc.count : null;
  const budget = partyBudget(d.party);
  const focusAdvance = () =>
    requestAnimationFrame(() => document.getElementById(ADVANCE_ID)?.focus());
  return (
    <article
      className="flex flex-col gap-2 rounded-lg border-2 border-danger bg-surface p-3"
      data-testid="encounter"
      data-name={enc.name}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-sm font-semibold text-danger">{S.enc.eyebrow}</span>
        <span className="text-xs text-muted" data-testid="table-roll">
          {enc.roll !== null
            ? S.enc.roll(enc.tableName || S.tables.untitled, enc.tableDice, enc.roll)
            : S.enc.uniform(enc.tableName || S.tables.untitled)}
        </span>
      </div>
      <CheckChip e={e} />
      {enc.noRow ? (
        <p className="m-0 text-sm text-warning">{S.enc.noRow}</p>
      ) : (
        <>
          <h2 className="m-0 break-words text-xl font-semibold" data-testid="enc-name">
            {enc.name}
          </h2>
          {enc.missed && enc.roll !== null ? (
            <p className="m-0 text-xs text-warning">{S.enc.missed(enc.roll)}</p>
          ) : null}
          <dl className="m-0 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {enc.count > 1 || enc.countExpr ? (
              <div className="flex gap-1">
                <dt className="text-muted">{S.enc.count}</dt>
                <dd className="m-0 font-semibold tabular-nums" data-testid="enc-count">
                  {S.enc.countText(enc.count, enc.countExpr)}
                </dd>
              </div>
            ) : null}
            {xpOn && enc.cr ? (
              <div className="flex gap-1">
                <dt className="text-muted">{S.enc.cr}</dt>
                <dd className="m-0">
                  {enc.cr}
                  {one !== null && total !== null ? `（${S.enc.xp(one, total, enc.count)}）` : ''}
                </dd>
              </div>
            ) : null}
            {enc.hp !== null ? (
              <div className="flex gap-1">
                <dt className="text-muted">{S.enc.hp}</dt>
                <dd className="m-0 tabular-nums">{enc.hp}</dd>
              </div>
            ) : null}
            {enc.ac !== null ? (
              <div className="flex gap-1">
                <dt className="text-muted">{S.enc.ac}</dt>
                <dd className="m-0 tabular-nums">{enc.ac}</dd>
              </div>
            ) : null}
          </dl>
          {enc.note ? <p className="m-0 break-words">{enc.note}</p> : null}
          {enc.detail ? (
            <p className="m-0 whitespace-pre-wrap break-words text-sm text-muted">{enc.detail}</p>
          ) : null}
          {total !== null && total > 0 ? (
            <p className="m-0 text-xs text-muted" data-testid="difficulty">
              {S.enc.difficulty(total)}
              <strong className="text-fg">{S.enc.verdict[difficultyOf(total, budget)]}</strong>
              {'　'}
              {S.enc.budget(budget.low, budget.moderate, budget.high)}
            </p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap gap-2 pt-1">
        {xpOn && !enc.noRow ? (
          <Button
            variant="primary"
            title={S.enc.defeatHint}
            onClick={() => {
              doResolve('defeated', toast);
              focusAdvance();
            }}
          >
            {S.enc.defeat}
          </Button>
        ) : null}
        <Button
          variant={xpOn && !enc.noRow ? 'secondary' : 'primary'}
          onClick={() => {
            doResolve('done', toast);
            focusAdvance();
          }}
        >
          {S.enc.done}
        </Button>
        <Button variant="ghost" icon={<RefreshCw />} onClick={doReroll}>
          {S.enc.reroll}
        </Button>
        <Button
          icon={<Swords />}
          disabled={enc.noRow}
          title={S.enc.sendHint}
          onClick={() => sendPending(toast)}
        >
          {S.enc.send}
        </Button>
      </div>
    </article>
  );
}

function QuietCard({ d }: { d: ExploreData }) {
  const last = d.log[d.log.length - 1];
  let title: string = S.play.start;
  let meta: string | null = null;
  if (last) {
    const enc = last.enc;
    if (enc) {
      title =
        enc.state === 'defeated'
          ? enc.xp
            ? S.play.defeatedXp(enc.name, enc.xp.each)
            : S.play.defeated(enc.name)
          : enc.state === 'skipped'
            ? S.play.skipped(enc.name)
            : S.play.resolved(enc.name || S.log.noRow);
    } else if (last.check) title = S.play.quiet;
    else {
      title = S.play.noCheck;
      meta = S.play.noCheckMeta(nextCheckTurn(d.turn, d.settings.every));
    }
  }
  return (
    <aside
      className="flex flex-col gap-1 rounded-lg border border-border bg-surface-2 p-3"
      data-testid="quiet"
    >
      <p className="m-0 font-semibold">{title}</p>
      {last ? <CheckChip e={last} /> : null}
      {meta ? <p className="m-0 text-sm text-muted">{meta}</p> : null}
    </aside>
  );
}

function ResultCard({ d }: { d: ExploreData }) {
  const rolling = useUi((u) => u.rolling);
  const last = d.log[d.log.length - 1];
  const pending = pendingEntry(d);
  let body: ReactNode;
  if (rolling && last && rolling === (pending?.id ?? last.id)) {
    const e = pending?.id === rolling ? pending : last;
    const shape = e.check ? readDice(e.check.dice) : null;
    body = (
      <div
        className="flex items-center gap-3 rounded-lg border border-border bg-surface-2 p-3"
        data-testid="rolling"
      >
        <Dices aria-hidden className="size-6 animate-spin text-accent motion-reduce:animate-none" />
        <span className="text-sm text-muted">{S.play.rolling}</span>
        {shape ? (
          <span className="font-mono text-2xl font-semibold">
            <RollingNumber min={shape.min} max={shape.max} />
          </span>
        ) : null}
      </div>
    );
  } else if (pending) body = <EncounterCard e={pending} d={d} />;
  else body = <QuietCard d={d} />;
  return (
    <div aria-live="polite" data-testid="result">
      {body}
    </div>
  );
}

export function PlayPanel() {
  const d = useExplore((s) => s.data);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <TurnHeader d={d} />
      <ActionBar d={d} />
      <ResultCard d={d} />
      <TimersPanel />
      <LogPanel />
    </div>
  );
}
