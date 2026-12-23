/** 瓶身標籤產生器：五種標籤、六種瓶子。規格：docs/refactor/specs/bottle-label.md */
import { useDeferredValue, useMemo, useState } from 'react';
import { Button, Field, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { bottlePicture, HAND_FONT, labelPicture } from './art';
import { BOTTLES, PRESET, STYLES, tool } from './model';
import { BOTTLE_LABEL, S, STYLE_LABEL } from './strings';

const F = createDocFields(tool);

function LabelTab() {
  const emblem = tool.use((d) => d.emblem);
  const style = tool.use((d) => d.style);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="標籤" persistKey="bottle-label:label">
        <F.Pick
          label="種類"
          get={(d) => d.style}
          set={(d, v) => {
            Object.assign(d, PRESET[v], { style: v });
          }}
          options={STYLES.map((v) => ({ value: v, label: STYLE_LABEL[v] }))}
          testId="label-style"
        />
        <F.Text label="名稱" maxLength={16} testId="label-name" {...F.on('name')} />
        <F.Text label="上面的字" hint="店名、產地或警告。" maxLength={40} {...F.on('maker')} />
        <F.Text label="名稱旁的字" maxLength={30} {...F.on('sub')} />
        <F.Text label="說明" hint="一行一句。" rows={3} maxLength={240} {...F.on('body')} />
        <F.Text label="編號" maxLength={20} {...F.on('number')} />
        <F.Text label="最下面的字" maxLength={40} {...F.on('footer')} />
        {style === 'pharmacy' ? null : (
          <Field label="圖案">
            <EmblemPicker
              value={emblem}
              none="沒有"
              onChange={(v) =>
                tool.edit((d) => {
                  d.emblem = v;
                })
              }
            />
          </Field>
        )}
      </Section>
      <Section title="手寫的字" persistKey="bottle-label:note">
        <F.Text label="寫什麼" maxLength={40} {...F.on('note')} />
        <F.Color label="筆的顏色" {...F.on('noteColor')} />
      </Section>
    </div>
  );
}
function LookTab() {
  const can = tool.use((d) => d.bottle === 'can');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="瓶子" persistKey="bottle-label:bottle">
        <F.Seg
          label="形狀"
          columns={3}
          {...F.on('bottle')}
          options={BOTTLES.map((v) => ({ value: v, label: BOTTLE_LABEL[v] }))}
        />
        {can ? null : (
          <>
            <F.Color label="液體" {...F.on('liquid')} />
            <F.Slide label="裝多滿" unit="%" min={0} max={100} {...F.on('level')} />
            <F.Color label="玻璃" {...F.on('glass')} />
            <F.Switch label="液體會發光" {...F.on('glow')} />
          </>
        )}
      </Section>
      <Section title="紙與舊化" persistKey="bottle-label:wear">
        <F.Color label="紙" {...F.on('paper')} />
        <F.Color label="字" {...F.on('ink')} />
        <F.Color label="強調色" {...F.on('accent')} />
        <F.Slide label="多舊" unit="%" min={0} max={100} {...F.on('wear')} />
        <F.Switch label="撕掉一角" {...F.on('torn')} />
        <F.Switch label="杯子的水漬" {...F.on('stain')} />
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種破損
        </Button>
      </Section>
    </div>
  );
}
export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const [view, setView] = useState<'bottle' | 'label'>('bottle');
  const tick = usePictureFonts(
    [
      [HAND_FONT, 400],
      [HAND_FONT, 700],
    ],
    `${d.note}${d.style === 'potion' ? d.name + d.maker + d.sub + d.body + d.number + d.footer : ''}・`,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型讀好了要重畫
  const picture = useMemo(
    () => (view === 'bottle' ? bottlePicture(d) : labelPicture(d)),
    [d, view, tick],
  );
  const name = d.name.trim() || S.name;
  const nameOf = (v: 'bottle' | 'label') => `${name}-${v === 'bottle' ? '瓶子' : '標籤'}`;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="label"
          items={[
            { value: 'label', label: '標籤', content: <LabelTab /> },
            { value: 'look', label: '瓶子與紙', content: <LookTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureExport
                  current={{ name: nameOf(view), picture }}
                  bundle={{
                    label: '瓶子和標籤（ZIP）',
                    name,
                    build: () => ({
                      pictures: [
                        { name: nameOf('bottle'), picture: bottlePicture(d) },
                        { name: nameOf('label'), picture: labelPicture(d) },
                      ],
                    }),
                  }}
                />
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented
            aria-label="預覽"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'bottle', label: '貼在瓶子上' },
              { value: 'label', label: '只有標籤' },
            ]}
          />
          <PictureStage picture={picture} label="瓶身標籤預覽" testId="label-canvas" />
        </div>
      }
    />
  );
}
