/** 立體芭菲調製：一層一層疊、放配料、寫小紙條，存成圖片、圖卡、動畫或 3D 檔。規格：docs/refactor/specs/parfait-maker.md */
import { ClipboardCopy, Copy, Dices, PencilLine, Plus, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { copyText } from '@/core/files';
import { dominantColors } from '@/core/image';
import {
  Button,
  ColorField,
  cn,
  Field,
  FontPicker,
  ImageDrop,
  Notice,
  Section,
  Segmented,
  Tabs,
  TemplateGallery,
  type TemplateItem,
  TextArea,
  TextInput,
  useToast,
} from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { CUPS } from './cups';
import { DrawPad } from './DrawPad';
import { ExportArea } from './ExportArea';
import { LIGHT } from './light';
import {
  assets,
  BACKS,
  CARDS,
  type Cupful,
  imageIds,
  LAMPS,
  type Layer,
  layerColors,
  layerLabel,
  MATS_UNDER,
  MAX_LAYERS,
  MAX_SHELF,
  MAX_TOPS,
  makeLayer,
  makeTop,
  newId,
  type ParfaitDoc,
  RIMS,
  SHELVES,
  TABLES,
  type Top,
  tool,
  topLabel,
  toppingColors,
} from './model';
import { Preview, shownNow, useCard, useReady, useShelf } from './Preview';
import {
  BIT_COLOR,
  BIT_KINDS,
  BITS,
  type BitKind,
  FLAVORS,
  type FlavorId,
  flavorName,
  GROUPS,
  LAYER_KINDS,
  type LayerKind,
  layerBody,
  layerName,
  SPRINKLES,
  type SprinkleKind,
  SYRUPS,
  type SyrupKind,
  TOPPING_KINDS,
  type ToppingKind,
  toppingOf,
} from './pantry';
import {
  askText,
  fitting,
  fromCharacter,
  MOODS,
  type Mood,
  randomOrder,
  readAnswer,
  SAMPLE_TAGS,
  SAMPLES,
  type Sample,
} from './recipes';
import { getStage, patchView, plate, serve, type TabId, useView, viewNow } from './session';
import type { ParfaitStage } from './stage';
import {
  BACK_LABEL,
  CARD_LABEL,
  CUP_LABEL,
  LAMP_LABEL,
  MOOD_LABEL,
  RIM_LABEL,
  S,
  SHELF_LABEL,
  TABLE_LABEL,
  UNDER_LABEL,
} from './strings';

const F = createDocFields(tool);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const THUMBS = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});
const thumb = (name: string): string | undefined => THUMBS[`./thumbs/${name}.webp`];
const TEMPLATES: TemplateItem<Sample>[] = SAMPLES.map((s) => ({
  id: s.id,
  name: s.order.name,
  description: s.order.note?.replace(/\n/g, ''),
  tags: [s.tag],
  thumbnail: thumb(`s-${s.id}`),
  data: s,
}));
const FLAVOR_OPTIONS = FLAVORS.map((value) => ({ value, label: flavorName(value) }));

/** 有小圖的按鈕格 */
function TileGrid<V extends string>({
  label,
  items,
  value,
  onPick,
  columns = 'grid-cols-4',
  size = 'size-12',
}: {
  label: string;
  items: readonly { value: V; label: string; image?: string }[];
  value?: V | null;
  onPick: (v: V) => void;
  columns?: string;
  size?: string;
}) {
  return (
    <fieldset aria-label={label} className={cn('m-0 grid gap-1.5 border-0 p-0', columns)}>
      {items.map((i) => (
        <Button
          key={i.value}
          pressed={value === undefined ? undefined : value === i.value}
          className="h-auto min-w-0 flex-col gap-0.5 px-0.5 py-1 text-xs"
          wrap
          onClick={() => onPick(i.value)}
        >
          {i.image ? (
            <img src={i.image} alt="" className={cn('object-contain', size)} loading="lazy" />
          ) : null}
          <span className="max-w-full leading-tight">{i.label}</span>
        </Button>
      ))}
    </fieldset>
  );
}

/* ---------- 菜單 ---------- */

/** 圖裡最有顏色的兩個（太接近的不算） */
function twoColors(img: ImageBitmap): [string, string] | null {
  const k = Math.min(1, 240 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * k));
  canvas.height = Math.max(1, Math.round(img.height * k));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const list = dominantColors(ctx.getImageData(0, 0, canvas.width, canvas.height), 10).map((c) => {
    const rgb = [1, 3, 5].map((i) => Number.parseInt(c.color.slice(i, i + 2), 16));
    const [hi, lo] = [Math.max(...rgb), Math.min(...rgb)];
    return { hex: c.color, rgb, score: (hi - lo + 25) * (c.ratio + 0.06) };
  });
  list.sort((a, b) => b.score - a.score);
  const first = list[0];
  if (!first) return null;
  const far = list.find(
    (c) => Math.hypot(...c.rgb.map((v, i) => v - (first.rgb[i] as number))) > 70,
  );
  return [first.hex, (far ?? list[1] ?? first).hex];
}
function CharacterFields() {
  const { who, whoColor, whoColor2, mood } = useView((s) => s.data);
  const toast = useToast();
  return (
    <Section
      title="調一杯角色特調"
      description="顏色決定口味，感覺決定杯子和配料；每按一次都不一樣。"
      persistKey="parfait-maker:who"
    >
      <Field label="角色的名字">
        <TextInput
          value={who}
          maxLength={14}
          placeholder="可以不寫"
          onChange={(e) => patchView({ who: e.target.value })}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="主要的顏色">
          <ColorField value={whoColor} onChange={(v) => patchView({ whoColor: v })} />
        </Field>
        <Field label="第二個顏色">
          <ColorField value={whoColor2} onChange={(v) => patchView({ whoColor2: v })} />
        </Field>
      </div>
      <ImageDrop
        compact
        label="從立繪取兩個顏色"
        onImages={(list) => {
          const img = list[0];
          const two = img ? twoColors(img.bitmap) : null;
          if (two) patchView({ whoColor: two[0], whoColor2: two[1] });
          else toast({ title: '這張圖取不到顏色', tone: 'warning' });
        }}
      />
      <Field label="感覺">
        <Segmented<Mood>
          columns={3}
          value={mood as Mood}
          onValueChange={(v) => patchView({ mood: v })}
          options={opts(MOODS, MOOD_LABEL)}
        />
      </Field>
      <Button
        variant="primary"
        icon={<Sparkles />}
        onClick={() => {
          const v = viewNow();
          serve(
            fromCharacter({
              name: v.who.trim(),
              color: v.whoColor,
              color2: v.whoColor2,
              mood: v.mood as Mood,
            }),
          );
        }}
      >
        調一杯
      </Button>
    </Section>
  );
}
function AskFields() {
  const wish = useView((s) => s.data.wish);
  const [answer, setAnswer] = useState('');
  const [problems, setProblems] = useState<string[]>([]);
  const toast = useToast();
  return (
    <Section
      title="請聊天 AI 想配方"
      description="把提示詞貼給你平常用的聊天 AI，再把它的回覆貼回來。這裡不會連線到任何 AI。"
      persistKey="parfait-maker:ask"
      defaultOpen={false}
    >
      <Field label="想要的感覺">
        <TextArea
          rows={2}
          value={wish}
          maxLength={500}
          placeholder="例：背叛同伴的吸血鬼，表面優雅，最底下藏著後悔"
          onChange={(e) => patchView({ wish: e.target.value })}
        />
      </Field>
      <Button
        icon={<ClipboardCopy />}
        onClick={async () => {
          const ok = await copyText(askText(viewNow().wish));
          toast({ title: ok ? '已複製提示詞' : '沒辦法複製', tone: ok ? 'success' : 'danger' });
        }}
      >
        複製提示詞
      </Button>
      <Field label="AI 的回覆">
        <TextArea
          rows={4}
          value={answer}
          placeholder="整段貼上就好"
          data-testid="parfait-answer"
          onChange={(e) => setAnswer(e.target.value)}
        />
      </Field>
      <Button
        disabled={!answer.trim()}
        onClick={() => {
          const r = readAnswer(answer);
          setProblems(r.problems);
          if (!r.order) return;
          serve(r.order);
          toast({ title: `調好了「${r.order.name}」` });
        }}
      >
        照這份配方調
      </Button>
      {problems.length ? (
        <Notice tone="warning">
          {problems.map((p) => (
            <p key={p} className="m-0">
              {p}
            </p>
          ))}
        </Notice>
      ) : null}
    </Section>
  );
}
function MenuTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="菜單" fixed>
        <Button icon={<Dices />} onClick={() => serve(randomOrder())}>
          隨機一杯
        </Button>
        <TemplateGallery
          aria-label="菜單"
          size="sm"
          templates={TEMPLATES}
          tagOrder={SAMPLE_TAGS}
          confirm={false}
          onApply={(t) => serve(t.data.order)}
        />
      </Section>
      <CharacterFields />
      <AskFields />
    </div>
  );
}

/* ---------- 杯子與夾層 ---------- */

function LayersTab() {
  const layers = tool.use((d) => d.recipe.layers);
  const cup = tool.use((d) => d.recipe.cup);
  const tinted = tool.use((d) => d.recipe.tinted);
  const picked = useView((s) => s.data.layer);
  const i = pickedIndex(layers, picked);
  const l = layers[i];
  const bind = <K extends keyof Layer>(k: K) => ({
    get: (d: ParfaitDoc): Layer[K] => (d.recipe.layers[i] ?? (l as Layer))[k],
    set: (d: ParfaitDoc, v: Layer[K]) => {
      const x = d.recipe.layers[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="杯子" persistKey="parfait-maker:cup">
        <TileGrid
          label="杯子"
          items={CUPS.map((value) => ({
            value,
            label: CUP_LABEL[value],
            image: thumb(`cup-${value}`),
          }))}
          value={cup}
          size="h-14 w-12"
          onPick={(v) =>
            tool.edit((d) => {
              d.recipe.cup = v;
            })
          }
        />
        <F.Slide
          label="裝到多滿"
          min={20}
          max={100}
          unit="%"
          get={(d) => d.recipe.fill}
          set={(d, v) => {
            d.recipe.fill = v;
          }}
        />
        <F.Pick
          label="杯口"
          get={(d) => d.recipe.rim}
          set={(d, v) => {
            d.recipe.rim = v;
          }}
          options={opts(RIMS, RIM_LABEL)}
        />
        <F.Slide
          label="玻璃的顏色"
          min={0}
          max={100}
          unit="%"
          get={(d) => d.recipe.tinted}
          set={(d, v) => {
            d.recipe.tinted = v;
          }}
        />
        {tinted ? (
          <F.Color
            label="什麼顏色"
            get={(d) => d.recipe.tint}
            set={(d, v) => {
              d.recipe.tint = v;
            }}
          />
        ) : null}
      </Section>
      <Section title="夾層" fixed description="清單由下往上，拖曳可以換順序。">
        <PickList<Layer>
          aria-label="夾層"
          data-testid="parfait-layers"
          items={layers}
          selectedId={l?.id ?? null}
          onSelect={(id) => patchView({ layer: id })}
          onItems={(fn) => tool.edit((d) => fn(d.recipe.layers))}
          create={() => {
            const next = makeLayer(
              layers.length % 2 ? 'whip' : 'mousse',
              FLAVORS[(layers.length * 7 + 2) % FLAVORS.length] as FlavorId,
            );
            return next;
          }}
          name={(v) => (
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden
                className="size-4 shrink-0 rounded-full border border-border"
                style={{ background: v.color }}
              />
              <span className="truncate">{layerLabel(v)}</span>
            </span>
          )}
          meta={(v) => (v.bit === 'none' ? null : BITS[v.bit])}
          max={MAX_LAYERS}
          addLabel="加一層"
          removeLabel="拿掉選取的"
          empty="杯子還是空的。"
        />
        {l ? (
          <>
            <F.Pick
              label="種類"
              {...bind('kind')}
              set={(d, v: LayerKind) => {
                const x = d.recipe.layers[i];
                if (!x) return;
                x.kind = v;
                const [a, b] = layerColors(v, x.flavor || 'milk');
                Object.assign(x, { color: a, color2: b });
              }}
              options={[
                { label: '奶油類', body: 'cream' },
                { label: '透光的', body: 'clear' },
                { label: '蛋糕', body: 'cake' },
                { label: '一顆一顆的', body: 'grain' },
              ].map((g) => ({
                label: g.label,
                options: LAYER_KINDS.filter((k) => layerBody(k) === g.body).map((value) => ({
                  value,
                  label: layerName(value),
                })),
              }))}
            />
            <F.Pick
              label="口味"
              get={(d) => (d.recipe.layers[i]?.flavor || 'own') as FlavorId | 'own'}
              set={(d, v) => {
                const x = d.recipe.layers[i];
                if (!x) return;
                x.flavor = v === 'own' ? '' : v;
                if (v === 'own') return;
                const [a, b] = layerColors(x.kind, v);
                Object.assign(x, { color: a, color2: b });
              }}
              options={[{ value: 'own' as const, label: '自己選顏色' }, ...FLAVOR_OPTIONS]}
            />
            <div className="grid grid-cols-2 gap-3">
              <F.Color label="顏色" {...bind('color')} />
              <F.Color
                label={layerBody(l.kind) === 'clear' ? '上面漸變成' : '第二個顏色'}
                {...bind('color2')}
              />
            </div>
            <F.Slide label="份量" min={4} max={100} {...bind('thick')} />
            <F.Pick
              label="裡面放"
              {...bind('bit')}
              set={(d, v: BitKind) => {
                const x = d.recipe.layers[i];
                if (x) Object.assign(x, { bit: v, bitColor: BIT_COLOR[v][0] });
              }}
              options={BIT_KINDS.map((value) => ({ value, label: BITS[value] }))}
            />
            {l.bit !== 'none' ? (
              <div className="grid grid-cols-2 gap-3">
                <F.Num label="放幾個" min={1} max={24} {...bind('bits')} />
                <F.Color label="它的顏色" {...bind('bitColor')} />
              </div>
            ) : null}
            <F.Text
              label="圖卡上寫什麼"
              placeholder={layerLabel({ ...l, label: '' })}
              maxLength={20}
              {...bind('label')}
            />
          </>
        ) : null}
      </Section>
    </div>
  );
}

/* ---------- 配料 ---------- */

function addTop(kind: ToppingKind): boolean {
  const { recipe } = tool.now();
  if (recipe.tops.length >= MAX_TOPS) return false;
  const stage = getStage();
  const top = makeTop(kind, { seed: 1 + Math.floor(Math.random() * 999) });
  if (stage) {
    top.size = fitting(kind, top.size, stage.mouth);
    Object.assign(top, stage.spotFor(top));
  }
  tool.edit((d) => {
    d.recipe.tops.push(top);
  });
  patchView({ top: top.id });
  return true;
}
function ToppingFields({ i, t }: { i: number; t: Top }) {
  const kind = toppingOf(t.kind);
  const bind = <K extends keyof Top>(k: K) => ({
    get: (d: ParfaitDoc): Top[K] => (d.recipe.tops[i] ?? t)[k],
    set: (d: ParfaitDoc, v: Top[K]) => {
      const x = d.recipe.tops[i];
      if (x) x[k] = v;
    },
  });
  const uses = kind.uses ?? [];
  return (
    <>
      {uses.includes('draw') ? (
        <DrawPad
          strokes={t.strokes}
          color={t.color}
          onChange={(s) => tool.edit((d) => bind('strokes').set(d, s))}
        />
      ) : null}
      {uses.includes('image') ? (
        <DocImage
          cutout
          assets={assets}
          value={t.image}
          maxSide={800}
          label="印上去的圖"
          library="motif"
          onChange={(v) => tool.edit((d) => bind('image').set(d, v))}
        />
      ) : null}
      {uses.includes('text') && !t.image ? (
        <>
          <F.Text label="寫什麼" rows={2} maxLength={40} testId="parfait-text" {...bind('text')} />
          <Field label="字型">
            <FontPicker
              value={t.font}
              previewText={t.text || '文字'}
              onChange={(v) => tool.edit((d) => bind('font').set(d, { ...v }))}
            />
          </Field>
        </>
      ) : null}
      {uses.includes('emblem') ? (
        <Field label="圖案">
          <EmblemPicker
            value={t.emblem}
            onChange={(v) => v && tool.edit((d) => bind('emblem').set(d, v))}
          />
        </Field>
      ) : null}
      {kind.tone ? (
        <F.Pick
          label="口味"
          get={(d) => (d.recipe.tops[i]?.flavor || 'own') as FlavorId | 'own'}
          set={(d, v) => {
            const x = d.recipe.tops[i];
            if (!x) return;
            x.flavor = v === 'own' ? '' : v;
            if (v === 'own') return;
            const [a, b] = toppingColors(x.kind, v);
            Object.assign(x, { color: a, color2: b });
          }}
          options={[{ value: 'own' as const, label: '自己選顏色' }, ...FLAVOR_OPTIONS]}
        />
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <F.Color label="顏色" {...bind('color')} />
        {kind.plain ? null : <F.Color label="第二個顏色" {...bind('color2')} />}
      </div>
      <F.Slide label="大小" min={40} max={220} step={2} unit="%" {...bind('size')} />
      <F.Slide label="放在哪個方向" min={-180} max={180} unit="°" {...bind('angle')} />
      <F.Slide label="離中心多遠" min={0} max={130} unit="%" {...bind('reach')} />
      <F.Slide label="往上抬" min={-40} max={60} unit="mm" {...bind('lift')} />
      <F.Slide label="左右轉" min={-180} max={180} step={5} unit="°" {...bind('turn')} />
      <F.Slide label="前後翻" min={-180} max={180} step={5} unit="°" {...bind('tip')} />
      <F.Slide label="往外倒" min={-80} max={80} step={2} unit="°" {...bind('lean')} />
      <F.Num label="圍一圈放幾個" min={1} max={16} {...bind('count')} />
      <F.Text
        label="圖卡上寫什麼"
        placeholder={topLabel({ ...t, label: '' })}
        maxLength={20}
        {...bind('label')}
      />
      <Button
        icon={<Dices />}
        onClick={() =>
          tool.edit((d) => {
            const x = d.recipe.tops[i];
            if (x) x.seed = (x.seed % 999) + 1;
          })
        }
      >
        換一個長相
      </Button>
    </>
  );
}
function TopsTab() {
  const tops = tool.use((d) => d.recipe.tops);
  const syrup = tool.use((d) => d.recipe.syrup);
  const sprinkle = tool.use((d) => d.recipe.sprinkle);
  const dust = tool.use((d) => d.recipe.dust);
  const { group, top } = useView((s) => s.data);
  const toast = useToast();
  const i = pickedIndex(tops, top);
  const t = tops[i];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="放上去" fixed description="點一下就會找個好位置放好。">
        <Segmented
          aria-label="配料的種類"
          size="sm"
          columns={4}
          value={group}
          onValueChange={(v) => patchView({ group: v })}
          options={GROUPS.map((g) => ({ value: g.id as string, label: g.label }))}
        />
        <TileGrid
          label="配料"
          items={TOPPING_KINDS.filter((k) => toppingOf(k).group === group).map((value) => ({
            value,
            label: toppingOf(value).name,
            image: thumb(`t-${value}`),
          }))}
          onPick={(k) => {
            if (!addTop(k)) toast({ title: `配料最多 ${MAX_TOPS} 個。`, tone: 'warning' });
          }}
        />
      </Section>
      <Section title="放好的配料" fixed description="由下往上一個一個疊；也可以直接在杯子上拖曳。">
        <PickList<Top>
          aria-label="放好的配料"
          data-testid="parfait-tops"
          items={tops}
          selectedId={t?.id ?? null}
          onSelect={(id) => patchView({ top: id })}
          onItems={(fn) => tool.edit((d) => fn(d.recipe.tops))}
          create={() => ({
            ...structuredClone(t ?? makeTop('cherry')),
            id: newId('t'),
            angle: (((t?.angle ?? 0) + 40 + 180) % 360) - 180,
          })}
          name={(v) => topLabel(v)}
          meta={(v) => (v.count > 1 ? `× ${v.count}` : null)}
          max={MAX_TOPS}
          addLabel={t ? `再放一個「${topLabel(t)}」` : '放一顆櫻桃'}
          removeLabel="拿掉選取的"
          empty="上面還沒有東西。"
        />
        {t ? <ToppingFields key={t.id} i={i} t={t} /> : null}
      </Section>
      <Section title="淋醬與灑料" persistKey="parfait-maker:sauce">
        <F.Pick
          label="淋醬"
          get={(d) => d.recipe.syrup}
          set={(d, v) => {
            d.recipe.syrup = v;
          }}
          options={opts(Object.keys(SYRUPS) as SyrupKind[], SYRUPS)}
        />
        {syrup !== 'none' ? (
          <>
            <F.Color
              label="醬的顏色"
              get={(d) => d.recipe.syrupColor}
              set={(d, v) => {
                d.recipe.syrupColor = v;
              }}
            />
            <F.Slide
              label="淋多少"
              min={10}
              max={100}
              unit="%"
              get={(d) => d.recipe.syrupMuch}
              set={(d, v) => {
                d.recipe.syrupMuch = v;
              }}
            />
          </>
        ) : null}
        <F.Pick
          label="灑料"
          get={(d) => d.recipe.sprinkle}
          set={(d, v) => {
            d.recipe.sprinkle = v;
          }}
          options={opts(Object.keys(SPRINKLES) as SprinkleKind[], SPRINKLES)}
        />
        {sprinkle !== 'none' ? (
          <>
            {sprinkle === 'gold' || sprinkle === 'nuts' || sprinkle === 'rods' ? null : (
              <F.Color
                label="灑料的顏色"
                get={(d) => d.recipe.sprinkleColor}
                set={(d, v) => {
                  d.recipe.sprinkleColor = v;
                }}
              />
            )}
            <F.Slide
              label="灑多少"
              min={5}
              max={100}
              unit="%"
              get={(d) => d.recipe.sprinkleMuch}
              set={(d, v) => {
                d.recipe.sprinkleMuch = v;
              }}
            />
          </>
        ) : null}
        <F.Slide
          label="糖粉"
          min={0}
          max={100}
          unit="%"
          get={(d) => d.recipe.dust}
          set={(d, v) => {
            d.recipe.dust = v;
          }}
        />
        {dust ? (
          <F.Color
            label="粉的顏色"
            hint="白色是糖粉，深棕是可可粉，綠色是抹茶粉。"
            get={(d) => d.recipe.dustColor}
            set={(d, v) => {
              d.recipe.dustColor = v;
            }}
          />
        ) : null}
      </Section>
    </div>
  );
}

/* ---------- 光線與場景 ---------- */

function LightTab() {
  const back = tool.use((d) => d.back);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="光線" fixed>
        <F.Seg
          label="什麼時候"
          columns={4}
          get={(d) => d.lamp}
          set={(d, v) => {
            d.lamp = v;
            [d.back1, d.back2] = LIGHT[v].back;
          }}
          options={opts(LAMPS, LAMP_LABEL)}
        />
        <F.Slide label="光從哪裡來" min={-180} max={180} step={2} unit="°" {...F.on('lampTurn')} />
        <F.Slide label="亮度" min={30} max={200} unit="%" {...F.on('power')} />
      </Section>
      <Section title="背景" persistKey="parfait-maker:back">
        <F.Seg label="樣子" columns={4} {...F.on('back')} options={opts(BACKS, BACK_LABEL)} />
        <div className="grid grid-cols-2 gap-3">
          <F.Color label="亮的顏色" {...F.on('back1')} />
          <F.Color label="暗的顏色" {...F.on('back2')} />
        </div>
        {back === 'clear' ? (
          <p className="m-0 text-xs text-muted">存成 PNG 時背景是透明的。</p>
        ) : null}
      </Section>
      <Section title="桌面" persistKey="parfait-maker:table">
        <F.Seg label="桌面" columns={4} {...F.on('table')} options={opts(TABLES, TABLE_LABEL)} />
        <F.Pick label="杯子下面墊" {...F.on('under')} options={opts(MATS_UNDER, UNDER_LABEL)} />
        <F.Switch label="有影子" {...F.on('shadow')} />
        <F.Switch label="放一支湯匙" {...F.on('spoon')} />
        <F.Switch label="立一張小卡" hint="寫著名字和小紙條的話。" {...F.on('sign')} />
      </Section>
    </div>
  );
}

/* ---------- 圖卡 ---------- */

function CardTab() {
  const card = tool.use((d) => d.card);
  const hand = tool.use((d) => d.hand);
  const name = tool.use((d) => d.recipe.name);
  const on = <K extends 'name' | 'sub' | 'note' | 'from' | 'price'>(k: K) => ({
    get: (d: ParfaitDoc) => d.recipe[k],
    set: (d: ParfaitDoc, v: string) => {
      d.recipe[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="圖卡" fixed>
        <F.Seg label="樣子" {...F.on('card')} options={opts(CARDS, CARD_LABEL)} />
        <F.Color label="主要的顏色" {...F.on('cardColor')} />
        {card === 'letter' || card === 'night' ? null : (
          <F.Switch
            label={card === 'guide' ? '標出每一層和配料' : '列出材料'}
            {...F.on('cardLabels')}
          />
        )}
      </Section>
      <Section title="文字" fixed>
        <F.Text label="名字" maxLength={24} testId="parfait-name" {...on('name')} />
        <F.Text label="副標題" maxLength={48} {...on('sub')} />
        <F.Text
          label="小紙條"
          hint="角色想說的話、道具的效果、給朋友的留言。"
          rows={4}
          maxLength={200}
          {...on('note')}
        />
        <F.Text label="署名" maxLength={24} {...on('from')} />
        <F.Text label="價錢" hint="寫在菜單和桌上的小卡。" maxLength={20} {...on('price')} />
        <Field label="手寫的字型">
          <FontPicker
            value={hand}
            previewText={name || '手寫的字'}
            onChange={(v) =>
              tool.edit((d) => {
                d.hand = { ...v };
              })
            }
          />
        </Field>
      </Section>
    </div>
  );
}

/* ---------- 展示架 ---------- */

function ShelfTab() {
  const shelf = tool.use((d) => d.shelf);
  const name = tool.use((d) => d.recipe.name);
  const [picked, setPicked] = useState<string | null>(null);
  const toast = useToast();
  const i = pickedIndex(shelf, picked);
  const c = shelf[i];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="展示架" fixed description="光線照「光線」那一頁的設定。">
        <PickList<Cupful>
          aria-label="展示架上的"
          data-testid="parfait-cups"
          items={shelf}
          selectedId={c?.id ?? null}
          onSelect={setPicked}
          onItems={(fn) => tool.edit((d) => fn(d.shelf))}
          create={() => ({ ...structuredClone(tool.now().recipe), id: newId('s') })}
          name={(v) => v.name || '還沒有名字'}
          meta={(v) => CUP_LABEL[v.cup]}
          max={MAX_SHELF}
          addLabel={`收進「${name || '現在這杯'}」`}
          removeLabel="拿掉選取的"
          empty="還是空的。調好一杯就收進來。"
        />
        {c ? (
          <div className="flex flex-wrap gap-2">
            <Button
              icon={<PencilLine />}
              onClick={() => {
                const { id: _id, ...recipe } = structuredClone(c);
                tool.edit((d) => {
                  d.recipe = recipe;
                });
                patchView({ tab: 'tops', layer: null, top: null });
                toast({ title: `正在改「${c.name || '這一杯'}」的副本` });
              }}
            >
              拿出來改
            </Button>
            <Button
              icon={<Copy />}
              onClick={() => {
                const recipe = structuredClone(tool.now().recipe);
                tool.edit((d) => {
                  const x = d.shelf[i];
                  if (x) d.shelf[i] = { ...recipe, id: x.id };
                });
              }}
            >
              換成現在這杯
            </Button>
          </div>
        ) : null}
        <Button
          icon={<Plus />}
          disabled={shelf.length + 6 > MAX_SHELF}
          onClick={() => {
            const more = [...SAMPLES]
              .sort(() => Math.random() - 0.5)
              .slice(0, 6)
              .map((v): Cupful => ({ ...plate(v.order), id: newId('s') }));
            tool.edit((d) => {
              d.shelf.push(...more);
            });
          }}
        >
          從菜單擺六杯
        </Button>
      </Section>
      <Section title="樣子" persistKey="parfait-maker:shelf">
        <F.Seg label="架子" {...F.on('shelfStyle')} options={opts(SHELVES, SHELF_LABEL)} />
        <F.Slide label="一排幾杯" min={1} max={6} {...F.on('shelfColumns')} />
        <F.Text label="標題" maxLength={30} {...F.on('shelfTitle')} />
        <F.Switch label="有名牌" {...F.on('shelfNames')} />
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試用 */
    __parfait?: unknown;
  }
}
const files = docAssets(tool, assets, imageIds);
export function App() {
  const view = useView((s) => s.data);
  const [stage, setStage] = useState<ParfaitStage | null>(null);
  const shown = shownNow(view);
  const ready = useReady();
  const card = useCard(shown === 'card', ready, stage);
  const shelf = useShelf(shown === 'shelf', ready, stage);
  useAssetCleanup(tool, assets, imageIds);
  useEffect(() => {
    window.__parfait = {
      now: tool.now,
      edit: tool.edit,
      stage: getStage,
      view: viewNow,
      patch: patchView,
      serve,
      samples: SAMPLES,
    };
    return () => {
      window.__parfait = undefined;
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      pictureFonts={false}
      {...files}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={view.tab}
          onValueChange={(tab) => patchView({ tab })}
          items={[
            { value: 'menu', label: '菜單', content: <MenuTab /> },
            { value: 'layers', label: '夾層', content: <LayersTab /> },
            { value: 'tops', label: '配料', content: <TopsTab /> },
            { value: 'light', label: '光線', content: <LightTab /> },
            { value: 'card', label: '圖卡', content: <CardTab /> },
            { value: 'shelf', label: '展示架', content: <ShelfTab /> },
            {
              value: 'output',
              label: '匯出',
              content: <ExportArea ready={ready} card={card} shelf={shelf} />,
            },
          ]}
        />
      }
      preview={<Preview shown={shown} card={card} shelf={shelf} ready={ready} onStage={setStage} />}
    />
  );
}
