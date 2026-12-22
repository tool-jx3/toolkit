/** 推理邏輯題：自動出只有一個答案的推理題。規格：docs/refactor/specs/logic-grid.md */
import { Dices } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import type { Picture } from '@/core/vector';
import { Button, Notice, Section, Segmented, Tabs, TextOutputPanel } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { answerText, logicPicture, puzzleText } from './art';
import { LEVELS, type LogicDoc, newCategory, PRESETS, problemOf, THEMES, tool } from './model';
import { makePuzzle } from './solve';
import { LEVEL_LABEL, S, THEME_LABEL } from './strings';

const F = createDocFields(tool);

function TopicTab() {
  const cats = tool.use((d) => d.categories);
  const size = tool.use((d) => d.size);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(cats, id);
  const cur = cats[i];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="從範例開始" persistKey="logic-grid:presets">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <Button
              key={p.id}
              onClick={() => tool.edit((d) => void Object.assign(d, structuredClone(p.doc)))}
            >
              {p.label}
            </Button>
          ))}
        </div>
      </Section>
      <Section title="題目" persistKey="logic-grid:text">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="前情" rows={3} maxLength={300} {...F.on('intro')} />
        <F.Text label="要回答的問題" rows={2} maxLength={100} {...F.on('question')} />
        <F.Text
          label="位置的說法"
          hint="{} 會換成第幾個，例如「{} 號包廂」。"
          maxLength={20}
          {...F.on('place')}
        />
        <F.Seg
          label="幾個位置"
          get={(d) => String(d.size)}
          set={(d, v) => {
            d.size = Number(v);
          }}
          options={['3', '4', '5'].map((v) => ({ value: v, label: v }))}
        />
      </Section>
      <Section title="有哪幾類東西" persistKey="logic-grid:cats">
        <PickList
          aria-label="有哪幾類東西"
          items={cats}
          selectedId={cur?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.categories))}
          create={() => newCategory(cats.length + 1)}
          name={(c) => c.name || '（沒有名字）'}
          meta={(c) => c.items.slice(0, size).join('、')}
          min={2}
          max={5}
          addLabel="加一類"
          removeLabel="刪掉這一類"
        />
        {cur ? (
          <>
            <F.Text
              label="類別"
              maxLength={12}
              get={(d) => d.categories[i]?.name ?? ''}
              set={(d, v) => {
                d.categories[i]!.name = v;
              }}
            />
            <F.Text
              label="說法"
              hint="{} 會換成下面的名字，例如「帶{}的人」。"
              maxLength={30}
              get={(d) => d.categories[i]?.phrase ?? ''}
              set={(d, v) => {
                d.categories[i]!.phrase = v;
              }}
            />
            {Array.from({ length: size }, (_, k) => (
              <F.Text
                // biome-ignore lint/suspicious/noArrayIndexKey: 固定的格子
                key={k}
                label={`第 ${k + 1} 個`}
                maxLength={12}
                get={(d) => d.categories[i]?.items[k] ?? ''}
                set={(d, v) => {
                  d.categories[i]!.items[k] = v;
                }}
              />
            ))}
          </>
        ) : null}
      </Section>
    </div>
  );
}

function MakeTab({ count }: { count: number }) {
  return (
    <Section title="出題" persistKey="logic-grid:make">
      <F.Seg
        label="難度"
        {...F.on('level')}
        options={LEVELS.map((v) => ({ value: v, label: LEVEL_LABEL[v] }))}
      />
      <F.Num
        label="題號"
        hint="同樣的設定和題號，一定是同一題。"
        min={1}
        max={99999}
        {...F.on('seed')}
      />
      <Button
        icon={<Dices />}
        variant="primary"
        data-testid="logic-again"
        onClick={() =>
          tool.edit((d) => {
            d.seed = (d.seed % 99999) + 1;
          })
        }
      >
        換一題
      </Button>
      <p className="m-0 text-sm text-muted" data-testid="logic-count">
        這一題有 {count} 條線索，只有一個答案。
      </p>
      <F.Seg
        label="樣子"
        {...F.on('theme')}
        options={THEMES.map((v) => ({ value: v, label: THEME_LABEL[v] }))}
      />
      <F.Switch label="附刪去表" hint="給玩家打勾、打叉用的格子。" {...F.on('grid')} />
    </Section>
  );
}

const EMPTY: Picture = { width: 1200, height: 800, background: '#ffffff', items: [] };

export function App() {
  const live = tool.use((d) => d);
  const d: LogicDoc = useDeferredValue(live);
  const [side, setSide] = useState<'puzzle' | 'answer'>('puzzle');
  const problem = problemOf(d);
  const cats = d.categories.length;
  const puzzle = useMemo(
    () => makePuzzle(cats, d.size, d.level, d.seed),
    [cats, d.size, d.level, d.seed],
  );
  const pics = useMemo(
    () =>
      problem
        ? null
        : { puzzle: logicPicture(d, puzzle, false), answer: logicPicture(d, puzzle, true) },
    [d, puzzle, problem],
  );
  const name = d.title.trim() || S.name;
  const label = side === 'puzzle' ? '題目' : '解答';
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="topic"
          items={[
            { value: 'topic', label: '內容', content: <TopicTab /> },
            { value: 'make', label: '出題', content: <MakeTab count={puzzle.clues.length} /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <PictureExport
                    current={{ name: `${name}-${label}`, picture: pics?.[side] ?? EMPTY }}
                    disabled={problem}
                    bundle={{
                      label: '題目和解答（ZIP）',
                      name,
                      build: () => ({
                        pictures: pics
                          ? [
                              { name: `${name}-題目`, picture: pics.puzzle },
                              { name: `${name}-解答`, picture: pics.answer },
                            ]
                          : [],
                      }),
                    }}
                  />
                  {problem ? null : (
                    <TextOutputPanel
                      title={side === 'puzzle' ? '題目的文字' : '解答的文字'}
                      text={side === 'puzzle' ? puzzleText(d, puzzle) : answerText(d, puzzle)}
                    />
                  )}
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<'puzzle' | 'answer'>
            aria-label="預覽"
            value={side}
            onValueChange={setSide}
            options={[
              { value: 'puzzle', label: '題目' },
              { value: 'answer', label: '解答' },
            ]}
          />
          {problem ? <Notice tone="warning">{problem}</Notice> : null}
          <PictureStage
            picture={pics?.[side] ?? EMPTY}
            label={`${label}預覽`}
            testId="logic-canvas"
          />
        </div>
      }
    />
  );
}
