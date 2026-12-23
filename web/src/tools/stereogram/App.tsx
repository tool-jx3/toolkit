/** 立體視謎圖：放鬆眼睛才看得到浮起來的字。規格：docs/refactor/specs/stereogram.md */
import { Shuffle } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Button, Field, Section, Segmented, Tabs } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { SecretFields } from '@/ui/SecretFields';
import { stereoPicture } from './art';
import { assets, imageIds, PALETTES, SIZES, type Size, type StereoDoc, tool } from './model';
import { PATTERNS } from './render';
import { PATTERN_LABEL, S, SIZE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);

function SecretTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="藏起來的東西" persistKey="stereogram:secret">
        <SecretFields tool={tool} fields={F} assets={assets} testId="stereo-text" />
      </Section>
      <Section title="浮起來的樣子" persistKey="stereogram:depth">
        <F.Slide label="浮起來多少" unit="%" min={10} max={100} {...F.on('strength')} />
        <F.Slide
          label="邊緣的斜坡"
          hint="0 是一塊平的，越大越像小山。"
          unit="%"
          min={0}
          max={100}
          {...F.on('bevel')}
        />
        <F.Switch label="換成鬥雞眼看" {...F.on('cross')} />
      </Section>
    </div>
  );
}
function LookTab() {
  const pattern = tool.use((d) => d.pattern);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="花紋" persistKey="stereogram:pattern">
        <F.Seg
          label="種類"
          columns={2}
          {...F.on('pattern')}
          options={PATTERNS.map((v) => ({ value: v, label: PATTERN_LABEL[v] }))}
        />
        <Field label="配色">
          <div className="flex flex-wrap gap-2">
            {PALETTES.map((p) => (
              <Button
                key={p.name}
                size="sm"
                onClick={() =>
                  tool.edit((d) => {
                    d.colors = [...p.colors];
                  })
                }
              >
                <span aria-hidden className="flex">
                  {p.colors.map((c) => (
                    <span key={c} className="size-3" style={{ background: c }} />
                  ))}
                </span>
                {p.name}
              </Button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <F.Color
              key={i}
              label={`顏色 ${i + 1}`}
              get={(d) => d.colors[i] ?? '#000000'}
              set={(d, v) => {
                d.colors[i] = v;
              }}
            />
          ))}
        </div>
        {pattern === 'dots' || pattern === 'color' ? (
          <F.Slide label="點的大小" unit="px" min={1} max={8} {...F.on('dot')} />
        ) : null}
        <Button
          icon={<Shuffle />}
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種排法
        </Button>
      </Section>
      <Section title="圖" persistKey="stereogram:page">
        <F.Pick
          label="大小"
          {...F.on('size')}
          options={(Object.keys(SIZES) as Size[]).map((v) => ({ value: v, label: SIZE_LABEL[v] }))}
        />
        <F.Slide
          label="橫的重複幾次"
          hint="在手機上看，次數少一點比較好對。"
          min={6}
          max={14}
          {...F.on('repeat')}
        />
        <F.Switch label="上面放兩個對眼睛用的點" {...F.on('guide')} />
        <F.Text label="下面的字" hint="可以不寫。" maxLength={40} {...F.on('caption')} />
      </Section>
    </div>
  );
}

export function App() {
  const live = tool.use((d) => d);
  const d: StereoDoc = useDeferredValue(live);
  const [view, setView] = useState<'puzzle' | 'answer'>('puzzle');
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const picture = useMemo(() => stereoPicture(d, bitmaps, view === 'answer'), [d, bitmaps, view]);
  const name = view === 'answer' ? `${S.name}-解答` : S.name;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="secret"
          items={[
            { value: 'secret', label: '藏什麼', content: <SecretTab /> },
            { value: 'look', label: '花紋與大小', content: <LookTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureExport
                  current={{ name, picture }}
                  bundle={{
                    label: '謎圖和解答（ZIP）',
                    name: S.name,
                    build: () => ({
                      pictures: [
                        { name: S.name, picture: stereoPicture(d, bitmaps) },
                        { name: `${S.name}-解答`, picture: stereoPicture(d, bitmaps, true) },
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
          <Segmented<'puzzle' | 'answer'>
            aria-label="預覽"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'puzzle', label: '謎圖' },
              { value: 'answer', label: '解答' },
            ]}
          />
          <PictureStage picture={picture} label="立體視謎圖預覽" testId="stereo-canvas" />
        </div>
      }
    />
  );
}
