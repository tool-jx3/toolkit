/** 技能：清單、一個技能的內容、貼上試算表、欄位 */
import { ClipboardPaste, Copy, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button, Field, IconButton, Section, TextArea, useToast } from '@/ui';
import { PickList, pickedIndex } from '@/ui/PickList';
import { F, onWord } from './fields';
import { MAX_COLUMNS, MAX_SKILLS, makeSkill, type RuleDoc, type Skill, tool, uid } from './model';
import { COLUMN_SETS, type ColumnSetId, columnSetOf, columnsOf, keysOf } from './parts';
import { parseSkills, pasteOrder } from './text';

const NONE: readonly Skill[] = [];
export function SkillsTab({ entryId }: { entryId: string }) {
  const toast = useToast();
  const skills = tool.use((d) => d.entries.find((e) => e.id === entryId)?.skills ?? NONE);
  const name = tool.use((d) => d.entries.find((e) => e.id === entryId)?.name ?? '');
  const columns = tool.use((d) => d.columns);
  const word = tool.use((d) => d.words.skill);
  const [id, setId] = useState<string | null>(null);
  const [paste, setPaste] = useState('');
  const i = pickedIndex(skills, id);
  const s = skills[i];
  const list = (d: RuleDoc) => d.entries.find((e) => e.id === entryId)?.skills;
  const on = <K extends 'name' | 'kind' | 'effect' | 'flavor'>(k: K) => ({
    get: (d: RuleDoc) => list(d)?.[i]?.[k] ?? '',
    set: (d: RuleDoc, v: string) => {
      const x = list(d)?.[i];
      if (x) x[k] = v;
    },
  });
  const found = paste.trim() ? parseSkills(paste, columns) : [];
  const put = (replace: boolean) => {
    const got = found.slice(0, MAX_SKILLS - (replace ? 0 : skills.length));
    tool.edit((d) => {
      const l = list(d);
      if (!l) return;
      if (replace) l.length = 0;
      l.push(...got);
    });
    setPaste('');
    setId(got[0]?.id ?? null);
    toast({
      title: `放進 ${got.length} 個技能`,
      description:
        got.length < found.length ? `一個職業最多 ${MAX_SKILLS} 個，後面的沒有放。` : undefined,
      tone: got.length < found.length ? 'warning' : 'success',
    });
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`${name || '這個職業'}的技能`} persistKey="rulebook-page:skills">
        <PickList
          aria-label="技能"
          data-testid="rule-skills"
          items={skills}
          selectedId={id}
          onSelect={setId}
          onItems={(fn) =>
            tool.edit((d) => {
              const l = list(d);
              if (l) fn(l);
            })
          }
          create={makeSkill}
          name={(x) => x.name || '沒有名字'}
          max={entryId ? MAX_SKILLS : 0}
          addLabel="加一個技能"
          removeLabel="刪掉選取的"
          empty="還沒有技能。"
        />
        {s && (
          <Button
            size="sm"
            icon={<Copy />}
            disabled={skills.length >= MAX_SKILLS}
            onClick={() => {
              const c = { ...structuredClone(s), id: uid() };
              tool.edit((d) => void list(d)?.splice(i + 1, 0, c));
              setId(c.id);
            }}
          >
            複製這個技能
          </Button>
        )}
      </Section>
      {s && (
        <Section title="內容" persistKey="rulebook-page:skill">
          <F.Text label="名稱" maxLength={30} testId="rule-skill-name" {...on('name')} />
          {columns.map((c) => (
            <F.Text
              key={c.id}
              label={c.label || '（沒有名字的欄）'}
              maxLength={40}
              get={(d) => list(d)?.[i]?.values[c.id] ?? ''}
              set={(d, v) => {
                const x = list(d)?.[i];
                if (x) x.values[c.id] = v;
              }}
            />
          ))}
          <F.Text
            label="效果"
            hint="前後加兩個星號會變粗：**重點**。"
            rows={4}
            maxLength={1200}
            testId="rule-skill-effect"
            {...on('effect')}
          />
          <F.Text label="敘述" rows={2} maxLength={600} {...on('flavor')} />
          <F.Text
            label="名稱前面的小字"
            hint={`空著就是「${word || '沒有字'}」。`}
            maxLength={10}
            {...on('kind')}
          />
        </Section>
      )}
      {entryId && (
        <Section title="貼上試算表" persistKey="rulebook-page:paste" defaultOpen={false}>
          <Field
            label="從 Excel 或 Google 試算表複製，貼在這裡"
            hint={`第一列有「名稱」時照標題對；沒有標題時依序是${pasteOrder(columns).join('、')}。`}
          >
            <TextArea
              rows={5}
              value={paste}
              data-testid="rule-paste"
              onChange={(e) => setPaste(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              icon={<ClipboardPaste />}
              disabled={!found.length || skills.length >= MAX_SKILLS}
              onClick={() => put(false)}
            >
              {found.length ? `加 ${found.length} 個在後面` : '加在後面'}
            </Button>
            <Button disabled={!found.length} onClick={() => put(true)}>
              換掉原本的
            </Button>
          </div>
        </Section>
      )}
      <Section title="欄位" persistKey="rulebook-page:columns">
        <F.Pick<ColumnSetId | 'custom'>
          label="現成的欄位"
          hint="整本書共用。換掉時，同一種欄位填過的內容會留著。"
          get={(d) => columnSetOf(d.columns)}
          set={(d, v) => {
            if (v !== 'custom') d.columns = columnsOf(v);
          }}
          options={[
            ...keysOf(COLUMN_SETS).map((value) => ({ value, label: COLUMN_SETS[value][0] })),
            { value: 'custom' as const, label: '自訂' },
          ]}
        />
        {columns.map((c, k) => (
          <div key={c.id} className="flex min-w-0 items-end gap-2">
            <div className="min-w-0 flex-1">
              <F.Text
                label={`第 ${k + 1} 欄`}
                maxLength={10}
                get={(d) => d.columns[k]?.label ?? ''}
                set={(d, v) => {
                  const x = d.columns[k];
                  if (x) x.label = v;
                }}
              />
            </div>
            <IconButton
              label={`拿掉第 ${k + 1} 欄`}
              icon={<Trash2 />}
              onClick={() => tool.edit((d) => void d.columns.splice(k, 1))}
            />
          </div>
        ))}
        <Button
          size="sm"
          icon={<Plus />}
          disabled={columns.length >= MAX_COLUMNS}
          onClick={() =>
            tool.edit((d) => void d.columns.push({ id: `c${uid()}`, label: '新欄位' }))
          }
        >
          加一欄
        </Button>
        <F.Text label="名稱前面的小字" maxLength={10} {...onWord('skill')} />
        <F.Text label="「效果」的說法" maxLength={6} {...onWord('effect')} />
      </Section>
    </div>
  );
}
