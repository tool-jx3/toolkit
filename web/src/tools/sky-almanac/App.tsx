/** 那一天的天空：日出日落、月相、月亮在哪裡。規格：docs/refactor/specs/sky-almanac.md */

import { ChevronLeft, ChevronRight, Moon } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { daysIn, MAX_YEAR, MIN_YEAR, monthGrid } from '@/core/civilDate';
import { Button, Section, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { dayPicture, MONTH, monthPicture } from './art';
import { type SkyDoc, tool } from './model';
import { PLACES } from './places';
import { clock, dayOf, momentOf, monthDays, nextPhase, shiftDay, whereOf } from './sky';
import { dateText, dayText, momentText, monthText, offsetText, S } from './strings';

const F = createDocFields(tool);
type Ymd = Pick<SkyDoc, 'year' | 'month' | 'day'>;
const setDate = (d: SkyDoc, v: Ymd) => {
  const year = Math.min(MAX_YEAR, Math.max(MIN_YEAR, v.year));
  Object.assign(d, { year, month: v.month, day: Math.min(v.day, daysIn(year, v.month)) });
};
const go = (v: Ymd) => tool.edit((d) => setDate(d, v));
const GROUPS = [...new Set(PLACES.map((p) => p.group))];

function SkyTab() {
  const d = usePictureDoc(tool);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="日期" persistKey="sky-almanac:date">
        <F.Num
          label="西元年"
          min={MIN_YEAR}
          max={MAX_YEAR}
          get={(v) => v.year}
          set={(v, year) => setDate(v, { ...v, year })}
        />
        <F.Slide
          label="月"
          min={1}
          max={12}
          get={(v) => v.month}
          set={(v, month) => setDate(v, { ...v, month })}
        />
        <F.Slide label="日" min={1} max={daysIn(d.year, d.month)} {...F.on('day')} />
        <div className="grid grid-cols-2 gap-2">
          <Button icon={<ChevronLeft />} onClick={() => go(shiftDay(d, -1))}>
            前一天
          </Button>
          <Button icon={<ChevronRight />} onClick={() => go(shiftDay(d, 1))}>
            後一天
          </Button>
          <Button icon={<Moon />} data-testid="sky-full" onClick={() => go(nextPhase(d, 0.5))}>
            下一個滿月
          </Button>
          <Button icon={<Moon />} onClick={() => go(nextPhase(d, 0))}>
            下一個新月
          </Button>
        </div>
        <F.Slide
          label={`幾點（${clock(d.minute)}）`}
          hint="從午夜起的分鐘。"
          min={0}
          max={1439}
          step={5}
          {...F.on('minute')}
        />
        <F.Switch label="寫農曆" {...F.on('lunar')} />
      </Section>
      <Section title="地點" persistKey="sky-almanac:place">
        <F.Pick
          label="城市"
          {...F.on('place')}
          options={[
            ...GROUPS.map((g) => ({
              label: g,
              options: PLACES.filter((p) => p.group === g).map((p) => ({
                value: p.id,
                label: p.name,
              })),
            })),
            { label: '其他', options: [{ value: 'custom', label: '自訂' }] },
          ]}
          testId="sky-place"
        />
        {d.place === 'custom' && (
          <>
            <F.Text label="地名" maxLength={20} {...F.on('name')} />
            <F.Num
              label="緯度"
              hint="北緯是正的，南緯是負的。"
              min={-89}
              max={89}
              step={0.01}
              unit="°"
              {...F.on('lat')}
            />
            <F.Num
              label="經度"
              hint="東經是正的，西經是負的。"
              min={-180}
              max={180}
              step={0.01}
              unit="°"
              {...F.on('lng')}
            />
            <F.Num
              label="時差"
              hint={`和世界協調時間差幾分鐘；台灣是 480。現在是 ${offsetText(d.offset)}。`}
              min={-720}
              max={840}
              step={15}
              unit="分"
              {...F.on('offset')}
            />
          </>
        )}
      </Section>
    </div>
  );
}
export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  const day = useMemo(() => dayOf(d), [d]);
  const now = useMemo(() => momentOf(d, day.start, d.minute), [d, day]);
  const views = useMemo(() => {
    const base = `${dateText(d)}-${whereOf(d).name}`;
    const rows = monthGrid(d.year, d.month, 0);
    const pct = (v: number, of: number) => `${(v / of) * 100}%`;
    const height = MONTH.top + rows.length * MONTH.cell + 50;
    return [
      { value: 'day', label: '這一天', name: base, picture: () => dayPicture(d, day, now) },
      {
        value: 'month',
        label: '整個月',
        name: `${d.year} 年 ${d.month} 月-${whereOf(d).name}`,
        picture: () => monthPicture(d, monthDays(d)),
        overlay: (
          <fieldset aria-label="日期" className="absolute inset-0 m-0 border-0 p-0">
            {rows.flatMap((row, r) =>
              row.map((n, c) =>
                n ? (
                  <button
                    key={n}
                    type="button"
                    aria-label={`${n} 日`}
                    aria-pressed={n === d.day}
                    onClick={() => go({ year: d.year, month: d.month, day: n })}
                    className="absolute cursor-pointer rounded-lg border-0 bg-transparent p-0 hover:bg-[#ffffff14] focus-visible:outline-2 focus-visible:outline-focus"
                    style={{
                      left: pct(MONTH.left + c * MONTH.cell, MONTH.width),
                      top: pct(MONTH.top + r * MONTH.cell, height),
                      width: pct(MONTH.cell, MONTH.width),
                      height: pct(MONTH.cell, height),
                    }}
                  />
                ) : null,
              ),
            )}
          </fieldset>
        ),
      },
    ];
  }, [d, day, now]);
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="sky"
      name={S.name}
      title={`${dateText(d)}-${whereOf(d).name}`}
      usage={S.usage}
      tabs={[
        { value: 'sky', label: '日期與地點', content: <SkyTab /> },
        {
          value: 'text',
          label: '文字',
          content: (
            <div className="flex min-w-0 flex-col gap-4">
              <TextOutputPanel title="這一天" text={dayText(d, day, now)} />
              <MonthText d={d} />
            </div>
          ),
        },
      ]}
      views={views}
      below={momentText(d.minute, now)}
    />
  );
}
function MonthText({ d }: { d: SkyDoc }) {
  const text = useMemo(() => monthText(d, monthDays(d)), [d]);
  return <TextOutputPanel title="整個月" text={text} hint="貼到試算表會分成一欄一欄。" />;
}
