/** 遊戲手感圖解：每個技巧兩格對照，可以玩、可以調，再複製成給 AI 的指令。規格：docs/refactor/specs/game-feel.md */
import { BookOpen, ChevronLeft, ChevronRight, Copy, RotateCcw } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { copyText } from '@/core/files';
import {
  Button,
  Chips,
  Field,
  IconButton,
  Notice,
  Section,
  Segmented,
  Slider,
  TextInput,
  TextOutputPanel,
  Toggle,
  useToast,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { PlayerHtmlButton } from '@/ui/PlayerHtml';
import { ThumbChoice } from '@/ui/ThumbChoice';
import { feelClip } from './clip';
import { CHAPTERS } from './demos';
import { buildHtml, configOf, feelCss, htmlFileName, libsOf } from './exportHtml';
import { makeKit } from './kit';
import { tool, valuesOf } from './model';
import { type FeelPlayer, mountFeel } from './player';
import { QuizTab } from './Quiz';
import {
  beside,
  chapterOf,
  defaults,
  demoOf,
  ENGINE_LABEL,
  ENGINES,
  findDemos,
  findSigns,
  promptFor,
} from './rules';
import { makeRunner, type Runner } from './runner';
import { S } from './strings';
import type { Demo } from './types';

const F = createDocFields(tool);
/** 換了主題或分頁之後，要看的東西不在畫面上時捲過去（手機上下排、按「下一個」） */
const show = (selector: string) =>
  requestAnimationFrame(() => {
    const el = document.querySelector(selector);
    const top = el?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > innerHeight * 0.6)
      el?.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
  });
const openDemo = (id: string) => {
  tool.edit((d) => {
    d.demo = id;
  });
  show('[data-testid="feel-stage"],[data-testid="feel-motion"]');
};

/* ---------- 主題 ---------- */
const THUMB_W = 320;
const THUMB_H = 108;
const THUMB_LOOP = 4;
const STILL = -1;
/** 縮圖只演用了技巧的那一格；一個示範留一個停著的、一個正在演的 */
function useThumbs() {
  return useMemo(() => {
    const U = makeKit();
    const make = (d: Demo) =>
      makeRunner(U, d, defaults(d), { lanes: d.lanes.length, loop: d.loop });
    const still = new Map<string, Runner>();
    let live: { id: string; run: Runner; t: number } | null = null;
    return (ctx: CanvasRenderingContext2D, id: string, k: number) => {
      const d = demoOf(id);
      let run = still.get(id);
      if (k === STILL) {
        if (!run) {
          run = make(d);
          run.run(d.still);
          still.set(id, run);
        }
      } else {
        const t = k * THUMB_LOOP;
        if (live?.id !== id) live = { id, run: make(d), t: 0 };
        live.run.run(t >= live.t ? t - live.t : t + THUMB_LOOP - live.t);
        live.t = t;
        run = live.run;
      }
      const h = d.h ?? 180;
      const z = Math.max(THUMB_W / 640, THUMB_H / h);
      ctx.translate((THUMB_W - 640 * z) / 2, THUMB_H - h * z);
      ctx.scale(z, z);
      run.draw(ctx, d.lanes.length - 1, 640, h);
    };
  }, []);
}
function PickTab() {
  const id = tool.use((d) => d.demo);
  const [query, setQuery] = useState('');
  const draw = useThumbs();
  const found = useMemo(() => new Set(findDemos(query).map((d) => d.id)), [query]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Field label="搜尋主題">
        <TextInput
          type="search"
          value={query}
          placeholder="例如：跳躍、鏡頭、保底"
          onChange={(e) => setQuery(e.target.value)}
          data-testid="feel-search"
        />
      </Field>
      {CHAPTERS.map((c) => {
        const demos = c.demos.filter((d) => found.has(d.id));
        if (!demos.length) return null;
        return (
          <Section
            key={c.id}
            title={`${c.name}（${demos.length}）`}
            description={c.about}
            defaultOpen={c.id === 'move'}
            {...(query.trim() ? { fixed: true } : { persistKey: `game-feel:${c.id}` })}
          >
            <ThumbChoice
              aria-label={c.name}
              options={demos.map((d) => ({ value: d.id, label: d.name, description: d.tag }))}
              value={id}
              onValueChange={openDemo}
              draw={draw}
              thumbWidth={THUMB_W}
              thumbHeight={THUMB_H}
              minItemWidth={132}
              stillTime={STILL}
              period={THUMB_LOOP}
            />
          </Section>
        );
      })}
      {found.size ? null : <Notice>找不到這個主題。換個說法，或到「找毛病」用感覺找。</Notice>}
    </div>
  );
}

/* ---------- 調整 ---------- */
function TuneTab() {
  const id = tool.use((d) => d.demo);
  const v = tool.use((d) => d.values[d.demo]) ?? null;
  const demo = demoOf(id);
  const now = v ?? defaults(demo);
  const put = (k: string, n: number) =>
    tool.edit((d) => {
      d.values[id] = { ...valuesOf(d, id), [k]: n };
    });
  const preset = demo.presets?.findIndex((p) =>
    Object.entries({ ...defaults(demo), ...p.v }).every(([k, n]) => now[k] === n),
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {demo.presets ? (
        <Section title="現成的手感" fixed>
          <div className="flex min-w-0 flex-col gap-2">
            {demo.presets.map((p, i) => (
              <Button
                key={p.name}
                aria-pressed={i === preset}
                className={i === preset ? 'border-accent text-accent' : undefined}
                onClick={() =>
                  tool.edit((d) => {
                    d.values[id] = { ...defaults(demo), ...(p.v as Record<string, number>) };
                  })
                }
              >
                {`${p.name}：${p.about}`}
              </Button>
            ))}
          </div>
        </Section>
      ) : null}
      <Section
        title={demo.name}
        fixed
        actions={
          <Button
            size="sm"
            icon={<RotateCcw />}
            disabled={!v}
            onClick={() =>
              tool.edit((d) => {
                delete d.values[id];
              })
            }
          >
            還原預設
          </Button>
        }
      >
        {Object.entries(demo.params).map(([k, p]) =>
          p.opts ? (
            <Field key={`${id}-${k}`} label={p.label}>
              <Segmented
                fullWidth
                value={String(now[k])}
                onValueChange={(x) => put(k, Number(x))}
                options={p.opts.map((label, i) => ({ value: String(i), label }))}
              />
            </Field>
          ) : p.max === undefined ? (
            <Field key={`${id}-${k}`} label={p.label} layout="inline">
              <Toggle checked={!!now[k]} onCheckedChange={(x) => put(k, x ? 1 : 0)} />
            </Field>
          ) : (
            <Field key={`${id}-${k}`} label={p.label}>
              <Slider
                min={p.min ?? 0}
                max={p.max}
                step={p.step}
                unit={p.unit}
                value={now[k]!}
                onChange={tool.gesture.live((x: number) => put(k, x))}
                onCommit={tool.gesture.commit}
              />
            </Field>
          ),
        )}
      </Section>
    </div>
  );
}

/* ---------- 找毛病 ---------- */
const FEELINGS = ['輕飄飄', '不跟手', '沒有力道', '打不到', '頭暈', '卡住', '不公平', '看不清楚'];
function FixTab() {
  const id = tool.use((d) => d.demo);
  const [query, setQuery] = useState('');
  const list = useMemo(() => findSigns(query), [query]);
  const shown = query.trim() ? list.slice(0, 12) : list;
  const row = ({ text, demo }: (typeof list)[number]) => (
    <li key={`${demo.id}-${text}`}>
      <button
        type="button"
        aria-pressed={demo.id === id}
        onClick={() => openDemo(demo.id)}
        className="flex w-full min-w-0 flex-col items-start gap-0.5 rounded-md border border-border bg-surface-2 px-3 py-2 text-left outline-none hover:bg-surface-3 focus-visible:ring-2 focus-visible:ring-focus aria-pressed:border-accent"
      >
        <span>{text}</span>
        <span className="text-sm text-muted">{`先試「${demo.name}」`}</span>
      </button>
    </li>
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Field label="玩起來怎麼不對？">
        <TextInput
          type="search"
          value={query}
          placeholder="例如：跳起來輕飄飄的"
          onChange={(e) => setQuery(e.target.value)}
          data-testid="feel-fix"
        />
      </Field>
      <Chips aria-label="常見的說法" items={FEELINGS} value={query} onPick={setQuery} />
      {query.trim() ? (
        shown.length ? (
          <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="feel-signs">
            {shown.map(row)}
          </ul>
        ) : (
          <Notice>找不到類似的說法。試試更短的字，例如「跳」「慢」「看不到」。</Notice>
        )
      ) : (
        CHAPTERS.map((c) => (
          <Section key={c.id} title={c.name} defaultOpen={false}>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {shown.filter((s) => chapterOf(s.demo.id) === c).map(row)}
            </ul>
          </Section>
        ))
      )}
    </div>
  );
}

/* ---------- 右邊 ---------- */
const COLORS = {
  ink: 'var(--text)',
  mute: 'var(--text-muted)',
  panel: 'var(--surface)',
  edge: 'var(--border-strong)',
  good: 'var(--success)',
  bad: 'var(--danger)',
  hot: 'var(--warning)',
  focus: 'var(--focus)',
};
function Stage({ demo }: { demo: Demo }) {
  const root = useRef<HTMLDivElement>(null);
  const player = useRef<FeelPlayer | null>(null);
  const values = tool.use((d) => d.values[demo.id]);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const d = tool.now();
    const p = mountFeel(el, configOf(demo, valuesOf(d, demo.id), d.sound), {
      ...libsOf(demo),
      onSound: (on) =>
        tool.edit((x) => {
          x.sound = on;
        }),
    });
    player.current = p;
    return () => {
      player.current = null;
      p.destroy();
    };
  }, [demo]);
  useEffect(() => {
    player.current?.set(values ?? defaults(demo));
  }, [values, demo]);
  return (
    <div className="min-w-0">
      <style>{`${feelCss('#feel-stage', COLORS)}\n#feel-stage{--gf-rest:380px;scroll-margin-top:130px}`}</style>
      <div id="feel-stage" ref={root} data-testid="feel-stage" data-demo={demo.id} />
    </div>
  );
}
function LessonTab() {
  const demo = demoOf(tool.use((d) => d.demo));
  const engine = tool.use((d) => d.engine);
  const v = tool.use((d) => d.values[d.demo]);
  const now = v ?? defaults(demo);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={demo.name} fixed description={`${chapterOf(demo.id).name}｜${demo.tag}`}>
        <div className="flex min-w-0 scroll-mt-32 flex-col gap-3" data-testid="feel-lesson">
          {demo.text.map((t) => (
            <p key={t} className="m-0">
              {t}
            </p>
          ))}
          <div>
            <h3 className="m-0 text-base font-bold">什麼時候用</h3>
            <p className="m-0">{demo.use}</p>
          </div>
          <div>
            <h3 className="m-0 text-base font-bold">容易做錯的地方</h3>
            <ul className="m-0 list-disc pl-5">
              {demo.trap.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </Section>
      <Section title="複製成給 AI 的指令" persistKey="game-feel:prompt">
        <F.Pick
          label="你用的引擎"
          {...F.on('engine')}
          options={ENGINES.map((x) => ({ value: x, label: ENGINE_LABEL[x] }))}
          testId="feel-engine"
        />
        <TextOutputPanel
          title="指令"
          text={promptFor(demo, now, engine)}
          copyLabel="複製指令"
          hint="數字是你現在調的。貼給會寫程式的 AI，並附上你的專案或程式。"
        />
      </Section>
      <Section title="寫法（虛擬碼）" persistKey="game-feel:code" defaultOpen={false}>
        <TextOutputPanel title="虛擬碼" text={demo.code(now)} font="mono" copyLabel="複製虛擬碼" />
      </Section>
    </div>
  );
}

/** 預覽下面：一句話、看說明、複製指令、換下一個 */
function Under({ demo, onLesson }: { demo: Demo; onLesson: () => void }) {
  const toast = useToast();
  const [prev, next] = [beside(demo.id, -1), beside(demo.id, 1)];
  const copy = async () => {
    const d = tool.now();
    const ok = await copyText(promptFor(demo, valuesOf(d), d.engine));
    toast(
      ok
        ? { title: `已複製「${demo.name}」的指令`, tone: 'success' }
        : {
            title: '無法寫入剪貼簿',
            description: '到「說明」分頁可以選取文字複製。',
            tone: 'danger',
          },
    );
  };
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <Button variant="primary" icon={<BookOpen />} onClick={onLesson}>
        看說明
      </Button>
      <Button icon={<Copy />} onClick={() => void copy()} data-testid="feel-copy">
        複製成給 AI 的指令
      </Button>
      <nav aria-label="其他主題" className="ml-auto flex gap-2">
        <IconButton
          label={`上一個：${prev.name}`}
          icon={<ChevronLeft />}
          onClick={() => openDemo(prev.id)}
        />
        <IconButton
          label={`下一個：${next.name}`}
          icon={<ChevronRight />}
          onClick={() => openDemo(next.id)}
          data-testid="feel-next"
        />
      </nav>
    </div>
  );
}

export function App() {
  const id = tool.use((d) => d.demo);
  const changed = tool.use((d) => d.values[d.demo]);
  const layout = tool.use((d) => d.layout);
  const heads = tool.use((d) => d.heads);
  const demo = demoOf(id);
  const values = useDeferredValue(changed);
  const [view, setView] = useState('live');
  const [tab, setTab] = useState('pick');
  const clip = useMemo(
    () => feelClip(demo, values ?? defaults(demo), layout, heads),
    [demo, values, layout, heads],
  );
  const build = useCallback(async () => buildHtml(tool.now()), []);
  const two = demo.lanes.length === 2;
  return (
    <PictureToolShell
      tool={tool}
      id="feel"
      name={S.name}
      title={demo.name}
      usage={S.usage}
      pictureFonts={false}
      view={view}
      onView={setView}
      tab={tab}
      onTab={(t) => {
        setTab(t);
        /* 匯出的動圖看得到才調得了 */
        if (t === 'output') setView('motion');
      }}
      tabs={[
        { value: 'pick', label: '主題', content: <PickTab /> },
        { value: 'lesson', label: '說明', content: <LessonTab /> },
        { value: 'tune', label: '調整', content: <TuneTab /> },
        { value: 'fix', label: '找毛病', content: <FixTab /> },
        { value: 'quiz', label: '小測驗', content: <QuizTab onOpen={openDemo} /> },
      ]}
      live={{ label: '試玩', content: <Stage demo={demo} /> }}
      below={`${demo.tag}。${demo.look}${demo.tap ? `（${demo.tap}）` : ''}`}
      strip={
        <Under
          demo={demo}
          onLesson={() => {
            setTab('lesson');
            show('[data-testid="feel-lesson"]');
          }}
        />
      }
      motion={{
        label: '動圖',
        clip,
        fps: 25,
        fpsOptions: [15, 20, 25, 30, 50],
        gap: 0.6,
      }}
      output={
        <>
          <Section title="動圖的排法" persistKey="game-feel:layout">
            {two ? (
              <F.Seg
                label="兩格"
                {...F.on('layout')}
                options={[
                  { value: 'stack', label: '上下' },
                  { value: 'side', label: '左右' },
                  { value: 'on', label: '只要下面那格' },
                ]}
              />
            ) : null}
            <F.Switch label="名字與結果" {...F.on('heads')} />
          </Section>
          <Section title="可以玩的網頁" persistKey="game-feel:html">
            <F.Switch label="讓對方也能調數字" {...F.on('knobs')} />
            <PlayerHtmlButton
              build={build}
              fileName={htmlFileName({ ...tool.now(), demo: id })}
              note="用瀏覽器打開就能玩這一個主題，手機也可以，不用連網。"
              label="可以玩的 HTML"
              testId="feel-html"
            />
          </Section>
        </>
      }
    />
  );
}
