/** 小測驗：看畫面選用了技巧的那一格，或替毛病選先試哪一招 */
import { Check, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Notice, Section } from '@/ui';
import { cn } from '@/ui/cn';
import { makeKit } from './kit';
import { chapterOf, dayseed, defaults, makeQuiz, type Question } from './rules';
import { makeRunner } from './runner';
import type { Demo } from './types';

const LETTERS = ['A', 'B'] as const;
/** 兩格一起演的小畫面，順序照題目 */
function Lanes({ demo, flip }: { demo: Demo; flip: boolean }) {
  const refs = [useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null)] as const;
  const h = demo.h ?? 180;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs 每次都一樣
  useEffect(() => {
    const run = makeRunner(makeKit(), demo, defaults(demo), { lanes: 2, loop: demo.loop });
    const ctx = refs.map((r) => r.current?.getContext('2d'));
    const paint = () => {
      ctx.forEach((c, i) => {
        if (!c) return;
        c.setTransform(1, 0, 0, 1, 0, 0);
        run.draw(c, flip ? 1 - i : i, 640, h);
      });
    };
    let raf = 0;
    let last = performance.now();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm) {
      run.run(demo.still);
      paint();
      return;
    }
    const loop = (now: number) => {
      run.run(Math.min(0.1, (now - last) / 1000));
      last = now;
      paint();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [demo, flip, h]);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {LETTERS.map((x, i) => (
        <div key={x} className="relative overflow-hidden rounded-md border border-border">
          <canvas
            ref={refs[i]}
            width={640}
            height={h}
            role="img"
            aria-label={`畫面 ${x}`}
            className="block w-full"
          />
          <span className="absolute top-1 left-1 rounded-sm bg-surface px-2 text-sm font-bold">
            {x}
          </span>
        </div>
      ))}
    </div>
  );
}

function Ask({
  q,
  picked,
  onPick,
  onOpen,
}: {
  q: Question;
  picked: number | null;
  onPick: (i: number) => void;
  onOpen: (id: string) => void;
}) {
  const names = q.kind === 'look' ? LETTERS.map((x) => `畫面 ${x}`) : q.picks.map((d) => d.name);
  const right = q.kind === 'look' ? (q.flip ? 0 : 1) : q.picks.indexOf(q.demo);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="m-0 font-bold">
        {q.kind === 'look'
          ? `哪一個用了「${q.demo.name}」？`
          : `有人說：「${q.sign}」。先試哪一招？`}
      </p>
      {q.kind === 'look' ? <Lanes demo={q.demo} flip={q.flip} /> : null}
      <div className={cn('grid gap-2', q.kind === 'look' ? 'grid-cols-2' : 'grid-cols-1')}>
        {names.map((name, i) => {
          const done = picked !== null;
          const good = done && i === right;
          const bad = done && i === picked && i !== right;
          return (
            <Button
              key={name}
              disabled={done}
              icon={good ? <Check /> : bad ? <X /> : undefined}
              onClick={() => onPick(i)}
              data-testid={`feel-answer-${i}`}
              className={cn(
                good && 'border-success text-success disabled:opacity-100',
                bad && 'border-danger text-danger disabled:opacity-100',
              )}
            >
              {name}
            </Button>
          );
        })}
      </div>
      {picked !== null ? (
        <Notice
          tone={picked === right ? 'success' : 'warning'}
          action={
            <Button size="sm" onClick={() => onOpen(q.demo.id)}>
              看這一課
            </Button>
          }
        >
          {picked === right ? '答對了。' : '不是這個。'}
          {`「${q.demo.name}」：${q.demo.tag}。`}
        </Notice>
      ) : null}
    </div>
  );
}

export function QuizTab({ onOpen }: { onOpen: (id: string) => void }) {
  const [seed, setSeed] = useState(() => dayseed(new Date()));
  const [round, setRound] = useState(0);
  const list = useMemo(() => makeQuiz(seed), [seed]);
  const [picked, setPicked] = useState<(number | null)[]>(() => list.map(() => null));
  const [at, setAt] = useState(0);
  const again = (n: number) => {
    setSeed(n);
    setPicked(list.map(() => null));
    setAt(0);
  };
  const right = list.filter(
    (q, i) => picked[i] === (q.kind === 'look' ? (q.flip ? 0 : 1) : q.picks.indexOf(q.demo)),
  ).length;
  const over = picked.every((x) => x !== null);
  const q = list[at]!;
  return (
    <Section title={round ? '再五題' : '今天的五題'} fixed>
      <p className="m-0 text-sm text-muted" data-testid="feel-score">
        {`第 ${at + 1}／${list.length} 題，答對 ${right} 題。`}
      </p>
      <Ask
        key={`${seed}-${at}`}
        q={q}
        picked={picked[at] ?? null}
        onPick={(i) => setPicked((p) => p.map((x, k) => (k === at ? i : x)))}
        onOpen={onOpen}
      />
      <div className="flex flex-wrap gap-2">
        {at < list.length - 1 ? (
          <Button
            variant="primary"
            disabled={picked[at] === null}
            onClick={() => setAt(at + 1)}
            data-testid="feel-next-question"
          >
            下一題
          </Button>
        ) : (
          <Button
            variant="primary"
            disabled={!over}
            onClick={() => {
              setRound(round + 1);
              again(Math.floor(Math.random() * 2 ** 31));
            }}
          >
            再來五題
          </Button>
        )}
      </div>
      {over ? (
        <p className="m-0">
          {right === list.length
            ? `全對！五題都和${[...new Set(list.map((x) => chapterOf(x.demo.id).name))].slice(0, 2).join('、')}這些有關。`
            : `答對 ${right} 題。答錯的可以按「看這一課」，自己玩一次比較記得住。`}
        </p>
      ) : null}
    </Section>
  );
}
