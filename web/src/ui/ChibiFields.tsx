/**
 * Q 版人物的設定欄位（2026-12-23，Q 版貼圖、打字桌寵共用）：隨機、範例、每一種零件的縮圖選單、配色、表情、手勢。
 * 人物怎麼畫在 `@/core/chibi`；和 `createDocFields` 一樣先接好狀態再用：
 *
 *   const C = createChibiFields(tool, { line: (d) => d.style.line, testId: 'chibi' });
 *   <C.Roll /> <C.Samples /> <C.Part k="hat" /> <C.Moods get={(d) => d.cards[i]?.mood} />
 *
 * `get` 拿到的是要改的那一份（在 tool.edit 裡直接改它），找不到時回傳 undefined。
 */
import { Dices } from 'lucide-react';
import { type ReactNode, useCallback, useDeferredValue, useMemo } from 'react';
import { CHARACTERS, PALETTES, type PaletteId } from '@/core/chibi/cast';
import {
  type Caption,
  type Character,
  makeMood,
  type Prop,
  ROLLS,
  rollCharacter,
  sampleCharacter,
} from '@/core/chibi/character';
import * as N from '@/core/chibi/names';
import * as P from '@/core/chibi/parts';
import { PROP_COLOR } from '@/core/chibi/props';
import {
  drawMood,
  drawPart,
  drawPose,
  drawProp,
  drawWho,
  parseThumb,
  THUMB,
  type ThumbBase,
  thumbKey,
  VIEWS,
} from '@/core/chibi/thumbs';
import type { DocTool } from '@/core/storage';
import { mix } from '@/core/vector/kit';
import { Button } from './Button';
import { createDocFields } from './docFields';
import { FieldRow } from './Field';
import { Section } from './Section';
import { LoopThumb, ThumbChoice } from './ThumbChoice';

const PART: Record<P.PartKey, { title: string; names: Record<string, string> }> = {
  face: { title: '臉型', names: N.FACE },
  ear: { title: '耳朵', names: N.EAR },
  shape: { title: '眼睛的形狀', names: N.SHAPE },
  iris: { title: '眼珠', names: N.IRIS },
  lash: { title: '睫毛', names: N.LASH },
  bangs: { title: '瀏海', names: N.BANG },
  side: { title: '兩側的頭髮', names: N.SIDE },
  backHair: { title: '後面的頭髮', names: N.BACK },
  top: { title: '呆毛', names: N.TOP },
  shine: { title: '頭髮的亮光', names: N.SHINE },
  hat: { title: '帽子', names: N.HAT },
  horn: { title: '耳朵與角', names: N.HORN },
  gear: { title: '頭飾', names: N.GEAR },
  glasses: { title: '眼鏡與面罩', names: N.GLASSES },
  clothes: { title: '衣服', names: N.CLOTHES },
  neck: { title: '脖子上', names: N.NECK },
  behind: { title: '背後', names: N.BEHIND },
};
const COLOR_GROUPS: readonly { title: string; ids: readonly P.ColorId[] }[] = [
  { title: '頭髮與臉', ids: ['hair', 'shade', 'skin', 'blush', 'mouth', 'line'] },
  { title: '眼睛', ids: ['eye', 'eye2', 'eyeR', 'eyeR2'] },
  { title: '穿戴的顏色', ids: ['cloth', 'cloth2', 'cloth3', 'hat', 'hat2', 'accent'] },
];
const SAMPLES = CHARACTERS.map((_, i) => sampleCharacter(i));
const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[];
export const nameOptions = <V extends string>(list: readonly V[], names: Record<V, string>) =>
  list.map((value) => ({ value, label: names[value] }));
export const THUMB_GRID =
  'm-0 grid list-none grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2 p-0';

/** 一格一張縮圖的按鈕；draw 用 useCallback 記住 */
export function ThumbButton({
  label,
  draw,
  onClick,
  pressed,
  width = THUMB,
  height = THUMB,
}: {
  label: string;
  draw: (ctx: CanvasRenderingContext2D) => void;
  onClick: () => void;
  pressed?: boolean;
  width?: number;
  height?: number;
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
      <span className="block w-full" style={{ aspectRatio: `${width} / ${height}` }}>
        <LoopThumb width={width} height={height} draw={draw} playing={false} />
      </span>
      <span className="w-full truncate text-xs text-fg">{label}</span>
    </button>
  );
}
/** 可以複選的一排按鈕 */
export function ToggleButtons<V extends string>({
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

type MoodKey = 'mouth' | 'brow' | 'blush';
export function createChibiFields<D extends Character>(
  tool: DocTool<D>,
  { line, testId }: { line: (d: D) => number; testId: string },
) {
  const F = createDocFields(tool);
  const key = (k: string) => `${tool.id}:${k}`;
  /** 選單縮圖要的資料：晚一點才重畫，選的時候不會卡 */
  function useBase<T = object>(extra?: (d: D) => T): ThumbBase & T {
    const text = useDeferredValue(
      tool.use((d) =>
        JSON.stringify({ look: d.look, colors: d.colors, line: line(d), ...extra?.(d) }),
      ),
    );
    return useMemo(() => JSON.parse(text) as ThumbBase & T, [text]);
  }

  /** 隨機一個，或只換一部分 */
  function Roll({ children }: { children?: ReactNode }) {
    return (
      <Section title="抽一個" persistKey={key('roll')}>
        <div className="grid grid-cols-2 gap-2">
          {ROLLS.map((what) => (
            <div key={what} className={what === 'all' ? 'col-span-2 grid' : 'grid'}>
              <Button
                variant={what === 'all' ? 'primary' : undefined}
                icon={what === 'all' ? <Dices /> : undefined}
                data-testid={`${testId}-roll-${what}`}
                onClick={() =>
                  tool.edit((d) => {
                    const { name, look, colors } = tool.now();
                    const seed = Math.floor(Math.random() * 1e9);
                    Object.assign(d, rollCharacter(seed, { name, look, colors }, what));
                  })
                }
              >
                {N.ROLL[what]}
              </Button>
            </div>
          ))}
        </div>
        {children}
      </Section>
    );
  }
  function Samples() {
    const width = useDeferredValue(tool.use(line));
    const draws = useMemo(
      () =>
        SAMPLES.map(
          (c) => (ctx: CanvasRenderingContext2D) => drawWho(ctx, { ...c, line: width }, VIEWS.head),
        ),
      [width],
    );
    return (
      <Section title="範例角色" persistKey={key('samples')}>
        <ul className={THUMB_GRID}>
          {SAMPLES.map((c, i) => (
            <li key={c.name} className="min-w-0">
              <ThumbButton
                label={c.name}
                draw={draws[i]!}
                onClick={() => tool.edit((d) => void Object.assign(d, structuredClone(c)))}
              />
            </li>
          ))}
        </ul>
      </Section>
    );
  }
  function Part({ k, closed }: { k: P.PartKey; closed?: boolean }) {
    const text = useDeferredValue(tool.use((d) => thumbKey(d, line(d), k)));
    const a = useMemo(() => parseThumb(text), [text]);
    const value = tool.use((d) => d.look[k]) as string;
    const draw = useCallback(
      (ctx: CanvasRenderingContext2D, v: string) => drawPart(ctx, a, k, v),
      [a, k],
    );
    const { title, names } = PART[k];
    return (
      <Section title={title} persistKey={key(k)} defaultOpen={!closed} summary={names[value]}>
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
          animate={false}
          minItemWidth={74}
          options={(P.LISTS[k] as readonly string[]).map((v) => ({ value: v, label: names[v]! }))}
        />
      </Section>
    );
  }
  function Details() {
    return (
      <Section title="臉上的特徵" persistKey={key('details')}>
        <ToggleButtons
          list={P.DETAILS}
          names={N.DETAIL}
          values={tool.use((d) => d.look.details)}
          onChange={(v) =>
            tool.edit((d) => {
              d.look.details = v;
            })
          }
        />
      </Section>
    );
  }
  function Palettes() {
    const a = useBase();
    const colors = tool.use((d) => d.colors);
    const current = PALETTE_IDS.find((id) =>
      P.COLORS.every((k) => PALETTES[id].colors[k] === colors[k]),
    );
    const draw = useCallback(
      (ctx: CanvasRenderingContext2D, id: string) =>
        drawWho(ctx, { ...a, colors: PALETTES[id as PaletteId].colors }, VIEWS.full),
      [a],
    );
    return (
      <Section title="整組配色" persistKey={key('palette')}>
        <ThumbChoice
          aria-label="整組配色"
          value={current ?? ''}
          onValueChange={(id) =>
            tool.edit((d) => {
              d.colors = { ...PALETTES[id as PaletteId].colors };
            })
          }
          draw={draw}
          thumbWidth={THUMB}
          thumbHeight={THUMB}
          animate={false}
          minItemWidth={74}
          options={PALETTE_IDS.map((id) => ({ value: id as string, label: PALETTES[id].name }))}
        />
      </Section>
    );
  }
  function ColorGroups() {
    return COLOR_GROUPS.map((g) => (
      <Section key={g.title} title={g.title} persistKey={key(`color-${g.ids[0]}`)}>
        <FieldRow columns={2}>
          {g.ids.map((k) => (
            <F.Color
              key={k}
              label={N.COLOR[k]}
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
    ));
  }

  /* ---------- 表情與手勢 ---------- */
  type Get<T> = (d: D) => T | undefined;
  const moodOf = (get: Get<P.Mood>) => (d: D) => get(d) ?? makeMood();
  function MoodPart({
    get,
    k,
    title,
    list,
    names,
    closed,
  }: {
    get: Get<P.Mood>;
    k: MoodKey;
    title: string;
    list: readonly string[];
    names: Record<string, string>;
    closed?: boolean;
  }) {
    const a = useBase((d) => ({
      mood: { ...moodOf(get)(d), [k]: undefined } as unknown as P.Mood,
    }));
    const value = tool.use((d) => moodOf(get)(d)[k]) as string;
    const draw = useCallback(
      (ctx: CanvasRenderingContext2D, v: string) =>
        drawMood(ctx, a, { ...a.mood, [k]: v } as P.Mood),
      [a, k],
    );
    return (
      <Section title={title} persistKey={key(k)} defaultOpen={!closed} summary={names[value]}>
        <ThumbChoice
          aria-label={title}
          value={value}
          onValueChange={(v) =>
            tool.edit((d) => {
              const m = get(d) as unknown as Record<string, string> | undefined;
              if (m) m[k] = v;
            })
          }
          draw={draw}
          thumbWidth={THUMB}
          thumbHeight={THUMB}
          animate={false}
          minItemWidth={74}
          options={list.map((v) => ({ value: v, label: names[v]! }))}
        />
      </Section>
    );
  }
  function Eyes({ get }: { get: Get<P.Mood> }) {
    const a = useBase((d) => ({
      mood: { ...moodOf(get)(d), eyeL: undefined, eyeR: undefined } as unknown as P.Mood,
    }));
    const mood = tool.use((d) => get(d));
    const both = mood && mood.eyeL === mood.eyeR ? mood.eyeL : '';
    const draw = useCallback(
      (ctx: CanvasRenderingContext2D, v: string) =>
        drawMood(ctx, a, { ...a.mood, eyeL: v, eyeR: v } as P.Mood),
      [a],
    );
    const side = (k: 'eyeL' | 'eyeR') => ({
      get: (d: D) => moodOf(get)(d)[k],
      set: (d: D, v: P.Mood['eyeL']) => {
        const m = get(d);
        if (m) m[k] = v;
      },
    });
    return (
      <Section title="眼睛" persistKey={key('eyes')} summary={both ? N.EYE[both] : '左右不同'}>
        <ThumbChoice
          aria-label="兩隻眼睛"
          value={both as string}
          onValueChange={(v) =>
            tool.edit((d) => {
              side('eyeL').set(d as D, v as P.Mood['eyeL']);
              side('eyeR').set(d as D, v as P.Mood['eyeL']);
            })
          }
          draw={draw}
          thumbWidth={THUMB}
          thumbHeight={THUMB}
          animate={false}
          minItemWidth={74}
          options={P.EYES.map((v) => ({ value: v as string, label: N.EYE[v] }))}
        />
        <FieldRow columns={2}>
          <F.Pick label="左邊的眼睛" {...side('eyeL')} options={nameOptions(P.EYES, N.EYE)} />
          <F.Pick label="右邊的眼睛" {...side('eyeR')} options={nameOptions(P.EYES, N.EYE)} />
        </FieldRow>
      </Section>
    );
  }
  /** 眼睛、嘴巴、眉毛、臉紅、眼淚 */
  function Moods({ get }: { get: Get<P.Mood> }) {
    const marks = tool.use((d) => get(d)?.marks);
    return (
      <>
        <Eyes get={get} />
        <MoodPart get={get} k="mouth" title="嘴巴" list={P.MOUTHS} names={N.MOUTH} />
        <MoodPart get={get} k="brow" title="眉毛" list={P.BROWS} names={N.BROW} closed />
        <MoodPart get={get} k="blush" title="臉紅" list={P.BLUSHES} names={N.BLUSH} closed />
        <Section title="眼淚與臉色" persistKey={key('marks')}>
          <ToggleButtons
            list={P.MARKS}
            names={N.MARK}
            values={marks ?? []}
            onChange={(v) =>
              tool.edit((d) => {
                const m = get(d as D);
                if (m) m.marks = v;
              })
            }
          />
        </Section>
      </>
    );
  }
  function Pose({ get }: { get: Get<{ pose: P.PoseId; flip: boolean }> }) {
    const a = useBase();
    const value = tool.use((d) => get(d)?.pose ?? 'down');
    const draw = useCallback(
      (ctx: CanvasRenderingContext2D, v: P.PoseId) => drawPose(ctx, a, v),
      [a],
    );
    return (
      <Section title="手勢" persistKey={key('pose')} summary={N.POSE[value]}>
        <ThumbChoice
          aria-label="手勢"
          value={value}
          onValueChange={(v) =>
            tool.edit((d) => {
              const c = get(d as D);
              if (c) c.pose = v;
            })
          }
          draw={draw}
          thumbWidth={THUMB}
          thumbHeight={THUMB}
          animate={false}
          minItemWidth={74}
          options={nameOptions(P.POSES, N.POSE)}
        />
        <F.Switch
          label="左右對調"
          get={(d) => get(d)?.flip ?? false}
          set={(d, v) => {
            const c = get(d);
            if (c) c.flip = v;
          }}
        />
      </Section>
    );
  }
  /** 選到的那個小東西：種類、顏色、大小、角度 */
  function PropPart({ get, now }: { get: Get<Prop>; now: Prop }) {
    const colors = tool.use((d) => d.colors);
    const width = tool.use(line);
    const draw = useCallback(
      (ctx: CanvasRenderingContext2D, kind: P.PropId) =>
        drawProp(ctx, { colors, line: width }, kind, PROP_COLOR[kind]),
      [colors, width],
    );
    const on = <K extends keyof Prop>(k: K) => ({
      get: (d: D) => (get(d) ?? now)[k],
      set: (d: D, v: Prop[K]) => {
        const p = get(d);
        if (p) p[k] = v;
      },
    });
    return (
      <Section title="這個小東西" persistKey={key('prop')}>
        <ThumbChoice
          aria-label="小東西的種類"
          value={now.kind}
          onValueChange={(v) =>
            tool.edit((d) => {
              on('kind').set(d as D, v);
              on('color').set(d as D, PROP_COLOR[v]);
            })
          }
          draw={draw}
          thumbWidth={THUMB}
          thumbHeight={THUMB}
          animate={false}
          minItemWidth={62}
          options={nameOptions(P.PROPS, N.PROP)}
        />
        <F.Color label="顏色" {...on('color')} />
        <F.Slide label="大小" unit="%" min={30} max={400} {...on('size')} />
        <F.Slide label="轉角度" unit="°" min={-180} max={180} {...on('rotate')} />
        <F.Switch label="左右相反" {...on('mirror')} />
        <F.Switch label="放在人物後面" {...on('behind')} />
      </Section>
    );
  }
  /** 台詞；extra 放在輸入框下面 */
  function Words({ get, now, extra }: { get: Get<Caption>; now: Caption; extra?: ReactNode }) {
    const on = <K extends keyof Caption>(k: K) => ({
      get: (d: D) => (get(d) ?? now)[k],
      set: (d: D, v: Caption[K]) => {
        const c = get(d);
        if (c) c[k] = v;
      },
    });
    return (
      <Section title="字" persistKey={key('caption')}>
        <F.Text
          label="台詞"
          hint="可以換行；空的就不放。"
          rows={2}
          maxLength={40}
          testId={`${testId}-caption`}
          {...on('text')}
        />
        {extra}
        <F.Seg
          label="樣式"
          columns={2}
          {...on('style')}
          options={nameOptions(['double', 'outline', 'bubble', 'plain'] as const, N.CAPTION_STYLE)}
        />
        <F.Color label="字的顏色" {...on('color')} />
        <F.Slide label="字的大小" unit="px" min={24} max={200} {...on('size')} />
        <F.Slide label="字轉角度" unit="°" min={-180} max={180} {...on('rotate')} />
        <F.Switch label="直書" {...on('vertical')} />
      </Section>
    );
  }
  return {
    Roll,
    Samples,
    Part,
    Details,
    Palettes,
    ColorGroups,
    Moods,
    Pose,
    PropPart,
    Words,
    useBase,
  };
}
