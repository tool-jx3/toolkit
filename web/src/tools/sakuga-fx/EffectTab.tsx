import { Dices } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import {
  type Cel,
  FLAME_BURN,
  FLAME_FROM,
  FLAME_IDS,
  FORM_IDS,
  FORMS,
  type FormId,
  HOLDS,
  isFlame,
  isWipe,
  KIND_IDS,
  KINDS,
  type KindId,
  MOVE_IDS,
  MOVES,
  type MoveId,
  preset,
  type Recipe,
  totalFrames,
  WAYS,
  WILD,
  WIPE_IDS,
  WIPES,
  type Wild,
} from '@/core/sakugafx';
import {
  Button,
  Field,
  LoopThumb,
  Section,
  Segmented,
  Select,
  TemplateGallery,
  ThumbChoice,
  Toggle,
} from '@/ui';
import { paintThumb, THUMB } from './draw';
import {
  type Candidate,
  DRAWS,
  type Draw,
  deal,
  inDuo,
  layerOf,
  posterFrame,
  SCENES,
  setEffect,
  tool,
  withIds,
} from './model';
import { F, type Focus } from './shared';
import { DRAW_HINT, DRAW_LABEL, END_OPTIONS, WILD_LABEL } from './strings';

const one = (recipe: Recipe): Cel[] => [{ recipe, start: 0, x: 0, y: 0, scale: 1, laps: 1 }];
/** u＜0＝停在看得出是什麼的那一格 */
const drawAt = (ctx: CanvasRenderingContext2D, cels: readonly Cel[], u: number) =>
  paintThumb(ctx, cels, u < 0 ? posterFrame(cels) : Math.floor(u * totalFrames(cels)));
const drawPreset = (ctx: CanvasRenderingContext2D, id: Recipe['effect'], u: number) =>
  drawAt(ctx, one(preset(id)), u);
const card = (id: string, name: string, cels: readonly Cel[]) => ({
  id,
  name,
  thumbnail: ({ playing }: { playing: boolean }) => (
    <LoopThumb
      {...THUMB}
      draw={(ctx, u) => drawAt(ctx, cels, u)}
      playing={playing}
      stillTime={-1}
      period={totalFrames(cels) / 24}
    />
  ),
});
const TEMPLATES = SCENES.map((s) => ({ ...card(s.id, s.name, s.cels), data: s.cels }));
const THUMBS = {
  thumbWidth: THUMB.width,
  thumbHeight: THUMB.height,
  stillTime: -1,
  frames: 40,
  fps: 24,
};
const reseed = (id: number) =>
  tool.edit((d) => {
    const r = layerOf(d, id).recipe;
    r.seed = (r.seed % 99999) + 1;
  });

function Variants({ id, recipe, duo }: { id: number; recipe: Recipe; duo: string }) {
  const kind = recipe.effect as KindId;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 兩色的設定用字串比較
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: string, u: number) =>
      drawAt(ctx, one(inDuo({ ...recipe, variant: Number(v) }, tool.now().duo)), u),
    [recipe, duo],
  );
  return (
    <ThumbChoice<string>
      aria-label="固定的演法"
      value={String(recipe.variant)}
      onValueChange={(v) =>
        tool.edit((d) => {
          layerOf(d, id).recipe.variant = Number(v);
        })
      }
      options={KINDS[kind].variants.map((label, i) => ({ value: String(i), label }))}
      draw={draw}
      {...THUMBS}
    />
  );
}
function Motions({ id, recipe, duo }: { id: number; recipe: Recipe; duo: string }) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: 兩色的設定用字串比較
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: Partial<Recipe['motion']>, u: number) =>
      drawAt(ctx, one(inDuo({ ...recipe, motion: { ...recipe.motion, ...v } }, tool.now().duo)), u),
    [recipe, duo],
  );
  const drawForm = useCallback(
    (ctx: CanvasRenderingContext2D, form: FormId, u: number) => draw(ctx, { form }, u),
    [draw],
  );
  const drawMove = useCallback(
    (ctx: CanvasRenderingContext2D, move: MoveId, u: number) => draw(ctx, { move }, u),
    [draw],
  );
  return (
    <>
      <Field label="從哪裡出來">
        <ThumbChoice<FormId>
          aria-label="從哪裡出來"
          value={recipe.motion.form}
          onValueChange={(v) =>
            tool.edit((d) => {
              layerOf(d, id).recipe.motion.form = v;
            })
          }
          options={FORM_IDS.map((value) => ({ value, label: FORMS[value].name }))}
          draw={drawForm}
          {...THUMBS}
        />
      </Field>
      <Field label="怎麼動">
        <ThumbChoice<MoveId>
          aria-label="怎麼動"
          value={recipe.motion.move}
          onValueChange={(v) =>
            tool.edit((d) => {
              layerOf(d, id).recipe.motion.move = v;
            })
          }
          options={MOVE_IDS.map((value) => ({ value, label: MOVES[value].name }))}
          draw={drawMove}
          {...THUMBS}
        />
      </Field>
      <F.Pick
        label="怎麼結束"
        get={(d) => layerOf(d, id).recipe.motion.end}
        set={(d, v) => {
          layerOf(d, id).recipe.motion.end = v;
        }}
        options={END_OPTIONS}
      />
    </>
  );
}
const numbered = (labels: readonly string[]) =>
  labels.map((label, i) => ({ value: String(i), label }));
const WAY_OPTIONS = numbered(WAYS);
const FROM_OPTIONS = numbered(FLAME_FROM.map(([label]) => label));
const BURN_OPTIONS = numbered(FLAME_BURN);
const PLAIN_WIPES = WIPE_IDS.filter((id) => !isFlame(id));
function WipeFields({ id, flame }: { id: number; flame: boolean }) {
  return (
    <>
      <F.Pick
        label={flame ? '從哪裡過來' : '怎麼蓋住'}
        get={(d) => String(layerOf(d, id).recipe.wipe.enter)}
        set={(d, v) => {
          layerOf(d, id).recipe.wipe.enter = Number(v);
        }}
        options={flame ? FROM_OPTIONS : WAY_OPTIONS}
      />
      <F.Pick
        label="怎麼退開"
        get={(d) => String(layerOf(d, id).recipe.wipe.leave)}
        set={(d, v) => {
          layerOf(d, id).recipe.wipe.leave = Number(v);
        }}
        options={flame ? BURN_OPTIONS : WAY_OPTIONS}
      />
      <F.Seg
        label="蓋住多久"
        get={(d) => String(layerOf(d, id).recipe.wipe.hold)}
        set={(d, v) => {
          layerOf(d, id).recipe.wipe.hold = Number(v);
        }}
        options={numbered(HOLDS.map(([label]) => label))}
      />
    </>
  );
}

function DrawSection({ focus }: { focus: Focus }) {
  const [mode, setMode] = useState<Draw>('more');
  const [wild, setWild] = useState<Wild>('normal');
  const [recolor, setRecolor] = useState(false);
  const [hand, setHand] = useState<Candidate[]>([]);
  const [used, setUsed] = useState<string | null>(null);
  const items = useMemo(
    () =>
      hand.map((c) => ({
        ...card(
          c.id,
          c.name,
          (c.cels ?? one(c.recipe!)).map((v) => ({
            ...v,
            recipe: inDuo(v.recipe, tool.now().duo),
          })),
        ),
        data: c,
      })),
    [hand],
  );
  return (
    <Section title="抽候選" persistKey="sakuga-fx:draw">
      <Field label="抽什麼" hint={DRAW_HINT[mode]}>
        <Select<Draw>
          value={mode}
          onValueChange={setMode}
          options={DRAWS.map((value) => ({ value, label: DRAW_LABEL[value] }))}
        />
      </Field>
      <Field label="變化的幅度">
        <Segmented<Wild>
          value={wild}
          onValueChange={setWild}
          options={WILD.map((value) => ({ value, label: WILD_LABEL[value] }))}
          fullWidth
        />
      </Field>
      {mode === 'more' && (
        <Field label="配色也一起換" layout="inline">
          <Toggle checked={recolor} onCheckedChange={setRecolor} />
        </Field>
      )}
      <Button
        variant="primary"
        onClick={() => {
          setUsed(null);
          setHand(
            deal(mode, layerOf(tool.now(), focus.id).recipe, { wild, recolor, dice: Math.random }),
          );
        }}
      >
        <Dices className="size-4" aria-hidden="true" />抽 8 個
      </Button>
      {items.length > 0 && (
        <TemplateGallery<Candidate>
          size="sm"
          confirm={false}
          aria-label="抽到的候選"
          templates={items}
          activeId={used}
          onApply={({ id, data }) => {
            setUsed(id);
            if (data.cels) {
              const layers = withIds(data.cels);
              tool.edit((d) => {
                d.layers = layers;
              });
              focus.set(layers.at(-1)!.id);
            } else
              tool.edit((d) => {
                const l = layerOf(d, focus.id);
                l.recipe = { ...data.recipe!, duo: null };
              });
          }}
        />
      )}
    </Section>
  );
}

export function EffectTab({ focus }: { focus: Focus }) {
  const { id } = focus;
  const recipe = tool.use((d) => layerOf(d, id).recipe);
  const duo = tool.use((d) => JSON.stringify(d.duo));
  const later = useDeferredValue(recipe);
  const { effect } = recipe;
  const change = (v: Recipe['effect']) => tool.edit((d) => setEffect(layerOf(d, id), v));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="演出" persistKey="sakuga-fx:scene" defaultOpen={false}>
        <TemplateGallery
          size="sm"
          confirm={false}
          templates={TEMPLATES}
          onApply={(t) => {
            const layers = withIds(structuredClone(t.data));
            tool.edit((d) => {
              d.layers = layers;
            });
            focus.set(layers.at(-1)!.id);
          }}
        />
      </Section>
      <Section title="特效" persistKey="sakuga-fx:kind">
        <ThumbChoice<Recipe['effect']>
          aria-label="特效"
          value={effect}
          onValueChange={change}
          options={KIND_IDS.map((value) => ({ value, label: KINDS[value].name }))}
          draw={drawPreset}
          {...THUMBS}
        />
      </Section>
      <Section title="場面轉換" persistKey="sakuga-fx:wipe">
        <ThumbChoice<Recipe['effect']>
          aria-label="場面轉換"
          value={effect}
          onValueChange={change}
          options={PLAIN_WIPES.map((value) => ({ value, label: WIPES[value].name }))}
          draw={drawPreset}
          {...THUMBS}
        />
      </Section>
      <Section title="手繪火焰轉場" persistKey="sakuga-fx:flame">
        <ThumbChoice<Recipe['effect']>
          aria-label="手繪火焰轉場"
          value={effect}
          onValueChange={change}
          options={FLAME_IDS.map((value) => ({ value, label: WIPES[value].name }))}
          draw={drawPreset}
          {...THUMBS}
        />
      </Section>
      <Section title="演法" persistKey="sakuga-fx:motion">
        {isWipe(effect) ? (
          <WipeFields id={id} flame={isFlame(effect)} />
        ) : (
          <>
            <F.Seg
              label="演法的來源"
              get={(d) => (layerOf(d, id).recipe.variant === null ? 'free' : 'fixed')}
              set={(d, v) => {
                layerOf(d, id).recipe.variant = v === 'free' ? null : 0;
              }}
              options={[
                { value: 'fixed', label: '固定的' },
                { value: 'free', label: '自己組合' },
              ]}
            />
            {/* later 可能還是上一種特效 */}
            {later.effect !== effect ? null : recipe.variant === null ? (
              <Motions id={id} recipe={later} duo={duo} />
            ) : (
              <Variants id={id} recipe={later} duo={duo} />
            )}
          </>
        )}
        <Button onClick={() => reseed(id)}>換一種排法</Button>
      </Section>
      <DrawSection focus={focus} />
    </div>
  );
}
