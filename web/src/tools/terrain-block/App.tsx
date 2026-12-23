/** 立體地形沙盤：一塊一層一層疊起來的地形，可以雕刻、放地標、插地名。規格：docs/refactor/specs/terrain-block.md */
import { Dices } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Button,
  Field,
  FontPicker,
  Section,
  Segmented,
  Slider,
  Tabs,
  TemplateGallery,
  type TemplateItem,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { ExportArea } from './ExportArea';
import { BRUSHES, type Brush, FORM_SEA, FORMS, OUTLINES } from './land';
import {
  type Colors,
  FALLS,
  LABEL_LOOKS,
  type Label,
  type LabelLook,
  LIQUIDS,
  MAX_LABELS,
  MAX_THINGS,
  PLANTS,
  skyColor,
  type TerrainDoc,
  THINGS,
  type Thing,
  type ThingKind,
  TIMES,
  TOWNS,
  thingColor,
  tool,
} from './model';
import { newId, type Picked, Preview } from './Preview';
import { PALETTES, SAMPLES, type Sample, sampleDoc } from './samples';
import { getStage, patchView, type TabId, useView } from './session';
import {
  BRUSH_HINT,
  BRUSH_LABEL,
  FALL_LABEL,
  FORM_LABEL,
  LABEL_LOOK_LABEL,
  LIQUID_LABEL,
  OUTLINE_LABEL,
  PLANT_LABEL,
  S,
  THING_GROUP,
  THING_LABEL,
  TIME_LABEL,
  TOWN_LABEL,
} from './strings';

const F = createDocFields(tool);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const THING_OPTIONS = THING_GROUP.map((g) => ({
  label: g.label,
  options: g.kinds.map((value) => ({ value, label: THING_LABEL[value] })),
}));
const THUMBS = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const TEMPLATES: TemplateItem<Sample>[] = SAMPLES.map((s) => ({
  id: s.id,
  name: s.name,
  description: s.description,
  thumbnail: THUMBS[`./thumbs/${s.id}.webp`],
  data: s,
}));
const workOf = (d: Pick<TerrainDoc, 'strokes' | 'things' | 'labels'>) =>
  JSON.stringify([d.strokes, d.things, d.labels]);
const SAMPLE_WORK = new Set(SAMPLES.map((s) => workOf(sampleDoc(s))));
/** 自己雕過、放過東西（剛套用的範本不算，連著看幾個範本不用一直確認） */
const ownWork = (d: TerrainDoc): boolean =>
  d.strokes.length + d.things.length + d.labels.length > 0 && !SAMPLE_WORK.has(workOf(d));
const reseed = () =>
  tool.edit((d) => {
    d.seed = 1 + Math.floor(Math.random() * 99999);
  });

/* ---------- 地形 ---------- */

function LandTab() {
  const liquid = tool.use((d) => d.liquid);
  const form = tool.use((d) => d.form);
  const carved = tool.use(ownWork);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="地形" fixed>
        <Field label="種類">
          <Segmented
            value={form}
            onValueChange={(v) =>
              tool.edit((d) => {
                d.form = v;
                d.sea = FORM_SEA[v];
              })
            }
            onReselect={reseed}
            columns={4}
            size="sm"
            options={opts(FORMS, FORM_LABEL)}
          />
        </Field>
        <Button icon={<Dices />} onClick={reseed} disabled={form === 'flat'}>
          換一個
        </Button>
        <F.Slide label="起伏" min={0} max={160} unit="%" {...F.on('relief')} />
        <F.Slide label="粗糙" min={0} max={100} unit="%" {...F.on('rough')} />
        <F.Slide
          label="侵蝕"
          hint="雨水沖出來的溝。"
          min={0}
          max={100}
          unit="%"
          {...F.on('erosion')}
        />
      </Section>
      <Section title="水面" persistKey="terrain-block:water">
        <F.Seg label="種類" {...F.on('liquid')} options={opts(LIQUIDS, LIQUID_LABEL)} />
        {liquid !== 'none' && (
          <>
            <F.Slide label="高度" min={0} max={95} unit="%" {...F.on('sea')} />
            <F.Slide
              label={liquid === 'ice' ? '裂紋' : liquid === 'lava' ? '亮光' : '浪花'}
              min={0}
              max={100}
              unit="%"
              {...F.on('foam')}
            />
          </>
        )}
      </Section>
      <Section title="外形" persistKey="terrain-block:outline">
        <F.Seg label="外形" {...F.on('outline')} options={opts(OUTLINES, OUTLINE_LABEL)} />
        <F.Slide label="高度" min={4} max={60} unit="%" {...F.on('tall')} />
        <F.Slide
          label="層數"
          hint="越少越像厚紙板，越多越細緻。"
          min={6}
          max={60}
          {...F.on('layers')}
        />
        <F.Slide label="底座" min={0} max={40} unit="%" {...F.on('base')} />
      </Section>
      <Section title="範本" persistKey="terrain-block:samples">
        <TemplateGallery
          aria-label="範本"
          size="sm"
          templates={TEMPLATES}
          confirm={carved ? '會換掉現在的地形、雕刻、地標和地名（可以復原）。' : false}
          onApply={(t) => tool.replace(tool.normalize(sampleDoc(t.data, tool.now())))}
        />
      </Section>
    </div>
  );
}

/* ---------- 雕刻 ---------- */

function CarveTab() {
  const { brush, size, power, soft } = useView((s) => s.data);
  const strokes = tool.use((d) => d.strokes.length);
  return (
    <Section title="筆刷" fixed description="在預覽上拖曳。">
      <Field label="做什麼" hint={BRUSH_HINT[brush]}>
        <Segmented<Brush>
          value={brush}
          onValueChange={(v) => patchView({ brush: v })}
          columns={4}
          options={opts(BRUSHES, BRUSH_LABEL)}
        />
      </Field>
      <Field label="大小">
        <Slider min={10} max={350} step={5} value={size} onChange={(v) => patchView({ size: v })} />
      </Field>
      <Field label="力道">
        <Slider
          min={5}
          max={100}
          unit="%"
          value={power}
          onChange={(v) => patchView({ power: v })}
        />
      </Field>
      <Field label="邊緣柔和">
        <Slider min={0} max={100} unit="%" value={soft} onChange={(v) => patchView({ soft: v })} />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={!strokes}
          onClick={() =>
            tool.edit((d) => {
              d.strokes = [];
            })
          }
        >
          拿掉全部的雕刻
        </Button>
        <span className="text-xs text-muted">
          {strokes ? `已經雕了 ${strokes} 筆` : '還沒雕過'}
        </span>
      </div>
    </Section>
  );
}

/* ---------- 自然 ---------- */

function NatureTab() {
  const town = tool.use((d) => d.town);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="地面" persistKey="terrain-block:ground">
        <F.Slide label="草地" min={0} max={100} unit="%" {...F.on('cover')} />
        <F.Slide
          label="積雪"
          hint="從高的地方開始積。"
          min={0}
          max={100}
          unit="%"
          {...F.on('snow')}
        />
        <F.Slide label="石頭" min={0} max={100} unit="%" {...F.on('rocks')} />
      </Section>
      <Section title="植物" persistKey="terrain-block:plants">
        <F.Pick label="種類" {...F.on('plant')} options={opts(PLANTS, PLANT_LABEL)} />
        <F.Slide
          label="多少"
          hint="只想種在某個地方時調成 0，再用「種樹」筆刷。"
          min={0}
          max={100}
          unit="%"
          {...F.on('plants')}
        />
        <F.Slide label="大小" min={40} max={250} unit="%" {...F.on('plantSize')} />
      </Section>
      <Section title="村莊" persistKey="terrain-block:town">
        <F.Pick
          label="樣子"
          hint="自動蓋在平坦、靠近水的地方。"
          {...F.on('town')}
          options={opts(TOWNS, TOWN_LABEL)}
        />
        {town !== 'none' && (
          <>
            <F.Slide label="多少" min={0} max={100} unit="%" {...F.on('people')} />
            <F.Slide label="大小" min={40} max={250} unit="%" {...F.on('townSize')} />
          </>
        )}
      </Section>
    </div>
  );
}

/* ---------- 地標 ---------- */

interface PickProps {
  picked: Picked;
  onPick: (p: Partial<Picked>) => void;
}
function ThingsTab({ picked, onPick }: PickProps) {
  const things = tool.use((d) => d.things);
  const next = useView((s) => s.data.thing);
  const i = pickedIndex(things, picked.thing);
  const t = things[i];
  const bind = <K extends keyof Thing>(k: K) => ({
    get: (d: TerrainDoc): Thing[K] => (d.things[i] ?? t)[k],
    set: (d: TerrainDoc, v: Thing[K]) => {
      const x = d.things[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="放一個" fixed description="選好之後，在預覽上點要放的地方。">
        <div className="flex flex-col gap-3">
          {THING_GROUP.map((g) => (
            <Field key={g.label} label={g.label}>
              <Segmented<ThingKind>
                size="sm"
                columns={4}
                value={next}
                onValueChange={(v) => patchView({ thing: v })}
                options={g.kinds.map((value) => ({ value, label: THING_LABEL[value] }))}
              />
            </Field>
          ))}
        </div>
      </Section>
      <Section title="放好的地標" fixed>
        <PickList<Thing>
          aria-label="放好的地標"
          items={things}
          selectedId={t?.id ?? null}
          onSelect={(id) => onPick({ thing: id })}
          onItems={(fn) => tool.edit((d) => fn(d.things))}
          create={() => ({
            id: newId('t'),
            kind: next,
            x: 0.5,
            z: 0.5,
            size: 100,
            turn: 45,
            raise: 0,
            color: thingColor(next),
          })}
          name={(v) => THING_LABEL[v.kind]}
          max={MAX_THINGS}
          addLabel={`在正中間放「${THING_LABEL[next]}」`}
          removeLabel="拿掉選取的"
          empty="還沒有地標。"
        />
        {t && (
          <>
            <F.Pick label="換成" {...bind('kind')} options={THING_OPTIONS} />
            <F.Slide label="大小" min={30} max={500} step={5} unit="%" {...bind('size')} />
            <F.Slide label="方向" min={0} max={360} step={5} unit="°" {...bind('turn')} />
            <F.Slide
              label="離地"
              hint="飄在空中的東西。"
              min={0}
              max={60}
              unit="%"
              {...bind('raise')}
            />
            <F.Color label="顏色" hint="屋頂、旗子、樹葉這些主要的顏色。" {...bind('color')} />
            <F.Num label="左右的位置" min={0} max={1} step={0.01} {...bind('x')} />
            <F.Num label="前後的位置" min={0} max={1} step={0.01} {...bind('z')} />
          </>
        )}
      </Section>
    </div>
  );
}

/* ---------- 地名 ---------- */

function NamesTab({ picked, onPick }: PickProps) {
  const labels = tool.use((d) => d.labels);
  const font = tool.use((d) => d.labelFont);
  const next = useView((s) => s.data.labelLook);
  const i = pickedIndex(labels, picked.label);
  const l = labels[i];
  const bind = <K extends keyof Label>(k: K) => ({
    get: (d: TerrainDoc): Label[K] => (d.labels[i] ?? l)[k],
    set: (d: TerrainDoc, v: Label[K]) => {
      const x = d.labels[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="地名" fixed description="在預覽上點一下，就會插一個。">
        <Field label="新的地名用">
          <Segmented<LabelLook>
            value={next}
            onValueChange={(v) => patchView({ labelLook: v })}
            fullWidth
            options={opts(LABEL_LOOKS, LABEL_LOOK_LABEL)}
          />
        </Field>
        <PickList<Label>
          aria-label="地名"
          items={labels}
          selectedId={l?.id ?? null}
          onSelect={(id) => onPick({ label: id })}
          onItems={(fn) => tool.edit((d) => fn(d.labels))}
          create={() => ({
            id: newId('l'),
            text: `地點 ${labels.length + 1}`,
            x: 0.5,
            z: 0.5,
            look: next,
            color: '#ffffff',
          })}
          name={(v) => v.text || '（沒有字）'}
          max={MAX_LABELS}
          addLabel="在正中間加一個"
          removeLabel="拿掉選取的"
          empty="還沒有地名。"
        />
        {l && (
          <>
            <F.Text label="寫什麼" maxLength={24} testId="label-text" {...bind('text')} />
            <F.Seg label="樣子" {...bind('look')} options={opts(LABEL_LOOKS, LABEL_LOOK_LABEL)} />
            <F.Color label="顏色" {...bind('color')} />
            <F.Num label="左右的位置" min={0} max={1} step={0.01} {...bind('x')} />
            <F.Num label="前後的位置" min={0} max={1} step={0.01} {...bind('z')} />
          </>
        )}
      </Section>
      <Section title="字" persistKey="terrain-block:type">
        <F.Slide label="大小" min={40} max={250} unit="%" {...F.on('labelSize')} />
        <Field label="字型">
          <FontPicker
            value={font}
            previewText={l?.text || '河邊的村子'}
            onChange={(v) =>
              tool.edit((d) => {
                d.labelFont = { ...v };
              })
            }
          />
        </Field>
      </Section>
    </div>
  );
}

/* ---------- 光線與顏色 ---------- */

const COLOR_LABEL: Record<keyof Colors, string> = {
  sky: '背景',
  grass: '草地',
  tree: '樹',
  sand: '沙地',
  rock: '岩石',
  base: '底座',
  snow: '雪',
  road: '路',
  water: '水面',
};
const COLOR_KEYS = Object.keys(COLOR_LABEL) as (keyof Colors)[];
function PaletteCards() {
  const colors = tool.use((d) => d.colors);
  const now = JSON.stringify(COLOR_KEYS.map((k) => colors[k]));
  return (
    <fieldset aria-label="配色" className="m-0 grid grid-cols-3 gap-2 border-0 p-0">
      {PALETTES.map((p) => {
        const on = JSON.stringify(COLOR_KEYS.map((k) => p.colors[k])) === now;
        return (
          <Button
            key={p.id}
            pressed={on}
            className="h-auto flex-col gap-1.5 px-1.5 py-1.5"
            onClick={() =>
              tool.edit((d) => {
                d.colors = { ...p.colors };
              })
            }
          >
            <span aria-hidden className="flex h-5 w-full overflow-hidden rounded-sm">
              {(['sky', 'grass', 'tree', 'sand', 'rock', 'base', 'water'] as const).map((k) => (
                <span key={k} className="flex-1" style={{ background: p.colors[k] }} />
              ))}
            </span>
            {p.name}
          </Button>
        );
      })}
    </fieldset>
  );
}
function LightTab() {
  const fall = tool.use((d) => d.fall);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="時間" fixed>
        <F.Seg label="什麼時候" {...F.on('time')} options={opts(TIMES, TIME_LABEL)} />
        <F.Slide label="光從哪裡來" min={0} max={360} step={5} unit="°" {...F.on('sun')} />
      </Section>
      <Section title="天氣" persistKey="terrain-block:weather">
        <F.Slide label="雲" min={0} max={100} unit="%" {...F.on('clouds')} />
        <F.Slide label="霧" min={0} max={100} unit="%" {...F.on('mist')} />
        <F.Pick label="飄落的東西" {...F.on('fall')} options={opts(FALLS, FALL_LABEL)} />
        {fall !== 'none' && (
          <F.Slide label="多少" min={5} max={100} unit="%" {...F.on('falling')} />
        )}
      </Section>
      <Section title="配色" persistKey="terrain-block:palette">
        <PaletteCards />
      </Section>
      <Section title="一個一個改顏色" persistKey="terrain-block:colors" defaultOpen={false}>
        {COLOR_KEYS.map((k) => (
          <F.Color
            key={k}
            label={COLOR_LABEL[k]}
            get={(d) => d.colors[k]}
            set={(d, v) => {
              d.colors[k] = v;
            }}
          />
        ))}
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試用 */
    __terrain?: unknown;
  }
}

export function App() {
  const tab = useView((s) => s.data.tab);
  const [picked, setPicked] = useState<Picked>({ thing: null, label: null });
  const onPick = (p: Partial<Picked>) => setPicked((v) => ({ ...v, ...p }));
  useEffect(() => {
    window.__terrain = {
      doc: tool.now,
      edit: tool.edit,
      stage: getStage,
      samples: SAMPLES,
      skyColor,
      things: THINGS,
      sampleDoc,
      replace: tool.replace,
    };
    return () => {
      window.__terrain = undefined;
    };
  }, []);
  return (
    <DocToolShell
      pictureFonts={false}
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(t) => patchView({ tab: t })}
          items={[
            { value: 'land', label: '地形', content: <LandTab /> },
            { value: 'carve', label: '雕刻', content: <CarveTab /> },
            { value: 'nature', label: '自然', content: <NatureTab /> },
            {
              value: 'things',
              label: '地標',
              content: <ThingsTab picked={picked} onPick={onPick} />,
            },
            {
              value: 'names',
              label: '地名',
              content: <NamesTab picked={picked} onPick={onPick} />,
            },
            { value: 'light', label: '光線', content: <LightTab /> },
            { value: 'output', label: '匯出', content: <ExportArea /> },
          ]}
        />
      }
      preview={<Preview picked={picked} onPick={onPick} />}
    />
  );
}
