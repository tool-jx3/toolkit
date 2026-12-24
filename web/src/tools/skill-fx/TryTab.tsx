/** 試放：選結果、存下一發，或換一招 */
import { Clapperboard } from 'lucide-react';
import { useMemo } from 'react';
import { Button, Chips, Field, Notice, Section, useToast } from '@/ui';
import { MAX_HOLD, rangeOf } from './cast';
import { SAMPLES } from './gallery';
import { tool, wear } from './model';
import type { Fired } from './PlayPad';
import type { Outcome } from './rules';
import { F, type Focus } from './shared';
import { OUTCOME_OPTIONS } from './strings';

const MOVES = SAMPLES.filter((s) => s.shelf === 'skill');
export function Moves({ focus }: { focus: Focus }) {
  const title = tool.use((d) => d.title);
  return (
    <Chips
      aria-label="招式"
      size="md"
      items={MOVES.map((s) => s.name)}
      value={title}
      onPick={(name) => {
        const s = MOVES.find((m) => m.name === name)!;
        tool.edit((d) => wear(d, s.wear()));
        focus.set(tool.now().spell.layers[0]!.id);
      }}
    />
  );
}
export function TryTab({
  focus,
  outcome,
  onOutcome,
  last,
}: {
  focus: Focus;
  outcome: Outcome;
  onOutcome: (o: Outcome) => void;
  /** 剛剛放的那一發 */
  last: Fired | null;
}) {
  const toast = useToast();
  const spell = tool.use((d) => d.spell);
  const marks = tool.use((d) => d.marks);
  const cast = tool.use((d) => d.play === 'cast');
  const cancel = tool.use((d) => d.cast.cancel);
  const aimed = tool.use((d) => !!d.cast.aim);
  const range = useMemo(() => marks && rangeOf(spell, marks), [spell, marks]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="招式" persistKey="skill-fx:moves">
        {!range && <Notice>現在的特效沒有分成蓄力、發射和命中，先挑一招才能試放。</Notice>}
        <Moves focus={focus} />
      </Section>
      {range && (
        <>
          <Section title="試放" persistKey="skill-fx:try">
            <Field label="放出去的結果">
              <Chips
                aria-label="放出去的結果"
                size="md"
                items={OUTCOME_OPTIONS}
                value={outcome}
                onPick={(v) => onOutcome(v as Outcome)}
              />
            </Field>
            <p className="m-0 text-sm text-muted">
              按住越久越強，{range.full.toFixed(1)} 秒蓄滿。蓄力時按 Esc 可以收起來。
            </p>
            <Button
              icon={<Clapperboard />}
              disabled={!last}
              wrap
              onClick={() => {
                if (!last) return;
                tool.edit((d) => {
                  d.cast = {
                    outcome: last.outcome,
                    hold: Math.round(last.hold * 100) / 100,
                    cancel: false,
                    aim: last.aim,
                  };
                  d.play = 'cast';
                });
                toast({
                  title: '已存下這一發',
                  description: '切到別的分頁就看得到，「匯出」存成動畫。',
                  tone: 'success',
                });
              }}
            >
              用剛剛這一發做成動畫
            </Button>
          </Section>
          <Section title="動畫裡的那一發" persistKey="skill-fx:shot">
            <F.Seg
              label="預覽和匯出播哪一個"
              hint={cast ? undefined : '蓄力、發射、三種結果和收起來會一段接一段全部播完。'}
              get={(d) => d.play}
              set={(d, v) => {
                d.play = v;
              }}
              options={[
                { value: 'cast', label: '放一發' },
                { value: 'whole', label: '所有的分段' },
              ]}
            />
            {cast && (
              <>
                <F.Slide
                  label="蓄力幾秒"
                  min={0.1}
                  max={MAX_HOLD}
                  step={0.05}
                  unit="秒"
                  get={(d) => d.cast.hold}
                  set={(d, v) => {
                    d.cast.hold = v;
                  }}
                />
                <F.Switch
                  label="蓄力到一半收起來"
                  get={(d) => d.cast.cancel}
                  set={(d, v) => {
                    d.cast.cancel = v;
                  }}
                />
                {!cancel && (
                  <F.Seg
                    label="結果"
                    get={(d) => d.cast.outcome}
                    set={(d, v) => {
                      d.cast.outcome = v;
                      d.cast.aim = null;
                    }}
                    options={OUTCOME_OPTIONS}
                  />
                )}
                {aimed && !cancel && (
                  <Button
                    onClick={() =>
                      tool.edit((d) => {
                        d.cast.aim = null;
                      })
                    }
                  >
                    瞄準正前方
                  </Button>
                )}
              </>
            )}
          </Section>
        </>
      )}
    </div>
  );
}
