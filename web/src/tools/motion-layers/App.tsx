/** 動態圖形編排：一層一層排登場、動作、變化與退場，存成透明的動圖。規格：docs/refactor/specs/motion-layers.md */

import {
  Clapperboard,
  Copy,
  Image as ImageIcon,
  Plus,
  Shapes,
  Shield,
  Trash2,
  Type,
  Waves,
  X,
} from 'lucide-react';
import { type ReactNode, useCallback, useDeferredValue, useMemo, useState } from 'react';
import { movingSeconds, useAssetBitmaps, useAssetImage } from '@/core/assets';
import { EASING_CHOICES } from '@/core/timeline';
import { emblemName } from '@/core/vector/emblems';
import {
  Button,
  Chips,
  Field,
  FileDrop,
  FontPicker,
  IconButton,
  LayerList,
  Notice,
  playbackShortcuts,
  Section,
  Slider,
  Tabs,
  usePlaybackTime,
  useToast,
} from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { EffectGrid } from '@/ui/EffectGrid';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureMotionExport, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { clipSample, polishTab, usePictureDoc, usePolishedClip } from '@/ui/Polish';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { usePictureFonts } from '@/ui/usePictureFonts';
import type { Playback } from '@/ui/usePlayback';
import { useLottieFilms } from './films';
import { FLOW_IDS } from './flow';
import { LottieError, readLottieFile } from './lottie';
import {
  ALIGNS,
  assetIds,
  assets,
  BLENDS,
  freshId,
  KIND_NAME,
  KINDS,
  type Kind,
  type Layer,
  layerName,
  MAX_COPIES,
  MAX_LAYERS,
  MAX_SECONDS,
  type MotionDoc,
  newLayer,
  PAINTS,
  setDuration,
  tool,
  UNITS,
} from './model';
import { isLine, OUTLINE_GROUPS, type OutlineId, outlineLabel } from './outlines';
import { PRESETS, presetDoc, presetOf } from './presets';
import {
  ARRANGES,
  ENTRY_IDS,
  type EntryId,
  lookAt,
  MAX_STEPS,
  MAX_TIMES,
  MOVE_IDS,
  MOVES,
  type MoveItem,
  newMove,
  ORDERS,
  STEP_KEYS,
  type Step,
  type StepKey,
  sortedSteps,
} from './rules';
import { buildScene } from './scene';
import {
  ALIGN_LABEL,
  ARRANGE_LABEL,
  BLEND_LABEL,
  ENTRY_LABEL,
  FLOW_LABEL,
  MOVE_LABEL,
  ORDER_LABEL,
  OUT_LABEL,
  PAINT_LABEL,
  S,
  STEP_LABEL,
  UNIT_LABEL,
} from './strings';
import { Timeline } from './Timeline';
import { inThumb, moveThumb, outThumb, presetThumb, shapeThumb } from './thumbs';

const F = createDocFields(tool);
const files = docAssets(tool, assets, assetIds);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const EASE_OPTIONS = EASING_CHOICES.map((e) => ({ ...e }));
const SHAPE_ITEMS = OUTLINE_GROUPS.flatMap((g) =>
  g.ids.map((value) => ({ value, label: outlineLabel(value), group: g.label })),
);
const SHAPE_OPTIONS = OUTLINE_GROUPS.map((g) => ({
  label: g.label,
  options: g.ids.map((value) => ({ value, label: outlineLabel(value) })),
}));
const IN_ITEMS = opts(ENTRY_IDS, ENTRY_LABEL);
const OUT_ITEMS = opts(ENTRY_IDS, OUT_LABEL);
const PRESET_ITEMS = PRESETS.map((p) => ({ value: p.id, label: p.name, group: p.group }));
const SIZES = [
  { value: '1280x720', label: '橫 1280 × 720' },
  { value: '960x720', label: '橫 960 × 720' },
  { value: '720x720', label: '方 720 × 720' },
  { value: '480x480', label: '方 480 × 480' },
  { value: '720x1280', label: '直 720 × 1280' },
  { value: '1920x1080', label: '橫 1920 × 1080' },
];
const KIND_ICON: Record<Kind, ReactNode> = {
  text: <Type />,
  shape: <Shapes />,
  emblem: <Shield />,
  flow: <Waves />,
  image: <ImageIcon />,
  lottie: <Clapperboard />,
};
const nameOf = (l: Layer) => layerName(l, outlineLabel(l.shape), emblemName(l.emblem));
/** 剛打開、換範例時先選最前面的文字：最常改的就是字 */
const firstPick = (): string | null => {
  const { layers } = tool.now();
  return (layers.findLast((l) => l.kind === 'text') ?? layers.at(-1))?.id ?? null;
};
const SPARE = newLayer('shape', '', 1);
const COLORS = [256, 128, 64, 0] as const;

/** 一層的欄位：讀寫接到現在選的那一層 */
function bind(id: string) {
  const at = (d: MotionDoc) => d.layers.find((l) => l.id === id);
  return {
    on: <K extends keyof Layer>(key: K) => ({
      get: (d: MotionDoc): Layer[K] => (at(d) ?? SPARE)[key],
      set: (d: MotionDoc, v: Layer[K]) => {
        const l = at(d);
        if (l) l[key] = v;
      },
    }),
    put: <K extends keyof Layer>(key: K, v: Layer[K]) =>
      tool.edit((d) => {
        const l = at(d);
        if (l) l[key] = v;
      }),
    edit: (f: (l: Layer, d: MotionDoc) => void) =>
      tool.edit((d) => {
        const l = at(d);
        if (l) f(l, d);
      }),
  };
}
type Bound = ReturnType<typeof bind>;

/* ---------- 範例 ---------- */

const drawPreset = (ctx: CanvasRenderingContext2D, id: string, t: number) => {
  const p = presetOf(id);
  if (p) presetThumb(ctx, p, t);
};
function PresetTab({ onApplied }: { onApplied: () => void }) {
  return (
    <Section title="範例" fixed description="套用之後每一層都可以改；按錯了用復原。">
      <EffectGrid
        aria-label="範例"
        items={PRESET_ITEMS}
        value={null}
        onValueChange={(id) => {
          const p = id && presetOf(id);
          if (!p) return;
          tool.replace(presetDoc(p));
          onApplied();
        }}
        draw={drawPreset}
        thumbWidth={144}
        thumbHeight={88}
        minItemWidth={112}
        period={3}
        thumbFps={15}
        stillTime={0.55}
      />
    </Section>
  );
}

/* ---------- 圖層 ---------- */

/** 複製一層，放在它的正上面；回傳新的 id（滿了就不加） */
function duplicate(id: string): string | null {
  const { layers } = tool.now();
  const i = layers.findIndex((l) => l.id === id);
  const from = layers[i];
  if (!from || layers.length >= MAX_LAYERS) return null;
  const next = freshId(layers, 'l');
  tool.edit((d) => {
    d.layers.splice(i + 1, 0, { ...structuredClone(from), id: next });
  });
  return next;
}

function LayersTab({
  sel,
  setSel,
  playback,
}: {
  sel: string | null;
  setSel: (id: string | null) => void;
  playback: Playback;
}) {
  const layers = tool.use((d) => d.layers);
  const duration = tool.use((d) => d.duration);
  const full = layers.length >= MAX_LAYERS;
  const top = [...layers].reverse();
  const add = (kind: Kind) => {
    const id = freshId(layers, 'l');
    tool.edit((d) => {
      d.layers.push(newLayer(kind, id, d.duration));
    });
    setSel(id);
  };
  const copy = (id: string) => {
    const next = duplicate(id);
    if (next) setSel(next);
  };
  const layer = layers.find((l) => l.id === sel);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="圖層" fixed description="最上面的在最前面；拖曳換順序。">
        {/* biome-ignore lint/a11y/useSemanticElements: 一排按鈕，不是表單分組 */}
        <div role="group" aria-label="加一層" className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <Button key={k} size="sm" icon={KIND_ICON[k]} disabled={full} onClick={() => add(k)}>
              {k === 'lottie' ? '加 Lottie' : `加${KIND_NAME[k]}`}
            </Button>
          ))}
        </div>
        <LayerList
          aria-label="圖層清單"
          items={top.map((l) => ({
            id: l.id,
            name: nameOf(l),
            visible: l.on,
            meta: `${KIND_NAME[l.kind]}・${l.start.toFixed(1)}–${l.end.toFixed(1)} 秒`,
          }))}
          selectedId={sel}
          onSelect={setSel}
          onMove={(from, to) =>
            tool.edit((d) => {
              const n = d.layers.length - 1;
              const [v] = d.layers.splice(n - from, 1);
              if (v) d.layers.splice(n - to, 0, v);
            })
          }
          onMoveStart={tool.gesture.begin}
          onMoveEnd={tool.gesture.commit}
          onVisibleChange={(id, v) => bind(id).put('on', v)}
          empty="還沒有圖層。按上面的按鈕加一層。"
          renderActions={(item) => (
            <>
              <IconButton
                size="sm"
                label={`複製「${item.name}」`}
                icon={<Copy />}
                disabled={full}
                onClick={() => copy(item.id)}
              />
              <IconButton
                size="sm"
                label={`刪掉「${item.name}」`}
                icon={<Trash2 />}
                onClick={() => {
                  tool.edit((d) => {
                    d.layers = d.layers.filter((l) => l.id !== item.id);
                  });
                  if (sel === item.id) setSel(null);
                }}
              />
            </>
          )}
        />
        {full && <p className="m-0 text-sm text-muted">最多 {MAX_LAYERS} 層。</p>}
      </Section>
      {layer ? (
        <LayerEditor key={layer.id} l={layer} duration={duration} playback={playback} />
      ) : (
        layers.length > 0 && <p className="m-0 text-sm text-muted">點一層來改它。</p>
      )}
    </div>
  );
}
function LayerEditor({
  l,
  duration,
  playback,
}: {
  l: Layer;
  duration: number;
  playback: Playback;
}) {
  const b = useMemo(() => bind(l.id), [l.id]);
  return (
    <section aria-label={`「${nameOf(l)}」的設定`} className="flex min-w-0 flex-col gap-3">
      <Tabs
        aria-label="這一層的設定"
        defaultValue="content"
        items={[
          { value: 'content', label: '內容', content: <ContentPart l={l} b={b} /> },
          {
            value: 'in',
            label: '登場',
            content: <EntryPart side="in" l={l} b={b} duration={duration} />,
          },
          { value: 'move', label: '動作', content: <MovePart l={l} b={b} /> },
          { value: 'step', label: '變化', content: <StepPart l={l} b={b} playback={playback} /> },
          {
            value: 'out',
            label: '退場',
            content: <EntryPart side="out" l={l} b={b} duration={duration} />,
          },
          { value: 'look', label: '質感', content: <LookPart l={l} b={b} /> },
        ]}
      />
    </section>
  );
}

/** 自己會動的東西（Lottie、動圖）：速度、要不要重播、總長對齊 */
function PlayedPart({ b, long }: { b: Bound; long: number }) {
  const duration = tool.use((d) => d.duration);
  return (
    <>
      <F.Slide label="速度" min={10} max={400} step={5} unit="%" {...b.on('speed')} />
      <F.Switch label="播完從頭再播" {...b.on('again')} />
      {Math.abs(duration - long) > 0.01 && long >= 0.5 && long <= MAX_SECONDS && (
        <Button size="sm" onClick={() => tool.edit((d) => setDuration(d, long))}>
          總長改成和它一樣（{long} 秒）
        </Button>
      )}
    </>
  );
}
function MovingPart({ l, b }: { l: Layer; b: Bound }) {
  const { bitmap } = useAssetImage(assets, l.image?.id);
  const seconds = movingSeconds(bitmap);
  if (!seconds) return null;
  return <PlayedPart b={b} long={Math.round((seconds / l.speed) * 1000) / 10} />;
}

function ContentPart({ l, b }: { l: Layer; b: Bound }) {
  const lines = l.kind === 'shape' && isLine(l.shape);
  const drawn = l.kind === 'text' || l.kind === 'shape' || l.kind === 'emblem';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={KIND_NAME[l.kind]} fixed>
        {l.kind === 'text' && (
          <>
            <F.Text
              label="寫什麼"
              hint="可以換行。"
              rows={2}
              maxLength={200}
              testId="layer-text"
              {...b.on('text')}
            />
            <Field label="字型">
              <FontPicker
                value={l.font}
                previewText={l.text.trim() || '文字'}
                onChange={(v) => b.put('font', { ...v })}
              />
            </Field>
            <F.Seg label="對齊" {...b.on('align')} options={opts(ALIGNS, ALIGN_LABEL)} />
            <F.Slide label="字距" min={-40} max={200} unit="%" {...b.on('spacing')} />
            {l.text.includes('\n') && (
              <F.Slide label="行高" min={60} max={300} unit="%" {...b.on('leading')} />
            )}
          </>
        )}
        {l.kind === 'emblem' && (
          <Field label="紋樣">
            <EmblemPicker value={l.emblem} onChange={(v) => v && b.put('emblem', v)} />
          </Field>
        )}
        {l.kind === 'image' && (
          <>
            <Field label="圖片" hint="去背的 PNG、WebP 最好看；動圖（APNG、GIF、WebP）也會動。">
              <DocImage
                cutout
                library="item"
                assets={assets}
                value={l.image}
                onChange={(v) => b.put('image', v)}
              />
            </Field>
            <MovingPart l={l} b={b} />
          </>
        )}
        {l.kind === 'lottie' && <LottiePart l={l} b={b} />}
        {l.kind === 'flow' && (
          <>
            <F.Seg
              label="樣子"
              columns={3}
              {...b.on('flow')}
              options={opts(FLOW_IDS, FLOW_LABEL)}
            />
            <F.Slide
              label={l.flow === 'glass' ? '幾條玻璃' : '細密'}
              min={1}
              max={24}
              {...b.on('cells')}
            />
            <F.Slide label="亮線" min={0} max={100} unit="%" {...b.on('shine')} />
            <F.Slide
              label="流動幾次"
              hint="整段動畫裡流動幾輪；越多越快。"
              min={1}
              max={12}
              unit="次"
              {...b.on('flowTimes')}
            />
          </>
        )}
        <F.Text label="這一層的名字" hint="空著就用內容當名字。" maxLength={30} {...b.on('name')} />
      </Section>
      {(l.kind === 'shape' || l.kind === 'flow') && (
        <Section
          title={l.kind === 'flow' ? '外形' : '選圖形'}
          persistKey="motion-layers:shape"
          defaultOpen={false}
          summary={outlineLabel(l.shape)}
        >
          <EffectGrid<OutlineId>
            aria-label="選圖形"
            items={l.kind === 'flow' ? SHAPE_ITEMS.filter((s) => !isLine(s.value)) : SHAPE_ITEMS}
            value={l.shape}
            onValueChange={(v) => v && b.put('shape', v)}
            draw={shapeThumb}
            thumbWidth={64}
            thumbHeight={52}
            minItemWidth={72}
            animate="none"
          />
        </Section>
      )}
      <Section title="位置與大小" persistKey="motion-layers:place">
        <F.Slide
          label={l.kind === 'text' ? '字的大小' : '大小'}
          hint="畫面短邊的百分比。"
          min={1}
          max={200}
          step={0.5}
          unit="%"
          {...b.on('size')}
        />
        {(l.kind === 'shape' || l.kind === 'flow') && (
          <F.Slide label="高是寬的" min={1} max={400} unit="%" {...b.on('ratio')} />
        )}
        <F.Slide label="左右" min={-20} max={120} step={0.5} unit="%" {...b.on('x')} />
        <F.Slide label="上下" min={-20} max={120} step={0.5} unit="%" {...b.on('y')} />
        <F.Slide label="角度" min={-180} max={180} unit="°" {...b.on('turn')} />
      </Section>
      {l.kind === 'flow' ? (
        <Section title="顏色" persistKey="motion-layers:color">
          <F.Color label="暗的地方" {...b.on('color')} />
          <F.Color label="中間" {...b.on('color2')} />
          <F.Color label="亮的地方" {...b.on('color3')} />
        </Section>
      ) : (
        drawn && (
          <Section title="顏色" persistKey="motion-layers:color">
            {!lines && (
              <F.Seg label="畫法" {...b.on('paint')} options={opts(PAINTS, PAINT_LABEL)} />
            )}
            <F.Color label="顏色" {...b.on('color')} />
            <F.Switch label="漸層" {...b.on('gradient')} />
            {l.gradient && (
              <>
                <F.Color label="漸層的另一頭" {...b.on('color2')} />
                <F.Slide label="漸層的方向" min={0} max={360} unit="°" {...b.on('gradientTurn')} />
              </>
            )}
            {!lines && l.paint === 'both' && <F.Color label="框的顏色" {...b.on('lineColor')} />}
            {(lines || l.paint !== 'fill' || l.inKind === 'draw' || l.outKind === 'draw') && (
              <F.Slide
                label="線的粗細"
                min={0.1}
                max={30}
                step={0.1}
                unit="%"
                {...b.on('lineWidth')}
              />
            )}
            {(lines || l.paint !== 'fill') && l.kind !== 'emblem' && (
              <F.Slide
                label="虛線的長度"
                hint="0 是實線。"
                min={0}
                max={30}
                step={0.2}
                unit="%"
                {...b.on('dash')}
              />
            )}
          </Section>
        )
      )}
      {l.kind !== 'text' && (
        <Section
          title="複製很多個"
          persistKey="motion-layers:copies"
          summary={l.copies > 1 ? `${l.copies} 個` : '1 個'}
        >
          <F.Slide label="幾個" min={1} max={MAX_COPIES} unit="個" {...b.on('copies')} />
          {l.copies > 1 && (
            <>
              <F.Pick label="怎麼排" {...b.on('arrange')} options={opts(ARRANGES, ARRANGE_LABEL)} />
              <F.Slide
                label={l.arrange === 'nest' ? '差多少' : '間隔'}
                hint={l.arrange === 'nest' ? undefined : '自己大小的百分比。'}
                min={0}
                max={l.arrange === 'random' || l.gap > 1000 ? 5000 : 1000}
                step={5}
                unit="%"
                {...b.on('gap')}
              />
              {(l.arrange === 'ring' || l.arrange === 'random') && (
                <F.Switch
                  label={l.arrange === 'ring' ? '朝外' : '各自轉一個角度'}
                  {...b.on('face')}
                />
              )}
            </>
          )}
        </Section>
      )}
    </div>
  );
}
function LottiePart({ l, b }: { l: Layer; b: Bound }) {
  const toast = useToast();
  const long = Math.round((l.film / (l.speed / 100)) * 100) / 100;
  return (
    <>
      <Field label="Lottie 檔" hint="After Effects 等軟體存出來的動畫。使用前先看檔案的授權。">
        <div className="flex min-w-0 flex-col gap-2">
          <FileDrop
            label="拖放 .json 或 .lottie"
            accept=".json,.lottie,application/json"
            paste="focus"
            compact
            onReject={() => toast({ title: '只收 .json 和 .lottie', tone: 'warning' })}
            onFiles={async ([file]) => {
              if (!file) return;
              try {
                const { text, info, missing } = await readLottieFile(file);
                const added = await assets.add(new Blob([text], { type: 'application/json' }));
                b.edit((x) => {
                  x.lottie = {
                    id: added.id,
                    name: file.name,
                    width: info.width,
                    height: info.height,
                  };
                  x.film = Math.max(0.01, Math.round(info.seconds * 100) / 100);
                });
                if (!added.persisted)
                  toast({ title: '這個檔案沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
                if (missing)
                  toast({
                    title: `有 ${missing} 張圖沒有包在檔案裡，會變成空白`,
                    description: '存檔時選「把圖片包進 JSON」就會有。',
                    tone: 'warning',
                  });
              } catch (e) {
                toast({
                  title: `讀不了「${file.name}」`,
                  description: e instanceof LottieError ? e.message : undefined,
                  tone: 'danger',
                });
              }
            }}
          />
          {l.lottie && (
            <span className="truncate text-sm">
              {l.lottie.name}（{l.lottie.width} × {l.lottie.height}，{l.film} 秒）
            </span>
          )}
        </div>
      </Field>
      {l.lottie && <PlayedPart b={b} long={long} />}
    </>
  );
}

function EntryPart({
  side,
  l,
  b,
  duration,
}: {
  side: 'in' | 'out';
  l: Layer;
  b: Bound;
  duration: number;
}) {
  const isIn = side === 'in';
  const kind = isIn ? l.inKind : l.outKind;
  const many = l.kind === 'text' ? l.unit !== 'all' : l.copies > 1;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={isIn ? '登場' : '退場'} fixed>
        {isIn ? (
          <F.Slide
            label="幾秒出現"
            min={0}
            max={duration - 0.1}
            step={0.05}
            unit="秒"
            get={b.on('start').get}
            set={(d, v) => {
              b.on('start').set(d, v);
              const end = b.on('end');
              if (end.get(d) < v + 0.1) end.set(d, Math.min(duration, v + 0.1));
            }}
          />
        ) : (
          <F.Slide
            label="幾秒離開"
            hint={kind === 'none' && l.end >= duration ? '留到最後。' : '在這個時間之前走完。'}
            min={0.1}
            max={duration}
            step={0.05}
            unit="秒"
            get={b.on('end').get}
            set={(d, v) => {
              b.on('end').set(d, v);
              const start = b.on('start');
              if (start.get(d) > v - 0.1) start.set(d, Math.max(0, v - 0.1));
            }}
          />
        )}
        {kind !== 'none' && (
          <>
            <F.Slide
              label="花幾秒"
              min={0.05}
              max={5}
              step={0.05}
              unit="秒"
              {...b.on(isIn ? 'inSeconds' : 'outSeconds')}
            />
            <F.Pick label="快慢" {...b.on(isIn ? 'inEase' : 'outEase')} options={EASE_OPTIONS} />
          </>
        )}
        {l.kind === 'text' && (
          <F.Seg label="一次動多少" {...b.on('unit')} options={opts(UNITS, UNIT_LABEL)} />
        )}
        {many && (
          <>
            <F.Slide
              label="一個接一個，隔"
              hint={kind === 'none' && isIn ? '「直接出現」加上間隔，就是打字的效果。' : undefined}
              min={0}
              max={1}
              step={0.01}
              unit="秒"
              {...b.on('cascade')}
            />
            {l.cascade > 0 && (
              <F.Pick label="順序" {...b.on('order')} options={opts(ORDERS, ORDER_LABEL)} />
            )}
          </>
        )}
        <EffectGrid<EntryId>
          aria-label={isIn ? '登場' : '退場'}
          items={isIn ? IN_ITEMS : OUT_ITEMS}
          value={kind}
          onValueChange={(v) => v && b.put(isIn ? 'inKind' : 'outKind', v)}
          draw={isIn ? inThumb : outThumb}
          thumbWidth={96}
          thumbHeight={72}
          minItemWidth={84}
          period={1.8}
          thumbFps={20}
          stillTime={isIn ? 0.36 : 0.72}
        />
      </Section>
    </div>
  );
}

function MoveCard({ m, b }: { m: MoveItem; b: Bound }) {
  const spec = MOVES[m.id];
  const name = MOVE_LABEL[m.id];
  const set = (o: Partial<MoveItem>) =>
    b.edit((l) => {
      const v = l.moves.find((x) => x.id === m.id);
      if (v) Object.assign(v, o);
    });
  return (
    <Card
      name={name}
      onRemove={() =>
        b.edit((l) => {
          l.moves = l.moves.filter((x) => x.id !== m.id);
        })
      }
    >
      {spec.unit && (
        <Field label={m.id === 'trace' ? '亮的長度' : '幅度'}>
          <Slider
            min={0}
            max={spec.max}
            step={spec.max < 100 ? 0.5 : 1}
            unit={spec.unit}
            value={m.amount}
            onChange={tool.gesture.live((amount: number) => set({ amount }))}
            onCommit={tool.gesture.commit}
          />
        </Field>
      )}
      <Field label="次數">
        <Slider
          min={1}
          max={m.id === 'shake' ? MAX_TIMES : 20}
          inputMax={MAX_TIMES}
          unit="次"
          value={m.times}
          onChange={tool.gesture.live((times: number) => set({ times }))}
          onCommit={tool.gesture.commit}
        />
      </Field>
    </Card>
  );
}
function Card({
  name,
  onRemove,
  children,
}: {
  name: string;
  onRemove: () => void;
  children: ReactNode;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: 一項設定，不是表單分組
    <div
      role="group"
      aria-label={name}
      className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-surface-2 p-3"
    >
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{name}</span>
        <IconButton size="sm" label={`拿掉「${name}」`} icon={<X />} onClick={onRemove} />
      </div>
      {children}
    </div>
  );
}
function MovePart({ l, b }: { l: Layer; b: Bound }) {
  const many = l.kind === 'text' ? l.unit === 'char' : l.copies > 1;
  const list = MOVE_IDS.filter((id) => l.kind === 'shape' || !MOVES[id].shapeOnly);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="一直做的動作"
        fixed
        description="次數是整段動畫裡做幾次，所以循環一定接得起來。"
      >
        {l.moves.map((m) => (
          <MoveCard key={m.id} m={m} b={b} />
        ))}
        {!l.moves.length && (
          <p className="m-0 text-sm text-muted">現在停著不動。點下面的動作，可以選好幾種。</p>
        )}
        {many && l.moves.length > 0 && (
          <F.Slide
            label="彼此錯開"
            hint="0 是一起動；100% 像波浪一樣傳過去。"
            min={0}
            max={400}
            step={5}
            unit="%"
            {...b.on('spread')}
          />
        )}
        <ThumbToggles
          aria-label="選動作"
          options={opts(list, MOVE_LABEL)}
          values={l.moves.map((m) => m.id)}
          onToggle={(id) =>
            b.edit((x) => {
              if (x.moves.some((m) => m.id === id)) {
                x.moves = x.moves.filter((m) => m.id !== id);
                return;
              }
              x.moves = [...x.moves, newMove(id)];
              /* 這兩種只看得到線：實心的圖形先換成線，實線先換成虛線 */
              if (MOVES[id].shapeOnly && x.paint === 'fill') x.paint = 'line';
              if (id === 'march' && !x.dash) x.dash = 5;
            })
          }
          draw={(ctx, id, t = 0) => moveThumb(ctx, id, t)}
          dim={false}
          minItemWidth={84}
          period={1.8}
          fps={20}
          stillTime={0.2}
          animate="hover"
        />
      </Section>
    </div>
  );
}

const has = (s: Step, k: StepKey) => (k === 'place' ? s.x !== undefined : s[k] !== undefined);
function StepPart({ l, b, playback }: { l: Layer; b: Bound; playback: Playback }) {
  const keys = STEP_KEYS.filter(
    (k) =>
      (k !== 'shape' || l.kind === 'shape' || l.kind === 'flow') &&
      (k !== 'color' || (l.kind !== 'image' && l.kind !== 'lottie')),
  );
  const add = () => {
    const last = sortedSteps(l.steps).at(-1);
    const now = Math.round(playback.clock.time * 20) / 20;
    const at = Math.min(
      l.end - 0.1,
      Math.max(
        l.start,
        playback.playing || now <= 0 ? (last ? last.at + last.seconds + 0.3 : l.start + 1) : now,
      ),
    );
    b.edit((x) => {
      const look = lookAt(x, sortedSteps(x.steps), 9999);
      x.steps.push({
        id: freshId(x.steps, 's'),
        at: Math.round(at * 100) / 100,
        seconds: 0.6,
        ease: 'smooth',
        bend: 0,
        ...(x.kind === 'shape'
          ? { shape: look.toShape === 'heart' ? 'star5' : 'heart' }
          : { size: Math.round(look.size * 1.3) }),
      });
    });
  };
  return (
    <Section
      title="中途變化"
      fixed
      description="到了某一刻，慢慢變成另一個樣子。沒有選的項目維持原樣。"
    >
      {sortedSteps(l.steps).map((s, i) => (
        <StepCard key={s.id} s={s} n={i + 1} l={l} b={b} keys={keys} />
      ))}
      <Button icon={<Plus />} disabled={l.steps.length >= MAX_STEPS} onClick={add}>
        加一個變化
      </Button>
      <p className="m-0 text-xs text-muted">
        先把預覽停在想要的那一刻再加，就會從那一刻開始變。最多 {MAX_STEPS} 個。
      </p>
    </Section>
  );
}
function StepCard({
  s,
  n,
  l,
  b,
  keys,
}: {
  s: Step;
  n: number;
  l: Layer;
  b: Bound;
  keys: readonly StepKey[];
}) {
  const duration = tool.use((d) => d.duration);
  const find = (d: MotionDoc) =>
    d.layers.find((x) => x.id === l.id)?.steps.find((x) => x.id === s.id);
  const on = <K extends keyof Step>(key: K, spare: NonNullable<Step[K]>) => ({
    get: (d: MotionDoc) => (find(d)?.[key] ?? spare) as NonNullable<Step[K]>,
    set: (d: MotionDoc, v: NonNullable<Step[K]>) => {
      const x = find(d);
      if (x) x[key] = v;
    },
  });
  const toggle = (k: StepKey) =>
    b.edit((x) => {
      const v = x.steps.find((q) => q.id === s.id);
      if (!v) return;
      if (has(v, k)) {
        if (k === 'place') {
          delete v.x;
          delete v.y;
        } else delete v[k];
        return;
      }
      /* 從前一個樣子開始改 */
      const before = lookAt(
        x,
        sortedSteps(x.steps).filter((q) => q.at < v.at),
        9999,
      );
      if (k === 'place') {
        v.x = before.x;
        v.y = before.y;
      } else if (k === 'shape') v.shape = before.toShape;
      else if (k === 'color') v.color = before.color;
      else v[k] = Math.round(before[k]);
    });
  return (
    <Card
      name={`變化 ${n}`}
      onRemove={() =>
        b.edit((x) => {
          x.steps = x.steps.filter((q) => q.id !== s.id);
        })
      }
    >
      <F.Slide label="從幾秒開始" min={0} max={duration} step={0.05} unit="秒" {...on('at', 0)} />
      <F.Slide label="花幾秒" min={0.05} max={5} step={0.05} unit="秒" {...on('seconds', 0.6)} />
      <F.Pick label="快慢" {...on('ease', 'smooth')} options={EASE_OPTIONS} />
      <Field label="要變的">
        <Chips
          aria-label={`變化 ${n} 要變的`}
          items={keys.map((value) => ({ value, label: STEP_LABEL[value] }))}
          values={keys.filter((k) => has(s, k))}
          onPick={(k) => toggle(k as StepKey)}
        />
      </Field>
      {has(s, 'place') && (
        <>
          <F.Slide label="左右" min={-20} max={120} step={0.5} unit="%" {...on('x', 50)} />
          <F.Slide label="上下" min={-20} max={120} step={0.5} unit="%" {...on('y', 50)} />
          <F.Slide label="路線彎多少" min={-150} max={150} unit="%" {...on('bend', 0)} />
        </>
      )}
      {has(s, 'size') && (
        <F.Slide label="大小" min={0} max={200} step={0.5} unit="%" {...on('size', 30)} />
      )}
      {has(s, 'turn') && <F.Slide label="角度" min={-720} max={720} unit="°" {...on('turn', 0)} />}
      {has(s, 'alpha') && <F.Slide label="濃度" min={0} max={100} unit="%" {...on('alpha', 100)} />}
      {has(s, 'color') && <F.Color label="顏色" {...on('color', '#ffffff')} />}
      {has(s, 'shape') && <F.Pick label="變成" {...on('shape', 'heart')} options={SHAPE_OPTIONS} />}
    </Card>
  );
}
function LookPart({ l, b }: { l: Layer; b: Bound }) {
  return (
    <Section title="質感" fixed>
      <F.Slide label="濃度" min={0} max={100} unit="%" {...b.on('alpha')} />
      <F.Slide label="發光" min={0} max={100} unit="%" {...b.on('glow')} />
      {l.glow > 0 && <F.Color label="光的顏色" {...b.on('glowColor')} />}
      <F.Slide
        label="殘影"
        hint="動得快的時候最明顯。"
        min={0}
        max={10}
        unit="個"
        {...b.on('echo')}
      />
      {l.echo > 0 && (
        <F.Slide
          label="殘影隔多久"
          min={0.01}
          max={0.3}
          step={0.01}
          unit="秒"
          {...b.on('echoGap')}
        />
      )}
      <F.Pick label="和下面怎麼疊" {...b.on('blend')} options={opts(BLENDS, BLEND_LABEL)} />
      <F.Switch
        label="只在下面那層裡顯示"
        hint="下面那層關掉眼睛也照樣有作用，可以只當外形用。"
        {...b.on('clip')}
      />
    </Section>
  );
}

/* ---------- 畫面 ---------- */

function CanvasTab() {
  const size = tool.use((d) => `${d.width}x${d.height}`);
  const backOn = tool.use((d) => d.backOn);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="時間" fixed>
        <F.Slide
          label="總長"
          min={0.5}
          max={MAX_SECONDS}
          step={0.1}
          unit="秒"
          get={(d) => d.duration}
          set={setDuration}
        />
        <F.Seg
          label="播幾次"
          get={(d) => (d.loop ? 'loop' : 'once')}
          set={(d, v) => {
            d.loop = v === 'loop';
          }}
          options={[
            { value: 'loop', label: '一直循環' },
            { value: 'once', label: '只播一次' },
          ]}
        />
      </Section>
      <Section title="畫面大小" fixed description="圖層的位置與大小是百分比，換尺寸會跟著變。">
        <Chips
          aria-label="常用尺寸"
          items={SIZES}
          value={size}
          onPick={(v) =>
            tool.edit((d) => {
              const [w, h] = v.split('x').map(Number);
              d.width = w ?? d.width;
              d.height = h ?? d.height;
            })
          }
        />
        <F.Num label="寬" min={32} max={1920} unit="px" {...F.on('width')} />
        <F.Num label="高" min={32} max={1920} unit="px" {...F.on('height')} />
      </Section>
      <Section title="背景" fixed>
        <F.Switch
          label="塗上背景色"
          hint="關掉就是透明的，可以疊在別的圖上。"
          {...F.on('backOn')}
        />
        {backOn && <F.Color label="背景色" {...F.on('back')} />}
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種亂數
        </Button>
        <p className="m-0 text-xs text-muted">「散開」的位置、「四處飛來」的方向會跟著變。</p>
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

/** 暫停時疊在預覽上的框：拖曳移動那一刻的位置 */
function Handles({
  d,
  boxAt,
  playback,
  sel,
  setSel,
}: {
  d: MotionDoc;
  boxAt: ReturnType<typeof buildScene>['boxAt'];
  playback: Playback;
  sel: string | null;
  setSel: (id: string) => void;
}) {
  const t = usePlaybackTime(playback.clock, (v) => Math.round(v * 60) / 60);
  if (playback.playing) return null;
  return (
    <PictureHandles
      width={d.width}
      height={d.height}
      label="圖層的位置"
      selectedId={sel}
      onSelect={setSel}
      gesture={tool.gesture}
      items={d.layers.flatMap((l, i) => {
        /* 蓋滿整個畫面的底會擋住別的：選了才有框 */
        const box = boxAt(i, t);
        const huge = box.w > d.width * 1.1 && box.h > d.height * 0.9;
        const seen = l.on && t >= l.start && t <= l.end && (!huge || l.id === sel);
        return seen ? [{ id: l.id, label: `移動「${nameOf(l)}」`, ...box }] : [];
      })}
      onMove={(id, x, y) =>
        bind(id).edit((l, doc) => {
          const px = Math.round((x / doc.width) * 1000) / 10;
          const py = Math.round((y / doc.height) * 1000) / 10;
          const step = sortedSteps(l.steps)
            .filter((s) => s.x !== undefined && s.at <= t)
            .at(-1);
          const to = step ? l.steps.find((s) => s.id === step.id) : l;
          if (to) {
            to.x = px;
            to.y = py;
          }
        })
      }
    />
  );
}

export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  const [sel, setSel] = useState<string | null>(() => firstPick());
  const [tab, setTab] = useState('preset');
  useAssetCleanup(tool, assets, assetIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    d.layers.flatMap((l) => (l.image ? [l.image.id] : [])),
  );
  const { films, failed } = useLottieFilms(
    assets,
    d.layers.flatMap((l) => (l.kind === 'lottie' && l.lottie ? [l.lottie.id] : [])),
  );
  const words = d.layers.filter((l) => l.kind === 'text');
  const fonts = usePictureFonts(
    words.flatMap((l) =>
      l.font.source === 'google' ? [[l.font.family, l.font.weight] as const] : [],
    ),
    words.map((l) => l.text).join(''),
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: fonts 變了要重新量字、重畫
  const scene = useMemo(
    () => buildScene(d, { images: bitmaps, films }),
    [d, bitmaps, films, fonts],
  );
  const clip = usePolishedClip(
    scene.clip,
    tool.use((v) => v.polish),
  );
  const sample = useMemo(() => clipSample(scene.clip), [scene.clip]);
  const playback = useClipPlayback(clip, d.loop ? 0 : 0.8);
  const pick = useCallback((id: string | null) => {
    setSel(id);
    if (id) setTab('layers');
  }, []);
  const rows = useMemo(
    () => [...d.layers].reverse().map((layer) => ({ layer, name: nameOf(layer) })),
    [d.layers],
  );
  const shortcuts = [
    ...playbackShortcuts({
      toggle: playback.toggle,
      rewind: () => {
        playback.onPlayingChange(false);
        playback.onTimeChange(0);
      },
    }),
    {
      keys: ['delete', 'backspace'],
      label: '刪掉選的圖層',
      group: '圖層',
      handler: () => {
        if (!sel) return;
        tool.edit((v) => {
          v.layers = v.layers.filter((l) => l.id !== sel);
        });
        setSel(null);
      },
    },
    {
      keys: 'mod+d',
      label: '複製選的圖層',
      group: '圖層',
      handler: () => {
        const next = sel && duplicate(sel);
        if (next) pick(next);
      },
    },
  ];
  const lost = d.layers.some((l) => l.lottie && failed.includes(l.lottie.id));
  const title =
    words
      .map((l) => l.text.split('\n')[0]?.trim())
      .sort((a, b) => (b?.length ?? 0) - (a?.length ?? 0))[0] || S.name;
  return (
    <DocToolShell
      pictureFonts={false}
      tool={tool}
      usage={S.usage}
      shortcuts={shortcuts}
      {...files}
      onReset={() => setSel(firstPick())}
      settings={
        <Tabs
          aria-label="設定分類"
          value={tab}
          onValueChange={setTab}
          items={[
            {
              value: 'preset',
              label: '範例',
              content: (
                <PresetTab
                  onApplied={() => {
                    setSel(firstPick());
                    playback.onRestart();
                  }}
                />
              ),
            },
            {
              value: 'layers',
              label: '圖層',
              content: <LayersTab sel={sel} setSel={setSel} playback={playback} />,
            },
            { value: 'canvas', label: '畫面', content: <CanvasTab /> },
            polishTab(tool, sample),
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureMotionExport
                  clip={clip}
                  name={title}
                  playback={playback}
                  format="apng"
                  fps={24}
                  fpsOptions={[12, 15, 20, 24, 30]}
                  fixedPlays={d.loop ? 0 : 1}
                  colorOptions={COLORS}
                  webpQuality={0.85}
                  sequence
                />
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          {!d.layers.some((l) => l.on) && (
            <Notice>還沒有看得到的圖層。到「圖層」加一層，或挑一個範例。</Notice>
          )}
          {lost && <Notice tone="warning">有 Lottie 檔讀不出來，請重新放一次。</Notice>}
          <PictureMotionStage
            clip={clip}
            playback={playback}
            label={`${S.name}預覽`}
            testId="motion-canvas"
            surface="plain"
            defaultBackground={{ kind: 'dark' }}
            /* 矮的螢幕把畫面縮小一點，時間表才看得到 */
            maxViewportHeight="clamp(16rem, calc(100dvh - 29.5rem), 560px)"
          >
            <Handles d={d} boxAt={scene.boxAt} playback={playback} sel={sel} setSel={pick} />
          </PictureMotionStage>
          <Timeline
            rows={rows}
            duration={d.duration}
            clock={playback.clock}
            selectedId={sel}
            onSelect={pick}
            onChange={(id, start, end) =>
              bind(id).edit((l) => {
                l.start = start;
                l.end = end;
              })
            }
            onSeek={(t) => {
              playback.onPlayingChange(false);
              playback.onTimeChange(t);
            }}
            gesture={tool.gesture}
          />
          <p className="m-0 text-xs text-muted">
            暫停時可以在預覽上拖曳圖層。時間表的綠色是登場、黃色是退場、藍色是中途變化。
          </p>
        </div>
      }
    />
  );
}
