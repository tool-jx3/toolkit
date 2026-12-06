/** 「技能」分頁（規格 F32～F46）：技能清單（新增、複製、刪除、前後移）與選取的那一格的欄位 */
import { ArrowDown, ArrowUp, Copy, Plus, Tags, Trash2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  Button,
  Field,
  FieldRow,
  IconButton,
  MenuButton,
  Notice,
  Section,
  Segmented,
  Select,
  TextArea,
  TextInput,
  Toggle,
  useToast,
} from '@/ui';
import { IconPicker } from './IconPicker';
import { KeywordPicker } from './KeywordPicker';
import { useKeywordSuggest } from './KeywordSuggest';
import { insertMark, unknownMarks } from './markup';
import {
  ATTACK_TYPES,
  ATTR_IDS,
  type AttrId,
  attrOf,
  currentCard,
  FRAMES,
  type FrameLevel,
  GUARD_KINDS,
  guardStrikes,
  LEN,
  RANGE,
  SKILL_KINDS,
  SKILL_LIMIT,
  type Skill,
} from './model';
import { NumF, RefIcon, TextF } from './parts';
import {
  activePack,
  addSkill,
  duplicateSkill,
  gesture,
  moveSkill,
  packStatusOf,
  removeSkill,
  selectedSkillId,
  selectSkill,
  updateSkill,
  useDoc,
  useLibrary,
  usePrefs,
} from './store';
import { S } from './strings';

function kindLabel(s: Skill): string {
  return S.skills.kinds[s.kind];
}

function rowName(s: Skill, keywordName: (id: string) => string): string {
  if (s.kind === 'keyword') return keywordName(s.keywordId) || S.skills.kinds.keyword;
  return s.name.trim() || s.label.trim() || kindLabel(s);
}

function SkillList() {
  const card = useDoc((s) => currentCard(s.data));
  const keywords = useDoc((s) => s.data.keywords);
  const attrs = useDoc((s) => s.data.attrs);
  const prefs = usePrefs((p) => p.data);
  const sel = selectedSkillId(card, prefs);
  const toast = useToast();
  const full = card.skills.length >= SKILL_LIMIT;
  const kwName = (id: string) => keywords.find((k) => k.id === id)?.name ?? '';
  return (
    <Section
      title={S.tabs.skills}
      description={`${card.skills.length}／${SKILL_LIMIT}`}
      persistKey="skill-card:skill-list"
      actions={
        <MenuButton
          label={S.skills.add}
          icon={<Plus />}
          size="sm"
          variant="secondary"
          items={SKILL_KINDS.map((k) => ({
            label: S.skills.kinds[k],
            disabled: full,
            onSelect: () => {
              if (!addSkill(k)) toast({ title: S.skills.full(SKILL_LIMIT), tone: 'warning' });
            },
          }))}
        />
      }
    >
      {card.skills.length ? (
        <ul
          aria-label={S.skills.listLabel}
          className="m-0 flex max-h-72 list-none flex-col gap-1 overflow-y-auto p-0"
        >
          {card.skills.map((s, i) => {
            const name = rowName(s, kwName);
            const color =
              s.kind === 'attack' || s.kind === 'defense' ? attrOf(attrs, s.attr).color : '#8a6a4a';
            return (
              <li key={s.id} className="flex min-w-0 items-center gap-1">
                <button
                  type="button"
                  aria-current={s.id === sel ? 'true' : undefined}
                  onClick={() => selectSkill(card.id, s.id)}
                  className={`flex min-w-0 flex-1 items-center gap-2 rounded-md border px-2 py-1.5 text-left text-sm focus-visible:focus-ring ${
                    s.id === sel
                      ? 'border-accent bg-accent-soft'
                      : 'border-border bg-surface-2 hover:bg-surface-3'
                  }`}
                >
                  <span className="h-4 w-1 shrink-0 rounded-full" style={{ background: color }} />
                  <span className="min-w-0 flex-1 truncate">{name}</span>
                  <span className="shrink-0 text-xs text-muted">{kindLabel(s)}</span>
                </button>
                <IconButton
                  label={S.skills.moveUp(name)}
                  icon={<ArrowUp />}
                  size="sm"
                  variant="ghost"
                  disabled={i === 0}
                  onClick={() => moveSkill(s.id, -1)}
                />
                <IconButton
                  label={S.skills.moveDown(name)}
                  icon={<ArrowDown />}
                  size="sm"
                  variant="ghost"
                  disabled={i === card.skills.length - 1}
                  onClick={() => moveSkill(s.id, 1)}
                />
                <IconButton
                  label={S.skills.remove(name)}
                  icon={<Trash2 />}
                  size="sm"
                  variant="ghost"
                  onClick={() => removeSkill(s.id)}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">{S.skills.empty}</p>
      )}
      <p className="m-0 text-xs text-muted">{S.skills.selectHint}</p>
    </Section>
  );
}

/** 說明欄＋「插入關鍵字」 */
function DescField({ skill }: { skill: Skill }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const keywords = useDoc((s) => s.data.keywords);
  const pack = activePack(useLibrary((l) => l.data));
  const packStatus = packStatusOf(pack);
  const ctx = useMemo(() => ({ keywords, packStatus }), [keywords, packStatus]);
  const unknown = unknownMarks(skill.desc, ctx);
  /* 打 [ 時的建議（F45） */
  const suggest = useKeywordSuggest({
    textarea: ref,
    ctx,
    apply: (text) => {
      if (text.length > LEN.desc) return false;
      updateSkill(skill.id, (s) => {
        s.desc = text;
      });
      return true;
    },
  });
  const insert = (name: string) => {
    const el = ref.current;
    const start = el?.selectionStart ?? skill.desc.length;
    const end = el?.selectionEnd ?? start;
    const r = insertMark(skill.desc, start, end, name);
    if (r.text.length > LEN.desc) return;
    updateSkill(skill.id, (s) => {
      s.desc = r.text;
    });
    requestAnimationFrame(() => {
      const t = ref.current;
      if (!t) return;
      t.focus();
      t.setSelectionRange(r.caret, r.caret);
    });
  };
  return (
    <Field
      label={S.skills.desc}
      hint={S.skills.descHint}
      labelSuffix={
        <Button
          ref={button}
          size="sm"
          variant="ghost"
          icon={<Tags />}
          onClick={() => setOpen(true)}
        >
          {S.skills.insertKeyword}
        </Button>
      }
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="relative min-w-0">
          <TextArea
            ref={ref}
            value={skill.desc}
            rows={6}
            maxLength={LEN.desc}
            data-testid="skill-desc"
            {...suggest.inputProps}
            onFocus={gesture.begin}
            onBlur={() => {
              suggest.close();
              gesture.commit();
            }}
            onChange={(e) => {
              updateSkill(skill.id, (s) => {
                s.desc = e.target.value;
              });
              suggest.afterChange(e);
            }}
          />
          {suggest.list}
        </div>
        <p className="sr-only" role="status">
          {suggest.status}
        </p>
        {unknown.length ? <Notice tone="warning">{S.skills.unknown(unknown)}</Notice> : null}
        <KeywordPicker
          open={open}
          onOpenChange={setOpen}
          onPick={insert}
          returnFocus={button.current}
        />
      </div>
    </Field>
  );
}

function AttrSelect({
  value,
  onChange,
  label,
}: {
  value: AttrId;
  onChange: (v: AttrId) => void;
  label: string;
}) {
  const attrs = useDoc((s) => s.data.attrs);
  return (
    <Field label={label}>
      <Select<AttrId>
        value={value}
        onValueChange={onChange}
        options={[
          ...ATTR_IDS.map((id, i) => ({ value: id as AttrId, label: attrs[i].name })),
          { value: 'none' as AttrId, label: attrOf(attrs, 'none').name },
        ]}
      />
    </Field>
  );
}

function ActiveFields({ s }: { s: Skill }) {
  const up = (fn: (x: Skill) => void) => updateSkill(s.id, fn);
  const showAttack = s.kind === 'attack' || guardStrikes(s.defense);
  return (
    <>
      <AttrSelect
        label={S.skills.attr}
        value={s.attr}
        onChange={(v) =>
          up((x) => {
            x.attr = v;
          })
        }
      />
      {s.kind === 'defense' ? (
        <>
          <Field label={S.skills.defense}>
            <Select
              value={s.defense}
              onValueChange={(v) =>
                up((x) => {
                  x.defense = v;
                })
              }
              options={GUARD_KINDS.map((t) => ({ value: t, label: S.skills.guardKinds[t] }))}
            />
          </Field>
          <Field label={S.skills.defenseIcon} layout="inline">
            <Toggle
              checked={s.defenseIcon}
              onCheckedChange={(v) =>
                up((x) => {
                  x.defenseIcon = v;
                })
              }
            />
          </Field>
        </>
      ) : null}
      {showAttack ? (
        <Field label={s.kind === 'defense' ? S.skills.attackCounter : S.skills.attack}>
          <Segmented
            value={s.attack}
            onValueChange={(v) =>
              up((x) => {
                x.attack = v;
              })
            }
            options={ATTACK_TYPES.map((t) => ({ value: t, label: S.card.attack[t] }))}
            fullWidth
          />
        </Field>
      ) : null}
      <Field label={S.skills.frame} hint={S.skills.frameHint}>
        <Segmented<string>
          value={String(s.frame)}
          onValueChange={(v) =>
            up((x) => {
              x.frame = Number(v) as FrameLevel;
            })
          }
          options={FRAMES.map((f) => ({ value: String(f), label: S.skills.frameLevels[f] }))}
          fullWidth
        />
      </Field>
      <FieldRow columns={2}>
        <NumF
          label={S.skills.basePower}
          value={s.basePower}
          range={RANGE.basePower}
          onChange={(v) =>
            up((x) => {
              x.basePower = v;
            })
          }
        />
        <NumF
          label={S.skills.coinPower}
          value={s.coinPower}
          range={RANGE.coinPower}
          onChange={(v) =>
            up((x) => {
              x.coinPower = v;
            })
          }
        />
      </FieldRow>
      <FieldRow columns={2}>
        <NumF
          label={S.skills.coins}
          hint={S.skills.coinsHint}
          value={s.coins}
          range={RANGE.coins}
          onChange={(v) =>
            up((x) => {
              x.coins = v;
            })
          }
        />
        <NumF
          label={S.skills.level}
          value={s.level}
          range={RANGE.level}
          onChange={(v) =>
            up((x) => {
              x.level = v;
            })
          }
        />
      </FieldRow>
      <FieldRow columns={2}>
        <NumF
          label={S.skills.weight}
          value={s.weight}
          range={RANGE.weight}
          onChange={(v) =>
            up((x) => {
              x.weight = v;
            })
          }
        />
        <NumF
          label={S.skills.amount}
          value={s.amount}
          range={RANGE.amount}
          onChange={(v) =>
            up((x) => {
              x.amount = v;
            })
          }
        />
      </FieldRow>
      <IconPicker
        label={S.skills.image}
        hint={S.skills.imageHint}
        value={s.image}
        color="#fffaf0"
        onChange={(v) =>
          up((x) => {
            x.image = v;
          })
        }
        sources={['upload', 'mine', 'shape']}
      />
    </>
  );
}

const REQ_KEYS = ['first', 'second'] as const;

function PassiveFields({ s }: { s: Skill }) {
  const attrs = useDoc((st) => st.data.attrs);
  return (
    <Field label={S.skills.reqs} hint={S.skills.reqsHint}>
      <div className="flex min-w-0 flex-col gap-3">
        {s.reqs.map((r, ri) => (
          <div
            key={REQ_KEYS[ri]}
            className="flex min-w-0 flex-col gap-1.5 rounded-md border border-border p-2"
          >
            <TextInput
              aria-label={S.skills.reqLabel(ri)}
              value={r.label}
              maxLength={LEN.reqLabel}
              onFocus={gesture.begin}
              onBlur={gesture.commit}
              onChange={(e) =>
                updateSkill(s.id, (x) => {
                  x.reqs[ri].label = e.target.value;
                })
              }
            />
            <div className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-1.5">
              {ATTR_IDS.map((id, ai) => (
                <NumF
                  key={id}
                  label={attrs[ai].name}
                  value={r.counts[ai]}
                  range={RANGE.req}
                  onChange={(v) =>
                    updateSkill(s.id, (x) => {
                      x.reqs[ri].counts[ai] = v;
                    })
                  }
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Field>
  );
}

function KeywordFields({ s }: { s: Skill }) {
  const keywords = useDoc((st) => st.data.keywords);
  const kw = keywords.find((k) => k.id === s.keywordId);
  return (
    <Field label={S.skills.keyword} hint={S.skills.keywordHint}>
      <div className="flex min-w-0 items-center gap-2">
        {kw ? <RefIcon value={kw.icon} color={kw.color} size={22} /> : null}
        <Select<string>
          value={s.keywordId || '__none'}
          onValueChange={(v) =>
            updateSkill(s.id, (x) => {
              x.keywordId = v === '__none' ? '' : v;
            })
          }
          options={[
            { value: '__none', label: S.skills.keywordNone },
            ...keywords.map((k) => ({ value: k.id, label: k.name || S.keywords.unnamed })),
          ]}
          className="min-w-0 flex-1"
        />
      </div>
    </Field>
  );
}

function SkillEditor() {
  const card = useDoc((s) => currentCard(s.data));
  const prefs = usePrefs((p) => p.data);
  const sel = selectedSkillId(card, prefs);
  const s = card.skills.find((x) => x.id === sel);
  const toast = useToast();
  if (!s) return null;
  const up = (fn: (x: Skill) => void) => updateSkill(s.id, fn);
  const title =
    s.kind === 'keyword' ? S.skills.kinds.keyword : s.name.trim() || S.skills.kinds[s.kind];
  return (
    <Section
      title={S.skills.editTitle(title)}
      persistKey="skill-card:skill-edit"
      actions={
        <IconButton
          label={S.skills.duplicate}
          icon={<Copy />}
          size="sm"
          variant="ghost"
          onClick={() => {
            if (!duplicateSkill(s.id))
              toast({ title: S.skills.full(SKILL_LIMIT), tone: 'warning' });
          }}
        />
      }
    >
      <Field label={S.skills.kind}>
        <Select
          value={s.kind}
          onValueChange={(v) =>
            up((x) => {
              x.kind = v;
            })
          }
          options={SKILL_KINDS.map((k) => ({ value: k, label: S.skills.kinds[k] }))}
        />
      </Field>
      {s.kind !== 'keyword' ? (
        <FieldRow columns={2}>
          <TextF
            label={S.skills.label}
            value={s.label}
            max={LEN.label}
            onChange={(v) =>
              up((x) => {
                x.label = v;
              })
            }
          />
          <TextF
            label={S.skills.name}
            value={s.name}
            max={LEN.skillName}
            onChange={(v) =>
              up((x) => {
                x.name = v;
              })
            }
          />
        </FieldRow>
      ) : null}
      {s.kind === 'attack' || s.kind === 'defense' ? <ActiveFields s={s} /> : null}
      {s.kind === 'passive' ? <PassiveFields s={s} /> : null}
      {s.kind === 'keyword' ? <KeywordFields s={s} /> : null}
      {s.kind === 'note' ? (
        <IconPicker
          label={S.skills.noteIcon}
          value={s.image}
          onChange={(v) =>
            up((x) => {
              x.image = v;
            })
          }
          sources={['shape', 'upload', 'mine', 'pack']}
          packDirs={['status-effect', 'root']}
        />
      ) : null}
      {s.kind !== 'keyword' ? <DescField skill={s} /> : null}
    </Section>
  );
}

export function SkillsTab() {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <SkillList />
      <SkillEditor />
    </div>
  );
}
