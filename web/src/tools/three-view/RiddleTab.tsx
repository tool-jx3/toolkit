/** 「謎題」分頁：謎面角度、GM 的備註、玩家的 HTML（標題、一句話、答案）。 */
import { Crosshair } from 'lucide-react';
import { canSeal } from '@/core/interactive/seal';
import { Button, Field, Notice, Section, Segmented, Toggle } from '@/ui';
import { WordsField } from './fields';
import { answerTrouble, LIMIT, usedFaces } from './model';
import { getStage, notify, riddlePose } from './session';
import { step, useDoc, useSession } from './store';
import { S } from './strings';
import { tidyPose } from './views';

const T = S.riddle;

/** 答案欄放不下時當場說 */
const answerError = (answer: string): string | undefined => {
  const t = answerTrouble(answer);
  return t ? (t.kind === 'many' ? T.answerMany(t.extra) : T.answerLong) : undefined;
};

/** 現在看的角度設成謎面 */
export function setRiddleHere(): void {
  const stage = getStage();
  if (!stage) return;
  const { yaw, pitch } = stage.pose();
  step((d) => {
    d.riddle.mode = 'own';
    d.riddle.pose = tidyPose({ yaw, pitch });
  });
  notify({ title: T.setDone(yaw, pitch), tone: 'success', replace: true });
}

export function RiddleTab() {
  const d = useDoc((s) => s.data);
  const solid = useSession((s) => s.solid);
  const webgl = useSession((s) => s.webgl);
  const r = d.riddle;
  const pose = riddlePose(d);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title={T.start} fixed description={T.startHint}>
        <Field label={T.mode}>
          <Segmented
            value={r.mode}
            onValueChange={(mode) => {
              step((doc) => {
                if (mode === 'own') doc.riddle.pose = { ...riddlePose(doc) };
                doc.riddle.mode = mode;
              });
              getStage()?.turnTo(riddlePose(useDoc.getState().data));
            }}
            options={[
              { value: 'auto', label: T.modes.auto },
              { value: 'own', label: T.modes.own },
            ]}
          />
        </Field>
        <p className="m-0 text-xs text-muted tabular-nums" data-testid="riddle-pose">
          {r.mode === 'auto' && solid
            ? T.autoNote(pose.yaw, pose.pitch, solid.hidden.likeness)
            : T.ownNote(pose.yaw, pose.pitch)}
        </p>
        <Button
          icon={<Crosshair />}
          className="self-start"
          disabled={!solid || !webgl}
          onClick={setRiddleHere}
        >
          {T.set}
        </Button>
      </Section>
      <Section title={T.notes} fixed description={T.notesHint}>
        {usedFaces(d).map((f) => (
          <Field key={f} label={S.face[f]}>
            <WordsField
              rows={2}
              value={d.faces[f].note}
              max={LIMIT.note}
              placeholder={T.notePlaceholder}
              testId={`note-${f}`}
              onChange={(doc, v) => {
                doc.faces[f].note = v;
              }}
            />
          </Field>
        ))}
      </Section>
      <Section title={T.player} fixed description={T.playerHint}>
        <Field label={T.title}>
          <WordsField
            value={r.title}
            max={LIMIT.title}
            placeholder={T.titlePlaceholder}
            onChange={(doc, v) => {
              doc.riddle.title = v;
            }}
          />
        </Field>
        <Field label={T.lead}>
          <WordsField
            rows={3}
            value={r.lead}
            max={LIMIT.lead}
            onChange={(doc, v) => {
              doc.riddle.lead = v;
            }}
          />
        </Field>
        <Field label={T.snap} hint={T.snapHint} layout="inline">
          <Toggle
            checked={r.snap}
            onCheckedChange={(v) =>
              step((doc) => {
                doc.riddle.snap = v;
              })
            }
          />
        </Field>
        <Field label={T.showAngle} hint={T.showAngleHint} layout="inline">
          <Toggle
            checked={r.showAngle}
            onCheckedChange={(v) =>
              step((doc) => {
                doc.riddle.showAngle = v;
              })
            }
          />
        </Field>
        <Field label={T.answer} hint={T.answerHint} error={answerError(r.answer)}>
          <WordsField
            rows={2}
            value={r.answer}
            max={LIMIT.answer}
            testId="answer"
            onChange={(doc, v) => {
              doc.riddle.answer = v;
            }}
          />
        </Field>
        {r.answer.trim() ? (
          <>
            <Field label={T.reveal}>
              <WordsField
                rows={3}
                value={r.reveal}
                max={LIMIT.reveal}
                placeholder={S.player.solved}
                onChange={(doc, v) => {
                  doc.riddle.reveal = v;
                }}
              />
            </Field>
            <Notice tone={canSeal() ? 'info' : 'warning'}>{canSeal() ? T.lock : T.lockOff}</Notice>
          </>
        ) : null}
      </Section>
    </div>
  );
}
