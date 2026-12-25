/** 角色閃卡：一張會反光的角色收藏卡。規格：docs/refactor/specs/holo-card.md */

import { Dices } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { faceFrame } from '@/core/image/face';
import { withKit } from '@/core/interactive/playerKit';
import { Button, Field, Section, TextOutputPanel } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { FaceButton } from '@/ui/FaceButton';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { backPicture, CARD_H, CARD_W, frontPicture, PLACE, WINDOW } from './art';
import { mountCard } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import { glazed, maskLayers, raster, tiltClip } from './foil';
import {
  AREAS,
  type Area,
  assets,
  type CardDoc,
  FOILS,
  type Foil,
  FRAMES,
  HUES,
  type Hue,
  imageIds,
  type Move,
  tool,
} from './model';
import { AREA_LABEL, cardText, FOIL_LABEL, FRAME_LABEL, HUE_LABEL, S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const mount = withKit(mountCard);
const options = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const moveOn = (i: 0 | 1, k: keyof Move) => ({
  get: (d: CardDoc) => d.moves[i][k],
  set: (d: CardDoc, v: string) => {
    d.moves[i][k] = v;
  },
});

function PictureTab() {
  const image = tool.use((d) => d.image);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="圖" persistKey="holo-card:image">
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
        <FaceButton
          assets={assets}
          id={image?.id}
          onFace={(face, size) =>
            tool.edit((d) => {
              const { w, h } = WINDOW[d.frame];
              const p = faceFrame(face, size, { width: w, height: h }, { maxZoom: 4 });
              d.zoom = Math.round(p.zoom * 100);
              d.px = Math.round(p.x * PLACE);
              d.py = Math.round(p.y * PLACE);
            })
          }
        />
        <F.Slide label="圖的大小" unit="%" min={30} max={400} {...F.on('zoom')} />
        <F.Slide label="圖的左右" min={-100} max={100} {...F.on('px')} />
        <F.Slide label="圖的上下" min={-100} max={100} {...F.on('py')} />
      </Section>
      <Section title="卡框" persistKey="holo-card:frame">
        <F.Seg label="樣式" columns={3} {...F.on('frame')} options={options(FRAMES, FRAME_LABEL)} />
        <F.Color label="主色" {...F.on('color')} />
        <F.Color label="金屬與字的顏色" {...F.on('sub2')} />
      </Section>
    </div>
  );
}
function TextTab() {
  const mark = tool.use((d) => d.mark);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="角色" persistKey="holo-card:who">
        <F.Text label="名字" maxLength={20} {...F.on('name')} />
        <F.Text label="稱號" maxLength={24} {...F.on('sub')} />
        <div className="grid grid-cols-2 gap-3">
          <F.Text label="稀有度" placeholder="SSR、UR、N" maxLength={5} {...F.on('rarity')} />
          <F.Text label="SAN" hint="只有「標準」會寫。" maxLength={6} {...F.on('hp')} />
        </div>
        <F.Slide label="星星" unit="顆" min={0} max={8} {...F.on('stars')} />
        <Field label="屬性的圖案">
          <EmblemPicker
            value={mark}
            onChange={(v) =>
              tool.edit((d) => {
                if (v) d.mark = v;
              })
            }
          />
        </Field>
      </Section>
      <Section title="招式" persistKey="holo-card:moves">
        <F.Switch label="寫招式與說明" {...F.on('text')} />
        {([0, 1] as const).map((i) => (
          <div key={i} className="flex min-w-0 flex-col gap-3">
            <div className="grid grid-cols-[2fr_1fr] gap-3">
              <F.Text label={`招式 ${i + 1}`} maxLength={16} {...moveOn(i, 'name')} />
              <F.Text label="數值" maxLength={6} {...moveOn(i, 'power')} />
            </div>
            <F.Text label={`招式 ${i + 1} 的效果`} rows={2} maxLength={60} {...moveOn(i, 'text')} />
          </div>
        ))}
        <F.Text label="一句話" rows={2} maxLength={80} {...F.on('flavor')} />
        <div className="grid grid-cols-2 gap-3">
          <F.Text label="編號" maxLength={16} {...F.on('serial')} />
          <F.Text label="系列（也印在背面）" maxLength={20} {...F.on('backTitle')} />
        </div>
      </Section>
    </div>
  );
}
function FoilTab() {
  const foil = tool.use((d) => d.foil);
  const off = foil === 'none';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="閃膜" persistKey="holo-card:foil">
        <F.Pick<Foil> label="花樣" {...F.on('foil')} options={options(FOILS, FOIL_LABEL)} />
        <F.Seg<Hue>
          label="顏色"
          {...F.on('hue')}
          options={options(HUES, HUE_LABEL)}
          disabled={off}
        />
        <F.Seg<Area>
          label="貼在哪裡"
          {...F.on('area')}
          options={options(AREAS, AREA_LABEL)}
          disabled={off}
        />
        <F.Slide label="多亮" unit="%" min={0} max={100} {...F.on('power')} disabled={off} />
        <F.Slide
          label="花樣大小"
          unit="%"
          min={40}
          max={250}
          {...F.on('size')}
          disabled={off || foil === 'rainbow'}
        />
        <Button
          icon={<Dices />}
          disabled={!['stardust', 'ice', 'leaf', 'grid', 'aurora'].includes(foil)}
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種排法
        </Button>
      </Section>
      <Section title="角度與動畫" persistKey="holo-card:motion">
        <F.Slide
          label="圖片的反光角度"
          hint="「正面」那張圖從哪邊看。"
          min={-100}
          max={100}
          {...F.on('angle')}
        />
        <F.Slide label="傾斜多少" unit="%" min={10} max={100} {...F.on('tilt')} />
        <F.Slide label="晃一圈" unit="秒" min={1.5} max={10} step={0.5} {...F.on('time')} />
      </Section>
    </div>
  );
}
const cardImage = (source: CanvasImageSource) => ({
  width: CARD_W,
  height: CARD_H,
  items: [{ type: 'image' as const, source, x: 0, y: 0, w: CARD_W, h: CARD_H }],
});

export function App() {
  const d: CardDoc = useDeferredValue(usePictureDoc(tool));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(assets, d.image ? [d.image.id] : []);
  const raw = d.image ? bitmaps.get(d.image.id) : undefined;
  const image = useMemo(
    () => (raw ? { source: raw, width: raw.width, height: raw.height } : null),
    [raw],
  );
  const { foil, size, seed, area, frame, text } = d;
  const masks = useMemo(
    () => (foil === 'none' ? [] : maskLayers({ foil, size, seed, area, frame, text })),
    [foil, size, seed, area, frame, text],
  );
  const base = useMemo(() => raster(frontPicture(d, image)), [d, image]);
  const clip = useMemo(() => tiltClip(d, base, masks), [d, base, masks]);
  const config = useMemo(() => playConfig(d, image), [d, image]);
  const build = useCallback(() => buildHtml(tool.now(), image), [image]);
  const views = useMemo(
    () => [
      {
        value: 'front',
        label: '正面',
        picture: () => cardImage(glazed(d, base, masks, d.angle / 100)),
      },
      { value: 'plain', label: '不閃的正面', picture: () => frontPicture(d, image) },
      { value: 'back', label: '背面', picture: () => backPicture(d) },
    ],
    [d, base, masks, image],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="holo"
      name={S.name}
      title={d.name}
      usage={S.usage}
      start="front"
      tabs={[
        { value: 'picture', label: '圖與卡框', content: <PictureTab /> },
        { value: 'text', label: '文字', content: <TextTab /> },
        { value: 'foil', label: '閃膜', content: <FoilTab /> },
      ]}
      play={{
        config,
        css: playCss,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '一個檔案就能用，手機也能轉。',
      }}
      motion={{ label: '動畫', clip, fps: 20 }}
      views={views}
      files={files}
      output={<TextOutputPanel title="文字版" text={cardText(d)} />}
    />
  );
}
