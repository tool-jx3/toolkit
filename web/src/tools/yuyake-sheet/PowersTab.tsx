/**
 * 能力值與特技（規格 F13～F17）：四個能力值、基本特技（名稱、花費、效果、使用）、追加特技與弱點（成對）。
 * 規則書的特技與弱點清單沒有內建，名稱、花費、效果都由使用者填。
 */
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { Button, Field, IconButton, Section, useToast } from '@/ui';
import {
  addExtra,
  addPower,
  patchExtra,
  patchPower,
  removeExtra,
  removePower,
  setStat,
  spendPower,
} from './actions';
import { Area, Num, Text } from './controls';
import {
  type Character,
  numericCost,
  type Power,
  ROW_LIMIT,
  STAT_KEYS,
  STAT_MAX,
  STAT_MIN,
} from './model';
import { S, STAT_LABELS } from './strings';

function UseButton({ power, wonder }: { power: Power; wonder: number }) {
  const toast = useToast();
  const cost = numericCost(power.cost);
  if (cost === null) return null;
  const name = power.name.trim() || S.powers.unnamedPower;
  const short = wonder < cost;
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {short ? (
        <span className="text-xs text-muted">{S.powers.notEnough(wonder, cost)}</span>
      ) : null}
      <Button
        size="sm"
        icon={<Sparkles />}
        aria-label={S.powers.spendLabel(name, cost)}
        disabled={short}
        onClick={() => {
          if (!spendPower(name, cost)) return;
          toast({
            title: S.powers.used(name, cost, wonder - cost),
            tone: 'success',
            duration: 2000,
          });
        }}
      >
        {S.powers.use}
      </Button>
    </div>
  );
}

export function PowersTab({ character: c }: { character: Character }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title={S.stats.title} description={S.stats.hint} fixed>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-4">
          {STAT_KEYS.map((k) => (
            <Field key={k} label={STAT_LABELS[k]}>
              <Num
                value={c.stats[k]}
                onChange={(v) => setStat(k, v)}
                min={STAT_MIN}
                max={STAT_MAX}
              />
            </Field>
          ))}
        </div>
      </Section>

      <Section title={S.powers.title} description={S.powers.hint} fixed>
        {c.powers.length ? (
          <ol aria-label={S.powers.title} className="m-0 flex list-none flex-col gap-3 p-0">
            {c.powers.map((p, idx) => {
              const i = idx + 1;
              return (
                <li
                  key={p.id}
                  className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-surface-2 p-2"
                  data-testid="power-row"
                >
                  <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_5rem_auto] items-end gap-2">
                    <Field label={S.powerCommon.name}>
                      <Text
                        aria-label={S.powers.name(i)}
                        value={p.name}
                        placeholder={S.powerCommon.namePlaceholder}
                        onChange={(e) => patchPower(p.id, { name: e.target.value })}
                      />
                    </Field>
                    <Field label={S.powerCommon.cost}>
                      <Text
                        aria-label={S.powers.cost(i)}
                        value={p.cost}
                        placeholder={S.powerCommon.costPlaceholder}
                        onChange={(e) => patchPower(p.id, { cost: e.target.value })}
                      />
                    </Field>
                    <IconButton
                      label={S.powers.remove(i)}
                      icon={<Trash2 />}
                      onClick={() => removePower(p.id)}
                    />
                  </div>
                  <Field label={S.powerCommon.effect}>
                    <Area
                      aria-label={S.powers.effect(i)}
                      value={p.effect}
                      rows={2}
                      onChange={(e) => patchPower(p.id, { effect: e.target.value })}
                    />
                  </Field>
                  <div className="flex justify-end empty:hidden">
                    <UseButton power={p} wonder={c.resources.wonder} />
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="m-0 text-sm text-muted">{S.powers.empty}</p>
        )}
        <div>
          <Button icon={<Plus />} onClick={addPower} disabled={c.powers.length >= ROW_LIMIT}>
            {S.powers.add}
          </Button>
        </div>
      </Section>

      <Section title={S.extras.title} description={S.extras.hint} fixed>
        {c.extras.length ? (
          <ol aria-label={S.extras.title} className="m-0 flex list-none flex-col gap-3 p-0">
            {c.extras.map((x, idx) => {
              const i = idx + 1;
              return (
                <li
                  key={x.id}
                  className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-surface-2 p-2"
                  data-testid="extra-row"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{S.extras.extraHead(i)}</span>
                    <IconButton
                      label={S.extras.remove(i)}
                      icon={<Trash2 />}
                      onClick={() => removeExtra(x.id)}
                    />
                  </div>
                  <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_5rem] items-end gap-2">
                    <Field label={S.powerCommon.name}>
                      <Text
                        aria-label={S.extras.name(i)}
                        value={x.name}
                        placeholder={S.powerCommon.namePlaceholder}
                        onChange={(e) => patchExtra(x.id, { name: e.target.value })}
                      />
                    </Field>
                    <Field label={S.powerCommon.cost}>
                      <Text
                        aria-label={S.extras.cost(i)}
                        value={x.cost}
                        placeholder={S.powerCommon.costPlaceholder}
                        onChange={(e) => patchExtra(x.id, { cost: e.target.value })}
                      />
                    </Field>
                  </div>
                  <Field label={S.powerCommon.effect}>
                    <Area
                      aria-label={S.extras.effect(i)}
                      value={x.effect}
                      rows={2}
                      onChange={(e) => patchExtra(x.id, { effect: e.target.value })}
                    />
                  </Field>
                  <div className="flex justify-end empty:hidden">
                    <UseButton power={x} wonder={c.resources.wonder} />
                  </div>
                  <div className="flex min-w-0 flex-col gap-2 border-t border-border pt-2">
                    <span className="text-sm font-medium">{S.extras.weaknessHead}</span>
                    <Field label={S.powerCommon.name}>
                      <Text
                        aria-label={S.extras.weakness(i)}
                        value={x.weakness}
                        placeholder={S.powerCommon.weaknessPlaceholder}
                        onChange={(e) => patchExtra(x.id, { weakness: e.target.value })}
                      />
                    </Field>
                    <Field label={S.powerCommon.effect}>
                      <Area
                        aria-label={S.extras.weaknessEffect(i)}
                        value={x.weaknessEffect}
                        rows={2}
                        onChange={(e) => patchExtra(x.id, { weaknessEffect: e.target.value })}
                      />
                    </Field>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="m-0 text-sm text-muted">{S.extras.empty}</p>
        )}
        <div>
          <Button icon={<Plus />} onClick={addExtra} disabled={c.extras.length >= ROW_LIMIT}>
            {S.extras.add}
          </Button>
        </div>
      </Section>
    </div>
  );
}
