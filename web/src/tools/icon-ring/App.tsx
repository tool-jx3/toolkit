/** 頭像外框合成：頭像＋外框＝可以直接用的圖示。規格：docs/refactor/specs/icon-ring.md */
import { Dices, FlipHorizontal2, LocateFixed, RotateCcw } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { addImageFiles, useAssetBitmaps } from '@/core/assets';
import type { SampleSpec } from '@/core/figure/sample';
import { drawPicture, type Picture } from '@/core/vector';
import { lightness } from '@/core/vector/kit';
import {
  Button,
  Field,
  ImageDrop,
  Notice,
  Section,
  Segmented,
  ThumbChoice,
  ThumbnailList,
  useToast,
} from '@/ui';
import { AssetCutout } from '@/ui/CutoutButton';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { FaceButton } from '@/ui/FaceButton';
import { PictureToolShell, type PictureView } from '@/ui/PictureToolShell';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { useSamplePerson } from '@/ui/useSamplePerson';
import { dummy, ringShapes } from './art';
import { BAND_IDS, type BandId, bandName, bandShapes } from './bands';
import { aimFace, iconPicture, maskOf, type OwnRing, ringPicture } from './compose';
import {
  applyPalette,
  applyPreset,
  FONTS,
  GROUNDS,
  keysOf,
  LABELS,
  ORNAMENTS,
  type OrnamentId,
  ornament,
  ornamentName,
  PALETTES,
  PRESETS,
  paletteOf,
  presetOf,
  SPREADS,
  shuffled,
} from './looks';
import {
  addFaces,
  assets,
  currentFace,
  home,
  type IconRingDoc,
  imageIds,
  type Layer,
  MAX_FACES,
  placeOf,
  removeFace,
  SIZES,
  tool,
} from './model';
import { MATTES } from './opening';
import { Pad } from './Pad';
import { disc, EDGE } from './polar';
import { S } from './strings';
import { type ReadyRing, useOwnRing } from './useOwnRing';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const opts = <V extends string>(m: Record<V, string>) =>
  keysOf(m).map((value) => ({ value, label: m[value] }));
const LAYERS = [
  { value: 'face', label: '頭像' },
  { value: 'ring', label: '外框' },
] as const;
/* 還沒放頭像時站在外框裡的人；只給看，不會匯出 */
const SAMPLE: SampleSpec = { person: '巷口的偵探', view: 'bust', height: 900, ratio: 1 };

/** 縮圖：外框裡放一個灰色人影 */
const BACK = '#b9c4d2';
const drawPreset = (ctx: CanvasRenderingContext2D, id: string) => {
  const p = PRESETS.find((v) => v.id === id);
  if (!p) return;
  const pic: Picture = {
    width: 1000,
    height: 1000,
    items: [
      {
        type: 'group',
        x: EDGE,
        y: EDGE,
        clip: disc(EDGE),
        items: [
          { type: 'circle', x: 0, y: 0, r: EDGE - 50, fill: BACK },
          { type: 'group', clip: disc(EDGE - 50), items: dummy('#8795a8') },
          ...ringShapes(p.look),
        ],
      },
    ],
  };
  drawPicture(ctx, pic, ctx.canvas.width / 1000);
};
const PRESET_OPTIONS = PRESETS.map((p) => ({ value: p.id, label: p.name }));
const ORNAMENT_OPTIONS = ORNAMENTS.map((value) => ({ value, label: ornamentName(value) }));
const WITH_NONE = [{ value: 'none' as OrnamentId, label: '沒有' }, ...ORNAMENT_OPTIONS];
const BAND_OPTIONS = BAND_IDS.map((value) => ({ value, label: bandName(value) }));

function useColors() {
  const main = tool.use((d) => d.main);
  const sub = tool.use((d) => d.sub);
  const accent = tool.use((d) => d.accent);
  const leaf = tool.use((d) => d.leaf);
  return useDeferredValue(useMemo(() => ({ main, sub, accent, leaf }), [main, sub, accent, leaf]));
}
const behind = (main: string) => (lightness(main) < 0.5 ? '#dfe3ea' : '#6b7585');

function OrnamentPick({
  label,
  field,
  none,
}: {
  label: string;
  field: 'one' | 'two' | 'drift';
  none?: boolean;
}) {
  const value = tool.use((d) => d[field]);
  const colors = useColors();
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: OrnamentId) => {
      const one = ornament(id, colors, 60, 60, 92);
      drawPicture(
        ctx,
        { width: 120, height: 120, background: behind(colors.main), items: one ? [one] : [] },
        ctx.canvas.width / 120,
      );
    },
    [colors],
  );
  return (
    <Field label={label}>
      <ThumbChoice
        aria-label={label}
        options={none ? WITH_NONE : ORNAMENT_OPTIONS}
        value={value}
        onValueChange={(v) => tool.edit((d) => void Object.assign(d, { [field]: v }))}
        draw={draw}
        animate={false}
        thumbWidth={96}
        thumbHeight={96}
        minItemWidth={58}
        className="max-h-64 overflow-y-auto p-0.5"
      />
    </Field>
  );
}
function BandPick() {
  const value = tool.use((d) => d.band);
  const colors = useColors();
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: BandId) =>
      drawPicture(
        ctx,
        {
          width: 420,
          height: 420,
          background: behind(colors.main),
          /* 只看左上那一段，花紋才看得清楚 */
          items: [{ type: 'group', x: 520, y: 520, items: bandShapes(id, 490, 110, colors) }],
        },
        ctx.canvas.width / 420,
      ),
    [colors],
  );
  return (
    <Field label="環的樣子">
      <ThumbChoice
        aria-label="環的樣子"
        options={BAND_OPTIONS}
        value={value}
        onValueChange={(v) => tool.edit((d) => void Object.assign(d, { band: v }))}
        draw={draw}
        animate={false}
        thumbWidth={150}
        thumbHeight={150}
        minItemWidth={76}
      />
    </Field>
  );
}

/** 大小、旋轉、翻面：頭像與外框共用 */
function PlaceSection({ layer, children }: { layer: Layer; children?: React.ReactNode }) {
  const flip = tool.use((d) => placeOf(d, layer)?.flip ?? false);
  const on = (k: 'zoom' | 'angle') => ({
    get: (d: IconRingDoc) => placeOf(d, layer)?.[k] ?? 0,
    set: (d: IconRingDoc, v: number) => {
      const p = placeOf(d, layer);
      if (p) p[k] = v;
    },
  });
  const reset = (keep: 'all' | 'spot') =>
    tool.edit((d) => {
      const p = placeOf(d, layer);
      if (p) Object.assign(p, keep === 'spot' ? { x: 0, y: 0 } : home());
    });
  return (
    <Section title="大小與位置" persistKey={`icon-ring:place-${layer}`}>
      {children}
      <F.Slide label="大小" min={10} max={400} unit="%" {...on('zoom')} />
      <F.Slide label="旋轉" min={-180} max={180} unit="°" {...on('angle')} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" icon={<LocateFixed />} onClick={() => reset('spot')}>
          回到中間
        </Button>
        <Button
          size="sm"
          icon={<FlipHorizontal2 />}
          pressed={flip}
          onClick={() =>
            tool.edit((d) => {
              const p = placeOf(d, layer);
              if (p) p.flip = !p.flip;
            })
          }
        >
          左右翻轉
        </Button>
        <Button size="sm" icon={<RotateCcw />} onClick={() => reset('all')}>
          全部重設
        </Button>
      </div>
    </Section>
  );
}

function FaceTab({ own }: { own: OwnRing | null }) {
  const faces = tool.use((d) => d.faces);
  const face = tool.use(currentFace);
  const hasBack = tool.use((d) => d.hasBack);
  const toast = useToast();
  const { bitmaps } = useAssetBitmaps(
    assets,
    faces.map((f) => f.image.id),
  );
  const add = async (list: File[]) => {
    const room = MAX_FACES - tool.now().faces.length;
    if (list.length > room) toast({ title: `最多放 ${MAX_FACES} 張頭像`, tone: 'warning' });
    if (room <= 0) return;
    const { loaded, failed } = await addImageFiles(assets, list.slice(0, room), { maxSide: 3000 });
    if (loaded.length)
      tool.edit((d) =>
        addFaces(
          d,
          loaded.map((v) => v.ref),
        ),
      );
    if (failed.length) toast({ title: `讀不了「${failed.join('、')}」`, tone: 'danger' });
    if (loaded.some((v) => !v.persisted))
      toast({ title: '圖沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
  };
  /** 去背之後換掉原本那張，位置不動 */
  const swap = async (file: File, id: string) => {
    const { loaded, failed } = await addImageFiles(assets, [file], { maxSide: 3000 });
    const next = loaded[0]?.ref;
    if (failed.length || !next) toast({ title: '去背後的圖放不進來', tone: 'danger' });
    else
      tool.edit((d) => {
        const f = d.faces.find((v) => v.id === id);
        if (f) f.image = next;
      });
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="頭像的圖" persistKey="icon-ring:faces">
        <ImageDrop
          multiple
          compact
          library="photo"
          label="拖放或貼上頭像、立繪"
          hint={`可以一次放好幾張，最多 ${MAX_FACES} 張。`}
          onFiles={add}
        />
        {faces.length > 0 && (
          <ThumbnailList
            aria-label="頭像"
            items={faces.map((f) => ({
              id: f.id,
              name: f.image.name || '頭像',
              image: bitmaps.get(f.image.id),
            }))}
            minItemWidth={84}
            selectedId={face?.id}
            onSelect={(id) =>
              tool.edit((d) => {
                d.face = id;
              })
            }
            onRemove={(id) => tool.edit((d) => removeFace(d, id))}
          />
        )}
        {face && (
          <div className="flex flex-wrap gap-2">
            <FaceButton
              assets={assets}
              id={face.image.id}
              onFace={(guess, size) =>
                tool.edit((d) => {
                  const f = currentFace(d);
                  if (f) f.place = aimFace(d, own, guess, size);
                })
              }
            />
            <AssetCutout
              assets={assets}
              image={face.image}
              onDone={(file) => void swap(file, face.id)}
            />
          </div>
        )}
      </Section>
      {face && <PlaceSection layer="face" />}
      <Section title="後面的底色" persistKey="icon-ring:back">
        <F.Switch label="墊一個顏色" hint="去過背的立繪用得到。" {...F.on('hasBack')} />
        {hasBack && <F.Color label="底色" {...F.on('back')} />}
      </Section>
    </div>
  );
}

function MaskSection({ own }: { own: OwnRing | null }) {
  const auto = tool.use((d) => d.autoMask);
  const now = tool.use((d) => maskOf(d, own));
  return (
    <Section title="頭像裁多大" persistKey="icon-ring:mask">
      <F.Switch
        label="自動照外框裁切"
        hint={
          auto ? (now < 100 ? `現在是外框的 ${Math.round(now)}%。` : '現在鋪滿整張。') : undefined
        }
        get={(d) => d.autoMask}
        set={(d, v) => {
          /* 從自動改成自己調時，接著現在的大小 */
          if (!v) d.mask = Math.round(maskOf(d, own));
          d.autoMask = v;
        }}
      />
      {!auto && (
        <F.Slide
          label="圓的大小"
          hint="頭像跑到外框外面時調小，有空隙時調大。"
          min={10}
          max={100}
          unit="%"
          {...F.on('mask')}
        />
      )}
    </Section>
  );
}
function OwnRingPart({ own }: { own: ReadyRing | null }) {
  const ref = tool.use((d) => d.own);
  return (
    <>
      <Section title="外框的圖" persistKey="icon-ring:own">
        <DocImage
          assets={assets}
          value={ref}
          maxSide={2048}
          label="拖放或貼上外框圖"
          onChange={(v) =>
            tool.edit((d) => {
              d.own = v;
              d.ring = home();
              d.matte = 'normal';
              d.autoMask = true;
            })
          }
        />
        {own?.state === 'cut' && (
          <F.Seg
            label="自動挖空的強度"
            hint="花紋不見了選「弱」，背景還有殘留選「強」。"
            {...F.on('matte')}
            options={opts(MATTES)}
          />
        )}
        {own?.state === 'stuck' && (
          <Notice tone="warning">
            中間挖不出洞，外框會蓋住頭像。請換一張中間透明，或背景是單一顏色的圖。
          </Notice>
        )}
        {own?.state === 'clear' && own.opening === null && (
          <Notice tone="info">這個外框不是圓的，頭像沒有自動裁切；需要時在下面自己調。</Notice>
        )}
      </Section>
      {ref && <MaskSection own={own} />}
      {ref && <PlaceSection layer="ring" />}
    </>
  );
}
function MadeRingPart() {
  const preset = tool.use(presetOf);
  const ground = tool.use((d) => d.ground);
  const band = tool.use((d) => d.band);
  const spread = tool.use((d) => d.spread);
  const drift = tool.use((d) => d.drift);
  const label = tool.use((d) => d.label);
  return (
    <>
      <Section title="範本" persistKey="icon-ring:preset">
        <ThumbChoice
          aria-label="範本"
          options={PRESET_OPTIONS}
          value={preset}
          onValueChange={(v) => tool.edit((d) => applyPreset(d, v))}
          draw={drawPreset}
          animate={false}
          thumbWidth={200}
          thumbHeight={200}
          minItemWidth={88}
        />
        <Button
          icon={<Dices />}
          data-testid="ring-shuffle"
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
              Object.assign(d, shuffled(d.seed));
            })
          }
        >
          隨機配一個
        </Button>
      </Section>
      <Section title="顏色" persistKey="icon-ring:color">
        <F.Pick<string>
          label="現成的配色"
          get={paletteOf}
          set={applyPalette}
          options={[
            ...PALETTES.map(([name]) => ({ value: name, label: name })),
            { value: 'custom', label: '自訂' },
          ]}
        />
        <F.Color label="主色" {...F.on('main')} />
        <F.Color label="配色" {...F.on('sub')} />
        <F.Color label="點綴" {...F.on('accent')} />
        <F.Color label="葉子" {...F.on('leaf')} />
        <F.Seg label="環後面的底" columns={3} {...F.on('ground')} options={opts(GROUNDS)} />
        {ground !== 'none' && <F.Color label="底的顏色" {...F.on('groundColor')} />}
      </Section>
      <Section title="環" persistKey="icon-ring:band" defaultOpen={false}>
        <BandPick />
        {(band !== 'none' || ground !== 'none') && (
          <F.Slide label="寬度" min={20} max={170} {...F.on('width')} />
        )}
        <F.Slide label="離邊緣多遠" min={0} max={120} {...F.on('inset')} />
      </Section>
      <Section title="圖案" persistKey="icon-ring:ornament" defaultOpen={false}>
        <F.Pick label="排法" {...F.on('spread')} options={opts(SPREADS)} />
        {spread !== 'none' && (
          <>
            <F.Slide label="大小" min={50} max={260} {...F.on('ornSize')} />
            <F.Slide label="轉到哪裡" min={-180} max={180} unit="°" {...F.on('turn')} />
            <F.Switch label="加上葉子" {...F.on('leaves')} />
            <OrnamentPick label="主要的圖案" field="one" />
            <OrnamentPick label="搭配的圖案" field="two" none />
          </>
        )}
      </Section>
      <Section title="飄進來的東西" persistKey="icon-ring:drift" defaultOpen={false}>
        <F.Slide label="小亮點" min={0} max={100} unit="%" {...F.on('glitter')} />
        {drift !== 'none' && <F.Slide label="幾個" min={1} max={24} {...F.on('driftCount')} />}
        <OrnamentPick label="飄什麼" field="drift" none />
      </Section>
      <Section title="外框上的字" persistKey="icon-ring:label" defaultOpen={false}>
        <F.Seg label="放在" columns={3} {...F.on('label')} options={opts(LABELS)} />
        {label !== 'none' && (
          <>
            <F.Text
              label="寫什麼"
              placeholder="角色名、團名"
              maxLength={24}
              testId="ring-text"
              {...F.on('labelText')}
            />
            <F.Seg
              label="字型"
              columns={2}
              {...F.on('labelFont')}
              options={keysOf(FONTS).map((value) => ({ value, label: FONTS[value][0] }))}
            />
            <F.Slide label="字的大小" min={30} max={90} {...F.on('labelSize')} />
          </>
        )}
      </Section>
      <MaskSection own={null} />
      <PlaceSection layer="ring" />
    </>
  );
}
function RingTab({ own }: { own: ReadyRing | null }) {
  const source = tool.use((d) => d.source);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <F.Seg
        label="用哪一種外框"
        {...F.on('source')}
        options={[
          { value: 'made', label: '站內的外框' },
          { value: 'own', label: '自己的圖' },
        ]}
      />
      {source === 'own' ? <OwnRingPart own={own} /> : <MadeRingPart />}
    </div>
  );
}

/** 一張圖畫成 px 大小（預覽下面的小圖、示範人物） */
function Shot({ picture, px, className }: { picture: Picture; px: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (ctx) drawPicture(ctx, picture, px / picture.width);
  }, [picture, px]);
  return <canvas ref={ref} width={px} height={px} className={className} aria-hidden />;
}
const SMALL = [96, 48, 32] as const;

export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  useAssetCleanup(tool, assets, imageIds);
  const [tab, setTab] = useState('face');
  const [layer, setLayer] = useState<Layer>('face');
  const face = currentFace(d);
  const { bitmaps, pending } = useAssetBitmaps(
    assets,
    imageIds(d).filter((v) => typeof v === 'string'),
  );
  const own = useOwnRing(d.source === 'own' && d.own ? bitmaps.get(d.own.id) : undefined, d.matte);
  const sample = useSamplePerson(d.faces.length ? null : SAMPLE);
  const fonts = usePictureFonts(
    d.source === 'made' && d.label !== 'none'
      ? [[FONTS[d.labelFont][1], FONTS[d.labelFont][2]]]
      : [],
    d.labelText,
  );
  /* 還沒放頭像時只能動外框 */
  const active: Layer = face ? layer : 'ring';
  const bitmap = face ? bitmaps.get(face.image.id) : undefined;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const shown = useMemo(() => {
    const img = bitmap ?? sample;
    return iconPicture(
      /* 示範人物後面墊一個顏色 */
      face ? d : { ...d, hasBack: true, back: d.hasBack ? d.back : '#cfd8e4' },
      own,
      img ? { source: img, width: img.width, height: img.height } : null,
      face?.place,
    );
  }, [d, own, bitmap, sample, face, fonts]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const ringOnly = useMemo(() => ringPicture(d, own), [d, own, fonts]);
  const pad = (
    <Pad
      key={active}
      layer={active}
      label={`移動${active === 'face' ? '頭像' : '外框'}：拖曳或方向鍵移動，滾輪或加減號縮放`}
    />
  );
  const ring: PictureView = { value: 'ring', label: '只有外框', picture: () => ringOnly };
  const views: PictureView[] = face
    ? [{ value: 'all', label: '合成', picture: () => shown, overlay: pad, name: d.name }, ring]
    : [
        {
          ...ring,
          overlay: (
            <>
              <Shot
                picture={shown}
                px={Math.min(1024, d.size)}
                className="pointer-events-none absolute inset-0 size-full"
              />
              {pad}
            </>
          ),
        },
      ];
  const [view, setView] = useState('all');
  const current = views.some((v) => v.value === view) ? view : views[0]!.value;
  const many = d.faces.length > 1;
  return (
    <PictureToolShell
      tool={tool}
      id="ring"
      name={S.name}
      title={d.name}
      usage={S.usage}
      files={files}
      exact
      /* 矮的螢幕上，下面的「拖曳移動」與小圖也要看得到 */
      stage={{ maxViewportHeight: 'clamp(260px, 100dvh - 370px, 620px)' }}
      waiting={pending > 0}
      tab={tab}
      onTab={(v) => {
        setTab(v);
        if (v === 'face' || v === 'ring') setLayer(v);
      }}
      tabs={[
        { value: 'face', label: '頭像', content: <FaceTab own={own} /> },
        { value: 'ring', label: '外框', content: <RingTab own={own} /> },
      ]}
      views={views}
      view={current}
      onView={setView}
      below={
        face
          ? `${d.size} × ${d.size} px，${d.shape === 'round' ? '四個角是透明的' : '正方形'}。`
          : '裡面的人是示範，不會匯出；放進你的頭像就會換掉。'
      }
      strip={
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3">
          {face && (
            <div className="flex items-center gap-2 text-sm text-muted">
              <span className="shrink-0">拖曳移動</span>
              <Segmented<Layer>
                aria-label="拖曳移動"
                value={active}
                onValueChange={setLayer}
                options={LAYERS}
              />
            </div>
          )}
          <div className="flex items-center gap-3 text-sm text-muted">
            <span className="shrink-0">縮小看</span>
            {SMALL.map((px) => (
              <span key={px} className="shrink-0" style={{ width: px, height: px }}>
                <Shot picture={shown} px={px * 2} className="block size-full" />
              </span>
            ))}
          </div>
        </div>
      }
      options={
        <>
          <F.Text label="檔名" maxLength={30} testId="ring-name" {...F.on('name')} />
          <F.Seg
            label="形狀"
            {...F.on('shape')}
            options={[
              { value: 'round', label: '圓形' },
              { value: 'square', label: '正方形' },
            ]}
          />
          <F.Pick<string>
            label="圖片尺寸"
            get={(v) => String(v.size)}
            set={(v, s) => {
              v.size = Number(s);
            }}
            options={SIZES.map((s) => ({ value: String(s), label: `${s} × ${s} px` }))}
          />
        </>
      }
      bundle={
        many
          ? {
              label: `${d.faces.length} 張頭像都套上（ZIP）`,
              pictures: () =>
                d.faces.map((f, i) => {
                  const b = bitmaps.get(f.image.id);
                  const base = f.image.name.replace(/\.[^.]+$/, '') || '頭像';
                  return {
                    name: `${String(i + 1).padStart(2, '0')}-${base}`,
                    picture: iconPicture(
                      d,
                      own,
                      b ? { source: b, width: b.width, height: b.height } : null,
                      f.place,
                    ),
                  };
                }),
            }
          : undefined
      }
    />
  );
}
