/** 預覽下面的時間軸：段落（哪裡加和聲）與每一個音（唱什麼） */
import { ArrowDown, ArrowUp, Merge, RotateCcw, Split, VolumeX } from 'lucide-react';
import { type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Field, Section as Panel, Select, Slider, usePlaybackTime } from '@/ui';
import { cn } from '@/ui/cn';
import type { PlaybackClock } from '@/ui/usePlayback';
import {
  LAYERS,
  type Layer,
  MIN_SECTION,
  mergeSection,
  moveEdge,
  type Section,
  sectionAt,
  splitSection,
} from './arrange';
import type { Plan } from './engine';
import { type Edit, tool, type VoicePart } from './model';
import { scoreOf, sectionsOf, type Take } from './session';
import { HOP_SECONDS } from './signal';
import { LAYER_LABEL } from './strings';
import { noteName, scaleStep } from './theory';

const clockText = (t: number) =>
  `${Math.floor(t / 60)}:${(Math.max(0, t) % 60).toFixed(1).padStart(4, '0')}`;

function Playhead({ clock, scale }: { clock: PlaybackClock; scale: (t: number) => string }) {
  const t = usePlaybackTime(clock);
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-danger"
      style={{ left: scale(t) }}
    />
  );
}

/* ---------- 段落 ---------- */

const LAYER_LOOK: Record<Layer, string> = {
  lead: 'bg-surface-3 text-muted',
  tail: 'bg-accent/15',
  thin: 'bg-accent/25',
  both: 'bg-accent/40',
  rise: 'bg-accent/50',
  full: 'bg-accent/75 text-accent-contrast',
  last: 'bg-accent/60',
};

export interface EditorProps {
  take: Take;
  plan: Plan;
  clock: PlaybackClock;
  seek: (t: number) => void;
}

export function SectionEditor({ take, plan, clock, seek }: EditorProps) {
  const own = tool.use((d) => d.sections);
  const { seconds } = take;
  const list = useMemo(() => sectionsOf(plan, { sections: own }, seconds), [plan, own, seconds]);
  const [chosen, setChosen] = useState(0);
  const at = Math.min(chosen, list.length - 1);
  const now = list[at] as Section;
  const bar = useRef<HTMLDivElement>(null);
  const save = (next: Section[]) =>
    tool.edit((d) => {
      d.sections = next;
    });
  const pct = (t: number) => `${Math.min(100, (t / seconds) * 100)}%`;
  const drag = (e: PointerEvent, i: number) => {
    const r = bar.current?.getBoundingClientRect();
    if (r) save(moveEdge(list, i, ((e.clientX - r.left) / r.width) * seconds));
  };
  const jump = (i: number) => {
    setChosen(i);
    seek((list[i] as Section).start + 0.01);
  };
  return (
    <Panel title="段落" persistKey="vocal-harmony:sections">
      <div
        ref={bar}
        data-testid="harmony-sections"
        className="relative h-14 select-none overflow-hidden rounded-md border border-border"
      >
        {list.map((s, i) => (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: 第幾段就是它的身分，拖曳交界時不能重建
            key={i}
            type="button"
            aria-pressed={i === at}
            aria-label={`${clockText(s.start)} 到 ${clockText(s.end)}：${LAYER_LABEL[s.layer][0]}`}
            title={LAYER_LABEL[s.layer][0]}
            onClick={() => jump(i)}
            className={cn(
              'absolute inset-y-0 truncate border-r border-bg px-1.5 text-left text-xs outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus',
              LAYER_LOOK[s.layer],
              i === at && 'shadow-[inset_0_-4px_0_var(--accent),inset_0_0_0_2px_var(--accent)]',
            )}
            style={{ left: pct(s.start), width: pct(s.end - s.start) }}
          >
            {LAYER_LABEL[s.layer][0]}
          </button>
        ))}
        {list.slice(0, -1).map((s, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: 第幾個交界就是它的身分，拖曳時不能重建
            key={i}
            role="slider"
            tabIndex={0}
            aria-label={`第 ${i + 1} 段和第 ${i + 2} 段的交界`}
            aria-valuemin={0}
            aria-valuemax={Math.round(seconds * 10) / 10}
            aria-valuenow={Math.round(s.end * 100) / 100}
            aria-valuetext={clockText(s.end)}
            className="absolute inset-y-0 z-20 -ml-1.5 w-3 cursor-ew-resize touch-none outline-none after:absolute after:inset-y-2 after:left-1 after:w-1 after:rounded-full after:bg-bg/70 hover:after:bg-fg focus-visible:after:bg-focus"
            style={{ left: pct(s.end) }}
            onPointerDown={(e) => {
              if (e.button) return;
              e.preventDefault();
              e.currentTarget.focus();
              e.currentTarget.setPointerCapture(e.pointerId);
              tool.gesture.begin();
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e, i);
            }}
            onPointerUp={() => tool.gesture.commit()}
            onPointerCancel={() => tool.gesture.commit()}
            onKeyDown={(e) => {
              const way = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
              if (!way) return;
              e.preventDefault();
              save(moveEdge(list, i, s.end + way * (e.shiftKey ? 1 : 0.1)));
            }}
          />
        ))}
        <Playhead clock={clock} scale={pct} />
      </div>
      <Field
        label={`第 ${at + 1} 段（${clockText(now.start)}～${clockText(now.end)}）`}
        hint={LAYER_LABEL[now.layer][1]}
      >
        <Select<Layer>
          value={now.layer}
          data-testid="harmony-layer"
          options={LAYERS.map((value) => ({ value, label: LAYER_LABEL[value][0] }))}
          onValueChange={(layer) => save(list.map((s, i) => (i === at ? { ...s, layer } : s)))}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          icon={<Split />}
          disabled={now.end - now.start < MIN_SECTION * 2}
          title="在播放的位置切開；播放的位置不在這附近時，切在這一段的正中間"
          onClick={() => {
            const t = clock.time;
            /* 播放的位置在選的這一段裡才照它切 */
            const where = sectionAt(list, t) === at ? t : (now.start + now.end) / 2;
            const next = splitSection(list, where, at);
            if (!next) return;
            save(next.list);
            setChosen(next.index);
          }}
        >
          切開
        </Button>
        <Button
          size="sm"
          icon={<Merge />}
          disabled={list.length < 2}
          onClick={() => {
            const next = mergeSection(list, at);
            if (!next) return;
            save(next.list);
            setChosen(next.index);
          }}
        >
          {at ? '併進前一段' : '併進後一段'}
        </Button>
        <Button
          size="sm"
          onClick={() => {
            save([{ start: 0, end: seconds, layer: 'full' }]);
            setChosen(0);
          }}
        >
          整首都是副歌
        </Button>
        <Button
          size="sm"
          icon={<RotateCcw />}
          disabled={!own}
          onClick={() =>
            tool.edit((d) => {
              d.sections = null;
            })
          }
        >
          自動分段
        </Button>
      </div>
    </Panel>
  );
}

/* ---------- 每一個音 ---------- */

type Row = 'lead' | VoicePart;
const ROW_LABEL: Record<Row, string> = { up: '上和聲', lead: '主唱', lo: '下和聲' };
const ROW_LOOK: Record<Row, string> = {
  up: 'bg-accent text-accent-contrast',
  lead: 'bg-muted',
  lo: 'bg-success text-success-contrast',
};
const ROW_HEIGHT = 11;

export function NoteEditor({ take, plan, clock, seek }: EditorProps) {
  const edits = tool.use((d) => d.edits);
  const own = tool.use((d) => d.sections);
  const useUp = tool.use((d) => d.up);
  const useLo = tool.use((d) => d.lo);
  const { seconds } = take;
  const score = useMemo(() => scoreOf(plan, { edits }), [plan, edits]);
  const sections = useMemo(
    () => sectionsOf(plan, { sections: own }, seconds),
    [plan, own, seconds],
  );
  const [zoom, setZoom] = useState(70);
  const [pick, setPick] = useState<{ part: VoicePart; at: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  /* 換了旋律，選的音就不在了 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: plan 換了才清
  useEffect(() => setPick(null), [plan]);

  const all = [...plan.notes.map((n) => n.midi), ...score.up, ...score.lo].filter(
    (v) => v !== null,
  );
  const high = Math.max(...all) + 1;
  const low = Math.min(...all) - 1;
  const height = (high - low + 1) * ROW_HEIGHT;
  const index = pick ? plan.notes.findIndex((n) => n.start === pick.at) : -1;
  const note = plan.notes[index];
  const value = pick && note ? (score[pick.part][index] ?? null) : null;
  const auto = pick && note ? plan[pick.part][index] : null;
  const change = (midi: number | null | undefined) => {
    if (!pick) return;
    tool.edit((d) => {
      d.edits = d.edits.filter((e) => e.part !== pick.part || e.at !== pick.at);
      if (midi !== undefined) d.edits.push({ ...pick, midi } satisfies Edit);
    });
  };
  const step = (way: 1 | -1) => {
    const from = value ?? auto;
    if (from == null) return;
    const next = Math.max(24, Math.min(108, scaleStep(from, plan.key, way)));
    change(next === auto ? undefined : next);
  };
  const choose = (part: VoicePart, i: number) => {
    const n = plan.notes[i];
    if (!n) return;
    setPick({ part, at: n.start });
    seek(n.start * HOP_SECONDS + 0.01);
    box.current
      ?.querySelector<HTMLElement>(`[data-note="${part}${n.start}"]`)
      ?.focus({ preventScroll: false });
  };
  /* 播放時跟著捲 */
  useEffect(
    () =>
      clock.subscribe((t) => {
        const el = box.current;
        if (!el || el.scrollWidth <= el.clientWidth) return;
        const x = t * zoom;
        if (x < el.scrollLeft || x > el.scrollLeft + el.clientWidth - 40)
          el.scrollLeft = Math.max(0, x - 60);
      }),
    [clock, zoom],
  );
  const rows: readonly Row[] = ['lead', 'lo', 'up'];
  const shown = (row: Row, start: number) => {
    if (row === 'lead') return true;
    if (!(row === 'up' ? useUp : useLo)) return false;
    const { layer } = sections[sectionAt(sections, start * HOP_SECONDS + 0.02)] ?? {};
    return layer !== 'lead' && !(row === 'lo' && layer === 'thin');
  };
  return (
    <Panel title="每一個音" persistKey="vocal-harmony:notes">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        {(['up', 'lead', 'lo'] as const).map((r) => (
          <span key={r} className="flex items-center gap-1.5">
            <span className={cn('h-2.5 w-5 rounded-full', ROW_LOOK[r])} />
            {ROW_LABEL[r]}
          </span>
        ))}
        <span>淡的是這一段沒有唱的。</span>
      </div>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: 點空白處跳到那個時間，播放列也做得到 */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: 同上 */}
      <div
        ref={box}
        data-testid="harmony-notes"
        className="relative overflow-x-auto rounded-md border border-border bg-surface-2"
        onClick={(e) => {
          if (e.target instanceof HTMLButtonElement) return;
          const el = e.currentTarget;
          const x = e.clientX - el.getBoundingClientRect().left + el.scrollLeft;
          seek(Math.min(seconds, x / zoom));
        }}
      >
        <div className="relative" style={{ width: seconds * zoom, minWidth: '100%', height }}>
          {rows.map((row) =>
            plan.notes.map((n, i) => {
              const auto = row === 'lead' ? n.midi : (plan[row][i] as number);
              const midi = row === 'lead' ? n.midi : (score[row][i] ?? null);
              const at = midi ?? auto;
              const style = {
                left: n.start * HOP_SECONDS * zoom,
                width: Math.max(4, (n.end - n.start) * HOP_SECONDS * zoom - 1),
                top: (high - at) * ROW_HEIGHT,
                height: ROW_HEIGHT - 1,
              };
              const look = cn('absolute rounded-xs', ROW_LOOK[row]);
              if (row === 'lead')
                return (
                  <span key={`lead${n.start}`} aria-hidden="true" className={look} style={style} />
                );
              const on = pick?.part === row && pick.at === n.start;
              return (
                <button
                  key={`${row}${n.start}`}
                  type="button"
                  data-note={`${row}${n.start}`}
                  /* 整排只有一個進得了 Tab，其他用左右鍵 */
                  tabIndex={on || (!pick && !i && row === 'up') ? 0 : -1}
                  aria-pressed={on}
                  aria-label={`${ROW_LABEL[row]}第 ${i + 1} 個音，${midi === null ? '不唱' : noteName(midi)}`}
                  className={cn(
                    look,
                    'z-1 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-focus',
                    midi === null && 'border border-current bg-transparent text-muted',
                    midi !== null && !shown(row, n.start) && 'opacity-30',
                    midi !== null && midi !== auto && 'ring-1 ring-fg',
                    on && 'ring-2 ring-danger',
                  )}
                  style={style}
                  onClick={() => choose(row, i)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                      if (!on) choose(row, i);
                      else step(e.key === 'ArrowUp' ? 1 : -1);
                    } else if (e.key === 'ArrowLeft') choose(row, i - 1);
                    else if (e.key === 'ArrowRight') choose(row, i + 1);
                    else if (e.key === 'Delete' || e.key === 'Backspace') change(null);
                    else return;
                    e.preventDefault();
                  }}
                />
              );
            }),
          )}
          <Playhead clock={clock} scale={(t) => `${t * zoom}px`} />
        </div>
      </div>
      {pick && note ? (
        <div className="flex flex-wrap items-center gap-2" data-testid="harmony-note">
          <span className="min-w-0 text-sm">
            {ROW_LABEL[pick.part]}第 {index + 1} 個音：
            <strong>{value === null ? '不唱' : noteName(value)}</strong>
            <span className="text-muted">（主唱 {noteName(note.midi)}）</span>
          </span>
          <Button size="sm" icon={<ArrowUp />} onClick={() => step(1)}>
            上一階
          </Button>
          <Button size="sm" icon={<ArrowDown />} onClick={() => step(-1)}>
            下一階
          </Button>
          <Button
            size="sm"
            icon={<VolumeX />}
            disabled={value === null}
            onClick={() => change(null)}
          >
            不唱
          </Button>
          <Button
            size="sm"
            icon={<RotateCcw />}
            disabled={value === auto}
            onClick={() => change(undefined)}
          >
            照自動的
          </Button>
        </div>
      ) : (
        <p className="m-0 text-xs text-muted">
          點一個和聲的音來改。上下鍵換音，左右鍵換到旁邊的音。
        </p>
      )}
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-40 flex-1">
          <Field label="時間軸放大">
            <Slider min={20} max={200} step={10} value={zoom} onChange={setZoom} />
          </Field>
        </div>
        {edits.length ? (
          <Button
            size="sm"
            icon={<RotateCcw />}
            onClick={() =>
              tool.edit((d) => {
                d.edits = [];
              })
            }
          >
            {edits.length} 個改過的音全部照自動的
          </Button>
        ) : null}
      </div>
    </Panel>
  );
}
