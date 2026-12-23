/** Q 版貼圖：一個角色、一整組粗線 Q 版表情貼圖。規格：docs/refactor/specs/chibi-sticker.md */
import { ArrowLeft, ArrowRight, Copy, Dices, FlipHorizontal2, Package, Trash2 } from 'lucide-react';
import {
  type ReactNode,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { downloadBlob, safeFileName } from '@/core/files';
import { mix } from '@/core/vector/kit';
import { Button, Field, FieldRow, Section, ThumbChoice } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { LoopThumb } from '@/ui/ThumbChoice';
import { useToast } from '@/ui/Toast';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { cardClip, cardPicture, ROUND_FONT, sheetPicture, signSpot } from './art';
import {
  CAPTION_STYLES,
  type Caption,
  type Card,
  type ChibiDoc,
  FRAMES,
  type Frame,
  type FrameId,
  MAX_CARDS,
  MAX_PROPS,
  MOTIONS,
  makeCard,
  makeProp,
  type Prop,
  ROLLS,
  rollCharacter,
  SCENES,
  SIZE,
  type Style,
  sampleCharacter,
  tool,
  uid,
} from './model';
import { cardNames, discordPack } from './pack';
import * as P from './parts';
import { CHARACTERS, PALETTES, TEMPLATES } from './presets';
import { PROP_COLOR } from './props';
import * as L from './strings';
import {
  drawCard,
  drawMood,
  drawPart,
  drawProp,
  drawTemplate,
  parseThumb,
  THUMB,
  thumbKey,
} from './thumbs';

const { S } = L;
const F = createDocFields(tool);
const opts = <V extends string>(list: readonly V[], names: Record<V, string>) =>
  list.map((value) => ({ value, label: names[value] }));
const SAMPLES = CHARACTERS.map((_, i) => sampleCharacter(i));
const plainCard = makeCard(
  { name: '', mood: {}, frame: 'close', at: { zoom: 78, y: 350 } },
  'plain',
);
const wholeCard = makeCard({ name: '', mood: {}, frame: 'full' }, 'whole');
const GRID = 'm-0 grid list-none grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2 p-0';

/** 一格一張縮圖的按鈕 */
function Pic({
  label,
  draw,
  onClick,
  pressed,
}: {
  label: string;
  draw: (ctx: CanvasRenderingContext2D) => void;
  onClick: () => void;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className={`focus-visible:focus-ring flex w-full min-w-0 cursor-pointer flex-col gap-1 rounded-md border p-1.5 text-center hover:border-accent ${
        pressed ? 'border-accent bg-accent-soft' : 'border-border bg-surface-2'
      }`}
    >
      <span className="block aspect-square w-full">
        <LoopThumb width={THUMB} height={THUMB} draw={draw} playing={false} />
      </span>
      <span className="w-full truncate text-xs text-fg">{label}</span>
    </button>
  );
}

/* ---------- 角色的零件 ---------- */
const PART: Record<P.PartKey, { title: string; names: Record<string, string> }> = {
  face: { title: '臉型', names: L.FACE },
  ear: { title: '耳朵', names: L.EAR },
  shape: { title: '眼睛的形狀', names: L.SHAPE },
  iris: { title: '眼珠', names: L.IRIS },
  lash: { title: '睫毛', names: L.LASH },
  bangs: { title: '瀏海', names: L.BANG },
  side: { title: '兩側的頭髮', names: L.SIDE },
  backHair: { title: '後面的頭髮', names: L.BACK },
  top: { title: '呆毛', names: L.TOP },
  shine: { title: '頭髮的亮光', names: L.SHINE },
  hat: { title: '帽子', names: L.HAT },
  horn: { title: '耳朵與角', names: L.HORN },
  gear: { title: '頭飾', names: L.GEAR },
  glasses: { title: '眼鏡與面罩', names: L.GLASSES },
  clothes: { title: '衣服', names: L.CLOTHES },
  neck: { title: '脖子上', names: L.NECK },
  behind: { title: '背後', names: L.BEHIND },
};
function Part({ k, closed }: { k: P.PartKey; closed?: boolean }) {
  const key = useDeferredValue(tool.use((d) => thumbKey(d, k)));
  const a = useMemo(() => parseThumb(key), [key]);
  const value = tool.use((d) => d.look[k]) as string;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: string) => drawPart(ctx, a, k, v),
    [a, k],
  );
  const { title, names } = PART[k];
  return (
    <Section
      title={title}
      persistKey={`chibi-sticker:${k}`}
      defaultOpen={!closed}
      summary={names[value]}
    >
      <ThumbChoice
        aria-label={title}
        value={value}
        onValueChange={(v) =>
          tool.edit((d) => {
            (d.look as unknown as Record<string, string>)[k] = v;
          })
        }
        draw={draw}
        thumbWidth={THUMB}
        thumbHeight={THUMB}
        minItemWidth={74}
        options={(P.LISTS[k] as readonly string[]).map((v) => ({ value: v, label: names[v]! }))}
      />
    </Section>
  );
}

function CharacterTab() {
  const style = useDeferredValue(tool.use((d) => d.style));
  const details = tool.use((d) => d.look.details);
  const plain = useMemo(() => ({ ...style, scene: 'none' as const }), [style]);
  const draws = useMemo(
    () => SAMPLES.map((c) => (ctx: CanvasRenderingContext2D) => drawCard(ctx, c, plainCard, plain)),
    [plain],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="抽一個" persistKey="chibi-sticker:roll">
        <div className="grid grid-cols-2 gap-2">
          {ROLLS.map((what) => (
            <div key={what} className={what === 'all' ? 'col-span-2 grid' : 'grid'}>
              <Button
                variant={what === 'all' ? 'primary' : undefined}
                icon={what === 'all' ? <Dices /> : undefined}
                data-testid={`chibi-roll-${what}`}
                onClick={() =>
                  tool.edit((d) => {
                    const next = rollCharacter(Math.floor(Math.random() * 1e9), tool.now(), what);
                    Object.assign(d, next);
                  })
                }
              >
                {L.ROLL[what]}
              </Button>
            </div>
          ))}
        </div>
        <F.Text
          label="角色的名字"
          hint="存檔時的檔名，不會出現在圖上。"
          maxLength={40}
          {...F.on('name')}
        />
      </Section>
      <Section title="範例角色" persistKey="chibi-sticker:samples">
        <ul className={GRID}>
          {SAMPLES.map((c, i) => (
            <li key={c.name} className="min-w-0">
              <Pic
                label={c.name}
                draw={draws[i]!}
                onClick={() => tool.edit((d) => void Object.assign(d, structuredClone(c)))}
              />
            </li>
          ))}
        </ul>
      </Section>
      <Part k="shape" />
      <Part k="iris" />
      <Part k="lash" closed />
      <Part k="face" closed />
      <Part k="ear" closed />
      <Section title="臉上的特徵" persistKey="chibi-sticker:details">
        <Toggles
          list={P.DETAILS}
          names={L.DETAIL}
          values={details}
          onChange={(v) =>
            tool.edit((d) => {
              d.look.details = v;
            })
          }
        />
      </Section>
    </div>
  );
}
function Toggles<V extends string>({
  list,
  names,
  values,
  onChange,
}: {
  list: readonly V[];
  names: Record<V, string>;
  values: readonly V[];
  onChange: (v: V[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {list.map((v) => (
        <Button
          key={v}
          size="sm"
          pressed={values.includes(v)}
          onClick={() =>
            onChange(list.filter((x) => (x === v ? !values.includes(x) : values.includes(x))))
          }
        >
          {names[v]}
        </Button>
      ))}
    </div>
  );
}

/* ---------- 顏色與畫風 ---------- */
const COLOR_GROUPS: readonly { title: string; ids: readonly P.ColorId[] }[] = [
  { title: '頭髮與臉', ids: ['hair', 'shade', 'skin', 'blush', 'mouth', 'line'] },
  { title: '眼睛', ids: ['eye', 'eye2', 'eyeR', 'eyeR2'] },
  { title: '穿戴的顏色', ids: ['cloth', 'cloth2', 'cloth3', 'hat', 'hat2', 'accent'] },
];
const onStyle = <K extends keyof Style>(k: K) => ({
  get: (d: ChibiDoc) => d.style[k],
  set: (d: ChibiDoc, v: Style[K]) => {
    d.style[k] = v;
  },
});
function ColorTab() {
  const look = useDeferredValue(tool.use((d) => d.look));
  const colors = tool.use((d) => d.colors);
  const style = useDeferredValue(tool.use((d) => d.style));
  const scene = tool.use((d) => d.style.scene);
  const sheetBack = tool.use((d) => d.style.sheetBack);
  const ids = Object.keys(PALETTES) as (keyof typeof PALETTES)[];
  const current = ids.find((id) => P.COLORS.every((k) => PALETTES[id].colors[k] === colors[k]));
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: string) =>
      drawCard(ctx, { look, colors: PALETTES[id as keyof typeof PALETTES].colors }, wholeCard, {
        ...style,
        scene: 'none',
      }),
    [look, style],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="整組配色" persistKey="chibi-sticker:palette">
        <ThumbChoice
          aria-label="整組配色"
          value={current ?? ''}
          onValueChange={(id) =>
            tool.edit((d) => {
              d.colors = { ...PALETTES[id as keyof typeof PALETTES].colors };
            })
          }
          draw={draw}
          thumbWidth={THUMB}
          thumbHeight={THUMB}
          minItemWidth={74}
          options={ids.map((id) => ({ value: id as string, label: PALETTES[id].name }))}
        />
      </Section>
      {COLOR_GROUPS.map((g) => (
        <Section key={g.title} title={g.title} persistKey={`chibi-sticker:color-${g.ids[0]}`}>
          <FieldRow columns={2}>
            {g.ids.map((k) => (
              <F.Color
                key={k}
                label={L.COLOR[k]}
                get={(d) => d.colors[k]}
                set={(d, v) => {
                  d.colors[k] = v;
                }}
              />
            ))}
          </FieldRow>
          {g.ids[0] === 'hair' && (
            <Button
              onClick={() =>
                tool.edit((d) => {
                  d.colors.shade = mix(d.colors.hair, '#2c2350', 0.32);
                })
              }
            >
              影子照頭髮的顏色調
            </Button>
          )}
          {g.ids[0] === 'eye' && (
            <Button
              onClick={() =>
                tool.edit((d) => {
                  d.colors.eyeR = d.colors.eye;
                  d.colors.eyeR2 = d.colors.eye2;
                })
              }
            >
              右眼和左眼一樣
            </Button>
          )}
        </Section>
      ))}
      <Section title="線條與白邊" persistKey="chibi-sticker:line">
        <F.Slide label="輪廓線粗細" min={6} max={28} {...onStyle('line')} />
        <F.Slide
          label="貼紙白邊"
          hint="貼在深色背景上時比較清楚。"
          unit="px"
          min={0}
          max={30}
          {...onStyle('edge')}
        />
        <F.Color label="白邊的顏色" {...onStyle('edgeColor')} />
        <F.Slide label="眼睛大小" unit="%" min={70} max={125} {...onStyle('eyeSize')} />
      </Section>
      <Section title="底" persistKey="chibi-sticker:scene">
        <F.Pick label="每一張的底" {...onStyle('scene')} options={opts(SCENES, L.SCENE)} />
        {scene !== 'none' && (
          <FieldRow columns={2}>
            <F.Color label="底色" {...onStyle('back')} />
            {scene !== 'solid' && scene !== 'circle' && (
              <F.Color label="花紋的顏色" {...onStyle('back2')} />
            )}
          </FieldRow>
        )}
        <F.Switch
          label="整組的圖有底色"
          get={(d) => !!d.style.sheetBack}
          set={(d, v) => {
            d.style.sheetBack = v ? '#fff4f7' : '';
          }}
        />
        {sheetBack && <F.Color label="整組的底色" {...onStyle('sheetBack')} />}
      </Section>
    </div>
  );
}

/* ---------- 整組 ---------- */
function SetTab({ i, setId }: { i: number; setId: (id: string) => void }) {
  const key = useDeferredValue(
    tool.use((d) => JSON.stringify({ look: d.look, colors: d.colors, line: d.style.line })),
  );
  const a = useMemo(() => parseThumb(key), [key]);
  const count = tool.use((d) => d.cards.length);
  const names = tool.use((d) => d.cards.map((c) => c.name).join('\n'));
  const toast = useToast();
  const draws = useMemo(
    () => TEMPLATES.map((t) => (ctx: CanvasRenderingContext2D) => drawTemplate(ctx, a, t)),
    [a],
  );
  const add = (card: Card, at = count) => {
    if (count >= MAX_CARDS) {
      toast({ title: `一組最多 ${MAX_CARDS} 張`, tone: 'warning' });
      return;
    }
    tool.edit((d) => void d.cards.splice(at, 0, card));
    setId(card.id);
  };
  const move = (by: number) =>
    tool.edit((d) => {
      const [c] = d.cards.splice(i, 1);
      if (c) d.cards.splice(i + by, 0, c);
    });
  const has = new Set(names.split('\n'));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`這一張（第 ${i + 1} 張，共 ${count} 張）`} persistKey="chibi-sticker:card">
        <F.Text
          label="名稱"
          hint="檔名會是「角色_名稱」。"
          maxLength={20}
          get={(d) => d.cards[i]?.name ?? ''}
          set={(d, v) => {
            const c = d.cards[i];
            if (c) c.name = v;
          }}
        />
        <div className="grid grid-cols-2 gap-2">
          <Button icon={<ArrowLeft />} disabled={i === 0} onClick={() => move(-1)}>
            往前移
          </Button>
          <Button icon={<ArrowRight />} disabled={i >= count - 1} onClick={() => move(1)}>
            往後移
          </Button>
          <Button
            icon={<Copy />}
            onClick={() => {
              const c = structuredClone(tool.now().cards[i]!);
              add({ ...c, id: uid(), props: c.props.map((p) => ({ ...p, id: uid() })) }, i + 1);
            }}
          >
            複製一張
          </Button>
          <Button
            icon={<Trash2 />}
            disabled={count < 2}
            onClick={() => tool.edit((d) => void d.cards.splice(i, 1))}
          >
            刪掉這張
          </Button>
        </div>
      </Section>
      <Section title="從範本加一張" persistKey="chibi-sticker:templates">
        <Button
          disabled={TEMPLATES.every((t) => has.has(t.name)) || count >= MAX_CARDS}
          onClick={() =>
            tool.edit((d) => {
              for (const t of TEMPLATES)
                if (!has.has(t.name) && d.cards.length < MAX_CARDS) d.cards.push(makeCard(t));
            })
          }
        >
          還沒有的全部加進來
        </Button>
        <ul className={GRID} data-testid="chibi-templates">
          {TEMPLATES.map((t, n) => (
            <li key={t.name} className="min-w-0">
              <Pic label={t.name} draw={draws[n]!} onClick={() => add(makeCard(t))} />
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

/* ---------- 表情 ---------- */
type MoodKey = 'mouth' | 'brow' | 'blush';
function MoodPart({
  i,
  k,
  title,
  list,
  names,
  closed,
}: {
  i: number;
  k: MoodKey;
  title: string;
  list: readonly string[];
  names: Record<string, string>;
  closed?: boolean;
}) {
  const key = useDeferredValue(
    tool.use((d) =>
      JSON.stringify({
        look: d.look,
        colors: d.colors,
        line: d.style.line,
        mood: { ...d.cards[i]?.mood, [k]: undefined },
      }),
    ),
  );
  const a = useMemo(
    () => JSON.parse(key) as ReturnType<typeof parseThumb> & { mood: P.Mood },
    [key],
  );
  const value = tool.use((d) => d.cards[i]?.mood[k] ?? '') as string;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: string) => drawMood(ctx, a, { ...a.mood, [k]: v } as P.Mood),
    [a, k],
  );
  return (
    <Section
      title={title}
      persistKey={`chibi-sticker:${k}`}
      defaultOpen={!closed}
      summary={names[value]}
    >
      <ThumbChoice
        aria-label={title}
        value={value}
        onValueChange={(v) =>
          tool.edit((d) => {
            const m = d.cards[i]?.mood as unknown as Record<string, string> | undefined;
            if (m) m[k] = v;
          })
        }
        draw={draw}
        thumbWidth={THUMB}
        thumbHeight={THUMB}
        minItemWidth={74}
        options={list.map((v) => ({ value: v, label: names[v]! }))}
      />
    </Section>
  );
}
function EyesPart({ i }: { i: number }) {
  const key = useDeferredValue(
    tool.use((d) =>
      JSON.stringify({
        look: d.look,
        colors: d.colors,
        line: d.style.line,
        mood: { ...d.cards[i]?.mood, eyeL: undefined, eyeR: undefined },
      }),
    ),
  );
  const a = useMemo(
    () => JSON.parse(key) as ReturnType<typeof parseThumb> & { mood: P.Mood },
    [key],
  );
  const mood = tool.use((d) => d.cards[i]?.mood);
  const both = mood && mood.eyeL === mood.eyeR ? mood.eyeL : '';
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: string) =>
      drawMood(ctx, a, { ...a.mood, eyeL: v, eyeR: v } as P.Mood),
    [a],
  );
  const side = (k: 'eyeL' | 'eyeR') => ({
    get: (d: ChibiDoc) => d.cards[i]?.mood[k] ?? 'open',
    set: (d: ChibiDoc, v: P.Mood['eyeL']) => {
      const m = d.cards[i]?.mood;
      if (m) m[k] = v;
    },
  });
  return (
    <Section title="眼睛" persistKey="chibi-sticker:eyes" summary={both ? L.EYE[both] : '左右不同'}>
      <ThumbChoice
        aria-label="兩隻眼睛"
        value={both as string}
        onValueChange={(v) =>
          tool.edit((d) => {
            side('eyeL').set(d, v as P.Mood['eyeL']);
            side('eyeR').set(d, v as P.Mood['eyeL']);
          })
        }
        draw={draw}
        thumbWidth={THUMB}
        thumbHeight={THUMB}
        minItemWidth={74}
        options={P.EYES.map((v) => ({ value: v as string, label: L.EYE[v] }))}
      />
      <FieldRow columns={2}>
        <F.Pick label="左邊的眼睛" {...side('eyeL')} options={opts(P.EYES, L.EYE)} />
        <F.Pick label="右邊的眼睛" {...side('eyeR')} options={opts(P.EYES, L.EYE)} />
      </FieldRow>
    </Section>
  );
}
function PosePart({ i }: { i: number }) {
  const key = useDeferredValue(
    tool.use((d) => JSON.stringify({ look: d.look, colors: d.colors, line: d.style.line })),
  );
  const a = useMemo(() => parseThumb(key), [key]);
  const value = tool.use((d) => d.cards[i]?.pose ?? 'down');
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: P.PoseId) =>
      drawTemplate(ctx, a, {
        name: '',
        mood: {},
        pose: v,
        frame: 'bust',
        at: { zoom: 66, y: 280 },
      }),
    [a],
  );
  return (
    <Section title="手勢" persistKey="chibi-sticker:pose" summary={L.POSE[value]}>
      <ThumbChoice
        aria-label="手勢"
        value={value}
        onValueChange={(v) =>
          tool.edit((d) => {
            const c = d.cards[i];
            if (c) c.pose = v;
          })
        }
        draw={draw}
        thumbWidth={THUMB}
        thumbHeight={THUMB}
        minItemWidth={74}
        options={opts(P.POSES, L.POSE)}
      />
      <F.Switch
        label="左右對調"
        get={(d) => d.cards[i]?.flip ?? false}
        set={(d, v) => {
          const c = d.cards[i];
          if (c) c.flip = v;
        }}
      />
    </Section>
  );
}
function MoodTab({ i }: { i: number }) {
  const marks = tool.use((d) => d.cards[i]?.mood.marks) ?? [];
  const toast = useToast();
  const onFrame = <K extends keyof Frame>(k: K) => ({
    get: (d: ChibiDoc) => (d.cards[i] ?? plainCard).frame[k],
    set: (d: ChibiDoc, v: Frame[K]) => {
      const c = d.cards[i];
      if (c) c.frame[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <EyesPart i={i} />
      <MoodPart i={i} k="mouth" title="嘴巴" list={P.MOUTHS} names={L.MOUTH} />
      <MoodPart i={i} k="brow" title="眉毛" list={P.BROWS} names={L.BROW} closed />
      <MoodPart i={i} k="blush" title="臉紅" list={P.BLUSHES} names={L.BLUSH} closed />
      <Section title="眼淚與臉色" persistKey="chibi-sticker:marks">
        <Toggles
          list={P.MARKS}
          names={L.MARK}
          values={marks}
          onChange={(v) =>
            tool.edit((d) => {
              const c = d.cards[i];
              if (c) c.mood.marks = v;
            })
          }
        />
      </Section>
      <PosePart i={i} />
      <Section
        title="動作"
        description="整組一起動，看「動起來」。"
        persistKey="chibi-sticker:motion"
      >
        <F.Pick
          label="這一張怎麼動"
          get={(d) => d.cards[i]?.motion ?? 'none'}
          set={(d, v) => {
            const c = d.cards[i];
            if (c) c.motion = v;
          }}
          options={opts(MOTIONS, L.MOTION)}
        />
        <F.Slide
          label="快慢"
          hint="整組一起改。"
          unit="%"
          min={50}
          max={200}
          {...onStyle('speed')}
        />
        <F.Slide
          label="幅度"
          hint="整組一起改。"
          unit="%"
          min={0}
          max={200}
          {...onStyle('power')}
        />
      </Section>
      <Section title="構圖" persistKey="chibi-sticker:frame">
        <Field label="拍多近">
          <div className="grid grid-cols-4 gap-1.5">
            {(Object.keys(FRAMES) as FrameId[]).map((f) => (
              <Button
                key={f}
                size="sm"
                onClick={() =>
                  tool.edit((d) => {
                    const c = d.cards[i];
                    if (c) Object.assign(c.frame, FRAMES[f]);
                  })
                }
              >
                {L.FRAME[f]}
              </Button>
            ))}
          </div>
        </Field>
        <F.Slide label="放大" unit="%" min={30} max={220} {...onFrame('zoom')} />
        <F.Slide label="歪頭" unit="°" min={-60} max={60} {...onFrame('tilt')} />
        <F.Slide
          label="轉頭"
          hint="負數往左看，正數往右看。"
          min={-100}
          max={100}
          {...onFrame('turn')}
        />
        <FieldRow columns={2}>
          <F.Num label="左右" unit="px" min={0} max={SIZE} {...onFrame('x')} />
          <F.Num label="上下" unit="px" min={0} max={SIZE} {...onFrame('y')} />
        </FieldRow>
        <div className="grid grid-cols-2 gap-2">
          <Button
            icon={<FlipHorizontal2 />}
            onClick={() => tool.edit((d) => onFrame('mirror').set(d, !onFrame('mirror').get(d)))}
          >
            左右翻轉
          </Button>
          <Button
            onClick={() => {
              tool.edit((d) => {
                const f = { ...(d.cards[i]?.frame ?? plainCard.frame) };
                for (const c of d.cards) c.frame = { ...f };
              });
              toast({ title: '整組的構圖都一樣了', tone: 'success' });
            }}
          >
            套用到整組
          </Button>
        </div>
      </Section>
    </div>
  );
}

/* ---------- 字與小東西 ---------- */
function WordTab({ i, id, setId }: { i: number; id: string | null; setId: (v: string) => void }) {
  const card = tool.use((d) => d.cards[i]) ?? plainCard;
  const colors = tool.use((d) => d.colors);
  const lineWidth = tool.use((d) => d.style.line);
  const n = pickedIndex(card.props, id);
  const p = card.props[n];
  const onCaption = <K extends keyof Caption>(k: K) => ({
    get: (d: ChibiDoc) => (d.cards[i] ?? plainCard).caption[k],
    set: (d: ChibiDoc, v: Caption[K]) => {
      const c = d.cards[i];
      if (c) c.caption[k] = v;
    },
  });
  const onProp = <K extends keyof Prop>(k: K) => ({
    get: (d: ChibiDoc) => (d.cards[i]?.props[n] ?? p ?? makeProp('sweat'))[k],
    set: (d: ChibiDoc, v: Prop[K]) => {
      const x = d.cards[i]?.props[n];
      if (x) x[k] = v;
    },
  });
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, kind: P.PropId) =>
      drawProp(ctx, { colors, line: lineWidth }, kind, PROP_COLOR[kind]),
    [colors, lineWidth],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="字" persistKey="chibi-sticker:caption">
        <F.Text
          label="台詞"
          hint="可以換行；空的就不放。"
          rows={2}
          maxLength={40}
          testId="chibi-caption"
          {...onCaption('text')}
        />
        {card.pose === 'sign' && (
          <Button
            onClick={() =>
              tool.edit((d) => {
                const c = d.cards[i];
                if (c)
                  Object.assign(c.caption, signSpot(c), {
                    style: 'plain',
                    rotate: 0,
                    vertical: false,
                  });
              })
            }
          >
            寫在牌子上
          </Button>
        )}
        <F.Seg
          label="樣式"
          columns={2}
          {...onCaption('style')}
          options={opts(CAPTION_STYLES, L.CAPTION_STYLE)}
        />
        <F.Color label="字的顏色" {...onCaption('color')} />
        <F.Slide label="字的大小" unit="px" min={24} max={200} {...onCaption('size')} />
        <F.Slide label="字轉角度" unit="°" min={-180} max={180} {...onCaption('rotate')} />
        <F.Switch label="直書" {...onCaption('vertical')} />
      </Section>
      <Section title="小東西" persistKey="chibi-sticker:props">
        <PickList
          aria-label="小東西"
          items={card.props}
          selectedId={p?.id ?? null}
          onSelect={setId}
          onItems={(fn) =>
            tool.edit((d) => {
              const c = d.cards[i];
              if (c) fn(c.props);
            })
          }
          create={() =>
            makeProp('heart', {
              x: card.props.length % 2 ? 96 : 546,
              y: 110 + Math.floor(card.props.length / 2) * 110,
            })
          }
          name={(x) => L.PROP[x.kind]}
          max={MAX_PROPS}
          addLabel="加一個"
          removeLabel="拿掉這個"
          empty="還沒有小東西。"
        />
      </Section>
      {p && (
        <Section title="這個小東西" persistKey="chibi-sticker:prop">
          <ThumbChoice
            aria-label="小東西的種類"
            value={p.kind}
            onValueChange={(v) =>
              tool.edit((d) => {
                onProp('kind').set(d, v);
                onProp('color').set(d, PROP_COLOR[v]);
              })
            }
            draw={draw}
            thumbWidth={THUMB}
            thumbHeight={THUMB}
            minItemWidth={62}
            options={opts(P.PROPS, L.PROP)}
          />
          <F.Color label="顏色" {...onProp('color')} />
          <F.Slide label="大小" unit="%" min={30} max={400} {...onProp('size')} />
          <F.Slide label="轉角度" unit="°" min={-180} max={180} {...onProp('rotate')} />
          <F.Switch label="左右相反" {...onProp('mirror')} />
          <F.Switch label="放在人物後面" {...onProp('behind')} />
        </Section>
      )}
    </div>
  );
}

/* ---------- 匯出：Discord ---------- */
function DiscordPack() {
  const count = tool.use((d) => d.cards.length);
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);
  const run = async (moving: boolean) => {
    const c = new AbortController();
    stop.current = c;
    setBusy('準備中');
    try {
      const d = tool.now();
      const r = await discordPack(d, moving, {
        signal: c.signal,
        onProgress: (done, total) => setBusy(`${done}／${total}`),
      });
      const name = `${safeFileName(d.name.trim() || S.name)}-Discord${moving ? '動態' : ''}貼圖.zip`;
      downloadBlob(r.blob, name);
      toast(
        r.heavy.length
          ? {
              title: `${r.heavy.length} 張超過 512 KB，Discord 不收`,
              description: r.heavy.join('、'),
              tone: 'warning',
            }
          : { title: `已下載 ${name}`, tone: 'success' },
      );
    } catch (e) {
      if (!c.signal.aborted)
        toast({
          title: '打包失敗',
          description: e instanceof Error ? e.message : undefined,
          tone: 'danger',
        });
    } finally {
      setBusy(null);
    }
  };
  return (
    <Section
      title="Discord 貼圖"
      description="320 × 320、每張 512 KB 以內，可以直接上傳到伺服器。"
      persistKey="chibi-sticker:discord"
    >
      <div className="grid gap-2">
        <Button
          icon={<Package />}
          disabled={!!busy}
          data-testid="chibi-discord"
          onClick={() => void run(false)}
        >
          {`${count} 張不動的（ZIP）`}
        </Button>
        <Button
          icon={<Package />}
          disabled={!!busy}
          data-testid="chibi-discord-moving"
          onClick={() => void run(true)}
        >
          {`${count} 張會動的（ZIP）`}
        </Button>
        {busy && (
          <Button onClick={() => stop.current?.abort()} data-testid="chibi-discord-stop">
            {`取消（${busy}）`}
          </Button>
        )}
      </div>
    </Section>
  );
}

/* ---------- 預覽下面的縮圖列 ---------- */
function Strip({ i, setId }: { i: number; setId: (id: string) => void }) {
  const d = useDeferredValue(tool.use((v) => v));
  const { look, colors, style, cards } = d;
  return (
    <ul
      aria-label="整組貼圖"
      data-testid="chibi-strip"
      className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(68px,1fr))] gap-1.5 p-0"
    >
      {cards.map((c, n) => (
        <li key={c.id} className="min-w-0">
          <StripItem
            card={c}
            look={look}
            colors={colors}
            style={style}
            pressed={n === i}
            label={c.name || `第 ${n + 1} 張`}
            setId={setId}
          />
        </li>
      ))}
    </ul>
  );
}
function StripItem({
  card,
  look,
  colors,
  style,
  pressed,
  label,
  setId,
}: {
  card: Card;
  look: P.Look;
  colors: P.Colors;
  style: Style;
  pressed: boolean;
  label: string;
  setId: (id: string) => void;
}): ReactNode {
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => drawCard(ctx, { look, colors }, card, style),
    [look, colors, card, style],
  );
  return <Pic label={label} draw={draw} pressed={pressed} onClick={() => setId(card.id)} />;
}

const PERSON = '#person';
const WORDS = '#words';
export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const [cardId, setCardId] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const i = pickedIndex(live.cards, cardId);
  const card = live.cards[i]!;
  const shown = d.cards[pickedIndex(d.cards, cardId)]!;
  const fonts = usePictureFonts([[ROUND_FONT, 400]], d.cards.map((c) => c.caption.text).join(''));
  const { frame, caption } = card;
  const rows = caption.text.split('\n');
  const long = Math.max(...rows.map((r) => [...r].length)) * caption.size;
  const [w, h] = caption.vertical
    ? [rows.length * caption.size * 1.2, long]
    : [long, rows.length * caption.size * 1.2];
  const head = Math.min(560, 5 * frame.zoom);
  const overlay = (
    <PictureHandles
      label="位置"
      width={SIZE}
      height={SIZE}
      selectedId={picked}
      onSelect={setPicked}
      gesture={tool.gesture}
      onMove={(id, x, y) =>
        tool.edit((v) => {
          const c = v.cards[i];
          const at =
            id === PERSON
              ? c?.frame
              : id === WORDS
                ? c?.caption
                : c?.props.find((p) => p.id === id);
          if (at) Object.assign(at, { x, y });
        })
      }
      items={[
        { id: PERSON, label: '人物', x: frame.x, y: frame.y, w: head, h: head },
        ...card.props.map((p, n) => ({
          id: p.id,
          label: `${L.PROP[p.kind]} ${n + 1}`,
          x: p.x,
          y: p.y,
          w: p.size,
          h: p.size,
        })),
        ...(caption.text.trim()
          ? [
              {
                id: WORDS,
                label: '字',
                x: caption.x,
                y: caption.y,
                w: Math.max(60, w),
                h: Math.max(40, h),
              },
            ]
          : []),
      ]}
    />
  );
  const { look, colors, style } = d;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const clip = useMemo(
    () => cardClip({ look, colors }, shown, style),
    [look, colors, shown, style, fonts],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 同上
  const views = useMemo(() => {
    const names = cardNames(d);
    const at = d.cards.indexOf(shown);
    return [
      {
        value: 'one',
        label: '這一張',
        name: names[at],
        picture: () => cardPicture({ look, colors }, shown, style),
      },
      {
        value: 'sheet',
        label: '整組',
        name: safeFileName(`${d.name.trim() || S.name}_整組`),
        picture: () => sheetPicture(d),
      },
    ];
  }, [d, look, colors, shown, style, fonts]);
  const choose = (id: string) => {
    setCardId(id);
    setPicked(null);
  };
  return (
    <PictureToolShell
      tool={tool}
      id="chibi"
      name={S.name}
      title={cardNames(d)[d.cards.indexOf(shown)] ?? S.name}
      usage={S.usage}
      start="one"
      tabs={[
        { value: 'who', label: '角色', content: <CharacterTab /> },
        {
          value: 'hair',
          label: '頭髮',
          content: (
            <div className="flex min-w-0 flex-col gap-4">
              <Part k="bangs" />
              <Part k="backHair" />
              <Part k="side" />
              <Part k="top" closed />
              <Part k="shine" closed />
            </div>
          ),
        },
        {
          value: 'wear',
          label: '穿戴',
          content: (
            <div className="flex min-w-0 flex-col gap-4">
              <Part k="clothes" />
              <Part k="hat" />
              <Part k="horn" closed />
              <Part k="gear" closed />
              <Part k="glasses" closed />
              <Part k="neck" closed />
              <Part k="behind" closed />
            </div>
          ),
        },
        { value: 'color', label: '顏色', content: <ColorTab /> },
        { value: 'set', label: '整組', content: <SetTab i={i} setId={choose} /> },
        { value: 'mood', label: '表情', content: <MoodTab i={i} /> },
        { value: 'words', label: '字', content: <WordTab i={i} id={picked} setId={setPicked} /> },
      ]}
      views={views.map((v) => (v.value === 'one' ? { ...v, overlay } : v))}
      motion={{ label: '動起來', clip }}
      strip={<Strip i={i} setId={choose} />}
      bundle={{
        label: `整組 ${d.cards.length} 張（ZIP）`,
        pictures: () => {
          const names = cardNames(d);
          return [
            ...d.cards.map((c, n) => ({ name: names[n]!, picture: cardPicture(d, c, d.style) })),
            { name: safeFileName(`${d.name.trim() || S.name}_整組`), picture: sheetPicture(d) },
          ];
        },
      }}
      output={<DiscordPack />}
    />
  );
}
