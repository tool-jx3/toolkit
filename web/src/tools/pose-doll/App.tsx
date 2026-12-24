/** 人物姿勢參考：立體人偶擺姿勢，存成人偶圖、深度圖、骨架、線稿與提示詞。規格：docs/refactor/specs/pose-doll.md */
import { Dices, ImageUp, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BODIES, bodyId } from '@/core/doll/bodies';
import { FLESHES } from '@/core/doll/doc';
import { bondFrom, copySide, mirrored } from '@/core/doll/edit';
import { HAND_SHAPES, type HandShape, hand, shapeOf } from '@/core/doll/hands';
import { CATEGORIES, type Entry, POSES, poseOf } from '@/core/doll/library';
import type { Held, Scenery } from '@/core/doll/props';
import { SCENERY } from '@/core/doll/props';
import { POSE_DOLL_ID, parsePacket } from '@/core/doll/share';
import {
  BODY_KEYS,
  type Body,
  FINGER_KEYS,
  type Joint,
  limbOf,
  other,
  type Side,
  zeroJoints,
} from '@/core/doll/skeleton';
import { CROPS, type Crop, FOV } from '@/core/doll/stage';
import {
  Button,
  Chips,
  Field,
  Section,
  Segmented,
  Select,
  Slider,
  Tabs,
  TemplateGallery,
  type TemplateItem,
  TextInput,
  Toggle,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { HandoffInbox } from '@/ui/HandoffInbox';
import { PickList, pickedIndex } from '@/ui/PickList';
import {
  applyEntry,
  applySaved,
  changeFigure,
  figureIndex,
  frame,
  OWN,
  ownId,
  posed,
} from './actions';
import { ExportArea } from './ExportArea';
import { FilmTab } from './FilmTab';
import {
  BODY_RANGE,
  DETAILS,
  type DollDoc,
  FIGURE_COLORS,
  type Figure,
  type Hold,
  MAX_FIGURES,
  MAX_THINGS,
  newId,
  plainFigure,
  SHADES,
  SPREAD,
  THING_COLOR,
  type Thing,
  tool,
} from './model';
import { PhotoDialog } from './PhotoDialog';
import { Preview } from './Preview';
import { backToPicture, patchOverlay, removeOverlay, useOverlay } from './photo';
import { promptOf } from './prompt';
import {
  getStage,
  MAX_BODIES,
  MAX_SAVED,
  patchView,
  type Saved,
  type SavedBody,
  savedBodyOf,
  savedOf,
  type TabId,
  useBodies,
  useMine,
  useView,
  viewNow,
} from './session';
import {
  AXES,
  BODY_LABEL,
  CATEGORY_LABEL,
  CROP_LABEL,
  DETAIL_LABEL,
  FINGER_LABEL,
  FLESH_LABEL,
  HAND_LABEL,
  HELD_GROUP,
  HELD_LABEL,
  JOINT_GROUP,
  limbLabel,
  S,
  SCENERY_LABEL,
  SHADE_LABEL,
  SOFT,
} from './strings';
import { EntryThumb, SavedThumb } from './thumbs';

const F = createDocFields(tool);
const sideName = (s: Side) => (s === 'L' ? '左' : '右');
const live = tool.gesture.live;
const commit = tool.gesture.commit;

/** 目前選的人，與改它的方法 */
function useFigure() {
  const id = useView((s) => s.data.figure);
  const f = tool.use((d) => d.figures[figureIndex(d, id)]!);
  return { f, set: (fn: (f: Figure) => Figure, bonded = true) => changeFigure(f.id, fn, bonded) };
}
/** 好幾個人時，每一頁上面都可以換人 */
function WhoBar() {
  const figures = tool.use((d) => d.figures);
  const { f } = useFigure();
  if (figures.length < 2) return null;
  return (
    <Field label="改哪一個人" hint="也可以直接在預覽上點人。">
      <Segmented
        fullWidth
        value={f.id}
        onValueChange={(id) => patchView({ figure: id })}
        options={figures.map((v, i) => ({ value: v.id, label: `第 ${i + 1} 個` }))}
      />
    </Field>
  );
}

/* ---------- 姿勢 ---------- */

const TEMPLATES: TemplateItem<Entry>[] = POSES.map((e) => ({
  id: e.id,
  name: e.name,
  tags: [CATEGORY_LABEL[e.cat]],
  thumbnail: <EntryThumb entry={e} />,
  data: e,
}));
const TAGS = CATEGORIES.map((c) => CATEGORY_LABEL[c]);
const finds = (t: TemplateItem<Entry>, q: string) => {
  const e = t.data;
  const held = e.actors
    .flatMap((a) => Object.values(a.held ?? {}))
    .map((h) => HELD_LABEL[typeof h === 'string' ? h : h.kind]);
  const things = (e.things ?? []).map((v) => SCENERY_LABEL[v.kind]);
  const all = [e.name, e.en, CATEGORY_LABEL[e.cat], ...held, ...things].join(' ').toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((v) => all.includes(v));
};
function MyPoses() {
  const raw = useMine((s) => s.data.items);
  const items = useMemo(() => raw.map(savedOf), [raw]);
  const [picked, setPicked] = useState<string | null>(null);
  const i = pickedIndex(items, picked);
  const now = items[i];
  return (
    <Section
      title="我的姿勢"
      description="把現在的樣子存起來，下次直接用。存在這個瀏覽器裡。"
      persistKey="pose-doll:mine"
      defaultOpen={false}
    >
      <PickList<Saved>
        aria-label="我的姿勢"
        items={items}
        selectedId={now?.id ?? null}
        onSelect={setPicked}
        onItems={(fn) => useMine.getState().update((d) => fn(d.items as Saved[]))}
        create={() => {
          const d = tool.now();
          const id = newId('p');
          setPicked(id);
          return {
            id,
            name: poseOf(d.figures[0]!.pose)?.name ?? `姿勢 ${items.length + 1}`,
            figures: d.figures,
            things: d.things,
          };
        }}
        name={(v) => v.name || '（沒有名稱）'}
        meta={(v) => (v.figures.length > 1 ? `${v.figures.length} 個人` : null)}
        max={MAX_SAVED}
        addLabel="存下現在的樣子"
        removeLabel="刪掉選取的"
        empty="還沒有存過。"
      />
      {now && (
        <div className="flex min-w-0 gap-3">
          <span className="block aspect-4/3 w-32 shrink-0 overflow-hidden rounded-md border border-border">
            <SavedThumb key={now.id} {...now} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Field label="名稱">
              <TextInput
                value={now.name}
                maxLength={30}
                onChange={(e) =>
                  useMine.getState().update((d) => {
                    const v = d.items.find((x) => x.id === now.id);
                    if (v) v.name = e.target.value;
                  })
                }
              />
            </Field>
            <Button onClick={() => applySaved(now)}>用這個姿勢</Button>
          </div>
        </div>
      )}
    </Section>
  );
}
/** 從照片做姿勢，與疊在預覽上對照的照片 */
function PhotoSection() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const photo = useOverlay();
  const slide = (
    label: string,
    key: 'opacity' | 'size' | 'x' | 'y',
    min: number,
    max: number,
    hint?: string,
  ) => (
    <Field label={label} hint={hint}>
      <Slider
        min={min}
        max={max}
        unit="%"
        value={photo![key]}
        onChange={(v) => patchOverlay({ [key]: v })}
      />
    </Field>
  );
  return (
    <Section title="照片" fixed description="照著照片裡的人擺，或把照片疊在人偶上對照。">
      <Button ref={button} icon={<ImageUp />} className="self-start" onClick={() => setOpen(true)}>
        從照片做姿勢
      </Button>
      {photo && (
        <>
          <Field label="疊著照片" hint="照片只在這一頁，重新整理就不見了。" layout="inline">
            <Toggle checked={photo.show} onCheckedChange={(show) => patchOverlay({ show })} />
          </Field>
          {photo.show && (
            <>
              {slide('照片多清楚', 'opacity', 5, 100)}
              {slide('大小', 'size', 20, 400)}
              {slide('左右', 'x', -100, 100)}
              {slide('上下', 'y', -100, 100)}
            </>
          )}
          <div className="flex flex-wrap gap-2">
            {photo.look && <Button onClick={backToPicture}>回到照片的角度</Button>}
            <Button variant="ghost" onClick={removeOverlay}>
              拿掉照片
            </Button>
          </div>
        </>
      )}
      <PhotoDialog open={open} onOpenChange={setOpen} returnFocus={button.current} />
    </Section>
  );
}
function PosesTab() {
  const { f } = useFigure();
  const follow = useView((s) => s.data.follow);
  const many = tool.use((d) => d.figures.length > 1);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <WhoBar />
      <PhotoSection />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          icon={<Dices />}
          onClick={() => {
            const list = POSES.filter((p) => p.id !== f.pose && (!many || p.actors.length === 1));
            applyEntry(list[Math.floor(Math.random() * list.length)]!);
          }}
        >
          隨便挑一個
        </Button>
        <Field label="換姿勢時轉到最清楚的角度" layout="inline">
          <Toggle checked={follow} onCheckedChange={(v) => patchView({ follow: v })} />
        </Field>
      </div>
      <TemplateGallery
        aria-label="姿勢"
        templates={TEMPLATES}
        activeId={f.pose || null}
        confirm={false}
        defaultTag={CATEGORY_LABEL.stand}
        wrapFilter
        tagOrder={TAGS}
        search={{
          label: '找姿勢',
          placeholder: '找姿勢：劍、跪、偷看、椅子…',
          match: finds,
          empty: '這一類裡找不到。換成「全部」再找一次，或挑一個接近的來改。',
        }}
        onApply={(t) => applyEntry(t.data)}
      />
      <MyPoses />
    </div>
  );
}

/* ---------- 調整 ---------- */

const JOINT_OPTIONS = JOINT_GROUP.map((g) => ({
  label: g.label,
  options: g.joints.map((j) => ({
    value: j,
    label: g.label === '身體' ? limbLabel(limbOf(j)) : `${g.label[0]}${limbLabel(limbOf(j))}`,
  })),
}));
function JointFields({ f, joint }: { f: Figure; joint: Joint }) {
  return AXES[limbOf(joint)]!.map((a) => (
    <Field key={a.label} label={a.label}>
      <Slider
        min={a.min}
        max={a.max}
        unit="°"
        value={Math.round(f.joints[joint][a.axis] * a.sign)}
        onChange={live((v: number) =>
          changeFigure(f.id, (x) => {
            const turn = [...x.joints[joint]] as [number, number, number];
            turn[a.axis] = v * a.sign || 0;
            return { ...x, joints: { ...x.joints, [joint]: turn } };
          }),
        )}
        onCommit={commit}
      />
    </Field>
  ));
}

const HELD_OPTIONS = [
  { value: 'none' as const, label: '沒有' },
  ...HELD_GROUP.map((g) => ({
    label: g.label,
    options: g.kinds.map((value) => ({ value, label: HELD_LABEL[value] })),
  })),
];
function HandFields({ f, side }: { f: Figure; side: Side }) {
  const h = f.held[side];
  const shape = shapeOf(f.hands[side]);
  const hold = (v: Partial<Hold>) =>
    changeFigure(f.id, (x) => ({
      ...x,
      held: { ...x.held, [side]: { ...x.held[side], ...v } },
    }));
  const slide = (
    label: string,
    value: number,
    min: number,
    max: number,
    unit: string,
    put: (v: number) => Partial<Hold>,
    hint?: string,
  ) => (
    <Field label={label} hint={hint}>
      <Slider
        min={min}
        max={max}
        unit={unit}
        value={value}
        onChange={live((v: number) => hold(put(v)))}
        onCommit={commit}
      />
    </Field>
  );
  return (
    <>
      <Field label="手的樣子">
        <Chips
          aria-label="手的樣子"
          items={HAND_SHAPES.map((value) => ({ value, label: HAND_LABEL[value] }))}
          value={shape}
          onPick={(v) =>
            changeFigure(f.id, (x) => ({
              ...x,
              hands: { ...x.hands, [side]: hand(v as HandShape) },
            }))
          }
        />
      </Field>
      <Field label="拿著什麼">
        <Select<Held | 'none'>
          value={h.kind}
          options={HELD_OPTIONS}
          onValueChange={(kind) =>
            changeFigure(f.id, (x) => ({
              ...x,
              held: { ...x.held, [side]: { ...x.held[side], kind } },
              /* 空著手拿東西時順便握起來 */
              hands:
                kind !== 'none' && x.held[side].kind === 'none'
                  ? { ...x.hands, [side]: hand('grip') }
                  : x.hands,
            }))
          }
        />
      </Field>
      {h.kind !== 'none' && (
        <>
          {h.kind === 'bow' && slide('拉弓', h.pull, 0, 100, '%', (pull) => ({ pull }))}
          {slide('大小', h.size, 30, 250, '%', (size) => ({ size }))}
          {slide('握在哪裡', h.slide, -60, 60, 'cm', (v) => ({ slide: v }), '沿著握把上下移。')}
          {slide('翻面', h.turn[1], -180, 180, '°', (v) => ({ turn: [h.turn[0], v, h.turn[2]] }))}
          {slide('前後傾', h.turn[0], -180, 180, '°', (v) => ({
            turn: [v, h.turn[1], h.turn[2]],
          }))}
          {slide('左右傾', h.turn[2], -180, 180, '°', (v) => ({
            turn: [h.turn[0], h.turn[1], v],
          }))}
          <Field
            label="兩隻手一起握"
            hint={`${sideName(other(side))}手會跟著這隻手走。先把它拖到要握的地方再打開。`}
            layout="inline"
          >
            <Toggle
              checked={f.bond?.side === side}
              onCheckedChange={(on) =>
                changeFigure(f.id, (x) => ({ ...x, bond: on ? bondFrom(x, side) : null }), false)
              }
            />
          </Field>
        </>
      )}
    </>
  );
}
function FingerFields({ f, side }: { f: Figure; side: Side }) {
  return FINGER_KEYS.map((k) => (
    <Field key={k} label={FINGER_LABEL[k]}>
      <Slider
        min={k === 'thumb' ? -100 : 0}
        max={100}
        value={f.hands[side][k]}
        onChange={live((v: number) =>
          changeFigure(f.id, (x) => ({
            ...x,
            hands: { ...x.hands, [side]: { ...x.hands[side], [k]: v } },
          })),
        )}
        onCommit={commit}
      />
    </Field>
  ));
}
function AdjustTab() {
  const { f, set } = useFigure();
  const { joint, hand: side, pinFeet, pinHands } = useView((s) => s.data);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <WhoBar />
      <Section
        title="拖圓點的時候"
        fixed
        description="大圓點是身體、手、腳，小圓點是手肘、膝蓋、手指和腳尖的方向。"
      >
        <Field label="腳留在原地" hint="拖骨盆就會蹲下、移動重心。" layout="inline">
          <Toggle checked={pinFeet} onCheckedChange={(v) => patchView({ pinFeet: v })} />
        </Field>
        <Field label="手留在原地" hint="手撐著牆、撐著桌子時打開。" layout="inline">
          <Toggle checked={pinHands} onCheckedChange={(v) => patchView({ pinHands: v })} />
        </Field>
      </Section>
      <Section title="一個關節一個關節調" persistKey="pose-doll:joint">
        <Field label="哪裡" hint="拖預覽上的圓點時，這裡會跟著換。">
          <Select<Joint>
            value={joint}
            options={JOINT_OPTIONS}
            onValueChange={(v) => patchView({ joint: v })}
            data-testid="joint"
          />
        </Field>
        <JointFields f={f} joint={joint} />
        <Field label="離地" hint="跳起來、飄起來。">
          <Slider
            min={0}
            max={200}
            unit="cm"
            value={f.lift}
            onChange={live((lift: number) => set((x) => ({ ...x, lift })))}
            onCommit={commit}
          />
        </Field>
      </Section>
      <Section title="手和手上的東西" persistKey="pose-doll:hands">
        <Segmented<Side>
          aria-label="哪一隻手"
          fullWidth
          value={side}
          onValueChange={(v) => patchView({ hand: v })}
          options={[
            { value: 'R', label: '右手' },
            { value: 'L', label: '左手' },
          ]}
        />
        <HandFields f={f} side={side} />
      </Section>
      <Section title="一根一根調手指" persistKey="pose-doll:fingers" defaultOpen={false}>
        <p className="m-0 text-sm text-muted">{sideName(side)}手：0 是伸直，100 是握緊。</p>
        <FingerFields f={f} side={side} />
      </Section>
      <Section title="整個人" persistKey="pose-doll:whole">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => set(mirrored, false)}>左右相反</Button>
          <Button onClick={() => set((x) => copySide(x, 'R', 'arm'))}>左手照抄右手</Button>
          <Button onClick={() => set((x) => copySide(x, 'L', 'arm'))}>右手照抄左手</Button>
          <Button onClick={() => set((x) => copySide(x, 'R', 'leg'))}>左腳照抄右腳</Button>
          <Button onClick={() => set((x) => copySide(x, 'L', 'leg'))}>右腳照抄左腳</Button>
          <Button
            icon={<RotateCcw />}
            onClick={() =>
              set(
                (x) => ({
                  ...plainFigure(x.id, x.color),
                  x: x.x,
                  z: x.z,
                  turn: x.turn,
                  body: x.body,
                  propColor: x.propColor,
                  joints: zeroJoints(),
                }),
                false,
              )
            }
          >
            回到立正
          </Button>
        </div>
      </Section>
    </div>
  );
}

/* ---------- 人物 ---------- */

/** 新的人站在最右邊的旁邊 */
function nextFigure(d: DollDoc): Figure {
  const right = Math.max(...d.figures.map((f) => f.x));
  const used = new Set(d.figures.map((f) => f.color));
  const color = FIGURE_COLORS.find((c) => !used.has(c)) ?? FIGURE_COLORS[0];
  const natural = poseOf('natural')!;
  const f = plainFigure(newId('f'), color);
  const [out] = posed({ ...d, figures: [f], things: [] }, natural, f.id).figures;
  return { ...out!, x: Math.min(SPREAD, right + 62) };
}
/** 自己存的體型 */
function MyBodies({ body, onUse }: { body: Body; onUse: (b: Body) => void }) {
  const raw = useBodies((s) => s.data.items);
  const items = useMemo(() => raw.map(savedBodyOf), [raw]);
  const [picked, setPicked] = useState<string | null>(null);
  const now = items[pickedIndex(items, picked)];
  return (
    <Section
      title="我的體型"
      description="把現在的體型存起來，別的人、別的作品也能用。存在這個瀏覽器裡。"
      persistKey="pose-doll:bodies"
      defaultOpen={false}
    >
      <PickList<SavedBody>
        aria-label="我的體型"
        items={items}
        selectedId={now?.id ?? null}
        onSelect={setPicked}
        onItems={(fn) => useBodies.getState().update((d) => fn(d.items as SavedBody[]))}
        create={() => {
          const id = newId('b');
          setPicked(id);
          return { id, name: `體型 ${items.length + 1}`, body: { ...body } };
        }}
        name={(v) => v.name || '（沒有名稱）'}
        meta={(v) => `${v.body.height} cm`}
        max={MAX_BODIES}
        addLabel="存下現在的體型"
        removeLabel="刪掉選取的"
        empty="還沒有存過。"
      />
      {now && (
        <>
          <Field label="名稱">
            <TextInput
              value={now.name}
              maxLength={30}
              onChange={(e) =>
                useBodies.getState().update((d) => {
                  const v = d.items.find((x) => x.id === now.id);
                  if (v) v.name = e.target.value;
                })
              }
            />
          </Field>
          <Button className="self-start" onClick={() => onUse(now.body)}>
            用這個體型
          </Button>
        </>
      )}
    </Section>
  );
}
function PeopleTab() {
  const figures = tool.use((d) => d.figures);
  const human = tool.use((d) => d.flesh === 'human');
  const { f } = useFigure();
  const i = figures.indexOf(f);
  const bind = <K extends keyof Figure>(k: K) => ({
    get: (d: DollDoc): Figure[K] => (d.figures[i] ?? f)[k],
    set: (d: DollDoc, v: Figure[K]) => {
      const x = d.figures[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="有誰" fixed>
        <PickList<Figure>
          aria-label="人物"
          items={figures}
          selectedId={f.id}
          onSelect={(id) => patchView({ figure: id })}
          onItems={(fn) => {
            tool.edit((d) => fn(d.figures));
            frame();
          }}
          create={() => {
            const v = nextFigure(tool.now());
            patchView({ figure: v.id });
            return v;
          }}
          name={(v, k) => (
            <span className="flex items-center gap-2">
              <span
                aria-hidden
                className="size-3.5 shrink-0 rounded-full border border-border"
                style={{ background: v.color }}
              />
              第 {k + 1} 個
            </span>
          )}
          meta={(v) => poseOf(v.pose)?.name ?? '自己擺的'}
          min={1}
          max={MAX_FIGURES}
          addLabel="加一個人"
          removeLabel="拿掉選取的"
        />
      </Section>
      <Section title="體型" persistKey="pose-doll:body">
        <F.Seg
          label="看起來像"
          hint={
            human
              ? '圓點、骨架和姿勢都一樣，隨時可以換回木頭人偶。'
              : '關節分得很清楚。人體是一整個身體，看得到肌肉，可以調胖瘦。'
          }
          {...F.on('flesh')}
          options={FLESHES.map((value) => ({ value, label: FLESH_LABEL[value] }))}
        />
        <Chips
          aria-label="體型"
          size="md"
          items={BODIES.map((b) => ({ value: b.id, label: b.name }))}
          value={bodyId(f.body)}
          onPick={(id) => {
            const body = BODIES.find((b) => b.id === id)!.body;
            changeFigure(f.id, (x) => ({ ...x, body: { ...body } }));
            frame();
          }}
        />
        <MyBodies
          body={f.body}
          onUse={(body) => {
            changeFigure(f.id, (x) => ({ ...x, body: { ...body } }));
            frame();
          }}
        />
        {BODY_KEYS.filter((k) => human || !SOFT.has(k)).map((k) => (
          <F.Slide
            key={k}
            label={BODY_LABEL[k]}
            min={BODY_RANGE[k][0]}
            max={BODY_RANGE[k][1]}
            unit={k === 'height' ? 'cm' : '%'}
            get={(d) => (d.figures[i] ?? f).body[k]}
            set={(d, v) => {
              const x = d.figures[i];
              if (x) x.body[k] = v;
            }}
          />
        ))}
        <p className="m-0 text-sm text-muted">
          體型差很多時，叉腰、抱胸這類碰到身體的手會偏掉，用圓點拖回來就好。
        </p>
      </Section>
      <Section title="站在哪裡" persistKey="pose-doll:place">
        <F.Slide label="左右" min={-SPREAD} max={SPREAD} unit="cm" {...bind('x')} />
        <F.Slide label="前後" min={-SPREAD} max={SPREAD} unit="cm" {...bind('z')} />
        <F.Slide label="面向" min={-180} max={180} step={5} unit="°" {...bind('turn')} />
      </Section>
      <Section title="顏色" persistKey="pose-doll:color">
        <F.Color label="人偶" {...bind('color')} />
        <F.Color label="手上的東西" {...bind('propColor')} />
      </Section>
    </div>
  );
}

/* ---------- 鏡頭 ---------- */

function CameraTab() {
  const { look, crop } = useView((s) => s.data);
  const stage = getStage();
  const at = look ?? { yaw: 25, pitch: 6, fov: FOV };
  const put = (v: { yaw?: number; pitch?: number }) => {
    if (!stage) return;
    const next = { ...stage.getLook(), ...v };
    stage.setLook(next);
    patchView({ look: next });
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="看多大範圍" fixed>
        <Segmented<Crop>
          aria-label="看多大範圍"
          fullWidth
          value={crop}
          onValueChange={(v) => frame({ crop: v })}
          onReselect={() => frame({ crop })}
          options={CROPS.map((value) => ({ value, label: CROP_LABEL[value] }))}
        />
      </Section>
      <Section title="角度" fixed description="常用的角度在預覽下面；同一個再按一次會換另一邊。">
        <Field label="左右轉">
          <Slider
            min={-180}
            max={180}
            unit="°"
            value={Math.round(at.yaw)}
            onChange={(yaw) => put({ yaw })}
          />
        </Field>
        <Field label="上下轉" hint="正的是從高處往下看。">
          <Slider
            min={-60}
            max={88}
            unit="°"
            value={Math.round(at.pitch)}
            onChange={(pitch) => put({ pitch })}
          />
        </Field>
        <Field label="透視" hint="大的像廣角鏡，近的手腳會變大；小的像望遠鏡，比較平。">
          <Slider
            min={8}
            max={85}
            unit="°"
            value={Math.round(at.fov)}
            onChange={(fov) => frame({ fov })}
          />
        </Field>
      </Section>
    </div>
  );
}

/* ---------- 場景 ---------- */

function SceneTab() {
  const things = tool.use((d) => d.things);
  const shade = tool.use((d) => d.shade);
  const lines = tool.use((d) => d.lines);
  const shadow = tool.use((d) => d.shadow);
  const pickedId = useView((s) => s.data.thing);
  const [next, setNext] = useState<Scenery>('chair');
  const i = pickedIndex(things, pickedId);
  const t = things[i];
  const bind = <K extends keyof Thing>(k: K) => ({
    get: (d: DollDoc): Thing[K] => (d.things[i] ?? t!)[k],
    set: (d: DollDoc, v: Thing[K]) => {
      const x = d.things[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="家具" fixed description="坐的、靠的、扶的東西。預覽切到「搬位置」就可以拖。">
        <Field label="要放什麼">
          <Select<Scenery>
            value={next}
            onValueChange={setNext}
            options={SCENERY.map((value) => ({ value, label: SCENERY_LABEL[value] }))}
          />
        </Field>
        <PickList<Thing>
          aria-label="家具"
          items={things}
          selectedId={t?.id ?? null}
          onSelect={(id) => patchView({ thing: id })}
          onItems={(fn) => tool.edit((d) => fn(d.things))}
          create={() => {
            const id = ownId();
            patchView({ thing: id });
            return {
              id,
              kind: next,
              x: 70,
              z: 0,
              turn: 0,
              size: 100,
              tall: 100,
              raise: 0,
              color: THING_COLOR,
            };
          }}
          name={(v) => SCENERY_LABEL[v.kind]}
          meta={(v) => (v.id.startsWith(OWN) ? null : '姿勢附的')}
          max={MAX_THINGS}
          addLabel={`放「${SCENERY_LABEL[next]}」`}
          removeLabel="拿掉選取的"
          empty="沒有家具。"
        />
        {t && (
          <>
            <F.Slide label="左右" min={-SPREAD} max={SPREAD} unit="cm" {...bind('x')} />
            <F.Slide label="前後" min={-SPREAD} max={SPREAD} unit="cm" {...bind('z')} />
            <F.Slide label="方向" min={-180} max={180} step={5} unit="°" {...bind('turn')} />
            <F.Slide label="大小" min={30} max={300} step={5} unit="%" {...bind('size')} />
            <F.Slide label="高度" min={10} max={300} step={5} unit="%" {...bind('tall')} />
            <F.Slide label="離地" min={0} max={200} unit="cm" {...bind('raise')} />
            <F.Color label="顏色" {...bind('color')} />
          </>
        )}
      </Section>
      <Section title="人偶的畫法" persistKey="pose-doll:shade">
        <F.Seg
          label="上色"
          hint="白紙：只有線，沒有明暗。"
          {...F.on('shade')}
          options={SHADES.map((value) => ({ value, label: SHADE_LABEL[value] }))}
        />
        <F.Switch label="畫線" {...F.on('lines')} />
        {lines && (
          <F.Slide label="線的粗細" min={40} max={300} step={5} unit="%" {...F.on('lineWidth')} />
        )}
        <F.Seg
          label="身體的分段"
          hint="線稿也照這個畫。"
          {...F.on('detail')}
          options={DETAILS.map((value) => ({ value, label: DETAIL_LABEL[value] }))}
        />
        <F.Switch label="臉上的十字線" hint="看得出頭朝哪邊。" {...F.on('cross')} />
        <F.Color label="線的顏色" {...F.on('ink')} />
        <F.Color label="底色" {...F.on('background')} />
      </Section>
      <Section title="光和地面" persistKey="pose-doll:light">
        {shade !== 'paper' && (
          <>
            <F.Switch label="影子" {...F.on('shadow')} />
            {(shade === 'clay' || shadow) && (
              <>
                <F.Slide label="光從哪裡來" min={0} max={360} step={5} unit="°" {...F.on('sun')} />
                <F.Slide label="光的高度" min={5} max={90} unit="°" {...F.on('sunHeight')} />
                <F.Slide label="光的強弱" min={20} max={200} unit="%" {...F.on('sunPower')} />
              </>
            )}
          </>
        )}
        <F.Switch label="地上的格線" hint="一格 50 公分，看得出遠近。" {...F.on('grid')} />
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試用 */
    __pose?: unknown;
  }
}
const SHORTCUTS = [
  { keys: '[', label: '選到的人往右轉', group: '預覽', handler: () => turn(-15) },
  { keys: ']', label: '選到的人往左轉', group: '預覽', handler: () => turn(15) },
];
const turn = (deg: number) =>
  changeFigure(tool.now().figures[figureIndex(tool.now(), viewNow().figure)]!.id, (f) => ({
    ...f,
    turn: ((f.turn + deg + 540) % 360) - 180,
  }));

/** 角色提示詞送來的姿勢與角色的樣子 */
function receive(text: string): string | null {
  const p = parsePacket(text);
  if (!p) return null;
  const { figures, things, yaw, pitch, crop } = p.staged;
  tool.edit((d) => {
    d.figures = figures;
    d.things = things;
  });
  patchView({ who: p.who, figure: figures[0]!.id });
  frame({ yaw, pitch, crop });
  return '收到姿勢了';
}

export function App() {
  const tab = useView((s) => s.data.tab);
  useEffect(() => {
    window.__pose = {
      doc: tool.now,
      edit: tool.edit,
      replace: tool.replace,
      stage: getStage,
      poses: POSES,
      apply: (id: string) => applyEntry(poseOf(id)!),
      view: viewNow,
      patchView,
      promptOf,
    };
    return () => {
      window.__pose = undefined;
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      shortcuts={SHORTCUTS}
      onReset={() => {
        /* 停在同一頁 */
        const { tab: here } = viewNow();
        useView.getState().reset();
        patchView({ tab: here });
        requestAnimationFrame(() => frame());
      }}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(t) => patchView({ tab: t })}
          items={[
            { value: 'poses', label: '姿勢', content: <PosesTab /> },
            { value: 'adjust', label: '調整', content: <AdjustTab /> },
            { value: 'people', label: '人物', content: <PeopleTab /> },
            { value: 'camera', label: '鏡頭', content: <CameraTab /> },
            { value: 'scene', label: '場景', content: <SceneTab /> },
            { value: 'film', label: '動畫', content: <FilmTab /> },
            { value: 'output', label: '匯出', content: <ExportArea /> },
          ]}
        />
      }
      preview={
        <>
          <HandoffInbox
            tool={POSE_DOLL_ID}
            ask="會換掉現在的人偶和家具（可以復原）。"
            onReceive={receive}
          />
          <Preview />
        </>
      }
    />
  );
}
