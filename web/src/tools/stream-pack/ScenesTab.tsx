/** 「場景」分頁：要哪幾個場景、整面的三個（標題、一句話、名單、倒數）、透明的兩個（鏡頭框、聊天區…）、話題與時鐘 */
import { type ReactNode, useEffect, useState } from 'react';
import { Checkbox, Field, NumberInput, Section, Segmented, Show, Slider, Toggle } from '@/ui';
import { TextField } from './fields';
import {
  enabledScenes,
  FULL_IDS,
  type FullSceneId,
  LIVE_IDS,
  type LiveScene,
  type LiveSceneId,
} from './model';
import {
  COUNT_MODES,
  type CountMode,
  MAX,
  PLANS,
  type PlanId,
  RATIOS,
  type RatioId,
  SCENE_IDS,
  type SceneId,
  timeOfDay,
} from './scene/spec';
import { edit, gesture, patchView, usePack } from './store';
import { S } from './strings';

function PickScenes() {
  const on = usePack((s) => s.data.on);
  const count = SCENE_IDS.filter((id) => on[id]).length;
  return (
    <Section title={S.scene.on} persistKey="stream-pack:on" description={S.scene.onHint}>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {SCENE_IDS.map((id) => (
          <Checkbox
            key={id}
            label={S.scenes[id]}
            checked={on[id]}
            disabled={on[id] && count === 1}
            onCheckedChange={(v) => {
              edit((d) => {
                d.on[id] = v;
              });
              if (v) patchView({ scene: id });
            }}
          />
        ))}
      </div>
      {count === 1 ? <p className="m-0 text-xs text-muted">{S.scene.lastOne}</p> : null}
    </Section>
  );
}

/** 時刻：打到一半（「2」「20:」）先留著，看得懂才寫進內容；離開時整理成 20:00 */
function TimeField({ id }: { id: FullSceneId }) {
  const at = usePack((s) => s.data.full[id].count.at);
  const [typed, setTyped] = useState(at);
  useEffect(() => setTyped((t) => (timeOfDay(t) === at ? t : at)), [at]);
  const bad = timeOfDay(typed) === null;
  return (
    <Field label={S.scene.at} hint={S.scene.clockHint} error={bad ? S.scene.atBad : undefined}>
      <TextField
        value={typed}
        max={8}
        inputMode="numeric"
        className="w-28"
        invalid={bad}
        onChange={(v) => {
          setTyped(v);
          const t = timeOfDay(v);
          if (t)
            edit((d) => {
              d.full[id].count.at = t;
            });
        }}
      />
    </Field>
  );
}

function CountFields({ id }: { id: FullSceneId }) {
  const count = usePack((s) => s.data.full[id].count);
  return (
    <>
      <Field label={S.scene.count} hint={count.mode === 'minutes' ? S.scene.countHint : undefined}>
        <Segmented<CountMode>
          fullWidth
          value={count.mode}
          onValueChange={(v) =>
            edit((d) => {
              d.full[id].count.mode = v;
            })
          }
          options={COUNT_MODES.map((m) => ({ value: m, label: S.scene.countModes[m] }))}
        />
      </Field>
      <Show when={count.mode === 'minutes'}>
        <Field label={S.scene.minutes}>
          <NumberInput
            value={count.minutes}
            min={1}
            max={MAX.minutes}
            unit="分"
            className="w-32"
            onChange={gesture.live((v: number) =>
              edit((d) => {
                d.full[id].count.minutes = v;
              }),
            )}
            onCommit={gesture.commit}
          />
        </Field>
      </Show>
      {count.mode === 'clock' ? <TimeField id={id} /> : null}
      <Show when={count.mode !== 'off'}>
        <Field label={S.scene.done}>
          <TextField
            value={count.done}
            max={MAX.done}
            placeholder={S.scene.donePlaceholder}
            onChange={(v) =>
              edit((d) => {
                d.full[id].count.done = v;
              })
            }
          />
        </Field>
      </Show>
    </>
  );
}

function FullSection({ id }: { id: FullSceneId }) {
  const scene = usePack((s) => s.data.full[id]);
  return (
    <Section
      title={S.scenes[id]}
      persistKey={`stream-pack:scene-${id}`}
      defaultOpen={id === 'opening'}
      summary={scene.title}
    >
      <Field label={S.scene.title}>
        <TextField
          value={scene.title}
          max={MAX.title}
          onChange={(v) =>
            edit((d) => {
              d.full[id].title = v;
            })
          }
        />
      </Field>
      <Field label={S.scene.line}>
        <TextField
          value={scene.line}
          max={MAX.line}
          onChange={(v) =>
            edit((d) => {
              d.full[id].line = v;
            })
          }
        />
      </Field>
      {id === 'ending' ? null : <CountFields id={id} />}
      <Field label={S.scene.showCast} layout="inline">
        <Toggle
          checked={scene.showCast}
          onCheckedChange={(v) =>
            edit((d) => {
              d.full[id].showCast = v;
            })
          }
        />
      </Field>
    </Section>
  );
}

/** 開關的列：標籤＋開關 */
function Switches({ id, keys }: { id: LiveSceneId; keys: readonly SwitchKey[] }) {
  const live = usePack((s) => s.data.live[id]);
  return (
    <>
      {keys.map((k) => (
        <Field
          key={k}
          label={S.scene[k]}
          layout="inline"
          hint={k === 'cover' ? S.scene.coverHint : undefined}
        >
          <Toggle
            checked={live[k]}
            onCheckedChange={(v) =>
              edit((d) => {
                d.live[id][k] = v;
              })
            }
          />
        </Field>
      ))}
    </>
  );
}
type SwitchKey = {
  [K in keyof LiveScene]: LiveScene[K] extends boolean ? K : never;
}[Exclude<keyof LiveScene, 'left'>];

function LiveSection({ id }: { id: LiveSceneId }) {
  const live = usePack((s) => s.data.live[id]);
  const sided = live.chat || (live.plan === 'side' && live.cams > 0);
  return (
    <Section
      title={S.scenes[id]}
      persistKey={`stream-pack:scene-${id}`}
      defaultOpen={id === 'play'}
      summary={`${S.scene.cams} ${live.cams}`}
    >
      <Show when={id === 'talk'}>
        <Field label={S.scene.titleTalk}>
          <TextField
            value={live.title}
            max={MAX.title}
            onChange={(v) =>
              edit((d) => {
                d.live[id].title = v;
              })
            }
          />
        </Field>
      </Show>
      <Field label={S.scene.cams} hint={S.scene.camsHint}>
        <Slider
          value={live.cams}
          min={0}
          max={MAX.cams}
          step={1}
          unit="格"
          onChange={gesture.live((v: number) =>
            edit((d) => {
              d.live[id].cams = v;
            }),
          )}
          onCommit={gesture.commit}
        />
      </Field>
      <Show when={live.cams > 0}>
        <Field label={S.scene.plan} hint={S.scene.planHint[live.plan]}>
          <Segmented<PlanId>
            fullWidth
            value={live.plan}
            onValueChange={(v) =>
              edit((d) => {
                d.live[id].plan = v;
              })
            }
            options={PLANS.map((p) => ({ value: p, label: S.scene.plans[p] }))}
          />
        </Field>
        <Field label={S.scene.ratio}>
          <Segmented<RatioId>
            fullWidth
            value={live.ratio}
            onValueChange={(v) =>
              edit((d) => {
                d.live[id].ratio = v;
              })
            }
            options={RATIOS.map((r) => ({ value: r, label: S.scene.ratios[r] }))}
          />
        </Field>
      </Show>
      <Switches id={id} keys={['chat']} />
      <Show when={sided}>
        <Field label={S.scene.side}>
          <Segmented<'left' | 'right'>
            fullWidth
            value={live.left ? 'left' : 'right'}
            onValueChange={(v) =>
              edit((d) => {
                d.live[id].left = v === 'left';
              })
            }
            options={[
              { value: 'left', label: S.scene.left },
              { value: 'right', label: S.scene.right },
            ]}
          />
        </Field>
      </Show>
      <Switches id={id} keys={['topics', 'clock', 'onAir', 'links', 'board', 'cover']} />
    </Section>
  );
}

function SharedSection() {
  const topics = usePack((s) => s.data.topics);
  const clock = usePack((s) => s.data.clock);
  const change = (i: number, key: 'label' | 'text', v: string) =>
    edit((d) => {
      while (d.topics.length <= i) d.topics.push({ label: '', text: '' });
      d.topics[i][key] = v;
    });
  return (
    <Section
      title={S.scene.shared}
      persistKey="stream-pack:shared"
      description={S.scene.sharedHint}
    >
      <p className="m-0 text-sm font-medium text-fg">{S.scene.topicList}</p>
      {Array.from({ length: MAX.topics }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 固定三條
        <div key={i} className="flex min-w-0 gap-1.5">
          <TextField
            aria-label={S.scene.topicLabel(i + 1)}
            placeholder={i === 0 ? S.scene.topicLabelPlaceholder : undefined}
            value={topics[i]?.label ?? ''}
            max={MAX.topicLabel}
            onChange={(v) => change(i, 'label', v)}
            className="w-20 shrink-0"
          />
          <TextField
            aria-label={S.scene.topicText(i + 1)}
            placeholder={i === 0 ? S.scene.topicTextPlaceholder : undefined}
            value={topics[i]?.text ?? ''}
            max={MAX.topicText}
            onChange={(v) => change(i, 'text', v)}
            className="min-w-0 flex-1"
          />
        </div>
      ))}
      <p className="m-0 text-sm font-medium text-fg">{S.scene.clock}</p>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {(['h12', 'seconds', 'date'] as const).map((k) => (
          <Checkbox
            key={k}
            label={S.scene[k]}
            checked={clock[k]}
            onCheckedChange={(v) =>
              edit((d) => {
                d.clock[k] = v;
              })
            }
          />
        ))}
      </div>
    </Section>
  );
}

/** 改哪個場景就看哪個場景：設定區有焦點、按下時預覽跟著換 */
function Follow({ id, children }: { id: SceneId; children: ReactNode }) {
  const lookAt = () => patchView({ scene: id });
  return (
    <div className="min-w-0" onFocusCapture={lookAt} onPointerDownCapture={lookAt}>
      {children}
    </div>
  );
}

export function ScenesTab() {
  const on = usePack((s) => s.data.on);
  const anyLive = usePack((s) =>
    enabledScenes(s.data).some((id) => id === 'play' || id === 'talk'),
  );
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <PickScenes />
      {FULL_IDS.filter((id) => on[id]).map((id) => (
        <Follow key={id} id={id}>
          <FullSection id={id} />
        </Follow>
      ))}
      {LIVE_IDS.filter((id) => on[id]).map((id) => (
        <Follow key={id} id={id}>
          <LiveSection id={id} />
        </Follow>
      ))}
      {anyLive ? <SharedSection /> : null}
    </div>
  );
}
