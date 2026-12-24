/**
 * 「隨機表」分頁的預覽欄（規格 F16、F17、F60）：試擲、每個骰值的機率、指令。
 */
import { Dices, Eraser } from 'lucide-react';
import { useMemo } from 'react';
import { create } from 'zustand';
import { Button, IconButton, TextOutputPanel, withShortcut } from '@/ui';
import { SamplePicture } from '@/ui/SampleCover';
import { ButtonCanvas } from './ButtonCanvas';
import { rollDice } from './dice';
import { useBaseImages } from './images';
import type { RollTable } from './model';
import samplePicture from './sample.webp';
import { currentTable, docNow, useCurrentTable, viewNow } from './store';
import { S } from './strings';
import { pct } from './TablesTab';
import { checkTable, commandName, commandText, rollResultText } from './table';

export interface RollEntry {
  value: number;
  dice: number[];
  text: string;
  /** 第幾列（1 起算） */
  row: number;
}

/** 每張表最近的試擲（不存檔、不列入復原） */
export const useRolls = create<{ byTable: Record<string, RollEntry[]> }>(() => ({ byTable: {} }));

const HISTORY_MAX = 10;

/** 試擲一次（表有錯誤時回傳 false） */
export function rollTable(t: RollTable): boolean {
  const check = checkTable(t);
  if (!check.ok || !check.spec) return false;
  const r = rollDice(check.spec);
  const i = check.owner.get(r.value);
  if (i === undefined) return false;
  const entry: RollEntry = {
    value: r.value,
    dice: r.dice,
    text: rollResultText(t.name, r.value, t.rows[i].text),
    row: i + 1,
  };
  useRolls.setState((s) => ({
    byTable: { ...s.byTable, [t.id]: [entry, ...(s.byTable[t.id] ?? [])].slice(0, HISTORY_MAX) },
  }));
  return true;
}

/** 快捷鍵：試擲正在編輯的表 */
export function rollCurrent(): void {
  const t = currentTable(docNow(), viewNow().table);
  if (t) rollTable(t);
}

function Chart({ t }: { t: RollTable }) {
  const check = useMemo(() => checkTable(t), [t]);
  const last = useRolls((s) => s.byTable[t.id]?.[0]?.value);
  const spec = check.spec;
  if (!spec) return <p className="text-sm text-muted">{S.chart.unknown}</p>;
  const max = Math.max(...spec.outcomes.map((v) => check.probs.get(v) ?? 0));
  return (
    <div className="flex flex-col gap-1">
      <div
        role="img"
        aria-label={S.chart.aria(spec.code)}
        className="flex h-28 items-end gap-px rounded-md border border-border bg-surface-2 p-1"
        data-testid="prob-chart"
      >
        {spec.outcomes.map((v) => {
          const p = check.probs.get(v) ?? 0;
          const owner = check.owner.get(v);
          const hit = v === last;
          return (
            <div
              key={v}
              title={S.chart.tooltip(v, pct(p), owner === undefined ? null : owner + 1)}
              className={`min-w-0 flex-1 rounded-t-sm ${
                hit
                  ? 'bg-warning'
                  : owner === undefined
                    ? 'bg-danger'
                    : owner % 2
                      ? 'bg-accent'
                      : 'bg-accent-hover'
              }`}
              style={{ height: `${Math.max(2, (p / (max || 1)) * 100)}%` }}
            />
          );
        })}
      </div>
      <div className="flex justify-between text-xs tabular-nums text-muted" aria-hidden>
        <span>{spec.outcomes[0]}</span>
        <span>{spec.outcomes[spec.outcomes.length - 1]}</span>
      </div>
    </div>
  );
}

function RollBox({ t }: { t: RollTable }) {
  const check = useMemo(() => checkTable(t), [t]);
  const history = useRolls((s) => s.byTable[t.id]) ?? [];
  const latest = history[0];
  return (
    <section
      className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3"
      aria-label={S.roll.title}
    >
      <div className="flex items-center gap-2">
        <h2 className="flex-1 text-sm font-semibold">{S.roll.title}</h2>
        <Button
          variant="primary"
          size="sm"
          icon={<Dices />}
          disabled={!check.ok}
          onClick={() => rollTable(t)}
          title={withShortcut(S.roll.button, 'r')}
        >
          {S.roll.button}
        </Button>
        <IconButton
          size="sm"
          variant="ghost"
          label={S.roll.clear}
          icon={<Eraser />}
          disabled={!history.length}
          onClick={() => useRolls.setState((s) => ({ byTable: { ...s.byTable, [t.id]: [] } }))}
        />
      </div>
      {!check.ok ? (
        <p className="text-sm text-muted">{S.roll.blocked}</p>
      ) : latest ? (
        <div aria-live="polite" data-testid="roll-result">
          <p className="whitespace-pre-wrap break-words text-lg font-semibold">{latest.text}</p>
          <p className="text-xs text-muted">
            {S.roll.detail(check.spec?.code ?? '', latest.dice.join('、'), latest.value)}
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted">{S.roll.none}</p>
      )}
      {history.length > 1 && (
        <div>
          <h3 className="text-xs font-medium text-muted">{S.roll.history}</h3>
          <ol className="mt-1 flex flex-col gap-0.5 text-xs text-muted" data-testid="roll-history">
            {history.slice(1).map((h, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 紀錄只會從前面加
              <li key={i} className="truncate">
                {h.text.replace(/\n/g, ' ')}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

export function RollPanel() {
  const t = useCurrentTable();
  const list = useMemo(() => (t ? [t] : []), [t]);
  const { bitmaps } = useBaseImages(list);
  const command = useMemo(() => (t ? commandText(t) : null), [t]);
  if (!t)
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border border-dashed p-6 text-center text-muted text-sm">
        <SamplePicture src={samplePicture} alt="做好的隨機表按鈕" className="max-h-80" />
        <p className="m-0">{S.list.empty}</p>
      </div>
    );
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex justify-center rounded-lg border border-border bg-surface-2 p-3">
        <ButtonCanvas
          table={t}
          cellPx={24}
          bitmaps={bitmaps}
          aria-label={S.style.previewAria(commandName(t.name))}
          className="h-auto max-h-32 w-auto"
        />
      </div>
      <RollBox t={t} />
      <section className="flex flex-col gap-2" aria-label={S.chart.title}>
        <h2 className="text-sm font-semibold">{S.chart.title}</h2>
        <Chart t={t} />
      </section>
      {command ? (
        <TextOutputPanel
          title={S.command.title}
          text={command}
          hint={S.command.hint}
          count={(x) => S.command.count(Array.from(x).length)}
          font="mono"
          messages={{ copied: S.command.copied }}
        />
      ) : (
        <section className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold">{S.command.title}</h2>
          <p className="text-sm text-muted">{S.command.blocked}</p>
        </section>
      )}
    </div>
  );
}
