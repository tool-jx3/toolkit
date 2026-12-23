/** 日曆道具：月曆與日曆紙，可以圈、劃掉、寫字。規格：docs/refactor/specs/calendar-prop.md */
import { Shuffle } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { daysIn, ERA_LABEL, ERAS, MAX_YEAR, MIN_YEAR } from '@/core/civilDate';
import { HAND_FONT } from '@/core/vector/paper';
import { Button, Field, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { calendarPicture, layout, PAGE } from './art';
import { type CalendarDoc, LOOKS, MARKS, type Mark, MODES, TOPS, tool } from './model';
import { LOOK_LABEL, luck, MARK_LABEL, MODE_LABEL, S, TOP_LABEL } from './strings';

const F = createDocFields(tool);
const setDate = (d: CalendarDoc, year: number, month: number) => {
  d.year = year;
  d.month = month;
  d.day = Math.min(d.day, daysIn(year, month));
};

function DateTab() {
  const { mode, year, month } = tool.use((d) => d);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="日期" persistKey="calendar-prop:date">
        <F.Seg
          label="種類"
          {...F.on('mode')}
          options={MODES.map((v) => ({ value: v, label: MODE_LABEL[v] }))}
        />
        <F.Num
          label="西元年"
          min={MIN_YEAR}
          max={MAX_YEAR}
          get={(d) => d.year}
          set={(d, v) => setDate(d, v, d.month)}
        />
        <F.Slide
          label="月"
          min={1}
          max={12}
          get={(d) => d.month}
          set={(d, v) => setDate(d, d.year, v)}
        />
        {mode === 'day' && (
          <F.Slide label="日" min={1} max={daysIn(year, month)} {...F.on('day')} />
        )}
        <F.Pick
          label="年份怎麼寫"
          {...F.on('era')}
          options={ERAS.map((v) => ({ value: v, label: ERA_LABEL[v] }))}
        />
        <F.Switch label="寫農曆" {...F.on('lunar')} />
        {mode === 'month' && <F.Switch label="一週從星期一開始" {...F.on('monday')} />}
      </Section>
      {mode === 'day' && (
        <Section title="宜忌" persistKey="calendar-prop:luck">
          <F.Text label="宜" hint="用頓號分開，最多四個。" maxLength={40} {...F.on('good')} />
          <F.Text label="忌" maxLength={40} {...F.on('bad')} />
          <Button
            icon={<Shuffle />}
            onClick={() =>
              tool.edit((d) => void Object.assign(d, luck(Math.floor(Math.random() * 1e6))))
            }
          >
            換一組
          </Button>
        </Section>
      )}
    </div>
  );
}
function MarksTab({ day, setDay }: { day: number; setDay: (n: number) => void }) {
  const { year, month, mode, marks } = tool.use((d) => d);
  const n = daysIn(year, month);
  const at = Math.min(day, n);
  const now = marks.find((m) => m.day === at);
  /** 沒有記號也沒有字就拿掉 */
  const change = (d: CalendarDoc, fn: (m: CalendarDoc['marks'][number]) => void) => {
    let m = d.marks.find((v) => v.day === at);
    if (!m) {
      m = { day: at, kind: null, note: '' };
      d.marks.push(m);
    }
    fn(m);
    if (!m.kind && !m.note) d.marks = d.marks.filter((v) => v.day !== at);
  };
  return (
    <Section title="記號" persistKey="calendar-prop:marks">
      {mode === 'month' && (
        <F.Num
          label="幾號"
          hint="也可以直接點圖上的那一天。"
          min={1}
          max={n}
          get={() => at}
          set={(_, v) => setDay(v)}
        />
      )}
      <F.Pick<Mark | 'none'>
        label="畫什麼"
        get={() => now?.kind ?? 'none'}
        set={(d, v) =>
          change(d, (m) => {
            m.kind = v === 'none' ? null : v;
          })
        }
        options={[
          { value: 'none', label: '沒有' },
          ...MARKS.map((v) => ({ value: v, label: MARK_LABEL[v] })),
        ]}
        testId="calendar-mark"
      />
      <F.Text
        label="寫什麼"
        maxLength={12}
        get={() => now?.note ?? ''}
        set={(d, v) =>
          change(d, (m) => {
            m.note = v;
          })
        }
        testId="calendar-note"
      />
      {mode === 'month' && (
        <F.Slide label="劃掉到幾號" hint="0 是不劃。" min={0} max={31} {...F.on('crossed')} />
      )}
      <F.Color label="筆的顏色" {...F.on('pen')} />
      <Button
        disabled={!marks.length}
        onClick={() =>
          tool.edit((d) => {
            d.marks = [];
          })
        }
      >
        記號全部清掉
      </Button>
    </Section>
  );
}
function LookTab() {
  const { mode, top, emblem } = tool.use((d) => d);
  return (
    <Section title="樣子" persistKey="calendar-prop:look">
      <F.Seg
        label="紙"
        {...F.on('look')}
        options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
      />
      {mode === 'month' && (
        <F.Seg
          label="上面的圖"
          {...F.on('top')}
          options={TOPS.map((v) => ({ value: v, label: TOP_LABEL[v] }))}
        />
      )}
      {mode === 'month' && top === 'emblem' && (
        <Field label="圖案">
          <EmblemPicker
            value={emblem}
            onChange={(v) =>
              tool.edit((d) => {
                if (v) d.emblem = v;
              })
            }
          />
        </Field>
      )}
      <F.Text label="店家" maxLength={30} {...F.on('shop')} />
      <F.Text label="最下面的字" maxLength={60} {...F.on('memo')} />
      <F.Color label="主色" {...F.on('accent')} />
      <F.Slide label="多舊" unit="%" min={0} max={100} {...F.on('wear')} />
      <Button
        onClick={() =>
          tool.edit((d) => {
            d.seed = (d.seed % 99999) + 1;
          })
        }
      >
        換一張風景與破損
      </Button>
    </Section>
  );
}
export function App() {
  const d: CalendarDoc = useDeferredValue(usePictureDoc(tool));
  const [picked, setPicked] = useState(9);
  const day = d.mode === 'day' ? d.day : Math.min(picked, daysIn(d.year, d.month));
  const tick = usePictureFonts([[HAND_FONT, 400]], d.marks.map((m) => m.note).join(''));
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型讀好了要重畫
  const picture = useMemo(() => calendarPicture(d), [d, tick]);
  const L = layout(d);
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  const views = [
    {
      value: 'calendar',
      label: '日曆',
      picture: () => picture,
      overlay:
        d.mode === 'month' ? (
          <fieldset aria-label="日期" className="absolute inset-0 m-0 border-0 p-0">
            {Array.from({ length: daysIn(d.year, d.month) }, (_, i) => i + 1).map((n) => {
              const c = L.cell(n)!;
              return (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} 號`}
                  aria-pressed={n === day}
                  onClick={() => setPicked(n)}
                  className="absolute cursor-pointer rounded-sm border-2 border-transparent bg-transparent p-0 hover:border-accent/50 focus-visible:outline-2 focus-visible:outline-focus aria-pressed:border-accent"
                  style={{
                    left: pct(c.x + PAGE, picture.width),
                    top: pct(c.y + PAGE, picture.height),
                    width: pct(c.w, picture.width),
                    height: pct(c.h, picture.height),
                  }}
                />
              );
            })}
          </fieldset>
        ) : null,
    },
  ];
  const [view] = views;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只在圖或選的那天變了才換
  const shown = useMemo(() => [view!], [picture, day]);
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="calendar"
      name={S.name}
      title={`${d.year}-${String(d.month).padStart(2, '0')}${d.mode === 'day' ? `-${String(d.day).padStart(2, '0')}` : ''}-日曆`}
      usage={S.usage}
      tabs={[
        { value: 'date', label: '日期', content: <DateTab /> },
        { value: 'marks', label: '記號', content: <MarksTab day={day} setDay={setPicked} /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      views={shown}
    />
  );
}
