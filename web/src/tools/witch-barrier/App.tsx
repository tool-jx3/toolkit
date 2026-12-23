/** 魔女結界：剪紙拼貼的異空間，一格一格抖。規格：docs/refactor/specs/witch-barrier.md */
import { useDeferredValue, useMemo } from 'react';
import { Button, Section, Tabs } from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PictureMotionExport, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { barrierClip } from './draw';
import { LAYOUTS, PALETTES, SIZES, THEMES, tool } from './model';
import { COLOR_LABEL, LAYOUT_LABEL, S, SIZE_LABEL, THEME_LABEL } from './strings';

const F = createDocFields(tool);
const reroll = () =>
  tool.edit((d) => {
    d.seed = (d.seed % 99999) + 1;
  });

function SceneTab() {
  const layer = tool.use((d) => d.layer);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="結界" persistKey="barrier:scene">
        <F.Pick
          label="主題"
          get={(d) => d.theme}
          set={(d, v) => {
            d.theme = v;
            d.colors = [...PALETTES[v]];
          }}
          options={THEMES.map((v) => ({ value: v, label: THEME_LABEL[v] }))}
        />
        <F.Seg
          label="用在哪裡"
          {...F.on('layer')}
          options={[
            { value: 'scene', label: '整張背景' },
            { value: 'frame', label: '透明的前景框' },
          ]}
        />
        {layer === 'scene' ? (
          <F.Pick
            label="空間"
            {...F.on('layout')}
            options={LAYOUTS.map((v) => ({ value: v, label: LAYOUT_LABEL[v] }))}
          />
        ) : null}
        <F.Pick
          label="尺寸"
          {...F.on('canvas')}
          options={SIZES.map((v) => ({ value: v, label: SIZE_LABEL[v] }))}
        />
        <Button variant="primary" onClick={reroll}>
          換一種排法
        </Button>
      </Section>
      <Section title="顏色" persistKey="barrier:colors">
        {COLOR_LABEL.map((label, i) => (
          <F.Color
            key={label}
            label={label}
            get={(d) => d.colors[i]!}
            set={(d, v) => {
              d.colors[i] = v;
            }}
          />
        ))}
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.colors = [...PALETTES[d.theme]];
            })
          }
        >
          改回這個主題的顏色
        </Button>
      </Section>
    </div>
  );
}
function DetailTab() {
  const layer = tool.use((d) => d.layer);
  const boil = tool.use((d) => d.boil);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="剪紙" persistKey="barrier:cut">
        <F.Slide label="數量" min={20} max={200} unit="%" {...F.on('amount')} />
        <F.Slide label="大小" min={50} max={200} unit="%" {...F.on('size')} />
        <F.Slide
          label="中間留空"
          hint="立繪站在中間時留大一點。"
          min={0}
          max={80}
          unit="%"
          {...F.on('clear')}
        />
        <F.Slide label="蠟筆塗鴉" min={0} max={200} unit="%" {...F.on('scribble')} />
        {layer === 'scene' ? (
          <F.Slide label="四周變暗" min={0} max={100} unit="%" {...F.on('gloom')} />
        ) : null}
        <F.Text
          label="魔女文字"
          hint="英文字母與數字；空著就不貼紙條。"
          maxLength={80}
          {...F.on('runes')}
        />
      </Section>
      <Section title="抖動" persistKey="barrier:boil">
        <F.Slide label="幅度" hint="0 就完全不動。" min={0} max={100} unit="%" {...F.on('boil')} />
        {boil ? (
          <>
            <F.Slide label="一秒換幾次" min={2} max={12} unit="次" {...F.on('rate')} />
            <F.Slide label="一輪" min={1} max={6} unit="秒" {...F.on('seconds')} />
          </>
        ) : null}
      </Section>
    </div>
  );
}
export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const clip = useMemo(() => barrierClip(d), [d]);
  const playback = useClipPlayback(clip);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="scene"
          items={[
            { value: 'scene', label: '結界', content: <SceneTab /> },
            { value: 'detail', label: '細節', content: <DetailTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureMotionExport
                  clip={clip}
                  name={`${S.name}-${THEME_LABEL[d.theme]}`}
                  playback={playback}
                  format="webp"
                  fps={d.rate}
                  fpsOptions={[d.rate]}
                />
              ),
            },
          ]}
        />
      }
      preview={
        /* 整個畫面的動畫，不是一張紙 */
        <PictureMotionStage
          clip={clip}
          playback={playback}
          label={`${S.name}預覽`}
          testId="barrier-canvas"
          surface="plain"
        />
      }
    />
  );
}
