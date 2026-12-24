import { useState } from 'react';
import { Chips, Field, Section, Segmented, Slider, TextInput } from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { useMediaQuery } from '@/ui/useMediaQuery';
import { ITEMS, PLACES, TOPICS } from './data';
import { LookView } from './LookView';
import { type Filter, MAX_YEAR, MIN_YEAR, MODES, tool } from './model';
import { QuizView } from './QuizView';
import { SCENES } from './scenes';
import {
  filterLabel,
  localYear,
  MODE_LABEL,
  PLACE_LABEL,
  S,
  SCENE_LABEL,
  TOPIC_LABEL,
} from './strings';
import { TextView } from './TextView';

const F = createDocFields(tool);
/** 劇本常用的年代。滑桿從 1550 起，更早的用數字欄打 */
const YEARS = [1600, 1750, 1850, 1890, 1925, 1945, 1960, 1985, 2005];
const SLIDER_MIN = 1550;

const setYear = (year: number) =>
  tool.edit((d) => {
    d.year = year;
  });
const setFilter = (v: string) =>
  tool.edit((d) => {
    d.filter = v as Filter;
  });

function Year() {
  const year = tool.use((d) => d.year);
  const place = tool.use((d) => d.place);
  const local = localYear(place, year);
  return (
    <div className="flex flex-col gap-2">
      <Field label={S.year} hint={local || undefined}>
        <Slider
          min={SLIDER_MIN}
          max={MAX_YEAR}
          inputMin={MIN_YEAR}
          inputMax={MAX_YEAR}
          unit={S.yearUnit}
          value={year}
          onChange={tool.gesture.live(setYear)}
          onCommit={tool.gesture.commit}
        />
      </Field>
      <Chips
        aria-label="常用的年份"
        items={YEARS.map(String)}
        value={String(year)}
        onPick={(v) => setYear(Number(v))}
      />
    </div>
  );
}

export function App() {
  const mode = tool.use((d) => d.mode);
  const filter = tool.use((d) => d.filter);
  const place = tool.use((d) => d.place);
  const year = tool.use((d) => d.year);
  /* 手機上先收起來，結果才不會被推到很下面 */
  const wide = useMediaQuery('(min-width: 1024px)');
  const [query, setQuery] = useState('');
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      pictureFonts={false}
      settings={null}
      preview={null}
      body={
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
          <aside aria-label="設定" className="flex min-w-0 flex-col gap-3">
            <h2 className="sr-only">設定</h2>
            <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3">
              <Field label={S.modes}>
                <Segmented
                  value={mode}
                  columns={3}
                  options={MODES.map((v) => ({ value: v, label: MODE_LABEL[v] }))}
                  onValueChange={(v) =>
                    tool.edit((d) => {
                      d.mode = v;
                    })
                  }
                />
              </Field>
              {mode === 'quiz' ? null : (
                <>
                  <F.Seg
                    label={S.place}
                    {...F.on('place')}
                    columns={3}
                    options={PLACES.map((v) => ({ value: v, label: PLACE_LABEL[v] }))}
                  />
                  <Year />
                </>
              )}
              {mode === 'look' ? (
                <Field label={S.search}>
                  <TextInput
                    type="search"
                    value={query}
                    placeholder={S.searchHint}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </Field>
              ) : null}
            </div>
            {mode === 'look' ? (
              <Section
                title="篩選"
                defaultOpen={wide}
                persistKey={wide ? 'filter' : 'filter-small'}
                summary={filterLabel(filter)}
              >
                <div className="flex flex-col gap-3">
                  <Field label={S.kinds}>
                    <Chips
                      aria-label={S.kinds}
                      value={filter}
                      onPick={setFilter}
                      items={[
                        { value: 'all', label: S.all },
                        ...TOPICS.map((v) => ({ value: v, label: TOPIC_LABEL[v] })),
                      ]}
                    />
                  </Field>
                  <Field label={S.scenes}>
                    <Chips
                      aria-label={S.scenes}
                      value={filter}
                      onPick={setFilter}
                      items={SCENES.map((s) => ({ value: s.id, label: SCENE_LABEL[s.id] }))}
                    />
                  </Field>
                </div>
              </Section>
            ) : null}
          </aside>
          <section aria-label="結果" className="flex min-w-0 flex-col gap-4">
            {mode === 'quiz' ? (
              <h2 className="sr-only">{MODE_LABEL.quiz}</h2>
            ) : (
              <header className="flex flex-wrap items-baseline gap-x-3">
                <h2 className="m-0 text-xl font-bold" data-testid="era-title">
                  {year} 年的{PLACE_LABEL[place]}
                </h2>
                <span className="text-sm text-muted">
                  {S.basis(ITEMS.filter((i) => i.at[place]?.length).length, ITEMS.length)}
                </span>
              </header>
            )}
            {mode === 'look' ? <LookView query={query} /> : null}
            {mode === 'text' ? <TextView /> : null}
            {mode === 'quiz' ? <QuizView /> : null}
          </section>
        </div>
      }
    />
  );
}
