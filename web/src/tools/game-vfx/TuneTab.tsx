/** 調整：這種特效自己的設定，照 effects.json 列出來；下面是整份換色 */
import { Dices, RotateCcw } from 'lucide-react';
import { Button, Notice, Section } from '@/ui';
import { effectOf, type Param, stagingOf } from './catalog';
import type { Value } from './fx';
import { PLAIN_TONE, tool, type VfxDoc } from './model';
import { labelOf, OPTIONS, unitOf } from './params';
import { LIMITS, TAKES } from './rules';
import { F } from './shared';

const current = (d: VfxDoc, p: Param): Value => d.options[p.key] ?? p.value;
const put = (d: VfxDoc, p: Param, v: Value) => {
  const { [p.key]: _old, ...rest } = d.options;
  d.options = v === p.value ? rest : { ...rest, [p.key]: v };
};
/** 小數：分一百格左右，取好讀的數 */
const stepOf = (min: number, max: number) => (max - min > 40 ? 1 : max - min > 4 ? 0.1 : 0.05);

function ParamField({ p }: { p: Param }) {
  const { label, hint } = labelOf(p.key);
  const common = { label, hint };
  if (p.type === 'color')
    return (
      <F.Color {...common} get={(d) => current(d, p) as string} set={(d, v) => put(d, p, v)} />
    );
  if (p.type === 'switch')
    return (
      <F.Switch {...common} get={(d) => current(d, p) as boolean} set={(d, v) => put(d, p, v)} />
    );
  if (p.type === 'pick')
    return (
      <F.Pick<string>
        {...common}
        get={(d) => current(d, p) as string}
        set={(d, v) => put(d, p, v)}
        options={p.options.map((value) => ({ value, label: OPTIONS[value] ?? value }))}
      />
    );
  return (
    <F.Slide
      {...common}
      min={p.min}
      max={p.max}
      step={p.type === 'whole' ? 1 : stepOf(p.min, p.max)}
      unit={unitOf(p.key)}
      get={(d) => current(d, p) as number}
      set={(d, v) => put(d, p, v)}
    />
  );
}

export function TuneTab() {
  const id = tool.use((d) => d.effect);
  const changed = tool.use((d) => Object.keys(d.options).length > 0);
  const effect = effectOf(id);
  const colors = effect.params.filter((p) => p.type === 'color');
  const others = effect.params.filter((p) => p.type !== 'color');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title={effect.name}
        fixed
        description={effect.note}
        actions={
          <Button
            size="sm"
            icon={<RotateCcw />}
            disabled={!changed}
            onClick={() =>
              tool.edit((d) => {
                d.options = {};
              })
            }
          >
            還原這種特效
          </Button>
        }
      >
        {colors.map((p) => (
          <ParamField key={`${id}:${p.key}`} p={p} />
        ))}
        {others.map((p) => (
          <ParamField key={`${id}:${p.key}`} p={p} />
        ))}
        {effect.params.length ? null : (
          <Notice>這種特效沒有自己的設定。下面可以整份換色，「畫面」裡可以改速度和角度。</Notice>
        )}
        {stagingOf(id).seeded && (
          <Button
            icon={<Dices />}
            onClick={() =>
              tool.edit((d) => {
                d.plan.seed = (d.plan.seed + 1) % TAKES;
              })
            }
          >
            換一種排法
          </Button>
        )}
      </Section>
      <Section
        title="整份換色"
        persistKey="game-vfx:tone"
        description="每一種特效都可以用，不會動到背景。"
        actions={
          <Button
            size="sm"
            icon={<RotateCcw />}
            onClick={() =>
              tool.edit((d) => {
                d.tone = { ...PLAIN_TONE };
              })
            }
          >
            重設
          </Button>
        }
      >
        <F.Slide
          label="轉色相"
          min={-180}
          max={180}
          unit="°"
          get={(d) => d.tone.hue}
          set={(d, v) => {
            d.tone.hue = v;
          }}
        />
        {(
          [
            ['saturation', '鮮豔程度'],
            ['bright', '亮度'],
          ] as const
        ).map(([key, label]) => (
          <F.Slide
            key={key}
            label={label}
            min={LIMITS[key][0] * 100}
            max={LIMITS[key][1] * 100}
            unit="%"
            get={(d) => Math.round(d.tone[key] * 100)}
            set={(d, v) => {
              d.tone[key] = v / 100;
            }}
          />
        ))}
      </Section>
    </div>
  );
}
