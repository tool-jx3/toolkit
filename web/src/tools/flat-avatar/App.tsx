/** 扁平風頭像：選零件組成一張圓框的大頭貼。規格：docs/refactor/specs/flat-avatar.md */
import { BookmarkPlus, Dices, FlipHorizontal2, X } from 'lucide-react';
import { type ReactNode, useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import * as P from '@/core/flat/parts';
import { mix } from '@/core/vector/kit';
import { Button, Field, FieldRow, IconButton, Section, ThumbChoice } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { HeadPickButton } from '@/ui/HeadPickButton';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { LoopThumb } from '@/ui/ThumbChoice';
import { useToast } from '@/ui/Toast';
import { avatarPicture } from './art';
import { stickerImage } from './images';
import {
  type Avatar,
  type AvatarDoc,
  assets,
  type Frame,
  fromFigure,
  type Hand,
  imageIds,
  LOCKS,
  MAX_KEPT,
  MAX_STICKERS,
  makeSticker,
  rollAvatar,
  SIZE,
  type Sticker,
  sampleAvatar,
  tool,
} from './model';
import { PALETTES, SAMPLES } from './presets';
import * as L from './strings';
import {
  drawPart,
  drawSticker,
  drawWhole,
  THUMB,
  type ThumbLook,
  thumbKey,
  type ViewId,
} from './thumbs';

const { S } = L;
const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const SAMPLE_AVATARS = SAMPLES.map((_, i) => sampleAvatar(i));

/** 一種零件的縮圖選單 */
function Part<K extends keyof P.Look>({
  k,
  label,
  list,
  names,
  view,
}: {
  k: K;
  label: string;
  list: readonly (P.Look[K] & string)[];
  names: Record<P.Look[K] & string, string>;
  view: ViewId;
}) {
  const key = useDeferredValue(tool.use((d) => thumbKey(d.now, k)));
  const a = useMemo(() => JSON.parse(key) as ThumbLook, [key]);
  const value = tool.use((d) => d.now.look[k]) as P.Look[K] & string;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: P.Look[K] & string) =>
      drawPart(ctx, a, view, { [k]: v } as Partial<P.Look>),
    [a, k, view],
  );
  return (
    <ThumbChoice
      aria-label={label}
      value={value}
      onValueChange={(v) =>
        tool.edit((d) => {
          d.now.look[k] = v;
        })
      }
      draw={draw}
      thumbWidth={THUMB}
      thumbHeight={THUMB}
      minItemWidth={74}
      options={list.map((v) => ({ value: v, label: names[v] }))}
    />
  );
}
function PartSection(props: Parameters<typeof Part>[0] & { closed?: boolean }) {
  const { closed, ...part } = props;
  const value = tool.use((d) => d.now.look[part.k]) as string;
  return (
    <Section
      title={part.label}
      persistKey={`flat-avatar:${part.k}`}
      defaultOpen={!closed}
      summary={(part.names as Record<string, string>)[value]}
    >
      <Part {...part} />
    </Section>
  );
}
/** 型別放寬：每一種零件的清單和名稱在這裡對好 */
const part = <K extends keyof P.Look>(
  k: K,
  label: string,
  list: readonly (P.Look[K] & string)[],
  names: Record<P.Look[K] & string, string>,
  view: ViewId,
  closed = false,
): ReactNode => (
  <PartSection
    key={k}
    {...({ k, label, list, names, view, closed } as unknown as Parameters<typeof PartSection>[0])}
  />
);

/** 一格一張頭像的按鈕 */
function AvatarButton({
  avatar,
  label,
  onClick,
}: {
  avatar: Avatar;
  label: string;
  onClick: () => void;
}) {
  const style = useDeferredValue(tool.use((d) => d.style));
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => drawWhole(ctx, avatar, style),
    [avatar, style],
  );
  return (
    <button
      type="button"
      onClick={onClick}
      className="focus-visible:focus-ring flex w-full min-w-0 cursor-pointer flex-col gap-1 rounded-md border border-border bg-surface-2 p-1.5 text-center hover:border-accent"
    >
      <span className="block aspect-square w-full">
        <LoopThumb width={THUMB} height={THUMB} draw={draw} playing={false} />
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
  const load = (a: Avatar) =>
    tool.edit((d) => {
      d.now = structuredClone(a);
    });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="抽一個" persistKey="flat-avatar:roll">
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="primary"
            icon={<Dices />}
            data-testid="avatar-roll"
            onClick={() =>
              tool.edit((d) => {
                d.now = rollAvatar(Math.floor(Math.random() * 1e9), { now: d.now, locks: d.locks });
              })
            }
          >
            隨機一個
          </Button>
          <Button
            icon={<BookmarkPlus />}
            data-testid="avatar-keep"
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
        <HeadPickButton<Avatar>
          label="用全身立繪的臉"
          from="full-figure"
          thumb={THUMB}
          make={fromFigure}
          draw={(ctx, a) => drawPart(ctx, { ...a, eyeSize: a.frame.eyeSize }, 'head', {})}
          onPick={(a) =>
            tool.edit((d) => {
              d.now = a;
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
        <Section title={`留下來的（${kept.length}）`} persistKey="flat-avatar:kept">
          <ul className={GRID} data-testid="avatar-kept">
            {kept.map((a, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 同一個人可以留兩次，只有位置分得出來
              <li key={i} className="relative min-w-0">
                <AvatarButton
                  avatar={a}
                  label={a.name || `第 ${i + 1} 個`}
                  onClick={() => load(a)}
                />
                <span className="absolute top-0 right-0">
                  <IconButton
                    size="sm"
                    label={`拿掉${a.name || `第 ${i + 1} 個`}`}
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
      <Section title="範例" persistKey="flat-avatar:samples">
        <ul className={GRID}>
          {SAMPLE_AVATARS.map((a) => (
            <li key={a.name} className="min-w-0">
              <AvatarButton avatar={a} label={a.name} onClick={() => load(a)} />
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

const eyeOptions = P.EYES.map((v) => ({ value: v, label: L.EYE_LABEL[v] }));
function FaceTab() {
  const marks = tool.use((d) => d.now.look.marks);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="眼睛" persistKey="flat-avatar:eyes">
        <Part k="lash" label="眼型" list={P.LASHES} names={L.LASH_LABEL} view="eyes" />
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
          get={(d) => d.now.frame.eyeSize}
          set={(d, v) => {
            d.now.frame.eyeSize = v;
          }}
        />
      </Section>
      {part('mouth', '嘴巴', P.MOUTHS, L.MOUTH_LABEL, 'mouth')}
      {part('brow', '眉毛', P.BROWS, L.BROW_LABEL, 'eyes', true)}
      {part('pupil', '瞳孔', P.PUPILS, L.PUPIL_LABEL, 'eyes', true)}
      <Section
        title="臉型與耳朵"
        persistKey="flat-avatar:face"
        summary={tool.use((d) => L.FACE_LABEL[d.now.look.face])}
      >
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
          hint="動物的耳朵在「穿戴」。"
          get={(d) => d.now.look.ear}
          set={(d, v) => {
            d.now.look.ear = v;
          }}
          options={P.EARS.map((v) => ({ value: v, label: L.EAR_LABEL[v] }))}
        />
      </Section>
      <Section title="臉上的東西" persistKey="flat-avatar:marks">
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
      {part('bangs', '瀏海', P.BANGS, L.BANGS_LABEL, 'head')}
      {part('backHair', '後面的頭髮', P.BACKS, L.BACK_LABEL, 'long')}
      {part('side', '兩側的頭髮', P.SIDES, L.SIDE_LABEL, 'head')}
      {part('top', '呆毛', P.TOPS, L.TOP_LABEL, 'tall', true)}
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
const onHand = <K extends keyof Hand>(k: K) => ({
  get: (d: AvatarDoc) => d.now.hand[k],
  set: (d: AvatarDoc, v: Hand[K]) => {
    d.now.hand[k] = v;
  },
});
function WearTab() {
  const hand = tool.use((d) => d.now.hand.kind);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {part('hat', '帽子', P.HATS, L.HAT_LABEL, 'tall')}
      {part('horn', '耳朵與角', P.HORNS, L.HORN_LABEL, 'tall', true)}
      {part('gear', '頭飾', P.GEARS, L.GEAR_LABEL, 'tall', true)}
      {part('wear', '眼鏡與面罩', P.FACEWEAR, L.WEAR_LABEL, 'head', true)}
      {part('earring', '耳環', P.EARRINGS, L.EARRING_LABEL, 'head', true)}
      {part('clothes', '衣服', P.CLOTHES, L.CLOTHES_LABEL, 'body')}
      {part('neck', '脖子上', P.NECKS, L.NECK_LABEL, 'body', true)}
      {part('behind', '背後', P.BEHINDS, L.BEHIND_LABEL, 'wide', true)}
      <Section title="手" persistKey="flat-avatar:hand" summary={L.HAND_LABEL[hand]}>
        <F.Pick
          label="手勢"
          {...onHand('kind')}
          options={P.HANDS.map((v) => ({ value: v, label: L.HAND_LABEL[v] }))}
        />
        {hand !== 'none' && (
          <>
            <F.Slide label="大小" unit="%" min={40} max={220} {...onHand('size')} />
            <F.Slide label="轉角度" unit="°" min={-180} max={180} {...onHand('rotate')} />
            <F.Switch label="左右相反" {...onHand('mirror')} />
            <F.Switch label="戴手套" {...onHand('glove')} />
          </>
        )}
      </Section>
    </div>
  );
}
function StickerTab({ id, setId }: { id: string | null; setId: (v: string) => void }) {
  const list = tool.use((d) => d.now.stickers);
  const accent = tool.use((d) => d.now.colors.accent);
  const i = pickedIndex(list, id);
  const s = list[i];
  const on = <K extends keyof Sticker>(k: K) => ({
    get: (d: AvatarDoc) => (d.now.stickers[i] ?? makeSticker('star'))[k],
    set: (d: AvatarDoc, v: Sticker[K]) => {
      const x = d.now.stickers[i];
      if (x) x[k] = v;
    },
  });
  const look = useMemo(
    () =>
      s && {
        color: s.color,
        emblem: s.emblem,
        text: s.text,
      },
    [s],
  );
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, kind: P.StickerId) => {
      if (look) drawSticker(ctx, { ...look, kind });
    },
    [look],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="貼圖" persistKey="flat-avatar:stickers">
        <PickList
          aria-label="貼圖"
          items={list}
          selectedId={s?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.now.stickers))}
          create={() =>
            makeSticker('star', {
              color: accent,
              x: 740 - (list.length % 4) * 60,
              y: 560 + (list.length % 4) * 70,
            })
          }
          name={(x) => L.STICKER_LABEL[x.kind]}
          max={MAX_STICKERS}
          addLabel="加一個"
          removeLabel="拿掉這個"
          empty="還沒有貼圖。"
        />
      </Section>
      {s && (
        <Section title="這個貼圖" persistKey="flat-avatar:sticker">
          <ThumbChoice
            aria-label="貼圖的種類"
            value={s.kind}
            onValueChange={(v) => tool.edit((d) => on('kind').set(d, v))}
            draw={draw}
            thumbWidth={THUMB}
            thumbHeight={THUMB}
            minItemWidth={64}
            options={P.STICKERS.map((v) => ({ value: v, label: L.STICKER_LABEL[v] }))}
          />
          {s.kind === 'emblem' && (
            <Field label="圖案">
              <EmblemPicker
                value={s.emblem}
                onChange={(v) =>
                  tool.edit((d) => {
                    if (v) on('emblem').set(d, v);
                  })
                }
              />
            </Field>
          )}
          {s.kind === 'text' && <F.Text label="字" maxLength={12} {...on('text')} />}
          {s.kind === 'image' && (
            <Field label="圖片" hint="去背的 PNG 會沿著邊緣加白邊。">
              <DocImage
                cutout
                library="item"
                assets={assets}
                value={s.image}
                maxSide={1000}
                onChange={(v) => tool.edit((d) => on('image').set(d, v))}
              />
            </Field>
          )}
          {s.kind !== 'image' && <F.Color label="顏色" {...on('color')} />}
          <F.Slide label="大小" unit="px" min={30} max={500} {...on('size')} />
          <F.Slide label="轉角度" unit="°" min={-180} max={180} {...on('rotate')} />
          <F.Switch label="放在人物後面" {...on('behind')} />
        </Section>
      )}
    </div>
  );
}

const COLOR_GROUPS: readonly { title: string; ids: readonly P.ColorId[] }[] = [
  { title: '頭髮與皮膚', ids: ['hair', 'shade', 'streak', 'skin'] },
  { title: '五官', ids: ['eyeL', 'eyeR', 'pupil', 'line', 'mouth'] },
  { title: '穿戴', ids: ['cloth', 'cloth2', 'gear', 'gear2', 'accent'] },
  { title: '底', ids: ['back', 'ring', 'edge'] },
];
function ColorTab() {
  const a = useDeferredValue(tool.use((d) => d.now));
  const style = useDeferredValue(tool.use((d) => d.style));
  const current = PALETTES.find((p) => P.COLORS.every((k) => p.colors[k] === a.colors[k]));
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: string) =>
      drawWhole(
        ctx,
        { ...a, colors: PALETTES.find((p) => p.id === id)?.colors ?? a.colors, stickers: [] },
        style,
      ),
    [a, style],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="整組配色" persistKey="flat-avatar:palette">
        <ThumbChoice
          aria-label="整組配色"
          value={current?.id ?? ''}
          onValueChange={(id) =>
            tool.edit((d) => {
              const p = PALETTES.find((x) => x.id === id);
              if (p) d.now.colors = { ...p.colors };
            })
          }
          draw={draw}
          thumbWidth={THUMB}
          thumbHeight={THUMB}
          minItemWidth={74}
          options={PALETTES.map((p) => ({ value: p.id, label: p.name }))}
        />
      </Section>
      {COLOR_GROUPS.map((g) => (
        <Section key={g.title} title={g.title} persistKey={`flat-avatar:color-${g.ids[0]}`}>
          {g.ids.map((k) => (
            <F.Color
              key={k}
              label={L.COLOR_LABEL[k]}
              get={(d) => d.now.colors[k]}
              set={(d, v) => {
                d.now.colors[k] = v;
              }}
            />
          ))}
          {g.ids.includes('shade') && (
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
          )}
        </Section>
      ))}
    </div>
  );
}
const onFrame = <K extends keyof Frame>(k: K) => ({
  get: (d: AvatarDoc) => d.now.frame[k],
  set: (d: AvatarDoc, v: Frame[K]) => {
    d.now.frame[k] = v;
  },
});
const onStyle = <K extends keyof AvatarDoc['style']>(k: K) => ({
  get: (d: AvatarDoc) => d.style[k],
  set: (d: AvatarDoc, v: AvatarDoc['style'][K]) => {
    d.style[k] = v;
  },
});
function FrameTab() {
  const shape = tool.use((d) => d.style.shape);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="人物" persistKey="flat-avatar:frame">
        <F.Slide label="放大" unit="%" min={50} max={260} {...onFrame('zoom')} />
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
      </Section>
      <Section title="框" persistKey="flat-avatar:style">
        <F.Pick
          label="形狀"
          {...onStyle('shape')}
          options={P.SHAPES.map((v) => ({ value: v, label: L.SHAPE_LABEL[v] }))}
        />
        <F.Slide
          label="外框粗細"
          unit="px"
          min={0}
          max={80}
          disabled={shape === 'none'}
          {...onStyle('ring')}
        />
        <F.Slide label="貼紙白邊" unit="px" min={0} max={40} {...onStyle('edge')} />
        <F.Switch label="網點" {...onStyle('dots')} />
        <F.Switch label="底色透明" hint="只留人物、貼圖和外框。" {...onStyle('clear')} />
      </Section>
    </div>
  );
}

const PERSON = '#person';
const HAND = '#hand';
export function App() {
  const live = tool.use((d) => d);
  const { now, style, kept } = useDeferredValue(live);
  const [picked, setPicked] = useState<string | null>(null);
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(live).filter((x): x is string => !!x),
  );
  const images = useMemo(
    () => new Map([...bitmaps].map(([id, b]) => [id, stickerImage(b)])),
    [bitmaps],
  );
  const { frame, hand, stickers } = live.now;
  const head = Math.min(700, 4.6 * frame.zoom);
  const overlay = (
    <PictureHandles
      label="位置"
      width={SIZE}
      height={SIZE}
      selectedId={picked}
      onSelect={setPicked}
      gesture={tool.gesture}
      onMove={(id, x, y) =>
        tool.edit((d) => {
          const at =
            id === PERSON
              ? d.now.frame
              : id === HAND
                ? d.now.hand
                : d.now.stickers.find((s) => s.id === id);
          if (at) Object.assign(at, { x, y });
        })
      }
      items={[
        { id: PERSON, label: '人物', x: frame.x, y: frame.y, w: head, h: head },
        ...(hand.kind === 'none'
          ? []
          : [
              {
                id: HAND,
                label: '手',
                x: hand.x,
                y: hand.y,
                w: hand.size * 1.7,
                h: hand.size * 2.2,
              },
            ]),
        ...stickers.map((s, i) => ({
          id: s.id,
          label: `${L.STICKER_LABEL[s.kind]} ${i + 1}`,
          x: s.x,
          y: s.y,
          w: s.size,
          h: s.size,
        })),
      ]}
    />
  );
  const views = useMemo(
    () => [{ value: 'avatar', label: '頭像', picture: () => avatarPicture(now, style, images) }],
    [now, style, images],
  );
  return (
    <PictureToolShell
      tool={tool}
      id="avatar"
      name={S.name}
      title={now.name}
      usage={S.usage}
      files={files}
      tabs={[
        { value: 'start', label: '開始', content: <StartTab /> },
        { value: 'face', label: '臉', content: <FaceTab /> },
        { value: 'hair', label: '頭髮', content: <HairTab /> },
        { value: 'wear', label: '穿戴', content: <WearTab /> },
        { value: 'color', label: '顏色', content: <ColorTab /> },
        { value: 'frame', label: '構圖', content: <FrameTab /> },
        {
          value: 'stickers',
          label: '貼圖',
          content: <StickerTab id={picked} setId={setPicked} />,
        },
      ]}
      views={views.map((v) => ({ ...v, overlay }))}
      below="拖曳人物、手和貼圖可以搬位置；選起來之後用方向鍵微調。"
      bundle={
        kept.length
          ? {
              label: `留下來的 ${kept.length} 個（ZIP）`,
              pictures: () =>
                kept.map((a, i) => ({
                  name: `${i + 1}-${a.name || S.name}`,
                  picture: avatarPicture(a, style, images),
                })),
            }
          : null
      }
    />
  );
}
