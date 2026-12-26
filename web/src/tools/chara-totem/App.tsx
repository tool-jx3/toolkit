/** 角色圖騰徽記：選零件組成一張幾何圖騰風的角色海報、徽章。規格：docs/refactor/specs/chara-totem.md */
import { BookmarkPlus, Dices, FlipHorizontal2, X } from 'lucide-react';
import { type ReactNode, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { Picture } from '@/core/vector';
import {
  Button,
  Field,
  FieldRow,
  FontPicker,
  IconButton,
  Notice,
  Section,
  Segmented,
  TextOutputPanel,
  ThumbChoice,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { LoopThumb } from '@/ui/ThumbChoice';
import { useToast } from '@/ui/Toast';
import { useOutlines } from '@/ui/useOutlines';
import { dropped, fitOf, handleSpots } from './compose';
import type { Tone } from './ink';
import {
  LOCKS,
  MAX_BITS,
  MAX_KEPT,
  PAPERS,
  type Part,
  rollTotem,
  SAMPLE_TOTEMS,
  SHOTS,
  SIZES,
  type Style,
  TEXT_PLACES,
  type Totem,
  type TotemDoc,
  tool,
} from './model';
import * as N from './names';
import { type Colors, PALETTE_IDS, PALETTES, type PaletteId } from './palettes';
import { type Glyphs, NO_GLYPHS, quickPicture, totemPicture } from './picture';
import { promptOf } from './prompt';
import { LOCK, S } from './strings';
import { drawPart, drawWhole, type Look, type LookId, TALL, THUMB, thumbKey } from './thumbs';

const F = createDocFields(tool);
const opts = <T extends string>(names: Record<T, string>) =>
  (Object.keys(names) as T[]).map((value) => ({ value, label: names[value] }));
/** 某一種零件的某個欄位：讀與寫 */
const on = <P extends Part | 'frame', K extends keyof Totem[P]>(part: P, k: K) => ({
  get: (d: TotemDoc) => d.now[part][k],
  set: (d: TotemDoc, v: Totem[P][K]) => {
    d.now[part][k] = v;
  },
});
const onStyle = <K extends keyof Style>(k: K) => ({
  get: (d: TotemDoc) => d.style[k],
  set: (d: TotemDoc, v: Style[K]) => {
    d.style[k] = v;
  },
});

/* ---------- 零件選單 ---------- */

/** 一種零件的縮圖選單 */
function Parts({
  part,
  field = 'id',
  label,
  names,
  look,
}: {
  part: Part;
  field?: string;
  label: string;
  names: Record<string, string>;
  look: LookId;
}) {
  const key = useDeferredValue(tool.use((d) => thumbKey(d.now, part, field)));
  const now = useMemo(() => JSON.parse(key) as Partial<Look>, [key]);
  const value = tool.use((d) => (d.now[part] as Record<string, unknown>)[field]) as string;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: string) => drawPart(ctx, now, part, field, v, look),
    [now, part, field, look],
  );
  return (
    <ThumbChoice
      aria-label={label}
      value={value}
      onValueChange={(v) =>
        tool.edit((d) => {
          (d.now[part] as Record<string, unknown>)[field] = v;
        })
      }
      draw={draw}
      animate={false}
      thumbWidth={THUMB}
      thumbHeight={THUMB}
      minItemWidth={74}
      options={opts(names)}
    />
  );
}
/** 四種顏色選一種 */
function Tones<P extends Part>({
  part,
  k,
  label,
  hint,
}: {
  part: P;
  k: keyof Totem[P];
  label: string;
  hint?: string;
}) {
  const colors = tool.use((d) => d.now.colors);
  const value = tool.use((d) => d.now[part][k]) as Tone;
  return (
    <Field label={label} hint={hint}>
      <Segmented<Tone>
        size="sm"
        fullWidth
        value={value}
        onValueChange={(v) =>
          tool.edit((d) => {
            (d.now[part] as Record<keyof Totem[P], unknown>)[k] = v;
          })
        }
        options={(Object.keys(N.TONE) as Tone[]).map((t) => ({
          value: t,
          ariaLabel: N.TONE[t],
          label: (
            <span
              className="block size-4 rounded-full border border-border-strong"
              style={{ background: colors[t] }}
            />
          ),
        }))}
      />
    </Field>
  );
}
function Pair({ part }: { part: 'head' | 'extra' | 'cloth' | 'gear' | 'back' | 'power' | 'base' }) {
  return (
    <FieldRow columns={2}>
      <Tones part={part} k="main" label="主要的顏色" />
      <Tones part={part} k="trim" label="搭配的顏色" />
    </FieldRow>
  );
}
function PartSection({
  part,
  title,
  names,
  look,
  field = 'id',
  closed,
  children,
}: {
  part: Part;
  title: string;
  names: Record<string, string>;
  look: LookId;
  field?: string;
  closed?: boolean;
  children?: ReactNode;
}) {
  const value = tool.use((d) => (d.now[part] as Record<string, unknown>)[field]) as string;
  return (
    <Section
      title={title}
      persistKey={`chara-totem:${part}-${field}`}
      defaultOpen={!closed}
      summary={names[value]}
    >
      <Parts part={part} field={field} label={title} names={names} look={look} />
      {children}
    </Section>
  );
}

/* ---------- 開始 ---------- */

function TotemButton({
  totem,
  label,
  onClick,
}: {
  totem: Totem;
  label: string;
  onClick: () => void;
}) {
  const draw = useCallback((ctx: CanvasRenderingContext2D) => drawWhole(ctx, totem), [totem]);
  return (
    <button
      type="button"
      onClick={onClick}
      className="focus-visible:focus-ring flex w-full min-w-0 cursor-pointer flex-col gap-1 rounded-md border border-border bg-surface-2 p-1.5 text-center hover:border-accent"
    >
      <span className="block aspect-[3/4] w-full overflow-hidden rounded-sm">
        <LoopThumb width={THUMB} height={TALL} draw={draw} playing={false} />
      </span>
      <span className="truncate text-xs text-fg">{label}</span>
    </button>
  );
}
const GRID = 'm-0 grid list-none grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-2 p-0';

function StartTab() {
  const locks = tool.use((d) => d.locks);
  const kept = tool.use((d) => d.kept);
  const toast = useToast();
  const load = (t: Totem) =>
    tool.edit((d) => {
      d.now = structuredClone(t);
    });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="抽一個" persistKey="chara-totem:roll">
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="primary"
            icon={<Dices />}
            data-testid="totem-roll"
            onClick={() =>
              tool.edit((d) => {
                d.now = rollTotem(Math.floor(Math.random() * 1e9), { now: d.now, locks: d.locks });
              })
            }
          >
            隨機一個
          </Button>
          <Button
            icon={<BookmarkPlus />}
            data-testid="totem-keep"
            onClick={() => {
              if (tool.now().kept.length >= MAX_KEPT) {
                toast({ title: `最多留 ${MAX_KEPT} 個`, tone: 'warning' });
                return;
              }
              tool.edit((d) => {
                d.kept.push(structuredClone(tool.now().now));
              });
              toast({ title: '留下來了', tone: 'success' });
            }}
          >
            留下來
          </Button>
        </div>
        <Field label="隨機時不換">
          <div className="flex flex-wrap gap-1.5">
            {LOCKS.map((k) => (
              <Button
                key={k}
                size="sm"
                pressed={locks.includes(k)}
                onClick={() =>
                  tool.edit((d) => {
                    d.locks = d.locks.includes(k)
                      ? d.locks.filter((x) => x !== k)
                      : [...d.locks, k];
                  })
                }
              >
                {LOCK[k]}
              </Button>
            ))}
          </div>
        </Field>
        <F.Text
          label="名字"
          hint="也是檔名；要寫在圖上時，到「畫面」選位置。"
          maxLength={40}
          get={(d) => d.now.name}
          set={(d, v) => {
            d.now.name = v;
          }}
        />
      </Section>
      {kept.length > 0 && (
        <Section title={`留下來的（${kept.length}）`} persistKey="chara-totem:kept">
          <ul className={GRID} data-testid="totem-kept">
            {kept.map((t, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 同一個角色可以留兩次，只有位置分得出來
              <li key={i} className="relative min-w-0">
                <TotemButton totem={t} label={t.name || `第 ${i + 1} 個`} onClick={() => load(t)} />
                <span className="absolute top-0 right-0">
                  <IconButton
                    size="sm"
                    label={`拿掉${t.name || `第 ${i + 1} 個`}`}
                    icon={<X />}
                    onClick={() =>
                      tool.edit((d) => {
                        d.kept.splice(i, 1);
                      })
                    }
                  />
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section title="範例" persistKey="chara-totem:samples">
        <ul className={GRID}>
          {SAMPLE_TOTEMS.map((t) => (
            <li key={t.name} className="min-w-0">
              <TotemButton totem={t} label={t.name} onClick={() => load(t)} />
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

/* ---------- 零件分頁 ---------- */

function HeadTab() {
  const streak = tool.use((d) => d.now.hair.streak);
  const side = tool.use((d) => d.now.face.view === 'side');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="臉" persistKey="chara-totem:face">
        <Field label="方向">
          <Segmented
            fullWidth
            value={side ? 'side' : 'front'}
            onValueChange={(v) => tool.edit((d) => on('face', 'view').set(d, v))}
            options={opts(N.VIEW)}
          />
        </Field>
        <Field label="眼睛">
          <Parts part="face" field="eye" label="眼睛" names={N.EYE} look="head" />
        </Field>
        <FieldRow columns={2}>
          <F.Pick label="眉毛" {...on('face', 'brow')} options={opts(N.BROW)} />
          <F.Pick label="嘴巴" {...on('face', 'mouth')} options={opts(N.MOUTH)} />
        </FieldRow>
        <F.Slide label="歪頭" unit="°" min={-16} max={16} {...on('face', 'tilt')} />
        <FieldRow columns={2}>
          <Tones part="face" k="skin" label="皮膚" />
          <Tones part="face" k="iris" label="眼珠" />
        </FieldRow>
      </Section>
      <PartSection part="hair" field="bangs" title="瀏海" names={N.BANGS} look="head" />
      <PartSection part="hair" field="mane" title="後面的頭髮" names={N.MANE} look="long" />
      <Section title="頭髮的顏色" persistKey="chara-totem:hair-tone">
        <Tones part="hair" k="tone" label="頭髮" hint="選底色就是淺色頭髮，配深色的背景最清楚。" />
        <Field label="挑染">
          <Segmented
            fullWidth
            value={streak}
            onValueChange={(v) => tool.edit((d) => on('hair', 'streak').set(d, v))}
            options={opts(N.STREAK)}
          />
        </Field>
        {streak !== 'none' && <Tones part="hair" k="streakTone" label="挑染的顏色" />}
      </Section>
    </div>
  );
}
function WearTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PartSection part="head" title="頭上" names={N.HEAD} look="tall">
        <Pair part="head" />
      </PartSection>
      <PartSection part="extra" title="臉上與耳邊" names={N.EXTRA} look="head">
        <Pair part="extra" />
      </PartSection>
      <PartSection part="cloth" title="衣服" names={N.CLOTH} look="body">
        <F.Pick label="下緣" {...on('cloth', 'hem')} options={opts(N.HEM)} />
        <Pair part="cloth" />
      </PartSection>
    </div>
  );
}
function PowerTab() {
  const gear = tool.use((d) => d.now.gear.id);
  const bit = tool.use((d) => d.now.bits.id);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PartSection part="gear" title="武器與物品" names={N.GEAR} look="item">
        {gear !== 'none' && (
          <>
            <F.Pick label="怎麼放" {...on('gear', 'place')} options={opts(N.PLACE)} />
            <F.Slide label="大小" unit="%" min={40} max={200} {...on('gear', 'size')} />
            <F.Slide label="轉角度" unit="°" min={-180} max={180} {...on('gear', 'turn')} />
            <Pair part="gear" />
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  Object.assign(d.now.gear, { x: 0, y: 0, size: 100, turn: 0 });
                })
              }
            >
              回到原來的位置
            </Button>
          </>
        )}
      </PartSection>
      <PartSection part="power" title="能力" names={N.POWER} look="around">
        <Pair part="power" />
      </PartSection>
      <PartSection part="bits" title="散落的小東西" names={N.BIT} look="stage" closed>
        {bit !== 'none' && (
          <>
            <F.Slide label="幾個" min={1} max={MAX_BITS} {...on('bits', 'count')} />
            <Tones part="bits" k="tone" label="顏色" />
          </>
        )}
      </PartSection>
    </div>
  );
}
function BackTab({ note }: { note: string }) {
  const base = tool.use((d) => d.now.base);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PartSection part="back" title="人物後面" names={N.BACK} look="stage">
        <F.Pick label="正上方的小記號" {...on('back', 'mark')} options={opts(N.MARK)} />
        <Pair part="back" />
      </PartSection>
      <PartSection part="base" title="底部" names={N.BASE} look="low">
        {base.id !== 'none' && (
          <>
            <Field label="裡面放">
              <Segmented
                fullWidth
                value={base.motif}
                onValueChange={(v) => tool.edit((d) => on('base', 'motif').set(d, v))}
                options={opts(N.MOTIF)}
              />
            </Field>
            {base.motif === 'emblem' && (
              <Field label="圖案">
                <EmblemPicker
                  value={base.emblem}
                  onChange={(v) =>
                    tool.edit((d) => {
                      if (v) d.now.base.emblem = v;
                    })
                  }
                />
              </Field>
            )}
            {base.motif === 'char' && (
              <F.Text
                label="哪個字"
                hint="只放一個字，例如名字裡的字。字型在「畫面」選。"
                maxLength={2}
                get={(d) => d.now.base.char}
                set={(d, v) => {
                  d.now.base.char = [...v].slice(-1).join('');
                }}
              />
            )}
            {base.motif === 'char' && note && <Notice tone="warning">{note}</Notice>}
            <F.Slide label="大小" unit="%" min={40} max={180} {...on('base', 'size')} />
            <Pair part="base" />
          </>
        )}
      </PartSection>
    </div>
  );
}
const COLOR_KEYS = ['ink', 'a', 'b', 'paper'] as const satisfies readonly (keyof Colors)[];
function ColorTab() {
  const now = useDeferredValue(tool.use((d) => d.now));
  const current = PALETTE_IDS.find((p) =>
    COLOR_KEYS.every((k) => PALETTES[p][k] === now.colors[k]),
  );
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: string) =>
      drawWhole(ctx, { ...now, colors: PALETTES[id as PaletteId] ?? now.colors }),
    [now],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="整組配色" persistKey="chara-totem:palette">
        <ThumbChoice
          aria-label="整組配色"
          value={current ?? ''}
          onValueChange={(id) =>
            tool.edit((d) => {
              d.now.colors = { ...PALETTES[id as PaletteId] };
            })
          }
          draw={draw}
          animate={false}
          thumbWidth={THUMB}
          thumbHeight={TALL}
          minItemWidth={74}
          options={PALETTE_IDS.map((p) => ({ value: p, label: p }))}
        />
      </Section>
      <Section title="四種顏色" persistKey="chara-totem:colors">
        {COLOR_KEYS.map((k) => (
          <F.Color
            key={k}
            label={N.TONE[k]}
            get={(d) => d.now.colors[k]}
            set={(d, v) => {
              d.now.colors[k] = v;
            }}
          />
        ))}
        <Button
          size="sm"
          onClick={() =>
            tool.edit((d) => {
              const c = d.now.colors;
              d.now.colors = { ...c, ink: c.paper, paper: c.ink };
            })
          }
        >
          主色和底色對調
        </Button>
      </Section>
      <Section title="線條" persistKey="chara-totem:pen">
        <F.Slide
          label="線的粗細"
          hint="臉和淺色頭髮外面的線。"
          min={3}
          max={18}
          {...onStyle('line')}
        />
        <F.Slide
          label="縫的寬度"
          hint="重疊的形狀中間留的空隙。"
          min={3}
          max={18}
          {...onStyle('gap')}
        />
      </Section>
    </div>
  );
}
function FrameTab({ note }: { note: string }) {
  const style = tool.use((d) => d.style);
  const { zoom, y } = tool.use((d) => d.now.frame);
  const badge = style.size === 'badge';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="畫面" persistKey="chara-totem:size">
        <F.Pick
          label="尺寸"
          {...onStyle('size')}
          options={(Object.keys(SIZES) as (keyof typeof SIZES)[]).map((v) => ({
            value: v,
            label: SIZES[v].name,
          }))}
        />
        <Field label="看哪裡">
          <div className="grid grid-cols-3 gap-2">
            {Object.values(SHOTS).map((s) => (
              <Button
                key={s.name}
                size="sm"
                pressed={s.zoom === zoom && s.y === y}
                onClick={() =>
                  tool.edit((d) => {
                    Object.assign(d.now.frame, { zoom: s.zoom, x: 0, y: s.y });
                  })
                }
              >
                {s.name}
              </Button>
            ))}
          </div>
        </Field>
        <F.Slide label="放大" unit="%" min={40} max={320} {...on('frame', 'zoom')} />
        <Button
          icon={<FlipHorizontal2 />}
          onClick={() =>
            tool.edit((d) => {
              d.now.frame.mirror = !d.now.frame.mirror;
            })
          }
        >
          左右翻轉
        </Button>
        {!badge && <F.Pick label="底" {...onStyle('paper')} options={opts(PAPERS)} />}
        {!badge && style.paper === 'sticker' && (
          <F.Slide label="外圍的邊" unit="px" min={0} max={80} {...onStyle('edge')} />
        )}
      </Section>
      <Section title="圖上的名字" persistKey="chara-totem:text">
        <F.Pick
          label="寫在哪裡"
          hint="寫「開始」裡的名字。"
          {...onStyle('text')}
          options={opts(TEXT_PLACES)}
        />
        <Field label="字型">
          <FontPicker
            value={style.font}
            onChange={(v) =>
              tool.edit((d) => {
                d.style.font = v;
              })
            }
          />
        </Field>
        {style.text !== 'none' && note && <Notice tone="warning">{note}</Notice>}
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

/** 正在改的時候先用快版，停下來才切成最後的圖 */
function useSettled(d: TotemDoc, glyphs: Glyphs): { picture: Picture; waiting: boolean } {
  const { now, style } = d;
  const quick = useMemo(() => quickPicture(now, style, glyphs), [now, style, glyphs]);
  const [done, setDone] = useState<{ of: Picture; picture: Picture } | null>(null);
  useEffect(() => {
    const id = setTimeout(
      () => setDone({ of: quick, picture: totemPicture(now, style, glyphs) }),
      220,
    );
    return () => clearTimeout(id);
  }, [quick, now, style, glyphs]);
  const settled = done?.of === quick;
  return { picture: settled ? done.picture : quick, waiting: !settled };
}
const NO_CHARS = '';
export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const { now, style, kept } = d;
  const [picked, setPicked] = useState<string | null>(null);
  const chars = [
    ...new Set(
      [now, ...kept].flatMap((t) => [
        ...(style.text === 'none' ? NO_CHARS : t.name),
        ...(t.base.motif === 'char' ? t.base.char : NO_CHARS),
      ]),
    ),
  ]
    .filter((c) => c.trim())
    .join('');
  const { book, loading } = useOutlines(style.font, chars);
  const glyphs = book?.glyphs ?? NO_GLYPHS;
  const note =
    !chars || loading || !book
      ? ''
      : !book.glyphs.size
        ? S.offline
        : book.missing
          ? S.missing(book.missing)
          : '';
  const { picture, waiting } = useSettled(d, glyphs);
  const { w, h } = SIZES[live.style.size];
  const fit = fitOf(live.now, w, h);
  const spots = handleSpots(live.now, fit);
  const inside = (s: { x: number; y: number; w: number; h: number }) => ({
    ...s,
    w: Math.min(s.w, w * 0.96),
    h: Math.min(s.h, h * 0.96),
  });
  const overlay = (
    <PictureHandles
      label="位置"
      width={w}
      height={h}
      selectedId={picked}
      onSelect={setPicked}
      gesture={tool.gesture}
      onMove={(id, x, y) =>
        tool.edit((v) => {
          if (id === 'gear' || id === 'base')
            Object.assign(v.now[id], dropped(v.now, fit, id, x, y));
          else {
            /* 把手在頭的附近：移動多少，整個圖騰就移動多少 */
            const k = Math.min(w / 900, h / 1600);
            v.now.frame.x += Math.round((x - spots.person.x) / k);
            v.now.frame.y += Math.round((y - spots.person.y) / k);
          }
        })
      }
      items={[
        { id: 'person', label: '整個圖騰', ...inside(spots.person) },
        ...(live.now.base.id === 'none'
          ? []
          : [{ id: 'base', label: '底部', ...inside(spots.base) }]),
        ...(live.now.gear.id === 'none'
          ? []
          : [{ id: 'gear', label: '武器與物品', ...inside(spots.gear) }]),
      ]}
    />
  );
  const views = useMemo(
    () => [{ value: 'totem', label: '圖騰', picture: () => picture }],
    [picture],
  );
  return (
    <PictureToolShell
      tool={tool}
      id="totem"
      name={S.name}
      title={live.now.name}
      usage={S.usage}
      pictureFonts={false}
      stage={{ sharp: true, maxViewportHeight: 'min(72dvh, 860px)' }}
      waiting={waiting || loading}
      tabs={[
        { value: 'start', label: '開始', content: <StartTab /> },
        { value: 'head', label: '臉與頭髮', content: <HeadTab /> },
        { value: 'wear', label: '穿戴', content: <WearTab /> },
        { value: 'power', label: '武器與能力', content: <PowerTab /> },
        { value: 'back', label: '背景', content: <BackTab note={note} /> },
        { value: 'color', label: '配色', content: <ColorTab /> },
        { value: 'frame', label: '畫面', content: <FrameTab note={note} /> },
      ]}
      views={views.map((v) => ({ ...v, overlay }))}
      below="拖曳人物、武器和底部可以搬位置；選起來之後用方向鍵微調。"
      output={
        <TextOutputPanel
          title="畫圖 AI 的提示詞"
          text={promptOf(live.now, live.style.size)}
          hint="照現在選的零件寫的。貼給 AI 之前，可以自己補上角色的特徵。"
        />
      }
      bundle={
        kept.length
          ? {
              label: `留下來的 ${kept.length} 個（ZIP）`,
              pictures: () =>
                kept.map((t, i) => ({
                  name: `${i + 1}-${t.name || S.name}`,
                  picture: totemPicture(t, style, glyphs),
                })),
            }
          : null
      }
    />
  );
}
