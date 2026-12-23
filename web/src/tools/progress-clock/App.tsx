/** 進度鐘：看得見的倒數，另開玩家視窗同步顯示。規格：docs/refactor/specs/progress-clock.md */
import { Minus, MonitorUp, Plus, RotateCcw } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { createMirrorHost } from '@/core/mirror';
import { Button, buttonClass, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { boardPicture, CELL, cellAt, clockPicture } from './art';
import {
  type Clock,
  type ClockDoc,
  forPlayers,
  KINDS,
  MAX_CLOCKS,
  newClock,
  step,
  TOOL_ID,
  tool,
} from './model';
import { KIND_LABEL, S, THEME_LABEL } from './strings';

const F = createDocFields(tool);
const nameOf = (c: Clock, i: number) => c.name.trim() || `第 ${i + 1} 個鐘`;
const move = (i: number, by: number) =>
  tool.edit((d) => {
    const c = d.clocks[i];
    if (c) step(c, by);
  });

/** 內容一變就送到玩家視窗（主持人專用的鐘和備註不送） */
function useMirror() {
  useEffect(() => {
    const host = createMirrorHost<ClockDoc>(TOOL_ID);
    let last = '';
    const send = () => {
      const p = forPlayers(tool.now());
      const safe = { ...p, clocks: p.clocks.map((c) => ({ ...c, note: '' })) };
      const key = JSON.stringify(safe);
      if (key === last) return;
      last = key;
      host.publish(safe);
    };
    send();
    const off = tool.store.subscribe(send);
    return () => {
      off();
      host.close();
    };
  }, []);
}

function ClockTab({ id, setId }: { id: string | null; setId: (v: string) => void }) {
  const clocks = tool.use((d) => d.clocks);
  const i = pickedIndex(clocks, id);
  const c = clocks[i];
  const on = <K extends keyof Clock>(k: K) => ({
    get: (d: ClockDoc) => (d.clocks[i] ?? newClock(0))[k],
    set: (d: ClockDoc, v: Clock[K]) => {
      d.clocks[i]![k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="鐘" persistKey="progress-clock:list">
        <PickList
          aria-label="鐘"
          items={clocks}
          selectedId={c?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.clocks))}
          create={() => newClock(clocks.length)}
          name={nameOf}
          meta={(x) => `${x.value} / ${x.size}${x.gmOnly ? '・主持人' : ''}`}
          max={MAX_CLOCKS}
          addLabel="加一個"
          removeLabel="拿掉這個"
          empty="還沒有鐘。"
        />
      </Section>
      {c ? (
        <Section title="這個鐘" persistKey="progress-clock:clock">
          <F.Text label="名稱" maxLength={24} testId="clock-name" {...on('name')} />
          <F.Seg
            label="樣子"
            {...on('kind')}
            options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
          />
          <F.Num
            label="幾格"
            min={2}
            max={24}
            get={(d) => d.clocks[i]?.size ?? 6}
            set={(d, v) => {
              const x = d.clocks[i]!;
              x.size = v;
              x.value = Math.min(x.value, v);
            }}
          />
          <F.Num label="填了幾格" min={0} max={c.size} {...on('value')} />
          <F.Color label="顏色" {...on('color')} />
          <F.Switch label="主持人專用" hint="玩家視窗不會出現。" {...on('gmOnly')} />
          <F.Text
            label="備註"
            hint="只有你看得到，例如填滿時會發生什麼。"
            rows={2}
            maxLength={60}
            {...on('note')}
          />
        </Section>
      ) : null}
    </div>
  );
}

function BoardTab() {
  return (
    <Section title="整張" persistKey="progress-clock:board">
      <F.Text label="標題" hint="可以不寫。" maxLength={40} {...F.on('title')} />
      <F.Seg
        label="底"
        {...F.on('theme')}
        options={(['paper', 'dark', 'none'] as const).map((v) => ({
          value: v,
          label: THEME_LABEL[v],
        }))}
      />
      <F.Slide label="一排幾個" min={1} max={6} {...F.on('columns')} />
      <Button
        icon={<RotateCcw />}
        onClick={() =>
          tool.edit((d) => {
            for (const c of d.clocks) c.value = 0;
          })
        }
      >
        全部歸零
      </Button>
    </Section>
  );
}

export function App() {
  const d = tool.use((v) => v);
  const slow = useDeferredValue(d);
  const [id, setId] = useState<string | null>(null);
  const [view, setView] = useState<'gm' | 'player'>('gm');
  useMirror();
  const shown = useMemo(() => (view === 'gm' ? d : forPlayers(d)), [d, view]);
  const picture = useMemo(() => boardPicture(shown, view === 'gm'), [shown, view]);
  const i = pickedIndex(slow.clocks, id);
  const c = slow.clocks[i];
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      headerActions={
        <a
          href="#player"
          target="trpg-progress-clock"
          rel="opener"
          className={buttonClass('secondary', 'sm')}
          data-testid="open-player"
        >
          <MonitorUp aria-hidden className="size-4" />
          開玩家視窗
        </a>
      }
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="clocks"
          items={[
            { value: 'clocks', label: '鐘', content: <ClockTab id={id} setId={setId} /> },
            { value: 'board', label: '整張', content: <BoardTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureExport
                  current={{
                    name: d.title.trim() || S.name,
                    picture: boardPicture(forPlayers(slow), false),
                  }}
                  bundle={
                    c
                      ? {
                          label: `「${nameOf(c, i)}」每一格（${c.size + 1} 張，ZIP）`,
                          name: `${S.name}-${nameOf(c, i)}`,
                          build: () => ({
                            pictures: Array.from({ length: c.size + 1 }, (_, k) => ({
                              name: `${nameOf(c, i)}-${String(k).padStart(2, '0')}`,
                              picture: clockPicture(c, slow.theme, k),
                            })),
                          }),
                        }
                      : undefined
                  }
                  disabled={slow.clocks.some((x) => !x.gmOnly) ? null : '沒有可以給玩家看的鐘。'}
                >
                  <p className="m-0 text-sm text-muted">
                    存的是玩家看到的樣子，沒有主持人專用的鐘。
                  </p>
                </PictureExport>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<'gm' | 'player'>
            aria-label="預覽"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'gm', label: '主持人' },
              { value: 'player', label: '玩家看到的' },
            ]}
          />
          <PictureStage picture={picture} label="進度鐘" testId="clock-canvas">
            {shown.clocks.map((x, k) => {
              const p = cellAt(shown, k);
              const at = d.clocks.findIndex((y) => y.id === x.id);
              return (
                <button
                  key={x.id}
                  type="button"
                  aria-label={`${nameOf(x, at)}：${x.value} / ${x.size}，填一格`}
                  title="點一下填一格，Shift＋點退一格"
                  className="absolute cursor-pointer rounded-lg border-0 bg-transparent hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-focus"
                  style={{
                    left: pct(p.x, picture.width),
                    top: pct(p.y, picture.height),
                    width: pct(CELL.w, picture.width),
                    height: pct(p.h, picture.height),
                  }}
                  onClick={(e) => {
                    setId(x.id);
                    move(at, e.shiftKey ? -1 : 1);
                  }}
                />
              );
            })}
          </PictureStage>
          <ul className="m-0 flex list-none flex-col gap-1 p-0" aria-label="快速調整">
            {d.clocks.map((x, k) => (
              <li
                key={x.id}
                className="flex flex-wrap items-center gap-2 rounded-md bg-surface px-3 py-1.5 text-sm"
              >
                <span
                  className="size-3 shrink-0 rounded-full"
                  style={{ background: x.color }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate">
                  {nameOf(x, k)}
                  {x.note.trim() ? <span className="ml-2 text-muted">{x.note}</span> : null}
                </span>
                <Button
                  size="sm"
                  icon={<Minus />}
                  aria-label={`${nameOf(x, k)}退一格`}
                  disabled={x.value <= 0}
                  onClick={() => move(k, -1)}
                />
                <span className="w-14 text-center tabular-nums" data-testid={`clock-value-${k}`}>
                  {x.value} / {x.size}
                </span>
                <Button
                  size="sm"
                  icon={<Plus />}
                  aria-label={`${nameOf(x, k)}填一格`}
                  disabled={x.value >= x.size}
                  onClick={() => move(k, 1)}
                />
              </li>
            ))}
          </ul>
        </div>
      }
    />
  );
}
