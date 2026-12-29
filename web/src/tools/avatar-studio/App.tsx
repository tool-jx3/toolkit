/** 立體捏角色：捏臉、換髮型、穿衣服、擺姿勢，存成圖片、表情差分或 3D 檔。規格：docs/refactor/specs/avatar-studio.md */
import { BookmarkPlus, Dices, FlipHorizontal2, X } from 'lucide-react';
import { type ReactNode, useEffect } from 'react';
import { mirrored } from '@/core/doll/edit';
import { HAND_SHAPES, type HandShape, hand, shapeOf } from '@/core/doll/hands';
import { CATEGORY_LABEL, HELD_GROUP, HELD_LABEL } from '@/core/doll/labels';
import { CATEGORIES, type Entry, POSES, poseOf } from '@/core/doll/library';
import type { Held } from '@/core/doll/props';
import { AVATAR_STUDIO_ID, parsePacket } from '@/core/doll/share';
import type { Side } from '@/core/doll/skeleton';
import { parseTrack } from '@/core/doll/track';
import {
  Button,
  Chips,
  Field,
  IconButton,
  Notice,
  Section,
  Select,
  Tabs,
  Toggle,
  useToast,
} from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { HandoffInbox } from '@/ui/HandoffInbox';
import { ImageChoice } from '@/ui/ImageChoice';
import { TemplateGallery, type TemplateItem } from '@/ui/TemplateGallery';
import { modelNow } from './anime/file';
import {
  type Avatar,
  BODY_LIMITS,
  CLOTH_SLOTS,
  type ClothSlot,
  EXPRESSION_LIMITS,
  FACE_LIMITS,
  GEAR_KINDS,
  GEAR_SLOTS,
  type GearSlot,
  HAIR_LIMITS,
  SHINES,
} from './avatar';
import {
  BUILDS,
  EYE_HUES,
  HAIR_HUES,
  PALETTES,
  type RollPart,
  roll,
  SAMPLES,
  type Sample,
  SKINS,
  sampleAvatar,
  wearPalette,
} from './characters';
import { mixHex, tint } from './color';
import { BROW_KINDS, type Expression, EYE_SHAPES, LASHES, MARKS, MOUTHS, NOSES } from './face';
import { EARS, HEAD_KEYS } from './head';
import { KITS } from './kit';
import { BodySizes, BodySource, FACE_SIZES, SizeSlides, useBodyKind } from './LoadBody';
import { LookPick, OwnPieces } from './LoadPieces';
import { type AvatarDoc, MAX_KEPT, poseFrom, stanceOf, tool } from './model';
import { faceOf, MOODS } from './moods';
import { Output } from './Output';
import { aim, HOME, Preview } from './Preview';
import { RealBodyPart, RealFacePart } from './RealBody';
import { WholeDye } from './SalonTools';
import { getStudio, patchView, type TabId, useView, viewNow } from './session';
import { AHOGES, BACKS_HAIR, BEARDS, FRONTS, type HairStyle, SIDES_HAIR, TAILS } from './strands';
import * as L from './strings';
import { IRISES, PATTERNS } from './textures';
import { EntryThumb, thumbUrl } from './thumbs';
import { GLEAMS } from './toon';
import { assets, takeTrack } from './tracks';
import { VroidBodyPart } from './VroidBody';
import {
  BOTTOMS,
  COLLARS,
  FRONTS_CLOTH,
  GLOVES,
  HEMS,
  NECKS,
  OUTERS,
  SHOES,
  SLEEVES,
  SOCKS,
  TIES,
  WAISTS,
} from './wear';

const { S } = L;
const F = createDocFields(tool);
const Col = ({ children }: { children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-4">{children}</div>
);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const pictures = <V extends string>(kind: string, list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value], image: thumbUrl(kind, value) }));
const K = (k: string) => `avatar-studio:${k}`;
/** 改角色的哪一段 */
const partOf =
  <T extends object>(pick: (a: Avatar) => T) =>
  <X extends keyof T>(k: X) => ({
    get: (d: AvatarDoc): T[X] => pick(d.now)[k],
    set: (d: AvatarDoc, v: T[X]) => {
      pick(d.now)[k] = v;
    },
  });
const self = partOf((a) => a);
const shine = partOf((a) => a.shine);
const hue = partOf((a) => a.hue);
const bodyOf = partOf((a) => a.body);
const headOf = partOf((a) => a.head);
const hairOf = partOf((a) => a.hair);
const face = partOf((a) => a.face);

/** 一排顏色 */
function Swatches({
  label,
  colors,
  value,
  onPick,
}: {
  label: string;
  colors: readonly string[];
  value: string;
  onPick: (c: string, i: number) => void;
}) {
  return (
    <Field label={label}>
      <div className="flex flex-wrap gap-1.5">
        {colors.map((c, i) => (
          <button
            key={c}
            type="button"
            aria-label={`${label} ${i + 1}`}
            aria-pressed={value === c}
            className="focus-visible:focus-ring size-8 cursor-pointer rounded-full border-2 border-border aria-pressed:border-accent"
            style={{ background: c }}
            onClick={() => onPick(c, i)}
          />
        ))}
      </div>
    </Field>
  );
}

/* ---------- 開始 ---------- */
const newSeed = () => 1 + Math.floor(Math.random() * 1e8);
const load = (a: Avatar, more: (d: AvatarDoc) => void = () => undefined) => {
  tool.edit((d) => {
    d.now = structuredClone(a);
    more(d);
  });
  patchView({ lock: '' });
};
/** 換成現成的角色：用哪個身體照舊 */
const keepBody = (a: Avatar): Avatar => ({ ...a, loaded: tool.now().now.loaded });
function start(s: Sample) {
  load(keepBody(sampleAvatar(s.id)), (d) => {
    d.pose = stanceOf(s.pose);
    d.mood = s.mood;
    d.x = faceOf(s.mood);
  });
  requestAnimationFrame(() => aim('full', HOME));
}
function StartTab() {
  const kept = tool.use((d) => d.kept);
  const toast = useToast();
  return (
    <Col>
      <Section title="隨機" persistKey={K('roll')}>
        <div className="grid grid-cols-2 gap-2">
          {(['all', 'face', 'hair', 'wear', 'color'] as const satisfies readonly RollPart[]).map(
            (p) => (
              <Button
                key={p}
                variant={p === 'all' ? 'primary' : undefined}
                className={p === 'all' ? 'col-span-2' : undefined}
                icon={p === 'all' ? <Dices /> : undefined}
                data-testid={`avatar-roll-${p}`}
                onClick={() => load(roll(newSeed(), tool.now().now, p))}
              >
                {L.ROLL_LABEL[p]}
              </Button>
            ),
          )}
        </div>
        <F.Text label="名字" hint="當檔名用，也會寫進 VRM。" maxLength={24} {...self('name')} />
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
      </Section>
      {kept.length ? (
        <Section title={`留下來的 ${kept.length} 個`} persistKey={K('kept')}>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="avatar-kept">
            {kept.map((p, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 同一個角色可以留兩次，位置就是它的身分
              <li key={i} className="flex items-center gap-1.5">
                <Button className="min-w-0 flex-1 justify-start gap-2" onClick={() => load(p)}>
                  <span
                    aria-hidden
                    className="size-4 flex-none rounded-full border border-border-strong"
                    style={{
                      background: `linear-gradient(135deg, ${p.hue.hair} 50%, ${p.cloth.bottom.main} 50%)`,
                    }}
                  />
                  <span className="truncate">{p.name || '還沒取名字'}</span>
                  <span className="truncate text-xs font-normal text-muted">
                    {L.BACK_LABEL[p.hair.back]}
                  </span>
                </Button>
                <IconButton
                  label={`拿掉第 ${i + 1} 個`}
                  icon={<X />}
                  onClick={() =>
                    tool.edit((d) => {
                      d.kept.splice(i, 1);
                    })
                  }
                />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      <Section title="現成的角色" persistKey={K('samples')}>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2 p-0">
          {SAMPLES.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                data-testid={`avatar-sample-${s.id}`}
                onClick={() => start(s)}
                className="focus-visible:focus-ring flex w-full min-w-0 cursor-pointer flex-col gap-1 rounded-md border border-border bg-surface-2 p-1.5 text-center hover:border-accent"
              >
                <img
                  src={thumbUrl('sample', s.id)}
                  alt=""
                  width={150}
                  height={200}
                  loading="lazy"
                  className="block h-auto w-full rounded-sm"
                />
                <span className="truncate text-xs text-fg">{s.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </Section>
    </Col>
  );
}

/* ---------- 身體 ---------- */
const BODY_GROUPS = [
  { title: '比例', keys: ['height', 'head', 'leg', 'arm', 'hand'] },
  { title: '身形', keys: ['shoulder', 'chest', 'waist', 'hip', 'limb', 'bust', 'frame'] },
] as const satisfies readonly { title: string; keys: readonly (keyof Avatar['body'])[] }[];
function BodyTab() {
  const body = tool.use((d) => d.now.body);
  const skin = tool.use((d) => d.now.hue.skin);
  const same = BUILDS.find((b) => JSON.stringify(b.body) === JSON.stringify(body));
  const kind = useBodyKind();
  const own = kind !== 'plain';
  const ownSkin = tool.use((d) => d.now.loaded.ownSkin);
  return (
    <Col>
      <BodySource />
      {kind === 'anime' ? <BodySizes /> : null}
      {kind === 'real' ? <RealBodyPart /> : null}
      {kind === 'vroid' ? <VroidBodyPart /> : null}
      {own ? null : (
        <Section title="體型" persistKey={K('build')}>
          <Chips
            aria-label="體型"
            size="md"
            items={BUILDS.map((b) => ({ value: b.id, label: b.name }))}
            value={same?.id ?? null}
            onPick={(id) =>
              tool.edit((d) => {
                d.now.body = { ...(BUILDS.find((b) => b.id === id)?.body ?? d.now.body) };
              })
            }
          />
        </Section>
      )}
      {(own ? [] : BODY_GROUPS).map((g) => (
        <Section key={g.title} title={g.title} persistKey={K(`body-${g.title}`)}>
          {g.keys.map((k) => {
            const [min, max] = BODY_LIMITS[k];
            return (
              <F.Slide
                key={k}
                label={L.BODY_LABEL[k]}
                hint={k === 'frame' ? '往右肩膀與手腳比較結實。' : undefined}
                min={min}
                max={max}
                unit={k === 'height' ? '公分' : '%'}
                {...bodyOf(k)}
              />
            );
          })}
        </Section>
      ))}
      <Section title="皮膚" persistKey={K('skin')}>
        {own ? (
          <F.Switch
            label={kind === 'real' ? '膚色跟著長相' : '用模型原本的膚色'}
            get={(d) => d.now.loaded.ownSkin}
            set={(d, v) => {
              d.now.loaded.ownSkin = v;
            }}
          />
        ) : null}
        <Swatches
          label="膚色"
          colors={SKINS}
          value={own && ownSkin ? '' : skin}
          onPick={(c) =>
            tool.edit((d) => {
              d.now.hue.skin = c;
              if (own) d.now.loaded.ownSkin = false;
            })
          }
        />
        {own && ownSkin ? null : <F.Color label="自己選" {...hue('skin')} />}
      </Section>
    </Col>
  );
}

/* ---------- 臉 ---------- */
const slides = (keys: readonly (keyof typeof FACE_LIMITS)[]) =>
  keys.map((k) => {
    const [min, max] = FACE_LIMITS[k];
    return <F.Slide key={k} label={L.FACE_SLIDE[k] as string} min={min} max={max} {...face(k)} />;
  });
function MoodPart() {
  const mood = tool.use((d) => d.mood);
  return (
    <Section title="表情" persistKey={K('mood')}>
      <ImageChoice
        label="表情"
        value={mood}
        options={MOODS.map((m) => ({ value: m.id, label: m.name, image: thumbUrl('mood', m.id) }))}
        onChange={(id) =>
          tool.edit((d) => {
            d.mood = id;
            d.x = faceOf(id);
          })
        }
      />
    </Section>
  );
}
const X_GROUPS: readonly {
  title: string;
  items: readonly [keyof typeof EXPRESSION_LIMITS, string][];
}[] = [
  {
    title: '眼睛與眉毛',
    items: [
      ['openL', '左眼睜開'],
      ['openR', '右眼睜開'],
      ['joy', '笑成彎彎的'],
      ['gazeX', '看左右'],
      ['gazeY', '看上下'],
      ['pupil', '瞳孔縮放'],
      ['browY', '眉毛高低'],
      ['browTilt', '眉頭：憂愁到生氣'],
      ['browBend', '眉毛彎度'],
      ['browOdd', '挑起一邊眉毛'],
    ],
  },
  {
    title: '嘴巴',
    items: [
      ['open', '張開'],
      ['smile', '嘴角'],
      ['width', '寬度'],
      ['round', '嘟圓'],
      ['teeth', '牙齒'],
      ['tongue', '舌頭'],
      ['skew', '歪一邊'],
    ],
  },
  {
    title: '漫畫效果',
    items: [
      ['blush', '臉紅'],
      ['gloom', '臉上的陰影'],
      ['tears', '眼淚'],
      ['sweat', '冷汗'],
      ['anger', '青筋'],
    ],
  },
];
const x = <X extends keyof Expression>(k: X) => ({
  get: (d: AvatarDoc): Expression[X] => d.x[k],
  set: (d: AvatarDoc, v: Expression[X]) => {
    d.x[k] = v;
    d.mood = '';
  },
});
function FaceTab() {
  const marks = tool.use((d) => d.now.face.marks);
  const odd = tool.use((d) => d.now.hue.oddTop !== '');
  const eye = tool.use((d) => d.now.hue.eyeTop);
  const eyeKind = tool.use((d) => d.now.face.eye);
  const iris = tool.use((d) => d.now.iris);
  const kind = useBodyKind();
  const own = kind !== 'plain';
  const ownEyes = tool.use((d) => d.now.loaded.ownEyes);
  /* 瞳孔的樣子、兩眼不同色：內建的，和自己選眼睛顏色的 VRoid 素體 */
  const drawn = !own || (kind === 'vroid' && !ownEyes);
  return (
    <Col>
      <MoodPart />
      <Section title="表情細調" persistKey={K('mood-fine')} defaultOpen={false}>
        {X_GROUPS.map((g) => (
          <Section
            key={g.title}
            title={g.title}
            persistKey={K(`mood-${g.title}`)}
            defaultOpen={g.title !== '漫畫效果'}
          >
            {g.title === '嘴巴' ? (
              <F.Seg label="形狀" {...x('mouth')} options={opts(MOUTHS, L.MOUTH_LABEL)} />
            ) : null}
            {g.items.map(([k, label]) => (
              <F.Slide
                key={k}
                label={label}
                min={Math.round(EXPRESSION_LIMITS[k][0] * 100)}
                max={Math.round(EXPRESSION_LIMITS[k][1] * 100)}
                get={(d) => Math.round((d.x[k] as number) * 100)}
                set={(d, v) => {
                  (d.x[k] as number) = v / 100;
                  d.mood = '';
                }}
              />
            ))}
            {g.title === '眼睛與眉毛' ? <F.Switch label="眼睛有反光" {...x('shine')} /> : null}
          </Section>
        ))}
      </Section>
      {kind === 'real' ? <RealFacePart /> : null}
      {kind === 'anime' ? (
        <Section title="臉型與五官" persistKey={K('own-face')}>
          <SizeSlides keys={FACE_SIZES} unit="公釐" step={0.5} />
        </Section>
      ) : null}
      {own ? null : (
        <Section title="眼睛" persistKey={K('eye')}>
          <ImageChoice
            label="眼型"
            value={eyeKind}
            options={pictures('eye', EYE_SHAPES, L.EYE_LABEL)}
            onChange={(v) =>
              tool.edit((d) => {
                d.now.face.eye = v;
              })
            }
          />
          {slides(['eyeSize', 'eyeWidth', 'eyeHeight', 'eyeGap', 'eyeY', 'eyeTilt', 'iris'])}
        </Section>
      )}
      <Section title={own ? '眼睛的顏色' : '瞳孔與眼睛的顏色'} persistKey={K('iris')}>
        {own ? (
          <F.Switch
            label={kind === 'real' ? '自然的深棕色眼睛' : '用模型原本的顏色'}
            hint={kind === 'real' ? undefined : '眼睛、睫毛、眉毛一起。'}
            get={(d) => d.now.loaded.ownEyes}
            set={(d, v) => {
              d.now.loaded.ownEyes = v;
            }}
          />
        ) : null}
        {drawn ? (
          <ImageChoice
            label="瞳孔"
            value={iris}
            options={pictures('iris', IRISES, L.IRIS_LABEL)}
            onChange={(v) =>
              tool.edit((d) => {
                d.now.iris = v;
              })
            }
          />
        ) : null}
        {own ? null : (
          <F.Seg
            label="眼神光"
            hint="轉動角色時，亮點會跟著看的角度移動。"
            {...self('gleam')}
            options={opts(GLEAMS, L.GLEAM_LABEL)}
          />
        )}
        {own && ownEyes ? null : (
          <>
            <Swatches
              label="眼睛的顏色"
              colors={EYE_HUES.map(([t]) => t)}
              value={eye}
              onPick={(_c, i) =>
                tool.edit((d) => {
                  [d.now.hue.eyeTop, d.now.hue.eyeLow] = EYE_HUES[i] as [string, string];
                })
              }
            />
            <F.Color label="上面的顏色" {...hue('eyeTop')} />
            <F.Color label="下面的顏色" {...hue('eyeLow')} />
          </>
        )}
        {own && (kind === 'real' || !ownEyes) ? (
          <>
            <F.Color label={L.HUE_LABEL.lash as string} {...hue('lash')} />
            <F.Color label={L.HUE_LABEL.brow as string} {...hue('brow')} />
          </>
        ) : null}
        {drawn ? (
          <F.Switch
            label="兩隻眼睛不同顏色"
            get={(d) => d.now.hue.oddTop !== ''}
            set={(d, v) => {
              const h = d.now.hue;
              h.oddTop = v ? '#c06a22' : '';
              h.oddLow = v ? '#ffdf8f' : '';
            }}
          />
        ) : null}
        {odd && drawn ? (
          <>
            <F.Color label={L.HUE_LABEL.oddTop as string} {...hue('oddTop')} />
            <F.Color label={L.HUE_LABEL.oddLow as string} {...hue('oddLow')} />
          </>
        ) : null}
      </Section>
      {own ? null : (
        <>
          <Section title="睫毛與眉毛" persistKey={K('lash')} defaultOpen={false}>
            <F.Seg label="睫毛" {...face('lash')} options={opts(LASHES, L.LASH_LABEL)} />
            {slides(['lashSize'])}
            <F.Switch label="下睫毛" {...face('lowerLash')} />
            <F.Switch label="雙眼皮" {...face('crease')} />
            <F.Seg label="眉毛" {...face('brow')} options={opts(BROW_KINDS, L.BROW_LABEL)} />
            {slides(['browSize', 'browY', 'browTilt'])}
            <F.Color label={L.HUE_LABEL.lash as string} {...hue('lash')} />
            <F.Color label={L.HUE_LABEL.brow as string} {...hue('brow')} />
          </Section>
          <Section title="臉型與耳朵" persistKey={K('head')} defaultOpen={false}>
            {HEAD_KEYS.map((k) => (
              <F.Slide key={k} label={L.HEAD_LABEL[k]} min={-100} max={100} {...headOf(k)} />
            ))}
            <F.Seg
              label="耳朵"
              hint="選了獸耳時，人的耳朵會收起來。"
              {...self('ear')}
              options={opts(EARS, L.EAR_LABEL)}
            />
          </Section>
          <Section title="鼻子、嘴巴、妝" persistKey={K('mouth')} defaultOpen={false}>
            <F.Seg label="鼻子的畫法" {...face('nose')} options={opts(NOSES, L.NOSE_LABEL)} />
            {slides(['mouthSize', 'mouthY'])}
            <F.Switch label="虎牙" {...face('fang')} />
            {slides(['blush', 'lips', 'shadow'])}
            <F.Color label={L.HUE_LABEL.lip as string} {...hue('lip')} />
            <F.Color label={L.HUE_LABEL.blush as string} {...hue('blush')} />
          </Section>
        </>
      )}
      <Section title="痣、疤、臉上的彩繪" persistKey={K('marks')} defaultOpen={false}>
        <Chips
          aria-label="臉上的記號"
          size="md"
          items={MARKS.map((value) => ({ value, label: L.MARK_LABEL[value] }))}
          values={marks}
          onPick={(v) =>
            tool.edit((d) => {
              const m = v as (typeof MARKS)[number];
              const list = d.now.face.marks;
              d.now.face.marks = list.includes(m) ? list.filter((k) => k !== m) : [...list, m];
            })
          }
        />
        <F.Color label={L.HUE_LABEL.paint as string} {...hue('paint')} />
      </Section>
    </Col>
  );
}

/* ---------- 頭髮 ---------- */
type HairKind = 'front' | 'side' | 'back' | 'tail' | 'ahoge' | 'beard';
const HAIR_PARTS: readonly {
  k: HairKind;
  title: string;
  list: readonly string[];
  label: Record<string, string>;
  length?: keyof typeof HAIR_LIMITS;
}[] = [
  { k: 'front', title: '瀏海', list: FRONTS, label: L.FRONT_LABEL, length: 'frontLength' },
  { k: 'side', title: '鬢髮', list: SIDES_HAIR, label: L.SIDE_LABEL, length: 'sideLength' },
  { k: 'back', title: '後面', list: BACKS_HAIR, label: L.BACK_LABEL, length: 'backLength' },
  { k: 'tail', title: '綁起來', list: TAILS, label: L.TAIL_LABEL, length: 'tailLength' },
  { k: 'ahoge', title: '呆毛', list: AHOGES, label: L.AHOGE_LABEL },
  { k: 'beard', title: '鬍子', list: BEARDS, label: L.BEARD_LABEL, length: 'beardLength' },
];
const hairSlide = (k: keyof typeof HAIR_LIMITS) => {
  const [min, max] = HAIR_LIMITS[k];
  return (
    <F.Slide
      key={k}
      label={L.HAIR_SLIDE[k] as string}
      min={min}
      max={max}
      unit={k === 'part' ? undefined : '%'}
      {...hairOf(k)}
    />
  );
};
function HairTab() {
  const hair = tool.use((d) => d.now.hair);
  const color = tool.use((d) => d.now.hue.hair);
  const twoTone = tool.use((d) => d.now.hue.hair !== d.now.hue.tip);
  const ownBeard = tool.use((d) => d.now.hue.beard !== '');
  const mode = useView((s) => s.data.mode);
  const own = tool.use((d) => (d.now.own.hair && !d.now.own.hair.both ? d.now.own.hair.name : ''));
  return (
    <Col>
      <LookPick use="hair" />
      <OwnPieces use="hair" />
      {own ? (
        <Notice
          tone="info"
          action={
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.now.own.hair = null;
                })
              }
            >
              換回內建的
            </Button>
          }
        >
          現在戴的是「{own}」，下面的髮型先不會出現。
        </Notice>
      ) : null}
      {mode === 'hair' || own ? null : (
        <Notice tone="info">
          <span className="flex flex-wrap items-center gap-2">
            想一縷一縷改？
            <Button
              size="sm"
              onClick={() => {
                patchView({ mode: 'hair', play: false });
                if (viewNow().shot === 'full') aim('bust');
              }}
            >
              在畫面上綁、梳、剪、染、別髮飾
            </Button>
          </span>
        </Notice>
      )}
      <Section title="顏色" persistKey={K('hair-color')}>
        <Swatches
          label="髮色"
          colors={HAIR_HUES}
          value={color}
          onPick={(c) =>
            tool.edit((d) => {
              const h = d.now.hue;
              if (h.tip === h.hair) h.tip = c;
              h.hair = c;
              h.brow = tint(c, 0.8);
            })
          }
        />
        <F.Color
          label="自己選"
          get={(d) => d.now.hue.hair}
          set={(d, v) => {
            const h = d.now.hue;
            if (h.tip === h.hair) h.tip = v;
            h.hair = v;
          }}
        />
        <F.Switch
          label="髮尾漸層"
          get={(d) => d.now.hue.hair !== d.now.hue.tip}
          set={(d, v) => {
            const h = d.now.hue;
            h.tip = v ? mixHex(h.hair, '#ffd3e2', 0.65) : h.hair;
          }}
        />
        {twoTone ? (
          <>
            <F.Color label={L.HUE_LABEL.tip as string} {...hue('tip')} />
            <F.Slide label="從哪裡開始變色" min={0} max={95} unit="%" {...hue('fade')} />
          </>
        ) : null}
        {hair.tail !== 'none' ? (
          <F.Color label={L.HUE_LABEL.band as string} {...hue('band')} />
        ) : null}
      </Section>
      <Section title="整頭染" persistKey={K('hair-dye')}>
        <WholeDye />
      </Section>
      {HAIR_PARTS.map((p) => (
        <Section
          key={p.k}
          title={p.title}
          persistKey={K(`hair-${p.k}`)}
          summary={p.label[hair[p.k]]}
          defaultOpen={p.k !== 'ahoge' && p.k !== 'beard'}
        >
          <ImageChoice
            label={p.title}
            value={hair[p.k] as string}
            options={pictures(p.k, p.list, p.label)}
            onChange={(v) => {
              tool.edit((d) => {
                (d.now.hair as unknown as Record<string, string>)[p.k] = v;
                /* 日本髮的前髮、鬢髮是一整套的 */
                if (v === 'momoware' || v === 'katsuyama')
                  Object.assign(d.now.hair, { front: 'none', side: 'none', wave: 0 });
              });
              patchView({ lock: '' });
            }}
          />
          {p.length && hair[p.k] !== 'none' ? hairSlide(p.length) : null}
          {p.k === 'beard' && hair.beard !== 'none' ? (
            <>
              <F.Switch
                label="顏色和頭髮一樣"
                get={(d) => !d.now.hue.beard}
                set={(d, v) => {
                  d.now.hue.beard = v ? '' : d.now.hue.hair;
                }}
              />
              {ownBeard ? <F.Color label={`${L.HUE_LABEL.beard}的顏色`} {...hue('beard')} /> : null}
            </>
          ) : null}
        </Section>
      ))}
      <Section title="質感" persistKey={K('hair-feel')}>
        <F.Seg label="光圈" {...shine('kind')} options={opts(SHINES, L.SHINE_LABEL)} />
        <F.Slide label="光圈多亮" min={0} max={100} unit="%" {...shine('power')} />
        {(
          [
            'volume',
            'lock',
            'wave',
            'messy',
            'part',
          ] as const satisfies readonly (keyof HairStyle)[]
        ).map(hairSlide)}
        <Button
          icon={<Dices />}
          onClick={() =>
            tool.edit((d) => {
              d.now.hair.seed = newSeed();
            })
          }
        >
          換一種凌亂的樣子
        </Button>
      </Section>
    </Col>
  );
}

/* ---------- 衣服 ---------- */
const top = partOf((a) => a.outfit.top);
const bottom = partOf((a) => a.outfit.bottom);
const outer = partOf((a) => a.outfit.outer);
function TopPart() {
  const t = tool.use((d) => d.now.outfit.top);
  return (
    <>
      <F.Switch label="穿上衣" {...top('on')} />
      {t.on ? (
        <>
          <ImageChoice
            label="袖子"
            value={t.sleeve}
            options={pictures('sleeve', SLEEVES, L.SLEEVE_LABEL)}
            onChange={(v) =>
              tool.edit((d) => {
                d.now.outfit.top.sleeve = v;
              })
            }
          />
          {t.sleeve === 'none' || t.sleeve === 'cap' ? null : (
            <>
              <F.Slide label="袖子長度" min={0} max={100} unit="%" {...top('sleeveLength')} />
              <F.Slide label="袖子寬鬆" min={0} max={100} unit="%" {...top('sleeveFit')} />
            </>
          )}
          <F.Slide label="寬鬆" min={0} max={100} unit="%" {...top('fit')} />
          <F.Switch label="紮進去" {...top('tuck')} />
          {t.tuck ? null : (
            <F.Slide label="衣襬長度" min={0} max={100} unit="%" {...top('length')} />
          )}
          <F.Seg label="領口" {...top('neck')} options={opts(NECKS, L.NECK_LABEL)} />
          <ImageChoice
            label="領子"
            value={t.collar}
            options={pictures('collar', COLLARS, L.COLLAR_LABEL)}
            onChange={(v) =>
              tool.edit((d) => {
                d.now.outfit.top.collar = v;
              })
            }
          />
          <F.Seg label="前面" {...top('front')} options={opts(FRONTS_CLOTH, L.FRONT_CLOTH_LABEL)} />
          <F.Seg label="滾邊" {...top('hem')} options={opts(HEMS, L.HEM_LABEL)} />
          <F.Switch label="胸前口袋" {...top('pocket')} />
        </>
      ) : (
        <p className="m-0 text-sm text-muted">沒有上衣時，看得到裡面打底的衣服。</p>
      )}
    </>
  );
}
function BottomPart() {
  const b = tool.use((d) => d.now.outfit.bottom);
  const skirt = [
    'pleated',
    'flare',
    'circle',
    'tight',
    'tiered',
    'bubble',
    'long',
    'mermaid',
  ].includes(b.kind);
  return (
    <>
      <ImageChoice
        label="下身"
        value={b.kind}
        options={pictures('bottom', BOTTOMS, L.BOTTOM_LABEL)}
        onChange={(v) =>
          tool.edit((d) => {
            d.now.outfit.bottom.kind = v;
          })
        }
      />
      {b.kind === 'none' ? null : (
        <>
          <F.Slide label="長度" min={40} max={170} unit="%" {...bottom('length')} />
          {skirt ? (
            <F.Slide label="張開多少" min={20} max={180} unit="%" {...bottom('flare')} />
          ) : null}
          {b.kind === 'pleated' ? (
            <F.Slide label="幾摺" min={8} max={40} {...bottom('pleats')} />
          ) : null}
          {skirt ? (
            <F.Seg label="裙襬" {...bottom('hem')} options={opts(HEMS, L.HEM_LABEL)} />
          ) : null}
          <F.Switch
            label="和上衣連成一件"
            hint="顏色跟著上衣，變成連身裙。"
            {...bottom('joined')}
          />
        </>
      )}
    </>
  );
}
function OuterPart() {
  const o = tool.use((d) => d.now.outfit.outer);
  const cape = o.kind === 'cape' || o.kind === 'cloak' || o.kind === 'armor';
  return (
    <>
      <ImageChoice
        label="外套"
        value={o.kind}
        options={pictures('outer', OUTERS, L.OUTER_LABEL)}
        onChange={(v) =>
          tool.edit((d) => {
            d.now.outfit.outer.kind = v;
          })
        }
      />
      {o.kind === 'none' ? null : (
        <>
          <F.Slide label="長度" min={60} max={140} unit="%" {...outer('length')} />
          {cape ? null : (
            <>
              <F.Slide label="袖子長度" min={0} max={100} unit="%" {...outer('sleeveLength')} />
              <F.Slide label="寬鬆" min={0} max={100} unit="%" {...outer('fit')} />
            </>
          )}
          {o.kind === 'armor' ? null : (
            <F.Slide label="前面打開" min={0} max={100} unit="%" {...outer('open')} />
          )}
        </>
      )}
    </>
  );
}
const SMALL: Record<
  'socks' | 'shoes' | 'gloves' | 'tie' | 'waist',
  { list: readonly string[]; label: Record<string, string> }
> = {
  socks: { list: SOCKS, label: L.SOCK_LABEL },
  shoes: { list: SHOES, label: L.SHOE_LABEL },
  gloves: { list: GLOVES, label: L.GLOVE_LABEL },
  tie: { list: TIES, label: L.TIE_LABEL },
  waist: { list: WAISTS, label: L.WAIST_LABEL },
};
function SmallPart({ slot }: { slot: keyof typeof SMALL }) {
  const value = tool.use((d) => d.now.outfit[slot]) as string;
  const { list, label } = SMALL[slot];
  return (
    <ImageChoice
      label={L.SLOT_LABEL[slot]}
      value={value}
      options={pictures(slot, list, label)}
      onChange={(v) =>
        tool.edit((d) => {
          (d.now.outfit as unknown as Record<string, string>)[slot] = v;
        })
      }
    />
  );
}
function KitPart() {
  const kit = tool.use((d) => d.now.outfit.kit);
  return (
    <div className="grid gap-2">
      <Chips
        aria-label="機能配件"
        size="md"
        values={kit}
        items={KITS.map((value) => ({ value, label: L.KIT_LABEL[value] }))}
        onPick={(v) =>
          tool.edit((d) => {
            const on = d.now.outfit.kit;
            d.now.outfit.kit = KITS.filter((k) => (k === v) !== on.includes(k));
          })
        }
      />
      <p className="m-0 text-sm text-muted">可以好幾樣一起戴。腰帶在「腰間」選「機能腰帶」。</p>
    </div>
  );
}
function FabricPart({ slot }: { slot: ClothSlot }) {
  const c = tool.use((d) => d.now.cloth[slot]);
  const joined = tool.use(
    (d) => slot === 'bottom' && d.now.outfit.bottom.joined && d.now.outfit.top.on,
  );
  const f = partOf((a) => a.cloth[slot]);
  if (joined)
    return <p className="m-0 text-sm text-muted">和上衣連成一件：顏色與花紋在「上衣」改。</p>;
  return (
    <>
      <F.Color label="主色" {...f('main')} />
      <F.Color label="配色" {...f('sub')} />
      <F.Color label="滾邊" {...f('trim')} />
      <ImageChoice
        label="花紋"
        value={c.pattern}
        options={pictures('pattern', PATTERNS, L.PATTERN_LABEL)}
        onChange={(v) =>
          tool.edit((d) => {
            d.now.cloth[slot].pattern = v;
          })
        }
      />
      {c.pattern === 'plain' ? null : <F.Color label="花紋的顏色" {...f('ink')} />}
    </>
  );
}
function WearTab() {
  const slot = useView((s) => s.data.slot);
  const off = tool.use((d) => d.now.own.wear.find((w) => w.off.includes(slot))?.name);
  return (
    <Col>
      <LookPick use="wear" />
      <OwnPieces use="wear" />
      <Section title="整身配色" persistKey={K('palette')} defaultOpen={false}>
        <div className="grid grid-cols-2 gap-2">
          {PALETTES.map((p) => (
            <Button
              key={p.id}
              className="justify-start gap-2"
              onClick={() => tool.edit((d) => wearPalette(d.now, p))}
            >
              <span
                aria-hidden
                className="flex flex-none overflow-hidden rounded-sm border border-border-strong"
              >
                {p.colors.map((c) => (
                  <span key={c} className="h-4 w-2.5" style={{ background: c }} />
                ))}
              </span>
              <span className="truncate">{p.name}</span>
            </Button>
          ))}
        </div>
      </Section>
      <Chips
        aria-label="哪一件"
        size="md"
        value={slot}
        onPick={(v) => patchView({ slot: v as ClothSlot })}
        items={CLOTH_SLOTS.map((value) => ({ value, label: L.SLOT_LABEL[value] }))}
      />
      {off ? (
        <Notice
          tone="info"
          action={
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  for (const w of d.now.own.wear) w.off = w.off.filter((o) => o !== slot);
                })
              }
            >
              穿回來
            </Button>
          }
        >
          穿了「{off}」，內建的{L.SLOT_LABEL[slot]}先脫掉了。
        </Notice>
      ) : null}
      <Section title={`${L.SLOT_LABEL[slot]}的款式`} fixed>
        {slot === 'top' ? (
          <TopPart />
        ) : slot === 'bottom' ? (
          <BottomPart />
        ) : slot === 'outer' ? (
          <OuterPart />
        ) : slot === 'kit' ? (
          <KitPart />
        ) : (
          <SmallPart slot={slot} />
        )}
      </Section>
      <Section title={`${L.SLOT_LABEL[slot]}的顏色與花紋`} fixed>
        <FabricPart slot={slot} />
      </Section>
      <Section
        title="打底的衣服"
        description="沒有被衣服蓋到的地方看得到。"
        persistKey={K('suit')}
        defaultOpen={false}
      >
        <F.Color label="顏色" {...hue('suit')} />
      </Section>
    </Col>
  );
}

/* ---------- 配件 ---------- */
/** 換款式時顏色跟著合適：惡魔翅膀不該是白的 */
const SUGGEST: Partial<Record<GearSlot, Record<string, readonly [string, string]>>> = {
  wings: {
    angel: ['#fbfaf6', '#c9cfe0'],
    small: ['#fbfaf6', '#c9cfe0'],
    devil: ['#3a2b3f', '#7d2440'],
    dragon: ['#8a2f2c', '#e08a3a'],
    butterfly: ['#5a7fd8', '#c8ecff'],
    fairy: ['#bfeef2', '#ffffff'],
    mecha: ['#dfe7f0', '#38c6e0'],
    crow: ['#26272d', '#4a4b58'],
  },
  mask: {
    mask: ['#f7f5f2', '#d7dee6'],
    black: ['#26272d', '#4a4b58'],
    fox: ['#fbfaf6', '#c8404c'],
    rose: ['#c22645', '#4f7a52'],
    lollipop: ['#ff8fb8', '#ffffff'],
  },
};
function GearTab() {
  const slot = useView((s) => s.data.gear);
  const g = tool.use((d) => d.now.gear[slot]);
  const worn = tool.use((d) => GEAR_SLOTS.filter((s) => d.now.gear[s].kind !== 'none').join());
  const f = partOf((a) => a.gear[slot]);
  const [a, b] = L.GEAR_TONES[slot];
  const names = L.GEAR_NAMES[slot] as Record<string, string>;
  return (
    <Col>
      <Chips
        aria-label="哪一種配件"
        size="md"
        value={slot}
        items={GEAR_SLOTS.map((value) => ({
          value,
          label: worn.split(',').includes(value) ? `${L.GEAR_LABEL[value]} ●` : L.GEAR_LABEL[value],
          title: worn.split(',').includes(value) ? '戴著' : undefined,
        }))}
        onPick={(v) => patchView({ gear: v as GearSlot })}
      />
      <Section title={L.GEAR_LABEL[slot]} fixed>
        <ImageChoice
          label={L.GEAR_LABEL[slot]}
          value={g.kind}
          options={pictures(`gear-${slot}`, GEAR_KINDS[slot] as readonly string[], names)}
          onChange={(v) =>
            tool.edit((d) => {
              const it = d.now.gear[slot];
              it.kind = v;
              const c = SUGGEST[slot]?.[v];
              if (c) [it.a, it.b] = c;
              /* 獸耳與尾巴先跟著髮色 */
              if (slot === 'ears' || (slot === 'tail' && v !== 'devil' && v !== 'dragon'))
                it.a = d.now.hue.hair;
            })
          }
        />
        {g.kind === 'none' ? null : (
          <>
            {slot === 'glasses' || slot === 'mask' || slot === 'earring' ? null : (
              <F.Slide label="大小" min={50} max={180} unit="%" {...f('size')} />
            )}
            <F.Color label={a} {...f('a')} />
            <F.Color label={b} {...f('b')} />
            {slot === 'ears' || slot === 'tail' ? (
              <Button
                size="sm"
                onClick={() =>
                  tool.edit((d) => {
                    d.now.gear[slot].a = d.now.hue.hair;
                  })
                }
              >
                和頭髮同色
              </Button>
            ) : null}
          </>
        )}
      </Section>
    </Col>
  );
}

/* ---------- 姿勢 ---------- */
const ALONE = POSES.filter((e) => e.actors.length === 1);
const POSE_ITEMS: TemplateItem<Entry>[] = ALONE.map((e) => ({
  id: e.id,
  name: e.name,
  tags: [CATEGORY_LABEL[e.cat]],
  thumbnail: <EntryThumb entry={e} />,
  data: e,
}));
const TAGS = CATEGORIES.filter((c) => ALONE.some((e) => e.cat === c)).map((c) => CATEGORY_LABEL[c]);
const finds = (t: TemplateItem<Entry>, q: string) => {
  const e = t.data;
  const held = e.actors
    .flatMap((a) => Object.values(a.held ?? {}))
    .map((h) => HELD_LABEL[typeof h === 'string' ? h : h.kind]);
  const all = [e.name, e.en, CATEGORY_LABEL[e.cat], ...held].join(' ').toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((v) => all.includes(v));
};
function strike(e: Entry) {
  tool.edit((d) => {
    const { propColor } = d.pose;
    d.pose = { ...stanceOf(e.id), propColor };
  });
  const { shot, follow } = viewNow();
  requestAnimationFrame(() =>
    aim(shot, follow ? { yaw: e.yaw ?? HOME.yaw, pitch: e.pitch ?? HOME.pitch } : undefined),
  );
}
const HOLDS = [
  { value: 'none', label: '沒有' },
  ...HELD_GROUP.map((g) => ({
    label: g.label,
    options: g.kinds.map((value) => ({ value, label: HELD_LABEL[value] })),
  })),
];
function HandPart({ side, label }: { side: Side; label: string }) {
  const fingers = tool.use((d) => d.pose.hands[side]);
  const held = tool.use((d) => d.pose.held[side]);
  return (
    <Section
      title={label}
      persistKey={K(`hand-${side}`)}
      defaultOpen={false}
      summary={held.kind === 'none' ? undefined : HELD_LABEL[held.kind]}
    >
      <Field label="手勢">
        <Chips
          aria-label={`${label}的手勢`}
          items={HAND_SHAPES.map((value) => ({ value, label: L.HAND_LABEL[value] }))}
          value={shapeOf(fingers)}
          onPick={(v) =>
            tool.edit((d) => {
              d.pose.hands[side] = hand(v as HandShape);
            })
          }
        />
      </Field>
      <Field label="拿的東西">
        <Select<string>
          value={held.kind}
          options={HOLDS}
          onValueChange={(v) =>
            tool.edit((d) => {
              d.pose.held[side].kind = v as Held | 'none';
              if (
                v !== 'none' &&
                !['grip', 'loose', 'trigger', 'cup', 'pinch'].includes(
                  shapeOf(d.pose.hands[side]) ?? '',
                )
              )
                d.pose.hands[side] = hand('grip');
            })
          }
        />
      </Field>
      {held.kind === 'none' ? null : (
        <>
          <F.Slide
            label="大小"
            min={40}
            max={200}
            unit="%"
            get={(d) => d.pose.held[side].size}
            set={(d, v) => {
              d.pose.held[side].size = v;
            }}
          />
          <F.Slide
            label="握的位置"
            min={-60}
            max={60}
            get={(d) => d.pose.held[side].slide}
            set={(d, v) => {
              d.pose.held[side].slide = v;
            }}
          />
          {(['往前後轉', '沿著握把轉', '往左右轉'] as const).map((name, i) => (
            <F.Slide
              key={name}
              label={name}
              min={-180}
              max={180}
              unit="°"
              get={(d) => d.pose.held[side].turn[i] as number}
              set={(d, v) => {
                d.pose.held[side].turn[i] = v;
              }}
            />
          ))}
        </>
      )}
    </Section>
  );
}
function PoseTab() {
  const pose = tool.use((d) => d.pose.pose);
  const seat = tool.use((d) => !!poseOf(d.pose.pose)?.things?.length);
  const follow = useView((s) => s.data.follow);
  return (
    <Col>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          icon={<Dices />}
          onClick={() => {
            const list = ALONE.filter((p) => p.id !== pose && !p.things?.length);
            strike(list[Math.floor(Math.random() * list.length)] as Entry);
          }}
        >
          隨便挑一個
        </Button>
        <Button
          icon={<FlipHorizontal2 />}
          onClick={() =>
            tool.edit((d) => {
              d.pose = mirrored(structuredClone(tool.now().pose));
            })
          }
        >
          左右相反
        </Button>
        <Field label="換姿勢時轉到最清楚的角度" layout="inline">
          <Toggle checked={follow} onCheckedChange={(v) => patchView({ follow: v })} />
        </Field>
      </div>
      <p className="m-0 text-sm text-muted">
        挑一個最接近的，再把預覽上面切到「姿勢」，拖圓點微調。
      </p>
      {seat ? (
        <Notice tone="info">這個姿勢原本坐在、靠在東西上；這裡只有人物，椅子和牆要另外放。</Notice>
      ) : null}
      <TemplateGallery
        aria-label="姿勢"
        templates={POSE_ITEMS}
        activeId={pose || null}
        confirm={false}
        defaultTag={CATEGORY_LABEL.stand}
        wrapFilter
        tagOrder={TAGS}
        search={{
          label: '找姿勢',
          placeholder: '找姿勢：劍、跪、跑…',
          match: finds,
          empty: '這一類裡找不到。換成「全部」再找一次。',
        }}
        onApply={(t) => strike(t.data)}
      />
      <HandPart side="R" label="右手" />
      <HandPart side="L" label="左手" />
      <Section title="手上的東西的顏色" persistKey={K('prop-color')} defaultOpen={false}>
        <F.Color
          label="顏色"
          get={(d) => d.pose.propColor}
          set={(d, v) => {
            d.pose.propColor = v;
          }}
        />
      </Section>
    </Col>
  );
}

/* ---------- 畫面 ---------- */
const scene = <X extends keyof AvatarDoc['scene']>(k: X) => ({
  get: (d: AvatarDoc): AvatarDoc['scene'][X] => d.scene[k],
  set: (d: AvatarDoc, v: AvatarDoc['scene'][X]) => {
    d.scene[k] = v;
  },
});
function SceneTab() {
  const s = tool.use((d) => d.scene);
  const shot = useView((v) => v.data.shot);
  return (
    <Col>
      <Section title="鏡頭" persistKey={K('camera')}>
        <Field label="角度">
          <Chips
            aria-label="角度"
            size="md"
            items={L.ANGLE_CHIPS.map((a) => ({ value: a.id, label: a.label }))}
            onPick={(id) => {
              const a = L.ANGLE_CHIPS.find((v) => v.id === id);
              if (a) aim(shot, a);
            }}
          />
        </Field>
        <F.Slide
          label="透視"
          hint="小的時候像插畫，大的時候近的東西很大、比較誇張。"
          min={8}
          max={60}
          unit="°"
          {...scene('fov')}
        />
      </Section>
      <Section title="光和陰影" persistKey={K('light')}>
        <F.Slide label="光從哪邊來" min={-180} max={180} step={5} unit="°" {...scene('sun')} />
        <F.Slide label="光的高度" min={-20} max={85} unit="°" {...scene('sunHeight')} />
        <F.Slide label="陰影多不多" min={-100} max={100} {...scene('shade')} />
        <F.Slide label="陰影的邊柔和" min={0} max={100} {...scene('soft')} />
        <F.Slide label="邊緣的光" min={0} max={100} {...scene('rim')} />
        <F.Switch label="地上的影子" {...scene('floor')} />
      </Section>
      <Section title="線條" persistKey={K('line')}>
        <F.Switch label="描邊" {...scene('lines')} />
        {s.lines ? (
          <F.Slide label="粗細" min={30} max={250} unit="%" {...scene('lineWidth')} />
        ) : null}
        <F.Switch label="黑白" {...scene('gray')} />
      </Section>
      <Section title="風" persistKey={K('wind')}>
        <F.Slide label="風有多強" min={0} max={100} unit="%" {...scene('wind')} />
        <F.Slide
          label="往哪邊吹"
          hint="0 是往角色的正前方。"
          min={-180}
          max={180}
          step={5}
          unit="°"
          {...scene('windFrom')}
        />
      </Section>
    </Col>
  );
}

/** 捏臉、弄頭髮時靠近一點；離開時回到全身（自己換過取景就不動） */
let near: 'face' | 'bust' | null = null;
function visit(tab: TabId) {
  const want = tab === 'face' ? 'face' : tab === 'hair' ? 'bust' : null;
  const { shot } = viewNow();
  if (want && (shot === 'full' || shot === near)) {
    near = want;
    aim(want);
  } else if (!want && near && tab !== 'output' && tab !== 'scene') {
    if (shot === near) aim('full');
    near = null;
  }
}

/** 送來的姿勢（人物姿勢參考）或一段動作（影片動作捕捉、健身與運動動作） */
function receive(text: string): string | null {
  const track = parseTrack(text);
  if (track) {
    void takeTrack(track).then(() => patchView({ tab: 'output', output: 'motion', play: true }));
    return `收到動作「${track.name}」了`;
  }
  const p = parsePacket(text);
  const from = p?.staged.figures[0];
  if (!p || !from) return null;
  tool.edit((d) => {
    d.pose = poseFrom(from);
  });
  requestAnimationFrame(() => aim('full', { yaw: p.staged.yaw, pitch: p.staged.pitch }));
  return '收到姿勢了';
}

declare global {
  interface Window {
    /** 拍縮圖、測試用 */
    __avatar?: {
      now: typeof tool.now;
      edit: typeof tool.edit;
      studio: typeof getStudio;
      view: typeof viewNow;
      patch: typeof patchView;
      aim: typeof aim;
      model: typeof modelNow;
    };
  }
}
const files = docAssets(tool, assets, (d) => [d.track?.id]);
export function App() {
  useAssetCleanup(tool, assets, (d) => [d.track?.id]);
  const tab = useView((s) => s.data.tab);
  useEffect(() => {
    window.__avatar = {
      now: tool.now,
      edit: tool.edit,
      studio: getStudio,
      view: viewNow,
      patch: patchView,
      aim,
      model: modelNow,
    };
    return () => {
      window.__avatar = undefined;
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(v) => {
            patchView({ tab: v });
            visit(v);
          }}
          items={[
            { value: 'start', label: '開始', content: <StartTab /> },
            { value: 'body', label: '身體', content: <BodyTab /> },
            { value: 'face', label: '臉', content: <FaceTab /> },
            { value: 'hair', label: '頭髮', content: <HairTab /> },
            { value: 'wear', label: '衣服', content: <WearTab /> },
            { value: 'gear', label: '配件', content: <GearTab /> },
            { value: 'pose', label: '姿勢', content: <PoseTab /> },
            { value: 'scene', label: '畫面', content: <SceneTab /> },
            { value: 'output', label: '匯出', content: <Output /> },
          ]}
        />
      }
      preview={
        <>
          <HandoffInbox
            tool={AVATAR_STUDIO_ID}
            ask="角色會換成送來的姿勢或動作（可以復原）。"
            onReceive={receive}
          />
          <Preview />
        </>
      }
    />
  );
}
