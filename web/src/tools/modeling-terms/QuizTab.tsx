/** 測驗：選範圍、作答、看成績。比對都在這台裝置上做。 */
import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { Button, Field, Notice, Section, Select, TextArea } from '@/ui';
import { Chips } from '@/ui/Chips';
import { cn } from '@/ui/cn';
import { tool } from './model';
import { gradeAsk, PARTS, passed, termPrompt } from './prompt';
import { answered, KINDS, makeRound, missed, type Question, ROUND, scoreOf } from './quiz';
import { openTerm, patchView, useView, viewNow } from './session';
import { KIND_LABEL, PART_LABEL, PART_TIP } from './strings';
import { FILTERS, inFilter } from './TermList';
import { CATS, type Term, termOf } from './terms';

const setAnswer = (more: Partial<Question>) => {
  const v = viewNow();
  patchView({ round: v.round.map((q, i) => (i === v.at ? { ...q, ...more } : q)) });
};
/** 記下這一題對不對 */
function settle(t: Term, right: boolean, more: Partial<Question>): void {
  setAnswer({ ...more, right });
  tool.edit((d) => {
    const [a, n] = d.scores[t.cat] ?? [0, 0];
    d.scores[t.cat] = [a + (right ? 1 : 0), n + 1];
    if (right && !d.learned.includes(t.id)) d.learned.push(t.id);
  });
}
const begin = (pool: readonly Term[]) =>
  patchView({ round: makeRound(pool, viewNow().kinds, Math.random), at: 0, wire: null });

export function QuizTab() {
  const v = useView((s) => s.data);
  const q = v.round[v.at];
  if (q) return <Ask key={`${v.at}-${q.term}`} q={q} at={v.at} total={v.round.length} />;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {v.round.length > 0 && <Result round={v.round} />}
      <Setup />
      <Scores />
    </div>
  );
}

function Setup() {
  const { kinds, scope } = useView((s) => s.data);
  const d = tool.use((x) => x);
  const pool = inFilter(scope, d);
  const count = Math.min(ROUND, pool.length * kinds.length);
  return (
    <Section
      title="出題"
      fixed
      description="每輪最多 10 題。用文字比對計分，不會傳出去，也沒有用 AI。"
    >
      <Field label="題型">
        <Chips
          aria-label="題型"
          items={KINDS.map((value) => ({ value, label: KIND_LABEL[value] }))}
          values={kinds}
          onPick={(k) => {
            const next = KINDS.filter((x) => (x === k ? !kinds.includes(x) : kinds.includes(x)));
            if (next.length) patchView({ kinds: next });
          }}
        />
      </Field>
      <Field label="範圍" hint={pool.length ? undefined : '這個範圍裡還沒有用語，換一個。'}>
        <Select value={scope} onValueChange={(s) => patchView({ scope: s })} options={FILTERS} />
      </Field>
      <Button variant="primary" disabled={!count} onClick={() => begin(pool)}>
        開始{count ? `（${count} 題）` : ''}
      </Button>
    </Section>
  );
}

function Ask({ q, at, total }: { q: Question; at: number; total: number }) {
  const t = termOf(q.term);
  if (!t) return null;
  const done = answered(q);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`第 ${at + 1} 題，共 ${total} 題`} fixed>
        <p className="m-0 text-xs text-muted">{KIND_LABEL[q.kind]}</p>
        <p className="m-0 leading-relaxed" data-testid="quiz-question">
          {q.kind === 'name' ? (
            '示範裡做的是哪一個用語？'
          ) : q.kind === 'want' ? (
            <>「{t.want}」要用哪一個用語？</>
          ) : (
            <>
              用「{t.zh}」寫一段給 AI 的指令，請它處理：{t.on}。要寫到對象、手法、數值、完成的樣子。
            </>
          )}
        </p>
        {q.kind === 'write' ? <Write q={q} t={t} /> : <Options q={q} t={t} />}
      </Section>
      <div className="flex flex-wrap gap-2">
        {done && (
          <Button variant="primary" onClick={() => patchView({ at: at + 1, wire: null })}>
            {at + 1 < total ? '下一題' : '看成績'}
          </Button>
        )}
        {!done && <Button onClick={() => patchView({ round: [], at: 0 })}>不做了</Button>}
      </div>
    </div>
  );
}

function Options({ q, t }: { q: Question; t: Term }) {
  const done = answered(q);
  return (
    <>
      <div className="flex flex-col gap-2" data-testid="quiz-options">
        {q.options.map((id) => {
          const o = termOf(id);
          const good = done && id === q.term;
          const bad = done && id === q.pick && !good;
          return (
            <button
              key={id}
              type="button"
              disabled={done}
              onClick={() => settle(t, id === q.term, { pick: id })}
              className={cn(
                'flex min-h-11 items-center gap-2 rounded-md border px-3 py-2 text-left text-sm',
                good
                  ? 'border-success bg-surface'
                  : bad
                    ? 'border-danger bg-surface'
                    : 'border-border bg-surface-2 enabled:hover:border-border-strong enabled:hover:bg-surface-3',
              )}
            >
              <span className="min-w-0 flex-1">
                {o?.zh} <span className="text-muted">{o?.en}</span>
              </span>
              {good && <Check aria-label="正確答案" className="size-4 shrink-0 text-success" />}
              {bad && <X aria-label="你選的" className="size-4 shrink-0 text-danger" />}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {done && (
          <Notice tone={q.right ? 'success' : 'danger'}>
            {q.right ? '答對了。' : `答案是「${t.zh}」。`}
            {t.line}
          </Notice>
        )}
      </div>
    </>
  );
}

function Write({ q, t }: { q: Question; t: Term }) {
  const [text, setText] = useState(q.text ?? '');
  const d = tool.use((x) => x);
  const g = q.grade;
  return (
    <>
      <TextArea
        aria-label="你的指令"
        rows={6}
        maxLength={1000}
        value={text}
        readOnly={answered(q)}
        onChange={(e) => setText(e.target.value)}
      />
      {!g && (
        <Button
          variant="primary"
          disabled={!text.trim()}
          onClick={() => {
            const grade = gradeAsk(t, text);
            settle(t, passed(grade), { text, grade });
          }}
        >
          檢查
        </Button>
      )}
      <div aria-live="polite" className="flex flex-col gap-3">
        {g && (
          <>
            <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm" data-testid="quiz-grade">
              {PARTS.map((p) => (
                <li key={p} className="flex items-start gap-2">
                  {g[p] ? (
                    <Check aria-label="有寫到" className="mt-0.5 size-4 shrink-0 text-success" />
                  ) : (
                    <X aria-label="沒寫到" className="mt-0.5 size-4 shrink-0 text-danger" />
                  )}
                  <span className="min-w-0">
                    {PART_LABEL[p]}
                    {!g[p] && <span className="block text-muted">{PART_TIP[p]}</span>}
                  </span>
                </li>
              ))}
            </ul>
            <p className="m-0 text-xs text-muted">
              只看字面有沒有寫到，寫得好不好請和參考寫法比一比。
            </p>
            <div className="rounded-md border border-border bg-surface-2 p-3 text-sm">
              <p className="m-0 mb-1 text-xs font-bold text-muted">參考寫法</p>
              <p className="m-0 whitespace-pre-line">
                {termPrompt(t, { ...d, app: 'any', withRules: false, withTrap: false })}
              </p>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function Result({ round }: { round: readonly Question[] }) {
  const bad = missed(round);
  return (
    <Section title={`答對 ${scoreOf(round)} 題，共 ${round.length} 題`} fixed>
      {bad.length ? (
        <>
          <p className="m-0 text-sm">答錯的，點一下看說明：</p>
          <Chips
            aria-label="答錯的用語"
            items={bad.map((t) => ({ value: t.id, label: t.zh, title: t.en }))}
            onPick={(id) => {
              openTerm(id);
              patchView({ tab: 'terms' });
            }}
          />
          <Button onClick={() => begin(bad)}>只練答錯的</Button>
        </>
      ) : (
        <p className="m-0 text-sm">全部答對。</p>
      )}
    </Section>
  );
}

function Scores() {
  const scores = tool.use((d) => d.scores);
  const rows = CATS.flatMap((c) => {
    const s = scores[c.id];
    return s ? [{ ...c, right: s[0], all: s[1] }] : [];
  });
  if (!rows.length) return null;
  return (
    <Section
      title="累計成績"
      persistKey="modeling-terms:scores"
      actions={
        <Button
          size="sm"
          onClick={() =>
            tool.edit((d) => {
              d.scores = {};
            })
          }
        >
          歸零
        </Button>
      }
    >
      <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm">
        {rows.map((r) => (
          <li key={r.id} className="grid grid-cols-[6rem_1fr_auto] items-center gap-2">
            <span>{r.name}</span>
            <span aria-hidden className="h-2 overflow-hidden rounded-full bg-surface-3">
              <span
                className="block h-full rounded-full bg-accent"
                style={{ width: `${(r.right / r.all) * 100}%` }}
              />
            </span>
            <span className="text-muted">
              {r.right}／{r.all}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
