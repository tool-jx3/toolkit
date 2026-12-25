/** 可愛相框：蕾絲、緞帶、愛心的透明邊框。規格：docs/refactor/specs/cute-frame.md */
import { Dices, Shuffle } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { drawPicture, type Shape } from '@/core/vector';
import { lightness } from '@/core/vector/kit';
import { type Colors, MOTIFS, type MotifId, motif, motifName } from '@/core/vector/motifs';
import { Button, Field, Section, ThumbChoice } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { framePicture, photoPicture, sizeOf } from './art';
import { CORNER_IDS, CORNERS, type CornerId, cornerShapes } from './corners';
import { LINE_IDS, LINES } from './lines';
import {
  applyPalette,
  applyPreset,
  assets,
  CAPTIONS,
  FONTS,
  type FrameDoc,
  imageIds,
  initialDoc,
  MAT_EDGES,
  MATS,
  MAX_SIDE,
  MID_SIDES,
  MIDS,
  MIN_SIDE,
  PALETTES,
  PRESETS,
  paletteOf,
  presetOf,
  reseed,
  SIZE_IDS,
  SIZES,
  shuffle,
  tool,
} from './model';
import { S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const opts = <V extends string>(m: Record<V, string>) =>
  (Object.keys(m) as V[]).map((value) => ({ value, label: m[value] }));

/** 縮圖的底：淺色的相框配深一點的底，深色的配淺底 */
const behind = (c: Colors): string => (lightness(c.main) < 0.5 ? '#e6e0e8' : '#77818f');
function thumb(ctx: CanvasRenderingContext2D, side: number, bg: string, items: readonly Shape[]) {
  drawPicture(ctx, { width: side, height: side, background: bg, items }, ctx.canvas.width / side);
}
const useColors = (): Colors => {
  const main = tool.use((d) => d.main);
  const sub = tool.use((d) => d.sub);
  const accent = tool.use((d) => d.accent);
  const leaf = tool.use((d) => d.leaf);
  return useDeferredValue(useMemo(() => ({ main, sub, accent, leaf }), [main, sub, accent, leaf]));
};

const PRESET_OPTIONS = PRESETS.map((p) => ({ value: p.id, label: p.name }));
const drawPreset = (ctx: CanvasRenderingContext2D, id: string) => {
  const p = PRESETS.find((v) => v.id === id);
  if (!p) return;
  const pic = framePicture({ ...initialDoc(), ...p.look, size: 'square', scale: 125, weight: 150 });
  drawPicture(ctx, { ...pic, background: behind(p.look) }, ctx.canvas.width / pic.width);
};

const MOTIF_OPTIONS = MOTIFS.map((value) => ({ value, label: motifName(value) }));
type MotifKey = 'cornerMotif' | 'lineMotif' | 'midMotif' | 'scatterMotif';
function MotifPick({ label, field }: { label: string; field: MotifKey }) {
  const value = tool.use((d) => d[field]);
  const colors = useColors();
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: MotifId) =>
      thumb(ctx, 120, behind(colors), [motif(id, colors, 60, 60, 92)]),
    [colors],
  );
  return (
    <Field label={label}>
      <ThumbChoice
        aria-label={label}
        options={MOTIF_OPTIONS}
        value={value}
        onValueChange={(v) => tool.edit((d) => void Object.assign(d, { [field]: v }))}
        draw={draw}
        thumbWidth={96}
        thumbHeight={96}
        minItemWidth={58}
      />
    </Field>
  );
}
const CORNER_OPTIONS = CORNER_IDS.map((value) => ({ value, label: CORNERS[value][0] }));
function CornerPick() {
  const value = tool.use((d) => d.corner);
  const which = tool.use((d) => d.cornerMotif);
  const colors = useColors();
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: CornerId) =>
      thumb(ctx, 370, behind(colors), [
        { type: 'group', x: 46, y: 46, items: cornerShapes(id, which, colors, 1, 1) },
      ]),
    [colors, which],
  );
  return (
    <Field label="樣子">
      <ThumbChoice
        aria-label="角落的樣子"
        options={CORNER_OPTIONS}
        value={value}
        onValueChange={(v) => tool.edit((d) => void Object.assign(d, { corner: v }))}
        draw={draw}
        thumbWidth={160}
        thumbHeight={160}
        minItemWidth={84}
      />
    </Field>
  );
}

function PresetTab() {
  const preset = tool.use(presetOf);
  const custom = tool.use((d) => d.size === 'custom');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="範本" persistKey="cute-frame:preset">
        <ThumbChoice
          aria-label="範本"
          options={PRESET_OPTIONS}
          value={preset}
          onValueChange={(v) => tool.edit((d) => applyPreset(d, v))}
          draw={drawPreset}
          thumbWidth={220}
          thumbHeight={220}
          minItemWidth={96}
        />
        <Button icon={<Dices />} data-testid="frame-shuffle" onClick={() => tool.edit(shuffle)}>
          隨機配一個
        </Button>
      </Section>
      <Section title="尺寸" persistKey="cute-frame:size">
        <F.Pick<FrameDoc['size']>
          label="圖片尺寸"
          {...F.on('size')}
          options={[
            ...SIZE_IDS.map((value) => ({
              value,
              label: `${SIZES[value][0]}（${SIZES[value][1]} × ${SIZES[value][2]}）`,
            })),
            { value: 'custom' as const, label: '自訂' },
          ]}
        />
        {custom && (
          <>
            <F.Num label="寬" min={MIN_SIDE} max={MAX_SIDE} unit="px" {...F.on('width')} />
            <F.Num label="高" min={MIN_SIDE} max={MAX_SIDE} unit="px" {...F.on('height')} />
          </>
        )}
      </Section>
      <Section title="顏色" persistKey="cute-frame:color">
        <F.Pick<string>
          label="現成的配色"
          get={paletteOf}
          set={applyPalette}
          options={[
            ...PALETTES.map(([name]) => ({ value: name, label: name })),
            { value: 'custom', label: '自訂' },
          ]}
        />
        <F.Color label="主色" hint="線、愛心、蝴蝶結。" {...F.on('main')} />
        <F.Color label="配色" hint="蕾絲、珍珠、花瓣。" {...F.on('sub')} />
        <F.Color label="點綴" hint="寶石、星星、小圓點。" {...F.on('accent')} />
        <F.Color label="葉子" {...F.on('leaf')} />
      </Section>
    </div>
  );
}
function DecorTab() {
  const corner = tool.use((d) => d.corner);
  const line = tool.use((d) => d.line);
  const mid = tool.use((d) => d.mid);
  const scatter = tool.use((d) => d.scatter);
  const mat = tool.use((d) => d.mat);
  const edge = tool.use((d) => d.edge);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="角落" persistKey="cute-frame:corner">
        <CornerPick />
        {corner !== 'none' && <MotifPick label="角落的圖案" field="cornerMotif" />}
      </Section>
      <Section title="邊線" persistKey="cute-frame:line">
        <F.Pick
          label="邊線的樣子"
          {...F.on('line')}
          options={LINE_IDS.map((value) => ({ value, label: LINES[value] }))}
        />
        {(line === 'motif' || line === 'motifDots' || line === 'vine') && (
          <MotifPick label="邊線的圖案" field="lineMotif" />
        )}
        <F.Slide label="線的粗細" min={50} max={250} step={5} unit="%" {...F.on('weight')} />
        <F.Slide label="離邊緣多遠" min={10} max={160} unit="px" {...F.on('margin')} />
        <F.Slide label="圓角" min={0} max={300} step={2} unit="px" {...F.on('radius')} />
      </Section>
      <Section title="每邊的中間" persistKey="cute-frame:mid" defaultOpen={false}>
        <F.Seg label="放什麼" columns={2} {...F.on('mid')} options={opts(MIDS)} />
        {mid !== 'none' && (
          <>
            <F.Seg label="哪幾邊" columns={2} {...F.on('midSides')} options={opts(MID_SIDES)} />
            <MotifPick label="中間的圖案" field="midMotif" />
          </>
        )}
      </Section>
      <Section title="散落的圖案" persistKey="cute-frame:scatter" defaultOpen={false}>
        <F.Switch label="沿著邊散落" {...F.on('scatter')} />
        {scatter && (
          <>
            <F.Slide label="多少" min={5} max={100} unit="%" {...F.on('scatterAmount')} />
            <Button icon={<Shuffle />} onClick={() => tool.edit(reseed)}>
              換一種散法
            </Button>
            <MotifPick label="散落的是" field="scatterMotif" />
          </>
        )}
      </Section>
      <Section title="底紙" persistKey="cute-frame:mat" defaultOpen={false}>
        <F.Seg
          label="花紋"
          hint="在四周鋪一圈不透明的紙。"
          columns={3}
          {...F.on('mat')}
          options={opts(MATS)}
        />
        {mat !== 'none' && (
          <>
            <F.Seg label="內側的邊" columns={3} {...F.on('matEdge')} options={opts(MAT_EDGES)} />
            <F.Slide label="底紙的寬度" min={20} max={200} unit="px" {...F.on('matWidth')} />
          </>
        )}
      </Section>
      <Section title="大小與描邊" persistKey="cute-frame:scale">
        <F.Slide label="裝飾的大小" min={40} max={180} step={5} unit="%" {...F.on('scale')} />
        <F.Slide
          label="外面描一圈邊"
          hint="照片很花時，描一圈就看得清楚。"
          min={0}
          max={14}
          unit="px"
          {...F.on('edge')}
        />
        {edge > 0 && <F.Color label="描邊的顏色" {...F.on('edgeColor')} />}
      </Section>
    </div>
  );
}
function PhotoTab() {
  const photo = tool.use((d) => d.photo);
  const caption = tool.use((d) => d.caption);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="照片" persistKey="cute-frame:photo">
        <DocImage
          cutout
          library="item"
          assets={assets}
          value={photo}
          maxSide={3000}
          label="拖放或貼上照片、立繪"
          onChange={(v) =>
            tool.edit((d) => {
              d.photo = v;
              Object.assign(d, { photoX: 0, photoY: 0, photoZoom: 100 });
            })
          }
        />
        {photo && (
          <>
            <F.Slide label="放大" min={20} max={400} unit="%" {...F.on('photoZoom')} />
            <F.Slide label="左右" min={-100} max={100} unit="%" {...F.on('photoX')} />
            <F.Slide label="上下" min={-100} max={100} unit="%" {...F.on('photoY')} />
            <F.Color label="照片後面的底色" {...F.on('back')} />
          </>
        )}
      </Section>
      <Section title="下面的字" persistKey="cute-frame:text">
        <F.Seg label="樣式" columns={2} {...F.on('caption')} options={opts(CAPTIONS)} />
        {caption !== 'none' && (
          <>
            <F.Text label="寫什麼" maxLength={40} testId="frame-text" {...F.on('text')} />
            <F.Seg
              label="字型"
              columns={2}
              {...F.on('font')}
              options={(Object.keys(FONTS) as FrameDoc['font'][]).map((value) => ({
                value,
                label: FONTS[value][0],
              }))}
            />
            <F.Slide label="字的大小" min={24} max={140} unit="px" {...F.on('textSize')} />
          </>
        )}
      </Section>
      <Section title="檔名" persistKey="cute-frame:name">
        <F.Text label="檔名" maxLength={30} testId="frame-name" {...F.on('name')} />
      </Section>
    </div>
  );
}

export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(assets, d.photo ? [d.photo.id] : []);
  const bitmap = d.photo ? bitmaps.get(d.photo.id) : undefined;
  const fonts = usePictureFonts(
    d.caption === 'none' ? [] : [[FONTS[d.font][1], d.font === 'serif' ? 700 : 400]],
    d.text,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const views = useMemo(() => {
    const frame = () => framePicture(d);
    if (!bitmap) return [{ value: 'all', label: '相框', picture: frame }];
    const img = { source: bitmap, width: bitmap.width, height: bitmap.height };
    return [
      { value: 'all', label: '套上照片', picture: () => photoPicture(d, img) },
      { value: 'frame', label: '只有相框', picture: frame },
    ];
  }, [d, bitmap, fonts]);
  const [w, h] = sizeOf(d);
  return (
    <PictureToolShell
      tool={tool}
      id="frame"
      name={S.name}
      title={d.name}
      usage={S.usage}
      files={files}
      tabs={[
        { value: 'preset', label: '範本', content: <PresetTab /> },
        { value: 'decor', label: '裝飾', content: <DecorTab /> },
        { value: 'photo', label: '照片與文字', content: <PhotoTab /> },
      ]}
      views={views}
      below={`${w} × ${h} px${bitmap ? '' : '，中間是透明的'}。`}
      bundle={{
        label: '六種尺寸的透明相框（ZIP）',
        pictures: () =>
          SIZE_IDS.map((size) => ({
            name: `${SIZES[size][0].replace(':', '比')}-${SIZES[size][1]}x${SIZES[size][2]}`,
            picture: framePicture({ ...d, size }),
          })),
      }}
    />
  );
}
