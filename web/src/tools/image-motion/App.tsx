/** 圖片動態產生器：一張透明的圖，加上登場、動作、效果、退場與文字。規格：docs/refactor/specs/image-motion.md */
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { type ReactNode, useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { POP_SHAPES, popShapeName } from '@/core/popfx';
import { charmOptions, METAL_LABEL, METALS } from '@/core/vector/charms';
import {
  Button,
  Chips,
  Field,
  FontPicker,
  IconButton,
  Notice,
  Section,
  Slider,
  Tabs,
  Toggle,
} from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { EffectGrid } from '@/ui/EffectGrid';
import { PictureMotionExport, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { MineSection, type Painter } from './MineSection';
import {
  assets,
  BACKGROUNDS,
  EASES,
  type EffectItem,
  entryColor,
  FITS,
  imageIds,
  MAX_EFFECT_TIMES,
  MAX_TIMES,
  type MotionDoc,
  newEffect,
  newMotion,
  SOURCES,
  SPOTS,
  tool,
} from './model';
import { PathField } from './PathField';
import { applyPart, PRESETS, type Preset, partPatch } from './presets';
import {
  EFFECT_IDS,
  EFFECTS,
  type EffectId,
  type EntryId,
  entryGroup,
  IN_IDS,
  isAround,
  MOTION_IDS,
  MOTIONS,
  type MotionId,
  type MotionItem,
  OUT_IDS,
  OWN_EASE,
  PHASES,
  type Phase,
  PIVOTS,
} from './rules';
import { type Art, motionClip, thumbPainter, timingOf, tiny } from './scene';
import {
  BACKDROP_LABEL,
  EASE_LABEL,
  EFFECT_GROUP,
  EFFECT_LABEL,
  ENTRY_GROUP,
  FIT_HINT,
  FIT_LABEL,
  IN_LABEL,
  MOTION_GROUP,
  MOTION_LABEL,
  OUT_LABEL,
  PHASE_LABEL,
  PIVOT_LABEL,
  S,
  SOURCE_LABEL,
  SPOT_LABEL,
} from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const EASE_OPTIONS = opts(EASES, EASE_LABEL);
const COLORS = [256, 128, 64, 0] as const;
/** CCFOLIA 的切入 1 MB、其他圖片 5 MB */
const LIMITS = [0, 1_000_000, 3_000_000, 5_000_000, 10_000_000] as const;
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOTIF_OPTIONS = POP_SHAPES.map((value) => ({ value, label: popShapeName(value) }));
const THUMB = { fps: 12, period: 1.8 };

const MOTION_OPTIONS = MOTION_IDS.map((value) => ({
  value,
  label: MOTION_LABEL[value],
  group: MOTION_GROUP[MOTIONS[value].group],
}));
const EFFECT_GROUPS = Object.values(EFFECT_GROUP);
const EFFECT_OPTIONS = EFFECT_IDS.map((value) => ({
  value,
  label: EFFECT_LABEL[value],
  group: EFFECT_GROUP[EFFECTS[value].group],
})).sort((a, b) => EFFECT_GROUPS.indexOf(a.group) - EFFECT_GROUPS.indexOf(b.group));
const entryItems = (ids: readonly EntryId[], label: Record<EntryId, string>) =>
  ids.map((value) => ({ value, label: label[value], group: ENTRY_GROUP[entryGroup(value)] }));
const IN_ITEMS = entryItems(IN_IDS, IN_LABEL);
const OUT_ITEMS = entryItems(OUT_IDS, OUT_LABEL);
const PRESET_ITEMS = PRESETS.map((p) => ({ value: p.id, label: p.name, group: p.group }));
const presetOf = (id: string) => PRESETS.find((p) => p.id === id) as Preset;

/* ---------- 示範用的縮圖 ---------- */

interface Demo {
  art: Art;
  playing: boolean;
  setPlaying: (v: boolean) => void;
}
type Patch<V extends string> = (v: V) => Partial<MotionDoc>;
const presetThumb: Patch<string> = (id) => partPatch(presetOf(id).part);
/* 幅度太小在縮圖上看不出來，示範時放大一點 */
const motionThumb: Patch<MotionId> = (id) => {
  const m = newMotion(id);
  const { unit } = MOTIONS[id];
  return {
    motions: [{ ...m, amount: unit === '%' ? m.amount * 1.8 : m.amount }],
    pathX: 40,
    pathY: 0,
    pathWay: 'back',
    pathFace: 'keep',
    main: THUMB.period,
  };
};
const effectThumb: Patch<EffectId> = (id) => ({
  effects: [newEffect(id)],
  /* 殘影、動態模糊要在動才看得到 */
  motions: id === 'after' || id === 'mblur' ? [{ ...newMotion('leftright'), amount: 22 }] : [],
  main: THUMB.period,
});
const inThumb: Patch<EntryId> = (id) => ({
  inKind: id,
  inSeconds: 1.1,
  main: 0.7,
});
const outThumb: Patch<EntryId> = (id) => ({
  outKind: id,
  outSeconds: 1.1,
  main: 0.5,
  gap: 0.2,
});
/** 圖換了才重做；其他設定不影響示範 */
function useThumb<V extends string>(art: Art, patch: Patch<V>) {
  const source = tool.use((d) => d.source);
  const charm = tool.use((d) => d.charm);
  const metal = tool.use((d) => d.metal);
  return useMemo(
    () => thumbPainter<V>({ ...tool.initial(), source, charm, metal }, art, patch),
    [art, source, charm, metal, patch],
  );
}
/** 用現在的圖畫「我的組合」 */
function usePainter(art: Art): Painter {
  const source = tool.use((d) => d.source);
  const charm = tool.use((d) => d.charm);
  const metal = tool.use((d) => d.metal);
  return useCallback(
    (patch) => thumbPainter<'mine'>({ ...tool.initial(), source, charm, metal }, art, patch),
    [art, source, charm, metal],
  );
}
function PlayToggle({ demo }: { demo: Demo }) {
  return (
    <Button size="sm" pressed={demo.playing} onClick={() => demo.setPlaying(!demo.playing)}>
      示範一直播放
    </Button>
  );
}

/* ---------- 圖片 ---------- */

function PictureTab({ demo }: { demo: Demo }) {
  const source = tool.use((d) => d.source);
  const image = tool.use((d) => d.image);
  const back = tool.use((d) => d.back);
  const fit = tool.use((d) => d.fit);
  const flips = tool.use((d) => d.motions.some((m) => MOTIONS[m.id].group === 'flip'));
  const backdrop = tool.use((d) => d.backdrop);
  const backdropImage = tool.use((d) => d.backdropImage);
  const thumb = useThumb(demo.art, presetThumb);
  const painter = usePainter(demo.art);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="要動的圖" persistKey="image-motion:picture">
        <F.Seg label="用什麼" {...F.on('source')} options={opts(SOURCES, SOURCE_LABEL)} />
        {source === 'image' && (
          <>
            <Field label="圖片" hint="去背的 PNG、WebP 最好看。">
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
            </Field>
            {(flips || back) && (
              <Field label="背面的圖" hint="不放時，翻過去是正面的鏡像。">
                <DocImage
                  cutout
                  library="item"
                  assets={assets}
                  value={back}
                  onChange={(v) =>
                    tool.edit((d) => {
                      d.back = v;
                    })
                  }
                />
              </Field>
            )}
          </>
        )}
        {source === 'charm' && (
          <>
            <F.Pick label="圖案" {...F.on('charm')} options={charmOptions()} />
            <F.Seg label="顏色" {...F.on('metal')} options={opts(METALS, METAL_LABEL)} />
          </>
        )}
        {source === 'text' && (
          <p className="m-0 text-sm text-muted">到「文字」那一頁寫字，字會跟著動。</p>
        )}
      </Section>
      <Section title="現成的組合" persistKey="image-motion:presets">
        <EffectGrid
          aria-label="現成的組合"
          items={PRESET_ITEMS}
          value={null}
          onValueChange={(id) => {
            if (id) tool.edit((d) => applyPart(d, presetOf(id).part));
          }}
          draw={thumb}
          thumbWidth={132}
          thumbHeight={96}
          minItemWidth={96}
          period={2.6}
          thumbFps={THUMB.fps}
          stillTime={0.62}
        />
      </Section>
      <MineSection painter={painter} />
      <Section title="大小" persistKey="image-motion:size">
        <F.Slide
          label="圖的長邊"
          hint="給 CCFOLIA 的棋子 320～480 就夠了。"
          min={48}
          max={1280}
          step={8}
          unit="px"
          {...F.on('side')}
        />
        <F.Seg label="畫面" hint={FIT_HINT[fit]} {...F.on('fit')} options={opts(FITS, FIT_LABEL)} />
        {fit === 'custom' && (
          <>
            <F.Num label="寬" min={32} max={1920} unit="px" {...F.on('width')} />
            <F.Num label="高" min={32} max={1920} unit="px" {...F.on('height')} />
          </>
        )}
        {fit !== 'auto' && (
          <>
            <F.Slide label="圖往右移" min={-100} max={100} unit="%" {...F.on('shiftX')} />
            <F.Slide label="圖往下移" min={-100} max={100} unit="%" {...F.on('shiftY')} />
          </>
        )}
      </Section>
      <Section title="背景" persistKey="image-motion:backdrop">
        <F.Seg
          label="背景"
          hint="會跟著匯出。要疊在別的畫面上就選透明。"
          {...F.on('backdrop')}
          options={opts(BACKGROUNDS, BACKDROP_LABEL)}
        />
        {backdrop === 'color' && <F.Color label="背景的顏色" {...F.on('backdropColor')} />}
        {backdrop === 'image' && (
          <Field label="背景的圖" hint="會填滿畫面，多的切掉。">
            <DocImage
              library="photo"
              assets={assets}
              value={backdropImage}
              onChange={(v) =>
                tool.edit((d) => {
                  d.backdropImage = v;
                })
              }
            />
          </Field>
        )}
      </Section>
      <PlaySection />
    </div>
  );
}
function PlaySection() {
  const d = tool.use((v) => v);
  const loose = d.loop && timingOf({ ...d, seam: true }).seam > 0;
  return (
    <Section title="播放" persistKey="image-motion:play">
      <F.Seg
        label="播幾次"
        get={(v) => (v.loop ? 'loop' : 'once')}
        set={(v, x) => {
          v.loop = x === 'loop';
        }}
        options={[
          { value: 'loop', label: '一直循環' },
          { value: 'once', label: '只播一次' },
        ]}
      />
      <F.Slide label="動作的長度" min={0.2} max={12} step={0.1} unit="秒" {...F.on('main')} />
      <F.Slide label="動之前先停" min={0} max={5} step={0.1} unit="秒" {...F.on('holdIn')} />
      <F.Slide label="動完再停" min={0} max={5} step={0.1} unit="秒" {...F.on('holdOut')} />
      <F.Slide label="最後空白" min={0} max={5} step={0.1} unit="秒" {...F.on('gap')} />
      {loose && (
        <>
          <F.Switch
            label="把尾巴接回開頭"
            hint="這一組的頭尾不一樣，最後會慢慢疊回第一格。"
            {...F.on('seam')}
          />
          {d.seam && (
            <F.Slide
              label="接的時間"
              min={0.1}
              max={2}
              step={0.1}
              unit="秒"
              {...F.on('seamSeconds')}
            />
          )}
        </>
      )}
    </Section>
  );
}

/* ---------- 登場、退場 ---------- */

function EntryTab({ side, demo }: { side: 'in' | 'out'; demo: Demo }) {
  const isIn = side === 'in';
  const kind = tool.use((d) => (isIn ? d.inKind : d.outKind));
  const thumb = useThumb(demo.art, isIn ? inThumb : outThumb);
  const own = OWN_EASE.has(kind);
  const color = tool.use((d) => entryColor(kind, isIn ? d.inColor : d.outColor));
  const moving = tool.use((d) => d.motions.length > 0);
  const name = isIn ? '登場' : '退場';
  return (
    <Section title={name} fixed actions={<PlayToggle demo={demo} />}>
      {kind !== 'none' && (
        <>
          <F.Slide
            label="時間"
            min={0.1}
            max={5}
            step={0.1}
            unit="秒"
            {...F.on(isIn ? 'inSeconds' : 'outSeconds')}
          />
          {!own && (
            <F.Pick label="快慢" {...F.on(isIn ? 'inEase' : 'outEase')} options={EASE_OPTIONS} />
          )}
          {kind === 'motif' && (
            <F.Pick label="圖案" {...F.on(isIn ? 'inMotif' : 'outMotif')} options={MOTIF_OPTIONS} />
          )}
          {color !== null && (
            <F.Color
              label="顏色"
              get={(d) => entryColor(kind, isIn ? d.inColor : d.outColor) ?? ''}
              set={(d, v) => {
                if (isIn) d.inColor = v;
                else d.outColor = v;
              }}
            />
          )}
          {moving && (
            <F.Switch
              label={`${name}時動作繼續`}
              hint={isIn ? '關掉時，到位之後才開始動。' : '關掉時，先停住再退場。'}
              {...F.on(isIn ? 'inMoves' : 'outMoves')}
            />
          )}
        </>
      )}
      <EffectGrid
        aria-label={name}
        items={isIn ? IN_ITEMS : OUT_ITEMS}
        value={kind}
        onValueChange={(v) => {
          if (v)
            tool.edit((d) => {
              /* 每一種有自己的預設顏色，換了就用新的 */
              if (isIn) Object.assign(d, { inKind: v, inColor: '' });
              else Object.assign(d, { outKind: v, outColor: '' });
            });
        }}
        draw={thumb}
        thumbWidth={96}
        thumbHeight={96}
        minItemWidth={84}
        period={THUMB.period}
        thumbFps={THUMB.fps}
        stillTime={isIn ? 0.3 : 0.55}
        animate={demo.playing ? 'always' : 'hover'}
      />
    </Section>
  );
}

/* ---------- 動作 ---------- */

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <Field label={label}>{children}</Field>;
}
function MotionCard({ item }: { item: MotionItem }) {
  const spec = MOTIONS[item.id];
  const set = (change: Partial<MotionItem>) =>
    tool.edit((d) => {
      const m = d.motions.find((v) => v.id === item.id);
      if (m) Object.assign(m, change);
    });
  const name = MOTION_LABEL[item.id];
  return (
    // biome-ignore lint/a11y/useSemanticElements: 一種動作的設定，不是表單分組
    <div
      role="group"
      aria-label={name}
      className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-surface-2 p-3"
    >
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{name}</span>
        <IconButton
          size="sm"
          label={`拿掉「${name}」`}
          icon={<X />}
          onClick={() =>
            tool.edit((d) => {
              d.motions = d.motions.filter((v) => v.id !== item.id);
            })
          }
        />
      </div>
      {spec.unit && (
        <Row label="幅度">
          <Slider
            min={0}
            max={spec.max}
            step={spec.unit === '%' ? 0.5 : 1}
            unit={spec.unit}
            value={item.amount}
            onChange={tool.gesture.live((amount: number) => set({ amount }))}
            onCommit={tool.gesture.commit}
          />
        </Row>
      )}
      {item.id === 'path' && <PathField />}
      <Row label={spec.group === 'shake' && item.id !== 'hit' ? '晃幾下' : '次數'}>
        <Slider
          min={1}
          max={spec.group === 'shake' && item.id !== 'hit' ? MAX_TIMES : 12}
          unit="次"
          value={item.times}
          onChange={tool.gesture.live((times: number) => set({ times }))}
          onCommit={tool.gesture.commit}
        />
      </Row>
    </div>
  );
}
/** 看「轉動的中心」的動作 */
const PIVOTED: ReadonlySet<MotionId> = new Set([
  'spin',
  'turnback',
  'sway',
  'breathe',
  'heartbeat',
  'jelly',
  'wind',
]);
function MotionTab({ demo }: { demo: Demo }) {
  const motions = tool.use((d) => d.motions);
  const thumb = useThumb(demo.art, motionThumb);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="用到的動作"
        fixed
        description="次數是整段裡做幾次；幅度的 100% 是圖的長邊。"
        actions={
          motions.length > 0 && (
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.motions = [];
                })
              }
            >
              全部拿掉
            </Button>
          )
        }
      >
        <F.Slide label="動作的長度" min={0.2} max={12} step={0.1} unit="秒" {...F.on('main')} />
        {motions.length ? (
          <>
            <F.Pick label="快慢" {...F.on('ease')} options={EASE_OPTIONS} />
            <F.Switch label="反方向" {...F.on('reverse')} />
            {motions.some((m) => PIVOTED.has(m.id)) && (
              <F.Seg
                label="轉動的中心"
                hint="搖晃、旋轉、放大縮小以哪裡為準。"
                {...F.on('pivot')}
                options={opts(PIVOTS, PIVOT_LABEL)}
              />
            )}
            {motions.map((m) => (
              <MotionCard key={m.id} item={m} />
            ))}
          </>
        ) : (
          <p className="m-0 text-sm text-muted">現在是靜止的。在下面點一種動作，可以選好幾種。</p>
        )}
      </Section>
      <Section title="選動作" fixed actions={<PlayToggle demo={demo} />}>
        <ThumbToggles
          aria-label="選動作"
          options={MOTION_OPTIONS}
          values={motions.map((m) => m.id)}
          onToggle={(id) =>
            tool.edit((d) => {
              const has = d.motions.some((m) => m.id === id);
              d.motions = has
                ? d.motions.filter((m) => m.id !== id)
                : [...d.motions, newMotion(id)];
            })
          }
          draw={thumb}
          dim={false}
          minItemWidth={84}
          {...THUMB}
          animate={demo.playing ? 'always' : 'hover'}
        />
      </Section>
    </div>
  );
}

/* ---------- 效果 ---------- */

/** 亂數是用來讓光忽明忽暗的效果 */
const FLICKER: ReadonlySet<EffectId> = new Set(['outline', 'tint', 'vivid', 'edges']);
function EffectCard({ item, index, count }: { item: EffectItem; index: number; count: number }) {
  const spec = EFFECTS[item.id];
  const name = EFFECT_LABEL[item.id];
  const at = (d: MotionDoc) => d.effects.find((v) => v.id === item.id) ?? item;
  const parts = tool.use((d) => d.inKind !== 'none' || d.outKind !== 'none');
  const swap = (by: 1 | -1) =>
    tool.edit((d) => {
      const [v] = d.effects.splice(index, 1);
      if (v) d.effects.splice(index + by, 0, v);
    });
  const bind = <K extends keyof EffectItem>(key: K) => ({
    get: (d: MotionDoc): EffectItem[K] => at(d)[key],
    set: (d: MotionDoc, v: EffectItem[K]) => {
      const e = d.effects.find((x) => x.id === item.id);
      if (e) e[key] = v;
    },
  });
  return (
    // biome-ignore lint/a11y/useSemanticElements: 一種效果的設定，不是表單分組
    <div
      role="group"
      aria-label={name}
      className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-surface-2 p-3"
    >
      <div className="flex items-center gap-1">
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{name}</span>
        <Toggle
          aria-label={`打開「${name}」`}
          checked={item.on}
          onCheckedChange={(on) => tool.edit((d) => bind('on').set(d, on))}
        />
        <IconButton
          size="sm"
          label={`「${name}」往前`}
          icon={<ArrowUp />}
          disabled={index === 0}
          onClick={() => swap(-1)}
        />
        <IconButton
          size="sm"
          label={`「${name}」往後`}
          icon={<ArrowDown />}
          disabled={index === count - 1}
          onClick={() => swap(1)}
        />
        <IconButton
          size="sm"
          label={`拿掉「${name}」`}
          icon={<X />}
          onClick={() =>
            tool.edit((d) => {
              d.effects = d.effects.filter((v) => v.id !== item.id);
            })
          }
        />
      </div>
      {item.on && (
        <>
          <F.Slide label="強度" min={0} max={100} unit="%" {...bind('strength')} />
          {!spec.steady && (
            <F.Slide label="次數" min={1} max={MAX_EFFECT_TIMES} unit="次" {...bind('times')} />
          )}
          {spec.random !== undefined && (
            <F.Slide
              label={FLICKER.has(item.id) ? '忽明忽暗' : '不規則'}
              min={0}
              max={100}
              unit="%"
              {...bind('random')}
            />
          )}
          {spec.color && <F.Color label="顏色" {...bind('color')} />}
          {parts && (
            <Field label="用在哪一段">
              <Chips
                aria-label={`「${name}」用在哪一段`}
                items={PHASES.map((value) => ({ value, label: PHASE_LABEL[value] }))}
                values={item.phases}
                onPick={(v) =>
                  tool.edit((d) => {
                    const now = at(d).phases;
                    const next = PHASES.filter((p) => (p === (v as Phase)) !== now.includes(p));
                    /* 至少留一段 */
                    if (next.length) bind('phases').set(d, next);
                  })
                }
              />
            </Field>
          )}
        </>
      )}
    </div>
  );
}
function EffectTab({ demo }: { demo: Demo }) {
  const effects = tool.use((d) => d.effects);
  const thumb = useThumb(demo.art, effectThumb);
  const random = effects.some((e) => EFFECTS[e.id].random !== undefined || isAround(e.id));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="用到的效果"
        fixed
        description="照順序一個一個加上去；換順序，樣子會不一樣。"
        actions={
          effects.length > 0 && (
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.effects = [];
                })
              }
            >
              全部拿掉
            </Button>
          )
        }
      >
        {effects.length ? (
          effects.map((e, i) => <EffectCard key={e.id} item={e} index={i} count={effects.length} />)
        ) : (
          <p className="m-0 text-sm text-muted">還沒有效果。在下面點一種，可以選好幾種。</p>
        )}
        {random && <Reseed />}
      </Section>
      <Section title="選效果" fixed actions={<PlayToggle demo={demo} />}>
        <ThumbToggles
          aria-label="選效果"
          options={EFFECT_OPTIONS}
          values={effects.map((e) => e.id)}
          onToggle={(id) =>
            tool.edit((d) => {
              const has = d.effects.some((e) => e.id === id);
              d.effects = has
                ? d.effects.filter((e) => e.id !== id)
                : [...d.effects, newEffect(id)];
            })
          }
          draw={thumb}
          dim={false}
          minItemWidth={84}
          {...THUMB}
          animate={demo.playing ? 'always' : 'hover'}
        />
      </Section>
    </div>
  );
}
const Reseed = () => (
  <Button
    onClick={() =>
      tool.edit((d) => {
        d.seed = (d.seed % 99999) + 1;
      })
    }
  >
    換一種亂數
  </Button>
);

/* ---------- 文字 ---------- */

function TextTab() {
  const source = tool.use((d) => d.source);
  const font = tool.use((d) => d.font);
  const text = tool.use((d) => d.text);
  return (
    <Section title="文字" fixed>
      <F.Text
        label="寫什麼"
        hint="可以換行；空著就沒有字。"
        rows={2}
        maxLength={80}
        testId="motion-text"
        {...F.on('text')}
      />
      <Field label="字型">
        <FontPicker
          value={font}
          previewText={text.trim() || '獲得道具！'}
          onChange={(v) =>
            tool.edit((d) => {
              d.font = { ...v };
            })
          }
        />
      </Field>
      <F.Slide label="字的大小" min={4} max={60} unit="%" {...F.on('textSize')} />
      <F.Color label="字的顏色" {...F.on('textColor')} />
      <F.Color label="外框的顏色" {...F.on('textStroke')} />
      <F.Slide label="外框的粗細" min={0} max={40} unit="%" {...F.on('textStrokeWidth')} />
      {source !== 'text' && (
        <>
          <F.Seg label="位置" {...F.on('textSpot')} options={opts(SPOTS, SPOT_LABEL)} />
          <F.Slide label="離圖多遠" min={-40} max={60} unit="%" {...F.on('textGap')} />
          <F.Switch
            label="跟著圖一起動"
            hint="關掉時字停在原地，只跟著淡入淡出。"
            {...F.on('textMoves')}
          />
        </>
      )}
    </Section>
  );
}

/* ---------- 整頁 ---------- */

export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const front = (d.image && bitmaps.get(d.image.id)) || null;
  const back = (d.back && bitmaps.get(d.back.id)) || null;
  const backdrop = (d.backdropImage && bitmaps.get(d.backdropImage.id)) || null;
  const fonts = usePictureFonts(d.text ? [[d.font.family, d.font.weight]] : [], d.text);
  // biome-ignore lint/correctness/useExhaustiveDependencies: fonts 變了要重畫
  const clip = useMemo(
    () => motionClip(d, { front, back }, backdrop),
    [d, front, back, backdrop, fonts],
  );
  const small = useMemo<Art>(
    () => ({ front: tiny(front, 160), back: tiny(back, 160) }),
    [front, back],
  );
  const [playing, setPlaying] = useState(() => !calm());
  const demo: Demo = { art: small, playing, setPlaying };
  const playback = useClipPlayback(clip, d.loop ? 0 : 0.8);
  const waiting = d.source === 'image' && !d.image;
  const nothing = d.source === 'text' && !d.text.trim();
  const name = useCallback(() => {
    const own =
      d.source === 'image' ? d.image?.name.replace(/\.[^.]+$/, '') : d.text.split('\n')[0];
    return own?.trim() ? `${own.trim()}-動態` : S.name;
  }, [d]);
  return (
    <DocToolShell
      pictureFonts={false}
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="picture"
          items={[
            { value: 'picture', label: '圖片', content: <PictureTab demo={demo} /> },
            { value: 'in', label: '登場', content: <EntryTab side="in" demo={demo} /> },
            { value: 'motion', label: '動作', content: <MotionTab demo={demo} /> },
            { value: 'effect', label: '效果', content: <EffectTab demo={demo} /> },
            { value: 'out', label: '退場', content: <EntryTab side="out" demo={demo} /> },
            { value: 'text', label: '文字', content: <TextTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureMotionExport
                  clip={clip}
                  name={name()}
                  playback={playback}
                  format="apng"
                  fps={20}
                  fpsOptions={[10, 12, 15, 20, 24, 30]}
                  fixedPlays={d.loop ? 0 : 1}
                  colorOptions={COLORS}
                  webpQuality={0.8}
                  sequence
                  maxBytesOptions={LIMITS}
                />
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          {waiting && <Notice>還沒放圖，先用內建圖案示範。</Notice>}
          {nothing && <Notice>還沒寫字。到「文字」那一頁寫。</Notice>}
          {clip.cut && (
            <Notice tone="warning">
              有東西會超出畫面、被切掉。把「畫面」改成「自動留邊」，或把圖縮小。
            </Notice>
          )}
          <PictureMotionStage
            clip={clip}
            playback={playback}
            label={`${S.name}預覽`}
            testId="motion-canvas"
            speed
            surface="plain"
            defaultBackground={{ kind: 'dark' }}
          />
        </div>
      }
    />
  );
}
