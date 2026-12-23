/** 籤詩與符咒。規格：docs/refactor/specs/fortune-slip.md */
import { Dices, Shuffle } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { Button, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { fortunePicture } from './art';
import { LOTS } from './lots';
import { applyLot, type FortuneDoc, tool } from './model';
import { KIND_LABEL, PAPER_LABEL, S } from './strings';

const F = createDocFields(tool);
const charm = <K extends keyof FortuneDoc['charm']>(k: K) => ({
  get: (d: FortuneDoc) => d.charm[k],
  set: (d: FortuneDoc, v: FortuneDoc['charm'][K]) => {
    d.charm[k] = v;
  },
});

function SlipTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Button
        icon={<Dices />}
        variant="primary"
        data-testid="fortune-draw"
        onClick={() =>
          tool.edit((d) => {
            /* 不要抽到同一支 */
            const now = d.number - 1;
            const i = Math.floor(Math.random() * (LOTS.length - 1));
            applyLot(d, i >= now ? i + 1 : i);
          })
        }
      >
        抽一支
      </Button>
      <Section title="籤上的字" persistKey="fortune-slip:text">
        <F.Text label="廟宇或神社" maxLength={20} {...F.on('place')} />
        <div className="grid grid-cols-2 gap-3">
          <F.Num label="第幾支" min={1} max={999} {...F.on('number')} />
          <F.Text label="吉凶" maxLength={6} {...F.on('rank')} />
        </div>
        <F.Text
          label="籤詩"
          hint="一行一句，最多 6 句。"
          rows={4}
          maxLength={80}
          testId="fortune-poem"
          {...F.on('poem')}
        />
        <F.Text label="解曰" rows={2} maxLength={80} {...F.on('say')} />
        <F.Text
          label="分項"
          hint="一行一項，寫成「失物：找得到」；最多 10 項。"
          rows={8}
          maxLength={300}
          {...F.on('items')}
        />
      </Section>
    </div>
  );
}
function CharmTab() {
  return (
    <Section title="符咒" persistKey="fortune-slip:charm">
      <F.Text label="上面的字" maxLength={4} {...charm('head')} />
      <F.Text label="中間的字" maxLength={10} {...charm('words')} />
      <F.Text label="下面的字" maxLength={2} {...charm('foot')} />
      <F.Text label="印章" hint="最多 4 個字，不寫就不蓋。" maxLength={4} {...charm('seal')} />
      <F.Slide label="筆畫多複雜" unit="%" min={0} max={100} {...charm('busy')} />
      <Button
        icon={<Shuffle />}
        variant="primary"
        onClick={() =>
          tool.edit((d) => {
            d.charm.seed = (d.charm.seed % 99999) + 1;
          })
        }
      >
        換一種筆畫
      </Button>
    </Section>
  );
}

export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const tick = usePictureFonts(
    [['LXGW WenKai TC', 700]],
    [d.poem, d.say, d.items, d.charm.head, d.charm.words, d.charm.foot].join(''),
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（tick）之後要重畫
  const picture = useMemo(() => fortunePicture(d), [d, tick]);
  const isCharm = d.kind === 'charm';
  const name = isCharm
    ? `符咒-${d.charm.words.trim() || d.charm.seed}`
    : `${KIND_LABEL[d.kind]}-第${d.number}支`;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<FortuneDoc['kind']>
            aria-label="做什麼"
            value={live.kind}
            onValueChange={(v) =>
              tool.edit((n) => {
                n.kind = v;
                n.paper = v === 'temple' ? 'pink' : v === 'shrine' ? 'white' : 'yellow';
              })
            }
            options={(Object.keys(KIND_LABEL) as FortuneDoc['kind'][]).map((v) => ({
              value: v,
              label: KIND_LABEL[v],
            }))}
          />
          <Tabs
            key={live.kind === 'charm' ? 'charm' : 'slip'}
            aria-label="設定分類"
            defaultValue="text"
            items={[
              { value: 'text', label: '內容', content: isCharm ? <CharmTab /> : <SlipTab /> },
              {
                value: 'look',
                label: '紙',
                content: (
                  <Section title="紙" persistKey="fortune-slip:paper">
                    <F.Seg
                      label="顏色"
                      {...F.on('paper')}
                      options={(['pink', 'yellow', 'white'] as const).map((v) => ({
                        value: v,
                        label: PAPER_LABEL[v],
                      }))}
                    />
                    <F.Slide label="舊化" unit="%" min={0} max={100} {...F.on('wear')} />
                  </Section>
                ),
              },
              {
                value: 'output',
                label: '匯出',
                content: (
                  <PictureExport
                    current={{ name, picture }}
                    bundle={
                      isCharm
                        ? {
                            label: '同樣的字、六種筆畫（ZIP）',
                            name: `${name}-六種`,
                            build: () => ({
                              pictures: Array.from({ length: 6 }, (_, i) => ({
                                name: `${name}-${i + 1}`,
                                picture: fortunePicture({
                                  ...d,
                                  charm: { ...d.charm, seed: d.charm.seed + i },
                                }),
                              })),
                            }),
                          }
                        : {
                            label: `一整筒（${LOTS.length} 支，ZIP）`,
                            name: `${KIND_LABEL[d.kind]}一整筒`,
                            build: () => ({
                              pictures: LOTS.map((_, i) => {
                                const n = structuredClone(tool.now());
                                applyLot(n, i);
                                return {
                                  name: `${KIND_LABEL[d.kind]}-${String(i + 1).padStart(2, '0')}`,
                                  picture: fortunePicture(n),
                                };
                              }),
                            }),
                          }
                    }
                  />
                ),
              },
            ]}
          />
        </div>
      }
      preview={
        <PictureStage
          picture={picture}
          label={`${KIND_LABEL[d.kind]}預覽`}
          testId="fortune-canvas"
        />
      }
    />
  );
}
