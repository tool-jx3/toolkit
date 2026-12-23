/** 列車時刻表：車站看板、時刻表、運行圖與最快的車。規格：docs/refactor/specs/train-timetable.md */
import { useDeferredValue, useMemo, useState } from 'react';
import { Field, Section, Segmented, Select, Tabs, Toggle } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { stationIndex, timetablePicture } from './art';
import {
  type Change,
  DIRS,
  MAX_SERVICES,
  MAX_STATIONS,
  newChange,
  newService,
  newStation,
  type Service,
  type Station,
  type TrainDoc,
  tool,
  VIEWS,
  type View,
} from './model';
import { DIR_LABEL, S, VIEW_LABEL } from './strings';
import { clock, fastest, parseClock, trainsOf } from './trains';

const F = createDocFields(tool);
const badClock = (t: string) => (parseClock(t) === null ? '寫成「06:10」。' : undefined);
const stationOptions = (list: readonly Station[]) =>
  list.map((s, i) => ({ value: s.id, label: s.name.trim() || `第 ${i + 1} 站` }));

function StationsTab() {
  const list = tool.use((d) => d.stations);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(list, id);
  const on = <K extends keyof Station>(k: K) => ({
    get: (d: TrainDoc) => (d.stations[i] ?? newStation())[k],
    set: (d: TrainDoc, v: Station[K]) => {
      const x = d.stations[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="車站" persistKey="train-timetable:stations">
        <PickList
          aria-label="車站"
          items={list}
          selectedId={list[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.stations))}
          create={newStation}
          name={(s, k) => s.name.trim() || `第 ${k + 1} 站`}
          meta={(s, k) => (k ? `${s.run} 分` : '起點')}
          max={MAX_STATIONS}
          min={2}
          addLabel="加一站"
          removeLabel="拿掉這站"
        />
        {i >= 0 ? (
          <>
            <F.Text label="站名" maxLength={12} testId="train-station" {...on('name')} />
            {i > 0 ? (
              <F.Num label="從上一站開過來" unit="分" min={1} max={600} {...on('run')} />
            ) : null}
          </>
        ) : null}
        <F.Num label="每站停幾分鐘" unit="分" min={0} max={10} {...F.on('dwell')} />
      </Section>
      <Section title="路線" persistKey="train-timetable:line">
        <F.Text label="路線名稱" maxLength={20} {...F.on('line')} />
        <F.Text label="公司" maxLength={20} {...F.on('company')} />
        <F.Color label="顏色" {...F.on('color')} />
      </Section>
    </div>
  );
}
function TrainsTab() {
  const list = tool.use((d) => d.services);
  const stations = tool.use((d) => d.stations);
  const changes = tool.use((d) => d.changes);
  const [id, setId] = useState<string | null>(null);
  const [cid, setCid] = useState<string | null>(null);
  const i = pickedIndex(list, id);
  const c = pickedIndex(changes, cid);
  const s = list[i];
  const change = changes[c];
  const all = tool.use((d) => d);
  const numbers = useMemo(() => new Set(trainsOf(all).map((t) => t.no)), [all]);
  const on = <K extends keyof Service>(k: K) => ({
    get: (d: TrainDoc) => (d.services[i] ?? newService())[k],
    set: (d: TrainDoc, v: Service[K]) => {
      const x = d.services[i];
      if (x) x[k] = v;
    },
  });
  const onc = <K extends keyof Change>(k: K) => ({
    get: (d: TrainDoc) => (d.changes[c] ?? newChange())[k],
    set: (d: TrainDoc, v: Change[K]) => {
      const x = d.changes[c];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="車種" persistKey="train-timetable:services">
        <PickList
          aria-label="車種"
          items={list}
          selectedId={s?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.services))}
          create={newService}
          name={(x, k) => x.name.trim() || `第 ${k + 1} 種`}
          meta={(x) => (x.first === x.last ? x.first : `每 ${x.every} 分`)}
          max={MAX_SERVICES}
          addLabel="加一種"
          removeLabel="拿掉這種"
          empty="還沒有車。"
        />
        {s ? (
          <>
            <F.Text label="名稱" maxLength={10} {...on('name')} />
            <F.Color label="顏色" {...on('color')} />
            <F.Seg
              label="開往"
              {...on('dir')}
              options={DIRS.map((v) => ({ value: v, label: DIR_LABEL[v] }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <F.Text label="首班" error={badClock(s.first)} maxLength={8} {...on('first')} />
              <F.Text label="末班" error={badClock(s.last)} maxLength={8} {...on('last')} />
            </div>
            <F.Num label="多久一班" unit="分" min={5} max={1440} {...on('every')} />
          </>
        ) : null}
      </Section>
      {s && stations.length > 2 ? (
        <Section title="這種車停哪些站" persistKey="train-timetable:skips">
          {stations.slice(1, -1).map((x, k) => (
            <Field key={x.id} label={x.name.trim() || `第 ${k + 2} 站`} layout="inline">
              <Toggle
                checked={!s.skips.includes(x.id)}
                onCheckedChange={(v) =>
                  tool.edit((d) => {
                    const it = d.services[i];
                    if (!it) return;
                    it.skips = v ? it.skips.filter((q) => q !== x.id) : [...it.skips, x.id];
                  })
                }
              />
            </Field>
          ))}
        </Section>
      ) : null}
      <Section title="誤點與停駛" persistKey="train-timetable:changes">
        <PickList
          aria-label="誤點與停駛"
          items={changes}
          selectedId={change?.id ?? null}
          onSelect={setCid}
          onItems={(fn) => tool.edit((d) => fn(d.changes))}
          create={newChange}
          name={(x) => (x.no.trim() ? `${x.no} 次` : '（還沒填車次）')}
          meta={(x) => (x.cancel ? '停駛' : `晚 ${x.delay} 分`)}
          max={30}
          addLabel="加一班"
          removeLabel="拿掉這班"
          empty="每一班都準點。"
        />
        {change ? (
          <>
            <F.Text
              label="車次"
              hint="全線時刻表上看得到。"
              error={
                change.no.trim() && !numbers.has(change.no.trim()) ? '沒有這個車次。' : undefined
              }
              maxLength={8}
              {...onc('no')}
            />
            <F.Switch label="停駛" {...onc('cancel')} />
            {change.cancel ? null : (
              <F.Num label="晚幾分鐘" unit="分" min={0} max={600} {...onc('delay')} />
            )}
            <F.Text
              label="看板上寫的狀況"
              hint="空白就寫「停駛」或「晚幾分」。"
              maxLength={20}
              {...onc('note')}
            />
          </>
        ) : null}
      </Section>
    </div>
  );
}
function AskTab() {
  const d = tool.use((x) => x);
  const options = stationOptions(d.stations);
  const [a, b] = [d.ask.from, d.ask.to].map((id) => d.stations.findIndex((s) => s.id === id));
  const at = parseClock(d.ask.at);
  const legs = useMemo(
    () =>
      a! >= 0 && b! >= 0 && a !== b && at !== null ? fastest(trainsOf(d), a!, b!, at) : undefined,
    [d, a, b, at],
  );
  const name = (i: number) => options[i]?.label ?? '';
  const pick = (k: 'from' | 'to') => (v: string) =>
    tool.edit((n) => {
      n.ask[k] = v;
    });
  return (
    <Section title="查最快的車" persistKey="train-timetable:ask">
      <Field label="人在哪一站">
        <Select value={d.ask.from ?? ''} onValueChange={pick('from')} options={options} />
      </Field>
      <F.Text
        label="幾點在那裡"
        error={badClock(d.ask.at)}
        maxLength={8}
        testId="train-ask"
        get={(n) => n.ask.at}
        set={(n, v) => {
          n.ask.at = v;
        }}
      />
      <Field label="要到哪一站">
        <Select value={d.ask.to ?? ''} onValueChange={pick('to')} options={options} />
      </Field>
      <output
        data-testid="train-answer"
        className="flex flex-col gap-1.5 rounded-md border border-border bg-surface-2 p-3 text-sm"
      >
        {legs === undefined ? (
          <span>選兩個不同的站，填好時間。</span>
        ) : legs === null || !legs.length ? (
          <strong>這天之內到不了。</strong>
        ) : (
          <>
            <strong className="text-base">
              最快 {clock(legs.at(-1)!.to.arr)} 到{name(b!)}
            </strong>
            {legs.map((l) => (
              <span key={`${l.train.no}-${l.from.station}`}>
                {clock(l.from.dep)} 在{name(l.from.station)}搭 {l.train.no} 次
                {d.services[l.train.service]?.name}，{clock(l.to.arr)} 到{name(l.to.station)}
              </span>
            ))}
            <span className="text-muted">
              一共 {legs.at(-1)!.to.arr - at!} 分鐘，其中等車 {legs[0]!.from.dep - at!} 分鐘。
            </span>
          </>
        )}
      </output>
    </Section>
  );
}
function ViewTab() {
  const view = tool.use((d) => d.view);
  const stations = tool.use((d) => d.stations);
  const now = tool.use((d) => d.now);
  return (
    <Section title={VIEW_LABEL[view]} persistKey="train-timetable:view">
      {view === 'board' || view === 'hours' ? (
        <F.Pick
          label="哪一站"
          get={(d) => d.stations[stationIndex(d)]?.id ?? ''}
          set={(d, v) => {
            d.station = v;
          }}
          options={stationOptions(stations)}
        />
      ) : null}
      {view === 'board' ? (
        <>
          <F.Text label="現在幾點" error={badClock(now)} maxLength={8} {...F.on('now')} />
          <F.Seg
            label="看板"
            {...F.on('boardStyle')}
            options={[
              { value: 'flap', label: '翻牌' },
              { value: 'led', label: '燈號' },
            ]}
          />
        </>
      ) : null}
      {view === 'table' ? (
        <F.Seg
          label="方向"
          {...F.on('dir')}
          options={[
            { value: 'down', label: '往終點' },
            { value: 'up', label: '往起點' },
          ]}
        />
      ) : null}
      {view === 'table' || view === 'graph' ? (
        <div className="grid grid-cols-2 gap-3">
          <F.Num
            label="從幾點"
            unit="時"
            min={0}
            max={27}
            get={(d) => d.from}
            set={(d, v) => {
              d.from = v;
              d.to = Math.max(d.to, v + 1);
            }}
          />
          <F.Num
            label="到幾點"
            unit="時"
            min={1}
            max={28}
            get={(d) => d.to}
            set={(d, v) => {
              d.to = v;
              d.from = Math.min(d.from, v - 1);
            }}
          />
        </div>
      ) : null}
    </Section>
  );
}
export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const picture = useMemo(() => timetablePicture(d), [d]);
  const name = d.line.trim() || S.name;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="stations"
          items={[
            { value: 'stations', label: '車站', content: <StationsTab /> },
            { value: 'trains', label: '車', content: <TrainsTab /> },
            { value: 'ask', label: '查車', content: <AskTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureExport
                  current={{ name: `${name}-${VIEW_LABEL[d.view]}`, picture }}
                  bundle={{
                    label: '四種圖（ZIP）',
                    name,
                    build: () => ({
                      pictures: VIEWS.map((v) => ({
                        name: `${name}-${VIEW_LABEL[v]}`,
                        picture: timetablePicture(d, v),
                      })),
                    }),
                  }}
                />
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<View>
            aria-label="預覽"
            value={live.view}
            onValueChange={(v) =>
              tool.edit((n) => {
                n.view = v;
              })
            }
            options={VIEWS.map((v) => ({ value: v, label: VIEW_LABEL[v] }))}
          />
          <PictureStage picture={picture} label="時刻表預覽" testId="train-canvas" />
          <ViewTab />
        </div>
      }
    />
  );
}
