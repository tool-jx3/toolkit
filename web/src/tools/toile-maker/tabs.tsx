/** 左邊的設定分頁 */
import { Dices, Images, Plus, Shuffle, Trash2 } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import type { ArtKind } from '@/core/artlib/gallery';
import { artLabel } from '@/core/artlib/sources';
import { drawPicture } from '@/core/vector';
import { Button, Chips, cn, Dialog, Field, Section, Tabs, ThumbChoice } from '@/ui';
import { ArtGallery, ArtThumb } from '@/ui/ArtGallery';
import { DocImage } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { type Ctx, rgb } from './draw/base';
import { drawStar, metalFill, shade } from './draw/stars';
import {
  addItem,
  applyInks,
  applyPreset,
  assets,
  EDGES,
  FABRICS,
  FADES,
  FONTS,
  INKS,
  type Item,
  inksOf,
  LAYOUTS,
  MAX_ITEMS,
  MAX_OWN,
  MAX_SIDE,
  METAL_IDS,
  METALS,
  MIN_SIDE,
  PALETTE_IDS,
  PALETTES,
  type PaletteId,
  PRESETS,
  presetOf,
  restar,
  SIZE_IDS,
  SIZES,
  STAR_MODES,
  STAR_SHAPE_IDS,
  STAR_SHAPES,
  type StarShape,
  shuffle,
  type ToileDoc,
  tool,
  UNDERS,
  VINES,
} from './model';
import {
  isOwn,
  PART_SET_IDS,
  PART_SETS,
  type PartSetId,
  partSet,
  partSetOf,
  sorted,
} from './parts';

const F = createDocFields(tool);
const opts = <V extends string>(m: Record<V, string>) =>
  (Object.keys(m) as V[]).map((value) => ({ value, label: m[value] }));
const LAYOUT_OPTIONS = opts(LAYOUTS);
const VINE_OPTIONS = opts(VINES);
const UNDER_OPTIONS = opts(UNDERS);
const FABRIC_OPTIONS = opts(FABRICS);
const FADE_OPTIONS = opts(FADES);
const EDGE_OPTIONS = opts(EDGES);
const MODE_OPTIONS = opts(STAR_MODES);
const thumbs = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

/** 一格一張圖的按鈕 */
function PresetGrid() {
  const now = tool.use(presetOf);
  return (
    // biome-ignore lint/a11y/useSemanticElements: 一組相關的按鈕，不是表單分組
    <div
      role="group"
      aria-label="範本"
      className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2"
    >
      {PRESETS.map((p) => (
        <button
          key={p.id}
          type="button"
          aria-pressed={p.id === now}
          onClick={() => tool.edit((d) => applyPreset(d, p.id))}
          className={cn(
            'focus-visible:focus-ring flex min-w-0 flex-col overflow-hidden rounded-md border bg-surface-2 text-left hover:border-accent',
            p.id === now ? 'border-accent ring-1 ring-accent' : 'border-border',
          )}
        >
          <img
            src={thumbs[`./thumbs/${p.id}.webp`]}
            alt=""
            width={180}
            height={300}
            loading="lazy"
            className="block h-auto w-full bg-surface-3"
          />
          <span className="truncate px-1.5 py-1 text-xs">{p.name}</span>
        </button>
      ))}
    </div>
  );
}
export function PresetTab() {
  const custom = tool.use((d) => d.size === 'custom');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="範本" persistKey="toile:preset">
        <PresetGrid />
        <Button icon={<Dices />} data-testid="toile-shuffle" onClick={() => tool.edit(shuffle)}>
          隨機配一套
        </Button>
      </Section>
      <Section title="尺寸" persistKey="toile:size">
        <F.Pick<ToileDoc['size']>
          label="圖片尺寸"
          hint="匯出 2 倍時的大小。"
          testId="toile-size"
          {...F.on('size')}
          options={[
            ...SIZE_IDS.map((value) => ({
              value,
              label: `${SIZES[value][0]}（${SIZES[value][1] * 2} × ${SIZES[value][2] * 2}）`,
            })),
            { value: 'custom' as const, label: '自訂' },
          ]}
        />
        {custom && (
          <>
            <F.Num
              label="寬"
              hint="匯出 1 倍時的大小。"
              min={MIN_SIDE}
              max={MAX_SIDE}
              unit="px"
              {...F.on('width')}
            />
            <F.Num label="高" min={MIN_SIDE} max={MAX_SIDE} unit="px" {...F.on('height')} />
          </>
        )}
      </Section>
      <Section title="檔名" persistKey="toile:name" defaultOpen={false}>
        <F.Text label="檔名" maxLength={30} testId="toile-name" {...F.on('name')} />
      </Section>
    </div>
  );
}

/* ---------- 花紋 ---------- */
const toggle = (d: ToileDoc, id: string): void => {
  d.parts = sorted(d.parts.includes(id) ? d.parts.filter((v) => v !== id) : [...d.parts, id]);
};
function PartsPicker() {
  const parts = tool.use((d) => d.parts);
  const [open, setOpen] = useState(false);
  const chosen = parts.filter((id) => !isOwn(id));
  const now = partSetOf(parts);
  return (
    <>
      <F.Pick<PartSetId | 'custom'>
        label="題材"
        get={(d) => partSetOf(d.parts)}
        set={(d, v) => {
          if (v !== 'custom') d.parts = [...partSet(v), ...d.parts.filter(isOwn)];
        }}
        options={[
          ...PART_SET_IDS.map((value) => ({ value, label: PART_SETS[value][0] })),
          ...(now === 'custom' ? [{ value: 'custom' as const, label: '自己挑的' }] : []),
        ]}
      />
      <Field label={`畫進去的圖（${chosen.length} 張）`} hint="點一下拿掉。">
        {/* biome-ignore lint/a11y/useSemanticElements: 一組相關的按鈕，不是表單分組 */}
        <div
          role="group"
          aria-label="畫進去的圖"
          data-testid="toile-parts"
          className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5"
        >
          {chosen.map((id) => (
            <button
              key={id}
              type="button"
              aria-label={`拿掉${artLabel(id)}`}
              title={artLabel(id)}
              onClick={() => tool.edit((d) => toggle(d, id))}
              className="focus-visible:focus-ring overflow-hidden rounded-md border border-border hover:border-danger"
            >
              <ArtThumb art={id} />
            </button>
          ))}
        </div>
      </Field>
      <Button icon={<Images />} onClick={() => setOpen(true)}>
        從版畫裡挑
      </Button>
      <Dialog
        title="挑花紋裡的圖"
        description="可以挑好幾張。風景、畫框、花束、奇獸當主圖，動物和鳥排在中間，枝葉把空位塞滿。"
        open={open}
        onOpenChange={setOpen}
        size="xl"
      >
        <ArtGallery kind="print" now={parts} onPick={(id) => tool.edit((d) => toggle(d, id))} />
      </Dialog>
    </>
  );
}
function OwnImages() {
  const own = tool.use((d) => d.own);
  const parts = tool.use((d) => d.parts);
  return (
    <>
      {own.length < MAX_OWN && (
        <DocImage
          cutout
          assets={assets}
          value={null}
          maxSide={1600}
          library="item"
          label="拖放或貼上立繪、照片"
          onChange={(v) => {
            if (!v) return;
            tool.edit((d) => {
              if (!d.own.some((q) => q.id === v.id)) d.own.push(v);
              d.parts = sorted([...new Set([...d.parts, `own:${v.id}`])]);
            });
          }}
        />
      )}
      {own.map((v) => {
        const id = `own:${v.id}`;
        return (
          <div key={v.id} className="flex min-w-0 items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{v.name || '自己的圖'}</span>
            <Button size="sm" onClick={() => tool.edit((d) => toggle(d, id))}>
              {parts.includes(id) ? '先不畫' : '畫進去'}
            </Button>
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.own = d.own.filter((q) => q.id !== v.id);
                  d.parts = d.parts.filter((q) => q !== id);
                })
              }
            >
              刪掉
            </Button>
          </div>
        );
      })}
      {own.length > 0 && (
        <F.Slide
          label="刻線的濃淡"
          hint="調大線比較粗，調小留白比較多。"
          min={0}
          max={100}
          unit="%"
          {...F.on('ownTone')}
        />
      )}
    </>
  );
}
export function PatternTab() {
  const layout = tool.use((d) => d.layout);
  if (layout === 'none')
    return (
      <Section title="排法" persistKey="toile:layout">
        <F.Pick label="排法" testId="toile-layout" {...F.on('layout')} options={LAYOUT_OPTIONS} />
      </Section>
    );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="排法" persistKey="toile:layout">
        <F.Pick label="排法" testId="toile-layout" {...F.on('layout')} options={LAYOUT_OPTIONS} />
        <F.Slide label="花紋的大小" min={40} max={220} step={5} unit="%" {...F.on('scale')} />
        <F.Slide
          label="密度"
          hint="0 只留主圖，越大空位塞得越滿。"
          min={0}
          max={100}
          unit="%"
          {...F.on('density')}
        />
        <Button
          icon={<Shuffle />}
          data-testid="toile-reseed"
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種排列
        </Button>
        <F.Slide label="花紋左右移" min={-50} max={50} unit="%" {...F.on('offX')} />
        <F.Slide label="花紋上下移" min={-50} max={50} unit="%" {...F.on('offY')} />
      </Section>
      <Section title="畫什麼" persistKey="toile:parts">
        <PartsPicker />
      </Section>
      <Section title="自己的圖" persistKey="toile:own" defaultOpen={false}>
        <p className="m-0 text-sm text-muted">
          會變成刻線，和其他的圖印在同一塊布上。去背的圖效果最好。
        </p>
        <OwnImages />
      </Section>
      <Section title="藤蔓與細紋" persistKey="toile:vine">
        <F.Pick label="藤蔓" testId="toile-vine" {...F.on('vine')} options={VINE_OPTIONS} />
        <F.Pick label="底下的細紋" {...F.on('under')} options={UNDER_OPTIONS} />
      </Section>
    </div>
  );
}

/* ---------- 底與顏色 ---------- */
export function GroundTab() {
  const pattern = tool.use((d) => d.layout !== 'none');
  const twoInk = tool.use((d) => d.twoInk);
  const fabric = tool.use((d) => d.fabric);
  const fade = tool.use((d) => d.fade);
  const now = tool.use(inksOf);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="顏色" persistKey="toile:color">
        <F.Pick<string>
          label="現成的配色"
          testId="toile-inks"
          get={inksOf}
          set={applyInks}
          options={[
            ...INKS.map(([name]) => ({ value: name, label: name })),
            ...(now === 'custom' ? [{ value: 'custom', label: '自訂' }] : []),
          ]}
        />
        <F.Color label="底色" {...F.on('paper')} />
        <F.Color label="底色的深淺" hint="混在底色裡，一塊一塊的。" {...F.on('paper2')} />
        <F.Slide label="深淺的程度" min={0} max={100} unit="%" {...F.on('cloud')} />
        {pattern && (
          <>
            <F.Color label="花紋的墨色" {...F.on('ink')} />
            <F.Switch label="枝葉用另一個顏色" {...F.on('twoInk')} />
            {twoInk && <F.Color label="枝葉的墨色" {...F.on('ink2')} />}
            <F.Slide label="墨的濃淡" min={10} max={100} unit="%" {...F.on('strength')} />
            <F.Slide
              label="主圖後面提亮"
              hint="花紋太亂時，讓主圖浮出來。"
              min={0}
              max={100}
              unit="%"
              {...F.on('lift')}
            />
          </>
        )}
      </Section>
      <Section title="布料" persistKey="toile:fabric">
        <F.Pick label="質感" testId="toile-fabric" {...F.on('fabric')} options={FABRIC_OPTIONS} />
        {fabric !== 'none' && (
          <F.Slide label="質感的強弱" min={0} max={100} unit="%" {...F.on('grain')} />
        )}
        {pattern && <F.Slide label="磨損" min={0} max={100} unit="%" {...F.on('wear')} />}
      </Section>
      <Section title="邊與淡出" persistKey="toile:edge">
        {pattern && (
          <>
            <F.Pick label="花紋淡掉" {...F.on('fade')} options={FADE_OPTIONS} />
            {fade !== 'none' && (
              <F.Slide label="淡掉多少" min={0} max={100} unit="%" {...F.on('fadeAmount')} />
            )}
          </>
        )}
        <F.Slide label="四周變暗" min={0} max={100} unit="%" {...F.on('vignette')} />
        <F.Pick
          label="畫面的邊"
          hint="顏色跟著星星的金屬。"
          {...F.on('edge')}
          options={EDGE_OPTIONS}
        />
      </Section>
    </div>
  );
}

/* ---------- 主角 ---------- */
const THUMB = 72;
const PALETTE_OPTIONS = PALETTE_IDS.map((value) => ({ value, label: PALETTES[value][0] }));
function drawPalette(ctx: Ctx, id: PaletteId, ink: string, paper: string): void {
  const [, a, b] = PALETTES[id] as readonly [string, string?, string?];
  const colors =
    a && b
      ? [...a.split(' '), ...b.split(' ').reverse()]
      : id === 'pattern'
        ? [ink, paper]
        : ['#e8635a', '#f2b84b', '#7ec07a', '#5a92d8', '#a273c9'];
  const g = ctx.createLinearGradient(0, 0, THUMB, THUMB);
  colors.forEach((c, i) => {
    g.addColorStop(i / (colors.length - 1), `rgb(${rgb(c).join(',')})`);
  });
  drawPicture(ctx, { width: THUMB, height: THUMB, background: '#000000', items: [] }, 1);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, THUMB, THUMB);
}
const nameOf = (i: Item): string => (i.image ? i.image.name || '自己的圖' : artLabel(i.art));

function AddHero({ onAdded }: { onAdded: (id: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const full = tool.use((d) => d.items.length >= MAX_ITEMS);
  const add = (from: Parameters<typeof addItem>[1]) => {
    let id: string | null = null;
    tool.edit((d) => {
      /* 顏色先跟著現在的主角 */
      const palette = d.items.find((i) => !i.image)?.palette;
      id = addItem(d, from.image ? from : { palette, ...from });
    });
    onAdded(id);
    setOpen(false);
  };
  const gallery = (kind: ArtKind) => (
    <ArtGallery kind={kind} now="" onPick={(art) => add({ art })} />
  );
  return (
    <>
      <Button icon={<Plus />} disabled={full} data-testid="toile-add" onClick={() => setOpen(true)}>
        {full ? `最多 ${MAX_ITEMS} 個` : '加一個主角'}
      </Button>
      <Dialog title="加一個主角" open={open} onOpenChange={setOpen} size="xl">
        <Tabs<ArtKind | 'upload'>
          aria-label="圖片來源"
          defaultValue="print"
          items={[
            { value: 'print', label: '古典版畫', content: gallery('print') },
            { value: 'item', label: '去背物品', content: gallery('item') },
            {
              value: 'upload',
              label: '上傳',
              content: (
                <DocImage
                  cutout
                  assets={assets}
                  value={null}
                  maxSide={2400}
                  library="cut"
                  label="拖放或貼上去背的立繪"
                  onChange={(image) => image && add({ image })}
                />
              ),
            },
          ]}
        />
      </Dialog>
    </>
  );
}
export function HeroTab({
  sel,
  onSel,
}: {
  sel: string | null;
  onSel: (id: string | null) => void;
}) {
  const items = tool.use((d) => d.items);
  const ink = tool.use((d) => d.ink);
  const paper = tool.use((d) => d.paper);
  const index = Math.max(
    0,
    items.findIndex((i) => i.id === sel),
  );
  const item = items[index];
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: PaletteId) => drawPalette(ctx, id, ink, paper),
    [ink, paper],
  );
  const of = <K extends keyof Item>(key: K) => ({
    get: (d: ToileDoc): Item[K] => (d.items[index] ?? items[index]!)[key],
    set: (d: ToileDoc, v: Item[K]) => {
      const i = d.items[index];
      if (i) i[key] = v;
    },
  });
  const move = (by: number) =>
    tool.edit((d) => {
      const [i] = d.items.splice(index, 1);
      if (i) d.items.splice(index + by, 0, i);
    });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="上面的圖" persistKey="toile:heroes">
        {items.length ? (
          <Chips
            aria-label="上面的圖"
            value={item?.id}
            onPick={onSel}
            items={items.map((i, n) => ({ value: i.id, label: `${n + 1}　${nameOf(i)}` }))}
          />
        ) : (
          <p className="m-0 text-sm text-muted">還沒有。加一張版畫，或放自己的立繪。</p>
        )}
        <AddHero onAdded={onSel} />
      </Section>
      {item && (
        <Section title={nameOf(item)} persistKey="toile:hero">
          <Field label="顏色">
            <ThumbChoice
              aria-label="主角的顏色"
              options={PALETTE_OPTIONS}
              value={item.palette}
              onValueChange={(v) =>
                tool.edit((d) => {
                  const i = d.items[index];
                  if (i) i.palette = v;
                })
              }
              draw={draw}
              thumbWidth={THUMB}
              thumbHeight={THUMB}
              minItemWidth={64}
            />
          </Field>
          <F.Slide label="亮片" min={0} max={100} unit="%" {...of('glitter')} />
          <F.Slide label="大小" min={4} max={300} unit="%" {...of('size')} />
          <F.Slide label="轉幾度" min={-180} max={180} unit="°" {...of('angle')} />
          <F.Slide label="左右" min={-200} max={1200} {...of('x')} />
          <F.Slide label="上下" min={-200} max={1200} {...of('y')} />
          <F.Switch label="左右翻過去" {...of('flip')} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={index === 0} onClick={() => move(-1)}>
              往後一層
            </Button>
            <Button size="sm" disabled={index === items.length - 1} onClick={() => move(1)}>
              往前一層
            </Button>
            <Button
              size="sm"
              disabled={items.length >= MAX_ITEMS}
              onClick={() => {
                let id: string | null = null;
                tool.edit((d) => {
                  id = addItem(d, { art: item.art, palette: item.palette });
                  const copy = d.items.at(-1);
                  if (id && copy)
                    Object.assign(copy, {
                      ...item,
                      id,
                      x: Math.min(1000, item.x + 60),
                      y: Math.min(1000, item.y + 40),
                    });
                });
                onSel(id);
              }}
            >
              再放一個
            </Button>
            <Button
              size="sm"
              icon={<Trash2 />}
              onClick={() => {
                tool.edit((d) => {
                  d.items = d.items.filter((i) => i.id !== item.id);
                });
                onSel(null);
              }}
            >
              拿掉
            </Button>
          </div>
        </Section>
      )}
      <Section title="影子" persistKey="toile:shadow" defaultOpen={false}>
        <F.Slide
          label="影子的深淺"
          hint="主角、星星、文字一起。"
          min={0}
          max={100}
          unit="%"
          {...F.on('shadow')}
        />
      </Section>
    </div>
  );
}

/* ---------- 星星與文字 ---------- */
const STAR_OPTIONS = STAR_SHAPE_IDS.map((value) => ({ value, label: STAR_SHAPES[value] }));
type StarKey = 'starMode' | 'starCount' | 'starSize';
export function StarTab({
  star,
  onStar,
}: {
  star: number | null;
  onStar: (i: number | null) => void;
}) {
  const shapes = tool.use((d) => d.starShapes);
  const metal = tool.use((d) => d.metal);
  const stars = tool.use((d) => d.stars);
  const text = tool.use((d) => d.text);
  const now = star === null ? undefined : stars[star];
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: StarShape) => {
      drawPicture(ctx, { width: 96, height: 96, background: '#4b5145', items: [] }, 1);
      ctx.translate(48, 48);
      drawStar(ctx, id, id === 'bead' ? 22 : 40, metal);
    },
    [metal],
  );
  const drawMetal = useCallback((ctx: CanvasRenderingContext2D, id: keyof typeof METALS) => {
    ctx.fillStyle = shade(METALS[id].slice(1), 0.1);
    ctx.fillRect(0, 0, 72, 72);
    ctx.translate(36, 36);
    ctx.fillStyle = metalFill(ctx, id, 40);
    ctx.fillRect(-36, -36, 72, 72);
  }, []);
  const metals = useMemo(() => METAL_IDS.map((value) => ({ value, label: METALS[value][0] })), []);
  /* 改了撒法就重撒一次 */
  const auto = <K extends StarKey>(key: K) => ({
    get: (d: ToileDoc): ToileDoc[K] => d[key],
    set: (d: ToileDoc, v: ToileDoc[K]) => {
      d[key] = v;
      restar(d);
      onStar(null);
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="星星" persistKey="toile:stars">
        <Field label="金屬" hint="星星、文字、畫面的邊一起換。">
          <ThumbChoice
            aria-label="金屬"
            options={metals}
            value={metal}
            onValueChange={(v) => tool.edit((d) => void Object.assign(d, { metal: v }))}
            draw={drawMetal}
            thumbWidth={72}
            thumbHeight={72}
            minItemWidth={64}
          />
        </Field>
        <Field label="形狀" hint="可以選好幾種，輪流用。">
          <ThumbToggles
            aria-label="星星的形狀"
            options={STAR_OPTIONS}
            values={shapes}
            onToggle={(v) =>
              tool.edit((d) => {
                d.starShapes = STAR_SHAPE_IDS.filter((q) =>
                  q === v ? !d.starShapes.includes(q) : d.starShapes.includes(q),
                );
                restar(d);
                onStar(null);
              })
            }
            draw={draw}
            size={96}
            minItemWidth={64}
          />
        </Field>
        <F.Pick
          label="怎麼放"
          testId="toile-star-mode"
          {...auto('starMode')}
          options={MODE_OPTIONS}
        />
        <F.Slide label="幾顆" min={0} max={40} {...auto('starCount')} />
        <F.Slide label="星星的大小" min={30} max={250} step={5} unit="%" {...auto('starSize')} />
        <Button
          icon={<Shuffle />}
          data-testid="toile-restar"
          onClick={() => {
            tool.edit((d) => {
              d.starSeed = (d.starSeed % 99999) + 1;
              restar(d);
            });
            onStar(null);
          }}
        >
          重新撒
        </Button>
        <F.Switch label="星星放在主角前面" {...F.on('starsFront')} />
      </Section>
      {now && star !== null && (
        <Section title={`選中的星星（第 ${star + 1} 顆）`} persistKey="toile:star">
          <F.Pick<StarShape>
            label="形狀"
            get={(d) => d.stars[star]?.shape ?? 'eight'}
            set={(d, v) => {
              const s = d.stars[star];
              if (s) s.shape = v;
            }}
            options={STAR_OPTIONS}
          />
          <F.Slide
            label="大小"
            min={2}
            max={60}
            get={(d) => d.stars[star]?.size ?? 10}
            set={(d, v) => {
              const s = d.stars[star];
              if (s) s.size = v;
            }}
          />
          <F.Slide
            label="轉幾度"
            min={-180}
            max={180}
            unit="°"
            get={(d) => d.stars[star]?.angle ?? 0}
            set={(d, v) => {
              const s = d.stars[star];
              if (s) s.angle = v;
            }}
          />
          <Button
            size="sm"
            icon={<Trash2 />}
            onClick={() => {
              tool.edit((d) => void d.stars.splice(star, 1));
              onStar(null);
            }}
          >
            拿掉這一顆
          </Button>
        </Section>
      )}
      <Section title="文字" persistKey="toile:text">
        <F.Text label="寫什麼" rows={2} maxLength={60} testId="toile-text" {...F.on('text')} />
        {text.trim() && (
          <>
            <F.Seg
              label="字型"
              columns={3}
              {...F.on('font')}
              options={(Object.keys(FONTS) as ToileDoc['font'][]).map((value) => ({
                value,
                label: FONTS[value][0],
              }))}
            />
            <F.Slide label="字的大小" min={20} max={300} unit="px" {...F.on('textSize')} />
            <F.Slide label="左右" min={0} max={1000} {...F.on('textX')} />
            <F.Slide label="上下" min={0} max={1000} {...F.on('textY')} />
          </>
        )}
      </Section>
    </div>
  );
}
