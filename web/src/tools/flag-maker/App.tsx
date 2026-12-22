/** 旗幟產生器。規格：docs/refactor/specs/flag-maker.md */
import { Dices } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { emblemName } from '@/core/vector/emblems';
import { Button, Field, Section, Segmented, Tabs, TextOutputPanel } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PictureMotionExport, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { flagPicture, sheetCell, sheetFlag, sheetPicture } from './art';
import { meaningText } from './meaning';
import { colorCount, DIVISIONS, LAYOUTS, randomFlag, SHAPES, tool } from './model';
import { DIVISION_LABEL, LAYOUT_LABEL, RATIO_LABEL, S, SHAPE_LABEL } from './strings';
import { waveClip } from './wave';

const F = createDocFields(tool);
const COLOR_LABEL = ['底色', '第二色', '第三色', '圖案的顏色'];

function DesignTab() {
  const division = tool.use((d) => d.division);
  const layout = tool.use((d) => d.layout);
  const id = tool.use((d) => d.emblem);
  const n = colorCount(division);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Button
        icon={<Dices />}
        variant="primary"
        data-testid="flag-random"
        onClick={() =>
          tool.edit((d) => {
            Object.assign(d, randomFlag(String(Math.random())));
          })
        }
      >
        隨機一面
      </Button>
      <Section title="旗面" persistKey="flag-maker:field">
        <F.Text
          label="名稱"
          hint="寫在含意和檔名裡，不會印在旗子上。"
          maxLength={24}
          {...F.on('name')}
        />
        <F.Pick
          label="分割"
          {...F.on('division')}
          options={DIVISIONS.map((v) => ({ value: v, label: DIVISION_LABEL[v] }))}
        />
        {[0, 1, 2]
          .filter((i) => i < n)
          .map((i) => (
            <F.Color
              key={i}
              label={COLOR_LABEL[i]!}
              get={(d) => d.colors[i as 0]}
              set={(d, v) => {
                d.colors[i as 0] = v;
              }}
            />
          ))}
        <F.Seg
          label="旗形"
          columns={2}
          {...F.on('shape')}
          options={SHAPES.map((v) => ({ value: v, label: SHAPE_LABEL[v] }))}
        />
        <F.Seg
          label="比例"
          {...F.on('ratio')}
          options={(['3:2', '2:1', '1:1'] as const).map((v) => ({
            value: v,
            label: RATIO_LABEL[v],
          }))}
        />
      </Section>
      <Section title="圖案" persistKey="flag-maker:charge">
        <F.Pick
          label="排法"
          {...F.on('layout')}
          options={LAYOUTS.map((v) => ({ value: v, label: LAYOUT_LABEL[v] }))}
        />
        {layout === 'none' ? null : (
          <>
            <Field label="圖案">
              <EmblemPicker
                value={id}
                onChange={(v) =>
                  tool.edit((d) => {
                    if (v) d.emblem = v;
                  })
                }
              />
            </Field>
            <F.Color
              label={COLOR_LABEL[3]!}
              get={(d) => d.colors[3]}
              set={(d, v) => {
                d.colors[3] = v;
              }}
            />
            <F.Slide label="大小" unit="%" min={40} max={180} step={5} {...F.on('size')} />
          </>
        )}
      </Section>
    </div>
  );
}

type View = 'flat' | 'wave' | 'sheet';

export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const [view, setView] = useState<View>('flat');
  const picture = useMemo(() => flagPicture(d), [d]);
  const sheet = useMemo(() => (view === 'sheet' ? sheetPicture(d) : null), [d, view]);
  const clip = useMemo(() => waveClip(d), [d]);
  const playback = useClipPlayback(clip);
  const name = d.name.trim() || S.name;
  const meaning = meaningText(d);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="design"
          items={[
            { value: 'design', label: '設計', content: <DesignTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  {view === 'wave' ? (
                    <>
                      <Section title="飄動" persistKey="flag-maker:wave">
                        <F.Slide label="風力" unit="%" min={0} max={100} {...F.on('wind')} />
                      </Section>
                      <PictureMotionExport clip={clip} name={`${name}-飄動`} playback={playback} />
                    </>
                  ) : sheet ? (
                    <PictureExport
                      current={{ name: `旗幟十二面-${d.sheet}`, picture: sheet }}
                      bundle={{
                        label: '12 面各一張（ZIP）',
                        name: `旗幟十二面-${d.sheet}`,
                        build: () => ({
                          pictures: Array.from({ length: 12 }, (_, i) => {
                            const f = sheetFlag(d, i);
                            return {
                              name: `旗幟-${i + 1}-${DIVISION_LABEL[f.division]}${f.layout === 'none' ? '' : `-${emblemName(f.emblem)}`}`,
                              picture: flagPicture(f),
                            };
                          }),
                        }),
                      }}
                    />
                  ) : (
                    <PictureExport current={{ name, picture }} />
                  )}
                  <TextOutputPanel title="含意" text={meaning} />
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<View>
            aria-label="預覽"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'flat', label: '平面' },
              { value: 'wave', label: '飄動' },
              { value: 'sheet', label: '一次 12 面' },
            ]}
          />
          {view === 'wave' ? (
            <PictureMotionStage
              clip={clip}
              playback={playback}
              label="飄動的旗幟"
              testId="flag-wave"
            />
          ) : sheet ? (
            <>
              <PictureStage picture={sheet} label="十二面旗幟" testId="flag-sheet">
                <div className="absolute inset-0">
                  {Array.from({ length: 12 }, (_, i) => {
                    const c = sheetCell(d, i);
                    return (
                      <button
                        // biome-ignore lint/suspicious/noArrayIndexKey: 固定 12 格
                        key={i}
                        type="button"
                        aria-label={`用第 ${i + 1} 面`}
                        className="absolute cursor-pointer rounded-md border-4 border-transparent bg-transparent hover:border-accent focus-visible:border-focus focus-visible:outline-none"
                        style={{
                          left: `${(c.x / sheet.width) * 100}%`,
                          top: `${(c.y / sheet.height) * 100}%`,
                          width: `${(c.w / sheet.width) * 100}%`,
                          height: `${(c.h / sheet.height) * 100}%`,
                        }}
                        onClick={() => {
                          tool.edit((n) => {
                            Object.assign(n, randomFlag(`${n.sheet}-${i}`));
                          });
                          setView('flat');
                        }}
                      />
                    );
                  })}
                </div>
              </PictureStage>
              <Button
                icon={<Dices />}
                onClick={() =>
                  tool.edit((n) => {
                    n.sheet = (n.sheet % 99999) + 1;
                  })
                }
              >
                換 12 面
              </Button>
            </>
          ) : (
            <PictureStage picture={picture} label="旗幟預覽" testId="flag-canvas" />
          )}
          <p className="m-0 whitespace-pre-line px-1 text-sm text-muted" data-testid="flag-meaning">
            {meaning}
          </p>
        </div>
      }
    />
  );
}
