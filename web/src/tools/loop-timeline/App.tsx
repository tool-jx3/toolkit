/** 輪迴時間線：每一輪走到哪裡、怎麼結束。規格：docs/refactor/specs/loop-timeline.md */

import { CopyPlus, Plus, Trash2, X } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { Button, IconButton, Section, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { clockPicture, linesPicture, ROUND_FONT } from './art';
import {
  fitted,
  type Loop,
  type LoopDoc,
  MAX_EVENTS,
  MAX_LOOPS,
  newLoop,
  RESULTS,
  repeatLoop,
  STYLE_COLORS,
  STYLES,
  stagesOf,
  tool,
} from './model';
import { loopName, loopText, RESULT_LABEL, S, STYLE_LABEL } from './strings';

const F = createDocFields(tool);
/** 現在選的那一輪的欄位 */
const on = <K extends keyof Loop>(key: K) => ({
  get: (d: LoopDoc): Loop[K] => d.loops[d.pick]![key],
  set: (d: LoopDoc, v: Loop[K]) => {
    d.loops[d.pick]![key] = v;
  },
});
const add = (make: (d: LoopDoc) => Loop) =>
  tool.edit((d) => {
    if (d.loops.length >= MAX_LOOPS) return;
    d.loops.push(make(d));
    d.pick = d.loops.length - 1;
  });

function LoopTab() {
  const d = usePictureDoc(tool);
  const stages = stagesOf(d);
  const loop = fitted(d.loops[d.pick]!, stages.length);
  const spots = stages.map((label, i) => ({ value: String(i), label, i }));
  const inside = spots.filter(({ i }) => i >= loop.from && i <= loop.to);
  const full = d.loops.length >= MAX_LOOPS;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="哪一輪" persistKey="loop-timeline:which">
        <F.Pick<string>
          label="選一輪"
          testId="loop-pick"
          get={(v) => String(v.pick)}
          set={(v, i) => {
            v.pick = Number(i);
          }}
          options={d.loops.map((l, i) => ({
            value: String(i),
            label: `${loopName(l, i)}・${RESULT_LABEL[l.result]}`,
          }))}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<CopyPlus />}
            disabled={full}
            data-testid="loop-repeat"
            onClick={() => add((v) => repeatLoop(v.loops.at(-1)!))}
          >
            照上一輪再來
          </Button>
          <Button icon={<Plus />} disabled={full} onClick={() => add(() => newLoop(stages.length))}>
            空白的一輪
          </Button>
          <Button
            icon={<Trash2 />}
            disabled={d.loops.length < 2}
            onClick={() =>
              tool.edit((v) => {
                v.loops.splice(v.pick, 1);
                v.pick = Math.max(0, v.pick - 1);
              })
            }
          >
            刪掉這一輪
          </Button>
        </div>
      </Section>
      <Section title={loopName(loop, d.pick)} persistKey="loop-timeline:loop">
        <F.Text
          label="名字"
          hint="空著就寫第幾輪。"
          maxLength={12}
          testId="loop-name"
          {...on('name')}
        />
        <F.Pick<string>
          label="從哪裡開始"
          get={() => String(loop.from)}
          set={(v, i) => {
            const l = v.loops[v.pick]!;
            l.from = Number(i);
            l.to = Math.max(l.to, l.from);
          }}
          options={spots}
        />
        <F.Pick<string>
          label="走到哪裡"
          get={() => String(loop.to)}
          set={(v, i) => {
            const l = v.loops[v.pick]!;
            l.to = Number(i);
            l.from = Math.min(l.from, l.to);
          }}
          options={spots}
        />
        <F.Pick<string>
          label="從哪裡岔開"
          get={() => String(loop.fork)}
          set={(v, i) => {
            v.loops[v.pick]!.fork = Number(i);
          }}
          options={[{ value: '-1', label: '不標' }, ...inside]}
        />
        <F.Seg
          label="怎麼結束"
          columns={3}
          {...on('result')}
          options={RESULTS.map((v) => ({ value: v, label: RESULT_LABEL[v] }))}
        />
        <F.Text label="結束的那句話" maxLength={60} {...on('ending')} />
        <F.Text label="誰還記得" maxLength={40} {...on('keeps')} />
      </Section>
      <Section title="發生的事" persistKey="loop-timeline:events">
        {d.loops[d.pick]!.events.map((_, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: 事件用位置分
            key={i}
            className="flex min-w-0 flex-col gap-2 rounded-md border border-border p-2.5"
          >
            <div className="flex min-w-0 items-end gap-2">
              <div className="min-w-0 flex-1">
                <F.Pick<string>
                  label={`第 ${i + 1} 件・什麼時候`}
                  get={(v) => {
                    const at = v.loops[v.pick]?.events[i]?.at ?? 0;
                    return String(Math.min(loop.to, Math.max(loop.from, at)));
                  }}
                  set={(v, s) => {
                    v.loops[v.pick]!.events[i]!.at = Number(s);
                  }}
                  options={inside}
                />
              </div>
              <IconButton
                label={`刪掉第 ${i + 1} 件`}
                icon={<X />}
                onClick={() => tool.edit((v) => void v.loops[v.pick]!.events.splice(i, 1))}
              />
            </div>
            <F.Text
              label={`第 ${i + 1} 件・發生什麼`}
              maxLength={60}
              get={(v) => v.loops[v.pick]?.events[i]?.text ?? ''}
              set={(v, s) => {
                v.loops[v.pick]!.events[i]!.text = s;
              }}
            />
            <F.Switch
              label="秘密"
              get={(v) => v.loops[v.pick]?.events[i]?.secret ?? false}
              set={(v, s) => {
                v.loops[v.pick]!.events[i]!.secret = s;
              }}
            />
          </div>
        ))}
        <Button
          icon={<Plus />}
          disabled={d.loops[d.pick]!.events.length >= MAX_EVENTS}
          onClick={() =>
            tool.edit(
              (v) => void v.loops[v.pick]!.events.push({ at: loop.to, text: '', secret: false }),
            )
          }
        >
          加一件事
        </Button>
      </Section>
    </div>
  );
}
function LookTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="階段" persistKey="loop-timeline:stages">
        <F.Text label="標題" maxLength={24} testId="loop-title" {...F.on('title')} />
        <F.Text
          label="時間點"
          hint="一行一個，2 到 10 個。"
          rows={7}
          maxLength={200}
          {...F.on('stages')}
        />
      </Section>
      <Section title="樣子" persistKey="loop-timeline:look">
        <F.Seg
          label="風格"
          get={(d) => d.style}
          set={(d, v) => {
            d.style = v;
            [d.main, d.sub] = STYLE_COLORS[v];
          }}
          options={STYLES.map((v) => ({ value: v, label: STYLE_LABEL[v] }))}
        />
        <F.Color label="第一輪的顏色" {...F.on('sub')} />
        <F.Color label="最後一輪的顏色" {...F.on('main')} />
        <F.Switch label="給玩家的版本" hint="秘密的事件寫成？？？。" {...F.on('player')} />
      </Section>
    </div>
  );
}
export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  const fonts = usePictureFonts(
    [[ROUND_FONT, 400]],
    `一共第輪岔開記得？${d.title}${d.stages}${d.loops.map((l) => l.name).join('')}${Object.values(RESULT_LABEL).join('')}`,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const views = useMemo(
    () => [
      { value: 'lines', label: '時間線', picture: () => linesPicture(d) },
      { value: 'clock', label: '懷錶', picture: () => clockPicture(d) },
    ],
    [d, fonts],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="loop"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'loop', label: '輪迴', content: <LoopTab /> },
        { value: 'look', label: '階段與樣子', content: <LookTab /> },
      ]}
      views={views}
      below={d.player ? '給玩家的版本' : '主持人的版本'}
      bundle={{
        label: '時間線與懷錶，主持人與玩家各一張（ZIP）',
        pictures: () =>
          [false, true].flatMap((player) => [
            { name: `時間線-${player ? '玩家' : '主持人'}`, picture: linesPicture(d, player) },
            { name: `懷錶-${player ? '玩家' : '主持人'}`, picture: clockPicture(d, player) },
          ]),
      }}
      output={<TextOutputPanel title="文字版" text={loopText(d)} />}
    />
  );
}
