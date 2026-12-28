/** 「閃膜」分頁：一鍵搭配、加一層、每一層的材質與範圍、光 */
import { Copy, Dices, Eraser, Pipette, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { addImageFile } from '@/core/assets';
import { Button, Field, FieldRow, IconButton, LayerList, Notice, Section } from '@/ui';
import { ColorField } from '@/ui/ColorField';
import { AssetCutout } from '@/ui/CutoutButton';
import { DocImage } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { GestureScope } from '@/ui/GestureScope';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { canGlaze } from './foil';
import {
  assets,
  type CardDoc,
  FOILS,
  type Foil,
  type FoilLayer,
  HUES,
  type Hue,
  MATERIALS,
  MAX_LAYERS,
  MAX_PICKS,
  type Material,
  newId,
  newLayer,
  ROOMS,
  type Room,
  SCOPES,
  type Scope,
  tool,
  WITHINS,
  type Within,
} from './model';
import type { Mode } from './Overlay';
import { PRESETS } from './presets';
import type { Ground } from './region';
import {
  FOIL_LABEL,
  HUE_LABEL,
  layerName,
  MATERIAL_LABEL,
  ROOM_LABEL,
  SCOPE_LABEL,
  WITHIN_LABEL,
} from './strings';
import { materialThumb } from './thumbs';

const F = createDocFields(tool);
const options = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
/** 這幾種要看亮暗、顏色 */
const PICKED: readonly Scope[] = ['light', 'dark', 'color'];
/** 有隨機的排法 */
const shuffles = (l: FoilLayer) =>
  l.material === 'holo'
    ? ['stardust', 'ice', 'leaf', 'grid', 'aurora'].includes(l.foil)
    : l.material !== 'gloss';
const needsPerson = (l: FoilLayer) =>
  l.scope === 'person' ||
  l.scope === 'backdrop' ||
  (PICKED.includes(l.scope) && l.within === 'person');

export interface LayerTools {
  layer: FoilLayer | null;
  select: (id: string | null) => void;
  mode: Mode;
  setMode: (m: Mode) => void;
  ground: Ground;
}

function Presets({ select }: LayerTools) {
  return (
    <Section
      title="一鍵搭配"
      description="整組換掉現在的膜，之後每一層都可以改。"
      persistKey="holo-card:presets"
    >
      <div className="grid grid-cols-2 gap-2">
        {PRESETS.map((p) => (
          <Button
            key={p.id}
            wrap
            title={p.note}
            onClick={() => {
              const layers = p.layers.map((l) => newLayer(l));
              tool.edit((d) => {
                d.layers = layers;
                d.room = p.room ?? 'studio';
              });
              select(layers.at(-1)?.id ?? null);
            }}
          >
            {p.name}
          </Button>
        ))}
      </div>
    </Section>
  );
}
function Layers({ layer, select }: LayerTools) {
  const layers = tool.use((d) => d.layers);
  const [adding, setAdding] = useState(false);
  const full = layers.length >= MAX_LAYERS;
  return (
    <>
      <Section
        title="加一層"
        description="先選材質，再選貼在哪裡。"
        open={adding || !layers.length}
        onOpenChange={setAdding}
      >
        {full ? (
          <Notice tone="warning">最多 {MAX_LAYERS} 層，先刪掉不要的。</Notice>
        ) : (
          <ThumbToggles<Material>
            aria-label="加一層膜"
            options={options(MATERIALS, MATERIAL_LABEL)}
            values={[]}
            dim={false}
            size={120}
            minItemWidth={88}
            animate="hover"
            draw={materialThumb}
            onToggle={(material) => {
              const l = newLayer({ material, hue: material === 'metal' ? 'gold' : 'rainbow' });
              tool.edit((d) => {
                d.layers.push(l);
              });
              select(l.id);
              setAdding(false);
            }}
          />
        )}
      </Section>
      <Section title="貼了哪些膜" description="排在下面的貼在上面。" persistKey="holo-card:layers">
        <LayerList
          aria-label="閃膜"
          compact
          empty="還沒有貼膜。"
          items={layers.map((l) => ({ id: l.id, name: layerName(l), visible: l.on }))}
          selectedId={layer?.id ?? null}
          onSelect={select}
          onVisibleChange={(id, v) =>
            tool.edit((d) => {
              const l = d.layers.find((q) => q.id === id);
              if (l) l.on = v;
            })
          }
          onMoveStart={tool.gesture.begin}
          onMoveEnd={tool.gesture.commit}
          onMove={(a, b) =>
            tool.edit((d) => {
              const [l] = d.layers.splice(a, 1);
              if (l) d.layers.splice(b, 0, l);
            })
          }
          renderActions={(item, i) => (
            <IconButton
              size="sm"
              label={`刪掉「${item.name}」`}
              icon={<Trash2 />}
              onClick={() => {
                if (item.id === layer?.id) select((layers[i + 1] ?? layers[i - 1])?.id ?? null);
                tool.edit((d) => {
                  d.layers = d.layers.filter((l) => l.id !== item.id);
                });
              }}
            />
          )}
        />
      </Section>
    </>
  );
}
function PersonHelp({ ground }: { ground: Ground }) {
  const image = tool.use((d) => d.image);
  const cut = tool.use((d) => d.cut);
  const wanted = tool.use((d) => d.layers.some((l) => l.on && needsPerson(l)));
  if (!wanted) return null;
  if (cut)
    return (
      <div className="flex items-center gap-2 text-sm">
        <span className="min-w-0 flex-1">人物的範圍：用去背的圖。</span>
        <Button
          size="sm"
          onClick={() =>
            tool.edit((d) => {
              d.cut = null;
            })
          }
        >
          拿掉
        </Button>
      </div>
    );
  if (!image || ground.share() < 0.97) return null;
  return (
    <Notice tone="warning">
      <div className="flex flex-col items-start gap-2">
        <span>這張圖沒有去背，分不出人物。按「去背」切出來，只當範圍用，卡片上的圖不會變。</span>
        <AssetCutout
          assets={assets}
          image={image}
          onDone={(file) =>
            void addImageFile(assets, file).then(({ ref }) =>
              tool.edit((d) => {
                d.cut = ref;
              }),
            )
          }
        />
      </div>
    </Notice>
  );
}
function Picks({ layer, mode, setMode, change }: LayerTools & { change: Change }) {
  if (!layer) return null;
  return (
    <Field label="哪些顏色">
      <div className="flex min-w-0 flex-col gap-2">
        {layer.picks.map((c, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 顏色沒有自己的編號
          <div key={i} className="flex min-w-0 items-center gap-2">
            <div className="min-w-0 flex-1">
              <GestureScope gesture={tool.gesture}>
                <ColorField
                  aria-label={`第 ${i + 1} 個顏色`}
                  value={c}
                  onChange={(v) =>
                    change((l) => {
                      l.picks[i] = v;
                    })
                  }
                />
              </GestureScope>
            </div>
            {layer.picks.length > 1 ? (
              <IconButton
                size="sm"
                label={`拿掉第 ${i + 1} 個顏色`}
                icon={<X />}
                onClick={() =>
                  change((l) => {
                    l.picks.splice(i, 1);
                  })
                }
              />
            ) : null}
          </div>
        ))}
        <Button
          icon={<Pipette />}
          pressed={mode === 'pick'}
          onClick={() => setMode(mode === 'pick' ? 'look' : 'pick')}
        >
          {`在卡片上點顏色（最多 ${MAX_PICKS} 個）`}
        </Button>
      </div>
    </Field>
  );
}
type Change = (fn: (l: FoilLayer) => void) => void;
function LayerSettings(tools: LayerTools) {
  const { layer, select } = tools;
  const full = tool.use((d) => d.layers.length >= MAX_LAYERS);
  if (!layer) return null;
  const on = <K extends keyof FoilLayer>(k: K) => ({
    get: (d: CardDoc): FoilLayer[K] => (d.layers.find((v) => v.id === layer.id) ?? layer)[k],
    set: (d: CardDoc, v: FoilLayer[K]) => {
      const l = d.layers.find((q) => q.id === layer.id);
      if (l) l[k] = v;
    },
  });
  const change: Change = (fn) =>
    tool.edit((d) => {
      const l = d.layers.find((v) => v.id === layer.id);
      if (l) fn(l);
    });
  const { material, scope } = layer;
  const placed = scope === 'mark' || scope === 'word';
  return (
    <>
      <Section title={`「${layerName(layer)}」貼在哪裡`} persistKey="holo-card:where">
        <F.Pick<Scope>
          label="貼在哪裡"
          get={on('scope').get}
          set={(d, v) => {
            on('scope').set(d, v);
            const l = d.layers.find((q) => q.id === layer.id);
            /* 圖案和字像另外燙上去的：一整片、浮起來，花樣太散會看不出形狀 */
            if (l && (v === 'mark' || v === 'word') && scope !== 'mark' && scope !== 'word') {
              if (l.material === 'holo') l.material = 'metal';
              l.keep = 0;
              l.raise = Math.max(l.raise, 45);
            }
            /* 挑顏色從少一點開始 */
            if (l && v === 'color' && scope !== 'color') l.level = 35;
          }}
          options={options(SCOPES, SCOPE_LABEL)}
          testId="holo-scope"
        />
        {scope === 'color' ? <Picks {...tools} change={change} /> : null}
        {PICKED.includes(scope) ? (
          <>
            <F.Slide
              label="挑多少"
              hint={scope === 'color' ? '越大，越多相近的顏色也算。' : '越大，貼到的地方越多。'}
              unit="%"
              min={0}
              max={100}
              {...on('level')}
            />
            <F.Seg<Within>
              label="只在哪裡面找"
              {...on('within')}
              options={options(WITHINS, WITHIN_LABEL)}
            />
          </>
        ) : null}
        {scope === 'mark' ? (
          <Field label="圖案">
            <EmblemPicker
              value={layer.mark}
              onChange={(v) =>
                change((l) => {
                  if (v) l.mark = v;
                })
              }
            />
          </Field>
        ) : null}
        {scope === 'word' ? <F.Text label="寫什麼" maxLength={20} {...on('word')} /> : null}
        {placed ? (
          <>
            <F.Slide label="大小" unit="px" min={20} max={900} {...on('span')} />
            <F.Slide label="轉多少" unit="°" min={-180} max={180} {...on('rotate')} />
          </>
        ) : null}
        {scope === 'map' ? (
          <Field
            label="範圍的圖"
            hint="白的地方貼膜，黑的、透明的不貼。和卡片的圖一樣比例時會對齊。"
          >
            <DocImage
              assets={assets}
              value={layer.map}
              onChange={(v) =>
                change((l) => {
                  l.map = v;
                })
              }
            />
          </Field>
        ) : null}
        {scope === 'all' || scope === 'paint' ? null : (
          <F.Switch label="反過來" {...on('invert')} />
        )}
        <F.Slide label="邊緣多柔" unit="%" min={0} max={100} {...on('soft')} />
        {layer.strokes.length ? (
          <Button
            icon={<Eraser />}
            onClick={() =>
              change((l) => {
                l.strokes = [];
              })
            }
          >
            清掉補上與擦掉的地方
          </Button>
        ) : null}
      </Section>
      <Section title={`「${layerName(layer)}」的樣子`} persistKey="holo-card:foil">
        <F.Pick<Material>
          label="材質"
          {...on('material')}
          options={options(MATERIALS, MATERIAL_LABEL)}
          testId="holo-material"
        />
        {material === 'holo' ? (
          <F.Pick<Foil> label="花樣" {...on('foil')} options={options(FOILS, FOIL_LABEL)} />
        ) : null}
        <F.Seg<Hue> label="顏色" columns={3} {...on('hue')} options={options(HUES, HUE_LABEL)} />
        {layer.hue === 'own' ? <F.Color label="膜的顏色" {...on('own')} /> : null}
        <F.Slide label="多亮" unit="%" min={0} max={100} {...on('power')} />
        {material === 'gloss' || (material === 'holo' && layer.foil === 'rainbow') ? null : (
          <F.Slide label="花樣大小" unit="%" min={40} max={250} {...on('size')} />
        )}
        {material === 'metal' || material === 'brushed' || material === 'pearl' ? (
          <F.Slide
            label="原圖的明暗留多少"
            hint="越小越像一整片金屬，線條會不見。"
            unit="%"
            min={0}
            max={100}
            {...on('keep')}
          />
        ) : null}
        <F.Slide
          label="浮起來多少"
          hint="邊緣會有立體的亮邊和影子。"
          unit="%"
          min={0}
          max={100}
          {...on('raise')}
        />
        <FieldRow columns={2}>
          <Button
            icon={<Dices />}
            disabled={!shuffles(layer)}
            onClick={() =>
              change((l) => {
                l.seed = (l.seed % 99999) + 1;
              })
            }
          >
            換一種排法
          </Button>
          <Button
            icon={<Copy />}
            disabled={full}
            onClick={() => {
              const copy = { ...structuredClone(layer), id: newId() };
              tool.edit((d) => {
                d.layers.splice(d.layers.findIndex((v) => v.id === layer.id) + 1, 0, copy);
              });
              select(copy.id);
            }}
          >
            再貼一層一樣的
          </Button>
        </FieldRow>
      </Section>
    </>
  );
}

export function LayerPanel(tools: LayerTools) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {canGlaze() ? null : (
        <Notice tone="warning">這個瀏覽器不能用 WebGL，看不到閃膜。請換一個瀏覽器試試。</Notice>
      )}
      <Presets {...tools} />
      <PersonHelp ground={tools.ground} />
      <Layers {...tools} />
      <LayerSettings {...tools} />
      <Section title="光" persistKey="holo-card:light">
        <F.Seg<Room>
          label="四周的燈"
          columns={2}
          {...F.on('room')}
          options={options(ROOMS, ROOM_LABEL)}
        />
        <F.Slide label="卡面的反光" unit="%" min={0} max={100} {...F.on('gloss')} />
        <F.Slide label="亮光暈開" unit="%" min={0} max={100} {...F.on('glow')} />
        <F.Slide
          label="四周多暗"
          hint="越暗，越像只有一盞燈打在卡上。"
          unit="%"
          min={0}
          max={100}
          {...F.on('dim')}
        />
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
