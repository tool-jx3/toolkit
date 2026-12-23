/** 收容作業：一格一格判定的作業與暴走。規格：docs/refactor/specs/work-shift.md */
import { Dices, Eraser, Play, Undo2 } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Button, Field, Section, TextOutputPanel } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { oddsPicture, shiftClip, shiftPicture } from './art';
import { mountShift, type ShiftConfig } from './engine';
import { buildHtml, htmlFileName, libs, playConfig, playCss } from './exportHtml';
import { assets, imageIds, MAX_RUNS, played, type ShiftDoc, tool, WORKS, type Work } from './model';
import { GRADES, nameOf, runLine, S, shiftLog } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const mount = (root: HTMLElement, config: ShiftConfig) => mountShift(root, config, libs);
const newSeed = () => 1 + Math.floor(Math.random() * 999_998);

function RunTab() {
  const d = tool.use((v) => v);
  const list = useMemo(() => played(d), [d]);
  const last = list.at(-1);
  const broke = !!last && last.after <= 0;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="這一次" persistKey="work-shift:run">
        <F.Text label="誰去作業" maxLength={12} {...F.on('who')} />
        <F.Seg
          label="作業的種類"
          columns={2}
          get={(v) => String(v.pick)}
          set={(v, x) => {
            v.pick = Number(x);
          }}
          options={WORKS.map((i) => ({
            value: String(i),
            label: d.works[i]!.name || `作業 ${i + 1}`,
          }))}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            icon={<Play />}
            data-testid="shift-run"
            onClick={() =>
              tool.edit((v) => {
                v.runs.push({ work: v.pick, who: v.who, seed: newSeed(), reset: false });
                v.runs.splice(0, v.runs.length - MAX_RUNS);
              })
            }
          >
            {broke ? '重新收容並開始作業' : '開始作業'}
          </Button>
          <Button
            icon={<Dices />}
            disabled={!last}
            onClick={() =>
              tool.edit((v) => {
                const r = v.runs.at(-1);
                if (r) r.seed = newSeed();
              })
            }
          >
            這次重擲
          </Button>
        </div>
      </Section>
      <Section title="作業紀錄" persistKey="work-shift:log">
        {list.length ? (
          <ol className="m-0 flex list-none flex-col gap-1 p-0 text-sm" data-testid="shift-list">
            {list.map((p, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 紀錄只會加在最後
              <li key={i} className="border-l-4 border-border pl-2">
                {runLine(d, p, i)}
              </li>
            ))}
          </ol>
        ) : (
          <p className="m-0 text-sm text-muted">還沒有作業。</p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Undo2 />}
            disabled={!list.length}
            onClick={() =>
              tool.edit((v) => {
                v.runs.pop();
              })
            }
          >
            拿掉最後一次
          </Button>
          <Button
            icon={<Eraser />}
            disabled={!list.length}
            onClick={() =>
              tool.edit((v) => {
                v.runs = [];
              })
            }
          >
            全部清掉
          </Button>
        </div>
      </Section>
    </div>
  );
}
function TargetTab() {
  const emblem = tool.use((d) => d.emblem);
  const image = tool.use((d) => d.image);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="收容的是什麼" persistKey="work-shift:target">
        <F.Text label="編號" maxLength={20} {...F.on('code')} />
        <F.Text label="名稱" maxLength={24} {...F.on('name')} />
        <F.Text label="說明" rows={3} maxLength={200} {...F.on('note')} />
        <F.Color label="顏色" {...F.on('color')} />
        <DocImage
          library="item"
          assets={assets}
          value={image}
          onChange={(v) =>
            tool.edit((d) => {
              d.image = v;
            })
          }
        />
        <Field label="沒有圖時的紋樣">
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
      </Section>
      <Section title="暴走" persistKey="work-shift:breach">
        <F.Slide label="計數器" hint="降到 0 就暴走。" min={1} max={6} {...F.on('counter')} />
        <F.Slide label={`${GRADES[2]}時計數器`} min={-3} max={3} {...F.on('onGood')} />
        <F.Slide label={`${GRADES[1]}時計數器`} min={-3} max={3} {...F.on('onFair')} />
        <F.Slide label={`${GRADES[0]}時計數器`} min={-3} max={3} {...F.on('onBad')} />
        <F.Text label="暴走時的話" rows={3} maxLength={300} {...F.on('breach')} />
      </Section>
    </div>
  );
}
function WorksTab() {
  const works = tool.use((d) => d.works);
  const limit = tool.use((d) => d.boxes);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="判定" persistKey="work-shift:rule">
        <F.Slide label="一次幾格" min={5} max={30} {...F.on('boxes')} />
        <F.Slide label={`幾格以上${GRADES[2]}`} min={0} max={limit} {...F.on('good')} />
        <F.Slide label={`幾格以上${GRADES[1]}`} min={0} max={limit} {...F.on('fair')} />
        <F.Text label="傷害的名稱" maxLength={8} {...F.on('hurtName')} />
        <F.Num label="失敗一格最少受傷" min={0} max={20} {...F.on('hurtMin')} />
        <F.Num label="失敗一格最多受傷" min={0} max={20} {...F.on('hurtMax')} />
        <F.Num label="受傷多少就倒下" hint="0 是不會倒。" min={0} max={300} {...F.on('limit')} />
      </Section>
      {WORKS.map((i) => {
        const on = <K extends keyof Work>(k: K) => ({
          get: (d: ShiftDoc) => d.works[i]![k],
          set: (d: ShiftDoc, v: Work[K]) => {
            d.works[i]![k] = v;
          },
        });
        const w = works[i]!;
        return (
          <Section key={i} title={w.name.trim() || `作業 ${i + 1}`} persistKey={`work-shift:w${i}`}>
            <F.Text label={`作業 ${i + 1} 的名稱`} maxLength={8} {...on('name')} />
            <F.Slide label={`作業 ${i + 1} 每格成功`} unit="%" min={0} max={100} {...on('rate')} />
            <F.Color label={`作業 ${i + 1} 的顏色`} {...on('color')} />
            <Field label={`作業 ${i + 1} 的紋樣`}>
              <EmblemPicker
                value={w.emblem}
                onChange={(v) => {
                  if (v)
                    tool.edit((d) => {
                      d.works[i]!.emblem = v;
                    });
                }}
              />
            </Field>
          </Section>
        );
      })}
      <Section title="給玩家的 HTML 與動畫" persistKey="work-shift:player">
        <F.Num
          label="目標"
          unit="格"
          hint="拿到這麼多就過關；0 是沒有目標。"
          min={0}
          max={999}
          {...F.on('goal')}
        />
        <F.Switch label="看得到成功率" hint="寫成「高、低」。" {...F.on('showRate')} />
        <F.Slide label="動畫速度" unit="倍" min={0.5} max={2} step={0.1} {...F.on('pace')} />
      </Section>
    </div>
  );
}

export function App() {
  const d: ShiftDoc = useDeferredValue(tool.use((v) => v));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const list = useMemo(() => played(d), [d]);
  const last = list.at(-1);
  const clip = useMemo(() => shiftClip(d, last, bitmaps), [d, last, bitmaps]);
  const config = useMemo(() => playConfig(d, bitmaps), [d, bitmaps]);
  const views = useMemo(
    () => [
      { value: 'ready', label: '待命', picture: () => shiftPicture(d, undefined, bitmaps, 0) },
      { value: 'end', label: '結果', picture: () => shiftPicture(d, last, bitmaps, 0, true) },
      { value: 'odds', label: '機率表', picture: () => oddsPicture(d) },
    ],
    [d, last, bitmaps],
  );
  const build = useCallback(() => buildHtml(tool.now(), bitmaps), [bitmaps]);
  return (
    <PictureToolShell
      tool={tool}
      id="shift"
      name={S.name}
      title={nameOf(d)}
      usage={S.usage}
      start="motion"
      tabs={[
        { value: 'run', label: '作業', content: <RunTab /> },
        { value: 'target', label: '對象', content: <TargetTab /> },
        { value: 'works', label: '規則', content: <WorksTab /> },
      ]}
      motion={{ label: '動畫', clip, fps: 24 }}
      play={{
        config,
        css: playCss,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開就能值班，每次的結果都不一樣。',
      }}
      views={views}
      files={files}
      below={last ? runLine(d, last, list.length - 1) : '還沒有作業。'}
      output={
        <Section title="文字紀錄" persistKey="work-shift:text">
          <TextOutputPanel title="作業紀錄" text={shiftLog(d, list)} />
        </Section>
      }
    />
  );
}
