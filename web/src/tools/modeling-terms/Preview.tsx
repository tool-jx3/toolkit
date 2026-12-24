/** 右邊：3D 示範、時間軸、數值，以及這個用語的指令和說明。 */
import {
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  Grid3x3,
  List,
  Minus,
  Plus,
  RotateCcw,
  Star,
} from 'lucide-react';
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { buildSegments } from '@/core/timeline';
import { Button, IconButton, Notice, Section, useToast } from '@/ui';
import { Chips } from '@/ui/Chips';
import { createDocFields } from '@/ui/docFields';
import { TextOutputPanel } from '@/ui/TextOutputPanel';
import { Transport } from '@/ui/Transport';
import { usePlayback, usePlaybackFrame } from '@/ui/usePlayback';
import { Viewport3D } from '@/ui/Viewport3D';
import { DEMOS } from './demos';
import { BACKDROP, INK } from './kit';
import { APPS, MAX_STEPS, type ModelDoc, stepFrom, tool, type Values, valuesOf } from './model';
import { APP_NAME, planPrompt, ruleLines, termPrompt } from './prompt';
import { answered } from './quiz';
import { clockNow, getStage, openTerm, patchView, questionOf, setStage, useView } from './session';
import { HOLD, lengthOf, secsOf, TermStage } from './stage';
import { APP_LABEL, S } from './strings';
import { CATS, type Knob, TERMS, type Term, termOf } from './terms';

const F = createDocFields(tool);
export const LIST_ID = 'modeling-terms-list';
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function toggleIn(key: 'stars' | 'learned', id: string): void {
  tool.edit((d) => {
    d[key] = d[key].includes(id) ? d[key].filter((x) => x !== id) : [...d[key], id];
  });
}

export function Preview() {
  const view = useView((s) => s.data);
  const q = questionOf(view);
  const open = q !== null && !answered(q);
  /** 名字還不能說；示範也還不能看 */
  const secret = open && q.kind !== 'write';
  const hidden = open && q.kind === 'want';
  const term = (q && termOf(q.term)) ?? termOf(view.term) ?? TERMS[0];
  const tab = view.tab;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Head term={term} secret={secret} quiz={q !== null} />
      <Demo term={term} secret={secret} hidden={hidden} wire={view.wire} />
      {!secret && !!term.knobs?.length && <Knobs term={term} />}
      {tab === 'plan' ? (
        <PlanText />
      ) : tab === 'rules' ? (
        <RulesText />
      ) : tab === 'output' || open ? null : (
        <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
          <Ask key={term.id} term={term} />
          <About term={term} />
        </div>
      )}
    </div>
  );
}

/* ---------- 名字、收藏、上一個下一個 ---------- */

function Head({ term, secret, quiz }: { term: Term; secret: boolean; quiz: boolean }) {
  const star = tool.use((d) => d.stars.includes(term.id));
  const learned = tool.use((d) => d.learned.includes(term.id));
  if (secret)
    return (
      <h2 className="m-0 text-lg font-bold" data-testid="term-title">
        這是哪一個用語？
      </h2>
    );
  const at = TERMS.findIndex((t) => t.id === term.id);
  const go = (n: number) => openTerm(TERMS[(at + n + TERMS.length) % TERMS.length].id);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
      <div className="min-w-0 flex-1">
        <p className="m-0 text-xs text-muted">{CATS.find((c) => c.id === term.cat)?.name}</p>
        <h2 className="m-0 text-lg font-bold" data-testid="term-title">
          {term.zh} <span className="font-normal text-muted">{term.en}</span>
        </h2>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <IconButton
          label={star ? '取消收藏' : '收藏'}
          aria-pressed={star}
          icon={<Star className={star ? 'fill-current text-accent' : undefined} />}
          onClick={() => toggleIn('stars', term.id)}
        />
        <IconButton
          label={learned ? '改回還沒學會' : '標成學會了'}
          aria-pressed={learned}
          icon={<GraduationCap className={learned ? 'text-success' : undefined} />}
          onClick={() => toggleIn('learned', term.id)}
        />
        {!quiz && (
          <>
            <IconButton label="上一個用語" icon={<ArrowLeft />} onClick={() => go(-1)} />
            <IconButton label="下一個用語" icon={<ArrowRight />} onClick={() => go(1)} />
            <Button
              size="sm"
              icon={<List />}
              onClick={() => {
                patchView({ tab: 'terms' });
                requestAnimationFrame(() =>
                  document
                    .getElementById(LIST_ID)
                    ?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }),
                );
              }}
            >
              換一個
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- 示範 ---------- */

function Demo({
  term,
  secret,
  hidden,
  wire,
}: {
  term: Term;
  secret: boolean;
  hidden: boolean;
  wire: boolean | null;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  /** 上一次放上舞台的示範 */
  const last = useRef<{ id: string | null; values: Values } | null>(null);
  const [webgl, setWebgl] = useState(true);
  const demo = DEMOS[term.id];
  const all = tool.use((d) => d.values);
  const values = useMemo(() => valuesOf({ values: all }, term), [all, term]);
  const lines = wire ?? demo.wire !== false;
  const play = usePlayback({ duration: lengthOf(demo), loop: true });
  const { onRestart, onTimeChange, pause } = play;
  const segments = useMemo(
    () =>
      buildSegments(
        demo.steps.map((label, i) => ({
          id: String(i),
          label: secret ? `步驟 ${i + 1}` : label,
          duration: secsOf(demo)[i] + (i === demo.steps.length - 1 ? HOLD : 0),
        })),
      ),
    [demo, secret],
  );

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let stage: TermStage;
    try {
      stage = new TermStage(el);
    } catch {
      setWebgl(false);
      return;
    }
    setStage(stage);
    const resize = () => {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || stage.busy) return;
      const k = Math.min(
        Math.min(2, window.devicePixelRatio || 1),
        1500 / Math.max(r.width, r.height),
      );
      stage.resize(Math.round(r.width * k), Math.round(r.height * k), r.height);
    };
    const watch = new ResizeObserver(resize);
    watch.observe(el);
    resize();
    stage.view.start();
    return () => {
      watch.disconnect();
      setStage(null);
      last.current = null;
      stage.dispose();
    };
  }, []);

  /* 換用語就從頭播；只換數值時停在做完的樣子，鏡頭不動 */
  const rewind = useRef({ onRestart, onTimeChange, pause });
  rewind.current = { onRestart, onTimeChange, pause };
  useEffect(() => {
    const stage = getStage();
    if (!stage) return;
    const id = hidden ? null : term.id;
    const before = last.current;
    const same = before?.id === id;
    const end = DEMOS[term.id].shot ?? lengthOf(DEMOS[term.id]) - HOLD;
    last.current = { id, values };
    stage.load(id, values, same);
    if (same && before && before.values !== values) {
      rewind.current.pause();
      rewind.current.onTimeChange(end);
    } else if (!same) {
      if (calm()) rewind.current.onTimeChange(end);
      else rewind.current.onRestart();
    }
  }, [term, values, hidden]);
  useEffect(() => {
    void [term, values, hidden];
    getStage()?.setWire(lines);
  }, [lines, term, values, hidden]);
  useEffect(() => {
    void [term, values];
    getStage()?.hush(secret);
  }, [secret, term, values]);
  usePlaybackFrame(play.clock, (t) => {
    clockNow.time = t;
    const stage = getStage();
    if (stage && !stage.busy) stage.seek(t);
  });

  const keys = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const stage = getStage();
    if (!stage || e.ctrlKey || e.metaKey || e.altKey) return;
    const big = e.shiftKey ? 3 : 1;
    const run = {
      ArrowLeft: () => stage.turn(6 * big, 0),
      ArrowRight: () => stage.turn(-6 * big, 0),
      ArrowUp: () => stage.turn(0, 5 * big),
      ArrowDown: () => stage.turn(0, -5 * big),
      '+': () => stage.zoom(1.15),
      '=': () => stage.zoom(1.15),
      '-': () => stage.zoom(1 / 1.15),
      Home: () => stage.home(),
    }[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };

  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Viewport3D
        canvasRef={canvas}
        aspect={8 / 5}
        background={BACKDROP}
        maxViewportHeight="min(48dvh, 520px)"
        canvasLabel={S.canvas}
        canvasProps={{
          tabIndex: 0,
          'data-testid': 'modeling-terms-canvas',
          onKeyDown: keys,
          onContextMenu: (e) => e.preventDefault(),
        }}
        overlay={
          hidden ? (
            <p className="m-0 rounded-sm bg-surface px-3 py-1.5 text-sm">選好答案就會出現示範。</p>
          ) : undefined
        }
        toolbar={
          <>
            <Button
              size="sm"
              icon={<Grid3x3 />}
              aria-pressed={lines}
              variant={lines ? 'primary' : 'secondary'}
              onClick={() => patchView({ wire: !lines })}
            >
              線框
            </Button>
            <span className="flex-1" />
            <IconButton
              size="sm"
              label="拉遠"
              icon={<Minus />}
              onClick={() => getStage()?.zoom(0.8)}
            />
            <IconButton
              size="sm"
              label="拉近"
              icon={<Plus />}
              onClick={() => getStage()?.zoom(1.25)}
            />
            <IconButton
              size="sm"
              label="回到原本的角度"
              icon={<RotateCcw />}
              onClick={() => getStage()?.home()}
            />
          </>
        }
        footer={
          demo.legend && !secret ? (
            <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-xs text-muted">
              {demo.legend.map(([tag, label]) => (
                <li key={label} className="flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className="size-3 shrink-0 rounded-sm border border-border-strong"
                    style={{ background: INK[tag] }}
                  />
                  {label}
                </li>
              ))}
            </ul>
          ) : undefined
        }
      />
      <Transport {...play} segments={segments} legend={!secret} />
    </div>
  );
}

const knobBind = (t: Term, k: Knob) => ({
  get: (d: ModelDoc) => d.values[t.id]?.[k.id] ?? k.value,
  set: (d: ModelDoc, v: number) => {
    d.values[t.id] = { ...d.values[t.id], [k.id]: v };
  },
});
function Knobs({ term }: { term: Term }) {
  const own = tool.use((d) => d.values[term.id]);
  return (
    <Section
      title="數值"
      fixed
      description="拉了示範會變，指令裡的數字也會跟著變。"
      actions={
        <Button
          size="sm"
          icon={<RotateCcw />}
          disabled={!own}
          onClick={() =>
            tool.edit((d) => {
              delete d.values[term.id];
            })
          }
        >
          回到預設
        </Button>
      }
    >
      <div className="grid min-w-0 gap-x-6 gap-y-3 sm:grid-cols-2" data-testid="term-knobs">
        {term.knobs?.map((k) => (
          <F.Slide
            key={`${term.id}-${k.id}`}
            label={k.name}
            min={k.min}
            max={k.max}
            step={k.step}
            unit={k.unit}
            {...knobBind(term, k)}
          />
        ))}
      </div>
    </Section>
  );
}

/* ---------- 指令 ---------- */

export const AppField = () => (
  <F.Seg
    label="用哪個軟體"
    {...F.on('app')}
    options={APPS.map((value) => ({ value, label: APP_LABEL[value] }))}
  />
);
function Ask({ term }: { term: Term }) {
  const d = tool.use((v) => v);
  const toast = useToast();
  const full = d.steps.length >= MAX_STEPS;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <TextOutputPanel
        title="給 AI 的指令"
        text={termPrompt(term, d)}
        count={false}
        copyLabel="複製指令"
        actions={
          <Button
            icon={<Plus />}
            disabled={full}
            title={full ? `步驟最多 ${MAX_STEPS} 個` : undefined}
            onClick={() => {
              tool.edit((v) => {
                v.steps.push(stepFrom(v, term));
              });
              toast({ title: `「${term.zh}」加進步驟了（第 ${d.steps.length + 1} 步）` });
            }}
          >
            加進步驟
          </Button>
        }
      />
      <Section title="改成自己的" fixed>
        <F.Text
          label="要處理的東西"
          hint="寫出是哪個物件、哪個部位。空白時用示範的東西。"
          placeholder={term.on}
          rows={2}
          maxLength={200}
          get={(v) => v.subjects[term.id] ?? ''}
          set={(v, s) => {
            if (s) v.subjects[term.id] = s;
            else delete v.subjects[term.id];
          }}
        />
        <AppField />
        <F.Switch label="附上要避開的錯" {...F.on('withTrap')} />
        <F.Switch
          label="附上共通規則"
          hint="單位、座標、命名等；內容在「規則」那一頁改。"
          {...F.on('withRules')}
        />
      </Section>
    </div>
  );
}

function PlanText() {
  const d = tool.use((v) => v);
  return (
    <TextOutputPanel
      title="整份指令"
      text={planPrompt(d)}
      copyLabel="複製整份"
      placeholder="加進步驟之後，這裡會出現整份指令。"
      hint="整份貼給 AI。步驟很多時，打開「規則」裡的「每做完一步先停下來」比較好檢查。"
    />
  );
}
function RulesText() {
  const d = tool.use((v) => v);
  return (
    <TextOutputPanel
      title="共通規則"
      text={ruleLines(d.rules, d.app)
        .map((x) => `- ${x}`)
        .join('\n')}
      count={false}
      copyLabel="複製規則"
      hint="開始做之前先貼一次；「步驟」的整份指令會自動附上。"
    />
  );
}

/* ---------- 說明 ---------- */

function About({ term }: { term: Term }) {
  const row = (name: string, text: string) => (
    <div>
      <dt className="text-xs font-bold text-muted">{name}</dt>
      <dd className="m-0 text-sm leading-relaxed">{text}</dd>
    </div>
  );
  return (
    <Section title="說明" fixed>
      <p className="m-0 leading-relaxed" data-testid="term-line">
        {term.line}
      </p>
      <dl className="m-0 flex flex-col gap-3">
        {row('什麼時候用', term.why)}
        {row('常見的錯', term.trap)}
        {term.alias.length > 0 && row('也叫做', term.alias.join('、'))}
      </dl>
      <div className="rounded-md border border-border bg-surface-2 p-3 text-sm leading-relaxed">
        <p className="m-0 text-xs font-bold text-muted">說得太含糊會怎樣</p>
        <p className="m-0">「{term.vague}」</p>
        <p className="m-0 mt-1">{term.result}</p>
      </div>
      <div className="min-w-0 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="pb-1 text-left text-xs font-bold text-muted">各軟體的功能</caption>
          <tbody>
            {(['blender', 'maya', 'three'] as const).map((a, i) => (
              <tr key={a} className="border-t border-border">
                <th scope="row" className="py-1.5 pr-3 align-top font-normal text-muted">
                  {APP_NAME[a]}
                </th>
                <td className="py-1.5 break-words">{term.apps[i]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="m-0 text-xs font-bold text-muted">相關的用語</p>
        <Chips
          aria-label="相關的用語"
          size="sm"
          items={term.near.flatMap((id) => {
            const t = termOf(id);
            return t ? [{ value: id, label: t.zh, title: t.en }] : [];
          })}
          onPick={openTerm}
        />
      </div>
    </Section>
  );
}
