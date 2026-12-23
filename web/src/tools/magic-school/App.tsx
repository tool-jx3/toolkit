/** 魔法學院入學測驗：回答幾題，分到學院，拿到錄取通知書。規格：docs/refactor/specs/magic-school.md */
import { Plus, Trash2 } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { createRandom } from '@/core/vector/kit';
import { Button, Field, NumberInput, Section, Select, TextInput, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { badgesPicture, letterPicture, quizPicture, scorePicture } from './art';
import { mountSchool, type SchoolConfig } from './engine';
import { buildHtml, htmlFileName, libs, playConfig, playCss } from './exportHtml';
import {
  type House,
  houseName,
  MAX_HOUSES,
  MAX_OPTIONS,
  MAX_QUESTIONS,
  newHouse,
  newOption,
  newQuestion,
  type Option,
  PAPERS,
  type SchoolDoc,
  tool,
} from './model';
import { judge, shares } from './rules';
import { PAPER_LABEL, percent, quizText, S } from './strings';

const F = createDocFields(tool);
const mount = (root: HTMLElement, config: SchoolConfig) => mountSchool(root, config, libs);
const build = () => buildHtml(tool.now());
const shareOf = (d: Pick<SchoolDoc, 'questions' | 'houses'>) =>
  shares(
    d.questions.map((q) => q.options),
    d.houses.length,
    (() => {
      const r = createRandom('shares');
      return () => r.next();
    })(),
  );

function SchoolTab() {
  const emblem = tool.use((d) => d.emblem);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="學校" persistKey="magic-school:school">
        <F.Text label="校名" maxLength={24} {...F.on('school')} />
        <F.Text label="校訓" maxLength={40} {...F.on('motto')} />
        <Field label="校徽">
          <EmblemPicker
            value={emblem}
            onChange={(v) => {
              if (v)
                tool.edit((d) => {
                  d.emblem = v;
                });
            }}
          />
        </Field>
        <F.Text label="測驗開頭的話" rows={3} maxLength={300} {...F.on('intro')} />
      </Section>
      <Section title="通知書" persistKey="magic-school:letter">
        <F.Text label="開頭" rows={3} maxLength={300} {...F.on('greeting')} />
        <F.Text label="結尾" rows={3} maxLength={300} {...F.on('closing')} />
        <F.Text label="校長" maxLength={24} {...F.on('headmaster')} />
        <F.Text label="學年度" maxLength={30} {...F.on('term')} />
        <F.Seg
          label="紙"
          {...F.on('paper')}
          options={PAPERS.map((v) => ({ value: v, label: PAPER_LABEL[v] }))}
        />
        <F.Color label="花邊的顏色" {...F.on('accent')} />
      </Section>
    </div>
  );
}
function HouseTab() {
  const houses = tool.use((d) => d.houses);
  const look = tool.use((d) => d.look);
  const i = Math.min(look, houses.length - 1);
  const one = houses[i]!;
  const on = <K extends keyof House>(k: K) => ({
    get: (d: SchoolDoc) => (d.houses[i] ?? one)[k],
    set: (d: SchoolDoc, v: House[K]) => {
      const h = d.houses[i];
      if (h) h[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="學院" persistKey="magic-school:houses">
        <PickList
          aria-label="學院"
          items={houses}
          selectedId={one.id}
          onSelect={(id) =>
            tool.edit((d) => {
              d.look = Math.max(
                0,
                d.houses.findIndex((h) => h.id === id),
              );
            })
          }
          onItems={(fn) =>
            tool.edit((d) => {
              /* 換順序、刪掉之後，答案還是要指到同一個學院 */
              const before = d.houses.map((h) => h.id);
              fn(d.houses);
              const to = (n: number) => d.houses.findIndex((h) => h.id === before[n]);
              for (const q of d.questions)
                for (const o of q.options) {
                  o.main = o.main < 0 ? -1 : to(o.main);
                  o.side = o.side < 0 ? -1 : to(o.side);
                }
            })
          }
          create={newHouse}
          name={(_, n) => houseName({ houses }, n)}
          meta={(h) => h.trait}
          min={2}
          max={MAX_HOUSES}
          addLabel="加一個學院"
          removeLabel="拿掉這個"
        />
        <F.Text label="名稱" maxLength={14} {...on('name')} />
        <F.Text label="什麼樣的人" maxLength={30} {...on('trait')} />
        <F.Text label="院訓" maxLength={30} {...on('motto')} />
        <F.Text label="通知書上的話" rows={5} maxLength={300} {...on('letter')} />
        <F.Color label="主色" {...on('color')} />
        <F.Color label="配色" {...on('sub')} />
        <Field label="紋樣">
          <EmblemPicker
            value={one.emblem}
            onChange={(v) => {
              if (v)
                tool.edit((d) => {
                  const h = d.houses[i];
                  if (h) h.emblem = v;
                });
            }}
          />
        </Field>
      </Section>
      <Section title="預覽的學生" persistKey="magic-school:student">
        <F.Text
          label="名字"
          hint="右邊的通知書用；玩家會寫自己的。"
          maxLength={24}
          {...F.on('student')}
        />
      </Section>
    </div>
  );
}
function QuestionTab() {
  const d = tool.use((v) => v);
  const [id, setId] = useState<string | null>(null);
  const { questions, houses, talents } = d;
  const i = pickedIndex(questions, id);
  const q = questions[i];
  const share = useMemo(() => shareOf({ questions, houses }), [questions, houses]);
  const change = (fn: (o: Option) => void, j: number) =>
    tool.edit((v) => {
      const o = v.questions[i]?.options[j];
      if (o) fn(o);
    });
  const pick = houses.map((_, n) => ({ value: String(n), label: houseName(d, n) }));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="題目" persistKey="magic-school:questions">
        <PickList
          aria-label="題目"
          items={questions}
          selectedId={q?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((v) => fn(v.questions))}
          create={newQuestion}
          name={(x, n) => `${n + 1}. ${x.text.trim() || '沒有題目'}`}
          max={MAX_QUESTIONS}
          addLabel="加一題"
          removeLabel="拿掉這題"
          empty="還沒有題目。"
        />
        {q ? (
          <F.Text
            label="問題"
            rows={2}
            maxLength={120}
            get={(v) => v.questions[i]?.text ?? ''}
            set={(v, t) => {
              const x = v.questions[i];
              if (x) x.text = t;
            }}
          />
        ) : null}
      </Section>
      {q?.options.map((o, j) => (
        <Section
          // biome-ignore lint/suspicious/noArrayIndexKey: 答案沒有 id，順序就是身分
          key={j}
          title={`答案 ${'ABCDE'[j]}`}
          persistKey={`magic-school:option-${j}`}
        >
          <Field label="內容">
            <TextInput
              value={o.text}
              maxLength={60}
              onFocus={tool.gesture.begin}
              onBlur={tool.gesture.commit}
              onChange={(e) =>
                change((x) => {
                  x.text = e.target.value;
                }, j)
              }
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="主要給誰（+2）">
              <Select
                value={String(o.main)}
                options={[{ value: '-1', label: '沒有' }, ...pick]}
                onValueChange={(v) =>
                  change((x) => {
                    x.main = Number(v);
                  }, j)
                }
              />
            </Field>
            <Field label="順便給誰（+1）">
              <Select
                value={String(o.side)}
                options={[{ value: '-1', label: '沒有' }, ...pick]}
                onValueChange={(v) =>
                  change((x) => {
                    x.side = Number(v);
                  }, j)
                }
              />
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {([0, 1, 2] as const).map((t) => (
              <Field key={t} label={talents[t] || `資質 ${t + 1}`}>
                <NumberInput
                  value={o.gain[t]}
                  min={0}
                  max={5}
                  onChange={(v) =>
                    change((x) => {
                      x.gain[t] = v;
                    }, j)
                  }
                />
              </Field>
            ))}
          </div>
          {q.options.length > 2 ? (
            <Button
              size="sm"
              icon={<Trash2 />}
              onClick={() =>
                tool.edit((v) => {
                  v.questions[i]?.options.splice(j, 1);
                })
              }
            >
              拿掉這個答案
            </Button>
          ) : null}
        </Section>
      ))}
      {q && q.options.length < MAX_OPTIONS ? (
        <Button
          icon={<Plus />}
          onClick={() =>
            tool.edit((v) => {
              v.questions[i]?.options.push(newOption());
            })
          }
        >
          加一個答案
        </Button>
      ) : null}
      <Section title="資質與機會" persistKey="magic-school:odds">
        {([0, 1, 2] as const).map((t) => (
          <F.Text
            key={t}
            label={`資質 ${t + 1}`}
            maxLength={6}
            get={(v) => v.talents[t]}
            set={(v, x) => {
              v.talents[t] = x;
            }}
          />
        ))}
        <p className="m-0 text-sm" data-testid="school-odds">
          隨便作答時：
          {houses.map((_, n) => `${houseName(d, n)} ${percent(share[n] ?? 0)}`).join('、')}
        </p>
      </Section>
    </div>
  );
}
export function App() {
  const d: SchoolDoc = useDeferredValue(tool.use((v) => v));
  const config = useMemo(() => playConfig(d), [d]);
  const at = Math.min(d.look, d.houses.length - 1);
  const views = useMemo(() => {
    /* 預覽的學生：每題都選最偏向這個學院的答案 */
    const quiz = d.questions.map((q) => q.options);
    const { talents } = judge(
      quiz,
      quiz.map((o) =>
        Math.max(
          0,
          o.findIndex((x) => x.main === at),
        ),
      ),
      d.houses.length,
    );
    return [
      {
        value: 'letter',
        label: '通知書',
        picture: () => letterPicture(d, at, { name: d.student, talents }),
      },
      { value: 'badges', label: '學院介紹', picture: () => badgesPicture(d) },
      { value: 'quiz', label: '題目卷', picture: () => quizPicture(d) },
      { value: 'score', label: '計分表', picture: () => scorePicture(d, shareOf(d)) },
    ];
  }, [d, at]);
  return (
    <PictureToolShell
      tool={tool}
      id="school"
      name={S.name}
      title={d.school}
      usage={S.usage}
      start="letter"
      tabs={[
        { value: 'school', label: '學校', content: <SchoolTab /> },
        { value: 'houses', label: '學院', content: <HouseTab /> },
        { value: 'questions', label: '題目', content: <QuestionTab /> },
      ]}
      play={{
        config,
        css: playCss,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開，寫名字、作答，就能存下自己的通知書。',
      }}
      views={views}
      bundle={{
        label: '每個學院的通知書、介紹、題目卷、計分表（ZIP）',
        pictures: () => [
          ...d.houses.map((_, i) => ({
            name: `${d.school}-${houseName(d, i)}`,
            picture: letterPicture(d, i, null),
          })),
          ...views.slice(1).map((v) => ({ name: `${d.school}-${v.label}`, picture: v.picture() })),
        ],
      }}
      output={<TextOutputPanel title="題目（文字）" text={quizText(d)} />}
    />
  );
}
