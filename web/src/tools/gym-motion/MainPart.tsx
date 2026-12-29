/** 健身與運動動作：680 個會動的立體動作，看用到哪些肌肉、哪裡容易做錯，存成畫圖的參考。規格：docs/refactor/specs/gym-motion.md */
import { CalendarPlus, Dices, NotebookPen } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { FOV } from '@/core/doll/stage';
import {
  Button,
  Chips,
  Field,
  Notice,
  Section,
  Segmented,
  Select,
  Slider,
  Tabs,
  TemplateGallery,
  type TemplateItem,
  Toggle,
  useToast,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import {
  applyClip,
  applyMistake,
  faceBest,
  frame,
  isReady,
  kitNow,
  momentNow,
  setMirror,
} from './actions';
import { CLIPS, type Clip, finds, GROUP_LABEL, GROUPS, MUSCLES, REGIONS, TOOLS } from './catalog';
import { ExportArea } from './ExportArea';
import { exportModel } from './exporting';
import { needsOf, stepsOf } from './howto';
import { SEXES } from './library';
import { addToPlan, logSet } from './link';
import { clipNow, type GymDoc, LEGS, mistakeNow, SHADES, shotAt, tool } from './model';
import { Preview } from './Preview';
import { amountOf, PHASE_LABEL, PHASES, type Phase, picksFor, suits } from './routine';
import { getStage, patchView, playerBox, type TabId, useView, viewNow } from './session';
import { S, SEX_LABEL } from './strings';
import { thumbUrl } from './thumbs';

const F = createDocFields(tool);

/* ---------- 動作 ---------- */

const ITEMS: TemplateItem<Clip>[] = CLIPS.map((c) => ({
  id: c.id,
  name: c.name,
  description: `${c.en}。${c.muscles
    .slice(0, 3)
    .map(([i]) => MUSCLES[i])
    .join('、')}。`,
  tags: [GROUP_LABEL[c.group]],
  thumbnail: thumbUrl(c.id),
  data: c,
}));
const anyOf = (label: string, list: readonly string[]) => [
  { value: '-1', label },
  ...list.map((name, i) => ({ value: String(i), label: name })),
];
/** 把現在的動作送到「訓練表與紀錄」 */
function PlanButtons({ id, name }: { id: string; name: string }) {
  const toast = useToast();
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        icon={<CalendarPlus />}
        onClick={async () => {
          const day = await addToPlan(id);
          toast(
            day
              ? { title: `${name}加到「${day}」了`, tone: 'success' }
              : { title: '這一天已經排滿了，先到「訓練表與紀錄」拿掉一個。', tone: 'warning' },
          );
        }}
      >
        加到訓練表
      </Button>
      <Button icon={<NotebookPen />} onClick={() => void logSet(id)}>
        記一組
      </Button>
    </div>
  );
}
function ClipsTab() {
  const clip = tool.use(clipNow);
  const { follow, auto, muscle, gear, phase } = useView((s) => s.data);
  const list = useMemo(() => {
    const some = ITEMS.filter(
      ({ data }) => suits(data, phase, muscle) && (gear < 0 || data.tools.includes(gear)),
    );
    if (phase === 'all' || phase === 'train') return some;
    /* 暖身、伸展：最對得上這塊肌肉的排前面，說明寫做多少 */
    const order = muscle < 0 ? [] : picksFor(phase, muscle).map((c) => c.id);
    return some
      .map((t) => ({ ...t, description: `${amountOf(t.data, phase)}。${t.description}` }))
      .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  }, [muscle, gear, phase]);
  const narrowed = muscle >= 0 || gear >= 0 || phase !== 'all';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={clip.name} fixed description={clip.en}>
        <p className="m-0 text-sm" data-testid="gym-amount">
          {amountOf(clip, phase)}。
        </p>
        <PlanButtons id={clip.id} name={clip.name} />
        <F.Slide label="播放速度" min={20} max={200} step={10} unit="%" {...F.on('speed')} />
      </Section>
      <Field label="什麼時候做">
        <Segmented<Phase>
          value={phase}
          onValueChange={(v) => patchView({ phase: v })}
          options={PHASES.map((value) => ({ value, label: PHASE_LABEL[value] }))}
          fullWidth
        />
      </Field>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="練哪裡" className="min-w-36 flex-1">
          <Select
            value={String(muscle)}
            onValueChange={(v) => patchView({ muscle: Number(v) })}
            options={anyOf('全部的肌肉', MUSCLES)}
          />
        </Field>
        <Field label="用什麼器材" className="min-w-36 flex-1">
          <Select
            value={String(gear)}
            onValueChange={(v) => patchView({ gear: Number(v) })}
            options={anyOf('全部的器材', TOOLS)}
          />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button
          icon={<Dices />}
          disabled={!list.length}
          onClick={() => {
            const rest = list.filter((t) => t.id !== clip.id);
            const pick = rest[Math.floor(Math.random() * rest.length)];
            if (pick) applyClip(pick.id);
          }}
        >
          隨便挑一個
        </Button>
        {narrowed && (
          <Button variant="ghost" onClick={() => patchView({ muscle: -1, gear: -1, phase: 'all' })}>
            清掉篩選
          </Button>
        )}
        <Field label="換動作時馬上播放" layout="inline">
          <Toggle checked={auto} onCheckedChange={(v) => patchView({ auto: v })} />
        </Field>
        <Field label="換動作時轉到最清楚的角度" layout="inline">
          <Toggle checked={follow} onCheckedChange={(v) => patchView({ follow: v })} />
        </Field>
      </div>
      <p className="m-0 text-sm text-muted" data-testid="gym-count">
        {narrowed ? `符合的有 ${list.length} 個動作。` : `一共 ${CLIPS.length} 個動作。`}
      </p>
      {list.length ? (
        <TemplateGallery
          key={narrowed ? phase : 'none'}
          aria-label="動作"
          templates={list}
          activeId={clip.id}
          confirm={false}
          size="sm"
          defaultTag={narrowed ? undefined : GROUP_LABEL[clip.group]}
          wrapFilter
          tagOrder={GROUPS.map((g) => GROUP_LABEL[g])}
          search={{
            label: '找動作',
            placeholder: '找動作：深蹲、啞鈴、squat、胸肌…',
            match: (t, q) => finds(t.data, q),
            empty: '這一類裡找不到。換成「全部」再找一次。',
          }}
          onApply={(t) => applyClip(t.data.id)}
        />
      ) : (
        <Notice>沒有同時符合的動作，換一種器材或肌肉。</Notice>
      )}
    </div>
  );
}

/* ---------- 做法與錯誤 ---------- */

function StudyTab() {
  const d = tool.use((v) => v);
  const clip = clipNow(d);
  const mistake = mistakeNow(d);
  const phase = useView((s) => s.data.phase);
  const needs = needsOf(clip);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`怎麼做：${clip.name}`} fixed>
        <ol
          className="m-0 flex list-decimal flex-col gap-1.5 pl-5 text-sm leading-relaxed"
          data-testid="gym-steps"
        >
          {stepsOf(clip).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted">要準備</dt>
          <dd className="m-0" data-testid="gym-needs">
            {needs.length ? needs.join('、') : '什麼都不用，空出一塊地方就好'}
          </dd>
          <dt className="text-muted">做多少</dt>
          <dd className="m-0">{amountOf(clip, phase)}</dd>
        </dl>
        <PlanButtons id={clip.id} name={clip.name} />
      </Section>
      <Section title="用到的肌肉" fixed description="越紅的越用力，100% 是最用力。按一塊只看它。">
        <ul className="m-0 flex list-none flex-col gap-1 p-0" data-testid="gym-muscles">
          {clip.muscles.map(([i, share]) => {
            const on = d.paint === 'one' && d.muscle === i;
            const pct = Math.round(share * 100);
            return (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    tool.edit((x) => {
                      x.paint = on ? 'all' : 'one';
                      x.muscle = i;
                      x.mistake = '';
                    })
                  }
                  className={`flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-md border px-2 py-1.5 text-left text-sm ${
                    on ? 'border-accent bg-accent-soft' : 'border-transparent hover:bg-surface-2'
                  }`}
                >
                  <span className="w-20 shrink-0">{MUSCLES[i]}</span>
                  <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${pct}%`, background: d.colors.muscle }}
                    />
                  </span>
                  <span className="w-10 shrink-0 text-right tabular-nums">{pct}%</span>
                </button>
              </li>
            );
          })}
        </ul>
        <F.Seg
          label="身體上的顏色"
          {...F.on('paint')}
          options={[
            { value: 'all', label: '用到的都上色' },
            { value: 'one', label: '只看一塊' },
            { value: 'none', label: '不上色' },
          ]}
        />
      </Section>
      <Section
        title="常見的錯誤"
        fixed
        description="按一個，畫面會轉到看得清楚的角度；在預覽下面切換「正確」和「錯誤」比較。"
      >
        <Chips
          aria-label="常見的錯誤"
          size="md"
          items={[
            { value: '', label: '不看錯誤' },
            ...clip.mistakes.map((m) => ({
              value: m.id,
              label: m.name,
              title: `看${REGIONS[m.region]}`,
            })),
          ]}
          value={d.mistake}
          onPick={applyMistake}
        />
        {mistake && (
          <F.Switch
            label={`標出${REGIONS[mistake.region]}`}
            hint="錯誤是紅色，正確是綠色。關掉就照常畫肌肉的顏色。"
            {...F.on('mark')}
          />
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
  const mirror = tool.use((d) => d.mirror);
  const lines = tool.use((d) => d.lines || d.shade === 'paper');
  const backdrop = tool.use((d) => d.backdrop);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="人與器材" fixed>
        <F.Seg
          label="身體"
          {...F.on('sex')}
          options={SEXES.map((value) => ({ value, label: SEX_LABEL[value] }))}
        />
        <F.Slide
          label="腿的粗細"
          hint="100% 是原本的樣子。調到最細，就是每次都跳過練腿的人。"
          min={LEGS[0]}
          max={LEGS[1]}
          step={5}
          unit="%"
          {...F.on('legs')}
        />
        <F.Seg<GymDoc['gear']>
          label="器材"
          {...F.on('gear')}
          options={[
            { value: 'all', label: '全部' },
            { value: 'held', label: '手上的' },
            { value: 'none', label: '不畫' },
          ]}
        />
        <Field label="左右相反" hint="單手、單腳的動作換另一邊。" layout="inline">
          <Toggle checked={mirror} onCheckedChange={setMirror} />
        </Field>
      </Section>
      <Section title="顏色" fixed>
        <F.Color
          label="身體的顏色"
          get={(d) => d.colors.body}
          set={(d, c) => {
            d.colors.body = c;
          }}
        />
        <F.Color
          label="肌肉的顏色"
          get={(d) => d.colors.muscle}
          set={(d, c) => {
            d.colors.muscle = c;
          }}
        />
      </Section>
      <Section title="畫法" fixed>
        <F.Seg
          label="明暗"
          {...F.on('shade')}
          options={SHADES.map((value) => ({ value, label: SHADE_LABEL[value] }))}
        />
        <F.Switch label="立體的圖也畫線" {...F.on('lines')} />
        <F.Slide label="線的粗細" min={40} max={300} step={5} unit="%" {...F.on('lineWidth')} />
        <F.Slide
          label="肌肉線條的多寡"
          hint="線稿也照這個；0 是只畫外框。"
          min={0}
          max={100}
          unit="%"
          {...F.on('folds')}
        />
        {lines && <F.Color label="線的顏色" {...F.on('ink')} />}
      </Section>
      <Section title="光" persistKey="gym-motion:light">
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
        <F.Switch label="影子" {...F.on('shadow')} />
      </Section>
      <Section title="鏡頭與底色" persistKey="gym-motion:camera">
        <Field label="透視" hint="大的像站得很近拍，近的地方會變大；小的比較平。">
          <Slider
            min={6}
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
    __gym?: unknown;
  }
}
const SHORTCUTS = [
  { keys: 'space', label: '播放／暫停', group: '預覽', handler: () => playerBox.get()?.toggle() },
];

export function App() {
  const tab = useView((s) => s.data.tab);
  useEffect(() => {
    window.__gym = {
      doc: tool.now,
      edit: tool.edit,
      stage: getStage,
      clips: CLIPS,
      clip: applyClip,
      mistake: applyMistake,
      kit: () => kitNow(tool.now()),
      shotAt,
      ready: () => !!getStage() && isReady(tool.now()),
      moment: momentNow,
      player: playerBox.get,
      view: viewNow,
      patchView,
      frame,
      exportModel,
    };
    return () => {
      window.__gym = undefined;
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
        requestAnimationFrame(faceBest);
      }}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(t) => patchView({ tab: t })}
          items={[
            { value: 'clips', label: '動作', content: <ClipsTab /> },
            { value: 'study', label: '做法與錯誤', content: <StudyTab /> },
            { value: 'look', label: '畫面', content: <LookTab /> },
            { value: 'output', label: '匯出', content: <ExportArea /> },
          ]}
        />
      }
      preview={<Preview />}
    />
  );
}
