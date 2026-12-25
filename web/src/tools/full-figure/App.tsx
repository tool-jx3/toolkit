/** 全身立繪：選零件組成一個全身的人。規格：docs/refactor/specs/full-figure.md */
import { BookmarkPlus, Dices, Download, FlipHorizontal2, Layers, X } from 'lucide-react';
import { type ReactNode, useCallback, useDeferredValue, useMemo, useState } from 'react';
import { figurePicture, type Person, VIEWS, type ViewId, type Wear } from '@/core/figure/art';
import { BODIES } from '@/core/figure/body';
import { BOTTOMS } from '@/core/figure/bottoms';
import { BELTS, GLOVES, HAIR_LENGTHS, PACKS } from '@/core/figure/extras';
import { bottomFor, fits, itemFor, socksFor, topFor } from '@/core/figure/fits';
import { ITEMS, type ItemId } from '@/core/figure/items';
import { OUTERS } from '@/core/figure/outers';
import { ARMS, LEGS, PALMS } from '@/core/figure/pose';
import {
  EXPRESSIONS,
  type ExpressionId,
  HEAD_COLORS,
  HEADS,
  OUTFITS,
  type Palette,
  SAMPLES,
  WARDROBES,
  WEAR_COLORS,
} from '@/core/figure/presets';
import { SHOES, SOCKS } from '@/core/figure/shoes';
import { TOPS } from '@/core/figure/tops';
import { downloadBlob, safeFileName } from '@/core/files';
import * as P from '@/core/flat/parts';
import { mix } from '@/core/vector/kit';
import { Button, Field, FieldRow, IconButton, Section, ThumbChoice } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { HeadPickButton } from '@/ui/HeadPickButton';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { LoopThumb } from '@/ui/ThumbChoice';
import { useToast } from '@/ui/Toast';
import { faceSet, keptZip, toPsd, withFace } from './exporting';
import {
  type Character,
  type FigureDoc,
  fromAvatar,
  LOCKS,
  MAX_KEPT,
  rollCharacter,
  type Style,
  sampleCharacter,
  tool,
} from './model';
import * as L from './strings';
import { drawItem, drawPart, drawWhole, TALL, THUMB, type ThumbView, thumbKey } from './thumbs';

const { S } = L;
const F = createDocFields(tool);
const SAMPLE_PEOPLE = SAMPLES.map((_, i) => sampleCharacter(i));

/* ---------- 一種零件的縮圖選單 ---------- */
type Group = 'look' | 'wear';
interface PartProps {
  group: Group;
  k: string;
  label: string;
  list: readonly string[];
  names: Record<string, string>;
  view: ThumbView;
  closed?: boolean;
  /** 選單下面再多的設定 */
  extra?: ReactNode;
}
function PartSection({ group, k, label, list, names, view, closed, extra }: PartProps) {
  const key = useDeferredValue(tool.use((d) => thumbKey(d.now, k as keyof Wear, group)));
  const p = useMemo(() => JSON.parse(key) as Person, [key]);
  const value = tool.use((d) => (d.now[group] as unknown as Record<string, string>)[k]!);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: string) => drawPart(ctx, p, view, { [group]: { [k]: v } }),
    [p, k, view, group],
  );
  return (
    <Section
      title={label}
      persistKey={`full-figure:${group}-${k}`}
      defaultOpen={!closed}
      summary={names[value]}
    >
      <ThumbChoice
        aria-label={label}
        value={value}
        onValueChange={(v) =>
          tool.edit((d) => {
            (d.now[group] as unknown as Record<string, string>)[k] = v;
            if (k === 'body') d.now.wear = fits(d.now.wear);
          })
        }
        draw={draw}
        thumbWidth={THUMB}
        thumbHeight={view === 'whole' ? TALL : THUMB}
        minItemWidth={74}
        options={list.map((v) => ({ value: v, label: names[v]! }))}
      />
      {extra}
    </Section>
  );
}
/** 型別放寬：每一種零件的清單和名稱在這裡對好 */
const look = <K extends keyof P.Look>(
  k: K,
  label: string,
  list: readonly (P.Look[K] & string)[],
  names: Record<P.Look[K] & string, string>,
  view: ThumbView,
  closed = false,
): ReactNode => <PartSection key={k} group="look" {...{ k, label, list, names, view, closed }} />;
const wear = <K extends keyof Wear>(
  k: K,
  label: string,
  list: readonly (Wear[K] & string)[],
  names: Record<Wear[K] & string, string>,
  view: ThumbView,
  o: { closed?: boolean; extra?: ReactNode } = {},
): ReactNode => <PartSection key={k} group="wear" {...{ k, label, list, names, view }} {...o} />;

/** 一格一個人的按鈕 */
function PersonButton({
  person,
  label,
  onClick,
}: {
  person: Character;
  label: string;
  onClick: () => void;
}) {
  const draw = useCallback((ctx: CanvasRenderingContext2D) => drawWhole(ctx, person), [person]);
  return (
    <button
      type="button"
      onClick={onClick}
      className="focus-visible:focus-ring flex w-full min-w-0 cursor-pointer flex-col gap-1 rounded-md border border-border bg-surface-2 p-1.5 text-center hover:border-accent"
    >
      <span className="block w-full">
        <LoopThumb width={THUMB} height={TALL} draw={draw} playing={false} />
      </span>
      <span className="truncate text-xs text-fg">{label}</span>
    </button>
  );
}
const GRID = 'm-0 grid list-none grid-cols-[repeat(auto-fill,minmax(80px,1fr))] gap-2 p-0';
const load = (c: Character) =>
  tool.edit((d) => {
    d.now = structuredClone(c);
  });

function StartTab() {
  const locks = tool.use((d) => d.locks);
  const kept = tool.use((d) => d.kept);
  const toast = useToast();
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="抽一個" persistKey="full-figure:roll">
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="primary"
            icon={<Dices />}
            data-testid="figure-roll"
            onClick={() =>
              tool.edit((d) => {
                d.now = rollCharacter(Math.floor(Math.random() * 1e9), {
                  now: d.now,
                  locks: d.locks,
                });
              })
            }
          >
            隨機一個
          </Button>
          <Button
            icon={<BookmarkPlus />}
            data-testid="figure-keep"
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
        <HeadPickButton<Character>
          label="用扁平風頭像的臉"
          from="flat-avatar"
          thumb={THUMB}
          make={fromAvatar}
          draw={(ctx, c) => drawPart(ctx, c, 'head', {})}
          onPick={(c) =>
            tool.edit((d) => {
              d.now = c;
            })
          }
        />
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
                {L.LOCK_LABEL[k]}
              </Button>
            ))}
          </div>
        </Field>
        <F.Text
          label="名字"
          hint="存檔時的檔名，不會出現在圖上。"
          maxLength={40}
          get={(d) => d.now.name}
          set={(d, v) => {
            d.now.name = v;
          }}
        />
      </Section>
      {kept.length > 0 && (
        <Section title={`留下來的（${kept.length}）`} persistKey="full-figure:kept">
          <ul className={GRID} data-testid="figure-kept">
            {kept.map((c, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 同一個人可以留兩次，只有位置分得出來
              <li key={i} className="relative min-w-0">
                <PersonButton
                  person={c}
                  label={c.name || `第 ${i + 1} 個`}
                  onClick={() => load(c)}
                />
                <span className="absolute top-0 right-0">
                  <IconButton
                    size="sm"
                    label={`拿掉${c.name || `第 ${i + 1} 個`}`}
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
      <Section title="範例" persistKey="full-figure:samples">
        <ul className={GRID}>
          {SAMPLE_PEOPLE.map((c) => (
            <li key={c.name} className="min-w-0">
              <PersonButton person={c} label={c.name} onClick={() => load(c)} />
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

/* ---------- 身體 ---------- */
const palmOptions = (['auto', ...PALMS] as const).map((v) => ({
  value: v,
  label: L.PALM_LABEL[v],
}));
const onWear = <K extends keyof Wear>(k: K) => ({
  get: (d: FigureDoc) => d.now.wear[k],
  set: (d: FigureDoc, v: Wear[K]) => {
    d.now.wear[k] = v;
  },
});
function BodyTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {wear('body', '體型', BODIES, L.BODY_LABEL, 'whole')}
      {wear('armL', '左邊的手', ARMS, L.ARM_LABEL, 'arms', {
        extra: <F.Pick label="左邊的手掌" {...onWear('palmL')} options={palmOptions} />,
      })}
      {wear('armR', '右邊的手', ARMS, L.ARM_LABEL, 'arms', {
        extra: <F.Pick label="右邊的手掌" {...onWear('palmR')} options={palmOptions} />,
      })}
      {wear('legs', '腳', LEGS, L.LEG_LABEL, 'lower')}
      <Section title="轉頭" persistKey="full-figure:turn">
        <F.Slide
          label="轉頭"
          hint="負數往左看，正數往右看。"
          min={-100}
          max={100}
          get={(d) => d.now.turn}
          set={(d, v) => {
            d.now.turn = v;
          }}
        />
        <Button
          icon={<FlipHorizontal2 />}
          onClick={() =>
            tool.edit((d) => {
              d.style.mirror = !d.style.mirror;
            })
          }
        >
          左右翻轉
        </Button>
      </Section>
    </div>
  );
}

/* ---------- 臉與頭髮 ---------- */
const eyeOptions = P.EYES.map((v) => ({ value: v, label: L.EYE_LABEL[v] }));
function FaceTab() {
  const marks = tool.use((d) => d.now.look.marks);
  const key = useDeferredValue(tool.use((d) => JSON.stringify(d.now)));
  const person = useMemo(() => JSON.parse(key) as Character, [key]);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: ExpressionId) =>
      drawPart(ctx, withFace(person, id), 'head', {}),
    [person],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="表情" persistKey="full-figure:expression">
        <ThumbChoice
          aria-label="表情"
          value={'' as ExpressionId}
          onValueChange={(id) =>
            tool.edit((d) => {
              d.now.look = withFace(tool.now().now, id).look;
            })
          }
          draw={draw}
          thumbWidth={THUMB}
          thumbHeight={THUMB}
          minItemWidth={74}
          options={EXPRESSIONS.filter((e) => e.id !== 'own').map((e) => ({
            value: e.id,
            label: e.name,
          }))}
        />
      </Section>
      {look('lash', '眼型', P.LASHES, L.LASH_LABEL, 'eyes')}
      <Section title="眼睛" persistKey="full-figure:eyes">
        <FieldRow columns={2}>
          <F.Pick
            label="左邊的眼睛"
            get={(d) => d.now.look.eyeL}
            set={(d, v) => {
              d.now.look.eyeL = v;
            }}
            options={eyeOptions}
          />
          <F.Pick
            label="右邊的眼睛"
            get={(d) => d.now.look.eyeR}
            set={(d, v) => {
              d.now.look.eyeR = v;
            }}
            options={eyeOptions}
          />
        </FieldRow>
        <F.Slide
          label="眼睛大小"
          unit="%"
          min={70}
          max={130}
          get={(d) => d.now.eyeSize}
          set={(d, v) => {
            d.now.eyeSize = v;
          }}
        />
        <FieldRow columns={2}>
          <F.Pick
            label="臉型"
            get={(d) => d.now.look.face}
            set={(d, v) => {
              d.now.look.face = v;
            }}
            options={P.FACES.map((v) => ({ value: v, label: L.FACE_LABEL[v] }))}
          />
          <F.Pick
            label="耳朵"
            get={(d) => d.now.look.ear}
            set={(d, v) => {
              d.now.look.ear = v;
            }}
            options={P.EARS.map((v) => ({ value: v, label: L.EAR_LABEL[v] }))}
          />
        </FieldRow>
      </Section>
      {look('mouth', '嘴巴', P.MOUTHS, L.MOUTH_LABEL, 'mouth', true)}
      {look('brow', '眉毛', P.BROWS, L.BROW_LABEL, 'eyes', true)}
      {look('pupil', '瞳孔', P.PUPILS, L.PUPIL_LABEL, 'eyes', true)}
      <Section title="臉上的東西" persistKey="full-figure:marks">
        <div className="flex flex-wrap gap-1.5">
          {P.MARKS.map((m) => (
            <Button
              key={m}
              size="sm"
              pressed={marks.includes(m)}
              onClick={() =>
                tool.edit((d) => {
                  const now = d.now.look.marks;
                  d.now.look.marks = P.MARKS.filter((x) =>
                    x === m ? !now.includes(x) : now.includes(x),
                  );
                })
              }
            >
              {L.MARK_LABEL[m]}
            </Button>
          ))}
        </div>
      </Section>
    </div>
  );
}
function HairTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {look('bangs', '瀏海', P.BANGS, L.BANGS_LABEL, 'head')}
      {look('side', '兩側的頭髮', P.SIDES, L.SIDE_LABEL, 'head')}
      {look('backHair', '後面的頭髮', P.BACKS, L.BACK_LABEL, 'long')}
      {wear('hairLength', '加長的頭髮', HAIR_LENGTHS, L.HAIR_LENGTH_LABEL, 'whole')}
      {look('top', '呆毛', P.TOPS, L.TOP_LABEL, 'tall', true)}
      <F.Switch
        label="挑染"
        hint="顏色在「顏色」裡改。"
        get={(d) => d.now.look.streak}
        set={(d, v) => {
          d.now.look.streak = v;
        }}
      />
    </div>
  );
}

/* ---------- 衣服 ---------- */
function ClothesTab() {
  const body = tool.use((d) => d.now.wear.body);
  const key = useDeferredValue(
    tool.use((d) =>
      JSON.stringify({ ...d.now, wear: { ...d.now.wear, itemL: 'none', itemR: 'none' } }),
    ),
  );
  const person = useMemo(() => JSON.parse(key) as Character, [key]);
  const drawOutfit = useCallback(
    (ctx: CanvasRenderingContext2D, id: string) => {
      const o = OUTFITS.find((x) => x.id === id);
      if (o) drawWhole(ctx, { ...person, wear: fits({ ...person.wear, ...o.wear }) });
    },
    [person],
  );
  const now = tool.use(
    (d) =>
      OUTFITS.find((o) =>
        Object.entries(fits({ ...d.now.wear, ...o.wear })).every(
          ([k, v]) => d.now.wear[k as keyof Wear] === v,
        ),
      )?.id ?? '',
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="整套換" persistKey="full-figure:outfit">
        <ThumbChoice
          aria-label="整套換"
          value={now}
          onValueChange={(id) =>
            tool.edit((d) => {
              const o = OUTFITS.find((x) => x.id === id);
              if (o) d.now.wear = fits({ ...d.now.wear, ...o.wear });
            })
          }
          draw={drawOutfit}
          thumbWidth={THUMB}
          thumbHeight={TALL}
          minItemWidth={74}
          options={OUTFITS.map((o) => ({ value: o.id, label: o.name }))}
        />
      </Section>
      {wear(
        'top',
        '上衣',
        TOPS.filter((v) => topFor(body, v) === v),
        L.SHIRT_LABEL,
        'torso',
        { extra: <F.Switch label="上衣紮進去" {...onWear('tucked')} /> },
      )}
      {wear(
        'bottom',
        '褲子與裙子',
        BOTTOMS.filter((v) => bottomFor(body, v) === v),
        L.BOTTOM_LABEL,
        'lower',
      )}
      {wear('outer', '外套', OUTERS, L.OUTER_LABEL, 'coat')}
      {wear('shoes', '鞋子', SHOES, L.SHOE_LABEL, 'feet')}
      {wear(
        'socks',
        '襪子',
        SOCKS.filter((v) => socksFor(body, v) === v),
        L.SOCK_LABEL,
        'feet',
        { closed: true },
      )}
      {wear('belt', '腰帶', BELTS, L.BELT_LABEL, 'waist', { closed: true })}
      {wear('gloves', '手套', GLOVES, L.GLOVE_LABEL, 'hands', { closed: true })}
    </div>
  );
}

/* ---------- 配件 ---------- */
function ItemSection({ k, label }: { k: 'itemL' | 'itemR'; label: string }) {
  const body = tool.use((d) => d.now.wear.body);
  const value = tool.use((d) => d.now.wear[k]);
  const key = useDeferredValue(tool.use((d) => JSON.stringify(d.now.colors)));
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: ItemId) => drawItem(ctx, id, JSON.parse(key)),
    [key],
  );
  return (
    <Section
      title={label}
      persistKey={`full-figure:${k}`}
      defaultOpen={k === 'itemR'}
      summary={L.ITEM_LABEL[value]}
    >
      <ThumbChoice
        aria-label={label}
        value={value}
        onValueChange={(v) =>
          tool.edit((d) => {
            const w = d.now.wear;
            w[k] = v;
            /* 手看不到的姿勢拿不了東西：換成往前拿著 */
            const arm = k === 'itemL' ? 'armL' : 'armR';
            if (v !== 'none' && (w[arm] === 'behind' || w[arm] === 'pocket' || w[arm] === 'cross'))
              w[arm] = 'hold';
          })
        }
        draw={draw}
        thumbWidth={THUMB}
        thumbHeight={THUMB}
        minItemWidth={74}
        options={ITEMS.filter((v) => itemFor(body, v) === v).map((v) => ({
          value: v,
          label: L.ITEM_LABEL[v],
        }))}
      />
    </Section>
  );
}
function GearTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <ItemSection k="itemR" label="右邊的手拿的" />
      <ItemSection k="itemL" label="左邊的手拿的" />
      {look('hat', '帽子', P.HATS, L.HAT_LABEL, 'tall')}
      {look('horn', '耳朵與角', P.HORNS, L.HORN_LABEL, 'tall', true)}
      {look('gear', '頭飾', P.GEARS, L.GEAR_LABEL, 'tall', true)}
      {look('wear', '眼鏡與面罩', P.FACEWEAR, L.WEAR_LABEL, 'head', true)}
      {look('neck', '脖子上', P.NECKS, L.NECK_LABEL, 'neck', true)}
      {look('earring', '耳環', P.EARRINGS, L.EARRING_LABEL, 'head', true)}
      {wear('pack', '背著的東西與尾巴', PACKS, L.PACK_LABEL, 'back')}
      {look('behind', '翅膀與光芒', P.BEHINDS, L.BEHIND_LABEL, 'wide', true)}
    </div>
  );
}

/* ---------- 顏色 ---------- */
function PaletteSection<K extends string>({
  title,
  id,
  list,
  keys,
}: {
  title: string;
  id: string;
  list: readonly Palette<K>[];
  keys: readonly K[];
}) {
  const now = useDeferredValue(tool.use((d) => d.now));
  const colors = now.colors as unknown as Record<K, string>;
  const current = list.find((p) => keys.every((k) => p.colors[k] === colors[k]));
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: string) =>
      drawWhole(ctx, {
        ...now,
        colors: { ...now.colors, ...list.find((p) => p.id === v)?.colors },
      }),
    [now, list],
  );
  return (
    <Section title={title} persistKey={`full-figure:${id}`}>
      <ThumbChoice
        aria-label={title}
        value={current?.id ?? ''}
        onValueChange={(v) =>
          tool.edit((d) => {
            const p = list.find((x) => x.id === v);
            if (p) Object.assign(d.now.colors, p.colors);
          })
        }
        draw={draw}
        thumbWidth={THUMB}
        thumbHeight={TALL}
        minItemWidth={74}
        options={list.map((p) => ({ value: p.id, label: p.name }))}
      />
    </Section>
  );
}
const colorField = <K extends keyof Character['colors']>(k: K, label: string): ReactNode => (
  <F.Color
    key={k}
    label={label}
    get={(d) => d.now.colors[k]}
    set={(d, v) => {
      d.now.colors[k] = v;
    }}
  />
);
function ColorTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PaletteSection title="人的配色" id="heads" list={HEADS} keys={HEAD_COLORS} />
      <PaletteSection title="衣服的配色" id="wardrobes" list={WARDROBES} keys={WEAR_COLORS} />
      <Section title="人的顏色" persistKey="full-figure:color-head" defaultOpen={false}>
        {HEAD_COLORS.map((k) => colorField(k, L.HEAD_COLOR_LABEL[k]))}
        <Button
          size="sm"
          wrap
          onClick={() =>
            tool.edit((d) => {
              d.now.colors.shade = mix(d.now.colors.hair, '#3d2b56', 0.3);
            })
          }
        >
          照頭髮的顏色調影子
        </Button>
      </Section>
      <Section title="衣服的顏色" persistKey="full-figure:color-wear">
        {WEAR_COLORS.map((k) => colorField(k, L.WEAR_COLOR_LABEL[k]))}
      </Section>
    </div>
  );
}

/* ---------- 構圖 ---------- */
const onStyle = <K extends keyof Style>(k: K) => ({
  get: (d: FigureDoc) => d.style[k],
  set: (d: FigureDoc, v: Style[K]) => {
    d.style[k] = v;
  },
});
function FrameTab() {
  const { clear, edge } = tool.use((d) => d.style);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="位置" persistKey="full-figure:frame">
        <F.Slide
          label="放大"
          hint="全身以腳底為準，半身和胸像以圖的中央為準。"
          unit="%"
          min={50}
          max={200}
          {...onStyle('zoom')}
        />
        <F.Slide label="左右" unit="px" min={-600} max={600} {...onStyle('x')} />
        <F.Slide label="上下" unit="px" min={-600} max={600} {...onStyle('y')} />
      </Section>
      <Section title="背景" persistKey="full-figure:style">
        <F.Switch label="背景透明" {...onStyle('clear')} />
        {!clear && <F.Color label="底色" {...onStyle('back')} />}
        <F.Slide label="白邊" unit="px" min={0} max={60} {...onStyle('edge')} />
        {edge > 0 && <F.Color label="白邊的顏色" {...onStyle('edgeColor')} />}
        <F.Switch label="腳下的影子" {...onStyle('shadow')} />
      </Section>
    </div>
  );
}

/* ---------- 匯出 ---------- */
const PSD_SCALES = [1, 2] as const;
function ExportMore({ view }: { view: ViewId }) {
  const faces = tool.use((d) => d.faces);
  const kept = tool.use((d) => d.kept.length);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = async (name: string, make: () => Promise<Blob>) => {
    setBusy(true);
    try {
      /* 先讓「正在做」畫出來 */
      await new Promise((r) => setTimeout(r, 30));
      downloadBlob(await make(), name);
      toast({ title: `已下載 ${name}`, tone: 'success' });
    } catch (e) {
      toast({
        title: '匯出失敗',
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };
  const base = (): string => safeFileName(tool.now().now.name || S.name);
  return (
    <>
      <Section title="差分的表情" persistKey="full-figure:faces" summary={`${faces.length} 種`}>
        <div className="flex flex-wrap gap-1.5" data-testid="figure-faces">
          {EXPRESSIONS.map((e) => (
            <Button
              key={e.id}
              size="sm"
              pressed={faces.includes(e.id)}
              onClick={() =>
                tool.edit((d) => {
                  d.faces = EXPRESSIONS.map((x) => x.id).filter((x) =>
                    x === e.id ? !d.faces.includes(x) : d.faces.includes(x),
                  );
                })
              }
            >
              {e.name}
            </Button>
          ))}
        </div>
      </Section>
      <Section title="分層 PSD" persistKey="full-figure:psd">
        <p className="m-0 text-sm text-muted">
          頭髮、眼睛、嘴巴、衣服、手各一層，可以用繪圖軟體接著畫，也可以放進「捏角色網頁」。
        </p>
        <div className="grid grid-cols-2 gap-2">
          {PSD_SCALES.map((k) => (
            <Button
              key={k}
              icon={<Layers />}
              disabled={busy}
              onClick={() =>
                run(`${base()}-${L.VIEW_LABEL[view]}.psd`, () =>
                  toPsd(tool.now().now, tool.now().style, view, k),
                )
              }
            >
              {`PSD（${k} 倍）`}
            </Button>
          ))}
        </div>
      </Section>
      {kept > 0 && (
        <Button
          icon={<Download />}
          disabled={busy}
          onClick={() =>
            run(`${S.name}-留下來的.zip`, () => keptZip(tool.now().kept, tool.now().style, view))
          }
        >
          {`留下來的 ${kept} 個（ZIP）`}
        </Button>
      )}
    </>
  );
}

export function App() {
  const live = tool.use((d) => d);
  const { now, style, faces } = useDeferredValue(live);
  const [view, setView] = useState<ViewId>('full');
  const views = useMemo(
    () =>
      VIEWS.map((v) => ({
        value: v,
        label: L.VIEW_LABEL[v],
        picture: () => figurePicture(now, v, style, style),
      })),
    [now, style],
  );
  return (
    <PictureToolShell
      tool={tool}
      id="figure"
      name={S.name}
      title={now.name}
      usage={S.usage}
      view={view}
      onView={(v) => setView(v as ViewId)}
      tabs={[
        { value: 'start', label: '開始', content: <StartTab /> },
        { value: 'body', label: '身體', content: <BodyTab /> },
        { value: 'face', label: '臉', content: <FaceTab /> },
        { value: 'hair', label: '頭髮', content: <HairTab /> },
        { value: 'clothes', label: '衣服', content: <ClothesTab /> },
        { value: 'gear', label: '配件', content: <GearTab /> },
        { value: 'color', label: '顏色', content: <ColorTab /> },
        { value: 'frame', label: '構圖', content: <FrameTab /> },
      ]}
      views={views}
      bundle={
        faces.length
          ? {
              label: `${faces.length} 種表情的差分（ZIP）`,
              pictures: () => faceSet({ now, style, faces }, view),
            }
          : null
      }
      output={<ExportMore view={view} />}
    />
  );
}
