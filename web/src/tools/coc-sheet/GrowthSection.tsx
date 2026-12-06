/**
 * 成長紀錄（2026-12-05，規格 F81～F83、3.16；參考 65256619ko-sudo/TRPG_Char_Maker 的成長記錄改寫）：
 * 每次劇本一筆（劇本名稱、日期、技能／屬性／理智的增減、備註），「套用到角色卡」才改角色卡，套用過的可以「取消套用」。
 * 技能加在「成長」點數（技能值是直接填的就加在技能值）；屬性 7 版加在屬性、6 版加在能力值表的增加分；理智加在目前的理智。
 */
import { Plus, Trash2 } from 'lucide-react';
import {
  Button,
  Field,
  IconButton,
  Section,
  Select,
  type SelectGroup,
  TextArea,
  TextInput,
  useToast,
} from '@/ui';
import { ItemListEditor } from '@/ui/ItemListEditor';
import { OptionalNumberInput } from '@/ui/OptionalNumberInput';
import {
  addGrowthEntry,
  applyGrowth,
  newGrowthItem,
  removeGrowthEntry,
  revertGrowth,
  step,
  updateGrowthEntry,
} from './actions';
import { type GrowthEntry, type Sheet, STAT_KEYS } from './model';
import { skillDisplayName } from './rules';
import { S, STAT_NAMES } from './strings';

const G = S.growth;

/** 對象的名稱（技能名、STR…、理智）；找不到時 null */
export function growthTargetLabel(sheet: Sheet, target: string): string | null {
  if (target === 'san') return G.san;
  if (target.startsWith('stat:')) {
    const k = target.slice(5);
    if (!(STAT_KEYS as readonly string[]).includes(k)) return null;
    return sheet.edition === 6 ? G.stat6(k) : k;
  }
  const skill = sheet.skills.find((s) => s.id === target);
  return skill
    ? skillDisplayName(skill) || S.skills.rowLabel(sheet.skills.indexOf(skill) + 1)
    : null;
}

/** 一筆紀錄的摘要（「偵查 +5、SAN −3」） */
export function growthSummary(sheet: Sheet, e: GrowthEntry): string {
  return e.items
    .filter((i) => i.target && i.delta !== null)
    .map((i) => {
      const d = i.delta as number;
      return `${growthTargetLabel(sheet, i.target) ?? '？'} ${d >= 0 ? '+' : '−'}${Math.abs(d)}`;
    })
    .join('、');
}

function targetOptions(sheet: Sheet): SelectGroup[] {
  return [
    { label: G.san, options: [{ value: 'san', label: G.san }] },
    {
      label: G.statsGroup,
      options: STAT_KEYS.map((k) => ({
        value: `stat:${k}`,
        label: `${sheet.edition === 6 ? G.stat6(k) : k}（${STAT_NAMES[k]}）`,
      })),
    },
    {
      label: G.skillsGroup,
      options: sheet.skills
        .filter((k) => skillDisplayName(k))
        .map((k) => ({ value: k.id, label: skillDisplayName(k) })),
    },
  ];
}

function GrowthDetails({ entry, sheet }: { entry: GrowthEntry; sheet: Sheet }) {
  const toast = useToast();
  const locked = entry.applied;
  const name = entry.scenario.trim() || G.unnamed;
  const options = targetOptions(sheet);
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="growth-details">
      <Field label={G.date}>
        <TextInput
          aria-label={`${G.date}（${name}）`}
          value={entry.date}
          onChange={(e) =>
            updateGrowthEntry(entry.id, (x) => {
              x.date = e.target.value;
            })
          }
        />
      </Field>
      <Field label={G.items} hint={locked ? G.lockedHint : G.deltaHint}>
        <div className="flex min-w-0 flex-col gap-1.5">
          {entry.items.map((item, i) => (
            <div
              key={item.id}
              className="grid min-w-0 grid-cols-[minmax(0,1fr)_4.5rem_auto] items-center gap-1.5"
            >
              <Select
                size="sm"
                aria-label={`${G.target}（${G.itemLabel(i + 1)}）`}
                value={item.target}
                placeholder={G.targetPlaceholder}
                disabled={locked}
                onValueChange={(v) =>
                  step(() =>
                    updateGrowthEntry(entry.id, (x) => {
                      x.items[i].target = v;
                    }),
                  )
                }
                options={options}
              />
              <OptionalNumberInput
                size="sm"
                aria-label={`${G.delta}（${G.itemLabel(i + 1)}）`}
                value={item.delta}
                min={-999}
                max={999}
                fallback={0}
                disabled={locked}
                onChange={(v) =>
                  updateGrowthEntry(entry.id, (x) => {
                    x.items[i].delta = v;
                  })
                }
              />
              <IconButton
                size="sm"
                label={G.removeItem(i + 1)}
                icon={<Trash2 />}
                disabled={locked}
                onClick={() =>
                  step(() =>
                    updateGrowthEntry(entry.id, (x) => {
                      x.items.splice(i, 1);
                    }),
                  )
                }
              />
            </div>
          ))}
          <div>
            <Button
              size="sm"
              variant="secondary"
              icon={<Plus />}
              disabled={locked}
              onClick={() =>
                step(() =>
                  updateGrowthEntry(entry.id, (x) => {
                    x.items.push(newGrowthItem());
                  }),
                )
              }
            >
              {G.addItem}
            </Button>
          </div>
        </div>
      </Field>
      <Field label={G.memo}>
        <TextArea
          aria-label={`${G.memo}（${name}）`}
          rows={2}
          value={entry.memo}
          onChange={(e) =>
            updateGrowthEntry(entry.id, (x) => {
              x.memo = e.target.value;
            })
          }
        />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        {locked ? (
          <Button
            size="sm"
            onClick={() => {
              const r = revertGrowth(entry.id);
              toast({
                title: G.revertedToast,
                description: r.kept ? G.kept(r.kept) : undefined,
                tone: r.kept ? 'warning' : 'success',
              });
            }}
          >
            {G.revert}
          </Button>
        ) : (
          <Button
            size="sm"
            variant="primary"
            disabled={!entry.items.some((i) => i.target && i.delta !== null)}
            onClick={() => {
              const r = applyGrowth(entry.id);
              toast({
                title: G.appliedToast,
                description: r.missing ? G.missing(r.missing) : undefined,
                tone: r.missing ? 'warning' : 'success',
              });
            }}
          >
            {G.apply}
          </Button>
        )}
      </div>
    </div>
  );
}

export function GrowthSection({ sheet }: { sheet: Sheet }) {
  const log = sheet.growthLog ?? [];
  return (
    <Section
      title={`${G.section}（${log.length}）`}
      description={G.hint}
      persistKey="coc-sheet:growth"
    >
      <ItemListEditor<GrowthEntry>
        aria-label={G.aria}
        items={log}
        getId={(e) => e.id}
        getName={(e) => e.scenario}
        placeholder={G.unnamed}
        renameLabel={G.scenario}
        onRename={(id, name) =>
          updateGrowthEntry(id, (e) => {
            e.scenario = name;
          })
        }
        onAdd={() => addGrowthEntry()}
        addLabel={G.add}
        onRemove={removeGrowthEntry}
        confirmRemove={(e) => ({
          title: G.removeTitle(e.scenario.trim() || G.unnamed),
          description: e.applied ? G.removeAppliedDescription : G.removeDescription,
        })}
        renderMeta={(e) =>
          [e.date, e.applied ? G.applied : G.notApplied, growthSummary(sheet, e)]
            .filter(Boolean)
            .join('・')
        }
        renderDetails={(e) => <GrowthDetails entry={e} sheet={sheet} />}
        emptyText={G.empty}
      />
    </Section>
  );
}
