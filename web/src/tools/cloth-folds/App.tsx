/** 布料皺褶參考：衣服穿在人偶上，照布料、姿勢、風算出皺褶。規格：docs/refactor/specs/cloth-folds.md */
import { Dices } from 'lucide-react';
import { useEffect } from 'react';
import { FABRIC_IDS } from '@/core/cloth';
import { BODIES, bodyId } from '@/core/doll/bodies';
import { CATEGORIES, type Entry, POSES } from '@/core/doll/library';
import { CLOTH_FOLDS_ID, parsePacket } from '@/core/doll/share';
import { CROPS, type Crop, FOV } from '@/core/doll/stage';
import {
  Button,
  Chips,
  Field,
  Section,
  Segmented,
  Slider,
  Tabs,
  TemplateGallery,
  type TemplateItem,
  Toggle,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { HandoffInbox } from '@/ui/HandoffInbox';
import { ImageChoice } from '@/ui/ImageChoice';
import { applyOutfit, applyPose, applyScene, frame } from './actions';
import { ExportArea } from './ExportArea';
import { type ClothDoc, figureOfDoc, QUALITIES, tool, wornOf } from './model';
import { OUTFITS, type Outfit, wearing } from './outfits';
import { Preview } from './Preview';
import { MOTIONS } from './play';
import { again, settled, setPlaying } from './runner';
import { SCENES, type Scene, sceneOf } from './scenes';
import {
  getStage,
  patchView,
  phaseBox,
  playingBox,
  stageBox,
  type TabId,
  useView,
  viewNow,
} from './session';
import {
  CATEGORY_LABEL,
  CROP_LABEL,
  FABRIC_HINT,
  FABRIC_LABEL,
  HELD_LABEL,
  MOTION_LABEL,
  QUALITY_LABEL,
  S,
  SCENERY_LABEL,
  SLOT_LABEL,
} from './strings';
import { EntryThumb, thumbUrl } from './thumbs';
import { GARMENTS, garmentOf, SLOT_IDS, type Slot } from './wardrobe';

const F = createDocFields(tool);
const FABRIC_OPTIONS = FABRIC_IDS.map((value) => ({ value, label: FABRIC_LABEL[value] }));

/* ---------- 衣服 ---------- */

const OUTFIT_ITEMS: TemplateItem<Outfit>[] = OUTFITS.map((o) => ({
  id: o.id,
  name: o.name,
  tags: o.tags,
  thumbnail: thumbUrl('outfit', o.id),
  data: o,
}));
function WearTab() {
  const slot = useView((s) => s.data.slot);
  const figure = tool.use((d) => d.mode === 'figure');
  const worn = tool.use((d) => d.wear[slot]);
  const both = tool.use((d) => !!d.wear.top.garment && !!d.wear.bottom.garment);
  const active = tool.use(wearing);
  const g = garmentOf(worn.garment);
  const trimmed = !!g && 'trim' in g.cut && !!g.cut.trim;
  const belted = !!g && g.cut.kind === 'top' && (!!g.cut.belt || !!g.cut.collar);
  const bind = <K extends 'fabric' | 'color' | 'trim' | 'loose' | 'long'>(k: K) => ({
    get: (d: ClothDoc) => d.wear[slot][k],
    set: (d: ClothDoc, v: ClothDoc['wear'][Slot][K]) => {
      d.wear[slot][k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="挑一套" persistKey="cloth-folds:outfits">
        <TemplateGallery
          aria-label="整套"
          templates={OUTFIT_ITEMS}
          activeId={figure ? active : null}
          confirm={false}
          tagOrder={['現代', '奇幻', '和風']}
          onApply={(t) => applyOutfit(t.data)}
        />
      </Section>
      <Section title="自己搭" fixed>
        <Segmented<Slot>
          aria-label="改哪裡"
          fullWidth
          value={slot}
          onValueChange={(v) => patchView({ slot: v })}
          options={SLOT_IDS.map((value) => ({ value, label: SLOT_LABEL[value] }))}
        />
        <ImageChoice
          label={SLOT_LABEL[slot]}
          value={worn.garment || 'none'}
          options={[
            { value: 'none', label: '沒有' },
            ...GARMENTS.filter((v) => v.slot === slot).map((v) => ({
              value: v.id,
              label: v.name,
              image: thumbUrl('wear', v.id),
            })),
          ]}
          onChange={(id) =>
            tool.edit((d) => {
              const old = d.wear[slot];
              d.mode = 'figure';
              d.wear[slot] = {
                ...wornOf(slot, id === 'none' ? '' : id),
                color: old.color,
                trim: old.trim,
              };
            })
          }
        />
        {g && (
          <>
            <F.Pick
              label="布料"
              hint={FABRIC_HINT[worn.fabric]}
              options={FABRIC_OPTIONS}
              testId="fabric"
              {...bind('fabric')}
            />
            <F.Slide
              label="鬆緊"
              hint="越鬆，多出來的布越多，褶子越多。"
              min={85}
              max={150}
              step={5}
              unit="%"
              {...bind('loose')}
            />
            <F.Slide label="長短" min={50} max={150} step={5} unit="%" {...bind('long')} />
            <F.Color label="顏色" {...bind('color')} />
            {(trimmed || belted) && (
              <F.Color label="滾邊、領子、腰帶的顏色" {...bind('trim')} />
            )}
          </>
        )}
        {both && (
          <F.Switch label="上衣紮進去" hint="關掉就蓋在裙子、褲子外面。" {...F.on('tuck')} />
        )}
      </Section>
      <Section title="體型" persistKey="cloth-folds:body" defaultOpen={false}>
        <BodyChips />
      </Section>
      <Section title="布的粗細" persistKey="cloth-folds:quality" defaultOpen={false}>
        <F.Seg
          label="格子"
          hint="越細皺褶越細緻，但是算得比較慢。手機覺得慢時用「粗」。"
          options={QUALITIES.map((value) => ({ value, label: QUALITY_LABEL[value] }))}
          {...F.on('quality')}
        />
      </Section>
    </div>
  );
}
function BodyChips() {
  const body = tool.use((d) => figureOfDoc(d).body);
  return (
    <Chips
      aria-label="體型"
      size="md"
      items={BODIES.map((b) => ({ value: b.id, label: b.name }))}
      value={bodyId(body)}
      onPick={(id) => {
        const next = BODIES.find((b) => b.id === id)!.body;
        tool.edit((d) => {
          figureOfDoc(d).body = { ...next };
        });
        requestAnimationFrame(() => frame());
      }}
    />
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
  const things = (e.things ?? []).map((v) => SCENERY_LABEL[v.kind]);
  const all = [e.name, e.en, CATEGORY_LABEL[e.cat], ...held, ...things].join(' ').toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((v) => all.includes(v));
};
function PosesTab() {
  const pose = tool.use((d) => (d.mode === 'figure' ? figureOfDoc(d).pose : ''));
  const follow = useView((s) => s.data.follow);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          icon={<Dices />}
          onClick={() => {
            const list = ALONE.filter((p) => p.id !== pose && p.cat !== 'half');
            applyPose(list[Math.floor(Math.random() * list.length)]!);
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
        templates={POSE_ITEMS}
        activeId={pose || null}
        confirm={false}
        defaultTag={CATEGORY_LABEL.stand}
        wrapFilter
        tagOrder={TAGS}
        search={{
          label: '找姿勢',
          placeholder: '找姿勢：劍、跪、跑、椅子…',
          match: finds,
          empty: '這一類裡找不到。換成「全部」再找一次。',
        }}
        onApply={(t) => applyPose(t.data)}
      />
      <p className="m-0 text-sm text-muted">
        想自己擺姿勢：在「人物姿勢參考」擺好，到「匯出」的「提示詞」按「穿上衣服看皺褶」送過來。
      </p>
    </div>
  );
}

/* ---------- 練習 ---------- */

const items = (group: Scene['group']) =>
  SCENES.filter((s) => s.group === group).map((s) => ({
    value: s.id,
    label: s.name,
    image: thumbUrl('scene', s.id),
  }));
function ScenesTab() {
  const on = tool.use((d) => d.mode === 'scene');
  const scene = tool.use((d) => d.scene);
  const s = sceneOf(scene.id)!;
  const bind = <K extends 'fabric' | 'color' | 'size'>(k: K) => ({
    get: (d: ClothDoc) => d.scene[k],
    set: (d: ClothDoc, v: ClothDoc['scene'][K]) => {
      d.scene[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="七種基本的褶子"
        fixed
        description="先看布被什麼拉住、往哪裡掉，再看褶子從哪裡長出來。"
      >
        <ImageChoice
          label="基本的褶子"
          value={on ? scene.id : ''}
          options={items('fold')}
          onChange={applyScene}
        />
      </Section>
      <Section title="蓋著、掛著的布" fixed>
        <ImageChoice
          label="蓋著、掛著的布"
          value={on ? scene.id : ''}
          options={items('thing')}
          onChange={applyScene}
        />
      </Section>
      {on && (
        <Section title={s.name} fixed description={s.about}>
          <F.Pick
            label="布料"
            hint={FABRIC_HINT[scene.fabric]}
            options={FABRIC_OPTIONS}
            {...bind('fabric')}
          />
          <F.Slide label="布多大" min={70} max={130} step={5} unit="%" {...bind('size')} />
          <F.Color label="顏色" {...bind('color')} />
        </Section>
      )}
    </div>
  );
}

/* ---------- 風和動作 ---------- */

function MoveTab() {
  const wind = tool.use((d) => d.wind.power);
  const scene = tool.use((d) => d.mode === 'scene');
  const playing = playingBox.use();
  const bind = (k: keyof ClothDoc['wind']) => ({
    get: (d: ClothDoc) => d.wind[k],
    set: (d: ClothDoc, v: number) => {
      d.wind[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="風" fixed>
        <F.Slide
          label="風有多強"
          hint="0 是沒有風。"
          min={0}
          max={100}
          unit="%"
          {...bind('power')}
        />
        {wind > 0 && (
          <>
            <F.Slide
              label="從哪裡吹來"
              hint="0 是從正面，90 是從他的左邊，180 是從背後。"
              min={-180}
              max={180}
              step={5}
              unit="°"
              {...bind('from')}
            />
            <F.Slide
              label="往上吹"
              hint="像站在通風口上。"
              min={-60}
              max={90}
              step={5}
              unit="°"
              {...bind('up')}
            />
            <F.Slide label="忽強忽弱" min={0} max={100} unit="%" {...bind('gust')} />
          </>
        )}
      </Section>
      {!scene && (
        <Section title="動作" fixed description="身體動了，裙襬、披風、袖子才會甩起來。">
          <F.Seg
            label="做什麼"
            columns={4}
            options={MOTIONS.map((value) => ({ value, label: MOTION_LABEL[value] }))}
            {...F.on('motion')}
          />
        </Section>
      )}
      <Section
        title="停在這一刻"
        fixed
        description="飄到好看的時候按暫停，再到「匯出」存圖；預覽上面的按鈕也可以按。"
      >
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setPlaying(!playing)}>{playing ? '暫停' : '繼續'}</Button>
          <Button onClick={again}>重新穿一次</Button>
        </div>
      </Section>
    </div>
  );
}

/* ---------- 畫面 ---------- */

function LookTab() {
  const { look, crop } = useView((s) => s.data);
  const scene = tool.use((d) => d.mode === 'scene');
  const lines = tool.use((d) => d.lines);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="看得清楚一點" fixed>
        {!scene && (
          <F.Switch label="看得到人偶" hint="關掉就只剩衣服。" {...F.on('body')} />
        )}
        <F.Slide
          label="凹處變暗"
          hint="褶子越深的地方越暗。"
          min={0}
          max={100}
          unit="%"
          {...F.on('deep')}
        />
        <F.Slide
          label="明暗分幾階"
          hint="「明暗分階」用的。"
          min={2}
          max={5}
          {...F.on('steps')}
        />
        <F.Switch label="立體的圖也畫線" {...F.on('lines')} />
        <F.Slide
          label="皺褶線的多寡"
          hint="線稿也照這個；0 是只畫外框。"
          min={0}
          max={100}
          unit="%"
          {...F.on('folds')}
        />
        <F.Slide label="線的粗細" min={40} max={300} step={5} unit="%" {...F.on('lineWidth')} />
        {lines && <F.Color label="線的顏色" {...F.on('ink')} />}
      </Section>
      <Section title="光" persistKey="cloth-folds:light">
        <F.Slide label="光從哪裡來" min={0} max={360} step={5} unit="°" {...F.on('sun')} />
        <F.Slide label="光的高度" min={5} max={90} unit="°" {...F.on('sunHeight')} />
        <F.Slide label="光的強弱" min={20} max={200} unit="%" {...F.on('sunPower')} />
        <F.Switch label="影子" {...F.on('shadow')} />
        <F.Switch label="地上的格線" hint="一格 50 公分。" {...F.on('grid')} />
      </Section>
      <Section title="鏡頭" persistKey="cloth-folds:camera">
        {!scene && (
          <Field label="看多大範圍">
            <Segmented<Crop>
              fullWidth
              value={crop}
              onValueChange={(v) => frame({ crop: v })}
              onReselect={() => frame({ crop })}
              options={CROPS.map((value) => ({ value, label: CROP_LABEL[value] }))}
            />
          </Field>
        )}
        <Field label="透視" hint="大的像廣角鏡，近的地方會變大；小的比較平。">
          <Slider
            min={8}
            max={85}
            unit="°"
            value={Math.round(look?.fov ?? FOV)}
            onChange={(fov) => frame({ fov })}
          />
        </Field>
      </Section>
      <Section title="顏色" persistKey="cloth-folds:color" defaultOpen={false}>
        {!scene && (
          <F.Color
            label="人偶"
            get={(d) => figureOfDoc(d).color}
            set={(d, v) => {
              figureOfDoc(d).color = v;
            }}
          />
        )}
        <F.Color label="底色" {...F.on('background')} />
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試與拍縮圖用 */
    __cloth?: unknown;
  }
}
const SHORTCUTS = [
  {
    keys: 'space',
    label: '暫停／繼續',
    group: '預覽',
    handler: () => setPlaying(!playingBox.get()),
  },
];
/** 別的工具送來的姿勢 */
function receive(text: string): string | null {
  const p = parsePacket(text);
  if (!p) return null;
  const { figures, things, yaw, pitch } = p.staged;
  tool.edit((d) => {
    d.mode = 'figure';
    d.figures = [{ ...figures[0]!, x: 0, z: 0 }];
    d.things = figures.length > 1 ? [] : things;
  });
  patchView({ who: p.who });
  requestAnimationFrame(() => frame({ yaw, pitch, crop: 'full' }));
  return '收到姿勢了';
}

export function App() {
  const tab = useView((s) => s.data.tab);
  useEffect(() => {
    window.__cloth = {
      doc: tool.now,
      edit: tool.edit,
      stage: getStage,
      outfits: OUTFITS,
      garments: GARMENTS,
      scenes: SCENES.map((s) => s.id),
      outfit: (id: string) => applyOutfit(OUTFITS.find((o) => o.id === id)!),
      pose: (id: string) => applyPose(POSES.find((p) => p.id === id)!),
      scene: applyScene,
      settled,
      phase: phaseBox.get,
      ready: () => !!stageBox.get(),
      view: viewNow,
      patchView,
      frame,
    };
    return () => {
      window.__cloth = undefined;
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      shortcuts={SHORTCUTS}
      onReset={() => {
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
            { value: 'wear', label: '衣服', content: <WearTab /> },
            { value: 'poses', label: '姿勢', content: <PosesTab /> },
            { value: 'scenes', label: '練習', content: <ScenesTab /> },
            { value: 'move', label: '風和動作', content: <MoveTab /> },
            { value: 'look', label: '畫面', content: <LookTab /> },
            { value: 'output', label: '匯出', content: <ExportArea /> },
          ]}
        />
      }
      preview={
        <>
          <HandoffInbox
            tool={CLOTH_FOLDS_ID}
            ask="人偶會換成送來的姿勢（可以復原）。"
            onReceive={receive}
          />
          <Preview />
        </>
      }
    />
  );
}
