/** 魔女檔案：一張一張的魔女介紹卡。規格：docs/refactor/specs/witch-file.md */

import { Dices, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { createRandom } from '@/core/timeline/random';
import { HAND_FONT } from '@/core/vector/paper';
import { Button, Field, IconButton, Section, TextOutputPanel } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { figurePicture, type WitchImage, witchPicture } from './art';
import {
  ARMS,
  assets,
  BODIES,
  DECOS,
  FIELDS,
  type FieldId,
  type Figure,
  HEADS,
  imageIds,
  MAX_LENGTH,
  nextSeed,
  rollField,
  rollFigure,
  rollWitch,
  STYLES,
  tool,
  type WitchDoc,
} from './model';
import {
  ARMS_LABEL,
  BODY_LABEL,
  COLOR_LABEL,
  DECO_LABEL,
  FIELD_LABEL,
  HEAD_LABEL,
  S,
  STYLE_LABEL,
  witchText,
} from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);

function Row({ f }: { f: FieldId }) {
  const open = tool.use((d) => d.open[f]);
  const label = FIELD_LABEL[f];
  return (
    <div className="flex min-w-0 items-end gap-1.5">
      <div className="min-w-0 flex-1">
        <F.Text
          label={label}
          maxLength={MAX_LENGTH[f]}
          rows={MAX_LENGTH[f] > 40 ? 2 : undefined}
          get={(d) => d.text[f]}
          set={(d, v) => {
            d.text[f] = v;
          }}
          testId={`witch-${f}`}
        />
      </div>
      <IconButton
        label={`重抽${label}`}
        icon={<RefreshCw />}
        onClick={() => tool.edit((d) => rollField(d, f, nextSeed(d)))}
      />
      <IconButton
        label={`公開${label}`}
        icon={open ? <Eye /> : <EyeOff />}
        aria-pressed={open}
        data-testid={`witch-open-${f}`}
        onClick={() =>
          tool.edit((d) => {
            d.open[f] = !open;
          })
        }
      />
    </div>
  );
}
const openAll = (v: boolean) =>
  tool.edit((d) => {
    for (const f of FIELDS) d.open[f] = v;
  });
function FileTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="檔案" persistKey="witch-file:text">
        <Button
          variant="primary"
          icon={<Dices />}
          data-testid="witch-roll"
          onClick={() => tool.edit((d) => Object.assign(d, rollWitch(nextSeed(d), d)))}
        >
          整張重抽
        </Button>
        {FIELDS.map((f) => (
          <Row key={f} f={f} />
        ))}
        <F.Text
          label="名字的魔女文字"
          hint="英文字母；玩家版沒公開名字時只看得到這一行。"
          maxLength={16}
          {...F.on('runes')}
        />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => openAll(true)}>
            全部公開
          </Button>
          <Button size="sm" onClick={() => openAll(false)}>
            全部蓋住
          </Button>
        </div>
      </Section>
      <Section title="版面" persistKey="witch-file:style">
        <F.Seg
          label="樣子"
          {...F.on('style')}
          options={STYLES.map((v) => ({ value: v, label: STYLE_LABEL[v] }))}
        />
        <F.Text label="編號" hint="空著就不寫。" maxLength={8} {...F.on('number')} />
        <F.Switch
          label="玩家版只看得到剪影"
          hint="還沒正面碰過的時候打開。"
          {...F.on('silhouette')}
        />
      </Section>
    </div>
  );
}
const part = <K extends 'head' | 'body' | 'arms' | 'deco'>(k: K) => ({
  get: (d: WitchDoc): Figure[K] => d.figure[k],
  set: (d: WitchDoc, v: Figure[K]) => {
    d.figure[k] = v;
  },
});
const opts = <T extends string>(ids: readonly T[], label: Record<T, string>) =>
  ids.map((value) => ({ value, label: label[value] }));
function LookTab() {
  const image = tool.use((d) => d.image);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="造型" persistKey="witch-file:look">
        <Button
          variant="primary"
          icon={<Dices />}
          data-testid="witch-look"
          onClick={() =>
            tool.edit((d) => {
              d.figure = rollFigure(createRandom(nextSeed(d)));
              d.image = null;
            })
          }
        >
          換一個造型
        </Button>
        {image ? null : (
          <>
            <F.Pick label="頭" {...part('head')} options={opts(HEADS, HEAD_LABEL)} />
            <F.Pick label="身體" {...part('body')} options={opts(BODIES, BODY_LABEL)} />
            <F.Pick label="手" {...part('arms')} options={opts(ARMS, ARMS_LABEL)} />
            <F.Pick label="光環" {...part('deco')} options={opts(DECOS, DECO_LABEL)} />
          </>
        )}
        {COLOR_LABEL.map((label, i) => (
          <F.Color
            key={label}
            label={label}
            get={(d) => d.figure.colors[i]!}
            set={(d, v) => {
              d.figure.colors[i] = v;
            }}
          />
        ))}
      </Section>
      <Section title="自己的圖" persistKey="witch-file:image">
        <Field label="魔女的圖" hint="放了就不用上面拼的造型；去背的最好看。">
          <DocImage
            cutout
            library="item"
            assets={assets}
            value={image}
            onChange={(v) =>
              tool.edit((d) => {
                d.image = v;
              })
            }
          />
        </Field>
      </Section>
    </div>
  );
}
/** 同一張圖塗黑：剪影用 */
function toShadow(b: ImageBitmap, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = b.width;
  c.height = b.height;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.drawImage(b, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  return c;
}
export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const fonts = usePictureFonts(
    [[HAND_FONT, 400]],
    `No.未公開？——${S.unknown}${Object.values(FIELD_LABEL).join('')}${d.number}${JSON.stringify(d.text)}`,
  );
  const bitmap = (d.image && bitmaps.get(d.image.id)) || null;
  const dark = d.figure.colors[3];
  const image = useMemo<WitchImage | null>(
    () =>
      bitmap && {
        source: bitmap,
        shadow: toShadow(bitmap, dark),
        width: bitmap.width,
        height: bitmap.height,
      },
    [bitmap, dark],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const views = useMemo(
    () => [
      { value: 'player', label: '玩家版', picture: () => witchPicture(d, 'player', image) },
      { value: 'keeper', label: '主持人版', picture: () => witchPicture(d, 'keeper', image) },
      ...(image ? [] : [{ value: 'figure', label: '造型', picture: () => figurePicture(d) }]),
    ],
    [d, image, fonts],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="witch"
      name={S.name}
      title={d.text.title}
      usage={S.usage}
      files={files}
      tabs={[
        { value: 'file', label: '檔案', content: <FileTab /> },
        { value: 'look', label: '造型', content: <LookTab /> },
      ]}
      views={views}
      output={
        <div className="flex min-w-0 flex-col gap-4">
          <TextOutputPanel title="給玩家的文字" text={witchText(d, false)} />
          <TextOutputPanel title="主持人的文字" text={witchText(d, true)} />
        </div>
      }
    />
  );
}
