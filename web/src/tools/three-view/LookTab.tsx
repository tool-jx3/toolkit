/** 「外觀」分頁：顏色、材質、光、背景。 */
import { ColorField, Field, Section, Segmented, Slider } from '@/ui';
import { DirectionPad } from '@/ui/DirectionPad';
import { DEFAULT_LOOK, FINISHES, type Look, usedFaces } from './model';
import { gesture, step, tweak, useDoc } from './store';
import { S } from './strings';

const T = S.look;

const recolor = (recipe: (look: Look) => void) => tweak((d) => recipe(d.look));

export function LookTab() {
  const look = useDoc((s) => s.data.look);
  const base = useDoc((s) => s.data.base);
  const doc = useDoc((s) => s.data);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title={T.color} fixed>
        <Field label={T.split}>
          <Segmented
            value={look.split ? 'three' : 'one'}
            onValueChange={(v) =>
              step((d) => {
                d.look.split = v === 'three';
              })
            }
            options={[
              { value: 'three', label: T.splits.three },
              { value: 'one', label: T.splits.one },
            ]}
          />
        </Field>
        {(look.split ? usedFaces(doc) : (['front'] as const)).map((f) => (
          <Field key={f} label={look.split ? S.face[f] : T.one}>
            <ColorField
              value={look.colors[f]}
              onChange={(v) =>
                recolor((l) => {
                  l.colors[f] = v;
                })
              }
            />
          </Field>
        ))}
        {base === 'none' ? null : (
          <Field label={T.base}>
            <ColorField
              value={look.baseColor}
              onChange={(v) =>
                recolor((l) => {
                  l.baseColor = v;
                })
              }
            />
          </Field>
        )}
        <Field label={T.finish}>
          <Segmented
            columns={3}
            value={look.finish}
            onValueChange={(v) =>
              step((d) => {
                d.look.finish = v;
              })
            }
            options={FINISHES.map((v) => ({ value: v, label: T.finishes[v] }))}
          />
        </Field>
      </Section>
      <Section title={T.light} fixed>
        <Field label={T.lightFrom}>
          <DirectionPad
            value={look.light}
            defaultValue={DEFAULT_LOOK.light}
            valueText={(v) => T.lightValue(v.x, v.y)}
            onChange={(v) => {
              gesture.begin();
              recolor((l) => {
                l.light = { x: v.x, y: v.y };
              });
            }}
            onCommit={gesture.commit}
          />
        </Field>
        <Field label={T.shade}>
          <Slider
            value={look.shade}
            min={0}
            max={100}
            unit="%"
            onChange={(v) =>
              recolor((l) => {
                l.shade = v;
              })
            }
          />
        </Field>
      </Section>
      <Section title={T.backdrop} fixed>
        <Field label={T.backdropKind} hint={T.backdropHint[look.backdrop]}>
          <Segmented
            value={look.backdrop}
            onValueChange={(v) =>
              step((d) => {
                d.look.backdrop = v;
              })
            }
            options={(['desk', 'clear', 'color'] as const).map((v) => ({
              value: v,
              label: T.backdrops[v],
            }))}
          />
        </Field>
        <Field label={T.backdropColor} hidden={look.backdrop !== 'color'}>
          <ColorField
            value={look.backdropColor}
            onChange={(v) =>
              recolor((l) => {
                l.backdropColor = v;
              })
            }
          />
        </Field>
      </Section>
    </div>
  );
}
