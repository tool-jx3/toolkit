/** 訓練表與紀錄：排一週的訓練、該拿多重的啞鈴、記下每一組與進步的圖。規格：docs/refactor/specs/gym-plan.md */
import { ClipboardCopy, Dices, NotebookPen, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { copyText } from '@/core/files';
import { loadImage } from '@/core/image';
import { openPart } from '@/core/parts';
import type { Bitmap } from '@/core/vector/kit';
import {
  Button,
  Field,
  IconButton,
  Notice,
  NumberInput,
  Section,
  Segmented,
  Select,
  Slider,
  TextInput,
  useToast,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PicturePdfButton } from '@/ui/PicturePdf';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { type Clip, clipOf } from '../catalog';
import { needsOf } from '../howto';
import { showClip } from '../link';
import { thumbUrl } from '../thumbs';
import { A4, entryText, noteOf, planText, progressPicture, type Thumbs, weekPicture } from './art';
import {
  addEntry,
  bestByDay,
  bySeconds,
  dayName,
  type Entry,
  isDate,
  lastOf,
  type PlanDoc,
  replan,
  swapItem,
  today,
  tool,
} from './model';
import {
  type Day,
  doseOf,
  doseText,
  GOALS,
  type Goal,
  type Item,
  KITS,
  type KitId,
  MAX_DAYS,
  MIN_DAYS,
  oftenOf,
  REST,
} from './program';
import { patchView, type TabId, useView } from './session';
import { GOAL_LABEL, KIT_LABEL, LEVEL_LABEL, S } from './strings';
import {
  forReps,
  LEVELS,
  LIFT_LABEL,
  LIFTS,
  oneRep,
  pairsFor,
  startFor,
  startWith,
  toKg,
  toUnit,
  UNITS,
  usefulWeight,
  weightText,
} from './weights';

const F = createDocFields(tool);

/* ---------- 動作的圖 ---------- */

const bitmaps = new Map<string, Bitmap>();
const asked = new Map<string, Promise<void>>();
function load(id: string): Promise<void> {
  let p = asked.get(id);
  if (!p) {
    const url = thumbUrl(id);
    p = url
      ? loadImage(url).then(
          (b) => {
            bitmaps.set(id, { source: b, width: b.width, height: b.height });
          },
          () => {
            asked.delete(id);
          },
        )
      : Promise.resolve();
    asked.set(id, p);
  }
  return p;
}
/** 表上要用的圖；載好了才換成新的一份，畫面跟著重畫 */
function useThumbs(ids: readonly string[]): { thumbs: Thumbs; waiting: boolean } {
  const key = ids.join('|');
  const [thumbs, setThumbs] = useState<Thumbs>(() => new Map(bitmaps));
  useEffect(() => {
    let on = true;
    void Promise.all(key.split('|').filter(Boolean).map(load)).then(() => {
      if (on) setThumbs(new Map(bitmaps));
    });
    return () => {
      on = false;
    };
  }, [key]);
  return { thumbs, waiting: ids.some((id) => !thumbs.has(id) && !!thumbUrl(id)) };
}

/* ---------- 訓練表 ---------- */

const record = (clip: string) => patchView({ tab: 'log', view: 'progress', clip });

function ItemRow({ day, item }: { day: Day; item: Item }) {
  const d = tool.use((v) => v);
  const c = clipOf(item.clip);
  if (!c) return null;
  const change = (fn: (x: Item) => void) =>
    tool.edit((v) => {
      const x = v.plan.find((p) => p.id === day.id)?.items.find((i) => i.id === item.id);
      if (x) fn(x);
    });
  const note = noteOf(item, c, d);
  const needs = needsOf(c);
  return (
    <li className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-border py-2 last:border-b-0">
      <button
        type="button"
        onClick={() => void showClip(c.id)}
        aria-label={`看${c.name}怎麼做`}
        title="看怎麼做"
        className="h-14 w-20 shrink-0 cursor-pointer overflow-hidden rounded-md border border-border bg-surface-2 p-0 hover:border-accent"
      >
        <img src={thumbUrl(c.id)} alt="" className="size-full object-contain" />
      </button>
      <div className="flex min-w-40 flex-1 flex-col gap-1">
        <span className="text-sm font-bold">
          {c.name}
          {item.pick && <span className="ml-2 text-xs font-normal text-accent">自己加的</span>}
        </span>
        <TextInput
          aria-label={`${c.name}的份量`}
          className="h-7 text-xs"
          value={item.own}
          maxLength={30}
          placeholder={doseText(c, d.goal)}
          onFocus={tool.gesture.begin}
          onBlur={tool.gesture.commit}
          onChange={(e) =>
            change((x) => {
              x.own = e.target.value;
            })
          }
        />
        {(note || needs.length > 0) && (
          <span className="text-xs text-muted">
            {[note, needs.length ? `要準備：${needs.join('、')}` : ''].filter(Boolean).join('。')}
          </span>
        )}
      </div>
      <span className="ml-auto flex shrink-0 gap-1">
        <IconButton
          size="sm"
          label={`${c.name}：換一個`}
          icon={<RefreshCw />}
          onClick={() => tool.edit((v) => swapItem(v, day.id, item.id))}
        />
        <IconButton
          size="sm"
          label={`${c.name}：記一組`}
          icon={<NotebookPen />}
          onClick={() => record(c.id)}
        />
        <IconButton
          size="sm"
          label={`${c.name}：拿掉`}
          icon={<X />}
          onClick={() =>
            tool.edit((v) => {
              const p = v.plan.find((x) => x.id === day.id);
              if (p) p.items = p.items.filter((x) => x.id !== item.id);
            })
          }
        />
      </span>
    </li>
  );
}
function PlanTab() {
  const plan = tool.use((d) => d.plan);
  const goal = tool.use((d) => d.goal);
  const often = oftenOf(plan);
  const few = often.filter((o) => o.days < 2);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="怎麼練"
        fixed
        description="換天數、器材、目標會重新排；自己加的動作會留著。按復原可以回到剛才的表。"
      >
        <F.Seg
          label="一週練幾天"
          get={(d) => String(d.days)}
          set={(d, v) => {
            d.days = Number(v);
            replan(d);
          }}
          options={Array.from({ length: MAX_DAYS - MIN_DAYS + 1 }, (_, i) => ({
            value: String(MIN_DAYS + i),
            label: `${MIN_DAYS + i} 天`,
          }))}
        />
        <F.Seg<KitId>
          label="有什麼器材"
          get={(d) => d.kit}
          set={(d, v) => {
            d.kit = v;
            replan(d);
          }}
          options={KITS.map((value) => ({ value, label: KIT_LABEL[value] }))}
        />
        <F.Seg<Goal>
          label="想練什麼"
          get={(d) => d.goal}
          set={(d, v) => {
            d.goal = v;
            replan(d);
          }}
          options={GOALS.map((value) => ({ value, label: GOAL_LABEL[value] }))}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Dices />}
            onClick={() =>
              tool.edit((d) => {
                d.turn = (d.turn + 1) % 1000;
                replan(d);
              })
            }
          >
            換一批動作
          </Button>
          <Button
            icon={<Plus />}
            onClick={async () => {
              const session = await import('../session');
              session.patchView({ tab: 'clips' });
              openPart('gym-motion');
            }}
          >
            去「動作」挑
          </Button>
        </div>
      </Section>
      {plan.map((day, i) => (
        <Section key={day.id} title={dayName(day, i)} persistKey={`gym-plan:day${i}`}>
          <TextInput
            aria-label={`第 ${i + 1} 天的名稱`}
            value={day.name}
            maxLength={12}
            placeholder="這天的名稱"
            onFocus={tool.gesture.begin}
            onBlur={tool.gesture.commit}
            onChange={(e) =>
              tool.edit((d) => {
                d.plan[i]!.name = e.target.value;
              })
            }
          />
          {day.items.length ? (
            <ul className="m-0 flex list-none flex-col p-0" data-testid="plan-day">
              {day.items.map((item) => (
                <ItemRow key={item.id} day={day} item={item} />
              ))}
            </ul>
          ) : (
            <Notice>這一天沒有動作。按「換一批動作」重排，或去「動作」挑。</Notice>
          )}
        </Section>
      ))}
      <Section title="一週練到幾次" persistKey="gym-plan:often">
        <ul
          className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-1 p-0 text-sm sm:grid-cols-3"
          data-testid="plan-often"
        >
          {often.map((o) => (
            <li key={o.name} className="flex justify-between gap-2">
              <span>{o.name}</span>
              <span className={`tabular-nums ${o.days < 2 ? 'text-warning' : 'text-muted'}`}>
                {o.days} 天
              </span>
            </li>
          ))}
        </ul>
        <p className="m-0 text-sm text-muted">
          {few.length
            ? `一般建議大肌群一週練兩次以上。${few.map((o) => o.name).join('、')}還不到兩次，可以多練一天或加動作。`
            : '每個大肌群一週都練到兩次以上。'}
        </p>
        <p className="m-0 text-sm text-muted">{REST[goal]}</p>
      </Section>
    </div>
  );
}

/* ---------- 啞鈴重量 ---------- */

function WeightTab() {
  const { me, unit } = tool.use((d) => d);
  const pairs = pairsFor(me, unit);
  const used = usefulWeight(me);
  const word = ['輕的', '中等的', '重的'];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="你的狀況" fixed>
        <F.Seg
          label="身體"
          get={(d) => d.me.sex}
          set={(d, v) => {
            d.me.sex = v;
          }}
          options={[
            { value: 'male', label: '男性' },
            { value: 'female', label: '女性' },
          ]}
        />
        <F.Seg
          label="練多久了"
          get={(d) => d.me.level}
          set={(d, v) => {
            d.me.level = v;
          }}
          options={LEVELS.map((value) => ({ value, label: LEVEL_LABEL[value] }))}
        />
        <F.Seg
          label="重量的單位"
          {...F.on('unit')}
          options={UNITS.map((value) => ({ value, label: value === 'kg' ? '公斤' : '磅' }))}
        />
        <Field label="體重">
          <Slider
            min={Math.ceil(toUnit(35, unit))}
            max={Math.floor(toUnit(150, unit))}
            unit={unit}
            value={Math.round(toUnit(me.weight, unit))}
            onChange={tool.gesture.live((v: number) =>
              tool.edit((d) => {
                d.me.weight = toKg(v, unit);
              }),
            )}
            onCommit={tool.gesture.commit}
          />
        </Field>
        <F.Slide
          label="身高"
          min={130}
          max={210}
          unit="cm"
          get={(d) => d.me.height}
          set={(d, v) => {
            d.me.height = v;
          }}
        />
      </Section>
      <Section title="先準備這幾對" fixed>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0" data-testid="plan-pairs">
          {pairs.map((p) => (
            <li
              key={p.size}
              className="rounded-md border border-border bg-surface-2 px-3 py-2 text-sm"
            >
              <b className="text-lg tabular-nums">{p.size}</b> {unit}
            </li>
          ))}
        </ul>
        <p className="m-0 text-sm text-muted">
          {pairs.length > 3
            ? `預算不夠就先買${[pairs[0]!, pairs[Math.floor(pairs.length / 2)]!, pairs.at(-1)!]
                .map((p, i) => `${word[i]} ${p.size} ${unit}`)
                .join('、')}；或買可以調整重量的啞鈴。`
            : '也可以買能調整重量的啞鈴，之後進步了不用再買。'}
        </p>
      </Section>
      <Section title="每種動作從多重開始" fixed description="一隻手拿的重量，大約做得起 12 下。">
        <dl
          className="m-0 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-sm"
          data-testid="plan-start"
        >
          {LIFTS.map((lift) => (
            <div key={lift} className="contents">
              <dt>{LIFT_LABEL[lift]}</dt>
              <dd className="m-0 text-right font-bold tabular-nums">
                {startWith(me, lift, unit)} {unit}
              </dd>
            </div>
          ))}
        </dl>
        <F.Switch label="寫在訓練表上" hint="還沒有紀錄的啞鈴動作才寫。" {...F.on('hints')} />
        <Notice>
          這是照體重抓的概數，只當第一次拿的起點。拿起來做得到 15 下以上就換重一點，做不到 8
          下就換輕一點。
          {used < me.weight - 0.5 &&
            `體重裡的脂肪不會幫忙出力，所以這裡用 ${weightText(Math.round(used), unit)} 來算。`}
        </Notice>
      </Section>
    </div>
  );
}

/* ---------- 紀錄 ---------- */

/** 正在記哪個動作：選過的，不然是訓練表的第一個 */
const chosen = (d: PlanDoc, id: string): Clip =>
  clipOf(id) ??
  clipOf(d.log.at(-1)?.clip ?? d.plan.flatMap((p) => p.items)[0]?.clip ?? '') ??
  clipOf('push-up')!;
function LogTab() {
  const d = tool.use((v) => v);
  const picked = useView((s) => s.data.clip);
  const clip = chosen(d, picked);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SetForm key={clip.id} clip={clip} d={d} />
      <Stats clip={clip} d={d} />
      <History clip={clip} d={d} />
    </div>
  );
}
/** 沒記過的動作先填一個起點：啞鈴照體重估，槓鈴是空槓 */
function firstWeight(c: Clip, { me, unit }: PlanDoc): number {
  if (bySeconds(c)) return 0;
  const start = startFor(c, me, unit);
  if (start) return toKg(start, unit);
  return /^(ez-)?bar|barbell/.test(c.id) ? 20 : 0;
}
const option = (id: string) => ({ value: id, label: clipOf(id)!.name });
function SetForm({ clip, d }: { clip: Clip; d: PlanDoc }) {
  const toast = useToast();
  const { unit } = d;
  const seconds = bySeconds(clip);
  const last = lastOf(d.log, clip.id);
  const [kg, setKg] = useState(() => last?.kg ?? firstWeight(clip, d));
  const [n, setN] = useState(last?.n ?? (seconds ? 30 : 10));
  const [date, setDate] = useState(today);
  const inPlan = [...new Set(d.plan.flatMap((p) => p.items.map((x) => x.clip)))];
  const before = [...new Set(d.log.map((e) => e.clip))].filter((id) => !inPlan.includes(id));
  const known = inPlan.includes(clip.id) || before.includes(clip.id);
  return (
    <Section title="記一組" fixed>
      <Field label="動作" hint="別的動作：到「動作」找到它，按「記一組」。">
        <Select
          value={clip.id}
          onValueChange={(id) => record(id)}
          options={[
            ...(known ? [] : [{ label: '剛才選的', options: [option(clip.id)] }]),
            ...(inPlan.length ? [{ label: '訓練表上的', options: inPlan.map(option) }] : []),
            ...(before.length ? [{ label: '以前記過的', options: before.map(option) }] : []),
          ]}
          data-testid="plan-clip"
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="重量" hint="徒手寫 0；啞鈴寫一隻手的">
          <NumberInput
            min={0}
            max={unit === 'kg' ? 500 : 1100}
            step={unit === 'kg' ? 0.5 : 1}
            precision={1}
            unit={unit}
            value={toUnit(kg, unit)}
            onChange={(v) => setKg(toKg(v, unit))}
          />
        </Field>
        <Field label={seconds ? '幾秒' : '幾下'}>
          <NumberInput
            min={1}
            max={seconds ? 7200 : 500}
            unit={seconds ? '秒' : '下'}
            value={n}
            onChange={setN}
          />
        </Field>
      </div>
      <Field label="哪一天">
        <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Button
        variant="primary"
        icon={<Plus />}
        disabled={!isDate(date)}
        onClick={() => {
          let best = false;
          tool.edit((v) => {
            best = addEntry(v, { clip: clip.id, date, kg, n });
          });
          patchView({ clip: clip.id, view: 'progress' });
          const what = entryText({ id: '', clip: clip.id, date, kg, n }, unit);
          toast(
            best
              ? { title: `新紀錄！${clip.name} ${what}`, tone: 'success' }
              : { title: `記下了：${clip.name} ${what}`, tone: 'success' },
          );
        }}
      >
        記下這一組
      </Button>
    </Section>
  );
}
function Stats({ clip, d }: { clip: Clip; d: PlanDoc }) {
  const points = bestByDay(d.log, clip.id);
  const top = points.reduce<(typeof points)[number] | null>(
    (a, p) => (!a || p.score > a.score ? p : a),
    null,
  );
  if (!top) return null;
  const lifted = !bySeconds(clip) && top.entry.kg > 0;
  const max = lifted ? oneRep(top.entry.kg, top.entry.n) : 0;
  const recent = points.at(-1)!.entry;
  const goal = doseOf(clip, d.goal).top;
  return (
    <Section title="目前的程度" fixed>
      <dl
        className="m-0 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-sm"
        data-testid="plan-best"
      >
        <dt>最好的一組</dt>
        <dd className="m-0 text-right font-bold tabular-nums">
          {entryText(top.entry, d.unit)}（{top.date}）
        </dd>
        {lifted && (
          <>
            <dt>只做一下，大約最多</dt>
            <dd className="m-0 text-right font-bold tabular-nums">{weightText(max, d.unit)}</dd>
            {[5, 8, 12].map((r) => (
              <div key={r} className="contents">
                <dt className="text-muted">想做 {r} 下，大約拿</dt>
                <dd className="m-0 text-right tabular-nums">
                  {weightText(forReps(max, r), d.unit)}
                </dd>
              </div>
            ))}
          </>
        )}
      </dl>
      {goal > 0 && recent.n >= goal && (
        <p className="m-0 text-sm">
          {lifted
            ? `上次已經做到 ${recent.n} 下，下次可以加一點重量。`
            : `上次已經做到 ${recent.n} 下，可以慢慢放、加重量，或按「換一個」換難一點的。`}
        </p>
      )}
      {lifted && top.entry.n > 12 && (
        <p className="m-0 text-sm text-muted">一組超過 12 下時，估出來的最大重量不太準。</p>
      )}
    </Section>
  );
}
function History({ clip, d }: { clip: Clip; d: PlanDoc }) {
  const [all, setAll] = useState(false);
  const mine = all ? d.log : d.log.filter((e) => e.clip === clip.id);
  /* 新的在前面；同一天的，後記的在前面 */
  const list = mine
    .map((e, i) => [e, i] as const)
    .sort(([a, i], [b, j]) => b.date.localeCompare(a.date) || j - i)
    .map(([e]) => e);
  const days = [...new Set(list.map((e) => e.date))].slice(0, 60);
  const remove = (e: Entry) =>
    tool.edit((v) => {
      v.log = v.log.filter((x) => x.id !== e.id);
    });
  return (
    <Section title={`做過的（${mine.length} 組）`} persistKey="gym-plan:history">
      <Segmented
        aria-label="列出哪些"
        value={all ? 'all' : 'one'}
        onValueChange={(v) => setAll(v === 'all')}
        options={[
          { value: 'one', label: '這個動作' },
          { value: 'all', label: '全部' },
        ]}
      />
      {days.length ? (
        <ul className="m-0 flex list-none flex-col gap-3 p-0" data-testid="plan-history">
          {days.map((day) => (
            <li key={day} className="flex flex-col gap-1">
              <b className="text-sm tabular-nums">{day}</b>
              <ul className="m-0 flex list-none flex-col p-0">
                {list
                  .filter((e) => e.date === day)
                  .map((e) => (
                    <li key={e.id} className="flex items-center gap-2 text-sm">
                      <span className="min-w-0 flex-1">
                        {all && `${clipOf(e.clip)!.name}　`}
                        <span className="tabular-nums">{entryText(e, d.unit)}</span>
                      </span>
                      <IconButton
                        size="sm"
                        label={`刪掉 ${day} 的 ${entryText(e, d.unit)}`}
                        icon={<Trash2 />}
                        onClick={() => remove(e)}
                      />
                    </li>
                  ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">還沒有紀錄。</p>
      )}
    </Section>
  );
}

/* ---------- 整頁 ---------- */

function Output({ d, thumbs, waiting }: { d: PlanDoc; thumbs: Thumbs; waiting: boolean }) {
  const toast = useToast();
  return (
    <Section title="印出來、貼到別的地方" fixed>
      <F.Text label="標題" placeholder="一週的訓練表" maxLength={40} {...F.on('title')} />
      <F.Switch label="放動作的圖" {...F.on('pictures')} />
      <div className="flex flex-wrap gap-2">
        <PicturePdfButton
          label="訓練表存成 PDF（A4）"
          name={d.title.trim() || '一週的訓練表'}
          size={A4}
          build={() => [{ picture: weekPicture(d, thumbs) }]}
          disabled={waiting && d.pictures ? '動作的圖還在下載' : null}
          testId="plan-pdf"
        />
        <Button
          icon={<ClipboardCopy />}
          onClick={async () => {
            const ok = await copyText(planText(d));
            toast(
              ok
                ? { title: '訓練表複製好了', tone: 'success' }
                : { title: '複製失敗', tone: 'danger' },
            );
          }}
        >
          複製成文字
        </Button>
      </div>
    </Section>
  );
}
export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const { tab, view, clip: picked } = useView((s) => s.data);
  const { plan, log, unit } = d;
  const ids = useMemo(() => [...new Set(plan.flatMap((p) => p.items.map((x) => x.clip)))], [plan]);
  const { thumbs, waiting } = useThumbs(ids);
  const clip = chosen(d, picked);
  const views = useMemo(
    () => [
      {
        value: 'week',
        label: '一週的表',
        name: d.title.trim() || '一週的訓練表',
        picture: () => weekPicture(d, thumbs),
      },
      {
        value: 'progress',
        label: '進步的圖',
        name: `${clip.name}的進步`,
        picture: () => progressPicture(clip, bestByDay(log, clip.id), unit),
      },
    ],
    [d, thumbs, clip, log, unit],
  );
  const sets = plan.reduce(
    (a, p) => a + p.items.reduce((s, x) => s + doseOf(clipOf(x.clip)!, d.goal).sets, 0),
    0,
  );
  return (
    <PictureToolShell
      tool={tool}
      id="plan"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tab={tab}
      onTab={(t) =>
        patchView({
          tab: t as TabId,
          ...(t === 'log' ? { view: 'progress' } : t === 'plan' ? { view: 'week' } : {}),
        })
      }
      view={view}
      onView={(v) => patchView({ view: v as 'week' | 'progress' })}
      tabs={[
        { value: 'plan', label: '訓練表', content: <PlanTab /> },
        { value: 'weight', label: '啞鈴重量', content: <WeightTab /> },
        { value: 'log', label: '紀錄', content: <LogTab /> },
      ]}
      views={views}
      bundle={null}
      waiting={waiting && d.pictures}
      output={<Output d={d} thumbs={thumbs} waiting={waiting} />}
      below={`${
        view === 'week'
          ? `一週 ${plan.length} 天，一共 ${sets} 組。`
          : `${clip.name}：${bestByDay(log, clip.id).length} 天的紀錄。`
      }${S.care}`}
      stage={{ maxViewportHeight: 'min(78dvh, 980px)', sharp: true }}
    />
  );
}
