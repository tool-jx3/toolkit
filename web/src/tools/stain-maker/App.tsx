/** 污漬與破損：透明素材，或蓋在自己的圖上。規格：docs/refactor/specs/stain-maker.md */
import { Shuffle } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Button, Field, Section } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell } from '@/ui/PictureToolShell';
import {
  canvasSize,
  overPicture,
  type Photo,
  sheetPicture,
  singlePicture,
  variantSeeds,
} from './art';
import {
  assets,
  imageIds,
  KINDS,
  MAX_STAINS,
  makeStain,
  type Stain,
  type StainDoc,
  type StainKind,
  tool,
} from './model';
import { KIND_COLOR, KIND_LABEL, S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);

function StainTab({ stain, setId }: { stain: Stain; setId: (id: string) => void }) {
  const { stains, image } = tool.use((d) => d);
  const change = (fn: (s: Stain) => void) => (d: StainDoc) => {
    const s = d.stains.find((x) => x.id === stain.id);
    if (s) fn(s);
  };
  const on = <K extends keyof Stain>(k: K) => ({
    get: () => stain[k],
    set: (d: StainDoc, v: Stain[K]) =>
      change((s) => {
        s[k] = v;
      })(d),
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="污漬" persistKey="stain-maker:list">
        <PickList
          aria-label="污漬"
          items={stains}
          selectedId={stain.id}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.stains))}
          create={() =>
            makeStain(KINDS[stains.length % KINDS.length]!, {
              seed: stains.length + 1,
              x: 300 + ((stains.length * 137) % 420),
              y: 300 + ((stains.length * 211) % 420),
            })
          }
          name={(s) => KIND_LABEL[s.kind]}
          max={MAX_STAINS}
          min={1}
          addLabel="加一個"
          removeLabel="拿掉"
        />
      </Section>
      <Section title={KIND_LABEL[stain.kind]} persistKey="stain-maker:one">
        <F.Pick<StainKind>
          label="種類"
          get={() => stain.kind}
          set={(d, v) =>
            change((s) => {
              if (s.color === KIND_COLOR[s.kind]) s.color = KIND_COLOR[v];
              s.kind = v;
            })(d)
          }
          options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
          testId="stain-kind"
        />
        <Button
          icon={<Shuffle />}
          data-testid="stain-next"
          onClick={() =>
            tool.edit(
              change((s) => {
                s.seed = (s.seed % 99999) + 1;
              }),
            )
          }
        >
          換一個形狀
        </Button>
        <F.Color label="顏色" {...on('color')} />
        <F.Slide
          label="程度"
          hint="噴濺、裂縫、破損有多嚴重。"
          min={0}
          max={100}
          unit="%"
          {...on('mess')}
        />
        <F.Slide label="濃淡" min={10} max={100} unit="%" {...on('alpha')} />
        <F.Slide label="轉" min={-180} max={180} unit="°" {...on('rotate')} />
      </Section>
      <Section title="蓋在圖上" persistKey="stain-maker:over">
        <Field label="自己的圖" hint="不放就蓋在一張筆記紙上。">
          <DocImage
            library="photo"
            assets={assets}
            value={image}
            maxSide={2400}
            onChange={(v) =>
              tool.edit((d) => {
                d.image = v;
              })
            }
          />
        </Field>
        <F.Slide label="在圖上的大小" min={4} max={250} unit="%" {...on('size')} />
      </Section>
    </div>
  );
}
export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const [id, setId] = useState<string | null>(null);
  const stain = d.stains[pickedIndex(d.stains, id)]!;
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(assets, d.image ? [d.image.id] : []);
  const b = d.image ? bitmaps.get(d.image.id) : undefined;
  const img = useMemo<Photo>(
    () => (b ? { source: b, width: b.width, height: b.height } : null),
    [b],
  );
  const views = useMemo(() => {
    const size = canvasSize(d, img);
    const short = Math.min(size.width, size.height);
    const name = KIND_LABEL[stain.kind];
    return [
      { value: 'single', label: '素材', name, picture: () => singlePicture(stain) },
      {
        value: 'sheet',
        label: '六種變化',
        name: `${name}-六種`,
        picture: () => sheetPicture(stain),
      },
      {
        value: 'over',
        label: '蓋在圖上',
        name: '蓋上污漬',
        picture: () => overPicture(d, img),
        overlay: (
          <PictureHandles
            {...size}
            label="污漬的位置"
            items={d.stains.map((s, i) => ({
              id: s.id,
              label: `${i + 1}：${KIND_LABEL[s.kind]}`,
              x: (s.x / 1000) * size.width,
              y: (s.y / 1000) * size.height,
              w: (s.size / 100) * short * 0.8,
              h: (s.size / 100) * short * 0.8,
            }))}
            selectedId={stain.id}
            onSelect={setId}
            gesture={tool.gesture}
            onMove={(k, x, y) =>
              tool.edit((n) => {
                const s = n.stains.find((v) => v.id === k);
                if (s)
                  Object.assign(s, {
                    x: Math.round((x / size.width) * 1000),
                    y: Math.round((y / size.height) * 1000),
                  });
              })
            }
          />
        ),
      },
    ];
  }, [d, img, stain]);
  return (
    <PictureToolShell
      tool={tool}
      id="stain"
      name={S.name}
      title={KIND_LABEL[stain.kind]}
      usage={S.usage}
      files={files}
      tabs={[{ value: 'stain', label: '污漬', content: <StainTab stain={stain} setId={setId} /> }]}
      views={views}
      bundle={{
        label: '六種變化各一張（ZIP）',
        pictures: () =>
          variantSeeds(stain).map((seed, i) => ({
            name: `${KIND_LABEL[stain.kind]}-${i + 1}`,
            picture: singlePicture(stain, seed),
          })),
      }}
    />
  );
}
