/** 彩繪玻璃：切成一片片的窗、圖案與光。規格：docs/refactor/specs/stained-glass.md */
import { Dices, X } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useAssetImage } from '@/core/assets';
import { drawPicture } from '@/core/vector';
import { polygon } from '@/core/vector/kit';
import {
  Button,
  ColorField,
  Field,
  IconButton,
  Section,
  Segmented,
  TemplateGallery,
  ThumbChoice,
} from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { GestureScope } from '@/ui/GestureScope';
import { PictureToolShell, type PictureView } from '@/ui/PictureToolShell';
import { cacheOf, glassClip, glassPicture, roomPicture, type Sampler, samplerOf } from './draw';
import { LAYOUTS, type LayoutId, type Pt, tileAt, WINDOWS, type WindowId } from './geometry';
import {
  applyPalette,
  applyScene,
  assets,
  type GlassDoc,
  imageIds,
  initialDoc,
  LEADS,
  MAX_COLORS,
  MEDALS,
  PALETTE_IDS,
  PALETTES,
  ROOMS,
  SCENES,
  setWindow,
  TEXTURES,
  tool,
} from './model';
import {
  LAYOUT_LABEL,
  LEAD_LABEL,
  MEDAL_LABEL,
  ROOM_LABEL,
  S,
  TEXTURE_LABEL,
  WINDOW_LABEL,
} from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const BOX = { w: 120, h: 132 };

function paintThumb(ctx: CanvasRenderingContext2D, key: string, patch: () => GlassDoc) {
  let c = thumbs.get(key);
  if (!c) {
    const d = { ...patch(), clear: true };
    const k = Math.min(BOX.w / d.width, BOX.h / d.height) * 2 * 0.94;
    c = document.createElement('canvas');
    c.width = Math.round(d.width * k);
    c.height = Math.round(d.height * k);
    drawPicture(c.getContext('2d')!, glassPicture(d, null), k);
    if (thumbs.size > 80) thumbs.clear();
    thumbs.set(key, c);
  }
  ctx.fillStyle = '#26232c';
  ctx.fillRect(0, 0, BOX.w, BOX.h);
  ctx.drawImage(
    c,
    (BOX.w - c.width / 2) / 2,
    (BOX.h - c.height / 2) / 2,
    c.width / 2,
    c.height / 2,
  );
}
const thumbs = new Map<string, HTMLCanvasElement>();
function Thumb({ id, make }: { id: string; make: () => GlassDoc }) {
  const [el, setEl] = useState<HTMLCanvasElement | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 同一個 id 的內容不會變
  useEffect(() => {
    const ctx = el?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    paintThumb(ctx, id, make);
  }, [el, id]);
  return (
    <canvas
      ref={setEl}
      width={BOX.w * 2}
      height={BOX.h * 2}
      className="block size-full object-contain"
    />
  );
}
const TEMPLATES = SCENES.map((s) => ({
  id: s.id,
  name: s.name,
  data: s,
  thumbnail: (
    <Thumb
      id={`scene-${s.id}`}
      make={() => {
        const d = initialDoc();
        applyScene(d, s);
        return d;
      }}
    />
  ),
}));
/** 換了形狀或切法，單獨換的顏色對不上，清掉 */
const reshape =
  <K extends keyof GlassDoc>(k: K) =>
  (d: GlassDoc, v: GlassDoc[K]) => {
    d[k] = v;
    d.paint = {};
  };
const shaped = <K extends keyof GlassDoc>(k: K) => ({
  get: (d: GlassDoc) => d[k],
  set: reshape(k),
});

function ShapeTab() {
  const window = tool.use((d) => d.window);
  const layout = tool.use((d) => d.layout);
  const band = tool.use((d) => d.band);
  const image = tool.use((d) => d.image);
  const colors = tool.use((d) => d.colors.join());
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="情境" persistKey="stained-glass:scene">
        <TemplateGallery
          templates={TEMPLATES}
          size="sm"
          confirm={false}
          aria-label="情境"
          onApply={(t) => tool.edit((d) => applyScene(d, t.data))}
        />
      </Section>
      <Section title="窗戶" persistKey="stained-glass:window">
        <Field label="形狀">
          <ThumbChoice
            aria-label="形狀"
            value={window}
            onValueChange={(v: WindowId) => tool.edit((d) => setWindow(d, v))}
            options={WINDOWS.map((value) => ({ value, label: WINDOW_LABEL[value] }))}
            thumbWidth={BOX.w}
            thumbHeight={BOX.h}
            minItemWidth={76}
            draw={(ctx, v) =>
              paintThumb(ctx, `window-${v}`, () => {
                const d = initialDoc();
                setWindow(d, v);
                return { ...d, layout: 'mosaic', pieces: 40, flow: 'random' };
              })
            }
          />
        </Field>
        <F.Num label="寬" min={300} max={2400} unit="px" {...shaped('width')} />
        <F.Num label="高" min={300} max={2400} unit="px" {...shaped('height')} />
        <F.Slide label="外圈的寬度" min={0} max={100} unit="%" {...shaped('band')} />
        {band > 0 && (
          <>
            <F.Color
              label="外圈的顏色"
              get={(d) => d.bandColors[0]}
              set={(d, v) => {
                d.bandColors[0] = v;
              }}
            />
            <F.Color
              label="外圈的間隔色"
              get={(d) => d.bandColors[1]}
              set={(d, v) => {
                d.bandColors[1] = v;
              }}
            />
          </>
        )}
      </Section>
      <Section title="切法" persistKey="stained-glass:layout">
        <Field label="怎麼切">
          <ThumbChoice
            aria-label="怎麼切"
            value={layout}
            onValueChange={(v: LayoutId) => tool.edit((d) => reshape('layout')(d, v))}
            options={LAYOUTS.map((value) => ({ value, label: LAYOUT_LABEL[value] }))}
            thumbWidth={BOX.w}
            thumbHeight={BOX.h}
            minItemWidth={76}
            draw={(ctx, v) =>
              paintThumb(ctx, `layout-${v}-${colors}`, () => ({
                ...initialDoc(),
                window: 'rect',
                width: 900,
                height: 990,
                colors: colors.split(','),
                layout: v,
                band: 0,
                pieces: v === 'picture' ? 160 : 60,
                petals: 10,
                rings: 3,
              }))
            }
          />
        </Field>
        {layout === 'picture' && (
          <Field label="圖片">
            <DocImage
              library="photo"
              assets={assets}
              value={image}
              onChange={(v) =>
                tool.edit((d) => {
                  d.image = v;
                })
              }
            />
          </Field>
        )}
        <F.Slide label="大約幾片" min={10} max={600} {...shaped('pieces')} />
        {(layout === 'rose' || layout === 'rays') && (
          <F.Slide
            label={layout === 'rose' ? '幾瓣' : '幾道光'}
            min={4}
            max={32}
            {...shaped('petals')}
          />
        )}
        {layout === 'rose' && <F.Slide label="幾圈" min={1} max={7} {...shaped('rings')} />}
        {(layout === 'mosaic' || layout === 'shard' || layout === 'picture') && (
          <F.Slide label="大小整齊" min={0} max={100} unit="%" {...shaped('even')} />
        )}
        <Button
          onClick={() =>
            tool.edit((d) => reshape('seed')(d, 1 + Math.floor(Math.random() * 99_999)))
          }
          data-testid="glass-reseed"
        >
          <Dices className="size-4" aria-hidden="true" />
          換一種切法
        </Button>
      </Section>
    </div>
  );
}
function Colors() {
  const colors = tool.use((d) => d.colors);
  return (
    <>
      {colors.map((c, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 顏色可以重複，位置就是它的身分
        <Field key={i} label={`玻璃 ${i + 1}`}>
          <div className="flex min-w-0 items-center gap-2">
            <div className="min-w-0 flex-1">
              <GestureScope gesture={tool.gesture}>
                <ColorField
                  value={c}
                  onChange={(v) =>
                    tool.edit((d) => {
                      d.colors[i] = v;
                    })
                  }
                />
              </GestureScope>
            </div>
            {colors.length > 1 && (
              <IconButton
                label={`拿掉玻璃 ${i + 1}`}
                icon={<X className="size-4" aria-hidden="true" />}
                onClick={() =>
                  tool.edit((d) => {
                    d.colors.splice(i, 1);
                  })
                }
              />
            )}
          </div>
        </Field>
      ))}
      {colors.length < MAX_COLORS && (
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.colors.push('#ffffff');
            })
          }
        >
          加一個顏色
        </Button>
      )}
    </>
  );
}
function ColorTab({
  picked,
  current,
  onPicked,
}: {
  picked: number;
  current: string;
  onPicked: (i: number) => void;
}) {
  const painted = tool.use((d) => Object.keys(d.paint).length);
  const own = tool.use((d) => String(picked) in d.paint);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="單獨換一片" persistKey="stained-glass:one">
        {picked < 0 ? (
          <p className="m-0 text-sm text-muted">在預覽上點一片玻璃，就能只換那一片的顏色。</p>
        ) : (
          <>
            <Field label="選到的這一片">
              <GestureScope gesture={tool.gesture}>
                <ColorField
                  value={current}
                  onChange={(v) =>
                    tool.edit((d) => {
                      d.paint[String(picked)] = v;
                    })
                  }
                />
              </GestureScope>
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={!own}
                onClick={() =>
                  tool.edit((d) => {
                    delete d.paint[String(picked)];
                  })
                }
              >
                回到原本的顏色
              </Button>
              <Button onClick={() => onPicked(-1)}>不選了</Button>
            </div>
          </>
        )}
        {painted > 0 && (
          <Button
            onClick={() =>
              tool.edit((d) => {
                d.paint = {};
              })
            }
          >
            清掉全部單獨換的（{painted} 片）
          </Button>
        )}
      </Section>
      <Section title="配色" persistKey="stained-glass:palette">
        <Field label="現成的配色">
          <div className="flex flex-wrap gap-2">
            {PALETTE_IDS.map((id) => (
              <Button key={id} size="sm" onClick={() => tool.edit((d) => applyPalette(d, id))}>
                <span
                  className="flex overflow-hidden rounded-sm border border-border"
                  aria-hidden="true"
                >
                  {PALETTES[id].colors.map((c) => (
                    <span key={c} className="block h-3 w-2" style={{ background: c }} />
                  ))}
                </span>
                {PALETTES[id].name}
              </Button>
            ))}
          </div>
        </Field>
        <Colors />
        <F.Seg
          label="怎麼分配"
          {...F.on('flow')}
          options={[
            { value: 'order', label: '照圖樣' },
            { value: 'random', label: '打散' },
          ]}
        />
        <F.Slide label="深淺不一" min={0} max={100} unit="%" {...F.on('vary')} />
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.mixSeed = 1 + Math.floor(Math.random() * 99_999);
            })
          }
        >
          <Dices className="size-4" aria-hidden="true" />
          換一種分配
        </Button>
      </Section>
    </div>
  );
}
function DetailTab() {
  const emblem = tool.use((d) => d.emblem);
  const medal = tool.use((d) => d.medal);
  const text = tool.use((d) => d.text);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="圖案與題字" persistKey="stained-glass:emblem">
        <Field label="中間的圖案">
          <EmblemPicker
            value={emblem}
            none="沒有"
            onChange={(v) =>
              tool.edit((d) => {
                d.emblem = v;
              })
            }
          />
        </Field>
        {emblem && (
          <>
            <F.Color label="圖案的顏色" {...F.on('emblemColor')} />
            <F.Pick
              label="圖案的底"
              {...F.on('medal')}
              options={MEDALS.map((value) => ({ value, label: MEDAL_LABEL[value] }))}
            />
            {medal !== 'none' && <F.Color label="底的顏色" {...F.on('medalColor')} />}
            <F.Slide label="圖案大小" min={30} max={250} unit="%" {...F.on('emblemSize')} />
            <F.Slide label="上下位置" min={-100} max={100} unit="%" {...F.on('emblemY')} />
          </>
        )}
        <F.Text label="題字" maxLength={24} placeholder="例如：願光引導你" {...F.on('text')} />
        {text.trim() && <F.Color label="題字的顏色" {...F.on('textColor')} />}
      </Section>
      <Section title="鉛條與玻璃" persistKey="stained-glass:lead">
        <F.Pick
          label="鉛條"
          {...F.on('lead')}
          options={LEADS.map((value) => ({ value, label: LEAD_LABEL[value] }))}
        />
        <F.Color label="鉛條的顏色" {...F.on('leadColor')} />
        <F.Slide label="鉛條粗細" min={20} max={300} unit="%" {...F.on('leadWidth')} />
        <F.Pick
          label="玻璃的質感"
          {...F.on('texture')}
          options={TEXTURES.map((value) => ({ value, label: TEXTURE_LABEL[value] }))}
        />
        <F.Slide label="破損" min={0} max={100} unit="%" {...F.on('broken')} />
        <F.Slide label="裂痕" min={0} max={100} unit="%" {...F.on('cracks')} />
      </Section>
      <Section title="光與牆" persistKey="stained-glass:light">
        <F.Slide label="後面的光" min={0} max={100} unit="%" {...F.on('light')} />
        <F.Slide label="光的左右" min={0} max={100} unit="%" {...F.on('lightX')} />
        <F.Slide label="光的上下" min={0} max={100} unit="%" {...F.on('lightY')} />
        <F.Pick
          label="牆壁"
          {...F.on('room')}
          options={ROOMS.map((value) => ({ value, label: ROOM_LABEL[value] }))}
        />
        <F.Switch label="背景透明" hint="只留下窗戶；「房間裡」不受影響。" {...F.on('clear')} />
      </Section>
    </div>
  );
}
function useSampler(d: GlassDoc): Sampler | null {
  const id = d.layout === 'picture' ? d.image?.id : undefined;
  const { bitmap } = useAssetImage(assets, id);
  return useMemo(() => {
    if (!bitmap) return null;
    /* 縮到很小：一片玻璃剛好是附近的平均色；照窗戶的比例裁滿 */
    const w = 48;
    const h = Math.max(8, Math.round((w * d.height) / d.width));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = 'high';
    const k = Math.max(w / bitmap.width, h / bitmap.height);
    ctx.drawImage(
      bitmap,
      (w - bitmap.width * k) / 2,
      (h - bitmap.height * k) / 2,
      bitmap.width * k,
      bitmap.height * k,
    );
    return samplerOf(ctx.getImageData(0, 0, w, h).data, w, h);
  }, [bitmap, d.width, d.height]);
}
export function App() {
  useAssetCleanup(tool, assets, imageIds);
  const d = useDeferredValue(tool.use((v) => v));
  const sample = useSampler(d);
  const [picked, setPicked] = useState(-1);
  const [tab, setTab] = useState('shape');
  const [moving, setMoving] = useState<'glass' | 'room'>('room');
  const cache = useMemo(() => cacheOf(d, sample), [d, sample]);
  const tile = cache.g.tiles[picked];
  const shape = `${d.window}-${d.layout}-${d.seed}-${d.pieces}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換了形狀，選到的那一片就不是同一片
  useEffect(() => setPicked(-1), [shape]);
  const clip = useMemo(() => glassClip(d, sample, moving === 'room'), [d, sample, moving]);
  const pick = useCallback(
    (p: Pt) => {
      const i = tileAt(cache.g, p);
      setPicked(i);
      if (i >= 0) setTab('color');
    },
    [cache],
  );
  const views = useMemo(
    (): PictureView[] => [
      {
        value: 'glass',
        label: '窗戶',
        picture: () => glassPicture(d, sample),
        overlay: (
          <svg
            viewBox={`0 0 ${d.width} ${d.height}`}
            className="absolute inset-0 size-full cursor-pointer"
            role="img"
            aria-label="點一片玻璃換顏色"
            data-testid="stained-glass-pick"
            onPointerDown={(e) => {
              const b = e.currentTarget.getBoundingClientRect();
              pick([
                ((e.clientX - b.left) / b.width) * d.width,
                ((e.clientY - b.top) / b.height) * d.height,
              ]);
            }}
          >
            {tile && (
              <path
                d={polygon(tile.pts)}
                fill="none"
                stroke="#ffffff"
                strokeWidth={cache.g.unit * 0.008}
                strokeDasharray={`${cache.g.unit * 0.02} ${cache.g.unit * 0.012}`}
              />
            )}
          </svg>
        ),
      },
      { value: 'room', label: '房間裡', picture: () => roomPicture(d, sample) },
    ],
    [d, sample, tile, cache, pick],
  );
  const count = cache.g.tiles.length;
  return (
    <PictureToolShell
      tool={tool}
      id="stained-glass"
      name={S.name}
      title={d.text}
      usage={S.usage}
      tab={tab}
      onTab={setTab}
      start="glass"
      tabs={[
        { value: 'shape', label: '窗與切法', content: <ShapeTab /> },
        {
          value: 'color',
          label: '顏色',
          content: (
            <ColorTab
              picked={picked}
              current={cache.colors[picked] ?? '#ffffff'}
              onPicked={setPicked}
            />
          ),
        },
        { value: 'detail', label: '圖案與光', content: <DetailTab /> },
      ]}
      views={views}
      motion={{ label: '光在移動', clip, fps: 15 }}
      below={`${count} 片玻璃`}
      strip={
        <Field label="會動的那一張">
          <Segmented
            aria-label="會動的那一張"
            value={moving}
            onValueChange={(v) => setMoving(v as 'glass' | 'room')}
            options={[
              { value: 'room', label: '房間裡' },
              { value: 'glass', label: '只有窗戶' },
            ]}
          />
        </Field>
      }
      files={files}
    />
  );
}
