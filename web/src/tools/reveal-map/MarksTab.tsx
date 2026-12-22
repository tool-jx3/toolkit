/** 「標記」分頁：隊伍與地點標記（清單、選取的標記的內容）。 */
import { MapPin, Trash2, Users } from 'lucide-react';
import { useMemo } from 'react';
import { Button, cn, Field, Section, Segmented, Slider, TextArea, TextInput, Toggle } from '@/ui';
import { editMark, removeMark } from './actions';
import { boardHandle } from './Board';
import { MARK_PATHS } from './draw';
import { isShown, useEngine } from './engine';
import {
  MARK_ICONS,
  MARK_SHOWS,
  type MapDoc,
  type Mark,
  type MarkIcon,
  type MarkShow,
  NAME_MAX,
  NOTE_MAX,
  PLAY_RANGE,
  type PlaySettings,
} from './model';
import { edit, editMap, gesture, patchView, useDoc, useView } from './store';
import { S } from './strings';

export function MarkGlyph({ icon, className }: { icon: MarkIcon; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn('size-5 shrink-0', className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={MARK_PATHS[icon]} />
    </svg>
  );
}

const setPlay = (patch: Partial<PlaySettings>) =>
  edit((d) => {
    Object.assign(d.play, patch);
  });

function PartySection({ map }: { map: MapDoc }) {
  const play = useDoc((s) => s.data.play);
  return (
    <Section
      title={S.party.title}
      persistKey="reveal-map:party"
      summary={play.autoReveal ? S.party.summary(play.sight) : S.party.off}
    >
      <div className="flex flex-wrap gap-2">
        {map.party ? (
          <Button
            size="sm"
            onClick={() =>
              editMap((m) => {
                m.party = null;
              })
            }
          >
            {S.party.remove}
          </Button>
        ) : (
          <Button size="sm" icon={<Users />} onClick={() => patchView({ tool: 'party' })}>
            {S.party.place}
          </Button>
        )}
      </div>
      <Field label={S.party.auto} layout="inline">
        <Toggle checked={play.autoReveal} onCheckedChange={(v) => setPlay({ autoReveal: v })} />
      </Field>
      <Field label={S.party.sight} hidden={!play.autoReveal}>
        <Slider
          value={play.sight}
          onChange={gesture.live((v: number) => setPlay({ sight: v }))}
          onCommit={gesture.commit}
          min={PLAY_RANGE.sight[0]}
          max={PLAY_RANGE.sight[1]}
          step={1}
          unit={S.reveal.cellUnit}
        />
      </Field>
      <Field label={S.party.trail} layout="inline" hidden={!play.autoReveal}>
        <Toggle checked={play.trail} onCheckedChange={(v) => setPlay({ trail: v })} />
      </Field>
      <Field label={S.party.show} layout="inline">
        <Toggle checked={play.showParty} onCheckedChange={(v) => setPlay({ showParty: v })} />
      </Field>
    </Section>
  );
}

function MarkForm({ mark }: { mark: Mark }) {
  return (
    <div
      className="flex min-w-0 flex-col gap-3 rounded-md border border-border bg-surface-2 p-3"
      data-testid="mark-form"
    >
      <Field label={S.marks.icon} labelSuffix={S.marks.icons[mark.icon]}>
        <Segmented<MarkIcon>
          size="sm"
          columns={5}
          value={mark.icon}
          onValueChange={(icon) => editMark(mark.id, { icon })}
          options={MARK_ICONS.map((icon) => ({
            value: icon,
            label: <MarkGlyph icon={icon} />,
            ariaLabel: S.marks.icons[icon],
          }))}
        />
      </Field>
      <Field label={S.marks.name}>
        <TextInput
          value={mark.name}
          maxLength={NAME_MAX}
          onFocus={gesture.begin}
          onBlur={gesture.commit}
          onChange={(e) => editMark(mark.id, { name: e.currentTarget.value })}
          data-testid="mark-name"
        />
      </Field>
      <Field label={S.marks.note} hint={S.marks.noteHint}>
        <TextArea
          value={mark.note}
          rows={3}
          maxLength={NOTE_MAX}
          onFocus={gesture.begin}
          onBlur={gesture.commit}
          onChange={(e) => editMark(mark.id, { note: e.currentTarget.value })}
          data-testid="mark-note"
        />
      </Field>
      <Field label={S.marks.show}>
        <Segmented<MarkShow>
          size="sm"
          fullWidth
          value={mark.show}
          onValueChange={(show) => editMark(mark.id, { show })}
          options={MARK_SHOWS.map((v) => ({ value: v, label: S.marks.shows[v] }))}
        />
      </Field>
      <Button
        size="sm"
        icon={<Trash2 />}
        className="self-start"
        onClick={() => removeMark(mark.id)}
        data-testid="mark-remove"
      >
        {S.marks.remove}
      </Button>
    </div>
  );
}

function MarkList({ map }: { map: MapDoc }) {
  const selected = useView((s) => s.data.mark);
  const rev = useEngine((s) => s.rev);
  const ready = useEngine((s) => s.status === 'ready' && s.map === map.id);
  // biome-ignore lint/correctness/useExhaustiveDependencies: rev 變了才要重算
  const seen = useMemo(() => map.marks.map((m) => ready && isShown(m)), [map.marks, rev, ready]);
  return (
    <Section
      title={S.marks.title}
      persistKey="reveal-map:marks"
      summary={map.marks.length ? String(map.marks.length) : undefined}
    >
      <Button
        size="sm"
        icon={<MapPin />}
        className="self-start"
        onClick={() => patchView({ tool: 'mark' })}
      >
        {S.marks.add}
      </Button>
      {map.marks.length ? (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="marks">
          {map.marks.map((m, i) => {
            const on = m.id === selected;
            const state =
              m.show === 'gm' ? S.marks.gmOnly : seen[i] ? S.marks.seen : S.marks.covered;
            return (
              <li key={m.id} className="flex min-w-0 flex-col gap-1.5">
                <button
                  type="button"
                  aria-expanded={on}
                  aria-label={S.marks.pick(m.name || S.marks.untitled)}
                  onClick={() => {
                    patchView({ mark: on ? '' : m.id });
                    /* 放大時標記可能在畫面外：捲過去 */
                    const r = map.grid.size * 2;
                    if (!on)
                      boardHandle.current?.scrollToWorld({
                        x: m.x - r,
                        y: m.y - r,
                        width: 2 * r,
                        height: 2 * r,
                      });
                  }}
                  className={cn(
                    'flex min-h-9 min-w-0 items-center gap-2 rounded-md border px-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]',
                    on ? 'border-accent bg-accent-soft' : 'border-border hover:bg-surface-3',
                  )}
                  data-testid="mark-row"
                >
                  <MarkGlyph icon={m.icon} />
                  <span className="min-w-0 flex-1 truncate">{m.name || S.marks.untitled}</span>
                  <span
                    className={cn(
                      'shrink-0 text-xs',
                      m.show !== 'gm' && seen[i] ? 'text-success' : 'text-muted',
                    )}
                  >
                    {state}
                  </span>
                </button>
                {on ? <MarkForm mark={m} /> : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 text-xs text-muted">{S.marks.empty}</p>
      )}
    </Section>
  );
}

export function MarksTab({ map }: { map: MapDoc | undefined }) {
  if (!map) return <p className="m-0 text-sm text-muted">{S.exports.noMap}</p>;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <PartySection map={map} />
      <MarkList map={map} />
    </div>
  );
}
