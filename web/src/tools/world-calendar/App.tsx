/**
 * 架空曆法：自己的月份、星期、閏年、月亮、紀元與事件，排成月曆與年曆，算日期相差幾天。
 * 規格：docs/refactor/specs/world-calendar.md。
 */
import { CalendarPlus, ChevronLeft, ChevronRight, Copy, MapPin } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { copyText } from '@/core/files';
import { ensureFont } from '@/core/fonts';
import {
  Button,
  Field,
  FontPicker,
  IconButton,
  NumberInput,
  Section,
  Segmented,
  Select,
  Tabs,
  useToast,
} from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { dateName, monthName, monthPicture, yearName, yearPicture, yearText } from './art';
import {
  clampDate,
  eventsBetween,
  isLeap,
  monthLength,
  moonPhase,
  nextFull,
  toDate,
  toNumber,
  weekdayOf,
  YEAR_MAX,
  YEAR_MIN,
  type YMD,
  yearLength,
} from './cal';
import {
  type CalDoc,
  LIMITS,
  LOOKS,
  newEra,
  newEvent,
  newMonth,
  newMoon,
  PRESETS,
  type PresetId,
  tool,
} from './model';
import { LOOK_LABEL, PHASES, PRESET_LABEL, S } from './strings';

const F = createDocFields(tool);
type View = YMD & { mode: 'month' | 'year' };
type Lists = 'months' | 'moons' | 'eras' | 'events';

/** 清單裡某一項的某個欄位 */
const bind = <L extends Lists, K extends keyof CalDoc[L][number] & string>(
  list: L,
  id: string,
  key: K,
) => ({
  get: (d: CalDoc) =>
    (d[list] as { id: string }[]).find((x) => x.id === id)?.[key as never] as CalDoc[L][number][K],
  set: (d: CalDoc, v: CalDoc[L][number][K]) => {
    const x = (d[list] as { id: string }[]).find((e) => e.id === id);
    if (x) (x as Record<string, unknown>)[key] = v;
  },
});

/** 改月份的清單：事件與今天跟著原來的月份走 */
function editMonths(fn: (list: CalDoc['months']) => void): void {
  tool.edit((d) => {
    const before = d.months.map((m) => m.id);
    fn(d.months);
    const at = (month: number) => {
      const i = d.months.findIndex((m) => m.id === before[month - 1]);
      return i >= 0 ? i + 1 : Math.min(d.months.length, month);
    };
    for (const e of d.events) e.month = at(e.month);
    Object.assign(d.today, clampDate(d, { ...d.today, month: at(d.today.month) }));
  });
}

const fixToday = (d: CalDoc) => {
  Object.assign(d.today, clampDate(d, d.today));
};

/* ---------- 曆法 ---------- */

function RulesTab() {
  const d = tool.use((x) => x);
  const [month, setMonth] = useState('');
  const [moon, setMoon] = useState('');
  const [era, setEra] = useState('');
  const m = d.months[pickedIndex(d.months, month)];
  const o = d.moons[pickedIndex(d.moons, moon)];
  const e = d.eras[pickedIndex(d.eras, era)];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="起點" persistKey="world-calendar:preset">
        <F.Text label="曆法的名字" maxLength={40} testId="cal-title" {...F.on('title')} />
        <Field label="套一種起點" hint="會換掉月份、星期、閏年與月亮；事件留著。">
          <Select<PresetId | ''>
            value=""
            placeholder="選一種…"
            data-testid="cal-preset"
            onValueChange={(v) => {
              if (!v) return;
              tool.edit((x) => {
                Object.assign(x, PRESETS[v]());
                for (const ev of x.events) ev.month = Math.min(ev.month, x.months.length);
                fixToday(x);
              });
            }}
            options={(Object.keys(PRESETS) as PresetId[]).map((k) => ({
              value: k,
              label: PRESET_LABEL[k][0],
              description: PRESET_LABEL[k][1],
            }))}
          />
        </Field>
        <p className="m-0 text-sm text-muted" data-testid="cal-length">
          平年 {yearLength(d, commonYear(d))} 天
          {d.leapEvery ? `，閏年 ${yearLength(d, commonYear(d)) + leapDays(d)} 天` : ''}。
        </p>
      </Section>
      <Section title={`月份（${d.months.length}）`} persistKey="world-calendar:months">
        <PickList
          aria-label="月份的順序"
          data-testid="cal-months"
          items={d.months}
          selectedId={month}
          onSelect={setMonth}
          onItems={editMonths}
          create={() => newMonth({ name: `第 ${d.months.length + 1} 月` })}
          name={(x, i) => `${i + 1}. ${x.name || '（沒有名字）'}`}
          meta={(x) => `${x.days} 天${x.leap ? `＋${x.leap}` : ''}${x.inWeek ? '' : '・節日'}`}
          max={LIMITS.months}
          min={1}
          addLabel="加月份"
          removeLabel="刪掉選取的"
        />
        {m ? (
          <>
            <F.Text label="名字" maxLength={30} {...bind('months', m.id, 'name')} />
            <F.Num
              label="有幾天"
              min={LIMITS.days[0]}
              max={LIMITS.days[1]}
              unit="天"
              get={bind('months', m.id, 'days').get}
              set={(x, v) => {
                /* 整年不能是 0 天 */
                const rest = x.months.reduce((n, k) => n + (k.id === m.id ? 0 : k.days), 0);
                bind('months', m.id, 'days').set(x, rest ? v : Math.max(1, v));
                fixToday(x);
              }}
            />
            <F.Num
              label="閏年多幾天"
              min={LIMITS.leap[0]}
              max={LIMITS.leap[1]}
              unit="天"
              get={bind('months', m.id, 'leap').get}
              set={(x, v) => {
                bind('months', m.id, 'leap').set(x, v);
                fixToday(x);
              }}
            />
            <F.Switch
              label="算在星期裡"
              hint="關掉就是插在月份之間的節日，不佔星期。"
              {...bind('months', m.id, 'inWeek')}
            />
          </>
        ) : null}
      </Section>
      <Section title="星期與閏年" persistKey="world-calendar:week">
        <F.Text
          label="一週的每一天"
          hint={`一行一個，最多 ${LIMITS.weekdays} 個。`}
          rows={Math.min(9, Math.max(4, d.weekdays.length))}
          maxLength={200}
          get={(x) => x.weekdays.join('\n')}
          set={(x, v) => {
            const list = v
              .split('\n')
              .slice(0, LIMITS.weekdays)
              .map((s) => s.slice(0, 12));
            x.weekdays = list.length ? list : [''];
            x.firstWeekday = Math.min(x.firstWeekday, x.weekdays.length - 1);
          }}
        />
        <F.Switch label="每個月都從一週的第一天開始" {...F.on('weekPerMonth')} />
        {d.weekPerMonth ? null : (
          <F.Pick<string>
            label="1 年 1 月 1 日是"
            get={(x) => String(x.firstWeekday)}
            set={(x, v) => {
              x.firstWeekday = Number(v);
            }}
            options={d.weekdays.map((w, i) => ({ value: String(i), label: w || `第 ${i + 1} 天` }))}
          />
        )}
        <F.Num
          label="每幾年一次閏年"
          hint="0 是沒有閏年。哪個月多幾天，在上面的月份設定。"
          min={0}
          max={1000}
          unit="年"
          get={(x) => x.leapEvery}
          set={(x, v) => {
            x.leapEvery = v;
            fixToday(x);
          }}
        />
        {d.leapEvery ? (
          <>
            <F.Num
              label="但是每幾年不閏"
              hint="0 是沒有這條。"
              min={0}
              max={1000}
              unit="年"
              get={(x) => x.leapSkip}
              set={(x, v) => {
                x.leapSkip = v;
                fixToday(x);
              }}
            />
            {d.leapSkip ? (
              <F.Num
                label="不過每幾年還是閏"
                hint="0 是沒有這條。"
                min={0}
                max={1000}
                unit="年"
                get={(x) => x.leapKeep}
                set={(x, v) => {
                  x.leapKeep = v;
                  fixToday(x);
                }}
              />
            ) : null}
          </>
        ) : null}
      </Section>
      <Section title={`月亮（${d.moons.length}）`} persistKey="world-calendar:moons">
        <PickList
          aria-label="月亮的順序"
          items={d.moons}
          selectedId={moon}
          onSelect={setMoon}
          onItems={(fn) => tool.edit((x) => fn(x.moons))}
          create={() => newMoon()}
          name={(x) => x.name || '（沒有名字）'}
          meta={(x) => `${x.cycle} 天一輪`}
          max={LIMITS.moons}
          addLabel="加月亮"
          removeLabel="刪掉選取的"
          empty="沒有月亮。"
        />
        {o ? (
          <>
            <F.Text label="名字" maxLength={20} {...bind('moons', o.id, 'name')} />
            <F.Num
              label="幾天一輪"
              hint="可以有小數；地球的月亮是 29.53。"
              min={LIMITS.cycle[0]}
              max={LIMITS.cycle[1]}
              step={0.01}
              unit="天"
              {...bind('moons', o.id, 'cycle')}
            />
            <F.Num
              label="第一次新月"
              hint="從 1 年 1 月 1 日算起的第幾天。"
              min={1}
              max={1000}
              {...bind('moons', o.id, 'first')}
            />
            <F.Color label="顏色" {...bind('moons', o.id, 'color')} />
          </>
        ) : null}
      </Section>
      <Section title={`紀元（${d.eras.length}）`} persistKey="world-calendar:eras">
        <PickList
          aria-label="紀元的順序"
          items={d.eras}
          selectedId={era}
          onSelect={setEra}
          onItems={(fn) => tool.edit((x) => fn(x.eras))}
          create={() => newEra({ start: d.today.year })}
          name={(x) => x.name || '（沒有名字）'}
          meta={(x) => `從第 ${x.start} 年`}
          max={LIMITS.eras}
          addLabel="加紀元"
          removeLabel="刪掉選取的"
          empty="沒有紀元，直接寫第幾年。"
        />
        {e ? (
          <>
            <F.Text label="名字" maxLength={20} {...bind('eras', e.id, 'name')} />
            <F.Num
              label="從第幾年開始"
              hint="從曆法的第 1 年算起；那一年就是這個紀元的 1 年。"
              min={YEAR_MIN}
              max={YEAR_MAX}
              unit="年"
              {...bind('eras', e.id, 'start')}
            />
          </>
        ) : null}
      </Section>
    </div>
  );
}
/** 一個不是閏年的年份（算平年的天數用） */
function commonYear(d: CalDoc): number {
  let y = 1;
  while (y < 20 && isLeap(d, y)) y++;
  return y;
}
const leapDays = (d: CalDoc) => d.months.reduce((n, m) => n + m.leap, 0);

/* ---------- 事件 ---------- */

function MonthPick({ value, onChange }: { value: number; onChange: (m: number) => void }) {
  const d = tool.use((x) => x);
  return (
    <Field label="月份">
      <Select
        value={String(value)}
        onValueChange={(v) => onChange(Number(v))}
        options={d.months.map((_, i) => ({ value: String(i + 1), label: monthName(d, i + 1) }))}
      />
    </Field>
  );
}

function EventsTab({
  picked,
  pick,
  go,
}: {
  picked: string;
  pick: (id: string) => void;
  go: (v: YMD) => void;
}) {
  const d = tool.use((x) => x);
  const e = d.events[pickedIndex(d.events, picked)];
  const when = (x: CalDoc['events'][number]) =>
    x.repeat === 'month'
      ? `每月 ${x.day} 日`
      : `${x.repeat === 'once' ? `${x.year} 年 ` : ''}${monthName(d, x.month)} ${x.day} 日`;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`事件（${d.events.length}）`} persistKey="world-calendar:events">
        <PickList
          aria-label="事件的順序"
          data-testid="cal-events"
          items={d.events}
          selectedId={picked}
          onSelect={(id) => {
            pick(id);
            const x = d.events.find((k) => k.id === id);
            if (x && x.repeat !== 'month')
              go({ year: x.repeat === 'once' ? x.year : d.today.year, month: x.month, day: x.day });
          }}
          onItems={(fn) => tool.edit((x) => fn(x.events))}
          create={() => newEvent({ ...d.today })}
          name={(x) => x.name || '（沒有名字）'}
          meta={(x) => `${when(x)}${x.secret ? '・主持人' : ''}`}
          max={LIMITS.events}
          addLabel="加事件"
          removeLabel="刪掉選取的"
          empty="還沒有事件。"
        />
      </Section>
      {e ? (
        <Section title={`事件：${e.name || '（沒有名字）'}`} persistKey="world-calendar:event">
          <F.Text
            label="名字"
            maxLength={40}
            testId="cal-event-name"
            {...bind('events', e.id, 'name')}
          />
          <F.Seg
            label="多久一次"
            {...bind('events', e.id, 'repeat')}
            options={[
              { value: 'year', label: '每年' },
              { value: 'month', label: '每個月' },
              { value: 'once', label: '只有一次' },
            ]}
          />
          {e.repeat === 'once' ? (
            <F.Num
              label="哪一年"
              hint={yearName(d, e.year)}
              min={YEAR_MIN}
              max={YEAR_MAX}
              unit="年"
              {...bind('events', e.id, 'year')}
            />
          ) : null}
          {e.repeat !== 'month' ? (
            <MonthPick
              value={e.month}
              onChange={(v) => tool.edit((x) => bind('events', e.id, 'month').set(x, v))}
            />
          ) : null}
          <F.Num
            label="哪一天"
            hint={
              e.repeat !== 'month' && e.day > longest(d, e.month)
                ? `${monthName(d, e.month)}沒有第 ${e.day} 天，不會出現。`
                : undefined
            }
            min={1}
            max={130}
            unit="日"
            {...bind('events', e.id, 'day')}
          />
          <F.Num
            label="連續幾天"
            min={LIMITS.span[0]}
            max={LIMITS.span[1]}
            unit="天"
            {...bind('events', e.id, 'span')}
          />
          <F.Color label="顏色" {...bind('events', e.id, 'color')} />
          <F.Text label="說明" rows={3} maxLength={500} {...bind('events', e.id, 'note')} />
          <F.Switch label="只給主持人看" {...bind('events', e.id, 'secret')} />
        </Section>
      ) : null}
    </div>
  );
}
const longest = (d: CalDoc, month: number) => {
  const m = d.months[month - 1];
  return m ? m.days + (d.leapEvery ? m.leap : 0) : 0;
};

/* ---------- 今天與日期計算 ---------- */

function DateInputs({ value, onChange }: { value: YMD; onChange: (v: YMD) => void }) {
  const d = tool.use((x) => x);
  const set = (part: Partial<YMD>) => onChange(clampDate(d, { ...value, ...part }));
  return (
    <>
      <Field label="年" hint={yearName(d, value.year)}>
        <NumberInput
          min={YEAR_MIN}
          max={YEAR_MAX}
          value={value.year}
          onChange={(year) => set({ year })}
        />
      </Field>
      <MonthPick value={value.month} onChange={(month) => set({ month })} />
      <Field label="日">
        <NumberInput
          min={1}
          max={Math.max(1, monthLength(d, value.year, value.month))}
          value={value.day}
          onChange={(day) => set({ day })}
        />
      </Field>
    </>
  );
}

function TodayTab({ go }: { go: (v: YMD) => void }) {
  const d = tool.use((x) => x);
  const [other, setOther] = useState<YMD | null>(null);
  const target = clampDate(d, other ?? d.today);
  const now = toNumber(d, d.today);
  const gap = toNumber(d, target) - now;
  const full = nextFull(d.moons, now, 20_000);
  const to = (v: YMD) => {
    tool.edit((x) => {
      x.today = v;
    });
    go(v);
  };
  const move = (n: number) => to(toDate(d, now + n));
  const soon = eventsBetween(d, d.events, now, now + 60)
    .filter((h) => h.part === 1)
    .slice(0, 8);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="今天" persistKey="world-calendar:today">
        <p className="m-0 font-bold" data-testid="cal-today">
          {dateName(d, d.today)}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => move(-1)}>退一天</Button>
          <Button variant="primary" data-testid="cal-next-day" onClick={() => move(1)}>
            過一天
          </Button>
          <Button onClick={() => move(d.weekdays.length)}>過一週</Button>
          <Button onClick={() => move(monthLength(d, d.today.year, d.today.month))}>
            過一個月
          </Button>
        </div>
        <DateInputs value={d.today} onChange={to} />
      </Section>
      <Section title="接下來 60 天" persistKey="world-calendar:soon">
        {soon.length ? (
          <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
            {soon.map((h) => (
              <li key={`${h.event.id}-${h.n}`}>
                {h.n === now ? '今天' : `${h.n - now} 天後`}：{h.event.name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-sm text-muted">沒有事件。</p>
        )}
        {full !== null ? (
          <p className="m-0 text-sm">
            下一次{d.moons.length > 1 ? '所有月亮一起滿月' : '滿月'}：
            {full === now ? '今天' : `${full - now} 天後，${dateName(d, toDate(d, full))}`}
          </p>
        ) : null}
      </Section>
      <Section title="離今天幾天" persistKey="world-calendar:gap">
        <DateInputs value={target} onChange={setOther} />
        <p className="m-0 font-bold" data-testid="cal-gap">
          {gap === 0 ? '就是今天。' : gap > 0 ? `${gap} 天後。` : `${-gap} 天前。`}
        </p>
      </Section>
    </div>
  );
}

/* ---------- 匯出 ---------- */

function LookTab({ view }: { view: View }) {
  const toast = useToast();
  const d = tool.use((x) => x);
  const picture = useCalPicture(d, view);
  const title = d.title.trim() || S.name;
  const name =
    view.mode === 'year'
      ? `${title}-${yearName(d, view.year)}`
      : `${title}-${yearName(d, view.year)}-${monthName(d, view.month)}`;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="外觀" persistKey="world-calendar:look">
        <F.Seg
          label="紙張"
          {...F.on('look')}
          options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
        />
        <F.Color label="標題的顏色" {...F.on('accent')} />
        <Field label="字型">
          <FontPicker
            value={d.font}
            previewText="北境曆 霜月"
            onChange={(v) =>
              tool.edit((x) => {
                x.font = { ...v };
              })
            }
          />
        </Field>
        <F.Switch label="畫月亮" {...F.on('showMoons')} />
        <F.Switch label="標出今天" {...F.on('showToday')} />
        <F.Switch
          label="畫出只給主持人看的事件"
          hint="給玩家之前記得關掉。"
          {...F.on('showSecret')}
        />
      </Section>
      <PictureExport
        current={{ name, picture: picture.picture }}
        bundle={{
          label: '整年每個月一張（ZIP）',
          name: `${title}-${yearName(d, view.year)}`,
          build: () => ({
            pictures: [
              { name: '00-年曆', picture: yearPicture(d, view.year) },
              ...d.months.flatMap((_, i) =>
                monthLength(d, view.year, i + 1) > 0
                  ? [
                      {
                        name: `${String(i + 1).padStart(2, '0')}-${monthName(d, i + 1)}`,
                        picture: monthPicture(d, view.year, i + 1).picture,
                      },
                    ]
                  : [],
              ),
            ],
            files: [{ name: '事件.txt', data: new TextEncoder().encode(yearText(d, view.year)) }],
          }),
        }}
      />
      <Button
        icon={<Copy />}
        onClick={async () => {
          const ok = await copyText(yearText(d, view.year));
          toast(
            ok
              ? { title: '已複製這一年的事件', tone: 'success' }
              : { title: '複製失敗', tone: 'danger' },
          );
        }}
      >
        複製這一年的事件
      </Button>
    </div>
  );
}

/* ---------- 預覽 ---------- */

function useCalPicture(d: CalDoc, view: View) {
  const [tick, setTick] = useState(0);
  const { family, weight } = d.font;
  const text = useMemo(
    () =>
      [
        ...new Set(
          [
            '0123456789年月日前閏（）曆法還有件每',
            d.title,
            ...d.months.map((m) => m.name),
            ...d.weekdays,
            ...d.moons.map((m) => m.name),
            ...d.eras.map((m) => m.name),
            ...d.events.map((m) => m.name),
          ].join(''),
        ),
      ]
        .filter((c) => c.trim())
        .sort()
        .join(''),
    [d],
  );
  useEffect(() => {
    let live = true;
    void Promise.all([
      ensureFont(family, weight, text),
      ensureFont(family, Math.min(900, weight + 200), text),
    ])
      .catch(() => [])
      .then(() => {
        if (live) setTick((n) => n + 1);
      });
    return () => {
      live = false;
    };
  }, [family, weight, text]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（tick）之後要重畫
  return useMemo(
    () =>
      view.mode === 'year'
        ? { picture: yearPicture(d, view.year), cells: [] }
        : monthPicture(d, view.year, view.month),
    [d, view.mode, view.year, view.month, tick],
  );
}

function DayPanel({
  day,
  addEvent,
  setToday,
}: {
  day: YMD;
  addEvent: () => void;
  setToday: () => void;
}) {
  const d = tool.use((x) => x);
  const n = toNumber(d, day);
  const w = weekdayOf(d, day);
  const gap = n - toNumber(d, d.today);
  const hits = eventsBetween(d, d.events, n, n);
  return (
    <section
      aria-label="選取的這一天"
      data-testid="cal-day"
      className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-surface p-3 text-sm"
    >
      <p className="m-0">
        <strong>{dateName(d, day)}</strong>
        {w === null ? '' : `，${d.weekdays[w]}`}，
        {gap === 0 ? '今天' : gap > 0 ? `${gap} 天後` : `${-gap} 天前`}
      </p>
      {d.moons.length ? (
        <p className="m-0">
          {d.moons.map((m) => `${m.name}：${PHASES[moonPhase(m, n)]}`).join('　')}
        </p>
      ) : null}
      {hits.map((h) => (
        <p key={h.event.id} className="m-0">
          {h.event.name}
          {h.event.span > 1 ? `（第 ${h.part} 天，共 ${h.event.span} 天）` : ''}
          {h.event.secret ? '（主持人）' : ''}
          {h.event.note.trim() ? `：${h.event.note.trim()}` : ''}
        </p>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" icon={<MapPin />} disabled={gap === 0} onClick={setToday}>
          設成今天
        </Button>
        <Button
          size="sm"
          icon={<CalendarPlus />}
          disabled={d.events.length >= LIMITS.events}
          onClick={addEvent}
        >
          在這天加事件
        </Button>
      </div>
    </section>
  );
}

export function App() {
  const d = tool.use((x) => x);
  const [state, setView] = useState<View>(() => ({ ...d.today, mode: 'month' }));
  const view: View = { ...clampDate(d, state), mode: state.mode };
  const [tab, setTab] = useState('rules');
  const [picked, setPicked] = useState('');
  const { picture, cells } = useCalPicture(d, view);
  const go = (v: YMD) => setView((s) => ({ ...v, mode: s.mode }));
  const step = (by: number) => {
    if (view.mode === 'year') {
      go(clampDate(d, { ...view, year: view.year + by }));
      return;
    }
    /* 上一個月的最後一天、下一個月的第一天；閏年才有的月份會自動跳過 */
    const first = toNumber(d, { ...view, day: 1 });
    const n = by < 0 ? first - 1 : first + monthLength(d, view.year, view.month);
    const to = toDate(d, n);
    if (to.year >= YEAR_MIN && to.year <= YEAR_MAX) go({ ...to, day: 1 });
  };
  return (
    <DocToolShell
      pictureFonts={false}
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: 'rules', label: '曆法', content: <RulesTab /> },
            {
              value: 'events',
              label: '事件',
              content: <EventsTab picked={picked} pick={setPicked} go={go} />,
            },
            { value: 'today', label: '今天', content: <TodayTab go={go} /> },
            { value: 'output', label: '匯出', content: <LookTab view={view} /> },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented<View['mode']>
              aria-label="看月曆或年曆"
              value={view.mode}
              onValueChange={(mode) => setView({ ...view, mode })}
              options={[
                { value: 'month', label: '月曆' },
                { value: 'year', label: '年曆' },
              ]}
            />
            <IconButton
              label={view.mode === 'year' ? '上一年' : '上個月'}
              icon={<ChevronLeft />}
              onClick={() => step(-1)}
            />
            <span className="min-w-0 text-sm font-bold" data-testid="cal-view">
              {yearName(d, view.year)}
              {view.mode === 'month' ? ` ${monthName(d, view.month)}` : ''}
            </span>
            <IconButton
              label={view.mode === 'year' ? '下一年' : '下個月'}
              icon={<ChevronRight />}
              onClick={() => step(1)}
            />
            <Button size="sm" onClick={() => go(d.today)}>
              回到今天
            </Button>
          </div>
          <PictureStage picture={picture} label="曆法預覽" testId="cal-canvas" fitUpscale>
            {cells.map((c) => (
              <button
                key={c.day}
                type="button"
                aria-label={`${monthName(d, view.month)} ${c.day} 日`}
                aria-pressed={view.day === c.day}
                onClick={() => go({ ...view, day: c.day })}
                className="absolute rounded-md border-2 border-transparent hover:border-accent aria-pressed:border-accent"
                style={{
                  left: `${(c.x / picture.width) * 100}%`,
                  top: `${(c.y / picture.height) * 100}%`,
                  width: `${(c.w / picture.width) * 100}%`,
                  height: `${(c.h / picture.height) * 100}%`,
                }}
              />
            ))}
          </PictureStage>
          {view.mode === 'month' ? (
            <DayPanel
              day={view}
              setToday={() =>
                tool.edit((x) => {
                  x.today = { year: view.year, month: view.month, day: view.day };
                })
              }
              addEvent={() => {
                const e = newEvent({
                  repeat: 'once',
                  year: view.year,
                  month: view.month,
                  day: view.day,
                });
                tool.edit((x) => {
                  x.events.push(e);
                });
                setPicked(e.id);
                setTab('events');
              }}
            />
          ) : null}
        </div>
      }
    />
  );
}
