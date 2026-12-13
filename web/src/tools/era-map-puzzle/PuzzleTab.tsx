/**
 * 「出題」分頁（規格 F10～F13、F20～F23）：答案、先開口的人、線索的種類、標題與兩個時代、路線（手動指定與重新洗牌）。
 */
import { BookOpenText, Shuffle } from 'lucide-react';
import { useState } from 'react';
import { Button, Field, Section, Segmented, Select, useChoice, useToast } from '@/ui';
import {
  setAnswer,
  setClue,
  setEra,
  setFirst,
  setRouteStep,
  setTitle,
  shuffleRoute,
} from './actions';
import { ExamplesDialog } from './ExamplesDialog';
import { TextField } from './fields';
import {
  ANSWER_INPUT_MAX,
  CLUE_KINDS,
  type ClueKind,
  LIMITS,
  PLACE_INDEXES,
  SIDES,
  type Side,
  sideLetter,
} from './model';
import { FIELD_IDS, isValidAnswer, routeSteps } from './puzzle';
import { useDoc } from './store';
import { S } from './strings';

/** 改成「只看位置」：各自移動時先問要留哪一邊的位置 */
export function useChangeClue() {
  const ask = useChoice();
  return async (kind: ClueKind) => {
    const d = useDoc.getState().data;
    if (kind === 'position' && d.pins.b) {
      const side = await ask<'0' | '1'>({
        title: S.map.chooseLink,
        description: `${S.map.chooseLinkPosition}${S.map.chooseLinkDesc}`,
        choices: SIDES.map((s) => ({
          value: String(s) as '0' | '1',
          label: S.map.keepSide(sideLetter(s)),
        })),
      });
      if (!side) return;
      setClue(kind, Number(side) as Side);
      return;
    }
    setClue(kind);
  };
}

function RouteSection() {
  const d = useDoc((s) => s.data);
  const toast = useToast();
  const steps = routeSteps(d);
  const valid = isValidAnswer(d.answer);
  return (
    <Section
      title={S.field.route}
      persistKey="era-map-puzzle:route"
      description={S.field.routeHint}
    >
      {valid ? (
        <ol className="m-0 flex list-none flex-col gap-2 p-0" data-testid="route-list">
          {steps.map((st) => (
            <li
              key={st.k}
              className="grid grid-cols-[3.5rem_minmax(0,1fr)_2rem] items-center gap-2"
            >
              <span className="text-xs text-muted">
                {S.field.step(st.k + 1)}
                <br />
                {S.field.reads(sideLetter(st.side))}
              </span>
              <Select
                size="sm"
                aria-label={S.field.stepSelect(st.k + 1, sideLetter(st.side))}
                value={String(st.place)}
                onValueChange={(v) => setRouteStep(st.k, Number(v))}
                options={PLACE_INDEXES.map((i) => ({
                  value: String(i),
                  label: S.field.placeOption(i + 1, d.rooms[st.side][i]),
                }))}
              />
              <span className="text-center font-mono text-base font-semibold text-accent tabular-nums">
                {st.digit}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="m-0 text-xs text-muted">{S.field.routeNeedsAnswer}</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          icon={<Shuffle />}
          onClick={() => {
            shuffleRoute();
            toast({ title: S.toast.shuffled, tone: 'success', replace: true });
          }}
          data-testid="shuffle"
        >
          {S.field.shuffle}
        </Button>
        <span className="text-xs text-muted">{S.field.shuffleHint}</span>
      </div>
    </Section>
  );
}

export function PuzzleTab() {
  const d = useDoc((s) => s.data);
  const changeClue = useChangeClue();
  const bad = d.answer !== '' && !isValidAnswer(d.answer);
  const [examples, setExamples] = useState(false);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          icon={<BookOpenText />}
          onClick={() => setExamples(true)}
          data-testid="examples-open"
        >
          {S.examples.button}
        </Button>
        <span className="min-w-0 flex-1 text-xs text-muted">{S.examples.hint}</span>
      </div>
      <ExamplesDialog open={examples} onOpenChange={setExamples} />
      <Section title={S.field.answer} persistKey="era-map-puzzle:answer">
        <Field
          label={S.field.answer}
          id={FIELD_IDS.answer}
          hint={S.field.answerHint}
          error={bad ? S.check.answer(d.answer) : undefined}
        >
          <TextField
            value={d.answer}
            max={ANSWER_INPUT_MAX}
            inputMode="numeric"
            autoComplete="off"
            onChange={(v) => setAnswer(v)}
            data-testid="answer"
          />
        </Field>
        <Field label={S.field.first} hint={S.field.firstHint}>
          <Segmented<'0' | '1'>
            value={String(d.first) as '0' | '1'}
            onValueChange={(v) => setFirst(Number(v) as Side)}
            options={SIDES.map((s) => ({
              value: String(s) as '0' | '1',
              label: S.field.firstOption(sideLetter(s)),
            }))}
            fullWidth
          />
        </Field>
        <Field label={S.field.clue} hint={S.clue.desc[d.clue]}>
          <Segmented<ClueKind>
            value={d.clue}
            onValueChange={(v) => void changeClue(v)}
            options={CLUE_KINDS.map((k) => ({ value: k, label: S.clue.names[k] }))}
            fullWidth
          />
        </Field>
      </Section>
      <Section title={S.field.title} persistKey="era-map-puzzle:title">
        <Field label={S.field.title} id={FIELD_IDS.title}>
          <TextField value={d.title} max={LIMITS.title} onChange={setTitle} />
        </Field>
        {SIDES.map((s) => (
          <Field
            key={s}
            label={S.field.era(sideLetter(s))}
            id={FIELD_IDS.era(s)}
            hint={s === 1 ? S.field.eraHint : undefined}
          >
            <TextField value={d.eras[s]} max={LIMITS.era} onChange={(v) => setEra(s, v)} />
          </Field>
        ))}
      </Section>
      <RouteSection />
    </div>
  );
}
