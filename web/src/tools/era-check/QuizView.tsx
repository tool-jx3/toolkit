/** 每日十題：一題一題答，答完馬上看說明 */
import { useMemo, useState } from 'react';
import { copyText } from '@/core/files';
import { randomSeed } from '@/core/names';
import { Button, cn, Notice, useToast } from '@/ui';
import { lookAt } from './lookup';
import { activeQuiz, QUIZ_LENGTH, todaySet, tool } from './model';
import { ItemDetail } from './parts';
import { makeQuiz, score } from './quiz';
import { lookLine, quizText, S } from './strings';

export function QuizView() {
  const saved = tool.use((d) => d.quiz);
  const { set, answers } = activeQuiz(saved, todaySet());
  const quiz = useMemo(() => makeQuiz(set), [set]);
  /* 正在看第幾題；答完停在原題看說明，按「下一題」才走 */
  const [view, setView] = useState(answers.length);
  const at = Math.min(view, answers.length);
  const toast = useToast();
  const start = (next: string) => {
    tool.edit((d) => {
      d.quiz = { set: next, answers: [] };
    });
    setView(0);
  };
  const marks = (
    <ol aria-label={S.quiz.title(set)} className="m-0 flex list-none flex-wrap gap-1 p-0">
      {quiz.map((q, i) => {
        const a = answers[i];
        return (
          <li
            key={q.item.id}
            className={cn(
              'grid size-7 place-items-center rounded-md text-sm font-bold',
              a === undefined
                ? 'bg-surface-2 text-muted'
                : a === q.answer
                  ? 'bg-success-soft text-success'
                  : 'bg-danger-soft text-danger',
              i === at && 'ring-2 ring-accent',
            )}
          >
            {a === undefined ? i + 1 : a === q.answer ? '○' : '×'}
          </li>
        );
      })}
    </ol>
  );
  const q = quiz[at];
  if (!q) {
    return (
      <section aria-label={S.quiz.title(set)} className="flex flex-col gap-3">
        <h3 className="m-0 text-lg font-bold">{S.quiz.done(score(quiz, answers))}</h3>
        {marks}
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => start(randomSeed())}>
            {S.quiz.again}
          </Button>
          <Button onClick={() => start(set)}>{S.quiz.retry}</Button>
          <Button
            onClick={async () => {
              const ok = await copyText(quizText(quiz, answers));
              toast(
                ok
                  ? { title: S.quiz.copied, tone: 'success' }
                  : { title: S.quiz.failed, tone: 'danger' },
              );
            }}
          >
            {S.quiz.copy}
          </Button>
        </div>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {quiz.map((x, i) => (
            <li
              key={x.item.id}
              className="flex flex-col gap-0.5 rounded-lg border border-border bg-surface px-3 py-2.5 shadow-1"
            >
              <b>
                {answers[i] === x.answer ? '○' : '×'} {S.quiz.ask(x)}
              </b>
              <span className="text-sm text-muted">
                {x.answer ? S.quiz.yes : S.quiz.no}。
                {lookLine(x.item, x.place, lookAt(x.item, x.place, x.year))}
              </span>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  const answer = answers[at];
  const reply = (value: boolean) =>
    tool.edit((d) => {
      d.quiz = { set, answers: [...answers, value] };
    });
  return (
    <section aria-label={S.quiz.title(set)} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-base font-bold">{S.quiz.title(set)}</h3>
        <span className="text-sm text-muted">{S.quiz.progress(at + 1)}</span>
      </div>
      {marks}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-1">
        <p className="m-0 text-lg font-bold" data-testid="quiz-ask">
          {S.quiz.ask(q)}
        </p>
        {answer === undefined ? (
          <div className="grid grid-cols-2 gap-2">
            <Button size="lg" onClick={() => reply(true)}>
              {S.quiz.yes}
            </Button>
            <Button size="lg" onClick={() => reply(false)}>
              {S.quiz.no}
            </Button>
          </div>
        ) : (
          <>
            <Notice tone={answer === q.answer ? 'success' : 'warning'}>
              <b>{answer === q.answer ? S.quiz.right : S.quiz.wrong}</b>，
              {q.answer ? S.quiz.yes : S.quiz.no}。
              {lookLine(q.item, q.place, lookAt(q.item, q.place, q.year))}
            </Notice>
            <Button variant="primary" onClick={() => setView(at + 1)}>
              {at + 1 < QUIZ_LENGTH ? S.quiz.next : S.quiz.finish}
            </Button>
            <ItemDetail item={q.item} place={q.place} year={q.year} />
          </>
        )}
      </div>
    </section>
  );
}
