/** 天氣粒子：透明的循環動畫。規格：docs/refactor/specs/weather-overlay.md */
import { useDeferredValue, useMemo } from 'react';
import { Button, Section, Tabs } from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PictureMotionExport, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { weatherClip } from './draw';
import { KINDS, type Kind, SIZES, tool } from './model';
import { KIND_COLOR, KIND_LABEL, S } from './strings';

const F = createDocFields(tool);

function Settings() {
  const size = tool.use((d) => `${d.width}x${d.height}`);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="天氣" persistKey="weather-overlay:kind">
        <F.Seg<Kind>
          label="種類"
          columns={4}
          get={(d) => d.kind}
          set={(d, v) => {
            /* 顏色沒改過才換成那一種的 */
            if (d.color === KIND_COLOR[d.kind]) d.color = KIND_COLOR[v];
            d.kind = v;
          }}
          options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
        />
        <F.Slide label="多寡" min={10} max={250} unit="%" {...F.on('amount')} />
        <F.Slide label="大小" min={40} max={250} unit="%" {...F.on('size')} />
        <F.Slide label="快慢" min={20} max={250} unit="%" {...F.on('speed')} />
        <F.Slide label="風" hint="負的往左吹，正的往右吹。" min={-60} max={60} {...F.on('wind')} />
        <F.Color label="顏色" {...F.on('color')} />
        <F.Slide label="濃淡" min={10} max={100} unit="%" {...F.on('alpha')} />
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種排法
        </Button>
      </Section>
      <Section title="畫面" persistKey="weather-overlay:frame">
        <F.Slide label="一輪幾秒" min={2} max={12} unit="秒" {...F.on('seconds')} />
        <F.Pick
          label="尺寸"
          get={(d) =>
            (SIZES as readonly string[]).includes(`${d.width}x${d.height}`)
              ? `${d.width}x${d.height}`
              : 'other'
          }
          set={(d, v) => {
            const [w, h] = v.split('x').map(Number);
            if (w && h) {
              d.width = w;
              d.height = h;
            }
          }}
          options={[
            ...SIZES.map((v) => ({ value: v as string, label: v.replace('x', ' × ') })),
            ...((SIZES as readonly string[]).includes(size)
              ? []
              : [{ value: 'other', label: '自訂' }]),
          ]}
        />
        <F.Num label="寬" min={200} max={1920} unit="px" {...F.on('width')} />
        <F.Num label="高" min={200} max={1920} unit="px" {...F.on('height')} />
      </Section>
    </div>
  );
}
export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const clip = useMemo(() => weatherClip(d), [d]);
  const playback = useClipPlayback(clip);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="kind"
          items={[
            { value: 'kind', label: '天氣', content: <Settings /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureMotionExport
                  clip={clip}
                  name={`${S.name}-${KIND_LABEL[d.kind]}`}
                  playback={playback}
                  format="webp"
                />
              ),
            },
          ]}
        />
      }
      preview={
        /* 疊在畫面上的透明動畫：背景鋪滿，預設用深色才看得清楚 */
        <PictureMotionStage
          clip={clip}
          playback={playback}
          label={`${S.name}：${KIND_LABEL[d.kind]}`}
          testId="weather-canvas"
          surface="plain"
          defaultBackground={{ kind: 'dark' }}
        />
      }
    />
  );
}
