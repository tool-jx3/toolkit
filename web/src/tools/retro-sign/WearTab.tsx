/** 「舊與壞」分頁：舊的程度、種子、哪些痕跡、哪幾盞燈壞掉。 */
import { Dices, Lightbulb, LightbulbOff, Zap } from 'lucide-react';
import { Button, Checkbox, Field, Notice, Section, Segmented, Slider, Toggle } from '@/ui';
import { flickers, type LampItem, lampItems, lampState, NEXT_STATE } from './lamps';
import { SECONDS, SEED_MAX, type Wear, wearsOf } from './model';
import { reroll, step, tweak, useDoc } from './store';
import { S } from './strings';

const T = S.wear;

const ageWord = (v: number): string =>
  T.ages[v === 0 ? 0 : v < 30 ? 1 : v < 60 ? 2 : v < 90 ? 3 : 4];

const STATE_ICON = { on: Lightbulb, flicker: Zap, dead: LightbulbOff };

function Lamp({ item }: { item: LampItem }) {
  const state = useDoc((s) => lampState(s.data, item.id));
  const Icon = STATE_ICON[state];
  return (
    <Button
      size="sm"
      icon={<Icon />}
      pressedLook={state !== 'on'}
      aria-label={T.lampOf(item.name, T.state[state])}
      title={T.state[state]}
      data-lamp={item.id}
      data-state={state}
      onClick={() =>
        step((d) => {
          const next = NEXT_STATE[lampState(d, item.id)];
          if (next === 'on') delete d.lamps[item.id];
          else d.lamps[item.id] = next;
        })
      }
    >
      {item.name}
    </Button>
  );
}

function Lamps() {
  const d = useDoc((s) => s.data);
  const items = lampItems(d);
  if (!items.length) return <p className="m-0 text-sm text-muted">{T.lampsNone}</p>;
  const broken = items.some((l) => d.lamps[l.id]);
  return (
    <>
      <fieldset aria-label={T.lamps} className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0">
        {items.map((l) => (
          <Lamp key={l.id} item={l} />
        ))}
      </fieldset>
      {broken ? (
        <Button
          size="sm"
          variant="ghost"
          className="self-start"
          onClick={() =>
            step((x) => {
              x.lamps = {};
            })
          }
        >
          {T.allOn}
        </Button>
      ) : null}
      {broken && d.time === 'day' ? <Notice tone="info">{T.lampsDay}</Notice> : null}
      {flickers(d) ? (
        <>
          <Field label={T.seconds}>
            <Segmented
              value={String(d.motion.seconds)}
              onValueChange={(v) =>
                step((x) => {
                  x.motion.seconds = Number(v);
                })
              }
              options={SECONDS.map((n) => ({
                value: String(n),
                label: `${n} ${T.secondsUnit}`,
              }))}
            />
          </Field>
          <Field label={T.calm} hint={d.motion.calm ? T.calmHint : T.flash} layout="inline">
            <Toggle
              checked={d.motion.calm}
              onCheckedChange={(v) =>
                step((x) => {
                  x.motion.calm = v;
                })
              }
            />
          </Field>
        </>
      ) : null}
    </>
  );
}

export function WearTab() {
  const d = useDoc((s) => s.data);
  const marks = wearsOf(d);
  const nameOf = (w: Wear) => T.special[d.kind]?.[w] ?? T.names[w];
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title={T.title} fixed>
        <Field label={T.age} labelSuffix={ageWord(d.age)}>
          <Slider
            value={d.age}
            min={0}
            max={100}
            onChange={(v) =>
              tweak((x) => {
                x.age = v;
              })
            }
          />
        </Field>
        <Field label={T.seed} hint={T.rerollHint}>
          <div className="flex min-w-0 flex-col gap-2">
            <Slider
              value={d.seed}
              min={0}
              max={SEED_MAX}
              onChange={(v) =>
                tweak((x) => {
                  x.seed = v;
                })
              }
            />
            <Button icon={<Dices />} className="self-start" onClick={reroll}>
              {T.reroll}
            </Button>
          </div>
        </Field>
        <Field label={T.marks}>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {marks.map((w) => (
              <Checkbox
                key={w}
                label={nameOf(w)}
                checked={!d.without.includes(w)}
                onCheckedChange={(on) =>
                  step((x) => {
                    x.without = on ? x.without.filter((q) => q !== w) : [...x.without, w];
                  })
                }
              />
            ))}
          </div>
        </Field>
      </Section>
      <Section title={T.lamps} fixed description={lampItems(d).length ? T.lampsHint : undefined}>
        <Lamps />
      </Section>
    </div>
  );
}
