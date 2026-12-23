/** 選到的裝飾的設定：只列用得到的欄位 */
import { Shuffle } from 'lucide-react';
import { useState } from 'react';
import { artLabel } from '@/core/artlib/sources';
import { Button, Dialog, Field, Segmented } from '@/ui';
import { ArtGallery } from '@/ui/ArtGallery';
import { createDocFields } from '@/ui/docFields';
import { isTall, StyleGrid } from './AddDialog';
import { findItem, patchItem } from './actions';
import {
  HAS_AMOUNT,
  HAS_SEED,
  HAS_THICK,
  type Item,
  type ItemInk,
  KINDS,
  LAYERS,
  type LayerId,
  stylesOf,
} from './items';
import { makeItem, type SpotDoc } from './model';
import { INK_KEYS, INK_LABEL } from './palettes';
import { tool } from './presets';

const F = createDocFields(tool);
const FALLBACK = makeItem('slab');
/** 這個裝飾的一個欄位 */
const bind = <K extends keyof Item>(id: string, key: K) => ({
  get: (d: SpotDoc): Item[K] => (findItem(d, id) ?? FALLBACK)[key],
  set: (d: SpotDoc, v: Item[K]): void => {
    const i = findItem(d, id);
    if (i) i[key] = v;
  },
});
const LAYER_OPTIONS = (Object.keys(LAYERS) as LayerId[]).map((value) => ({
  value,
  label: LAYERS[value],
}));

function InkField({ i }: { i: Item }) {
  const inks = tool.use((d) => d.inks);
  const plain = i.kind === 'art';
  return (
    <Field
      label="顏色"
      hint={plain ? undefined : '「自動」疊在深色上面是留白的顏色，疊在空白的地方是主色。'}
    >
      <Segmented<ItemInk>
        value={i.ink}
        onValueChange={(ink) => patchItem(i.id, { ink })}
        options={[
          ...(plain ? [] : [{ value: 'auto' as const, label: '自動' }]),
          ...INK_KEYS.map((k) => ({
            value: k,
            ariaLabel: INK_LABEL[k],
            label: (
              <span
                title={INK_LABEL[k]}
                className="block size-4 rounded-full border border-border"
                style={{ background: inks[k] }}
              />
            ),
          })),
        ]}
      />
    </Field>
  );
}

export function Inspector({ id }: { id: string }) {
  const i = tool.use((d) => findItem(d, id));
  const [open, setOpen] = useState(false);
  if (!i) return null;
  const { kind, style } = i;
  const on = <K extends keyof Item>(key: K) => bind(id, key);
  const now = kind === 'art' ? artLabel(i.art) : (stylesOf(kind)[style] ?? style);
  const title = kind === 'art' ? '圖' : '樣子';
  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="spot-inspector">
      <h2 className="m-0 text-sm font-semibold">{KINDS[kind]}</h2>
      <Field label={title}>
        <Button onClick={() => setOpen(true)} aria-label={`${title}：${now}，按下換一種`}>
          {now}
        </Button>
        <Dialog title={`換${title}`} open={open} onOpenChange={setOpen} size="lg">
          {kind === 'art' ? (
            <ArtGallery
              kind="item"
              now={i.art}
              onPick={(art) => {
                patchItem(id, { art });
                setOpen(false);
              }}
            />
          ) : (
            <StyleGrid
              label={title}
              kinds={[kind]}
              like={i}
              onPick={(_, next) => {
                /* 橫排、直排互換時框也跟著轉 */
                const turn = kind === 'text' && isTall(next) !== isTall(style);
                patchItem(id, { style: next, ...(turn ? { w: i.h, h: i.w } : {}) });
                setOpen(false);
              }}
            />
          )}
        </Dialog>
      </Field>
      {kind === 'text' ? (
        <F.Text
          label="寫什麼"
          maxLength={60}
          hint="字會放大到剛好放進框裡。"
          testId="spot-text"
          {...on('text')}
        />
      ) : null}
      <InkField i={i} />
      <F.Seg label="放在哪裡" options={LAYER_OPTIONS} {...on('layer')} />
      {HAS_AMOUNT.has(kind) ? (
        <F.Slide label="多少" min={0} max={100} unit="%" {...on('amount')} />
      ) : null}
      {HAS_THICK.has(kind) ? (
        <F.Slide label="粗細" min={20} max={300} step={5} unit="%" {...on('thick')} />
      ) : null}
      <F.Slide label="不透明度" min={5} max={100} unit="%" {...on('opacity')} />
      {HAS_SEED.has(kind) ? (
        <Button
          icon={<Shuffle />}
          data-testid="spot-reseed"
          onClick={() => patchItem(id, { seed: (i.seed % 99999) + 1 })}
        >
          換一種排法
        </Button>
      ) : null}
      <F.Num
        label="寬"
        min={8}
        max={6000}
        unit="px"
        get={(d) => Math.round(on('w').get(d))}
        set={on('w').set}
      />
      <F.Num
        label="高"
        min={8}
        max={6000}
        unit="px"
        get={(d) => Math.round(on('h').get(d))}
        set={on('h').set}
      />
      <F.Slide
        label="角度"
        min={-180}
        max={180}
        unit="°"
        get={(d) => {
          const a = Math.round(on('turn').get(d)) % 360;
          return a > 180 ? a - 360 : a < -180 ? a + 360 : a;
        }}
        set={on('turn').set}
      />
    </div>
  );
}
