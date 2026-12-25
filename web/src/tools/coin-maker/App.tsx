/** 架空貨幣：硬幣與鈔票。規格：docs/refactor/specs/coin-maker.md */
import { Shuffle } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Button, Field, Section, Segmented, Tabs } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { coinPicture, notePicture } from './art';
import {
  assets,
  CENTERS,
  type CoinFace,
  coinSet,
  imageIds,
  METALS,
  type MoneyDoc,
  SHAPES,
  serialText,
  tool,
} from './model';
import { CENTER_LABEL, METAL_LABEL, PATTERN_LABEL, S, SHAPE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
type Side = 'front' | 'back';
const SIDE_LABEL: Record<Side, string> = { front: '正面', back: '反面' };

const coin = <K extends keyof MoneyDoc['coin']>(k: K) => ({
  get: (d: MoneyDoc) => d.coin[k],
  set: (d: MoneyDoc, v: MoneyDoc['coin'][K]) => {
    d.coin[k] = v;
  },
});
const note = <K extends keyof MoneyDoc['note']>(k: K) => ({
  get: (d: MoneyDoc) => d.note[k],
  set: (d: MoneyDoc, v: MoneyDoc['note'][K]) => {
    d.note[k] = v;
  },
});

function CoinTab() {
  return (
    <Section title="硬幣" persistKey="coin-maker:coin">
      <F.Seg
        label="材質"
        columns={3}
        {...coin('metal')}
        options={(Object.keys(METALS) as (keyof typeof METALS)[]).map((v) => ({
          value: v,
          label: METAL_LABEL[v],
        }))}
      />
      <F.Seg
        label="形狀"
        columns={3}
        {...coin('shape')}
        options={SHAPES.map((v) => ({ value: v, label: SHAPE_LABEL[v] }))}
      />
      <F.Text label="面額" maxLength={8} {...coin('value')} />
      <F.Text
        label="整套面額"
        hint="用逗號隔開；匯出 ZIP 時每種各一枚。"
        maxLength={60}
        {...coin('set')}
      />
      <F.Switch label="邊緣的珠粒" {...coin('beads')} />
      <F.Slide label="磨損" unit="%" min={0} max={100} {...coin('wear')} />
      <Button
        icon={<Shuffle />}
        onClick={() =>
          tool.edit((d) => {
            d.coin.seed = (d.coin.seed % 9999) + 1;
          })
        }
      >
        換一種磨損
      </Button>
    </Section>
  );
}

function FaceFields({ side }: { side: Side }) {
  const f = tool.use((d) => d.coin[side]);
  const on = <K extends keyof CoinFace>(k: K) => ({
    get: (d: MoneyDoc) => d.coin[side][k],
    set: (d: MoneyDoc, v: CoinFace[K]) => {
      d.coin[side][k] = v;
    },
  });
  return (
    <Section title={SIDE_LABEL[side]} persistKey={`coin-maker:${side}`}>
      <F.Text label="上面的字" maxLength={24} {...on('top')} />
      <F.Text label="下面的字" maxLength={24} {...on('bottom')} />
      <F.Seg
        label="中間"
        {...on('center')}
        options={CENTERS.map((v) => ({ value: v, label: CENTER_LABEL[v] }))}
      />
      {f.center === 'emblem' ? (
        <Field label="圖案">
          <EmblemPicker
            value={f.emblem}
            onChange={(v) =>
              tool.edit((d) => {
                if (v) d.coin[side].emblem = v;
              })
            }
          />
        </Field>
      ) : null}
      {f.center === 'image' ? (
        <Field label="圖片" hint="去背或黑白的圖效果最好；方孔的硬幣不會用到。">
          <DocImage
            cutout
            library="item"
            assets={assets}
            value={f.image}
            maxSide={1000}
            onChange={(v) =>
              tool.edit((d) => {
                d.coin[side].image = v;
              })
            }
          />
        </Field>
      ) : null}
    </Section>
  );
}

function NoteTab() {
  const emblemId = tool.use((d) => d.note.emblem);
  const image = tool.use((d) => d.note.image);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="鈔票上的字" persistKey="coin-maker:note">
        <F.Text label="國家" maxLength={20} {...note('country')} />
        <F.Text label="名稱" maxLength={24} {...note('name')} />
        <div className="grid grid-cols-2 gap-3">
          <F.Text label="面額" maxLength={10} {...note('value')} />
          <F.Text label="面額的寫法" maxLength={14} {...note('words')} />
        </div>
        <F.Text label="小字" maxLength={40} {...note('motto')} />
        <F.Text label="簽名的職稱" hint="不寫就沒有簽名。" maxLength={16} {...note('sign')} />
      </Section>
      <Section title="編號" persistKey="coin-maker:serial">
        <div className="grid grid-cols-2 gap-3">
          <F.Text label="開頭" maxLength={6} {...note('prefix')} />
          <F.Num label="第一張" min={0} max={99999999} {...note('serial')} />
        </div>
        <F.Num
          label="一次印幾張"
          hint="匯出 ZIP 時，編號一張一張往上加。"
          min={1}
          max={50}
          {...note('count')}
        />
      </Section>
      <Section title="圖案與花紋" persistKey="coin-maker:pattern">
        <Field label="中間的圖案">
          <EmblemPicker
            value={emblemId}
            onChange={(v) =>
              tool.edit((d) => {
                if (v) d.note.emblem = v;
              })
            }
          />
        </Field>
        <Field label="換成肖像" hint="有放圖片時，正面用圖片。">
          <DocImage
            library="item"
            assets={assets}
            value={image}
            maxSide={1000}
            onChange={(v) =>
              tool.edit((d) => {
                d.note.image = v;
              })
            }
          />
        </Field>
        <F.Seg
          label="花紋"
          {...note('pattern')}
          options={(['rosette', 'waves', 'net'] as const).map((v) => ({
            value: v,
            label: PATTERN_LABEL[v],
          }))}
        />
        <F.Num label="花紋編號" min={1} max={9999} {...note('seed')} />
        <F.Color label="主色" {...note('color')} />
        <F.Color label="副色" {...note('color2')} />
        <F.Color label="紙" {...note('paper')} />
        <F.Slide label="舊化" unit="%" min={0} max={100} {...note('wear')} />
      </Section>
    </div>
  );
}

export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const [side, setSide] = useState<Side>('front');
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const isCoin = d.mode === 'coin';
  const picture = useMemo(
    () => (d.mode === 'coin' ? coinPicture(d, side, bitmaps) : notePicture(d, side, bitmaps)),
    [d, side, bitmaps],
  );
  const name = isCoin
    ? `硬幣-${d.coin.value.trim() || '無面額'}-${SIDE_LABEL[side]}`
    : `鈔票-${serialText(d)}-${SIDE_LABEL[side]}`;
  const set = coinSet(d);
  const output = (
    <PictureExport
      current={{ name, picture }}
      bundle={
        isCoin
          ? {
              label: `整套硬幣（${Math.max(1, set.length)} 種，正反面，ZIP）`,
              name: '整套硬幣',
              build: () => ({
                pictures: (set.length ? set : [d.coin.value]).flatMap((v) =>
                  (['front', 'back'] as const).map((s) => ({
                    name: `硬幣-${v}-${SIDE_LABEL[s]}`,
                    picture: coinPicture(d, s, bitmaps, v),
                  })),
                ),
              }),
            }
          : {
              label: `一疊鈔票（${d.note.count} 張，ZIP）`,
              name: '一疊鈔票',
              build: () => ({
                pictures: [
                  ...Array.from({ length: d.note.count }, (_, i) => ({
                    name: `鈔票-${serialText(d, i)}-正面`,
                    picture: notePicture(d, 'front', bitmaps, i),
                  })),
                  { name: '鈔票-反面', picture: notePicture(d, 'back', bitmaps) },
                ],
              }),
            }
      }
    />
  );
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<MoneyDoc['mode']>
            aria-label="做什麼"
            value={live.mode}
            onValueChange={(v) =>
              tool.edit((n) => {
                n.mode = v;
              })
            }
            options={[
              { value: 'coin', label: '硬幣' },
              { value: 'note', label: '鈔票' },
            ]}
          />
          <Tabs
            key={live.mode}
            aria-label="設定分類"
            defaultValue={live.mode}
            items={
              live.mode === 'coin'
                ? [
                    { value: 'coin', label: '硬幣', content: <CoinTab /> },
                    {
                      value: 'faces',
                      label: '兩面的圖案',
                      content: (
                        <div className="flex min-w-0 flex-col gap-4">
                          <FaceFields side="front" />
                          <FaceFields side="back" />
                        </div>
                      ),
                    },
                    { value: 'output', label: '匯出', content: output },
                  ]
                : [
                    { value: 'note', label: '鈔票', content: <NoteTab /> },
                    { value: 'output', label: '匯出', content: output },
                  ]
            }
          />
        </div>
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<Side>
            aria-label="預覽"
            value={side}
            onValueChange={setSide}
            options={[
              { value: 'front', label: '正面' },
              { value: 'back', label: '反面' },
            ]}
          />
          <PictureStage picture={picture} label={`${SIDE_LABEL[side]}預覽`} testId="money-canvas" />
        </div>
      }
    />
  );
}
