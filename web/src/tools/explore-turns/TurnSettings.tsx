/**
 * 「回合與檢定」分頁：回合長度、時間軌、開始的時刻（F11～F13）；遭遇檢定（F20～F25）；進行（鎖住、演出）；範例情境（F08）。
 */
import { useState } from 'react';
import { historyGesture } from '@/core/storage';
import {
  Button,
  Field,
  FieldRow,
  NumberInput,
  Section,
  Segmented,
  Select,
  TextInput,
  Toggle,
  useToast,
} from '@/ui';
import { applyScene } from './actions';
import {
  bcdiceText,
  type CompareOp,
  clampTarget,
  hitChance,
  parseCheckText,
  readDice,
  targetForChance,
} from './dice';
import { SCENES } from './examples';
import { type ExploreData, LIMITS, TURN_RANGE, type TurnUnit, UNIT_MINUTES } from './model';
import { edit, useExplore } from './store';
import { duration, hhmm, S } from './strings';

const g = historyGesture(useExplore);
const PRESET_DICE = ['1D100', '1D20', '1D12', '1D6'] as const;
const CHANCE_PRESETS = [10, 35, 50, 75] as const;

const set = (recipe: (s: ExploreData['settings']) => void) => edit((d) => recipe(d.settings));

function TimeSection({ s }: { s: ExploreData['settings'] }) {
  const factor = UNIT_MINUTES[s.turnUnit];
  const [lo, hi] = TURN_RANGE[s.turnUnit];
  const span = s.track * s.turnMinutes;
  return (
    <Section title={S.settings.timeTitle} persistKey="explore-turns:time">
      <Field label={S.settings.turnLength} hint={S.settings.turnLengthHint}>
        <div className="flex flex-wrap items-center gap-2">
          <NumberInput
            className="w-28"
            value={Math.round(s.turnMinutes / factor)}
            min={lo}
            max={hi}
            onChange={g.live((v) =>
              set((x) => {
                x.turnMinutes = v * factor;
              }),
            )}
            onCommit={g.commit}
          />
          <Segmented<TurnUnit>
            aria-label={S.settings.turnLength}
            value={s.turnUnit}
            onValueChange={(u) =>
              set((x) => {
                const [a, b] = TURN_RANGE[u];
                const v = Math.min(b, Math.max(a, Math.round(x.turnMinutes / UNIT_MINUTES[u])));
                x.turnUnit = u;
                x.turnMinutes = v * UNIT_MINUTES[u];
              })
            }
            options={(['min', 'hour', 'day'] as const).map((u) => ({
              value: u,
              label: S.settings.units[u],
            }))}
          />
        </div>
      </Field>
      <Field label={S.settings.track} hint={S.settings.trackHint(duration(span))}>
        <NumberInput
          className="w-40"
          value={s.track}
          min={LIMITS.track[0]}
          max={LIMITS.track[1]}
          unit={S.settings.trackUnit}
          onChange={g.live((v) =>
            set((x) => {
              x.track = v;
            }),
          )}
          onCommit={g.commit}
        />
      </Field>
      <FieldRow columns={2}>
        <Field label={S.settings.startDay}>
          <NumberInput
            value={s.startDay}
            min={LIMITS.day[0]}
            max={LIMITS.day[1]}
            onChange={g.live((v) =>
              set((x) => {
                x.startDay = v;
              }),
            )}
            onCommit={g.commit}
          />
        </Field>
        <Field label={S.settings.startTime}>
          <TextInput
            type="time"
            value={hhmm(s.startMinute, 0)}
            onFocus={g.begin}
            onBlur={g.commit}
            onChange={(e) => {
              const m = /^(\d{1,2}):(\d{2})/.exec(e.target.value);
              if (!m) return;
              const v = Math.min(23, Number(m[1])) * 60 + Math.min(59, Number(m[2]));
              set((x) => {
                x.startMinute = v;
              });
            }}
          />
        </Field>
      </FieldRow>
    </Section>
  );
}

function CheckSection({ s }: { s: ExploreData['settings'] }) {
  const [customMode, setCustomMode] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const shape = readDice(s.checkDice);
  const p = shape ? hitChance(shape, s.op, s.target) : 0;
  const isPreset = (PRESET_DICE as readonly string[]).includes(s.checkDice);
  const custom = customMode || !isPreset;

  /** 換骰子：門檻換成機率最接近的 */
  const changeDice = (code: string, op?: CompareOp, target?: number) =>
    set((x) => {
      const next = readDice(code);
      if (!next) return;
      const before = readDice(x.checkDice);
      const chance = before ? hitChance(before, x.op, x.target) : 0.35;
      if (op) x.op = op;
      x.checkDice = next.code;
      x.target =
        target !== undefined ? clampTarget(next, target) : targetForChance(next, x.op, chance);
    });

  const commitDraft = () => {
    if (draft === null) return;
    const r = parseCheckText(draft);
    if (!r.ok) {
      setError(true);
      return;
    }
    setError(false);
    setDraft(null);
    changeDice(r.shape.code, r.op, r.target);
  };

  return (
    <Section title={S.settings.checkTitle} persistKey="explore-turns:check">
      <Field label={S.settings.every}>
        <NumberInput
          className="w-32"
          value={s.every}
          min={LIMITS.every[0]}
          max={LIMITS.every[1]}
          unit={S.settings.everyUnit}
          onChange={g.live((v) =>
            set((x) => {
              x.every = v;
            }),
          )}
          onCommit={g.commit}
        />
      </Field>
      <Field label={S.settings.dice}>
        <Segmented
          value={custom ? 'custom' : s.checkDice}
          onValueChange={(v) => {
            if (v === 'custom') {
              setCustomMode(true);
              setDraft(s.checkDice);
              return;
            }
            setCustomMode(false);
            setDraft(null);
            setError(false);
            changeDice(v);
          }}
          options={[
            ...PRESET_DICE.map((v) => ({ value: v, label: v })),
            { value: 'custom', label: S.settings.custom },
          ]}
        />
      </Field>
      {custom ? (
        <Field
          label={S.settings.customLabel}
          hint={S.settings.customHint}
          error={error ? S.settings.customError : undefined}
        >
          <TextInput
            value={draft ?? s.checkDice}
            placeholder={S.settings.customPlaceholder}
            invalid={error}
            maxLength={LIMITS.checkDice}
            data-testid="check-custom"
            onChange={(e) => {
              setDraft(e.target.value);
              setError(false);
            }}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitDraft();
              if (e.key === 'Escape') {
                setDraft(null);
                setError(false);
              }
            }}
          />
        </Field>
      ) : null}
      <FieldRow columns={2}>
        <Field label={S.settings.op}>
          <Segmented<CompareOp>
            value={s.op}
            onValueChange={(op) =>
              set((x) => {
                x.op = op;
              })
            }
            options={[
              { value: 'le', label: S.settings.ops.le },
              { value: 'ge', label: S.settings.ops.ge },
            ]}
          />
        </Field>
        <Field label={S.settings.target}>
          <NumberInput
            value={s.target}
            min={shape?.min}
            max={shape?.max}
            onChange={g.live((v) =>
              set((x) => {
                x.target = v;
              }),
            )}
            onCommit={g.commit}
          />
        </Field>
      </FieldRow>
      <p className="m-0 text-sm" data-testid="chance">
        {S.settings.chance(p, s.every)}
      </p>
      <p className="m-0 text-xs text-muted">
        {S.settings.bcdice}：
        <code className="font-mono text-fg">{bcdiceText(s.checkDice, s.op, s.target)}</code>
      </p>
      <Field label={S.settings.presets}>
        <div className="flex flex-wrap gap-1.5">
          {CHANCE_PRESETS.map((pct) => (
            <Button
              key={pct}
              size="sm"
              title={S.settings.presetHint(pct)}
              onClick={() => {
                setCustomMode(false);
                setDraft(null);
                changeDice('1D100', 'le', pct);
              }}
            >
              {S.settings.presetLabel(pct)}
            </Button>
          ))}
        </div>
      </Field>
    </Section>
  );
}

function PlaySection({ s }: { s: ExploreData['settings'] }) {
  return (
    <Section title={S.settings.playTitle} persistKey="explore-turns:play">
      <Field label={S.settings.lock} hint={S.settings.lockHint} layout="inline">
        <Toggle
          checked={s.lock}
          onCheckedChange={(v) =>
            set((x) => {
              x.lock = v;
            })
          }
        />
      </Field>
      <Field label={S.settings.anim} hint={S.settings.animHint} layout="inline">
        <Toggle
          checked={s.anim}
          onCheckedChange={(v) =>
            set((x) => {
              x.anim = v;
            })
          }
        />
      </Field>
    </Section>
  );
}

function SceneSection() {
  const toast = useToast();
  const [scene, setScene] = useState<string>(SCENES[0].id);
  return (
    <Section title={S.settings.sceneTitle} persistKey="explore-turns:scene">
      <Field label={S.settings.scene} hint={S.settings.sceneHint}>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            className="min-w-0 flex-1"
            value={scene}
            onValueChange={setScene}
            options={SCENES.map((x) => ({
              value: x.id,
              label: x.name,
              description: x.description,
            }))}
          />
          <Button onClick={() => applyScene(scene, toast)}>{S.settings.sceneApply}</Button>
        </div>
      </Field>
    </Section>
  );
}

export function TurnSettings() {
  const s = useExplore((st) => st.data.settings);
  return (
    <div className="flex flex-col gap-3">
      <TimeSection s={s} />
      <CheckSection s={s} />
      <PlaySection s={s} />
      <SceneSection />
    </div>
  );
}
