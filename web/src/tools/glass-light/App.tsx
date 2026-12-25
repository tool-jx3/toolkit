/** 玻璃光影：玻璃杯瓶、飲料與藥水，光穿過去在桌上留下的光紋。規格：docs/refactor/specs/glass-light.md */
import { Dices } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button, Chips, Field, Section, Tabs, TemplateGallery, type TemplateItem } from '@/ui';
import { DirectionPad } from '@/ui/DirectionPad';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { FontPicker } from '@/ui/FontPicker';
import { ImageChoice } from '@/ui/ImageChoice';
import { PickList, pickedIndex } from '@/ui/PickList';
import { camOf, frameAll, spread } from './build';
import { DRINKS, type DrinkLook } from './drinks';
import { ExportArea } from './ExportArea';
import { EXTRAS, extraOf } from './extras';
import { CUT_LABEL, CUT_START, CUTS, type CutId, GLASSES, type GlassLook } from './glasses';
import { labelWords } from './label';
import {
  assets,
  CAP_COLOR,
  type ExtraDoc,
  extraStart,
  type GlassDoc,
  INKS,
  imageIds,
  LABELS,
  type LabelDoc,
  type LabelId,
  MAX_EXTRAS,
  MAX_PROPS,
  newId,
  newSeed,
  type PropDoc,
  propFrom,
  setLight,
  setTable,
  tool,
} from './model';
import { Preview } from './Preview';
import {
  LAMPS,
  type LampId,
  LIGHTS,
  type LightId,
  STUDIOS,
  type StudioId,
  TABLES,
  type TableId,
} from './rooms';
import { SAMPLE_TAGS, SAMPLES, type Sample } from './samples';
import { getStudio, lease, patchView, release, type TabId, useView, viewNow } from './session';
import { CAP_LABEL, CAPS, type CapId, SHAPES, shapeOf } from './shapes';
import { INK_NAME, LABEL_NAME, S } from './strings';
import { type ThumbKind, thumbUrl } from './thumbs';

const F = createDocFields(tool);
const keysOf = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[];

/* ---------- 選到哪一個 ---------- */

function usePicked(): [PropDoc | undefined, number] {
  const id = useView((s) => s.data.prop);
  const props = tool.use((d) => d.props);
  const i = pickedIndex(props, id);
  return [props[i], i];
}
/** 改選到的那一個 */
const change = (fn: (p: PropDoc, d: GlassDoc) => void) =>
  tool.edit((d) => {
    const p = d.props[pickedIndex(d.props, viewNow().prop)];
    if (p) fn(p, d);
  });
/** 欄位用：讀寫選到的那一個（清單是空的時候給一個不會用到的） */
const SPARE = propFrom({ id: 'none', shape: 'tumbler' });
const of = <V,>(get: (p: PropDoc) => V, set: (p: PropDoc, v: V) => void) => ({
  get: (d: GlassDoc) => get(d.props[pickedIndex(d.props, viewNow().prop)] ?? SPARE),
  set: (d: GlassDoc, v: V) => {
    const p = d.props[pickedIndex(d.props, viewNow().prop)];
    if (p) set(p, v);
  },
});
const on = <K extends keyof PropDoc>(k: K) =>
  of(
    (p) => p[k],
    (p, v: PropDoc[K]) => {
      p[k] = v;
    },
  );
const glass = <K extends keyof GlassLook>(k: K) =>
  of(
    (p) => p.glass[k],
    (p, v: GlassLook[K]) => {
      p.glass[k] = v;
    },
  );
const drink = <K extends keyof DrinkLook>(k: K) =>
  of(
    (p) => p.drink[k],
    (p, v: DrinkLook[K]) => {
      p.drink[k] = v;
    },
  );
const label = <K extends keyof LabelDoc>(k: K) =>
  of(
    (p) => p.label[k],
    (p, v: LabelDoc[K]) => {
      p.label[k] = v;
    },
  );
const cut = <K extends keyof PropDoc['cut']>(k: K) =>
  of(
    (p) => p.cut[k],
    (p, v: PropDoc['cut'][K]) => {
      p.cut[k] = v;
    },
  );

function PropList() {
  const props = tool.use((d) => d.props);
  const [p] = usePicked();
  return (
    <PickList<PropDoc>
      aria-label="桌上的杯瓶"
      items={props}
      selectedId={p?.id ?? null}
      onSelect={(id) => patchView({ prop: id })}
      onItems={(fn) =>
        tool.edit((d) => {
          fn(d.props);
          spread(d.props, d.props.at(-1)?.id ?? '');
        })
      }
      create={() => {
        const at = p ?? SPARE;
        return propFrom({
          id: newId('g'),
          shape: 'tumbler',
          x: at.x + 8,
          z: at.z,
          seed: newSeed(),
        });
      }}
      name={(v) => v.name || shapeOf(v.shape).name}
      max={MAX_PROPS}
      min={1}
      addLabel="加一個杯瓶"
      removeLabel="拿掉選取的"
      data-testid="prop-list"
    />
  );
}

/** 很多縮圖：先選種類，再選一個 */
function Shelf<G extends string>({
  label: name,
  kind,
  groups,
  items,
  value,
  onPick,
  start,
}: {
  label: string;
  kind: ThumbKind;
  groups: readonly G[];
  items: readonly { id: string; name: string; group: G }[];
  value: string;
  onPick: (id: string) => void;
  /** 一開始打開哪一類 */
  start: G;
}) {
  const [group, setGroup] = useState<G>(start);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Chips
        aria-label={`${name}的種類`}
        items={groups.map((g) => ({ value: g, label: g }))}
        value={group}
        onPick={(g) => setGroup(g as G)}
      />
      <ImageChoice
        label={name}
        value={value}
        options={items
          .filter((v) => v.group === group)
          .map((v) => ({ value: v.id, label: v.name, image: thumbUrl(kind, v.id) }))}
        onChange={onPick}
      />
    </div>
  );
}
const groupsOf = <G extends string>(list: readonly { group: G }[]) => [
  ...new Set(list.map((v) => v.group)),
];
const same = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- 範本 ---------- */

const SAMPLE_ITEMS: TemplateItem<Sample>[] = SAMPLES.map((v) => ({
  id: v.id,
  name: v.name,
  description: v.description,
  tags: [v.tag],
  thumbnail: thumbUrl('sample', v.id),
  data: v,
}));
/** 隨便配一瓶：杯瓶、玻璃、內容物、瓶塞 */
function shuffle() {
  const any = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)] as T;
  change((p, d) => {
    const s = any(SHAPES.filter((v) => !v.solid));
    const g = any(
      GLASSES.filter((v) => v.group === '透明' || v.group === '有顏色' || v.group === '特殊'),
    );
    const made = propFrom({
      id: p.id,
      shape: s.id,
      glass: Math.random() < 0.5 ? 'clear' : g.id,
      drink: any(DRINKS).id,
      cap: s.group === '杯子' ? 'none' : any(CAPS.slice(1)),
      cut: s.group === '杯子' && Math.random() < 0.5 ? any(CUTS) : 'none',
      extras: Math.random() < 0.4 ? [any(EXTRAS).id] : [],
      seed: newSeed(),
      x: p.x,
      z: p.z,
    });
    Object.assign(p, made, { label: p.label });
    spread(d.props, p.id);
  });
}
function SamplesTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <TemplateGallery
        aria-label="範本"
        templates={SAMPLE_ITEMS}
        confirm={false}
        tagOrder={[...SAMPLE_TAGS]}
        onApply={(t) => {
          const d = t.data.data();
          tool.edit((v) => Object.assign(v, d));
          patchView({ prop: d.props[0]?.id ?? '' });
        }}
      />
      <div>
        <Button icon={<Dices />} onClick={shuffle}>
          選取的杯瓶隨機換一種
        </Button>
      </div>
    </div>
  );
}

/* ---------- 杯瓶 ---------- */

function GlassTab() {
  const [p] = usePicked();
  const glassId = useMemo(
    () => (p ? (GLASSES.find((v) => same(v.look, p.glass))?.id ?? '') : ''),
    [p],
  );
  if (!p) return <PropList />;
  const s = shapeOf(p.shape);
  const clear = p.glass.stuff === 'glass';
  const glassGroup = GLASSES.find((v) => v.id === glassId)?.group ?? '透明';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PropList />
      <Section title="形狀" fixed>
        <Shelf
          key={`${p.id}:${s.group}`}
          label="形狀"
          kind="shape"
          groups={groupsOf(SHAPES)}
          items={SHAPES}
          value={p.shape}
          start={s.group}
          onPick={(id) =>
            change((v, d) => {
              const next = shapeOf(id);
              const old = shapeOf(v.shape);
              if (!v.name || v.name === old.name) v.name = next.name;
              v.shape = id;
              v.lean = next.lean ?? 0;
              if (next.solid) v.fill = 0;
              spread(d.props, v.id);
            })
          }
        />
        <F.Text label="名稱" maxLength={20} {...on('name')} />
        <F.Slide label="大小" min={40} max={200} step={5} unit="%" {...on('size')} />
        <F.Slide label="胖瘦" min={60} max={160} step={5} unit="%" {...on('wide')} />
        <F.Slide label="高矮" min={60} max={160} step={5} unit="%" {...on('tall')} />
        <F.Slide label="轉向" min={-180} max={180} step={5} unit="°" {...on('turn')} />
        <F.Slide
          label="倒下來"
          hint="0 是站著，90 是躺在桌上。"
          min={-90}
          max={90}
          step={5}
          unit="°"
          {...on('lean')}
        />
      </Section>
      <Section title="玻璃" fixed>
        <Shelf
          key={`${p.id}:${glassGroup}`}
          label="玻璃的材質"
          kind="glass"
          groups={groupsOf(GLASSES)}
          items={GLASSES}
          value={glassId}
          start={glassGroup}
          onPick={(id) =>
            change((v) => {
              const g = GLASSES.find((x) => x.id === id);
              if (g) v.glass = { ...g.look };
            })
          }
        />
        <F.Color label="顏色" {...glass('color')} />
        <F.Seg
          label="第二個顏色"
          options={[
            { value: 'none', label: '不用' },
            { value: 'up', label: '由下往上' },
            { value: 'cloud', label: '雲紋' },
          ]}
          {...glass('mix')}
        />
        {p.glass.mix !== 'none' && <F.Color label="另一個顏色" {...glass('color2')} />}
        {clear && (
          <>
            <F.Slide
              label="顏色多深"
              hint="玻璃越厚的地方本來就越深。"
              min={0}
              max={300}
              step={5}
              unit="%"
              {...glass('depth')}
            />
            {!s.solid && (
              <>
                <F.Slide label="玻璃多厚" min={40} max={300} step={5} unit="%" {...on('wall')} />
                <F.Slide label="杯底多厚" min={40} max={300} step={5} unit="%" {...on('base')} />
              </>
            )}
            <F.Slide label="霧面" min={0} max={100} unit="%" {...glass('frost')} />
          </>
        )}
      </Section>
      {clear && (
        <Section title="光怎麼穿過去" persistKey="glass-light:optics" defaultOpen={false}>
          <F.Slide
            label="折射"
            hint="越大，後面的東西扭曲得越多。玻璃是 1.5，鑽石是 2.4。"
            min={1.1}
            max={2.4}
            step={0.01}
            {...glass('bend')}
          />
          <F.Slide
            label="拆出彩虹"
            hint="光紋的邊緣會出現彩虹色；厚的、有稜角的玻璃最明顯。"
            min={0}
            max={100}
            unit="%"
            {...glass('rainbow')}
          />
          <F.Slide
            label="表面的虹彩"
            hint="像肥皂泡、油膜。"
            min={0}
            max={100}
            unit="%"
            {...glass('film')}
          />
          <F.Slide label="冰裂紋" min={0} max={100} unit="%" {...glass('crackle')} />
          <F.Slide label="玻璃自己發光" min={0} max={100} unit="%" {...glass('glow')} />
        </Section>
      )}
      <Section title="雕花" persistKey="glass-light:cut">
        <F.Pick<CutId>
          label="花紋"
          options={CUTS.map((value) => ({ value, label: CUT_LABEL[value] }))}
          {...of(
            (v) => v.cut.kind,
            (v, kind) => {
              v.cut = { ...v.cut, ...CUT_START[kind], kind };
            },
          )}
        />
        {p.cut.kind !== 'none' && (
          <>
            {p.cut.kind !== 'ring' && (
              <F.Slide label="一圈幾個" min={3} max={48} {...cut('count')} />
            )}
            <F.Slide label="刻多深" min={0.3} max={6} step={0.1} unit="mm" {...cut('deep')} />
            {['diamond', 'swirl', 'dots', 'hammer', 'ring'].includes(p.cut.kind) && (
              <F.Slide label="多密" min={5} max={100} unit="%" {...cut('dense')} />
            )}
            <F.Slide label="從多高開始" min={0} max={100} unit="%" {...cut('from')} />
            <F.Slide label="到多高" min={0} max={100} unit="%" {...cut('to')} />
          </>
        )}
        <F.Slide
          label="扭轉"
          hint="把整個杯瓶擰一圈；圓的要配雕花才看得出來。"
          min={-100}
          max={100}
          step={5}
          unit="°"
          {...on('twist')}
        />
      </Section>
      {!s.solid && (
        <Section title="瓶塞與金邊" persistKey="glass-light:cap">
          <F.Pick<CapId>
            label="瓶塞"
            options={CAPS.map((value) => ({ value, label: CAP_LABEL[value] }))}
            {...of(
              (v) => v.cap.kind,
              (v, kind) => {
                v.cap = { kind, color: CAP_COLOR[kind] };
              },
            )}
          />
          {p.cap.kind !== 'none' && (
            <F.Color
              label="瓶塞的顏色"
              {...of(
                (v) => v.cap.color,
                (v, x) => {
                  v.cap.color = x;
                },
              )}
            />
          )}
          <F.Slide
            label="杯口描邊"
            hint="0 是沒有。"
            min={0}
            max={20}
            step={0.5}
            unit="mm"
            {...on('gilt')}
          />
          {p.gilt > 0 && <F.Color label="描邊的顏色" {...on('giltColor')} />}
        </Section>
      )}
    </div>
  );
}

/* ---------- 內容物 ---------- */

function ExtrasEditor({ p }: { p: PropDoc }) {
  const [id, setId] = useState('');
  const i = pickedIndex(p.extras, id);
  const x = p.extras[i];
  const def = x && extraOf(x.kind);
  const at = <K extends keyof ExtraDoc>(k: K) =>
    of(
      (v) => (v.extras[i] ?? extraStart('ice', 'none'))[k],
      (v, val: ExtraDoc[K]) => {
        const e = v.extras[i];
        if (e) e[k] = val;
      },
    );
  return (
    <>
      <PickList<ExtraDoc>
        aria-label="放在裡面的東西"
        items={p.extras}
        selectedId={x?.id ?? null}
        onSelect={setId}
        onItems={(fn) => change((v) => fn(v.extras))}
        create={() => extraStart('ice')}
        name={(v) => extraOf(v.kind)?.name ?? ''}
        max={MAX_EXTRAS}
        addLabel="放東西進去"
        removeLabel="拿掉選取的"
        data-testid="extra-list"
      />
      {x && def && (
        <>
          <Shelf
            key={`${x.id}:${def.group}`}
            label="放什麼"
            kind="extra"
            groups={groupsOf(EXTRAS)}
            items={EXTRAS}
            value={x.kind}
            start={def.group}
            onPick={(kind) =>
              change((v) => {
                const e = v.extras[i];
                if (e) Object.assign(e, extraStart(kind, e.id));
              })
            }
          />
          <F.Slide label="幾個" min={1} max={12} {...at('count')} />
          <F.Slide label="大小" min={40} max={200} step={5} unit="%" {...at('size')} />
          <F.Color label="顏色" {...at('color')} />
          <F.Color label="第二個顏色" {...at('color2')} />
          <div>
            <Button
              icon={<Dices />}
              onClick={() =>
                change((v) => {
                  v.seed = newSeed();
                })
              }
            >
              重新擺放
            </Button>
          </div>
        </>
      )}
    </>
  );
}
function DrinkTab() {
  const [p] = usePicked();
  const drinkId = useMemo(
    () => (p ? (DRINKS.find((v) => same(v.look, p.drink))?.id ?? '') : ''),
    [p],
  );
  if (!p) return <PropList />;
  if (shapeOf(p.shape).solid)
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <PropList />
        <p className="m-0 text-sm text-muted">
          「{shapeOf(p.shape).name}」是實心的玻璃，不能裝東西。到「杯瓶」換一個形狀就可以。
        </p>
      </div>
    );
  const start = DRINKS.find((v) => v.id === drinkId)?.group ?? '藥水';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PropList />
      <Section title="飲料與藥水" fixed>
        <F.Slide label="倒多少" hint="0 是空的。" min={0} max={100} unit="%" {...on('fill')} />
        <Shelf
          key={`${p.id}:${start}`}
          label="飲料"
          kind="drink"
          groups={groupsOf(DRINKS)}
          items={DRINKS}
          value={p.fill > 0 ? drinkId : ''}
          start={start}
          onPick={(id) =>
            change((v) => {
              const x = DRINKS.find((q) => q.id === id);
              if (!x) return;
              v.drink = { ...x.look };
              if (v.fill <= 0) v.fill = 72;
            })
          }
        />
        <F.Slide
          label="液面傾斜"
          hint="像剛被拿起來、正在晃。"
          min={-40}
          max={40}
          unit="°"
          {...on('slope')}
        />
      </Section>
      {p.fill > 0 && (
        <>
          <Section title="顏色" persistKey="glass-light:drink-color">
            <F.Color label="上層" {...drink('top')} />
            <F.Color label="中層" {...drink('middle')} />
            <F.Color label="下層" {...drink('bottom')} />
            <F.Slide label="中層的高度" min={5} max={95} unit="%" {...drink('mid')} />
            <F.Slide
              label="層與層混在一起"
              hint="0 是分得清清楚楚的層次。"
              min={0}
              max={100}
              unit="%"
              {...drink('soft')}
            />
            <F.Slide label="顏色多深" min={0} max={300} step={5} unit="%" {...drink('depth')} />
            <F.Slide
              label="混濁"
              hint="0 是完全透明，100 像牛奶。"
              min={0}
              max={100}
              unit="%"
              {...drink('cloud')}
            />
          </Section>
          <Section title="氣泡、流動與發光" persistKey="glass-light:drink-fx">
            <F.Slide label="氣泡" min={0} max={100} unit="%" {...drink('fizz')} />
            <F.Slide label="泡沫多高" min={0} max={6} step={0.1} unit="cm" {...drink('foam')} />
            {p.drink.foam > 0 && <F.Color label="泡沫的顏色" {...drink('foamColor')} />}
            <F.Slide label="自己發光" min={0} max={100} unit="%" {...drink('glow')} />
            <F.Slide label="裡面的流動" min={0} max={100} unit="%" {...drink('swirl')} />
            <F.Slide label="亮粉" min={0} max={100} unit="%" {...drink('glitter')} />
            {(p.drink.swirl > 0 || p.drink.glitter > 0) && (
              <F.Color label="流動與亮粉的顏色" {...drink('accent')} />
            )}
          </Section>
        </>
      )}
      <Section title="放在裡面的東西" fixed>
        <ExtrasEditor p={p} />
      </Section>
    </div>
  );
}

/* ---------- 標籤 ---------- */

function LabelTab() {
  const [p] = usePicked();
  if (!p) return <PropList />;
  const v = p.label;
  const art = v.style === 'image';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PropList />
      <Section title="標籤" fixed>
        <F.Pick<LabelId>
          label="版型"
          testId="label-style"
          options={LABELS.map((value) => ({ value, label: LABEL_NAME[value] }))}
          {...label('style')}
        />
        {v.style !== 'none' && (
          <F.Seg
            label="怎麼做上去"
            columns={2}
            options={INKS.map((value) => ({ value, label: INK_NAME[value] }))}
            {...label('ink')}
          />
        )}
        {art && (
          <Field label="圖" hint="去背的 PNG 或 SVG 最好；蝕刻和燙金只看形狀。">
            <DocImage
              cutout
              library="motif"
              assets={assets}
              value={v.image}
              maxSide={1024}
              onChange={(image) =>
                change((x) => {
                  x.label.image = image;
                })
              }
            />
          </Field>
        )}
      </Section>
      {v.style !== 'none' && (
        <>
          {!art && (
            <Section title="字與圖案" fixed>
              <F.Text label="大字" maxLength={24} testId="label-title" {...label('title')} />
              <F.Text label="小字" maxLength={40} {...label('sub')} />
              {(v.style === 'apothecary' || v.style === 'spirit' || v.style === 'modern') && (
                <F.Text label="說明" rows={2} maxLength={80} {...label('note')} />
              )}
              <Field label="圖案">
                <EmblemPicker
                  value={v.mark || null}
                  none="照版型"
                  onChange={(m) =>
                    change((x) => {
                      x.label.mark = m ?? '';
                    })
                  }
                />
              </Field>
              <Field label="字型">
                <FontPicker
                  value={v.font}
                  previewText={labelWords(v) || undefined}
                  onChange={(f) =>
                    change((x) => {
                      x.label.font = f;
                    })
                  }
                />
              </Field>
              {v.ink === 'paper' && v.style !== 'text' && (
                <F.Color label="底色" {...label('paper')} />
              )}
              {(v.ink === 'paper' || v.ink === 'print') && (
                <F.Color label="字的顏色" {...label('color')} />
              )}
            </Section>
          )}
          <Section title="貼在哪裡" persistKey="glass-light:label-place">
            <F.Slide label="大小" min={40} max={180} step={5} unit="%" {...label('size')} />
            <F.Slide label="高低" min={-60} max={60} unit="%" {...label('up')} />
            <F.Slide label="左右" min={-90} max={90} step={2} unit="°" {...label('turn')} />
          </Section>
        </>
      )}
    </div>
  );
}

/* ---------- 場景 ---------- */

/** 光從哪裡來：離中間越遠越低 */
function LightPad() {
  const { az, alt } = tool.use((d) => d.sun);
  const a = (az * Math.PI) / 180;
  const r = (90 - alt) / 80;
  return (
    <DirectionPad
      size={96}
      value={{ x: Math.sin(a) * r, y: Math.cos(a) * r }}
      valueText={() => `方位 ${Math.round(az)} 度、高度 ${Math.round(alt)} 度`}
      onChange={tool.gesture.live((v: { x: number; y: number }) =>
        tool.edit((d) => {
          const far = Math.hypot(v.x, v.y);
          const turn = far > 0.02 ? (Math.atan2(v.x, v.y) * 180) / Math.PI : d.sun.az;
          d.sun = {
            ...d.sun,
            az: Math.round(turn),
            alt: Math.round(Math.max(10, Math.min(88, 90 - far * 80))),
          };
        }),
      )}
      onCommit={tool.gesture.commit}
    />
  );
}

const TABLE_ITEMS = keysOf(TABLES).map((id) => ({
  value: id as TableId,
  label: TABLES[id].name,
  image: id === 'none' ? undefined : thumbUrl('table', id),
}));
const STUDIO_ITEMS = keysOf(STUDIOS).map((id) => ({
  value: id as StudioId,
  label: STUDIOS[id].name,
  image: id === 'image' ? undefined : thumbUrl('studio', id),
}));
function RoomTab() {
  const { table, studio, sun, wall } = tool.use((d) => d);
  const bind = <
    A extends 'table' | 'studio' | 'sun' | 'wall' | 'look' | 'cam',
    K extends keyof GlassDoc[A],
  >(
    a: A,
    k: K,
  ) => ({
    get: (d: GlassDoc) => d[a][k],
    set: (d: GlassDoc, v: GlassDoc[A][K]) => {
      d[a] = { ...d[a], [k]: v };
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="光" fixed description="光低、光源小，影子就長，桌上的光紋也更清楚。">
        <F.Pick<LightId>
          label="哪一種光"
          testId="light"
          options={keysOf(LIGHTS).map((value) => ({
            value: value as LightId,
            label: LIGHTS[value].name,
          }))}
          get={(d) => d.sun.kind}
          set={setLight}
        />
        {sun.kind !== 'none' && (
          <>
            <Field
              label="從哪裡照過來"
              hint="中間是正上方，越靠外圍光越低；上面是背後，下面是鏡頭這邊。"
            >
              <LightPad />
            </Field>
            <F.Slide label="光的高度" min={10} max={88} unit="°" {...bind('sun', 'alt')} />
            <F.Slide
              label="光的強弱"
              min={0}
              max={250}
              step={5}
              unit="%"
              {...bind('sun', 'power')}
            />
            <F.Slide
              label="光源大小"
              hint="越大，影子的邊緣越柔、光紋越糊。"
              min={0}
              max={100}
              unit="%"
              {...bind('sun', 'size')}
            />
            <F.Color label="光的顏色" {...bind('sun', 'color')} />
            <F.Pick<LampId>
              label="光穿過什麼"
              hint="影子會落在桌上和牆上。"
              options={keysOf(LAMPS).map((value) => ({
                value: value as LampId,
                label: LAMPS[value].name,
              }))}
              {...bind('sun', 'shade')}
            />
            {sun.shade !== 'none' && (
              <F.Slide
                label="影子的圖案多大"
                min={40}
                max={250}
                step={5}
                unit="%"
                {...bind('sun', 'shadeSize')}
              />
            )}
          </>
        )}
      </Section>
      <Section title="桌面" persistKey="glass-light:table">
        <ImageChoice
          label="桌面"
          value={table.kind}
          options={TABLE_ITEMS}
          onChange={(id) => tool.edit((d) => setTable(d, id))}
        />
        {table.kind !== 'none' && (
          <>
            <F.Color label="顏色" {...bind('table', 'color')} />
            <F.Color label="紋路的顏色" {...bind('table', 'color2')} />
            <F.Slide label="反光" min={0} max={100} unit="%" {...bind('table', 'gloss')} />
            <F.Slide label="桌子多大" min={8} max={60} unit="cm" {...bind('table', 'edge')} />
            <F.Switch label="後面有一面牆" {...bind('wall', 'on')} />
            {wall.on && (
              <>
                <F.Color label="牆的顏色" {...bind('wall', 'color')} />
                <F.Slide label="牆離多遠" min={6} max={60} unit="cm" {...bind('wall', 'far')} />
              </>
            )}
          </>
        )}
      </Section>
      <Section title="背景" persistKey="glass-light:studio">
        <ImageChoice
          label="背景"
          value={studio.kind}
          options={STUDIO_ITEMS}
          onChange={(kind) =>
            tool.edit((d) => {
              d.studio = { ...d.studio, kind };
            })
          }
        />
        {studio.kind === 'image' && (
          <Field label="照片" hint="也會映在玻璃上。寬的照片最好。">
            <DocImage
              library="photo"
              assets={assets}
              value={studio.image}
              maxSide={2400}
              onChange={(image) =>
                tool.edit((d) => {
                  d.studio = { ...d.studio, image };
                })
              }
            />
          </Field>
        )}
        {studio.kind === 'plain' && <F.Color label="顏色" {...bind('studio', 'color')} />}
        <F.Slide label="亮度" min={0} max={250} step={5} unit="%" {...bind('studio', 'power')} />
        <F.Slide label="模糊" min={0} max={100} unit="%" {...bind('studio', 'blur')} />
      </Section>
      <Section title="鏡頭與顏色" persistKey="glass-light:camera">
        <F.Slide
          label="鏡頭看多寬"
          hint="小的像望遠鏡頭，比較平；大的近處會變大。"
          min={8}
          max={60}
          unit="°"
          {...bind('cam', 'fov')}
        />
        <F.Slide
          label="前後模糊"
          hint="0 是全部清楚。"
          min={0}
          max={100}
          unit="%"
          {...bind('cam', 'lens')}
        />
        <F.Slide label="整體亮度" min={20} max={250} unit="%" {...bind('look', 'exposure')} />
        <F.Slide label="亮的地方暈開" min={0} max={100} unit="%" {...bind('look', 'bloom')} />
        <F.Slide label="對比" min={0} max={100} unit="%" {...bind('look', 'contrast')} />
        <F.Slide label="鮮豔" min={0} max={200} unit="%" {...bind('look', 'saturation')} />
        <F.Slide label="四角變暗" min={0} max={100} unit="%" {...bind('look', 'vignette')} />
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試與拍縮圖用 */
    __glass?: unknown;
  }
}
const files = docAssets(tool, assets, imageIds);
export function App() {
  const tab = useView((s) => s.data.tab);
  useAssetCleanup(tool, assets, imageIds);
  useEffect(() => {
    window.__glass = {
      now: tool.now,
      edit: tool.edit,
      studio: getStudio,
      cam: () => camOf(tool.now()),
      view: viewNow,
      patchView,
      lease,
      release,
      propFrom,
      frameAll,
      setTable,
      lists: { SAMPLES, SHAPES, GLASSES, DRINKS, EXTRAS, TABLES, STUDIOS },
    };
    return () => {
      window.__glass = undefined;
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      pictureFonts={false}
      getFiles={files.getFiles}
      beforeLoad={files.beforeLoad}
      shortcuts={[
        {
          keys: 'space',
          label: '讓飲料流動／停住',
          group: '預覽',
          handler: () => patchView({ play: !viewNow().play }),
        },
      ]}
      onReset={() => {
        const { tab: here } = viewNow();
        useView.getState().reset();
        patchView({ tab: here });
      }}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(t) => patchView({ tab: t })}
          items={[
            { value: 'samples', label: '範本', content: <SamplesTab /> },
            { value: 'glass', label: '杯瓶', content: <GlassTab /> },
            { value: 'drink', label: '內容物', content: <DrinkTab /> },
            { value: 'label', label: '標籤', content: <LabelTab /> },
            { value: 'room', label: '場景', content: <RoomTab /> },
            { value: 'output', label: '匯出', content: <ExportArea /> },
          ]}
        />
      }
      preview={<Preview />}
    />
  );
}
