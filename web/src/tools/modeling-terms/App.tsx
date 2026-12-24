/** 3D 建模用語圖解：看會動的示範認識用語，組成給 AI 的指令。規格：docs/refactor/specs/modeling-terms.md */
import { useEffect, useMemo, useState } from 'react';
import {
  ExportPanel,
  type ExportSettings,
  Section,
  Tabs,
  TemplateGallery,
  type TemplateItem,
  useWebpSupport,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { exportModel, exportShot, isMoving, sizeOf } from './exporting';
import {
  MAX_STEPS,
  MOVES,
  type ModelDoc,
  NAMINGS,
  ORIGINS,
  type Rules,
  type Step,
  type StepText,
  stepFrom,
  stepsOf,
  tool,
  UNITS,
  UPS,
} from './model';
import { AppField, Preview } from './Preview';
import { QuizTab } from './QuizTab';
import { RECIPES, type Recipe } from './recipes';
import {
  clockNow,
  followHash,
  getStage,
  openTerm,
  patchView,
  type TabId,
  useView,
  viewNow,
} from './session';
import {
  MOVE_LABEL,
  NAMING_LABEL,
  ORIGIN_LABEL,
  PART_LABEL,
  S,
  UNIT_LABEL,
  UP_LABEL,
} from './strings';
import { TermList, Thumb } from './TermList';
import { TERMS, termOf } from './terms';

const F = createDocFields(tool);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));

/* ---------- 步驟 ---------- */

const TEMPLATES: TemplateItem<Recipe>[] = RECIPES.map((r) => ({
  id: r.id,
  name: r.name,
  description: `${r.description}${r.lines.length} 步。`,
  thumbnail: <Thumb term={termOf(r.cover) ?? TERMS[0]} className="size-full" />,
  data: r,
}));
const workOf = (s: readonly Step[]) => JSON.stringify(s.map(({ id: _, ...x }) => x));
const SAMPLE_WORK = new Set(RECIPES.map((r) => workOf(stepsOf(r))));

function PlanTab() {
  const steps = tool.use((d) => d.steps);
  const term = useView((s) => s.data.term);
  const [picked, setPicked] = useState<string | null>(null);
  const i = pickedIndex(steps, picked);
  const step = steps[i];
  const bind = (k: StepText) => ({
    get: (d: ModelDoc) => (d.steps[i] ?? step)[k],
    set: (d: ModelDoc, v: string) => {
      const s = d.steps[i];
      if (s) s[k] = v;
    },
  });
  const pick = (id: string) => {
    setPicked(id);
    const s = tool.now().steps.find((x) => x.id === id);
    if (s) openTerm(s.term);
  };
  const now = termOf(term) ?? TERMS[0];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="現成的步驟" persistKey="modeling-terms:recipes">
        <TemplateGallery
          aria-label="現成的步驟"
          size="sm"
          templates={TEMPLATES}
          confirm={
            steps.length && !SAMPLE_WORK.has(workOf(steps))
              ? '會換掉現在的目標和步驟（可以復原）。'
              : false
          }
          onApply={({ data }) => {
            const next = stepsOf(data);
            tool.edit((d) => {
              d.goal = data.goal;
              d.steps = next;
            });
            pick(next[0].id);
          }}
        />
      </Section>
      <Section title="目標" fixed>
        <F.Text
          label="要做什麼"
          placeholder="跑團用的木寶箱，蓋子可以打開。寬 80、深 50、高 55 公分。"
          rows={3}
          maxLength={600}
          {...F.on('goal')}
        />
        <AppField />
      </Section>
      <Section title={`步驟（${steps.length}）`} fixed>
        <PickList<Step>
          aria-label="步驟"
          items={steps}
          selectedId={step?.id ?? null}
          onSelect={pick}
          onItems={(fn) => tool.edit((d) => fn(d.steps))}
          create={() => stepFrom(tool.now(), now)}
          name={(s, n) => `${n + 1}. ${termOf(s.term)?.zh ?? s.term}`}
          meta={(s) => termOf(s.term)?.en}
          max={MAX_STEPS}
          addLabel={`加「${now.zh}」`}
          removeLabel="拿掉選取的"
          empty="還沒有步驟。套用現成的，或在「用語」找到想用的，按「加進步驟」。"
        />
      </Section>
      {step && (
        <Section title={`第 ${i + 1} 步：${termOf(step.term)?.zh}`} fixed>
          {(['on', 'how', 'num', 'done'] as const).map((k) => (
            <F.Text
              key={`${step.id}-${k}`}
              label={PART_LABEL[k]}
              rows={2}
              maxLength={k === 'how' ? 600 : k === 'on' ? 300 : 400}
              {...bind(k)}
            />
          ))}
        </Section>
      )}
    </div>
  );
}

/* ---------- 規則 ---------- */

const rule = <K extends keyof Rules>(k: K) => ({
  get: (d: ModelDoc): Rules[K] => d.rules[k],
  set: (d: ModelDoc, v: Rules[K]) => {
    d.rules[k] = v;
  },
});
function RulesTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="單位與方向" fixed>
        <AppField />
        <F.Seg
          label="尺寸的單位"
          hint="3D 列印選公釐。"
          {...rule('unit')}
          options={opts(UNITS, UNIT_LABEL)}
        />
        <F.Seg label="哪一軸朝上" {...rule('up')} options={opts(UPS, UP_LABEL)} />
        <F.Seg label="原點放哪裡" {...rule('origin')} options={opts(ORIGINS, ORIGIN_LABEL)} />
        <F.Seg label="物件名稱" {...rule('naming')} options={opts(NAMINGS, NAMING_LABEL)} />
      </Section>
      <Section title="怎麼做" fixed>
        <F.Switch label="零件分開做" {...rule('parts')} />
        <F.Switch label="不要自己加東西" {...rule('only')} />
        <F.Switch label="每做完一步先停下來" {...rule('pause')} />
        <F.Switch label="做完回報尺寸和面數" {...rule('report')} />
        <F.Text
          label="其他規則"
          hint="一行一條。"
          placeholder="顏色只用我給的色碼。"
          rows={4}
          maxLength={1000}
          {...rule('extra')}
        />
      </Section>
    </div>
  );
}

/* ---------- 匯出 ---------- */

const start = (format: string): ExportSettings => ({
  format,
  fps: 15,
  plays: 0,
  scale: 1,
  quantize: false,
});
const NO_WEBP = '這個瀏覽器不支援輸出 WebP。';
const needStage = () => {
  const s = getStage();
  if (!s) throw new Error(S.noWebgl);
  return s;
};
function OutputTab() {
  const d = tool.use((v) => v);
  const id = useView((s) => s.data.term);
  const webp = useWebpSupport();
  const [set, setSet] = useState(start('png'));
  const [glb, setGlb] = useState(start('glb'));
  const moving = isMoving(set.format);
  const formats = useMemo(() => {
    const anim = { animated: true, supportsLoop: true };
    return [
      { id: 'png', label: 'PNG', description: '時間軸停在的那一刻；關掉底色時背景是透明的。' },
      { id: 'jpeg', label: 'JPEG', description: '時間軸停在的那一刻；檔案小，不能透明。' },
      {
        id: 'webp',
        label: '動態 WebP',
        description: '整段示範，檔案小、顏色完整。',
        ...anim,
        disabled: !webp,
        disabledReason: webp ? undefined : NO_WEBP,
      },
      { id: 'gif', label: 'GIF', description: '整段示範，哪裡都能貼；最多 256 色。', ...anim },
      { id: 'apng', label: 'APNG', description: '整段示範，最清楚，檔案最大。', ...anim },
      { id: 'mp4', label: 'MP4', description: '整段示範的影片，不能透明。', animated: true },
    ];
  }, [webp]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="畫面" fixed description="角度就是現在看到的角度。">
        <F.Switch label="有底色" hint="JPEG 和 MP4 一定有底色。" {...F.on('backdrop')} />
        {moving && <F.Seg label="鏡頭" {...F.on('move')} options={opts(MOVES, MOVE_LABEL)} />}
      </Section>
      <ExportPanel
        formats={formats}
        settings={set}
        onSettingsChange={setSet}
        baseSize={sizeOf(set.format)}
        fpsOptions={[10, 12, 15, 20, 24, 30]}
        scaleOptions={moving ? [0.5, 0.75, 1, 1.5, 2] : [0.5, 1, 1.5, 2]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) => exportShot(needStage(), id, tool.now(), clockNow.time, s, ctx)}
      />
      <Section title="3D 檔" persistKey="modeling-terms:glb" defaultOpen={false}>
        <ExportPanel
          formats={[
            {
              id: 'glb',
              label: 'GLB',
              description:
                '時間軸停在的那一刻的模型，給 Blender 等 3D 軟體打開來看；不含線和文字。',
              sized: false,
            },
          ]}
          settings={glb}
          onSettingsChange={setGlb}
          resetKey={d}
          onExport={() => exportModel(needStage(), id)}
        />
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試用 */
    __terms?: unknown;
  }
}

export function App() {
  const tab = useView((s) => s.data.tab);
  useEffect(() => {
    followHash();
    window.addEventListener('hashchange', followHash);
    window.__terms = {
      doc: tool.now,
      view: viewNow,
      open: openTerm,
      stage: getStage,
      terms: TERMS,
      clockNow,
    };
    return () => {
      window.removeEventListener('hashchange', followHash);
      window.__terms = undefined;
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      pictureFonts={false}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(t) => patchView({ tab: t })}
          items={[
            { value: 'terms', label: '用語', content: <TermList /> },
            { value: 'plan', label: '步驟', content: <PlanTab /> },
            { value: 'quiz', label: '測驗', content: <QuizTab /> },
            { value: 'rules', label: '規則', content: <RulesTab /> },
            { value: 'output', label: '匯出', content: <OutputTab /> },
          ]}
        />
      }
      preview={<Preview />}
    />
  );
}
