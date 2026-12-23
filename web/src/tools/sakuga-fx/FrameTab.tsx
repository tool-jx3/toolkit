import { FLOWS, FPS, isLoop, isWipe, MAX_FRAMES, MIN_FRAMES } from '@/core/sakugafx';
import { Section } from '@/ui';
import { layerOf, MAX_REPEAT, SIZES, tool } from './model';
import { F, type Focus } from './shared';
import { FLOW_LABEL, STEP_LABEL } from './strings';

export function FrameTab({ focus: { id } }: { focus: Focus }) {
  const recipe = tool.use((d) => layerOf(d, id).recipe);
  const size = tool.use((d) => `${d.width}x${d.height}`);
  const known = (SIZES as readonly string[]).includes(size);
  const wipe = isWipe(recipe.effect);
  const once = !wipe && !isLoop(recipe.effect);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="時間" persistKey="sakuga-fx:time">
        <F.Slide
          label="一共幾格"
          hint={`每秒 ${FPS} 格，現在是 ${(recipe.frames / FPS).toFixed(2)} 秒。`}
          min={MIN_FRAMES}
          max={MAX_FRAMES}
          unit="格"
          get={(d) => layerOf(d, id).recipe.frames}
          set={(d, v) => {
            layerOf(d, id).recipe.frames = v;
          }}
        />
        <F.Pick
          label="一張圖停幾格"
          get={(d) => String(layerOf(d, id).recipe.step)}
          set={(d, v) => {
            layerOf(d, id).recipe.step = Number(v);
          }}
          options={STEP_LABEL.map((label, i) => ({
            value: String(i),
            label: i || once ? label : '自動（兩格換一張）',
          }))}
        />
        {once && (
          <F.Pick
            label="時間的快慢"
            get={(d) => layerOf(d, id).recipe.flow}
            set={(d, v) => {
              layerOf(d, id).recipe.flow = v;
            }}
            options={FLOWS.map((value) => ({ value, label: FLOW_LABEL[value] }))}
          />
        )}
        {!wipe && (
          <F.Slide
            label="一次放幾個"
            min={1}
            max={MAX_REPEAT}
            unit="個"
            get={(d) => layerOf(d, id).recipe.repeat}
            set={(d, v) => {
              layerOf(d, id).recipe.repeat = v;
            }}
          />
        )}
        {once && (
          <F.Switch
            label="衝擊格"
            hint="最有力的那一刻反白、反黑各兩格，接著晃一下。會快速閃爍。"
            get={(d) => layerOf(d, id).recipe.impact}
            set={(d, v) => {
              layerOf(d, id).recipe.impact = v;
            }}
          />
        )}
      </Section>
      <Section title="畫面" persistKey="sakuga-fx:frame">
        <F.Pick
          label="尺寸"
          get={() => (known ? size : 'other')}
          set={(d, v) => {
            const [w, h] = v.split('x').map(Number);
            if (w && h) {
              d.width = w;
              d.height = h;
            }
          }}
          options={[
            ...SIZES.map((v) => ({ value: v as string, label: v.replace('x', ' × ') })),
            ...(known ? [] : [{ value: 'other', label: '自訂' }]),
          ]}
        />
        <F.Num label="寬" min={64} max={1920} unit="px" {...F.on('width')} />
        <F.Num label="高" min={64} max={1920} unit="px" {...F.on('height')} />
      </Section>
    </div>
  );
}
