/** 蠟筆插圖：蠟筆線＋水彩的可愛插圖，選零件組圖，也能用一樣的筆自己畫。規格：docs/refactor/specs/crayon-art.md */
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Dices,
  Eraser,
  FlipHorizontal2,
  Plus,
  Shuffle,
} from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import type { Placement } from '@/core/scene';
import type { PictureFinish } from '@/core/vector';
import { Button, Field, Section, Segmented, ThumbChoice, Toggle } from '@/ui';
import { ColorField } from '@/ui/ColorField';
import { cn } from '@/ui/cn';
import { createDocFields } from '@/ui/docFields';
import { LayoutCanvas, type LayoutSticker, type StickerPhase } from '@/ui/LayoutCanvas';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { Slider } from '@/ui/Slider';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { usePictureFonts } from '@/ui/usePictureFonts';
import * as A from './animal';
import { DrawLayer, type Pen } from './DrawLayer';
import { DOODLE_IDS, DOODLES, type DoodleId } from './doodles';
import { ITEM_IDS, type ItemId, itemSpec } from './items';
import {
  type ArtDoc,
  applyPlacement,
  BACKDROPS,
  BRUSH_IDS,
  BRUSHES,
  FONTS,
  type FontId,
  GROUNDS,
  KIND_NAMES,
  MAX_OBJS,
  MAX_STROKES,
  make,
  newItem,
  newText,
  type Obj,
  PATTERNS_BG,
  placementOf,
  resize,
  SIZES,
  type SizeId,
  type Stroke,
  sizeOf,
  type Thing,
  tool,
  uid,
} from './model';
import {
  CHARACTER_IDS,
  CHARACTERS,
  type CharacterId,
  COATS,
  randomLook,
  SCENE_IDS,
  SCENES,
  type SceneId,
  sceneDoc,
} from './presets';
import { paintScene, soloPicture } from './scene';
import { S } from './strings';
import {
  drawDoodleThumb,
  drawItemThumb,
  drawLook,
  drawScene,
  drawWhole,
  later,
  THUMB,
} from './thumbs';

const F = createDocFields(tool);
type Kinded<K extends Obj['kind']> = Extract<Obj, { kind: K }>;
const opts = <V extends string>(m: Record<V, string>) =>
  (Object.keys(m) as V[]).map((value) => ({ value, label: m[value] }));
const named = <V extends string>(m: Record<V, readonly [string, ...unknown[]]>) =>
  (Object.keys(m) as V[]).map((value) => ({ value, label: m[value][0] }));

/** 柔和的底色 */
const SOFT = [
  '#cfe3ea',
  '#f4c7bd',
  '#f8cfd4',
  '#f6dfae',
  '#dfe9c2',
  '#bcdccf',
  '#b9d4e6',
  '#d8cdea',
  '#f3e0c8',
  '#cdbfa8',
  '#8f98c6',
  '#7f8db8',
];
/** 畫東西的顏色 */
const PAINT = [
  '#6b3b30',
  '#e8756a',
  '#f3a097',
  '#f0a45f',
  '#f2c561',
  '#8fb87f',
  '#7fb3c9',
  '#7f93c9',
  '#b09ad6',
  '#fff6ea',
  '#a5785c',
  '#77707f',
];

/* ---------- 選到的東西 ---------- */

/** 改選到的那一個（不是這一種就不動） */
const change = <K extends Obj['kind']>(id: string, kind: K, fn: (o: Kinded<K>) => void) =>
  tool.edit((d) => {
    const o = d.objs.find((v) => v.id === id);
    if (o?.kind === kind) fn(o as Kinded<K>);
  });
const useObj = <K extends Obj['kind']>(id: string, kind: K): Kinded<K> | null =>
  tool.use((d) => {
    const o = d.objs.find((v) => v.id === id);
    return o?.kind === kind ? (o as Kinded<K>) : null;
  });

/* ---------- 範本 ---------- */

const SCENE_FONTS = Object.values(FONTS).map((f) => [f[1], 400] as const);
const SCENE_TEXT = SCENE_IDS.flatMap((id) =>
  (SCENES[id].put as readonly (readonly [Thing, ...unknown[]])[]).map(([t]) =>
    t.kind === 'text' ? t.text : '',
  ),
).join('');
const SCENE_OPTIONS = SCENE_IDS.map((value) => ({ value, label: SCENES[value].name }));
const CHARACTER_OPTIONS = CHARACTER_IDS.map((value) => ({ value, label: CHARACTERS[value][0] }));

function SceneTab({
  onScene,
  onAdd,
}: {
  onScene: (id: SceneId) => void;
  onAdd: (t: Thing, name: string) => void;
}) {
  const fonts = usePictureFonts(SCENE_FONTS, SCENE_TEXT);
  const [last, setLast] = useState<SceneId | ''>('');
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: SceneId | '') =>
      id && later(ctx, () => drawScene(ctx, id, fonts)),
    [fonts],
  );
  const [who, setWho] = useState<CharacterId | ''>('');
  const drawWho = useCallback(
    (ctx: CanvasRenderingContext2D, id: CharacterId | '') =>
      id && later(ctx, () => drawWhole(ctx, CHARACTERS[id][1])),
    [],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="整張的範本"
        persistKey="crayon-art:scenes"
        description="點了會換掉現在的圖，可以按復原回來。"
      >
        <ThumbChoice<SceneId | ''>
          aria-label="整張的範本"
          options={SCENE_OPTIONS}
          value={last}
          onValueChange={(v) => {
            if (!v) return;
            setLast(v);
            onScene(v);
          }}
          draw={draw}
          thumbWidth={220}
          thumbHeight={220}
          minItemWidth={104}
        />
      </Section>
      <Section
        title="現成的角色"
        persistKey="crayon-art:characters"
        description="點一個就加進圖裡，加了之後每個零件都能改。"
      >
        <Button
          icon={<Dices />}
          data-testid="crayon-random"
          onClick={() =>
            onAdd(
              { kind: 'animal', look: randomLook(1 + Math.floor(Math.random() * 99999)) },
              '隨機角色',
            )
          }
        >
          隨機一隻
        </Button>
        <ThumbChoice<CharacterId | ''>
          aria-label="現成的角色"
          options={CHARACTER_OPTIONS}
          value={who}
          onValueChange={(v) => {
            if (!v) return;
            onAdd({ kind: 'animal', look: structuredClone(CHARACTERS[v][1]) }, CHARACTERS[v][0]);
            /* 不留在選取的樣子，同一個可以連續加 */
            setWho('');
          }}
          draw={drawWho}
          thumbWidth={THUMB}
          thumbHeight={THUMB}
          minItemWidth={72}
        />
      </Section>
    </div>
  );
}

/* ---------- 角色的零件 ---------- */

const PARTS = {
  body: ['身體', named2(A.BODIES)],
  ears: ['耳朵與角', named(A.EARS)],
  tail: ['尾巴', named(A.TAILS)],
  back: ['背後', named(A.BACKS)],
  pattern: ['花紋', named(A.PATTERNS)],
  hair: ['頭髮', named(A.HAIRS)],
  hat: ['帽子與頭飾', named(A.HATS)],
  eyes: ['眼睛', named(A.EYES)],
  mouth: ['嘴巴', named(A.MOUTHS)],
  nose: ['鼻子', named(A.NOSES)],
  blush: ['腮紅', named(A.BLUSHES)],
  neck: ['脖子', named(A.NECKS)],
  wear: ['衣服', named(A.WEARS)],
  hands: ['手的姿勢', named(A.HANDS)],
  hold: [
    '手上拿的',
    [
      { value: 'none', label: '沒有' },
      ...ITEM_IDS.map((value) => ({ value: value as string, label: itemSpec(value).name })),
    ],
  ],
} as const;
type PartKey = keyof typeof PARTS;
function named2<V extends string>(m: Record<V, { name: string }>) {
  return (Object.keys(m) as V[]).map((value) => ({ value, label: m[value].name }));
}
type ColorKey =
  | 'main'
  | 'second'
  | 'pink'
  | 'hairColor'
  | 'hatColor'
  | 'neckColor'
  | 'wearColor'
  | 'holdColor';
/** 這個零件自己的顏色 */
const TINT: Partial<Record<PartKey, readonly [ColorKey, string]>> = {
  hair: ['hairColor', '頭髮的顏色'],
  hat: ['hatColor', '帽子的顏色'],
  neck: ['neckColor', '脖子上的顏色'],
  wear: ['wearColor', '衣服的顏色'],
  hold: ['holdColor', '拿的東西的顏色'],
};
function LookColor({
  id,
  k,
  label,
  hint,
}: {
  id: string;
  k: ColorKey;
  label: string;
  hint?: string;
}) {
  return (
    <F.Color
      label={label}
      hint={hint}
      get={(d) => {
        const o = d.objs.find((v) => v.id === id);
        return o?.kind === 'animal' ? o.look[k] : '#ffffff';
      }}
      set={(d, v) => {
        const o = d.objs.find((x) => x.id === id);
        if (o?.kind === 'animal') o.look[k] = v;
      }}
    />
  );
}
function Part({ id, k, closed = true }: { id: string; k: PartKey; closed?: boolean }) {
  const o = useObj(id, 'animal');
  const look = useDeferredValue(o?.look);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: string) =>
      look && later(ctx, () => drawLook(ctx, look, k, v)),
    [look, k],
  );
  if (!o) return null;
  const [title, options] = PARTS[k];
  const value = o.look[k] as string;
  const tint = TINT[k];
  return (
    <Section
      title={title}
      persistKey={`crayon-art:part:${k}`}
      defaultOpen={!closed}
      summary={
        (options as readonly { value: string; label: string }[]).find((v) => v.value === value)
          ?.label
      }
    >
      {tint && value !== 'none' && <LookColor id={id} k={tint[0]} label={tint[1]} />}
      <ThumbChoice<string>
        aria-label={title}
        options={options as readonly { value: string; label: string }[]}
        value={value}
        onValueChange={(v) =>
          change(id, 'animal', (x) => {
            Object.assign(x.look, { [k]: v });
            /* 換東西拿時先用它原本的顏色 */
            if (k === 'hold' && v !== 'none') x.look.holdColor = itemSpec(v as ItemId).a;
          })
        }
        draw={draw}
        thumbWidth={THUMB}
        thumbHeight={THUMB}
        minItemWidth={72}
      />
    </Section>
  );
}
function AnimalPanel({ id }: { id: string }) {
  return (
    <>
      <Section title="角色的顏色" persistKey="crayon-art:coat">
        <Button
          icon={<Dices />}
          data-testid="crayon-reroll"
          onClick={() =>
            change(id, 'animal', (o) => {
              o.look = randomLook(1 + Math.floor(Math.random() * 99999));
            })
          }
        >
          整隻隨機
        </Button>
        <F.Pick<string>
          label="現成的配色"
          get={(d) => {
            const o = d.objs.find((v) => v.id === id);
            if (o?.kind !== 'animal') return 'custom';
            const { main, second, pink } = o.look;
            return (
              COATS.find((c) => c[1] === main && c[2] === second && c[3] === pink)?.[0] ?? 'custom'
            );
          }}
          set={(d, v) => {
            const o = d.objs.find((x) => x.id === id);
            const c = COATS.find((x) => x[0] === v);
            if (o?.kind === 'animal' && c) [, o.look.main, o.look.second, o.look.pink] = c;
          }}
          options={[
            ...COATS.map(([value]) => ({ value, label: value })),
            { value: 'custom', label: '自訂' },
          ]}
        />
        <LookColor id={id} k="main" label="身體" />
        <LookColor id={id} k="second" label="花紋與角" hint="肚子、斑點、耳尖、角和翅膀。" />
        <LookColor id={id} k="pink" label="腮紅" hint="腮紅和耳朵裡面。" />
      </Section>
      <Part id={id} k="body" closed={false} />
      {(
        [
          'ears',
          'eyes',
          'mouth',
          'nose',
          'blush',
          'hair',
          'hat',
          'neck',
          'wear',
          'hold',
          'hands',
          'pattern',
          'tail',
          'back',
        ] as const
      ).map((k) => (
        <Part key={k} id={id} k={k} />
      ))}
    </>
  );
}

/* ---------- 小物、塗鴉、文字、自己畫的 ---------- */

const ITEM_OPTIONS = ITEM_IDS.map((value) => ({ value, label: itemSpec(value).name }));
const itemThumb = (ctx: CanvasRenderingContext2D, id: ItemId) =>
  later(ctx, () => drawItemThumb(ctx, id));
const doodleThumb = (ctx: CanvasRenderingContext2D, id: DoodleId) =>
  later(ctx, () => drawDoodleThumb(ctx, id));
const DOODLE_OPTIONS = DOODLE_IDS.map((value) => ({ value, label: DOODLES[value][0] }));
function ObjColor<K extends Obj['kind']>({
  id,
  kind,
  k,
  label,
  hint,
}: {
  id: string;
  kind: K;
  k: 'a' | 'b' | 'color';
  label: string;
  hint?: string;
}) {
  return (
    <F.Color
      label={label}
      hint={hint}
      get={(d) => {
        const o = d.objs.find((v) => v.id === id);
        return o?.kind === kind ? String((o as unknown as Record<string, unknown>)[k]) : '#ffffff';
      }}
      set={(d, v) => {
        const o = d.objs.find((x) => x.id === id);
        if (o?.kind === kind) Object.assign(o, { [k]: v });
      }}
    />
  );
}
function ItemPanel({ id }: { id: string }) {
  const o = useObj(id, 'item');
  if (!o) return null;
  return (
    <Section title="小物" persistKey="crayon-art:item">
      <ObjColor id={id} kind="item" k="a" label="主要的顏色" />
      <ObjColor
        id={id}
        kind="item"
        k="b"
        label="配色"
        hint="有的小物只有一種顏色，改了看不出來。"
      />
      <ThumbChoice<ItemId>
        aria-label="小物"
        options={ITEM_OPTIONS}
        value={o.item}
        onValueChange={(v) =>
          change(id, 'item', (x) => {
            if (x.name === itemSpec(x.item).name) x.name = itemSpec(v).name;
            Object.assign(x, newItem(v));
          })
        }
        draw={itemThumb}
        thumbWidth={THUMB}
        thumbHeight={THUMB}
        minItemWidth={68}
      />
    </Section>
  );
}
function DoodlePanel({ id }: { id: string }) {
  const o = useObj(id, 'doodle');
  if (!o) return null;
  return (
    <Section title="塗鴉" persistKey="crayon-art:doodle">
      <ObjColor id={id} kind="doodle" k="color" label="顏色" />
      <ThumbChoice<DoodleId>
        aria-label="塗鴉"
        options={DOODLE_OPTIONS}
        value={o.shape}
        onValueChange={(v) =>
          change(id, 'doodle', (x) => {
            if (x.name === DOODLES[x.shape][0]) x.name = DOODLES[v][0];
            x.shape = v;
          })
        }
        draw={doodleThumb}
        thumbWidth={THUMB}
        thumbHeight={THUMB}
        minItemWidth={64}
      />
    </Section>
  );
}
function TextPanel({ id }: { id: string }) {
  const of =
    <V,>(pick: (o: Kinded<'text'>) => V, none: V) =>
    (d: ArtDoc) => {
      const o = d.objs.find((v) => v.id === id);
      return o?.kind === 'text' ? pick(o) : none;
    };
  const put =
    <V,>(fn: (o: Kinded<'text'>, v: V, d: ArtDoc) => void) =>
    (d: ArtDoc, v: V) => {
      const o = d.objs.find((x) => x.id === id);
      if (o?.kind === 'text') fn(o, v, d);
    };
  return (
    <Section title="文字" persistKey="crayon-art:text">
      <F.Text
        label="寫什麼"
        rows={2}
        maxLength={60}
        testId="crayon-text"
        get={of((o) => o.text, '')}
        set={put((o, v: string) => {
          o.text = v;
        })}
      />
      <F.Seg<FontId>
        label="字型"
        columns={3}
        options={named(FONTS)}
        get={of((o) => o.font, 'pixel' as FontId)}
        set={put((o, v: FontId) => {
          o.font = v;
        })}
      />
      <F.Slide
        label="字的大小"
        min={24}
        max={400}
        unit="px"
        get={of((o) => o.size, 110)}
        set={put((o, v: number) => {
          o.size = v;
        })}
      />
      <ObjColor id={id} kind="text" k="color" label="顏色" />
      <F.Switch
        label="排得歪歪的"
        get={of((o) => o.wobble, false)}
        set={put((o, v: boolean) => {
          o.wobble = v;
        })}
      />
      <F.Switch
        label="加白邊"
        hint="和角色的貼紙白邊一樣寬。"
        get={of((o) => o.edge, false)}
        set={put((o, v: boolean, d) => {
          o.edge = v;
          /* 白字加白邊會看不見 */
          if (v && o.color === d.edgeColor) o.color = d.line;
        })}
      />
    </Section>
  );
}
function SolidSwitch({ id }: { id: string }) {
  return (
    <F.Switch
      label="圍起來的地方補白"
      hint="沒塗顏色的地方不會透出背景。"
      get={(d) => {
        const o = d.objs.find((v) => v.id === id);
        return o?.kind === 'draw' ? o.solid : true;
      }}
      set={(d, v) => {
        const o = d.objs.find((x) => x.id === id);
        if (o?.kind === 'draw') o.solid = v;
      }}
    />
  );
}

function ThingsTab({
  selected: picked,
  onSelect,
  onAdd,
  onDraw,
}: {
  selected: string | null;
  onSelect: (id: string | null) => void;
  onAdd: (t: Thing, name: string) => void;
  onDraw: () => void;
}) {
  const objs = tool.use((d) => d.objs);
  /* 還沒選時先看第一個（清單也是這樣顯示） */
  const index = pickedIndex(objs, picked);
  const o = objs[index];
  const selected = o?.id ?? null;
  const full = objs.length >= MAX_OBJS;
  const at =
    <V,>(pick: (o: Obj) => V, none: V) =>
    (d: ArtDoc) => {
      const x = d.objs.find((v) => v.id === selected);
      return x ? pick(x) : none;
    };
  const put =
    <V,>(fn: (o: Obj, v: V) => void) =>
    (d: ArtDoc, v: V) => {
      const x = d.objs.find((y) => y.id === selected);
      if (x) fn(x, v);
    };
  const shift = (by: 1 | -1) =>
    tool.edit((d) => {
      const [x] = d.objs.splice(index, 1);
      if (x) d.objs.splice(index + by, 0, x);
    });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="圖上的東西"
        persistKey="crayon-art:list"
        description="越下面的疊在越前面，拖曳可以換順序。"
      >
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            icon={<Plus />}
            disabled={full}
            onClick={() => onAdd(newItem('star'), itemSpec('star').name)}
          >
            小物
          </Button>
          <Button
            size="sm"
            icon={<Plus />}
            disabled={full}
            onClick={() =>
              onAdd({ kind: 'doodle', shape: 'star', color: '#ffffff' }, DOODLES.star[0])
            }
          >
            塗鴉
          </Button>
          <Button
            size="sm"
            icon={<Plus />}
            disabled={full}
            onClick={() => onAdd(newText(), '文字')}
          >
            文字
          </Button>
          <Button size="sm" icon={<Plus />} onClick={onDraw}>
            自己畫
          </Button>
        </div>
        <PickList
          aria-label="圖上的東西"
          data-testid="crayon-list"
          items={objs}
          selectedId={selected}
          onSelect={onSelect}
          onItems={(fn) => tool.edit((d) => fn(d.objs))}
          create={() => {
            const [w, h] = sizeOf(tool.now());
            const id = CHARACTER_IDS[tool.now().objs.length % CHARACTER_IDS.length]!;
            return make(
              { kind: 'animal', look: structuredClone(CHARACTERS[id][1]) },
              CHARACTERS[id][0],
              {
                x: Math.round(w / 2),
                y: Math.round(h / 2),
                scale: Math.round(Math.min(w, h) / 11),
              },
            );
          }}
          name={(x) => x.name || KIND_NAMES[x.kind]}
          meta={(x) => (x.hidden ? '隱藏' : KIND_NAMES[x.kind])}
          max={MAX_OBJS}
          addLabel="加角色"
          removeLabel="拿掉"
          empty="還沒有東西。加一個角色，或到「範本」挑一張。"
        />
      </Section>
      {o && (
        <>
          <Section title="位置與大小" persistKey="crayon-art:place">
            <F.Text
              label="名稱"
              maxLength={20}
              get={at((x) => x.name, '')}
              set={put((x, v: string) => {
                x.name = v;
              })}
            />
            <F.Slide
              label="大小"
              min={5}
              max={300}
              unit="%"
              get={at((x) => x.scale, 100)}
              set={put((x, v: number) => {
                x.scale = v;
              })}
            />
            <F.Slide
              label="旋轉"
              min={-180}
              max={180}
              unit="°"
              get={at((x) => x.turn, 0)}
              set={put((x, v: number) => {
                x.turn = v;
              })}
            />
            <F.Switch
              label="隱藏"
              get={at((x) => x.hidden, false)}
              set={put((x, v: boolean) => {
                x.hidden = v;
              })}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                icon={<FlipHorizontal2 />}
                onClick={() =>
                  tool.edit((d) =>
                    put((x, _v: null) => {
                      x.flip = !x.flip;
                    })(d, null),
                  )
                }
              >
                左右相反
              </Button>
              <Button
                size="sm"
                icon={<ArrowUp />}
                disabled={index === objs.length - 1}
                onClick={() => shift(1)}
              >
                往前
              </Button>
              <Button
                size="sm"
                icon={<ArrowDown />}
                disabled={index === 0}
                onClick={() => shift(-1)}
              >
                往後
              </Button>
              <Button
                size="sm"
                icon={<Copy />}
                disabled={full}
                onClick={() => {
                  const id = uid();
                  tool.edit((d) => {
                    const x = d.objs[index];
                    if (x)
                      d.objs.splice(index + 1, 0, {
                        ...structuredClone(tool.now().objs[index]!),
                        id,
                        x: x.x + 50,
                        y: x.y + 30,
                      });
                  });
                  onSelect(id);
                }}
              >
                再一個
              </Button>
            </div>
          </Section>
          {o.kind === 'animal' && <AnimalPanel key={o.id} id={o.id} />}
          {o.kind === 'item' && <ItemPanel key={o.id} id={o.id} />}
          {o.kind === 'doodle' && <DoodlePanel key={o.id} id={o.id} />}
          {o.kind === 'text' && <TextPanel key={o.id} id={o.id} />}
          {o.kind === 'draw' && (
            <Section title="自己畫的" persistKey="crayon-art:drawn">
              <SolidSwitch id={o.id} />
              <Button onClick={onDraw}>接著畫</Button>
            </Section>
          )}
        </>
      )}
    </div>
  );
}

/* ---------- 自己畫 ---------- */

const BRUSH_HINT: Record<Pen['b'], string> = {
  crayon: '畫線。',
  shape: '畫一圈，裡面自動上色、描邊。',
  wash: '塗大塊的顏色，會在線的下面。',
  blush: '淡淡的、有紙紋，適合臉頰。',
  chalk: '白色的裝飾線、亮點。',
  erase: '擦掉這一張上面畫的。',
};
const BRUSH_WIDTH: Record<Pen['b'], number> = {
  crayon: 9,
  shape: 9,
  wash: 60,
  blush: 40,
  chalk: 10,
  erase: 40,
};
function DrawTab({
  pen,
  setPen,
  target,
  onNew,
  onClear,
}: {
  pen: Pen;
  setPen: (p: Pen) => void;
  target: Kinded<'draw'> | null;
  onNew: () => void;
  onClear: () => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="筆" persistKey="crayon-art:pen">
        <Field label="種類" hint={BRUSH_HINT[pen.b]}>
          <Segmented<Pen['b']>
            aria-label="筆的種類"
            columns={3}
            value={pen.b}
            onValueChange={(b) =>
              setPen({
                b,
                w: BRUSH_WIDTH[b],
                c:
                  b === 'chalk'
                    ? '#ffffff'
                    : b === 'blush'
                      ? '#f3a097'
                      : b === 'crayon'
                        ? tool.now().line
                        : pen.c === '#ffffff' || pen.b === 'crayon'
                          ? '#f2c561'
                          : pen.c,
              })
            }
            options={BRUSH_IDS.map((value) => ({ value, label: BRUSHES[value] }))}
          />
        </Field>
        {pen.b !== 'erase' && (
          <>
            <Field label={pen.b === 'shape' ? '塗的顏色' : '顏色'}>
              <ColorField value={pen.c} onChange={(c) => setPen({ ...pen, c })} />
            </Field>
            <fieldset className="m-0 grid min-w-0 grid-cols-6 gap-1.5 border-0 p-0">
              <legend className="sr-only">常用的顏色</legend>
              {PAINT.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`用 ${c} 畫`}
                  aria-pressed={pen.c === c}
                  onClick={() => setPen({ ...pen, c })}
                  className={cn(
                    'h-8 rounded-sm border border-border-strong',
                    pen.c === c && 'ring-2 ring-accent',
                  )}
                  style={{ background: c }}
                />
              ))}
            </fieldset>
          </>
        )}
        <Field label={pen.b === 'shape' ? '外框的粗細' : '粗細'}>
          <Slider
            min={3}
            max={pen.b === 'shape' || pen.b === 'crayon' ? 40 : 160}
            unit="px"
            value={pen.w}
            onChange={(w) => setPen({ ...pen, w })}
          />
        </Field>
      </Section>
      <Section title="畫在哪一張" persistKey="crayon-art:sheet">
        <p className="m-0 text-sm text-muted" data-testid="crayon-target">
          {target
            ? `接著畫「${target.name}」（${target.strokes.length} 筆）。`
            : '下一筆會開一張新的。'}
        </p>
        {target && <SolidSwitch id={target.id} />}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" icon={<Plus />} disabled={!target} onClick={onNew}>
            開一張新的
          </Button>
          <Button size="sm" icon={<Eraser />} disabled={!target} onClick={onClear}>
            清掉這一張
          </Button>
        </div>
      </Section>
    </div>
  );
}

/* ---------- 背景 ---------- */

function BackTab() {
  const backdrop = tool.use((d) => d.backdrop);
  const color = tool.use((d) => d.color);
  const ground = tool.use((d) => d.ground);
  const scatter = tool.use((d) => d.scatter);
  const kinds = tool.use((d) => d.scatterKinds);
  const edge = tool.use((d) => d.edge);
  const framed = backdrop !== 'none' && backdrop !== 'full';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="畫面" persistKey="crayon-art:canvas">
        <F.Pick<SizeId>
          label="尺寸"
          get={(d) => d.size}
          set={resize}
          options={(Object.keys(SIZES) as SizeId[]).map((value) => ({
            value,
            label: `${SIZES[value][0]}（${SIZES[value][1]} × ${SIZES[value][2]}）`,
          }))}
        />
        <F.Seg label="框" columns={3} {...F.on('backdrop')} options={opts(BACKDROPS)} />
        {backdrop !== 'none' && (
          <>
            <Field label="背景的顏色">
              <ColorField
                value={color}
                swatches={SOFT}
                onChange={(v) =>
                  tool.edit((d) => {
                    d.color = v;
                  })
                }
              />
            </Field>
            <F.Seg label="花紋" columns={3} {...F.on('pattern')} options={opts(PATTERNS_BG)} />
            <F.Seg label="地面" columns={3} {...F.on('ground')} options={opts(GROUNDS)} />
            {ground !== 'none' && <F.Color label="地面的顏色" {...F.on('groundColor')} />}
            <F.Slide label="紙的質感" min={0} max={100} unit="%" {...F.on('fleck')} />
          </>
        )}
        {framed && (
          <>
            <F.Seg
              label="框的外面"
              {...F.on('outside')}
              options={[
                { value: 'paper', label: '白紙' },
                { value: 'clear', label: '透明' },
              ]}
            />
            <F.Slide label="離邊緣多遠" min={0} max={160} unit="px" {...F.on('margin')} />
            <F.Slide label="毛邊" min={0} max={100} unit="%" {...F.on('fuzz')} />
          </>
        )}
      </Section>
      <Section title="四周的小塗鴉" persistKey="crayon-art:scatter">
        <F.Switch label="散落小塗鴉" hint="會自己避開角色和文字。" {...F.on('scatter')} />
        {scatter && (
          <>
            <Button
              icon={<Shuffle />}
              data-testid="crayon-shuffle"
              onClick={() =>
                tool.edit((d) => {
                  d.seed = (d.seed % 99999) + 1;
                })
              }
            >
              換一種散法
            </Button>
            <F.Slide label="多少" min={1} max={80} unit="個" {...F.on('scatterAmount')} />
            <F.Slide label="大小" min={40} max={250} unit="%" {...F.on('scatterSize')} />
            <F.Slide label="散多遠" min={0} max={100} unit="%" {...F.on('scatterSpread')} />
            <F.Color label="顏色" {...F.on('scatterColor')} />
            <Field label="放哪些">
              <ThumbToggles
                aria-label="放哪些小塗鴉"
                options={DOODLE_OPTIONS}
                values={kinds}
                onToggle={(v) =>
                  tool.edit((d) => {
                    const i = d.scatterKinds.indexOf(v);
                    if (i < 0) d.scatterKinds.push(v);
                    else if (d.scatterKinds.length > 1) d.scatterKinds.splice(i, 1);
                  })
                }
                draw={doodleThumb}
                size={96}
                minItemWidth={62}
              />
            </Field>
          </>
        )}
      </Section>
      <Section title="筆觸" persistKey="crayon-art:style">
        <F.Color label="線的顏色" {...F.on('line')} />
        <F.Slide label="線的粗細" min={3} max={20} step={0.5} unit="px" {...F.on('pen')} />
        <F.Slide
          label="粗糙的程度"
          hint="越高線越斷續、越歪。"
          min={0}
          max={100}
          unit="%"
          {...F.on('rough')}
        />
        <F.Slide label="水彩的深淺" min={0} max={100} unit="%" {...F.on('wash')} />
        <F.Slide label="貼紙白邊" min={0} max={40} unit="px" {...F.on('edge')} />
        {edge > 0 && <F.Color label="白邊的顏色" {...F.on('edgeColor')} />}
      </Section>
      <Section title="檔名" persistKey="crayon-art:name">
        <F.Text label="檔名" maxLength={30} testId="crayon-name" {...F.on('name')} />
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

const BOIL = 3;
const FPS = 12;
export function App() {
  const now = tool.use((v) => v);
  const d = useDeferredValue(now);
  /** 放不下時寫在圖的下面 */
  const [note, setNote] = useState('');
  const [tab, setTab] = useState('scene');
  const [selected, setSelected] = useState<string | null>(null);
  const [pen, setPenState] = useState<Pen>({ b: 'crayon', c: tool.now().line, w: 9 });
  /** 接著畫哪一張；'' 是下一筆開新的 */
  const [sheet, setSheet] = useState<string>('');
  const [sway, setSway] = useState(true);

  const texts = d.objs.flatMap((o) => (o.kind === 'text' ? [o] : []));
  const fonts = usePictureFonts(
    [...new Set(texts.map((o) => FONTS[o.font][1]))].map((f) => [f, 400] as const),
    texts.map((o) => o.text).join(''),
  );
  const [w, h] = sizeOf(d);
  const target =
    now.objs.find((o): o is Kinded<'draw'> => o.kind === 'draw' && o.id === sheet) ?? null;

  const add = (t: Thing, name: string) => {
    const doc = tool.now();
    if (doc.objs.length >= MAX_OBJS) {
      setNote(`最多放 ${MAX_OBJS} 個東西`);
      return;
    }
    const [W, H] = sizeOf(doc);
    const short = Math.min(W, H);
    /* 角色排在中間一排，小東西放在四周，才不會蓋到臉 */
    const spots =
      t.kind === 'animal'
        ? [
            [0.5, 0.55],
            [0.26, 0.6],
            [0.74, 0.6],
          ]
        : t.kind === 'text'
          ? [
              [0.5, 0.17],
              [0.5, 0.88],
            ]
          : [
              [0.2, 0.76],
              [0.8, 0.76],
              [0.2, 0.3],
              [0.8, 0.3],
              [0.5, 0.16],
            ];
    const same = (v: Obj) => (v.kind === 'item' || v.kind === 'doodle' ? 'small' : v.kind);
    const o = make(t, name, {
      scale: Math.round(
        (short / 1000) * (t.kind === 'animal' ? 80 : t.kind === 'doodle' ? 90 : 100),
      ),
    });
    const n = doc.objs.filter((v) => same(v) === same(o)).length;
    const [u, v] = spots[n % spots.length] as [number, number];
    o.x = Math.round(W * u);
    o.y = Math.round(H * v);
    tool.edit((x) => void x.objs.push(o));
    setSelected(o.id);
    setTab('things');
  };
  const startDrawing = () => {
    const o = tool.now().objs.find((v) => v.id === selected);
    setSheet(o?.kind === 'draw' ? o.id : '');
    setTab('draw');
  };
  const stroke = (s: Stroke) => {
    setNote('');
    if (target && target.strokes.length >= MAX_STROKES) {
      setNote(`一張最多 ${MAX_STROKES} 筆，請開一張新的`);
      return;
    }
    if (target) {
      tool.edit((x) => {
        const o = x.objs.find((v) => v.id === target.id);
        if (o?.kind === 'draw') o.strokes.push(s);
      });
      return;
    }
    if (s.b === 'erase') return;
    if (tool.now().objs.length >= MAX_OBJS) {
      setNote(`最多放 ${MAX_OBJS} 個東西`);
      return;
    }
    const o = make({ kind: 'draw', strokes: [s], solid: true }, '自己畫的', {
      x: w / 2,
      y: h / 2,
      scale: 100,
    });
    tool.edit((x) => void x.objs.push(o));
    setSheet(o.id);
    setSelected(o.id);
  };
  const remove = (id: string) => {
    setNote('');
    tool.edit((x) => {
      const i = x.objs.findIndex((o) => o.id === id);
      if (i >= 0) x.objs.splice(i, 1);
    });
    setSelected(null);
  };

  const stickers = useMemo<LayoutSticker[]>(
    () =>
      now.objs.map((o) => ({
        id: o.id,
        label: o.name || KIND_NAMES[o.kind],
        placement: placementOf(o),
        hidden: o.hidden,
      })),
    [now.objs],
  );
  const place = (id: string, p: Placement, phase: StickerPhase, at?: number) => {
    const set = () =>
      tool.edit((x) => {
        const o = x.objs.find((v) => v.id === id);
        if (o) applyPlacement(o, p);
      });
    if (phase === 'nudge') return tool.store.repeatStep(set, { at, key: id });
    if (phase === 'start') return tool.gesture.begin();
    set();
    if (phase === 'end') tool.gesture.commit();
  };

  const finish = useCallback<PictureFinish>(
    (ctx, k) => paintScene(ctx, d, k, { fonts }),
    [d, fonts],
  );
  const picture = useCallback(() => ({ width: w, height: h, items: [] }), [w, h]);
  const drawing = tab === 'draw';
  const views = [
    {
      value: 'all',
      label: '整張',
      picture,
      finish,
      name: d.name.trim() || S.name,
      overlay: drawing ? (
        <DrawLayer doc={now} target={target} pen={pen} onStroke={stroke} />
      ) : (
        <LayoutCanvas
          width={w}
          height={h}
          aria-label="圖上的東西"
          stickers={stickers}
          selectedSticker={selected}
          onSelectSticker={(id) => {
            setSelected(id);
            if (id && id !== selected) setTab('things');
          }}
          onStickerChange={place}
          onStickerDelete={remove}
          stickerGestures
          stickerRange={{ min: 14, max: Math.max(w, h) * 3 }}
        />
      ),
    },
  ];
  const clip = useMemo(
    () => ({
      width: w,
      height: h,
      duration: 1,
      loop: true,
      frame: () => ({ width: w, height: h, items: [] }),
      render: (ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, t: number) => {
        const step = Math.floor(t * FPS + 1e-6);
        paintScene(ctx, d, ctx.getTransform().a, {
          fonts,
          frame: Math.floor(step / 2) % BOIL,
          lift: sway
            ? (o, i) =>
                o.kind === 'draw' || o.kind === 'text'
                  ? 0
                  : -Math.max(0, Math.sin((step / FPS + (i % 2) * 0.5) * Math.PI * 2)) * 9
            : undefined,
        });
      },
    }),
    [d, w, h, fonts, sway],
  );
  const shown = d.objs.filter((o) => !o.hidden);
  return (
    <PictureToolShell
      tool={tool}
      id="crayon"
      name={S.name}
      title={d.name}
      usage={S.usage}
      start="all"
      tab={tab}
      onTab={(v) => {
        setNote('');
        if (v === 'draw') startDrawing();
        else setTab(v);
      }}
      tabs={[
        {
          value: 'scene',
          label: '範本',
          content: (
            <SceneTab
              onAdd={add}
              onScene={(id) => {
                tool.replace(sceneDoc(id, tool.now().name));
                setSelected(null);
                setSheet('');
              }}
            />
          ),
        },
        {
          value: 'things',
          label: '東西',
          content: (
            <ThingsTab
              selected={selected}
              onSelect={setSelected}
              onAdd={add}
              onDraw={startDrawing}
            />
          ),
        },
        {
          value: 'draw',
          label: '自己畫',
          content: (
            <DrawTab
              pen={pen}
              setPen={setPenState}
              target={target}
              onNew={() => {
                setNote('');
                setSheet('');
              }}
              onClear={() => {
                if (target) remove(target.id);
                setSheet('');
              }}
            />
          ),
        },
        { value: 'back', label: '背景', content: <BackTab /> },
      ]}
      views={views}
      motion={{
        label: '會動',
        clip,
        fps: FPS,
        fpsOptions: [FPS],
        scaleOptions: [0.3, 0.5, 0.75, 1],
      }}
      below={
        note ||
        (drawing
          ? '在圖上直接畫；換到別的分頁就能搬動。'
          : `${w} × ${h} px。點圖上的東西可以拖曳、縮放、旋轉，方向鍵微調，Delete 拿掉。`)
      }
      strip={<Toggle label="「會動」時輕輕跳" checked={sway} onCheckedChange={setSway} />}
      bundle={
        shown.length
          ? {
              label: '每個東西各一張透明的圖（ZIP）',
              pictures: () =>
                shown.map((o, i) => ({
                  name: `${String(i + 1).padStart(2, '0')}-${o.name || KIND_NAMES[o.kind]}`,
                  ...soloPicture(d, o, fonts),
                })),
            }
          : null
      }
    />
  );
}
