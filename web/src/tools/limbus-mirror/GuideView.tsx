/** 星之恩惠、苦難、常用的數字 */
import { useState } from 'react';
import { Chips, Section, Segmented } from '@/ui';
import { GRACES, TRIALS } from './data';
import { ResultLine } from './parts';
import { GRACE_LEVEL, NUMBERS, S } from './strings';

const FLOORS = [...new Set(TRIALS.map(([floor]) => floor))];

export function GuideView() {
  const [level, setLevel] = useState(2);
  const [floor, setFloor] = useState(1);
  return (
    <>
      <Section title={S.graces} description={S.gracesNote} persistKey="mirror-graces">
        <div className="flex flex-col gap-3">
          <Segmented
            className="w-fit"
            aria-label={S.level}
            value={String(level)}
            options={GRACE_LEVEL.map((label, i) => ({ value: String(i), label }))}
            onValueChange={(v) => setLevel(Number(v))}
          />
          <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 xl:grid-cols-2">
            {GRACES.map((g) => (
              <li
                key={g.n}
                data-grace={g.n}
                className="flex flex-col gap-1.5 rounded-lg border border-border bg-surface-2 px-3 py-2.5"
              >
                <span className="flex flex-wrap items-baseline justify-between gap-2">
                  <b>{g.n}</b>
                  <span className="text-sm text-accent-hover">
                    {S.starlight(g.c * (level + 1))}
                  </span>
                </span>
                <ul className="m-0 flex flex-col gap-0.5 pl-4 text-sm">
                  {(g.l[level] ?? []).map((line) => (
                    <ResultLine key={line} text={line} />
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </Section>
      <Section title={S.trials} description={S.trialsNote} persistKey="mirror-trials">
        <div className="flex flex-col gap-3">
          <Chips
            aria-label={S.trials}
            value={String(floor)}
            onPick={(v) => setFloor(Number(v))}
            items={FLOORS.map((f) => ({ value: String(f), label: S.trialFloor(f) }))}
          />
          <dl className="m-0 grid grid-cols-1 gap-2 md:grid-cols-2" data-testid="trials">
            {TRIALS.filter(([f]) => f === floor).map(([, name, effect]) => (
              <div key={name} className="rounded-md border border-border bg-surface-2 px-3 py-2">
                <dt className="font-bold">{name}</dt>
                <dd className="m-0 text-sm text-muted">{effect}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>
      <Section title={S.numbers} persistKey="mirror-numbers">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {NUMBERS.map(({ title, rows }) => (
            <section key={title} aria-label={title} className="flex flex-col gap-1.5">
              <h3 className="m-0 text-sm font-bold">{title}</h3>
              <dl className="m-0 flex flex-col text-sm">
                {rows.map(([name, value]) => (
                  <div
                    key={name}
                    className="flex justify-between gap-3 border-t border-border py-1"
                  >
                    <dt className="text-muted">{name}</dt>
                    <dd className="m-0 text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </Section>
    </>
  );
}
