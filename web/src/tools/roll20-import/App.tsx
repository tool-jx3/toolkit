/** Roll20 角色卡匯入：一批角色 → 貼到 Roll20 就填好的文字。規格：docs/refactor/specs/roll20-import.md */
import {
  ClipboardPaste,
  Copy,
  Download,
  FileCode2,
  FileUp,
  Plus,
  Table2,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { create } from 'zustand';
import { copyText, downloadText, pickFiles, readAsText } from '@/core/files';
import {
  Button,
  Field,
  Notice,
  Section,
  Segmented,
  Select,
  Tabs,
  TextArea,
  Toggle,
  useToast,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { FIELDS, type FieldDef, WEAPON_PARTS } from './fields';
import {
  type Character,
  LEN,
  MAX_CHARACTERS,
  MAX_WEAPONS,
  type Method,
  methodOf,
  methodsOf,
  newCharacter,
  newWeapon,
  SHEETS,
  tool,
} from './model';
import { MOD_SCRIPT } from './modScript';
import { derived, type Plan, planOf, textFor } from './plan';
import { fromNpcStore, looksOld, NPC_STORE, readAny, toSeventh, toTable, toTsv } from './read';
import {
  METHOD_LABEL,
  METHOD_NOTE,
  nameOf,
  noteLines,
  SHEET_HINT,
  SHEET_LABEL,
  STEPS,
  samples,
  USAGE,
} from './strings';

const F = createDocFields(tool);
/** 選了哪個角色、在哪一頁（不存檔、不進復原） */
const useView = create<{ tab: string; picked: string | null; paste: string }>(() => ({
  tab: 'read',
  picked: null,
  paste: '',
}));

function useCopy() {
  const toast = useToast();
  return async (text: string, done: string) => {
    const ok = await copyText(text).then(
      (v) => v !== false,
      () => false,
    );
    toast(
      ok
        ? { title: done, tone: 'success', replace: true }
        : { title: '複製失敗，瀏覽器擋住了剪貼簿', tone: 'danger' },
    );
  };
}

/* ---------- 讀入 ---------- */

const localNpcs = (): Character[] => {
  try {
    return fromNpcStore(localStorage.getItem(NPC_STORE));
  } catch {
    return [];
  }
};

function ReadTab() {
  const paste = useView((s) => s.paste);
  const other = tool.use((d) => d.sheet === 'other');
  const toast = useToast();
  const copy = useCopy();
  const [npcs] = useState(localNpcs);
  const [ignored, setIgnored] = useState<string[]>([]);
  const add = (list: Character[], replace = false): void => {
    if (!list.length) return;
    const room = replace ? MAX_CHARACTERS : MAX_CHARACTERS - tool.now().characters.length;
    if (room <= 0) {
      toast({ title: `最多 ${MAX_CHARACTERS} 個角色`, tone: 'warning' });
      return;
    }
    const taken = list.slice(0, room);
    tool.edit((d) => {
      if (replace) d.characters = [];
      d.characters.push(...taken);
    });
    useView.setState({ picked: taken[0]!.id });
    toast({
      title:
        taken.length < list.length
          ? `已加入 ${taken.length} 個，超過 ${MAX_CHARACTERS} 個的沒有加入`
          : `已加入 ${taken.length} 個角色`,
      tone: taken.length < list.length ? 'warning' : 'success',
      replace: true,
    });
  };
  const read = (text: string, replace: boolean): void => {
    const got = readAny(text, other);
    if (!got) {
      setIgnored([]);
      toast({ title: '讀不出角色：表格要有一列標題，或貼 CCFOLIA 的角色', tone: 'danger' });
      return;
    }
    setIgnored(got.ignored);
    add(got.characters, replace);
    useView.setState({ paste: '' });
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="貼上角色" fixed>
        <Field
          label="試算表或 CCFOLIA 角色"
          hint="從試算表複製一塊直接貼上，第一列或第一欄是標題。"
        >
          <TextArea
            rows={8}
            value={paste}
            data-testid="r20-paste"
            placeholder={'姓名\t職業\tSTR\tCON\t偵查\t聆聽\n沈雨青\t記者\t45\t55\t60\t40'}
            onChange={(e) => useView.setState({ paste: e.target.value })}
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            icon={<ClipboardPaste />}
            disabled={!paste.trim()}
            data-testid="r20-add"
            onClick={() => read(paste, false)}
          >
            加入
          </Button>
          <Button
            disabled={!paste.trim()}
            data-testid="r20-replace"
            onClick={() => read(paste, true)}
          >
            換掉全部
          </Button>
          <Button
            icon={<FileUp />}
            onClick={async () => {
              const [file] = await pickFiles({ accept: '.csv,.tsv,.txt,.json' });
              if (file) useView.setState({ paste: await readAsText(file) });
            }}
          >
            開啟檔案
          </Button>
        </div>
        {ignored.length ? (
          <Notice tone="warning">
            <span data-testid="r20-ignored">這些標題看不懂，沒有讀：{ignored.join('、')}</span>
          </Notice>
        ) : null}
      </Section>
      <Section title="其他來源" fixed>
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Users />}
            disabled={!npcs.length}
            data-testid="r20-npcs"
            onClick={() => add(localNpcs())}
          >
            {npcs.length ? `CoC NPC 產生器的 ${npcs.length} 個` : 'CoC NPC 產生器（還沒有）'}
          </Button>
          <Button icon={<Plus />} data-testid="r20-samples" onClick={() => add(samples())}>
            放三個範例
          </Button>
          <Button
            icon={<Table2 />}
            data-testid="r20-template"
            onClick={() => void copy(toTsv(toTable([])), '已複製空白表格，貼到試算表裡填')}
          >
            複製空白表格
          </Button>
        </div>
      </Section>
    </div>
  );
}

/* ---------- 角色 ---------- */

const BY_SHEET = new Set(['mov', 'damage_bonus', 'build']);
function CharacterFields({ index, defs }: { index: number; defs: readonly FieldDef[] }) {
  const c = tool.use((d) => d.characters[index]);
  const pulp = tool.use((d) => d.pulp);
  const auto = useMemo(() => (c ? derived(c, pulp) : null), [c, pulp]);
  const hint = (key: string): string | undefined => {
    if (BY_SHEET.has(key)) return '自動';
    const v = key === 'hp' || key === 'mp' || key === 'san' ? auto?.[key] : undefined;
    if (key === 'san_start')
      return c?.fields.san || (auto?.san != null ? `${auto.san}` : undefined);
    return v == null ? undefined : `${v}`;
  };
  return defs.map((def) => (
    <F.Text
      key={def.key}
      label={def.label}
      rows={def.rows}
      placeholder={hint(def.key)}
      maxLength={def.rows ? LEN.long : LEN.short}
      testId={`r20-f-${def.key}`}
      get={(d) => d.characters[index]?.fields[def.key] ?? ''}
      set={(d, v) => {
        const c = d.characters[index];
        if (!c) return;
        if (v) c.fields[def.key] = v;
        else delete c.fields[def.key];
      }}
    />
  ));
}
const group = (g: FieldDef['group']): FieldDef[] => FIELDS.filter((d) => d.group === g);
const GRID = 'grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4';

function EditTab() {
  const list = tool.use((d) => d.characters);
  const picked = useView((s) => s.picked);
  const at = pickedIndex(list, picked);
  const c = list[at];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`角色（${list.length}）`} fixed>
        <PickList
          aria-label="角色"
          data-testid="r20-list"
          items={list}
          selectedId={c?.id ?? null}
          onSelect={(id) => useView.setState({ picked: id })}
          onItems={(fn) => tool.edit((d) => fn(d.characters))}
          create={() => newCharacter({ fields: { name: `NPC ${list.length + 1}` } })}
          name={(x) => nameOf(x)}
          meta={(x) => x.fields.occupation ?? ''}
          max={MAX_CHARACTERS}
          addLabel="加一個角色"
          removeLabel="刪掉選取的角色"
          empty="還沒有角色。到「讀入」貼上，或在這裡加一個。"
        />
      </Section>
      {c ? (
        <div key={c.id} className="flex min-w-0 flex-col gap-4">
          <Section title="基本資料" persistKey="r20:info">
            <div className="grid grid-cols-2 gap-3">
              <CharacterFields index={at} defs={group('info')} />
            </div>
          </Section>
          <Section
            title="能力值"
            persistKey="r20:stat"
            description="填 7 版的數值（×5 之後）。灰字是沒填時用的值。"
          >
            <div className={GRID}>
              <CharacterFields index={at} defs={group('stat')} />
            </div>
            <div className={GRID}>
              <CharacterFields index={at} defs={group('derived')} />
            </div>
          </Section>
          <Section title="技能" persistKey="r20:skills">
            <F.Text
              label="一行一個，名稱後面寫數值"
              rows={8}
              maxLength={LEN.skills}
              placeholder={'偵查 60\n聆聽 45\n攝影 50'}
              testId="r20-skills"
              get={(d) => d.characters[at]?.skills ?? ''}
              set={(d, v) => {
                if (d.characters[at]) d.characters[at].skills = v;
              }}
            />
          </Section>
          <Section title={`武器（${c.weapons.length}）`} persistKey="r20:weapons">
            <Weapons at={at} />
          </Section>
          <Section title="背景與物品" persistKey="r20:story" defaultOpen={false}>
            <CharacterFields index={at} defs={group('story')} />
          </Section>
          <Section title="備註與其他屬性" persistKey="r20:memo" defaultOpen={false}>
            <CharacterFields index={at} defs={group('memo')} />
            <F.Text
              label="其他屬性"
              hint="一行一個「屬性名稱=值」，照原樣寫進角色卡。"
              rows={3}
              maxLength={LEN.extra}
              placeholder="armor=2"
              testId="r20-extra"
              get={(d) => d.characters[at]?.extra ?? ''}
              set={(d, v) => {
                if (d.characters[at]) d.characters[at].extra = v;
              }}
            />
          </Section>
        </div>
      ) : null}
    </div>
  );
}

const WEAPON_SKILLS = ['鬥毆', '手槍', '步槍', '投擲'];
function Weapons({ at }: { at: number }) {
  const weapons = tool.use((d) => d.characters[at]?.weapons ?? NONE);
  const [picked, setPicked] = useState<string | null>(null);
  const n = pickedIndex(weapons, picked);
  return (
    <>
      <PickList
        aria-label="武器"
        data-testid="r20-weapons"
        items={weapons}
        selectedId={weapons[n]?.id ?? null}
        onSelect={setPicked}
        onItems={(fn) =>
          tool.edit((d) => {
            if (d.characters[at]) fn(d.characters[at].weapons);
          })
        }
        create={() => newWeapon({ name: '小刀', skill: '鬥毆', damage: '1D4+DB' })}
        name={(w) => w.name || '沒有名稱'}
        meta={(w) => w.damage}
        max={MAX_WEAPONS}
        addLabel="加一把武器"
        removeLabel="刪掉選取的武器"
        empty="沒有武器。"
      />
      {weapons[n] ? (
        <div className="grid grid-cols-2 gap-3">
          {WEAPON_PARTS.map((p) => (
            <F.Text
              key={p.key}
              label={p.label}
              maxLength={LEN.short}
              testId={`r20-w-${p.key}`}
              placeholder={
                p.key === 'skill' ? WEAPON_SKILLS.join('、') : p.key === 'damage' ? '1D6+DB' : ''
              }
              get={(d) => d.characters[at]?.weapons[n]?.[p.key] ?? ''}
              set={(d, v) => {
                const w = d.characters[at]?.weapons[n];
                if (w) w[p.key] = v;
              }}
            />
          ))}
        </div>
      ) : null}
    </>
  );
}
const NONE: never[] = [];

/* ---------- 右邊 ---------- */

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-3">
      <h2 className="m-0 text-base font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Target({ method }: { method: Method }) {
  const d = tool.use((x) => x);
  return (
    <Panel title="貼到哪裡">
      <Field label="Roll20 的角色卡" hint={SHEET_HINT[d.sheet]}>
        <Select
          value={d.sheet}
          data-testid="r20-sheet"
          options={SHEETS.map((value) => ({ value, label: SHEET_LABEL[value] }))}
          onValueChange={(v) =>
            tool.edit((x) => {
              x.sheet = v as typeof x.sheet;
            })
          }
        />
      </Field>
      <Field label="方法" hint={METHOD_NOTE[method]}>
        <Segmented<Method>
          aria-label="方法"
          fullWidth
          value={method}
          onValueChange={(v) =>
            tool.edit((x) => {
              x.method = v;
            })
          }
          options={methodsOf(d.sheet).map((value) => ({ value, label: METHOD_LABEL[value] }))}
        />
      </Field>
      {method !== 'json' ? (
        <Field label="寫進哪個角色">
          <Segmented
            aria-label="寫進哪個角色"
            fullWidth
            value={d.target}
            onValueChange={(v) =>
              tool.edit((x) => {
                x.target = v;
              })
            }
            options={[
              { value: 'name', label: method === 'mod' ? '同名的，沒有就建立' : '同名的' },
              { value: 'token', label: '選取的棋子' },
            ]}
          />
        </Field>
      ) : null}
      {d.sheet === 'english' ? (
        <F.Seg
          label="年代"
          {...F.on('era')}
          options={[
            { value: 'classic', label: '1920 年代' },
            { value: 'modern', label: '現代' },
          ]}
        />
      ) : null}
      {d.sheet !== 'other' ? (
        <Field
          label="低俗克蘇魯（HP 兩倍）"
          hint={method === 'json' ? '角色卡上的「低俗克蘇魯」要自己勾。' : undefined}
          layout="inline"
        >
          <Toggle
            checked={d.pulp}
            onCheckedChange={(v) =>
              tool.edit((x) => {
                x.pulp = v;
              })
            }
          />
        </Field>
      ) : null}
    </Panel>
  );
}

function Written({ plan }: { plan: Plan }) {
  const rows = [...plan.main, ...plan.rows.flat(), ...plan.late];
  return (
    <details className="min-w-0 rounded-lg border border-border bg-surface p-3">
      <summary className="cursor-pointer text-base font-bold" data-testid="r20-written">
        「{plan.name || '沒有名字'}」會寫進去的內容（{rows.length} 格）
      </summary>
      <div className="mt-3 max-h-96 overflow-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="p-1.5 font-medium">欄位</th>
              <th className="p-1.5 font-medium">值</th>
              <th className="p-1.5 font-medium">Roll20 的屬性</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={`${e.attr}:${e.label}`} className="border-t border-border align-top">
                <td className="p-1.5 whitespace-nowrap">{e.label}</td>
                <td className="p-1.5 break-all whitespace-pre-wrap">{e.value}</td>
                <td className="p-1.5 font-mono text-xs break-all text-muted">
                  {e.attr.replace('-ROW-', '…')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function Output() {
  const d = tool.use((x) => x);
  const picked = useView((s) => s.picked);
  const method = methodOf(d);
  const copy = useCopy();
  const plans = useMemo(
    () => d.characters.map((c) => ({ c, plan: planOf(c, d, method) })),
    [d, method],
  );
  const at = pickedIndex(d.characters, picked);
  const old = d.sheet === 'other' ? 0 : d.characters.filter(looksOld).length;
  const text = (p: Plan) => textFor(p, method, d.target);
  const all = () => plans.map((x) => text(x.plan)).join('\n');
  const nameless = d.target === 'name' && method === 'mod';
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Target method={method} />
      <Panel title="步驟">
        <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5 text-sm">
          {STEPS[method].map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
        {method === 'mod' ? (
          <div className="flex flex-wrap gap-2">
            <Button
              icon={<FileCode2 />}
              data-testid="r20-script"
              onClick={() => void copy(MOD_SCRIPT, '已複製指令碼')}
            >
              複製指令碼
            </Button>
            <Button
              variant="ghost"
              icon={<Download />}
              onClick={() => downloadText(MOD_SCRIPT, 'trpg-toolkit-roll20-import.js')}
            >
              存成檔案
            </Button>
          </div>
        ) : null}
      </Panel>
      <Panel title={`要貼的內容（${plans.length} 個角色）`}>
        {old ? (
          <Notice
            tone="warning"
            action={
              <Button
                size="sm"
                data-testid="r20-seventh"
                onClick={() =>
                  tool.edit((x) => {
                    for (const c of x.characters) if (looksOld(c)) toSeventh(c);
                  })
                }
              >
                換成 7 版
              </Button>
            }
          >
            有 {old} 個角色的能力值像 6 版（都在 30 以下）。換成 7 版會乘以 5，HP 等重新算。
          </Notice>
        ) : null}
        {plans.length ? (
          <>
            <div className="flex flex-wrap gap-2">
              {method === 'mod' && d.target === 'name' ? (
                <Button
                  variant="primary"
                  icon={<Copy />}
                  data-testid="r20-copy-all"
                  onClick={() => void copy(all(), `已複製 ${plans.length} 個角色`)}
                >
                  複製全部
                </Button>
              ) : null}
              <Button
                icon={<Table2 />}
                data-testid="r20-copy-table"
                onClick={() =>
                  void copy(toTsv(toTable(d.characters)), '已複製成表格，可以貼到試算表')
                }
              >
                複製成試算表
              </Button>
            </div>
            <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="r20-out">
              {plans.map(({ c, plan }) => {
                const notes = noteLines(plan.notes);
                if (nameless && !plan.name) notes.unshift('沒有姓名，不會匯入');
                return (
                  <li
                    key={c.id}
                    className="flex min-w-0 flex-col gap-1.5 rounded-md border border-border bg-surface-2 p-2"
                  >
                    <div className="flex min-w-0 items-center justify-between gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="min-w-0 truncate font-semibold"
                        onClick={() => useView.setState({ picked: c.id, tab: 'edit' })}
                      >
                        {nameOf(c)}
                      </Button>
                      <Button
                        size="sm"
                        icon={<Copy />}
                        aria-label={`複製「${nameOf(c)}」`}
                        onClick={() => void copy(text(plan), `已複製「${nameOf(c)}」`)}
                      >
                        複製
                      </Button>
                    </div>
                    {notes.map((t) => (
                      <p key={t} className="m-0 px-1 text-xs text-warning">
                        {t}
                      </p>
                    ))}
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className="m-0 text-sm text-muted">還沒有角色。先在「讀入」貼上，或放三個範例看看。</p>
        )}
      </Panel>
      {plans[at] ? <Written plan={plans[at].plan} /> : null}
    </div>
  );
}

export function App() {
  const tab = useView((s) => s.tab);
  return (
    <DocToolShell
      tool={tool}
      usage={USAGE}
      settings={
        <Tabs
          aria-label="設定"
          value={tab}
          onValueChange={(v) => useView.setState({ tab: v })}
          items={[
            { value: 'read', label: '讀入', content: <ReadTab /> },
            { value: 'edit', label: '角色', content: <EditTab /> },
          ]}
        />
      }
      preview={<Output />}
    />
  );
}
