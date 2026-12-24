/** 各個畫面共用的小零件：狀態的標籤、一樣東西的詳細說明 */
import { cn } from '@/ui';
import { type Item, type Phase, PLACES, type PlaceId, type State } from './data';
import { SOURCES } from './data/sources';
import { PLACE_LABEL, phaseYear, S, STATE_LABEL, sinceYear } from './strings';

const TONE: Record<State, string> = {
  none: 'bg-danger-soft text-danger',
  rare: 'bg-warning-soft text-warning',
  seen: 'bg-accent-soft text-accent-hover',
  common: 'bg-success-soft text-success',
  gone: 'bg-surface-3 text-muted',
  unknown: 'bg-surface-2 text-muted',
};
export const toneClass = (state: State): string => TONE[state];

export function StateBadge({ state }: { state: State }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-xs font-bold whitespace-nowrap',
        TONE[state],
      )}
    >
      {STATE_LABEL[state]}
    </span>
  );
}

export const sourceNames = (keys: string): string =>
  keys
    .split(' ')
    .flatMap((k) => (k && SOURCES[k] ? [SOURCES[k]] : []))
    .join('、');

function PhaseLine({ phase, now }: { phase: Phase; now: boolean }) {
  const sources = sourceNames(phase[3]);
  return (
    <li
      className={cn(
        'flex flex-col gap-0.5 border-l-2 pl-2.5',
        now ? 'border-accent' : 'border-border',
      )}
    >
      <span className="flex flex-wrap items-center gap-1.5">
        {phase[0] ? <b className="text-sm">{phaseYear(phase)}</b> : null}
        {phase[1] === 'unknown' ? null : <StateBadge state={phase[1]} />}
      </span>
      <span className="text-sm">{phase[2]}</span>
      {sources ? (
        <span className="text-xs text-muted">
          {S.sources}
          {sources}
        </span>
      ) : null}
    </li>
  );
}

/** 說明、改寫的建議、各地的變化。目前的地方排第一個 */
export function ItemDetail({ item, place, year }: { item: Item; place: PlaceId; year: number }) {
  const order = [place, ...PLACES.filter((p) => p !== place)];
  const places = order.filter((p) => item.at[p]?.length);
  const missing = order.filter((p) => !item.at[p]?.length);
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="m-0">{item.what}</p>
      <p className="m-0">
        <b>{S.instead}：</b>
        {item.instead}
        {item.after ? `（那時候還沒有）；${item.after}（已經少見）` : ''}
      </p>
      <h4 className="m-0 text-sm font-bold">{S.timeline}</h4>
      <div className="grid gap-x-5 gap-y-3 md:grid-cols-2">
        {places.map((p) => {
          const phases = item.at[p] ?? [];
          const current = phases.findLast((x) => x[0] <= year);
          return (
            <section key={p} aria-label={PLACE_LABEL[p]} className="flex min-w-0 flex-col gap-1.5">
              <h5 className="m-0 text-sm font-bold text-muted">{PLACE_LABEL[p]}</h5>
              <ol className="m-0 flex list-none flex-col gap-2 p-0">
                {phases.map((x) => (
                  <PhaseLine key={x[0]} phase={x} now={x === current && x[1] !== 'unknown'} />
                ))}
              </ol>
            </section>
          );
        })}
      </div>
      {item.since ? (
        <p className="m-0">
          <b>
            {S.world}：{sinceYear(item)}
          </b>
          ，{item.since[1]}
          <span className="block text-xs text-muted">
            {S.sources}
            {sourceNames(item.since[2])}
          </span>
        </p>
      ) : null}
      {missing.length ? <p className="m-0 text-muted">{S.missing(missing)}</p> : null}
    </div>
  );
}
