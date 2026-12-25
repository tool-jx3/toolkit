/** 六角花隨機表：2d6 決定往哪走，慢慢變化的隨機表。規格：docs/refactor/specs/hex-flower.md */

import { Dices } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Button, Section, Tabs, TextOutputPanel } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { MyTablesButton } from '@/ui/MyTablesButton';
import { center, flowerPicture, H, R, W } from './art';
import {
  type Cell,
  DIRS,
  dirOf,
  EDGES,
  type FlowerDoc,
  fillFrom,
  logText,
  MAX_LOG,
  roll,
  TOOL_ID,
  tool,
} from './model';
import { cellsOf, PRESETS, type PresetId } from './presets';
import { EDGE_LABEL, S } from './strings';

const F = createDocFields(tool);

function CellTab({ i }: { i: number }) {
  const at = tool.use((d) => d.at);
  const on = <K extends keyof Cell>(k: K) => ({
    get: (d: FlowerDoc) => d.cells[i]![k],
    set: (d: FlowerDoc, v: Cell[K]) => {
      d.cells[i]![k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`第 ${i + 1} 格`} persistKey="hex-flower:cell">
        <F.Text label="寫什麼" maxLength={24} testId="hex-text" {...on('text')} />
        <F.Color label="顏色" {...on('color')} />
        <Button
          disabled={at === i}
          onClick={() =>
            tool.edit((d) => {
              d.at = i;
            })
          }
        >
          現在就在這一格
        </Button>
      </Section>
      <Section title="整朵花" persistKey="hex-flower:flower">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="走一步算什麼" hint="例如天、小時、回合。" maxLength={6} {...F.on('unit')} />
        <F.Seg
          label="走出邊緣時"
          {...F.on('edge')}
          options={EDGES.map((v) => ({ value: v, label: EDGE_LABEL[v] }))}
        />
      </Section>
      <Section title="換成範例" persistKey="hex-flower:presets">
        <MyTablesButton
          tool={TOOL_ID}
          does="十九格的字會換成那張表，機會大的佔比較多格；顏色照舊。"
          onPick={(t) => tool.edit((d) => fillFrom(d, t))}
        />
        <p className="m-0 text-muted text-sm">會蓋掉十九格的字和紀錄，不喜歡可以復原。</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(PRESETS) as PresetId[]).map((id) => (
            <Button
              key={id}
              onClick={() =>
                tool.edit((d) => {
                  d.cells = cellsOf(PRESETS[id].cells);
                  d.title = PRESETS[id].title;
                  d.unit = PRESETS[id].unit;
                  d.log = [];
                  d.at = 9;
                })
              }
            >
              {PRESETS[id].name}
            </Button>
          ))}
          <Button
            onClick={() =>
              tool.edit((d) => {
                d.cells = d.cells.map(() => ({ text: '', color: '#d9d4c7' }));
                d.log = [];
              })
            }
          >
            全部空白
          </Button>
        </div>
      </Section>
    </div>
  );
}
export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const [cell, setCell] = useState(9);
  const picture = useMemo(() => flowerPicture(d, true), [d]);
  const last = live.log.at(-1);
  const name = d.title.trim() || S.name;
  const word = (i: number) => live.cells[i]?.text.trim() || `第 ${i + 1} 格`;
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="cell"
          items={[
            { value: 'cell', label: '內容', content: <CellTab i={cell} /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <PictureExport
                    current={{ name: `${name}-現在的位置`, picture }}
                    bundle={{
                      label: '空白的花和現在的位置（ZIP）',
                      name,
                      build: () => ({
                        pictures: [
                          { name, picture: flowerPicture(d, false) },
                          { name: `${name}-現在的位置`, picture },
                        ],
                      }),
                    }}
                  />
                  <TextOutputPanel title="紀錄" text={logText(live)} placeholder="還沒走過。" />
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              icon={<Dices />}
              data-testid="hex-roll"
              onClick={() =>
                tool.edit((n) => {
                  const s = roll(n);
                  n.log.push(s);
                  if (n.log.length > MAX_LOG) n.log.shift();
                  n.at = s.to;
                })
              }
            >
              擲 2d6 走一步
            </Button>
            <p className="m-0 min-w-0 flex-1" role="status" data-testid="hex-result">
              {last ? (
                <>
                  第 {live.log.length} {live.unit.trim() || '步'}：<strong>{word(last.to)}</strong>
                  <span className="text-muted">
                    （{last.a}＋{last.b}＝{last.a + last.b}，{DIRS[dirOf(last.a + last.b)]?.name}
                    {last.from === last.to ? '，留在原地' : ''}）
                  </span>
                </>
              ) : (
                <>
                  現在是<strong>{word(live.at)}</strong>
                </>
              )}
            </p>
          </div>
          <PictureStage picture={picture} label="六角花" testId="hex-canvas">
            {live.cells.map((_, i) => {
              const [x, y] = center(i);
              return (
                <button
                  // biome-ignore lint/suspicious/noArrayIndexKey: 格子固定十九個
                  key={i}
                  type="button"
                  aria-label={`第 ${i + 1} 格：${word(i)}${i === live.at ? '（現在的位置）' : ''}`}
                  aria-pressed={i === cell}
                  className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer border-0 bg-transparent hover:bg-white/20 focus-visible:bg-white/40 aria-pressed:bg-white/25"
                  style={{
                    left: pct(x, W),
                    top: pct(y, H),
                    width: pct(R * 1.9, W),
                    height: pct(R * 1.66, H),
                    clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)',
                  }}
                  onClick={() => setCell(i)}
                />
              );
            })}
          </PictureStage>
          {live.log.length ? (
            <Section title={`走過的（${live.log.length}）`} persistKey="hex-flower:log">
              <ol className="m-0 flex max-h-60 list-none flex-col gap-1 overflow-y-auto p-0 text-sm">
                {live.log
                  .map((s, i) => (
                    <li key={s.id} className="flex justify-between gap-3">
                      <span>
                        第 {i + 1} {live.unit.trim() || '步'}：{word(s.to)}
                      </span>
                      <span className="text-muted tabular-nums">{s.a + s.b}</span>
                    </li>
                  ))
                  .reverse()}
              </ol>
              <Button
                size="sm"
                onClick={() =>
                  tool.edit((n) => {
                    n.log = [];
                  })
                }
              >
                清掉紀錄
              </Button>
            </Section>
          ) : null}
        </div>
      }
    />
  );
}
