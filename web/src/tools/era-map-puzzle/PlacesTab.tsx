/**
 * 「地點」分頁（規格 F14～F16）：6 組地點，每組 A、B 兩個房間名（時之痕跡時另有兩個痕跡）。
 * 有問題的列標紅框；按列的標題或聚焦欄位時在預覽上選取那一組。
 */
import { MapPin } from 'lucide-react';
import { cn } from '@/ui';
import { setRoom, setTrace } from './actions';
import { TextField } from './fields';
import { LIMITS, PLACE_INDEXES, SIDES, type Side, sideLetter } from './model';
import { checkPuzzle, FIELD_IDS } from './puzzle';
import { patchView, useDoc, useView } from './store';
import { S } from './strings';

export function PlacesTab() {
  const d = useDoc((s) => s.data);
  const selected = useView((s) => s.data.selected);
  const check = checkPuzzle(d);
  const select = (i: number, side?: Side) =>
    patchView(side === undefined ? { selected: i } : { selected: i, selSide: side });
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="m-0 text-xs text-muted">
        {d.clue === 'trace' ? S.places.leadTrace : S.places.lead}
      </p>
      <div
        className="grid min-w-0 grid-cols-2 gap-2 px-2.5 text-xs font-semibold text-muted"
        aria-hidden
      >
        {SIDES.map((s) => (
          <span key={s} className="min-w-0 truncate">
            {S.places.column(sideLetter(s), d.eras[s])}
          </span>
        ))}
      </div>
      <ol className="m-0 flex list-none flex-col gap-2 p-0" data-testid="places">
        {PLACE_INDEXES.map((i) => (
          <li
            key={i}
            className={cn(
              'flex min-w-0 flex-col gap-2 rounded-md border bg-surface p-2.5',
              check.badPlaces.has(i)
                ? 'border-danger'
                : selected === i
                  ? 'border-accent'
                  : 'border-border',
            )}
            data-place={i}
            data-bad={check.badPlaces.has(i) ? 'true' : undefined}
          >
            <button
              type="button"
              className="flex min-w-0 items-center gap-1.5 rounded-sm text-left text-sm font-semibold text-fg focus-visible:focus-ring"
              aria-label={S.places.select(i + 1)}
              onClick={() => select(i)}
            >
              <MapPin aria-hidden className="size-4 shrink-0 text-accent" />
              <span>{S.places.head(i + 1)}</span>
              {d.clue === 'emblem' ? (
                <span className="font-normal text-muted">・{S.places.emblem(S.emblems[i])}</span>
              ) : null}
            </button>
            <div className="grid min-w-0 grid-cols-2 gap-2">
              {SIDES.map((s) => (
                <TextField
                  key={s}
                  id={FIELD_IDS.room(s, i)}
                  aria-label={S.places.roomAria(sideLetter(s), i + 1)}
                  placeholder={S.places.room(sideLetter(s))}
                  value={d.rooms[s][i]}
                  max={LIMITS.room}
                  onChange={(v) => setRoom(s, i, v)}
                  onFocus={() => select(i, s)}
                />
              ))}
              {d.clue === 'trace'
                ? SIDES.map((s) => (
                    <TextField
                      key={`t${s}`}
                      id={FIELD_IDS.trace(s, i)}
                      aria-label={S.places.traceAria(sideLetter(s), i + 1)}
                      placeholder={S.places.trace(sideLetter(s))}
                      value={d.traces[s][i]}
                      max={LIMITS.trace}
                      onChange={(v) => setTrace(s, i, v)}
                      onFocus={() => select(i, s)}
                    />
                  ))
                : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
