/**
 * 屬性與狀態分頁（規格 F17～F27、F75、F76）：8 項屬性（7 版：困難／極限自動算；6 版：能力值表〔基本、增加分、其他、合計、×5〕）、
 * 幸運、移動力、生命值、魔法值、理智、狀態勾選。
 */
import { Checkbox, Field, FieldRow, Section } from '@/ui';
import { OptionalNumberInput } from '@/ui/OptionalNumberInput';
import { setStat6, step, updateSheet } from './actions';
import { AutoNumberField } from './controls';
import { FLAG_KEYS, type FlagKey, type Sheet, STAT_KEYS, type StatKey } from './model';
import { autoDerived, autoLuck, effectiveStats, thresholds } from './rules';
import { S, SHEET, STAT_NAMES } from './strings';

const ST6 = S.stats.col6;

/** 6 版的能力值表（規格 F75）：基本、增加分、其他、合計（×5） */
function StatTable6({ sheet }: { sheet: Sheet }) {
  const total = effectiveStats(sheet);
  const add = sheet.stats6?.add;
  const other = sheet.stats6?.other;
  const head = 'text-center text-xs text-muted';
  return (
    <div
      className="grid min-w-0 grid-cols-[2.6rem_repeat(3,minmax(0,1fr))_3.6rem] items-center gap-x-1.5 gap-y-1"
      data-testid="stat-table-6"
    >
      <span className="text-xs text-muted">{ST6.stat}</span>
      <span className={head}>{ST6.base}</span>
      <span className={head}>{ST6.add}</span>
      <span className={head}>{ST6.other}</span>
      <span className={head}>{ST6.total}</span>
      {STAT_KEYS.map((k) => {
        const t = total[k];
        return (
          <div key={k} className="contents">
            <span className="text-sm font-semibold" title={STAT_NAMES[k]}>
              {k}
            </span>
            <OptionalNumberInput
              size="sm"
              aria-label={`${k} ${ST6.base}`}
              value={sheet.stats[k]}
              min={0}
              max={99}
              onChange={(n) =>
                updateSheet((s) => {
                  s.stats[k] = n;
                })
              }
            />
            <OptionalNumberInput
              size="sm"
              aria-label={`${k} ${ST6.add}`}
              value={add?.[k] ?? null}
              min={-99}
              max={99}
              onChange={(n) => setStat6('add', k, n)}
            />
            <OptionalNumberInput
              size="sm"
              aria-label={`${k} ${ST6.other}`}
              value={other?.[k] ?? null}
              min={-99}
              max={99}
              onChange={(n) => setStat6('other', k, n)}
            />
            <span
              className="flex flex-col items-center text-sm leading-tight tabular-nums"
              data-testid={`stat6-${k}-total`}
            >
              <span className="font-semibold">{S.stats.total6(t)}</span>
              <span className="whitespace-nowrap text-[0.6875rem] text-muted">
                {S.stats.x5(t === null ? null : t * 5)}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

function StatField({ sheet, k }: { sheet: Sheet; k: StatKey }) {
  const v = sheet.stats[k];
  const t = thresholds(v);
  const alias = k === 'INT' ? `（${SHEET.idea}）` : k === 'EDU' ? `（${SHEET.know}）` : '';
  return (
    <Field
      label={`${S.stats.statLabel(k, STAT_NAMES[k])}${alias}`}
      hint={
        <span data-testid={`stat-${k}-thresholds`}>{S.stats.halfFifth(t.hard, t.extreme)}</span>
      }
    >
      <OptionalNumberInput
        value={v}
        min={0}
        max={999}
        onChange={(n) =>
          updateSheet((s) => {
            s.stats[k] = n;
          })
        }
      />
    </Field>
  );
}

const FLAG_LABELS: Record<FlagKey, string> = {
  majorWound: S.stats.majorWound,
  dying: S.stats.dying,
  unconscious: S.stats.unconscious,
  temporary: S.stats.temporary,
  indefinite: S.stats.indefinite,
};

function Flag({ sheet, k }: { sheet: Sheet; k: FlagKey }) {
  return (
    <Checkbox
      checked={sheet.flags[k]}
      label={FLAG_LABELS[k]}
      onCheckedChange={(v) =>
        step(() =>
          updateSheet((s) => {
            s.flags[k] = v;
          }),
        )
      }
    />
  );
}

function Current({
  label,
  value,
  onChange,
  max,
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  max: number;
}) {
  return (
    <Field label={label} hint={S.stats.currentHint}>
      <OptionalNumberInput value={value} onChange={onChange} min={0} max={max} />
    </Field>
  );
}

/** 6 版的屬性區塊：能力值表、幸運（空白＝POW×5）、移動力（不自動算） */
function Characteristics6({ sheet }: { sheet: Sheet }) {
  const luck = autoLuck(sheet);
  return (
    <Section title={S.stats.table6} description={S.stats.table6Hint} fixed>
      <StatTable6 sheet={sheet} />
      <FieldRow columns={2}>
        <AutoNumberField
          label={S.stats.luck}
          value={sheet.luck}
          auto={luck}
          formula={S.stats.luck6Formula}
          max={999}
          onChange={(n) =>
            updateSheet((s) => {
              s.luck = n;
            })
          }
        />
        <Field label={S.stats.mov} hint={S.stats.movHint6}>
          <OptionalNumberInput
            value={sheet.mov}
            min={0}
            max={99}
            onChange={(n) =>
              updateSheet((s) => {
                s.mov = n;
              })
            }
          />
        </Field>
      </FieldRow>
    </Section>
  );
}

export function StatsTab({ sheet }: { sheet: Sheet }) {
  const a = autoDerived(sheet);
  const six = sheet.edition === 6;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {six ? <Characteristics6 sheet={sheet} /> : null}
      {six ? null : (
        <Section title={S.stats.characteristics} description={S.stats.characteristicsHint} fixed>
          <div className="grid grid-cols-2 gap-3">
            {STAT_KEYS.map((k) => (
              <StatField key={k} sheet={sheet} k={k} />
            ))}
          </div>
          <FieldRow columns={2}>
            <Field label={S.stats.luck} hint={S.stats.luckHint}>
              <OptionalNumberInput
                value={sheet.luck}
                min={0}
                max={99}
                onChange={(n) =>
                  updateSheet((s) => {
                    s.luck = n;
                  })
                }
              />
            </Field>
            <AutoNumberField
              label={S.stats.mov}
              value={sheet.mov}
              auto={a.mov}
              formula={S.stats.movFormula}
              max={99}
              onChange={(n) =>
                updateSheet((s) => {
                  s.mov = n;
                })
              }
            />
          </FieldRow>
        </Section>
      )}
      <Section title={S.stats.hp} persistKey="coc-sheet:hp">
        <FieldRow columns={2}>
          <AutoNumberField
            label={S.stats.hpMax}
            value={sheet.hp.max}
            auto={a.hpMax}
            formula={six ? S.stats.hpFormula6 : S.stats.hpFormula}
            max={99}
            onChange={(n) =>
              updateSheet((s) => {
                s.hp.max = n;
              })
            }
          />
          <Current
            label={S.stats.hpNow}
            value={sheet.hp.current}
            max={99}
            onChange={(n) =>
              updateSheet((s) => {
                s.hp.current = n;
              })
            }
          />
        </FieldRow>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {FLAG_KEYS.slice(0, 3).map((k) => (
            <Flag key={k} sheet={sheet} k={k} />
          ))}
        </div>
      </Section>
      <Section title={S.stats.mp} persistKey="coc-sheet:mp">
        <FieldRow columns={2}>
          <AutoNumberField
            label={S.stats.mpMax}
            value={sheet.mp.max}
            auto={a.mpMax}
            formula={six ? S.stats.mpFormula6 : S.stats.mpFormula}
            max={99}
            onChange={(n) =>
              updateSheet((s) => {
                s.mp.max = n;
              })
            }
          />
          <Current
            label={S.stats.mpNow}
            value={sheet.mp.current}
            max={99}
            onChange={(n) =>
              updateSheet((s) => {
                s.mp.current = n;
              })
            }
          />
        </FieldRow>
      </Section>
      <Section title={S.stats.san} persistKey="coc-sheet:san">
        <FieldRow columns={2}>
          <AutoNumberField
            label={S.stats.sanStart}
            value={sheet.san.start}
            auto={a.sanStart}
            formula={six ? S.stats.sanStartFormula6 : S.stats.sanStartFormula}
            max={99}
            onChange={(n) =>
              updateSheet((s) => {
                s.san.start = n;
              })
            }
          />
          <AutoNumberField
            label={S.stats.sanMax}
            value={sheet.san.max}
            auto={a.sanMax}
            formula={S.stats.sanMaxFormula}
            max={99}
            onChange={(n) =>
              updateSheet((s) => {
                s.san.max = n;
              })
            }
          />
        </FieldRow>
        <Current
          label={S.stats.sanNow}
          value={sheet.san.current}
          max={99}
          onChange={(n) =>
            updateSheet((s) => {
              s.san.current = n;
            })
          }
        />
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {FLAG_KEYS.slice(3).map((k) => (
            <Flag key={k} sheet={sheet} k={k} />
          ))}
        </div>
      </Section>
      {six ? null : (
        <Section title={S.stats.luck} persistKey="coc-sheet:luck">
          <Current
            label={S.stats.luckNow}
            value={sheet.luckNow}
            max={99}
            onChange={(n) =>
              updateSheet((s) => {
                s.luckNow = n;
              })
            }
          />
        </Section>
      )}
    </div>
  );
}
