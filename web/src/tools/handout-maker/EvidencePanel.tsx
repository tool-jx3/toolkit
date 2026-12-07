/**
 * 「證據」分頁（2026-12-07，規格 1.8～1.15）：三種狀態（解讀後保留本文的塗黑）、證據小物（加、清單、屬性欄）、
 * 紙張老化、撕碎與碎紙、現場桌面。2026-12-07 補充：最上面的資料摘要（F79）、撕碎的「排回原位」（F76）。
 */
import {
  ArrowDown,
  ArrowUp,
  Bandage,
  Circle,
  Copy,
  Droplet,
  Droplets,
  Hexagon,
  PenLine,
  RectangleHorizontal,
  RotateCcw,
  Shuffle,
  Sparkles,
  Stamp,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import {
  Button,
  ColorField,
  Field,
  FieldRow,
  GestureScope,
  IconButton,
  NumberInput,
  Section,
  Segmented,
  Select,
  Slider,
  TextArea,
  Toggle,
  useToast,
} from '@/ui';
import {
  AGING_KEYS,
  agingActive,
  DESK_KINDS,
  type DeskKind,
  FOLDS,
  type Fold,
  GAP_RANGE,
  MARK_ADDS,
  MARK_DEFAULTS,
  MARK_HAS_TEXT,
  MARK_MAX,
  MARK_SIZE_RANGE,
  MARK_TEXT_MAX,
  MARK_UV_ONLY,
  type MarkAdd,
  newAging,
  newDesk,
  newTear,
  normalizeRot,
  STRIPS_RANGE,
  TEAR_MODES,
  type TearMode,
} from './evidence';
import { clipChars, normalizeColor, PAPER_THEMES } from './model';
import { randomSeed } from './norm';
import { markLabel } from './Preview';
import {
  addMark,
  duplicateMark,
  editAging,
  editDesk,
  editMark,
  editTear,
  gesture,
  moveMark,
  removeMark,
  resetPieces,
  setKeepCensor,
  setView,
  useActiveSel,
  useView,
} from './store';
import { S } from './strings';
import { evidenceSummary } from './summary';
import { tearGeometry } from './tear';

const textGesture = { onFocus: gesture.begin, onBlur: gesture.commit };

const ADD_ICONS: Record<MarkAdd, ReactNode> = {
  redact: <RectangleHorizontal />,
  circle: <Circle />,
  line: <PenLine />,
  cross: <X />,
  stamp: <Stamp />,
  note: <StickyNote />,
  blood: <Droplet />,
  wiped: <Droplets />,
  tape: <Bandage />,
  uvink: <Sparkles />,
  uvseal: <Hexagon />,
};

/* ---------- 資料摘要（2026-12-07 補充） ---------- */

export function SummarySection() {
  const h = useActiveSel((x) => ({
    theme: x.theme,
    body: x.body,
    marks: x.marks,
    keepCensor: x.keepCensor,
    chat: x.chat,
    tear: x.tear,
    width: x.width,
    height: x.height,
  }));
  const sum = evidenceSummary(h);
  const cells: [string, string, string][] = [
    ['theme', S.sumTheme, S.themes[sum.theme]],
    ['marks', S.sumMarks, S.sumCount(sum.marks, '個')],
    ['bars', S.sumBars, S.sumCount(sum.bars, '條')],
    ['censor', S.sumCensor, sum.censor === null ? S.sumNoCensorSms : S.sumCount(sum.censor, '段')],
    ['uv', S.sumUv, S.sumCount(sum.uv, '個')],
    ['tear', S.sumTear, sum.pieces ? S.sumCount(sum.pieces, '片') : S.sumNoTear],
  ];
  const d = sum.decoded;
  const changes = [
    d.censor ? S.sumDecodedCensor(d.censor) : '',
    d.bars ? S.sumDecodedBars(d.bars) : '',
    d.corrupt ? S.sumDecodedCorrupt(d.corrupt) : '',
    d.recalled ? S.sumDecodedRecalled(d.recalled) : '',
  ].filter(Boolean);
  return (
    <Section title={S.secSummary}>
      <dl
        className="m-0 grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-1.5"
        data-testid="evidence-summary"
      >
        {cells.map(([k, label, value]) => (
          <div
            key={k}
            className="flex min-w-0 flex-col rounded-md border border-border px-2 py-1"
            data-sum={k}
          >
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="m-0 text-sm font-medium break-words tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="m-0 text-xs text-muted" data-testid="summary-decoded">
        {changes.length ? `${S.sumDecoded}：${changes.join('、')}。` : S.sumDecodedNone}
      </p>
    </Section>
  );
}

/* ---------- 三種狀態 ---------- */

export function StatesSection() {
  const keep = useActiveSel((x) => !!x.keepCensor);
  return (
    <Section title={S.secStates}>
      <p className="m-0 text-xs text-muted">{S.statesHint}</p>
      <Field label={S.keepCensor} layout="inline" hint={S.keepCensorHint}>
        <Toggle checked={keep} onCheckedChange={setKeepCensor} />
      </Field>
    </Section>
  );
}

/* ---------- 證據小物 ---------- */

export function MarksSection() {
  const marks = useActiveSel((x) => x.marks ?? []);
  const selected = useView((v) => v.mark);
  const toast = useToast();
  const full = marks.length >= MARK_MAX;
  const current = marks.find((m) => m.id === selected) ?? null;
  return (
    <Section title={S.secMarks}>
      <p className="m-0 text-xs text-muted">{S.marksHint}</p>
      <div className="grid grid-cols-2 gap-1.5" data-testid="mark-adds">
        {MARK_ADDS.map((a) => (
          <Button
            key={a}
            size="sm"
            icon={ADD_ICONS[a]}
            disabled={full}
            wrap
            data-add={a}
            onClick={() => {
              if (addMark(a)) toast({ title: S.markAdded(S.markNames[a]), replace: true });
            }}
          >
            {S.markNames[a]}
          </Button>
        ))}
      </div>
      {full ? <p className="m-0 text-xs text-muted">{S.marksFull(MARK_MAX)}</p> : null}
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-xs text-muted">{S.markList}</span>
        {marks.length ? (
          <ul className="m-0 flex list-none flex-col gap-1 p-0" aria-label={S.markList}>
            {marks.map((m, i) => {
              const name = markLabel(m);
              const text = m.text.trim().split('\n')[0];
              return (
                <li
                  key={m.id}
                  className="flex min-w-0 items-center gap-1 rounded-sm border border-border px-1.5 py-1 data-[on]:border-accent data-[on]:bg-accent-soft"
                  data-on={m.id === selected || undefined}
                  data-mark={m.id}
                >
                  <button
                    type="button"
                    className="min-w-0 flex-1 truncate text-left text-sm"
                    aria-pressed={m.id === selected}
                    aria-label={S.markSelect(name)}
                    onClick={() => setView({ mark: m.id === selected ? null : m.id })}
                  >
                    {name}
                    {text ? <span className="text-muted">：{clipChars(text, 16)}</span> : null}
                  </button>
                  <IconButton
                    size="sm"
                    variant="ghost"
                    label={`${S.markUp}（${name}）`}
                    icon={<ArrowUp />}
                    disabled={i === marks.length - 1}
                    onClick={() => moveMark(m.id, 1)}
                  />
                  <IconButton
                    size="sm"
                    variant="ghost"
                    label={`${S.markDown}（${name}）`}
                    icon={<ArrowDown />}
                    disabled={i === 0}
                    onClick={() => moveMark(m.id, -1)}
                  />
                  <IconButton
                    size="sm"
                    variant="ghost"
                    label={`${S.markRemove}（${name}）`}
                    icon={<Trash2 />}
                    onClick={() => {
                      const gone = removeMark(m.id);
                      if (gone) toast({ title: S.markRemoved(markLabel(gone)), replace: true });
                    }}
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="m-0 text-xs text-muted">{S.markEmpty}</p>
        )}
      </div>
      {current ? <MarkProps id={current.id} /> : null}
    </Section>
  );
}

function MarkProps({ id }: { id: string }) {
  const m = useActiveSel((x) => x.marks?.find((it) => it.id === id) ?? null);
  if (!m) return null;
  const name = markLabel(m);
  const d = MARK_DEFAULTS[m.kind];
  const set = (recipe: Parameters<typeof editMark>[1]) => editMark(id, recipe);
  return (
    <div
      className="flex min-w-0 flex-col gap-3 rounded-md border border-border p-2.5"
      data-testid="mark-props"
      data-kind={m.kind}
    >
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 text-sm font-medium">{S.markProps(name)}</span>
        <Button size="sm" variant="ghost" icon={<Copy />} onClick={() => duplicateMark(id)}>
          {S.markDuplicate}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setView({ mark: null })}>
          {S.markDeselect}
        </Button>
      </div>
      {MARK_UV_ONLY.has(m.kind) || (m.kind === 'blood' && m.wiped) ? (
        <p className="m-0 text-xs text-muted">{S.markUvHint}</p>
      ) : null}
      <FieldRow columns={2}>
        <Field label={S.markX}>
          <NumberInput
            value={m.cx}
            min={-4800}
            max={7200}
            precision={1}
            unit={S.pxUnit}
            onChange={(v) =>
              set((x) => {
                x.cx = Math.round(v * 10) / 10;
              })
            }
          />
        </Field>
        <Field label={S.markY}>
          <NumberInput
            value={m.cy}
            min={-4800}
            max={7200}
            precision={1}
            unit={S.pxUnit}
            onChange={(v) =>
              set((x) => {
                x.cy = Math.round(v * 10) / 10;
              })
            }
          />
        </Field>
        <Field label={S.markW}>
          <NumberInput
            value={m.w}
            min={MARK_SIZE_RANGE.min}
            max={MARK_SIZE_RANGE.max}
            precision={1}
            unit={S.pxUnit}
            onChange={(v) =>
              set((x) => {
                x.w = Math.round(v * 10) / 10;
              })
            }
          />
        </Field>
        <Field label={S.markH}>
          <NumberInput
            value={m.h}
            min={MARK_SIZE_RANGE.min}
            max={MARK_SIZE_RANGE.max}
            precision={1}
            unit={S.pxUnit}
            onChange={(v) =>
              set((x) => {
                x.h = Math.round(v * 10) / 10;
              })
            }
          />
        </Field>
      </FieldRow>
      <Field label={S.markRot}>
        <Slider
          value={m.rot}
          min={-180}
          max={180}
          step={1}
          precision={1}
          unit={S.degUnit}
          onChange={gesture.live((v: number) =>
            set((x) => {
              x.rot = normalizeRot(v);
            }),
          )}
          onCommit={gesture.commit}
        />
      </Field>
      <Field
        label={S.markColor}
        labelSuffix={
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw />}
            disabled={m.color === d.color}
            onClick={() =>
              set((x) => {
                x.color = d.color;
              })
            }
          >
            {S.markColorReset}
          </Button>
        }
      >
        <GestureScope gesture={gesture}>
          <ColorField
            value={m.color}
            onChange={(v) =>
              set((x) => {
                x.color = normalizeColor(v.slice(0, 7), x.color);
              })
            }
          />
        </GestureScope>
      </Field>
      {MARK_HAS_TEXT.has(m.kind) ? (
        <Field label={S.markText}>
          <TextArea
            value={m.text}
            rows={2}
            data-field="mark-text"
            {...textGesture}
            onChange={(e) =>
              set((x) => {
                x.text = clipChars(e.target.value.replace(/\r\n?/g, '\n'), MARK_TEXT_MAX);
              })
            }
          />
        </Field>
      ) : null}
      {m.kind === 'redact' ? (
        <Field label={S.markKeep} layout="inline" hint={S.markKeepHint}>
          <Toggle
            checked={!!m.keep}
            onCheckedChange={(v) =>
              set((x) => {
                if (v) x.keep = true;
                else delete x.keep;
              })
            }
          />
        </Field>
      ) : null}
      {m.kind === 'blood' ? (
        <Field label={S.markWiped} layout="inline">
          <Toggle
            checked={!!m.wiped}
            onCheckedChange={(v) =>
              set((x) => {
                if (v) x.wiped = true;
                else delete x.wiped;
              })
            }
          />
        </Field>
      ) : null}
    </div>
  );
}

/* ---------- 紙張老化 ---------- */

export function AgingSection() {
  const h = useActiveSel((x) => ({ theme: x.theme, aging: x.aging }));
  const a = h.aging ?? newAging();
  const paper = PAPER_THEMES.has(h.theme);
  return (
    <Section title={S.secAging}>
      <p className="m-0 text-xs text-muted" data-testid="aging-note">
        {paper ? S.agingHint : S.agingDigital}
      </p>
      {AGING_KEYS.map((k) => (
        <Field key={k} label={S.agingKeys[k]}>
          <Slider
            value={a[k]}
            min={0}
            max={100}
            disabled={!paper}
            onChange={gesture.live((v: number) =>
              editAging((x) => {
                x[k] = Math.round(v);
              }),
            )}
            onCommit={gesture.commit}
          />
        </Field>
      ))}
      <Field label={S.fold}>
        <Segmented<Fold>
          value={a.fold}
          onValueChange={(v) =>
            editAging((x) => {
              x.fold = v;
            })
          }
          options={FOLDS.map((f) => ({ value: f, label: S.folds[f], disabled: !paper }))}
          fullWidth
        />
      </Field>
      <SeedRow
        seed={a.seed}
        disabled={!paper || !agingActive(h.aging)}
        onReseed={() =>
          editAging((x) => {
            x.seed = randomSeed(x.seed);
          })
        }
      />
    </Section>
  );
}

function SeedRow({
  seed,
  disabled,
  onReseed,
}: {
  seed: number;
  disabled?: boolean;
  onReseed: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" icon={<Shuffle />} disabled={disabled} onClick={onReseed}>
        {S.reseed}
      </Button>
      <span className="text-xs text-muted tabular-nums" data-testid="seed">
        {S.seedValue(seed)}
      </span>
    </div>
  );
}

/* ---------- 撕碎與碎紙 ---------- */

export function TearSection() {
  const h = useActiveSel((x) => ({ tear: x.tear, width: x.width, height: x.height }));
  const t = h.tear ?? newTear();
  const on = t.mode !== 'none';
  const count = on ? tearGeometry(t, h.width, h.height).count : 0;
  return (
    <Section title={S.secTear}>
      <p className="m-0 text-xs text-muted">{S.tearHint}</p>
      <Field label={S.tearMode} hint={on ? S.tearPieces(count) : undefined}>
        <Select<TearMode>
          value={t.mode}
          data-testid="tear-select"
          onValueChange={(v) =>
            editTear((x) => {
              x.mode = v;
            })
          }
          options={TEAR_MODES.map((m) => ({ value: m, label: S.tearModes[m] }))}
        />
      </Field>
      {t.mode === 'shred' ? (
        <Field label={S.strips}>
          <Slider
            value={t.strips}
            min={STRIPS_RANGE.min}
            max={STRIPS_RANGE.max}
            unit={S.stripsUnit}
            onChange={gesture.live((v: number) =>
              editTear((x) => {
                x.strips = Math.round(v);
              }),
            )}
            onCommit={gesture.commit}
          />
        </Field>
      ) : null}
      <Field label={S.rough}>
        <Slider
          value={t.rough}
          min={0}
          max={100}
          disabled={!on}
          onChange={gesture.live((v: number) =>
            editTear((x) => {
              x.rough = Math.round(v);
            }),
          )}
          onCommit={gesture.commit}
        />
      </Field>
      <Field label={S.gap}>
        <Slider
          value={t.gap}
          min={GAP_RANGE.min}
          max={GAP_RANGE.max}
          unit={S.pxUnit}
          disabled={!on}
          onChange={gesture.live((v: number) =>
            editTear((x) => {
              x.gap = Math.round(v);
            }),
          )}
          onCommit={gesture.commit}
        />
      </Field>
      <Field label={S.tilt} layout="inline">
        <Toggle
          checked={t.tilt}
          disabled={!on}
          onCheckedChange={(v) =>
            editTear((x) => {
              x.tilt = v;
            })
          }
        />
      </Field>
      <SeedRow
        seed={t.seed}
        disabled={!on}
        onReseed={() =>
          editTear((x) => {
            x.seed = randomSeed(x.seed);
          })
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          icon={<RotateCcw />}
          disabled={!on || !t.moved}
          data-testid="tear-pieces-reset"
          onClick={resetPieces}
        >
          {S.piecesReset}
        </Button>
        <span className="text-xs text-muted">{S.piecesResetHint}</span>
      </div>
    </Section>
  );
}

/* ---------- 現場桌面 ---------- */

export function DeskSection() {
  const d = useActiveSel((x) => x.desk) ?? newDesk();
  return (
    <Section title={S.secDesk}>
      <p className="m-0 text-xs text-muted">{S.deskHint}</p>
      <Field label={S.deskKind}>
        <Segmented<DeskKind>
          value={d.kind}
          onValueChange={(v) =>
            editDesk((x) => {
              x.kind = v;
            })
          }
          options={DESK_KINDS.map((k) => ({ value: k, label: S.desks[k] }))}
          columns={2}
        />
      </Field>
      <Field label={S.deskProps} layout="inline">
        <Toggle
          checked={d.props}
          disabled={d.kind === 'none'}
          onCheckedChange={(v) =>
            editDesk((x) => {
              x.props = v;
            })
          }
        />
      </Field>
    </Section>
  );
}
