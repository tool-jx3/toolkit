/** 設定分頁：範本、文字與判定、外觀、演出 */
import { useCallback, useDeferredValue, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import { Button, Chips, cn, Field, FontPicker, Section, ThumbChoice, Toggle, useToast } from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PickList } from '@/ui/PickList';
import { drawOne, restOf } from './draw/clip';
import {
  ARRIVALS,
  assets,
  BODIES,
  type BodyId,
  type CutinDoc,
  EFFECTS,
  type EffectId,
  EXITS,
  imageIds,
  MAX_VERDICTS,
  OPENINGS,
  PARTICLES,
  SETS,
  type SetId,
  SURFACES,
  type SurfaceId,
  TITLE_LAYOUTS,
  TONES,
  tool,
  type Verdict,
  verdict,
} from './model';
import { applyPreset, PRESETS } from './presets';
import {
  ARRIVAL_LABEL,
  BODY_LABEL,
  EFFECT_LABEL,
  EXIT_LABEL,
  LAYOUT_LABEL,
  OPENING_LABEL,
  PARTICLE_LABEL,
  SET_LABEL,
  SURFACE_LABEL,
  TONE_LABEL,
} from './strings';

const F = createDocFields(tool);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const thumbs = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

export function PresetTab() {
  const toast = useToast();
  const active = tool.use((d) => d.preset);
  const [keep, setKeep] = useState(false);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Field label="保留現在的文字" hint="只換形狀、花紋、顏色、字型與演出。" layout="inline">
        <Toggle checked={keep} onCheckedChange={setKeep} />
      </Field>
      {/* biome-ignore lint/a11y/useSemanticElements: 一組相關的按鈕，不是表單分組 */}
      <div role="group" aria-label="範本" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={active === p.id}
            data-testid={`preset-${p.id}`}
            onClick={() => {
              const before = tool.now();
              tool.replace(applyPreset(p.id, keep ? before : undefined));
              toast({
                title: `已套用「${p.name}」`,
                description: keep ? undefined : '文字也換成範本的；要拿回來按 Ctrl＋Z。',
                tone: 'success',
              });
            }}
            className={cn(
              'focus-visible:focus-ring flex min-w-0 flex-col overflow-hidden rounded-md border bg-surface-2 text-left hover:border-accent',
              active === p.id ? 'border-accent ring-1 ring-accent' : 'border-border',
            )}
          >
            <img
              src={thumbs[`./thumbs/${p.id}.webp`]}
              alt=""
              loading="lazy"
              width={240}
              height={240}
              className="block aspect-square h-auto w-full bg-black/60"
            />
            <span className="truncate px-2 py-1.5 text-sm">{p.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function FontField({ label, pick }: { label: string; pick: 'titleFont' | 'font' | 'subFont' }) {
  const value = tool.use((d) => d[pick]);
  const text = tool.use((d) =>
    pick === 'titleFont' ? d.title : pick === 'font' ? d.verdicts[d.current]?.title : d.motto,
  );
  return (
    <Field label={label}>
      <FontPicker
        value={value}
        previewText={text?.replace(/[\s*]+/g, '').slice(0, 8) || '判定成功'}
        onChange={(v: FontValue) =>
          tool.edit((d) => {
            d[pick] = { ...v };
          })
        }
      />
    </Field>
  );
}

/** 正在改的那一種判定 */
function VerdictFields() {
  const effects = tool.use((d) => d.verdicts[d.current]?.effects);
  const title = tool.use((d) => d.verdicts[d.current]?.title.trim());
  if (!effects) return null;
  const on = <K extends keyof Verdict>(key: K) => ({
    get: (d: CutinDoc) => d.verdicts[d.current]![key],
    set: (d: CutinDoc, v: Verdict[K]) => {
      const q = d.verdicts[d.current];
      if (q) q[key] = v;
    },
  });
  return (
    <>
      <F.Text label="大字" maxLength={10} testId="verdict-title" {...on('title')} />
      <F.Text label="下面的小字" maxLength={24} {...on('sub')} />
      <F.Text label="形狀裡的弧形字" maxLength={28} {...on('arc')} />
      <F.Text
        label="骰子顯示的字"
        hint="和大字不一樣時才填；CCFOLIA 自動播放靠它。"
        placeholder={title}
        maxLength={20}
        {...on('cue')}
      />
      <F.Seg label="顏色" columns={3} {...on('tone')} options={opts(TONES, TONE_LABEL)} />
      <Field label="特效">
        <Chips
          aria-label="特效"
          items={EFFECTS.map((value) => ({ value, label: EFFECT_LABEL[value] }))}
          values={effects}
          onPick={(v) =>
            tool.edit((d) => {
              const q = d.verdicts[d.current]!;
              q.effects = q.effects.includes(v as EffectId)
                ? q.effects.filter((e) => e !== v)
                : EFFECTS.filter((e) => e === v || q.effects.includes(e));
            })
          }
        />
      </Field>
    </>
  );
}

export function WordsTab() {
  const list = tool.use((d) => d.verdicts);
  const current = tool.use((d) => d.current);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="劇本" persistKey="verdict-cutin:title">
        <F.Text
          label="劇本名"
          hint="換行就分行；留空就直接亮出結果。"
          rows={3}
          maxLength={60}
          testId="scenario-title"
          {...F.on('title')}
        />
        <F.Seg label="排法" {...F.on('titleLayout')} options={opts(TITLE_LAYOUTS, LAYOUT_LABEL)} />
        <F.Slide label="劇本名大小" min={50} max={150} unit="%" {...F.on('titleSize')} />
        <F.Text
          label="繞著形狀的一句話"
          hint="用 *星號* 包起來的字會變成主色、配色。"
          maxLength={80}
          {...F.on('motto')}
        />
      </Section>
      <Section title="判定" persistKey="verdict-cutin:verdicts">
        <Field label="換成一整套">
          <Chips
            aria-label="換成一整套"
            items={(Object.keys(SETS) as SetId[]).map((value) => ({
              value,
              label: SET_LABEL[value],
            }))}
            onPick={(id) =>
              tool.edit((d) => {
                d.verdicts = SETS[id as SetId]();
                d.current = 0;
              })
            }
          />
        </Field>
        <PickList
          aria-label="判定的清單"
          data-testid="verdict-list"
          items={list}
          selectedId={list[current]?.id ?? null}
          onSelect={(id) =>
            tool.edit((d) => {
              d.current = Math.max(
                0,
                d.verdicts.findIndex((v) => v.id === id),
              );
              d.sheet = false;
            })
          }
          onItems={(fn) =>
            tool.edit((d) => {
              const id = d.verdicts[d.current]?.id;
              fn(d.verdicts);
              const at = d.verdicts.findIndex((v) => v.id === id);
              d.current = at < 0 ? Math.min(d.current, d.verdicts.length - 1) : at;
            })
          }
          create={() => verdict('新的判定', '', '', 'main')}
          name={(v) => v.title || '（沒有字）'}
          meta={(v) => TONE_LABEL[v.tone]}
          min={1}
          max={MAX_VERDICTS}
          addLabel="加一種"
          removeLabel="刪掉這一種"
        />
        <VerdictFields />
      </Section>
      <Section title="字型與大小" persistKey="verdict-cutin:fonts">
        <FontField label="劇本名的字型" pick="titleFont" />
        <FontField label="判定的字型" pick="font" />
        <FontField label="小字的字型" pick="subFont" />
        <F.Slide label="判定的字大小" min={50} max={150} unit="%" {...F.on('size')} />
        <F.Slide label="上下錯落" min={0} max={100} unit="%" {...F.on('stagger')} />
        <F.Switch label="字的陰影" hint="疊在很亮的場景上也讀得到。" {...F.on('shade')} />
      </Section>
    </div>
  );
}

/** 縮圖：只有形狀，沒有字 */
const bare = (d: CutinDoc): CutinDoc => ({ ...d, title: '', motto: '', orbit: false });
const blank = (d: CutinDoc): Verdict => ({
  ...(d.verdicts[d.current] ?? d.verdicts[0]!),
  title: '',
  sub: '',
  arc: '',
  effects: [],
});
const THUMB = 144;

export function LookTab() {
  const d = useDeferredValue(tool.use((v) => v));
  const image = tool.use((v) => v.image);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const thumb = useCallback(
    (ctx: CanvasRenderingContext2D, patch: Partial<CutinDoc>, u: number) => {
      const one = bare({ ...d, ...patch });
      const from = 0.62;
      const to = one.seconds / 10 - 0.6;
      drawOne(ctx, one, blank(one), u === 0.25 ? restOf(one) : from + (to - from) * u, {
        side: THUMB,
        bitmaps,
      });
    },
    [d, bitmaps],
  );
  const drawBody = useCallback(
    (ctx: CanvasRenderingContext2D, body: BodyId, u: number) => thumb(ctx, { body }, u),
    [thumb],
  );
  const drawSurface = useCallback(
    (ctx: CanvasRenderingContext2D, surface: SurfaceId, u: number) => thumb(ctx, { surface }, u),
    [thumb],
  );
  const color = (key: keyof CutinDoc['colors'], label: string) => (
    <F.Color
      label={label}
      get={(v) => v.colors[key]}
      set={(v, c) => {
        v.colors[key] = c;
      }}
    />
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="主題形狀" persistKey="verdict-cutin:body">
        <ThumbChoice<BodyId>
          aria-label="主題形狀"
          options={opts(BODIES, BODY_LABEL)}
          value={d.body}
          onValueChange={(v) =>
            tool.edit((q) => {
              q.body = v;
            })
          }
          draw={drawBody}
          thumbWidth={THUMB}
          thumbHeight={THUMB}
          period={2.4}
        />
        {d.body === 'image' && (
          <Field label="圖片" hint="裁成圓形，失敗類自動變成灰的。動圖也會動。">
            <DocImage
              assets={assets}
              library="photo"
              value={image}
              onChange={(v) =>
                tool.edit((q) => {
                  q.image = v;
                })
              }
            />
          </Field>
        )}
      </Section>
      <Section title="顏色" persistKey="verdict-cutin:colors">
        {color('main', '主色')}
        {color('sub', '配色')}
        {color('fail', '失敗色')}
        {color('dark', '大失敗色')}
        {color('ink', '字的顏色')}
      </Section>
      <Section title="表面花紋" persistKey="verdict-cutin:surface">
        <ThumbChoice<SurfaceId>
          aria-label="表面花紋"
          options={opts(SURFACES, SURFACE_LABEL)}
          value={d.surface}
          onValueChange={(v) =>
            tool.edit((q) => {
              q.surface = v;
            })
          }
          draw={drawSurface}
          thumbWidth={THUMB}
          thumbHeight={THUMB}
          period={2.4}
        />
        <F.Slide label="花紋大小" min={40} max={250} unit="%" {...F.on('grain')} />
        <F.Slide
          label="深淺分成幾階"
          hint="0 是平滑的，越少越像版畫。"
          min={0}
          max={16}
          {...F.on('steps')}
        />
        <F.Slide
          label="中間的不透明度"
          hint="低一點會透出後面的場景。"
          min={20}
          max={100}
          unit="%"
          {...F.on('fill')}
        />
        <F.Slide label="傾斜" min={-90} max={90} unit="°" {...F.on('tilt')} />
      </Section>
    </div>
  );
}

export function MotionTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="順序" persistKey="verdict-cutin:motion">
        <F.Slide
          label="全長"
          min={1.5}
          max={8}
          step={0.1}
          unit="秒"
          get={(d) => d.seconds / 10}
          set={(d, v) => {
            d.seconds = Math.round(v * 10);
          }}
        />
        <F.Pick
          label="開頭"
          hint="劇本名出現時先亮起來的一角。"
          {...F.on('opening')}
          options={opts(OPENINGS, OPENING_LABEL)}
        />
        <F.Pick
          label="判定的字怎麼進來"
          {...F.on('arrival')}
          options={opts(ARRIVALS, ARRIVAL_LABEL)}
        />
        <F.Pick label="退場" {...F.on('exit')} options={opts(EXITS, EXIT_LABEL)} />
      </Section>
      <Section title="轉動與裝飾" persistKey="verdict-cutin:extras">
        <F.Slide label="花紋流動" min={0} max={300} unit="%" {...F.on('flow')} />
        <F.Slide label="轉動" min={0} max={300} unit="%" {...F.on('spin')} />
        <F.Switch label="外圈的細軌道" {...F.on('orbit')} />
        <F.Pick
          label="噴出的小東西"
          hint="有勾「噴出小東西」的判定才會出現。"
          {...F.on('particle')}
          options={opts(PARTICLES, PARTICLE_LABEL)}
        />
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種排法
        </Button>
      </Section>
    </div>
  );
}
