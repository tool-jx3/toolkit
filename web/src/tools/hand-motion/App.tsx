/** 手部動作參考：選動作、停在任何一格、轉角度、自己彎手指，存成畫手用的參考圖。規格：docs/refactor/specs/hand-motion.md */
import { Dices, RotateCcw } from 'lucide-react';
import { useEffect } from 'react';
import { FOV } from '@/core/doll/stage';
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
import { applyClip, bestTurn, frame, isReady, momentNow, resetHand, setLead } from './actions';
import { CLIPS, type Clip, GROUP_NAMES, GROUPS, swapsOf } from './clips';
import { ExportArea } from './ExportArea';
import { clipNow, type HandDoc, isTweaked, SHADES, SKINS, shotAt, tool, WRIST } from './model';
import { Preview } from './Preview';
import { type FamilyId, type PropId, propName } from './props';
import { offsetsOf } from './reach';
import { type Bend, FINGERS, STRAIGHT } from './rig';
import { getStage, patchView, playerBox, type TabId, useView, viewNow } from './session';
import { FAMILY_LABEL, FINGER_LABEL, S, TYPE_LABEL } from './strings';
import { thumbUrl } from './thumbs';

const F = createDocFields(tool);

/* ---------- 動作 ---------- */

const ITEMS: TemplateItem<Clip>[] = CLIPS.map((c) => ({
  id: c.id,
  name: c.name,
  description: c.note,
  tags: [GROUP_NAMES[c.group]],
  thumbnail: thumbUrl(c.id),
  data: c,
}));
const finds = (t: TemplateItem<Clip>, q: string) => {
  const c = t.data;
  const things = c.families.flatMap((f) => swapsOf(f).map(propName));
  const all = [c.name, c.en, c.note, GROUP_NAMES[c.group], ...things].join(' ').toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((v) => all.includes(v));
};
function ClipsTab() {
  const clip = tool.use(clipNow);
  const follow = useView((s) => s.data.follow);
  const auto = useView((s) => s.data.auto);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={clip.name} fixed description={clip.note}>
        <Field label="分解動作" hint="按一下跳到那一刻。">
          <Chips
            aria-label="分解動作"
            items={clip.beats.map((t, i) => ({
              value: String(i),
              label: `${i + 1}`,
              title: `${t.toFixed(2)} 秒`,
            }))}
            onPick={(i) => playerBox.get()?.seek(clip.beats[Number(i)]!)}
          />
        </Field>
        <F.Slide label="播放速度" min={20} max={200} step={10} unit="%" {...F.on('speed')} />
      </Section>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button
          icon={<Dices />}
          onClick={() => {
            const list = CLIPS.filter((c) => c.id !== clip.id);
            applyClip(list[Math.floor(Math.random() * list.length)]!.id);
          }}
        >
          隨便挑一個
        </Button>
        <Field label="換動作時轉到最清楚的角度" layout="inline">
          <Toggle checked={follow} onCheckedChange={(v) => patchView({ follow: v })} />
        </Field>
        <Field label="換動作時馬上播放" layout="inline">
          <Toggle checked={auto} onCheckedChange={(v) => patchView({ auto: v })} />
        </Field>
      </div>
      <TemplateGallery
        aria-label="動作"
        templates={ITEMS}
        activeId={clip.id}
        confirm={false}
        size="sm"
        defaultTag={GROUP_NAMES.weapon}
        wrapFilter
        tagOrder={GROUPS.map((g) => GROUP_NAMES[g])}
        search={{
          label: '找動作',
          placeholder: '找動作：劍、指、繩子、結印…',
          match: finds,
          empty: '這一類裡找不到。換成「全部」再找一次。',
        }}
        onApply={(t) => applyClip(t.data.id)}
      />
    </div>
  );
}

/* ---------- 彎手指 ---------- */

const BENDS: readonly { key: keyof Bend; label: string; hint?: string }[] = [
  { key: 'root', label: '指根', hint: '往掌心彎是正的，往手背翹是負的。' },
  { key: 'mid', label: '中間那一節' },
  { key: 'tip', label: '指尖那一節' },
  { key: 'spread', label: '左右張開' },
  { key: 'roll', label: '轉向' },
];
function BendTab() {
  const two = tool.use((d) => d.second && clipNow(d).two);
  const picked = useView((s) => s.data.hand);
  const hand = two ? picked : 0;
  const finger = useView((s) => s.data.finger);
  const range = offsetsOf(finger);
  const changed = tool.use((d) => isTweaked(d.tweak[hand]));
  const fingerChanged = tool.use((d) =>
    Object.values(d.tweak[hand].fingers[finger]!).some(Boolean),
  );
  const wrist = (i: 0 | 1 | 2) => ({
    get: (d: HandDoc) => d.tweak[hand].wrist[i],
    set: (d: HandDoc, v: number) => {
      d.tweak[hand].wrist[i] = v;
    },
    min: -WRIST[i],
    max: WRIST[i],
    unit: '°',
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="哪一根手指"
        fixed
        description="也可以直接拖預覽上的藍點。調的是「比原本的動作多彎多少」，播放時整段都會跟著。"
      >
        {two && (
          <Field label="哪一隻手">
            <Segmented
              fullWidth
              value={String(hand)}
              onValueChange={(v) => patchView({ hand: v === '1' ? 1 : 0 })}
              options={[
                { value: '0', label: '主要的手' },
                { value: '1', label: '另一隻手' },
              ]}
            />
          </Field>
        )}
        <Chips
          aria-label="哪一根手指"
          size="md"
          items={[4, 0, 1, 2, 3].map((i) => ({
            value: String(i),
            label: FINGER_LABEL[FINGERS[i]!],
          }))}
          value={String(finger)}
          onPick={(v) => patchView({ finger: Number(v) })}
        />
        {BENDS.filter((b) => range[b.key][1] > 0).map(({ key, label, hint }) => (
          <F.Slide
            key={key}
            label={label}
            hint={hint}
            min={range[key][0]}
            max={range[key][1]}
            unit="°"
            get={(d) => d.tweak[hand].fingers[finger]![key]}
            set={(d, v) => {
              d.tweak[hand].fingers[finger]![key] = v;
            }}
          />
        ))}
        <Button
          size="sm"
          icon={<RotateCcw />}
          disabled={!fingerChanged}
          onClick={() =>
            tool.edit((d) => {
              d.tweak[hand].fingers[finger] = { ...STRAIGHT };
            })
          }
        >
          這根手指恢復原本的樣子
        </Button>
      </Section>
      <Section title="整隻手" fixed>
        <F.Slide
          label="收緊或放鬆"
          hint="往右是握緊，往左是張開。"
          min={-100}
          max={100}
          unit="%"
          get={(d) => d.tweak[hand].curl}
          set={(d, v) => {
            d.tweak[hand].curl = v;
          }}
        />
        <F.Slide label="手腕前後彎" hint="往掌心彎是正的。" {...wrist(0)} />
        <F.Slide label="手腕左右歪" hint="往小指歪是正的。" {...wrist(1)} />
        <F.Slide label="前臂扭轉" {...wrist(2)} />
        <Button size="sm" icon={<RotateCcw />} disabled={!changed} onClick={() => resetHand(hand)}>
          整隻手恢復原本的樣子
        </Button>
      </Section>
    </div>
  );
}

/* ---------- 手與道具 ---------- */

const SKIN_NAMES = ['很淺', '淺', '小麥', '深', '很深'] as const;
/** 膚色配的指甲：比皮膚亮一點、粉一點 */
const NAILS: Record<(typeof SKINS)[number], string> = {
  '#f2d3bd': '#f7dcd2',
  '#e6bfa2': '#f0cfc0',
  '#c9966f': '#deb49b',
  '#9a6a48': '#c39a80',
  '#6b452f': '#a27a66',
};
function HandTab() {
  const d = tool.use((v) => v);
  const clip = clipNow(d);
  const swaps = clip.families.filter((f) => swapsOf(f).length > 1);
  const held =
    clip.families.length > 0 || shotAt({ ...d, props: true }, clip.best).frame.props.length > 0;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="手" fixed>
        <F.Seg
          label="手的外形"
          {...F.on('type')}
          options={(['human', 'robot'] as const).map((value) => ({
            value,
            label: TYPE_LABEL[value],
          }))}
        />
        <Field label="哪一隻手">
          <Segmented<HandDoc['lead']>
            fullWidth
            value={d.lead}
            onValueChange={setLead}
            options={[
              { value: 'l', label: '左手' },
              { value: 'r', label: '右手' },
            ]}
          />
        </Field>
        {clip.two && <F.Switch label="畫出另一隻手" {...F.on('second')} />}
        <F.Slide label="胖瘦" min={-100} max={100} unit="%" {...F.on('plump')} />
      </Section>
      <Section title="手上的東西" fixed description={held ? undefined : '這個動作手上沒有東西。'}>
        {held && <F.Switch label="畫出手上的東西" hint="關掉就只剩手。" {...F.on('props')} />}
        {held &&
          d.props &&
          swaps.map((f: FamilyId) => (
            <F.Pick<PropId>
              key={f}
              label={FAMILY_LABEL[f]}
              options={swapsOf(f).map((value) => ({ value, label: propName(value) }))}
              get={(v) => v.swap[f] ?? swapsOf(f)[0]!}
              set={(v, to) => {
                if (to === swapsOf(f)[0]) delete v.swap[f];
                else v.swap[f] = to;
              }}
            />
          ))}
      </Section>
      <Section title="顏色" persistKey="hand-motion:color">
        {d.type === 'human' ? (
          <>
            <Field label="膚色">
              <Chips
                aria-label="膚色"
                items={SKINS.map((value, i) => ({ value, label: SKIN_NAMES[i]! }))}
                value={d.colors.skin}
                onPick={(v) =>
                  tool.edit((x) => {
                    x.colors.skin = v;
                    x.colors.nail = NAILS[v as keyof typeof NAILS];
                  })
                }
              />
            </Field>
            <F.Color
              label="皮膚的顏色"
              get={(v) => v.colors.skin}
              set={(v, c) => {
                v.colors.skin = c;
              }}
            />
            <F.Color
              label="指甲的顏色"
              get={(v) => v.colors.nail}
              set={(v, c) => {
                v.colors.nail = c;
              }}
            />
          </>
        ) : (
          (
            [
              ['shell', '外殼'],
              ['joint', '關節'],
              ['accent', '點綴'],
            ] as const
          ).map(([k, label]) => (
            <F.Color
              key={k}
              label={label}
              get={(v) => v.colors[k]}
              set={(v, c) => {
                v.colors[k] = c;
              }}
            />
          ))
        )}
      </Section>
    </div>
  );
}

/* ---------- 畫面 ---------- */

const SHADE_LABEL: Record<(typeof SHADES)[number], string> = {
  clay: '柔和',
  flat: '亮暗兩塊',
  paper: '只有線',
};
function LookTab() {
  const look = useView((s) => s.data.look);
  const lines = tool.use((d) => d.lines || d.shade === 'paper');
  const human = tool.use((d) => d.type === 'human');
  const backdrop = tool.use((d) => d.backdrop);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="畫法" fixed>
        <F.Seg
          label="明暗"
          {...F.on('shade')}
          options={SHADES.map((value) => ({ value, label: SHADE_LABEL[value] }))}
        />
        <F.Switch label="立體的圖也畫線" {...F.on('lines')} />
        <F.Slide label="線的粗細" min={40} max={300} step={5} unit="%" {...F.on('lineWidth')} />
        {human && (
          <F.Slide
            label="皺褶線的多寡"
            hint="線稿也照這個；0 是只畫外框和指甲。"
            min={0}
            max={100}
            unit="%"
            {...F.on('folds')}
          />
        )}
        {lines && <F.Color label="線的顏色" {...F.on('ink')} />}
      </Section>
      <Section title="光" persistKey="hand-motion:light">
        <F.Slide
          label="光從哪裡來"
          hint="0 是從鏡頭這邊，負的是從左邊，正的是從右邊。轉鏡頭時光會跟著。"
          min={-180}
          max={180}
          step={5}
          unit="°"
          {...F.on('sun')}
        />
        <F.Slide label="光的高度" min={-30} max={90} unit="°" {...F.on('sunHeight')} />
        <F.Slide label="光的強弱" min={20} max={200} unit="%" {...F.on('sunPower')} />
        <F.Switch label="手指投下的影子" {...F.on('shadow')} />
      </Section>
      <Section title="鏡頭與底色" persistKey="hand-motion:camera">
        <Field label="透視" hint="大的像把手伸到鏡頭前，近的地方會變大；小的比較平。">
          <Slider
            min={8}
            max={85}
            unit="°"
            value={Math.round(look?.fov ?? FOV)}
            onChange={(fov) => frame({ fov })}
          />
        </Field>
        <F.Switch label="有底色" hint="關掉就是透明的。" {...F.on('backdrop')} />
        {backdrop && <F.Color label="底色" {...F.on('background')} />}
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試與拍縮圖用 */
    __hand?: unknown;
  }
}
const SHORTCUTS = [
  { keys: 'space', label: '播放／暫停', group: '預覽', handler: () => playerBox.get()?.toggle() },
];

export function App() {
  const tab = useView((s) => s.data.tab);
  useEffect(() => {
    window.__hand = {
      doc: tool.now,
      edit: tool.edit,
      stage: getStage,
      clips: CLIPS,
      clip: applyClip,
      shotAt,
      bestTurn,
      ready: () => !!getStage() && isReady(tool.now()),
      moment: momentNow,
      player: playerBox.get,
      view: viewNow,
      patchView,
      frame,
    };
    return () => {
      window.__hand = undefined;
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
        requestAnimationFrame(() => frame(bestTurn(tool.now())));
      }}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(t) => patchView({ tab: t })}
          items={[
            { value: 'clips', label: '動作', content: <ClipsTab /> },
            { value: 'bend', label: '彎手指', content: <BendTab /> },
            { value: 'hand', label: '手與道具', content: <HandTab /> },
            { value: 'look', label: '畫面', content: <LookTab /> },
            { value: 'output', label: '匯出', content: <ExportArea /> },
          ]}
        />
      }
      preview={<Preview />}
    />
  );
}
