/** 「立體」分頁：解析度、補正、接起來、底座、表面，和做出來的資料。 */
import { Field, Section, Segmented, Select, Slider, StatGrid, Toggle } from '@/ui';
import { type Doc, LIMIT, usedFaces } from './model';
import type { Favour } from './solid';
import { step, tweak, useDoc, useSession } from './store';
import { S } from './strings';

const T = S.solid;

const number = (v: number) => v.toLocaleString('zh-TW');

export function SolidTab() {
  const d = useDoc((s) => s.data);
  const solid = useSession((s) => s.solid);
  const set =
    <K extends 'repair' | 'join' | 'favour' | 'base'>(key: K) =>
    (v: Doc[K]) =>
      step((doc) => {
        doc[key] = v;
      });
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title={S.tabs.solid} fixed>
        <Field label={T.size} hint={T.sizeHint}>
          <Slider
            value={d.size}
            min={LIMIT.size[0]}
            max={LIMIT.size[1]}
            step={4}
            onChange={(v) =>
              tweak((doc) => {
                doc.size = Math.round(v);
              })
            }
          />
        </Field>
        <Field label={T.surface} hint={d.look.smooth ? T.surfaceHint : undefined}>
          <Segmented
            value={d.look.smooth ? 'smooth' : 'block'}
            onValueChange={(v) =>
              step((doc) => {
                doc.look.smooth = v === 'smooth';
              })
            }
            options={[
              { value: 'block', label: T.surfaces.block },
              { value: 'smooth', label: T.surfaces.smooth },
            ]}
          />
        </Field>
        <Field label={T.repair} hint={T.repairHint} layout="inline">
          <Toggle checked={d.repair} onCheckedChange={set('repair')} />
        </Field>
        <Field label={T.favour} hint={T.favourHint} hidden={!d.repair}>
          <Select<Favour>
            value={d.favour}
            onValueChange={set('favour')}
            options={(['even', ...usedFaces(d)] as const).map((v) => ({
              value: v,
              label: T.favours[v],
            }))}
          />
        </Field>
        <Field label={T.join} hint={T.joinHint} layout="inline">
          <Toggle checked={d.join} onCheckedChange={set('join')} />
        </Field>
        <Field label={T.base} hint={d.base === 'none' ? undefined : T.baseHint}>
          <Segmented
            value={d.base}
            onValueChange={set('base')}
            options={(['none', 'square', 'round'] as const).map((v) => ({
              value: v,
              label: T.bases[v],
            }))}
          />
        </Field>
      </Section>
      {solid ? (
        <StatGrid
          aria-label={T.stats}
          columns={3}
          testId="solid-stats"
          items={[
            { label: T.blocks, value: number(solid.stats.blocks), testId: 'stat-blocks' },
            { label: T.pieces, value: number(solid.stats.pieces), testId: 'stat-pieces' },
            {
              label: T.time,
              value: (solid.ms / 1000).toFixed(1),
              unit: T.seconds,
              testId: 'stat-time',
            },
          ]}
        />
      ) : null}
    </div>
  );
}
