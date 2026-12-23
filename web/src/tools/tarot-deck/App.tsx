/** 塔羅牌製作：二十二張大牌、牌背、牌陣、翻牌動畫。規格：docs/refactor/specs/tarot-deck.md */

import { RotateCcw, Shuffle } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { polishFinish } from '@/core/polish';
import { Button, Field, Section, Segmented, Select, Tabs, TextOutputPanel } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import {
  type PictureClip,
  PictureMotionExport,
  PictureMotionStage,
  useClipPlayback,
} from '@/ui/PictureMotion';
import { clipSample, pictureSample, polishTab, usePictureDoc, usePolishedClip } from '@/ui/Polish';
import { backPicture, cardPicture, deckPicture, FLIP, flipPicture, spreadPicture } from './art';
import {
  assets,
  draw,
  imageIds,
  initialCards,
  readingText,
  SPREAD_IDS,
  SPREADS,
  STYLES,
  type TarotCard,
  type TarotDoc,
  tool,
} from './model';
import { S, SPREAD_LABEL, STYLE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
type View = 'card' | 'deck' | 'spread' | 'flip';

const cardOptions = (d: TarotDoc) =>
  d.cards.map((c, i) => ({ value: String(i), label: `${c.number} ${c.name}`.trim() }));

function CardTab({ index, onIndex }: { index: number; onIndex: (i: number) => void }) {
  const cards = tool.use((d) => d.cards);
  const card = cards[index]!;
  const on = (k: 'name' | 'number' | 'up' | 'down') => ({
    get: (d: TarotDoc) => d.cards[index]![k],
    set: (d: TarotDoc, v: string) => {
      d.cards[index]![k] = v;
    },
  });
  const factory = initialCards()[index]!;
  const changed = (Object.keys(factory) as (keyof TarotCard)[]).some((k) => card[k] !== factory[k]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="整副牌" persistKey="tarot-deck:look">
        <F.Seg
          label="風格"
          {...F.on('style')}
          options={STYLES.map((v) => ({ value: v, label: STYLE_LABEL[v] }))}
        />
        <F.Color label="金色的部分" {...F.on('accent')} />
      </Section>
      <Section title="改一張牌" persistKey="tarot-deck:card">
        <Field label="哪一張">
          <Select
            value={String(index)}
            onValueChange={(v) => onIndex(Number(v))}
            options={cardOptions(tool.now())}
            data-testid="tarot-card"
          />
        </Field>
        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <F.Text label="名字" maxLength={16} testId="tarot-name" {...on('name')} />
          <F.Text label="編號" maxLength={8} {...on('number')} />
        </div>
        <F.Text label="正位的意思" maxLength={60} {...on('up')} />
        <F.Text label="逆位的意思" maxLength={60} {...on('down')} />
        <Field label="換成自己的圖" hint="會裁成直的，填滿中間的框。">
          <DocImage
            library="item"
            assets={assets}
            value={card.image}
            onChange={(v) =>
              tool.edit((d) => {
                d.cards[index]!.image = v;
              })
            }
          />
        </Field>
        <Button
          icon={<RotateCcw />}
          disabled={!changed}
          onClick={() =>
            tool.edit((d) => {
              d.cards[index] = initialCards()[index]!;
            })
          }
        >
          這張還原
        </Button>
      </Section>
    </div>
  );
}
function DrawTab() {
  const spread = tool.use((d) => d.spread);
  const cards = tool.use((d) => d.cards);
  const drawn = tool.use((d) => d.drawn);
  const doc = usePictureDoc(tool);
  const options = cardOptions({ cards } as TarotDoc);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="抽牌" persistKey="tarot-deck:draw">
        <F.Seg
          label="牌陣"
          {...F.on('spread')}
          options={SPREAD_IDS.map((v) => ({ value: v, label: SPREAD_LABEL[v] }))}
        />
        <F.Slide label="逆位的機會" unit="%" min={0} max={100} step={5} {...F.on('reverse')} />
        <Button
          icon={<Shuffle />}
          variant="primary"
          data-testid="tarot-draw"
          onClick={() =>
            tool.edit((d) => {
              d.drawn = draw(Math.random(), d.reverse);
            })
          }
        >
          抽牌
        </Button>
      </Section>
      <Section title="每個位置" persistKey="tarot-deck:places">
        {drawn.slice(0, SPREADS[spread]).map((one, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: 位置本身就是識別
            key={i}
            className="grid grid-cols-[1fr_8.5rem] items-end gap-3"
          >
            <Field label={`第 ${i + 1} 張`}>
              <Select
                value={String(one.card)}
                options={options}
                onValueChange={(v) =>
                  tool.edit((d) => {
                    const to = Number(v);
                    const other = d.drawn.find((x) => x.card === to);
                    /* 一副牌裡每張只有一張：和原本拿著它的位置對調 */
                    if (other) other.card = d.drawn[i]!.card;
                    d.drawn[i]!.card = to;
                  })
                }
              />
            </Field>
            <Segmented
              aria-label={`第 ${i + 1} 張的方向`}
              value={one.reversed ? 'down' : 'up'}
              onValueChange={(v) =>
                tool.edit((d) => {
                  d.drawn[i]!.reversed = v === 'down';
                })
              }
              options={[
                { value: 'up', label: '正位' },
                { value: 'down', label: '逆位' },
              ]}
            />
          </div>
        ))}
        <F.Text
          label="位置的意思"
          hint="一行一個。"
          rows={5}
          maxLength={200}
          get={(d) => d.places[d.spread]}
          set={(d, v) => {
            d.places[d.spread] = v;
          }}
        />
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
      </Section>
      <Section title="結果的文字" persistKey="tarot-deck:text">
        <TextOutputPanel title="占卜結果" text={readingText(doc)} />
      </Section>
    </div>
  );
}

export function App() {
  useAssetCleanup(tool, assets, imageIds);
  const live = usePictureDoc(tool);
  const d = useDeferredValue(live);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const [tab, setTab] = useState('card');
  const [view, setView] = useState<View>('spread');
  const [index, setIndex] = useState(9);
  const picture = useMemo(
    () =>
      view === 'card'
        ? cardPicture(d, index, bitmaps)
        : view === 'deck'
          ? deckPicture(d, bitmaps)
          : spreadPicture(d, bitmaps),
    [view, d, index, bitmaps],
  );
  const one = view === 'flip' ? (d.drawn.find((x) => x.card === index) ?? d.drawn[0]!) : null;
  const raw = useMemo<PictureClip>(() => {
    const it = one ?? { card: 0, reversed: false };
    return {
      ...sizeOf(flipPicture(d, it, 0)),
      duration: FLIP,
      loop: false,
      frame: (t) => flipPicture(d, it, t, bitmaps),
    };
  }, [d, one, bitmaps]);
  const look = tool.use((v) => v.polish);
  const clip = usePolishedClip(raw, look);
  const finish = useMemo(() => polishFinish(look), [look]);
  const sample = useMemo(
    () => (view === 'flip' ? clipSample(raw) : pictureSample(picture)),
    [view, raw, picture],
  );
  const playback = useClipPlayback(clip);
  const name = d.title.trim() || S.name;
  const cardName = (i: number) =>
    `${String(i).padStart(2, '0')} ${d.cards[i]!.name.trim() || '沒有名字'}`;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          value={tab}
          onValueChange={(v) => {
            setTab(v);
            if (v === 'card' && (view === 'spread' || view === 'flip')) setView('card');
            if (v === 'draw' && (view === 'card' || view === 'deck')) setView('spread');
          }}
          items={[
            {
              value: 'card',
              label: '牌',
              content: (
                <CardTab
                  index={index}
                  onIndex={(i) => {
                    setIndex(i);
                    if (view !== 'flip') setView('card');
                  }}
                />
              ),
            },
            { value: 'draw', label: '抽牌', content: <DrawTab /> },
            polishTab(tool, sample),
            {
              value: 'output',
              label: '匯出',
              content:
                view === 'flip' ? (
                  <PictureMotionExport
                    clip={clip}
                    name={`${name}-翻牌-${d.cards[one?.card ?? 0]!.name}`}
                    playback={playback}
                  />
                ) : (
                  <PictureExport
                    current={{
                      name:
                        view === 'card'
                          ? cardName(index)
                          : `${name}-${view === 'deck' ? '整副牌' : SPREAD_LABEL[d.spread]}`,
                      picture,
                      finish,
                    }}
                    bundle={{
                      label: '整副牌（22 張和牌背，ZIP）',
                      name: `${name}-整副牌`,
                      build: () => ({
                        pictures: [
                          ...d.cards.map((_, i) => ({
                            name: cardName(i),
                            picture: cardPicture(d, i, bitmaps),
                            finish,
                          })),
                          { name: '牌背', picture: backPicture(d), finish },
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
          <Segmented<View>
            aria-label="預覽"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'spread', label: '牌陣' },
              { value: 'card', label: '一張' },
              { value: 'deck', label: '整副' },
              { value: 'flip', label: '翻牌' },
            ]}
          />
          {view === 'flip' ? (
            <>
              <Field label="翻哪一張">
                <Select
                  value={String(one?.card ?? 0)}
                  onValueChange={(v) => setIndex(Number(v))}
                  options={d.drawn.slice(0, SPREADS[d.spread]).map((x) => ({
                    value: String(x.card),
                    label: `${d.cards[x.card]!.name}（${x.reversed ? '逆位' : '正位'}）`,
                  }))}
                />
              </Field>
              <PictureMotionStage
                clip={clip}
                label="翻牌預覽"
                testId="tarot-flip"
                playback={playback}
              />
            </>
          ) : (
            <PictureStage
              picture={picture}
              finish={finish}
              label="塔羅牌預覽"
              testId="tarot-canvas"
            />
          )}
        </div>
      }
    />
  );
}
const sizeOf = (p: { width: number; height: number }) => ({ width: p.width, height: p.height });
