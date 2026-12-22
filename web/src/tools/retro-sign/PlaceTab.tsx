/** 「場景」分頁：時間、上照的燈、牆。 */
import { Field, Notice, Section, Segmented, Select, Slider, Toggle } from '@/ui';
import { ANGLE_MAX, glows, TIMES, WALLS, type Wall } from './model';
import { step, tweak, useDoc } from './store';
import { S } from './strings';

const T = S.place;

export function PlaceTab() {
  const d = useDoc((s) => s.data);
  const lit = glows(d);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title={T.time} fixed>
        <Segmented
          fullWidth
          aria-label={T.time}
          value={d.time}
          onValueChange={(v) =>
            step((x) => {
              x.time = v;
            })
          }
          options={TIMES.map((t) => ({ value: t, label: T.times[t] }))}
        />
        <Field label={T.spot} hint={lit ? T.spotOff : T.spotHint} layout="inline">
          <Toggle
            checked={d.spot && !lit}
            disabled={lit}
            onCheckedChange={(v) =>
              step((x) => {
                x.spot = v;
              })
            }
          />
        </Field>
      </Section>
      <Section title={T.wall} fixed>
        <Select<Wall>
          aria-label={T.wall}
          value={d.wall}
          onValueChange={(v) =>
            step((x) => {
              x.wall = v;
            })
          }
          options={WALLS.map((w) => ({ value: w, label: T.walls[w] }))}
        />
        {d.kind === 'side' && d.wall !== 'none' ? <Notice tone="info">{T.sideHint}</Notice> : null}
        <Field label={T.margin} hidden={d.wall === 'none'}>
          <Slider
            value={d.margin}
            min={0}
            max={100}
            onChange={(v) =>
              tweak((x) => {
                x.margin = v;
              })
            }
          />
        </Field>
      </Section>
      <Section title={T.angle} fixed>
        <Slider
          aria-label={T.angle}
          value={d.kind === 'side' ? 0 : d.angle}
          min={-ANGLE_MAX}
          max={ANGLE_MAX}
          unit="°"
          disabled={d.kind === 'side'}
          onChange={(v) =>
            tweak((x) => {
              x.angle = v;
            })
          }
        />
        <p className="m-0 text-xs text-muted">{d.kind === 'side' ? T.angleSide : T.angleHint}</p>
      </Section>
    </div>
  );
}
