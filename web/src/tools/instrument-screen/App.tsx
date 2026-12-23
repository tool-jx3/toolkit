/** 儀器畫面產生器：生命徵象、雷達、測謊機／地震儀。規格：docs/refactor/specs/instrument-screen.md */
import { useDeferredValue, useMemo, useState } from 'react';
import { Section, Tabs } from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import {
  type PictureClip,
  PictureMotionExport,
  PictureMotionStage,
  useClipPlayback,
} from '@/ui/PictureMotion';
import { SIZE, screenPicture } from './art';
import {
  type Blip,
  KINDS,
  MAX_ROWS,
  newBlip,
  newStrip,
  newVital,
  RATE,
  RHYTHMS,
  type ScreenDoc,
  type StripEvent,
  tool,
  type VitalEvent,
} from './model';
import { KIND_LABEL, RHYTHM_LABEL, S } from './strings';

const F = createDocFields(tool);
const last = (list: readonly { at: number }[]) => Math.max(0, ...list.map((e) => e.at));

function VitalTab() {
  const list = tool.use((d) => d.vital.events);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(list, id);
  const on = <K extends keyof VitalEvent>(k: K) => ({
    get: (d: ScreenDoc) => (d.vital.events[i] ?? newVital())[k],
    set: (d: ScreenDoc, v: VitalEvent[K]) => {
      const x = d.vital.events[i];
      if (x) x[k] = v;
    },
  });
  return (
    <>
      <Section title="狀態的變化" persistKey="instrument-screen:vital">
        <PickList
          aria-label="狀態"
          items={list}
          selectedId={list[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.vital.events))}
          create={() => newVital(Math.min(30, last(tool.now().vital.events) + 2))}
          name={(e) => `${e.at} 秒：${RHYTHM_LABEL[e.rhythm]}`}
          meta={(e) => (e.rate ? `${e.rate}` : '')}
          max={MAX_ROWS}
          min={1}
          addLabel="加一段"
          removeLabel="拿掉這段"
        />
      </Section>
      {i >= 0 ? (
        <Section title="這一段" persistKey="instrument-screen:vital-one">
          <F.Num label="從第幾秒開始" unit="秒" min={0} max={30} step={0.5} {...on('at')} />
          <F.Pick
            label="心跳"
            get={on('rhythm').get}
            set={(d, v) => {
              const x = d.vital.events[i];
              if (!x) return;
              const next = newVital(x.at, v);
              x.rhythm = v;
              x.rate = RATE[v];
              if (v === 'flat' || x.spo2 === 0) {
                x.spo2 = next.spo2;
                x.high = next.high;
                x.low = next.low;
              }
            }}
            options={RHYTHMS.map((v) => ({ value: v, label: RHYTHM_LABEL[v] }))}
          />
          <F.Slide label="一分鐘幾下" min={0} max={220} {...on('rate')} />
          <F.Slide label="血氧" hint="0 是量不到。" unit="%" min={0} max={100} {...on('spo2')} />
          <div className="grid grid-cols-2 gap-3">
            <F.Num label="收縮壓" min={0} max={300} {...on('high')} />
            <F.Num label="舒張壓" min={0} max={300} {...on('low')} />
          </div>
        </Section>
      ) : null}
      <Section title="病人與外觀" persistKey="instrument-screen:vital-look">
        <F.Text
          label="名字"
          maxLength={24}
          testId="screen-name"
          get={(d) => d.vital.name}
          set={(d, v) => {
            d.vital.name = v;
          }}
        />
        <F.Text
          label="床號"
          maxLength={24}
          get={(d) => d.vital.bed}
          set={(d, v) => {
            d.vital.bed = v;
          }}
        />
        <F.Color
          label="心電圖的顏色"
          get={(d) => d.vital.color}
          set={(d, v) => {
            d.vital.color = v;
          }}
        />
        <F.Switch
          label="不正常時閃警報"
          get={(d) => d.vital.alarm}
          set={(d, v) => {
            d.vital.alarm = v;
          }}
        />
      </Section>
    </>
  );
}
function RadarTab() {
  const list = tool.use((d) => d.radar.blips);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(list, id);
  const on = <K extends keyof Blip>(k: K) => ({
    get: (d: ScreenDoc) => (d.radar.blips[i] ?? newBlip())[k],
    set: (d: ScreenDoc, v: Blip[K]) => {
      const x = d.radar.blips[i];
      if (x) x[k] = v;
    },
  });
  const of = <K extends keyof ScreenDoc['radar']>(k: K) => ({
    get: (d: ScreenDoc) => d.radar[k],
    set: (d: ScreenDoc, v: ScreenDoc['radar'][K]) => {
      d.radar[k] = v;
    },
  });
  return (
    <>
      <Section title="光點" persistKey="instrument-screen:blips">
        <PickList
          aria-label="光點"
          items={list}
          selectedId={list[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.radar.blips))}
          create={newBlip}
          name={(b, k) => b.name.trim() || `光點 ${k + 1}`}
          meta={(b) => (b.at ? `${b.at} 秒後` : '')}
          max={MAX_ROWS}
          addLabel="加一個"
          removeLabel="拿掉這個"
          empty="沒有光點。"
        />
      </Section>
      {i >= 0 ? (
        <Section title="這個光點" persistKey="instrument-screen:blip">
          <F.Text label="名字" hint="可以不寫。" maxLength={16} {...on('name')} />
          <F.Num label="幾秒後出現" unit="秒" min={0} max={30} step={0.5} {...on('at')} />
          <div className="grid grid-cols-2 gap-3">
            <F.Num label="起點方位" unit="°" min={0} max={359} {...on('angle')} />
            <F.Num label="起點遠近" unit="%" min={0} max={100} {...on('dist')} />
            <F.Num label="終點方位" unit="°" min={0} max={359} {...on('toAngle')} />
            <F.Num label="終點遠近" unit="%" min={0} max={100} {...on('toDist')} />
          </div>
          <F.Slide label="大小" min={3} max={24} {...on('size')} />
        </Section>
      ) : null}
      <Section title="雷達" persistKey="instrument-screen:radar">
        <F.Text label="標題" maxLength={40} {...of('title')} />
        <F.Text label="中心是什麼" maxLength={12} {...of('center')} />
        <F.Text
          label="警告的字"
          hint="空白時，自動寫最近的目標的方位和距離。"
          maxLength={60}
          {...of('note')}
        />
        <div className="grid grid-cols-2 gap-3">
          <F.Num label="最外圈多遠" min={1} max={100000} {...of('range')} />
          <F.Text label="單位" maxLength={8} {...of('unit')} />
        </div>
        <F.Slide label="掃一圈" unit="秒" min={1} max={10} step={0.5} {...of('turn')} />
        <F.Color label="顏色" {...of('color')} />
      </Section>
    </>
  );
}
function StripTab() {
  const list = tool.use((d) => d.strip.events);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(list, id);
  const on = <K extends keyof StripEvent>(k: K) => ({
    get: (d: ScreenDoc) => (d.strip.events[i] ?? newStrip())[k],
    set: (d: ScreenDoc, v: StripEvent[K]) => {
      const x = d.strip.events[i];
      if (x) x[k] = v;
    },
  });
  const of = <K extends keyof ScreenDoc['strip']>(k: K) => ({
    get: (d: ScreenDoc) => d.strip[k],
    set: (d: ScreenDoc, v: ScreenDoc['strip'][K]) => {
      d.strip[k] = v;
    },
  });
  return (
    <>
      <Section title="反應" persistKey="instrument-screen:strip-events">
        <PickList
          aria-label="反應"
          items={list}
          selectedId={list[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.strip.events))}
          create={() => newStrip(Math.min(30, last(tool.now().strip.events) + 2))}
          name={(e) => `${e.at} 秒：${e.label.trim() || '（沒寫字）'}`}
          meta={(e) => `${e.power}%`}
          max={MAX_ROWS}
          addLabel="加一個"
          removeLabel="拿掉這個"
          empty="沒有反應，筆只會輕輕抖。"
        />
      </Section>
      {i >= 0 ? (
        <Section title="這個反應" persistKey="instrument-screen:strip-one">
          <F.Num label="第幾秒" unit="秒" min={0} max={30} step={0.5} {...on('at')} />
          <F.Slide label="反應多大" unit="%" min={0} max={100} {...on('power')} />
          <F.Text label="紙上的字" maxLength={24} {...on('label')} />
        </Section>
      ) : null}
      <Section title="紙帶" persistKey="instrument-screen:strip">
        <F.Seg
          label="哪一種"
          {...of('mode')}
          options={[
            { value: 'lie', label: '測謊機' },
            { value: 'quake', label: '地震儀' },
          ]}
        />
        <F.Text label="標題" maxLength={40} {...of('title')} />
        <F.Slide label="平常的抖動" unit="%" min={0} max={100} {...of('noise')} />
        <F.Color label="墨水" {...of('ink')} />
      </Section>
    </>
  );
}
export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const clip = useMemo<PictureClip>(() => {
    const [width, height] = SIZE[d.kind];
    return { width, height, duration: d.duration, loop: false, frame: (t) => screenPicture(d, t) };
  }, [d]);
  const playback = useClipPlayback(clip);
  const title = { vital: d.vital.name, radar: d.radar.title, strip: d.strip.title }[d.kind].trim();
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="screen"
          items={[
            {
              value: 'screen',
              label: '儀器',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <Section title="種類" persistKey="instrument-screen:kind">
                    <F.Seg
                      label="儀器"
                      columns={1}
                      {...F.on('kind')}
                      options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
                    />
                    <F.Slide label="總共幾秒" unit="秒" min={3} max={30} {...F.on('duration')} />
                  </Section>
                  {live.kind === 'vital' ? (
                    <VitalTab />
                  ) : live.kind === 'radar' ? (
                    <RadarTab />
                  ) : (
                    <StripTab />
                  )}
                </div>
              ),
            },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureMotionExport
                  clip={clip}
                  name={`${S.name}-${title || KIND_LABEL[d.kind]}`}
                  playback={playback}
                />
              ),
            },
          ]}
        />
      }
      preview={
        <PictureMotionStage
          clip={clip}
          label="儀器畫面預覽"
          testId="screen-canvas"
          playback={playback}
        />
      }
    />
  );
}
