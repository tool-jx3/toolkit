import {
  DUOS,
  isFlame,
  isLoop,
  isWipe,
  type Look,
  PALETTE_IDS,
  PALETTES,
  type PaletteId,
  palettesOf,
  preset,
  TONE_NAMES,
} from '@/core/sakugafx';
import { Button, ColorField, Field, Section } from '@/ui';
import { GestureScope } from '@/ui/GestureScope';
import { layerOf, tool } from './model';
import { F, type Focus } from './shared';
import { LOOK_HINT, LOOK_LABEL } from './strings';

function Dial({ id, name }: { id: number; name: keyof Look }) {
  const signed = ['stretch', 'twist', 'spin', 'lift'].includes(name);
  const unit = name === 'angle' ? 180 : 100;
  return (
    <F.Slide
      label={LOOK_LABEL[name]}
      hint={LOOK_HINT[name]}
      min={name === 'angle' || signed ? -unit : 0}
      max={unit}
      unit={name === 'angle' ? '°' : undefined}
      get={(d) => Math.round(layerOf(d, id).recipe.look[name] * unit)}
      set={(d, v) => {
        layerOf(d, id).recipe.look[name] = v / unit;
      }}
    />
  );
}
function Swatches({ list }: { list: readonly string[] }) {
  return (
    <span className="flex overflow-hidden rounded-sm border border-border" aria-hidden="true">
      {list.map((c, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 顏色可以重複，順序不會變
        <span key={i} className="block h-3 w-2" style={{ background: c }} />
      ))}
    </span>
  );
}
function Palettes({ id }: { id: number }) {
  const effect = tool.use((d) => layerOf(d, id).recipe.effect);
  const fit = palettesOf(effect);
  /* 適合這種特效的排在前面 */
  const list: PaletteId[] = [...fit, ...PALETTE_IDS.filter((p) => !fit.includes(p))];
  return (
    <>
      <Field label="配色">
        <div className="flex flex-wrap gap-2">
          {list.map((p) => (
            <Button
              key={p}
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  layerOf(d, id).recipe.colors = [...PALETTES[p].colors];
                })
              }
            >
              <Swatches list={PALETTES[p].colors.slice(0, 5)} />
              {PALETTES[p].name}
            </Button>
          ))}
        </div>
      </Field>
      <F.Seg
        label="顏色分幾階"
        hint="越少越簡潔。"
        get={(d) => String(layerOf(d, id).recipe.shades)}
        set={(d, v) => {
          layerOf(d, id).recipe.shades = Number(v);
        }}
        options={['4', '3', '2'].map((value) => ({ value, label: `${value} 階` }))}
      />
    </>
  );
}
function Tones({ id }: { id: number }) {
  const colors = tool.use((d) => layerOf(d, id).recipe.colors);
  return (
    <>
      {TONE_NAMES.map((name, i) => (
        <Field key={name} label={name}>
          <GestureScope gesture={tool.gesture}>
            <ColorField
              value={colors[i]!}
              onChange={(v) =>
                tool.edit((d) => {
                  layerOf(d, id).recipe.colors[i] = v;
                })
              }
            />
          </GestureScope>
        </Field>
      ))}
    </>
  );
}
function Duo() {
  const on = tool.use((d) => d.duo.on);
  return (
    <Section title="只用兩色" persistKey="sakuga-fx:duo">
      <F.Switch
        label="整張只用兩個顏色"
        hint="像漫畫，或是給綠幕去背用；所有圖層一起改。"
        get={(d) => d.duo.on}
        set={(d, v) => {
          d.duo.on = v;
        }}
      />
      {on && (
        <>
          <Field label="組合">
            <div className="flex flex-wrap gap-2">
              {DUOS.map(([name, front, back]) => (
                <Button
                  key={name}
                  size="sm"
                  onClick={() =>
                    tool.edit((d) => {
                      Object.assign(d.duo, { front, back });
                    })
                  }
                >
                  <Swatches list={[back, front, back]} />
                  {name}
                </Button>
              ))}
            </div>
          </Field>
          <F.Color
            label="畫的顏色"
            get={(d) => d.duo.front}
            set={(d, v) => {
              d.duo.front = v;
            }}
          />
          <F.Switch
            label="塗滿底色"
            hint="關掉的話，底色的地方是透明的。"
            get={(d) => d.duo.fill}
            set={(d, v) => {
              d.duo.fill = v;
            }}
          />
          <F.Color
            label="底色"
            get={(d) => d.duo.back}
            set={(d, v) => {
              d.duo.back = v;
            }}
          />
          <F.Slide
            label="塗滿的範圍"
            hint="數字越大，越多暗部也會塗上顏色。"
            min={1}
            max={4}
            get={(d) => d.duo.ink}
            set={(d, v) => {
              d.duo.ink = v;
            }}
          />
        </>
      )}
    </Section>
  );
}
export function LookTab({ focus: { id } }: { focus: Focus }) {
  const effect = tool.use((d) => layerOf(d, id).recipe.effect);
  const duo = tool.use((d) => d.duo.on);
  const wipe = isWipe(effect);
  const amount: (keyof Look)[] = ['size', 'power', 'density', 'grain', 'snap'];
  if (!wipe && !isLoop(effect)) amount.push('breakup');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {!duo && (
        <>
          <Section title="顏色" persistKey="sakuga-fx:color">
            <Palettes id={id} />
          </Section>
          <Section title="一個一個改顏色" persistKey="sakuga-fx:tones" defaultOpen={false}>
            <Tones id={id} />
          </Section>
        </>
      )}
      <Section title="份量" persistKey="sakuga-fx:amount">
        {amount.map((k) => (
          <Dial key={k} id={id} name={k} />
        ))}
        <Button
          onClick={() =>
            tool.edit((d) => {
              const { recipe } = layerOf(d, id);
              recipe.look = { ...preset(recipe.effect).look };
            })
          }
        >
          份量與形狀回到預設
        </Button>
      </Section>
      <Section title="形狀" persistKey="sakuga-fx:shape">
        {(!wipe || isFlame(effect)) && <Dial id={id} name="rough" />}
        <Dial id={id} name="line" />
        <Dial id={id} name="glow" />
        <Dial id={id} name="angle" />
        {!wipe && (
          <>
            <Dial id={id} name="stretch" />
            <Dial id={id} name="twist" />
            <Dial id={id} name="spin" />
            {!isLoop(effect) && <Dial id={id} name="lift" />}
          </>
        )}
      </Section>
      <Duo />
    </div>
  );
}
