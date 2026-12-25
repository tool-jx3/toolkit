/** 命運輪盤：有權重的選項、紀錄、GIF、給玩家的 HTML。規格：docs/refactor/specs/spin-wheel.md */

import { RotateCw, Undo } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { toWeightedText } from '@/core/rolltable';
import { pickWeighted, totalWeight } from '@/core/weighted';
import { Button, Field, Section, Segmented, Select, Tabs } from '@/ui';
import { DocToolShell, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { MyTablesButton } from '@/ui/MyTablesButton';
import {
  type PictureClip,
  PictureMotionExport,
  PictureMotionStage,
  useClipPlayback,
} from '@/ui/PictureMotion';
import { PlayerHtmlButton } from '@/ui/PlayerHtml';
import { gifPicture, H, HOLD, W, wheelPicture } from './art';
import { buildHtml, htmlFileName } from './exportHtml';
import {
  allEntries,
  ease,
  landing,
  MAX_ENTRIES,
  onWheel,
  slices,
  THEMES,
  TOOL_ID,
  tool,
  type WheelDoc,
} from './model';
import { S, THEME_LABEL } from './strings';

const F = createDocFields(tool);

function ListTab() {
  const d = tool.use((x) => x);
  const all = allEntries(d);
  const total = totalWeight(all);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="選項" persistKey="spin-wheel:list">
        <MyTablesButton
          tool={TOOL_ID}
          does="輪盤的標題與選項會換成那張表。"
          onPick={(t) =>
            tool.edit((x) => {
              x.title = t.name.slice(0, 40);
              x.list = toWeightedText({ ...t, lines: t.lines.slice(0, MAX_ENTRIES) }).slice(
                0,
                4000,
              );
              x.gone = [];
            })
          }
        />
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text
          label="一行一個"
          hint="後面加「*3」就有三倍的機會。最多 40 個。"
          rows={9}
          maxLength={4000}
          testId="wheel-list"
          {...F.on('list')}
        />
        <F.Switch label="抽中就拿掉" {...F.on('remove')} />
        <F.Switch label="每一格一樣大" hint="機會照樣不同，只是看不出來。" {...F.on('even')} />
      </Section>
      {all.length && total ? (
        <Section title="轉到的機會" persistKey="spin-wheel:odds" defaultOpen={false}>
          <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
            {all.map((w, i) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: 清單就是一行一行的文字
                key={i}
                className="flex justify-between gap-3"
              >
                <span className="min-w-0 truncate">{w.text}</span>
                <span className="text-muted tabular-nums">
                  {Math.round((w.weight / total) * 1000) / 10}%
                </span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      <Section title="外觀" persistKey="spin-wheel:look">
        <F.Seg
          label="風格"
          {...F.on('theme')}
          options={THEMES.map((v) => ({ value: v, label: THEME_LABEL[v] }))}
        />
        <F.Color label="框和中心" {...F.on('accent')} />
        <F.Slide label="轉多久" unit="秒" min={2} max={12} {...F.on('seconds')} />
      </Section>
    </div>
  );
}

/** 轉動：先抽出結果，再算要停在哪裡 */
function useSpin() {
  const [turn, setTurn] = useState(0);
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const spin = () => {
    const d = tool.now();
    const list = onWheel(d);
    const hit = pickWeighted(list, Math.random());
    if (hit < 0 || busy) return;
    const end = landing(
      slices(list, d.even),
      hit,
      turn,
      Math.round(d.seconds * 1.1 + Math.random() * 2),
      Math.random(),
    );
    const quick = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ms = quick ? 1 : d.seconds * 1000;
    let t0 = 0;
    setBusy(true);
    setResult('');
    const step = (t: number) => {
      if (!t0) t0 = t;
      const p = Math.min(1, (t - t0) / ms);
      setTurn(turn + (end - turn) * ease(p));
      if (p < 1) {
        frame.current = requestAnimationFrame(step);
        return;
      }
      const text = list[hit]!.text;
      setTurn(end % 360);
      setResult(text);
      setBusy(false);
      tool.edit((n) => {
        n.history = [text, ...n.history].slice(0, 100);
      });
    };
    frame.current = requestAnimationFrame(step);
  };
  /** 上一個結果還在輪盤上：再轉之前（或過一下）才拿掉，看得清楚停在哪裡 */
  useEffect(() => {
    if (!result || !tool.now().remove) return;
    const t = setTimeout(() => {
      tool.edit((n) => {
        if (n.remove) n.gone.push(result);
      });
    }, 900);
    return () => clearTimeout(t);
  }, [result]);
  return { turn, result, busy, spin, clear: () => setResult('') };
}

export function App() {
  const live = tool.use((d) => d);
  const d: WheelDoc = useDeferredValue(live);
  const [view, setView] = useState<'spin' | 'gif'>('spin');
  const { turn, result, busy, spin, clear } = useSpin();
  const list = onWheel(live);
  const picture = useMemo(() => wheelPicture(d, turn, result), [d, turn, result]);
  const clip = useMemo<PictureClip>(
    () => ({
      width: W,
      height: H,
      duration: d.seconds + HOLD,
      loop: false,
      frame: (t) => gifPicture(d, t),
    }),
    [d],
  );
  const playback = useClipPlayback(clip);
  const html = useCallback(async () => buildHtml(tool.now()), []);
  const name = d.title.trim() || S.name;
  const land = Math.min(live.land, Math.max(0, list.length - 1));
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="list"
          onValueChange={(v) => {
            if (v === 'gif') setView('gif');
          }}
          items={[
            { value: 'list', label: '選項', content: <ListTab /> },
            {
              value: 'gif',
              label: '做成 GIF',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <Section title="結果" persistKey="spin-wheel:land">
                    <Field label="停在哪一格" hint="已經決定好的結果。">
                      <Select
                        value={String(land)}
                        options={list.map((w, i) => ({ value: String(i), label: w.text }))}
                        onValueChange={(v) =>
                          tool.edit((n) => {
                            n.land = Number(v);
                          })
                        }
                      />
                    </Field>
                  </Section>
                  <PictureMotionExport clip={clip} name={name} playback={playback} />
                </div>
              ),
            },
            {
              value: 'output',
              label: '匯出',
              content: (
                <Section title="給玩家" persistKey="spin-wheel:html">
                  <PlayerHtmlButton
                    build={html}
                    fileName={htmlFileName(d)}
                    note="玩家用瀏覽器打開就能自己轉，結果是隨機的。"
                    testId="wheel-html"
                  />
                </Section>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented
            aria-label="預覽"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'spin', label: '轉' },
              { value: 'gif', label: 'GIF（停在指定的）' },
            ]}
          />
          {view === 'gif' ? (
            <PictureMotionStage
              clip={clip}
              label="輪盤動畫預覽"
              testId="wheel-gif"
              playback={playback}
            />
          ) : (
            <>
              <PictureStage picture={picture} label="輪盤" testId="wheel-canvas" />
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  variant="primary"
                  icon={<RotateCw />}
                  disabled={busy || !totalWeight(list)}
                  data-testid="wheel-spin"
                  onClick={spin}
                >
                  轉！
                </Button>
                {live.gone.length ? (
                  <Button
                    icon={<Undo />}
                    onClick={() => {
                      clear();
                      tool.edit((n) => {
                        n.gone = [];
                      });
                    }}
                  >
                    全部放回去
                  </Button>
                ) : null}
              </div>
              <p className="m-0 text-center" role="status" data-testid="wheel-result">
                {result ? `結果：${result}` : ''}
              </p>
              {live.history.length ? (
                <Section
                  title={`轉到過的（${live.history.length}）`}
                  persistKey="spin-wheel:history"
                >
                  <ol className="m-0 flex list-none flex-wrap gap-1.5 p-0 text-sm">
                    {live.history.map((h, i) => (
                      <li
                        // biome-ignore lint/suspicious/noArrayIndexKey: 紀錄只會往前加
                        key={live.history.length - i}
                        className="rounded-full border border-border bg-surface-2 px-3 py-0.5"
                      >
                        {h}
                      </li>
                    ))}
                  </ol>
                  <Button
                    size="sm"
                    onClick={() =>
                      tool.edit((n) => {
                        n.history = [];
                      })
                    }
                  >
                    清掉紀錄
                  </Button>
                </Section>
              ) : null}
            </>
          )}
        </div>
      }
    />
  );
}
