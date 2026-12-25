/** 萬用擲骰：BCDice 的 336 個規則系統。規格：docs/refactor/specs/any-dice.md */

import { BarChart3, Copy, Dices, Eye, Pin, PinOff, Search, Star, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  askDice,
  COMMON,
  findSystems,
  LOCALE_LABEL,
  type Outcome,
  openSystem,
  QUICK,
  type Roll,
  SYSTEMS,
  systemOf,
  useGuides,
} from '@/core/bcdice';
import { copyText, downloadText } from '@/core/files';
import { toDiced, toLines } from '@/core/rolltable';
import {
  Button,
  Field,
  IconButton,
  Notice,
  Section,
  Select,
  Tabs,
  TextInput,
  TextOutputPanel,
  useToast,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { MyTablesButton } from '@/ui/MyTablesButton';
import { PickList, pickedIndex } from '@/ui/PickList';
import {
  type DiceDoc,
  type Entry,
  freshId,
  MAX_COMMAND,
  MAX_LOG,
  MAX_MACROS,
  MAX_PINS,
  MAX_TABLES,
  type Macro,
  newTable,
  type OwnTable,
  TABLE_DICE,
  TOOL_ID,
  tableText,
  tool,
} from './model';
import { useSession } from './session';
import { clock, lineOf, logText, OUTCOME_LABEL, S, shownText } from './strings';

const F = createDocFields(tool);
const TIMES = 10000;
const TONE: Record<Outcome, string> = {
  critical: 'text-warning',
  success: 'text-success',
  failure: 'text-muted',
  fumble: 'text-danger',
  plain: 'text-fg',
};
const BAR: Record<Outcome, string> = {
  critical: 'bg-warning',
  success: 'bg-success',
  failure: 'bg-border-strong',
  fumble: 'bg-danger',
  plain: 'bg-accent',
};
const sayError = (e: unknown) =>
  e instanceof Error ? e.message : '擲不出來，請重新整理頁面再試一次。';

function keep(roll: Roll, system: string, command: string): void {
  tool.edit((d) => {
    d.log.unshift({
      ...roll,
      secret: roll.secret || d.secret,
      id: freshId('l'),
      at: Date.now(),
      system,
      command,
    });
    d.log.length = Math.min(d.log.length, MAX_LOG);
  });
}
/** 擲一次；看不懂時回傳給使用者看的話 */
async function rollCommand(system: string, raw: string): Promise<string | null> {
  const command = raw.trim();
  if (!command) return '先打一個指令，或按下面的按鈕。';
  try {
    const r = await askDice((api) => api.roll(system, command));
    if (!r) return `「${systemOf(system).name}」看不懂「${command}」。`;
    keep(r, system, command);
    return null;
  } catch (e) {
    return sayError(e);
  }
}
async function rollTable(t: OwnTable): Promise<string | null> {
  const { text } = tableText(t);
  if (!text) return '這張表還沒有內容。';
  try {
    const r = await askDice((api) => api.table(text));
    if (!r) return '這張表的寫法有問題，擲不出來。';
    keep(r, '', t.name.trim() || '自己的表');
    return null;
  } catch (e) {
    return sayError(e);
  }
}

function SystemTab() {
  const system = tool.use((d) => d.system);
  const pins = tool.use((d) => d.pins);
  const [query, setQuery] = useState('');
  const hit = useMemo(() => findSystems(query), [query]);
  const row = (id: string) => {
    const s = systemOf(id);
    const pinned = pins.includes(id);
    return (
      <li key={id} className="flex min-w-0 items-center gap-1">
        <button
          type="button"
          aria-pressed={id === system}
          onClick={() =>
            tool.edit((d) => {
              d.system = id;
            })
          }
          className="flex min-h-9 min-w-0 flex-1 cursor-pointer flex-col items-start justify-center rounded-md border border-transparent bg-transparent px-2 py-1 text-left hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-focus aria-pressed:border-accent aria-pressed:bg-accent-soft"
        >
          <span className="w-full truncate text-sm">{s.name}</span>
          {s.name !== s.native || s.locale !== 'ja_jp' ? (
            <span className="w-full truncate text-xs text-muted">
              {[s.name === s.native ? '' : s.native, LOCALE_LABEL[s.locale] ?? '']
                .filter(Boolean)
                .join('・')}
            </span>
          ) : null}
        </button>
        <IconButton
          size="sm"
          label={pinned ? `不要釘住「${s.name}」` : `釘住「${s.name}」`}
          icon={pinned ? <PinOff /> : <Pin />}
          disabled={!pinned && pins.length >= MAX_PINS}
          onClick={() =>
            tool.edit((d) => {
              d.pins = pinned ? d.pins.filter((x) => x !== id) : [...d.pins, id];
            })
          }
        />
      </li>
    );
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {pins.length ? (
        <Section title="常用" persistKey="any-dice:pins">
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">{pins.map(row)}</ul>
        </Section>
      ) : null}
      <Section title={`全部 ${SYSTEMS.length} 個系統`} persistKey="any-dice:systems">
        <Field label="找系統" hint="中文名字、日文名字、代號都可以，例如 coc、dx3。">
          <TextInput
            type="search"
            value={query}
            data-testid="any-dice-search"
            onChange={(e) => setQuery(e.target.value)}
          />
        </Field>
        <p className="m-0 flex items-center gap-1.5 text-xs text-muted" role="status">
          <Search aria-hidden className="size-3.5" />
          {hit.length ? `${hit.length} 個` : '找不到。換日文名字或英文代號試試看。'}
        </p>
        <ul
          className="m-0 flex max-h-[46dvh] list-none flex-col gap-0.5 overflow-auto p-0"
          data-testid="any-dice-systems"
        >
          {hit.map((s) => row(s.id))}
        </ul>
      </Section>
    </div>
  );
}
const NO_MACRO: Macro = { id: '', name: '', command: '', system: '' };
function MacroTab() {
  const macros = tool.use((d) => d.macros);
  const pins = tool.use((d) => d.pins);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(macros, id);
  const one = macros[i];
  const on = <K extends keyof Macro>(k: K) => ({
    get: (d: DiceDoc) => (d.macros[i] ?? NO_MACRO)[k],
    set: (d: DiceDoc, v: Macro[K]) => {
      const m = d.macros[i];
      if (m) m[k] = v;
    },
  });
  const systems = [...new Set([...pins, ...(one?.system ? [one.system] : [])])];
  return (
    <Section title="自己的指令" persistKey="any-dice:macros">
      <PickList
        aria-label="自己的指令"
        items={macros}
        selectedId={one?.id ?? null}
        onSelect={setId}
        onItems={(fn) => tool.edit((d) => fn(d.macros))}
        create={() => {
          const d = tool.now();
          return { id: freshId('m'), name: '', command: d.command, system: d.system };
        }}
        name={(m) => m.name || m.command || '還沒寫'}
        meta={(m) => m.command}
        max={MAX_MACROS}
        addLabel="加一個"
        removeLabel="刪掉選取的"
        empty="把常擲的技能放在這裡，會變成中間的按鈕。"
      />
      {one ? (
        <>
          <F.Text label="叫什麼" maxLength={30} {...on('name')} />
          <F.Text label="指令" maxLength={MAX_COMMAND} {...on('command')} />
          <Field label="用哪個系統" hint="清單裡是釘住的系統。">
            <Select
              value={one.system || 'now'}
              options={[
                { value: 'now', label: '目前選的系統' },
                ...systems.map((s) => ({ value: s, label: systemOf(s).name })),
              ]}
              onValueChange={(v) =>
                tool.edit((d) => {
                  const m = d.macros[i];
                  if (m) m.system = v === 'now' ? '' : v;
                })
              }
            />
          </Field>
        </>
      ) : null}
    </Section>
  );
}
const NO_TABLE: OwnTable = { ...newTable(), id: '' };
function TableTab({ onError }: { onError: (text: string | null) => void }) {
  const tables = tool.use((d) => d.tables);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(tables, id);
  const one = tables[i];
  const built = one ? tableText(one) : null;
  const on = <K extends keyof OwnTable>(k: K) => ({
    get: (d: DiceDoc) => (d.tables[i] ?? NO_TABLE)[k],
    set: (d: DiceDoc, v: OwnTable[K]) => {
      const t = d.tables[i];
      if (t) t[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="自己的表" persistKey="any-dice:tables">
        <PickList
          aria-label="自己的表"
          items={tables}
          selectedId={one?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.tables))}
          create={newTable}
          name={(t) => t.name || '還沒取名字'}
          meta={(t) => t.dice}
          max={MAX_TABLES}
          addLabel="加一張表"
          removeLabel="刪掉選取的"
          empty="一行寫一個結果，就能擲。"
        />
        <MyTablesButton
          tool={TOOL_ID}
          disabled={tables.length >= MAX_TABLES}
          onPick={(t) => {
            const { dice, lines } = toDiced(t, TABLE_DICE);
            const made: OwnTable = {
              ...newTable(),
              name: t.name.slice(0, 40),
              dice: dice as OwnTable['dice'],
              rows: toLines(lines).slice(0, 6000),
            };
            tool.edit((d) => void d.tables.push(made));
            setId(made.id);
          }}
        />
        {one ? (
          <>
            <F.Text label="表的名字" maxLength={40} {...on('name')} />
            <F.Pick
              label="用什麼骰子"
              {...on('dice')}
              options={TABLE_DICE.map((v) => ({ value: v, label: v }))}
            />
            <F.Text
              label="內容"
              hint="一行一個，照順序配上數字；也可以自己寫「3-5：結果」。"
              rows={8}
              maxLength={6000}
              testId="any-dice-rows"
              {...on('rows')}
            />
            {built?.missing.length ? (
              <Notice tone="warning">
                還缺 {built.missing.length} 個數字：{built.missing.slice(0, 12).join('、')}
                {built.missing.length > 12 ? '…' : ''}。擲到時不會有結果。
              </Notice>
            ) : null}
            {built?.extra ? (
              <Notice tone="warning">
                多了 {built.extra} 行，{one.dice} 擲不到。
              </Notice>
            ) : null}
            <Button
              variant="primary"
              icon={<Dices />}
              disabled={!built?.text}
              data-testid="any-dice-roll-table"
              onClick={async () => onError(await rollTable(one))}
            >
              擲這張表
            </Button>
          </>
        ) : null}
      </Section>
      {built?.text ? (
        <Section title="放進 CCFOLIA" persistKey="any-dice:ccfolia" defaultOpen={false}>
          <TextOutputPanel
            title="自訂表的內容"
            hint="貼到 CCFOLIA 房間設定裡的自訂骰表。"
            text={built.text}
          />
        </Section>
      ) : null}
    </div>
  );
}
function GuideTab() {
  const system = tool.use((d) => d.system);
  const guide = useGuides((s) => s.guides[system]);
  const loading = useGuides((s) => s.loading === system);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={systemOf(system).name} persistKey="any-dice:guide">
        {guide ? (
          <pre
            className="m-0 max-h-[60dvh] overflow-auto whitespace-pre-wrap break-words rounded-md bg-surface-2 p-3 font-ui text-sm"
            data-testid="any-dice-help"
          >
            {guide.help || '這個系統沒有附說明。'}
          </pre>
        ) : (
          <p className="m-0 text-sm text-muted">{loading ? '下載中…' : '還沒載入。'}</p>
        )}
      </Section>
      <Section title="每個系統都能用的" persistKey="any-dice:common">
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          {COMMON.map(([c, t]) => (
            <div key={c} className="contents">
              <dt className="font-mono">{c}</dt>
              <dd className="m-0 text-muted">{t}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </div>
  );
}

/** 一顆骰子：照面數畫外形 */
function Die({ sides, value, tens }: { sides: number; value: number; tens?: boolean }) {
  const shape =
    sides === 4
      ? 'M24 5 45 41H3z'
      : sides === 6
        ? 'M9 5h30a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z'
        : sides === 8
          ? 'M24 2 45 24 24 46 3 24z'
          : sides === 10 || sides === 100
            ? 'M24 2 46 20 24 46 2 20z'
            : sides === 12
              ? 'M24 2 45 17 37 43H11L3 17z'
              : sides === 20
                ? 'M24 2 44 13V35L24 46 4 35V13z'
                : 'M24 3a21 21 0 1 1 0 42 21 21 0 0 1 0-42z';
  const text = tens ? String(value).padStart(2, '0') : String(value);
  return (
    <svg
      viewBox="0 0 48 48"
      role="img"
      aria-label={`D${tens ? 100 : sides}：${text}`}
      className="size-12"
    >
      <path
        d={shape}
        className="fill-surface-2 stroke-border-strong"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <text
        x="24"
        y={sides === 4 ? 32 : 25}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-fg font-semibold"
        fontSize={text.length > 2 ? 14 : 19}
      >
        {text}
      </text>
    </svg>
  );
}
function ResultCard({ entry, chinese }: { entry: Entry; chinese: boolean }) {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const text = shownText(entry, chinese);
  const parts = text.split('＞').map((x) => x.trim());
  const single = parts.length > 1 && !text.includes('\n');
  const last = parts[parts.length - 1]!;
  const long = [...last].length > 18;
  if (entry.secret && !open)
    return (
      <div className="flex min-h-56 flex-col items-center justify-center gap-3 text-center">
        <p className="m-0 text-lg text-muted">結果先蓋住了</p>
        <Button icon={<Eye />} onClick={() => setOpen(true)} data-testid="any-dice-reveal">
          看結果
        </Button>
      </div>
    );
  return (
    <div className="flex min-h-56 min-w-0 flex-col items-center justify-center gap-4 text-center">
      <p className="m-0 max-w-full truncate font-mono text-sm text-muted">{entry.command}</p>
      <p
        role="status"
        data-testid="any-dice-result"
        data-outcome={entry.outcome}
        className={`m-0 max-w-full whitespace-pre-line break-words font-semibold ${
          single && !long ? 'text-3xl' : 'text-lg'
        } ${TONE[entry.outcome]}`}
      >
        {single ? last : text}
      </p>
      {entry.dice.length ? (
        <div className="flex max-w-full flex-wrap justify-center gap-1.5">
          {entry.dice.slice(0, 30).map((d, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 骰子沒有自己的 id
            <Die key={i} {...d} />
          ))}
          {entry.dice.length > 30 ? (
            <span className="self-center text-sm text-muted">還有 {entry.dice.length - 30} 顆</span>
          ) : null}
        </div>
      ) : null}
      {single ? <p className="m-0 max-w-full break-words text-sm text-muted">{text}</p> : null}
      <Button
        size="sm"
        icon={<Copy />}
        onClick={async () => {
          const ok = await copyText(lineOf(entry, chinese));
          toast({
            title: ok ? '複製好了' : '複製失敗，請自己選取',
            tone: ok ? 'success' : 'danger',
          });
        }}
      >
        複製這次的結果
      </Button>
    </div>
  );
}
function TrialCard() {
  const trial = useSession((s) => s.trial);
  if (!trial) return null;
  const { outcomes, values, times } = trial;
  const pct = (n: number) => `${((n / times) * 100).toFixed(n && n / times < 0.1 ? 1 : 0)}%`;
  const judged = (['critical', 'success', 'failure', 'fumble'] as const).filter((k) => outcomes[k]);
  const good = outcomes.critical + outcomes.success;
  const top = Math.max(1, ...values.map(([, n]) => n));
  const total = values.reduce((a, [v, n]) => a + v * n, 0);
  const seen = values.reduce((a, [, n]) => a + n, 0);
  /* 數字太多種時每幾個併成一條 */
  const step = Math.max(
    1,
    Math.ceil((values.length ? values[values.length - 1]![0] - values[0]![0] + 1 : 1) / 60),
  );
  const bars: { from: number; n: number }[] = [];
  for (const [v, n] of values) {
    const from = values[0]![0] + Math.floor((v - values[0]![0]) / step) * step;
    const old = bars[bars.length - 1];
    if (old?.from === from) old.n += n;
    else bars.push({ from, n });
  }
  const most = step > 1 ? Math.max(1, ...bars.map((b) => b.n)) : top;
  return (
    <section
      className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-4"
      data-testid="any-dice-trial"
      aria-label="擲很多次的結果"
    >
      <div className="flex min-w-0 items-start gap-2">
        <h2 className="m-0 min-w-0 flex-1 break-words text-base font-semibold">
          <span className="font-mono">{trial.command}</span> 擲 {times.toLocaleString('en-US')} 次
        </h2>
        <Button size="sm" onClick={() => useSession.setState({ trial: null })}>
          收起來
        </Button>
      </div>
      {judged.length ? (
        <>
          <p className="m-0 text-sm">
            成功 <strong className="text-xl">{pct(good)}</strong>
          </p>
          <div className="flex h-4 w-full overflow-hidden rounded-full" aria-hidden>
            {judged.map((k) => (
              <span
                key={k}
                className={BAR[k]}
                style={{ width: `${(outcomes[k] / times) * 100}%` }}
              />
            ))}
          </div>
          <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 text-sm">
            {judged.map((k) => (
              <li key={k} className="flex items-center gap-1.5">
                <span aria-hidden className={`size-2.5 rounded-full ${BAR[k]}`} />
                {OUTCOME_LABEL[k]} {pct(outcomes[k])}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {values.length > 1 ? (
        <>
          <p className="m-0 text-sm text-muted">
            平均 {(total / seen).toFixed(1)}，最小 {values[0]![0]}，最大{' '}
            {values[values.length - 1]![0]}
          </p>
          <div className="flex h-28 min-w-0 items-end gap-px" aria-hidden>
            {bars.map((b) => (
              <span
                key={b.from}
                title={`${step > 1 ? `${b.from}～${b.from + step - 1}` : b.from}：${pct(b.n)}`}
                className="min-w-0 flex-1 rounded-t-sm bg-accent"
                style={{ height: `${Math.max(1.5, (b.n / most) * 100)}%` }}
              />
            ))}
          </div>
          <div className="flex justify-between text-xs text-muted" aria-hidden>
            <span>{values[0]![0]}</span>
            <span>{values[values.length - 1]![0]}</span>
          </div>
        </>
      ) : null}
      {!judged.length && values.length < 2 ? (
        <p className="m-0 text-sm text-muted">這個指令沒有成功失敗，也沒有數字可以統計。</p>
      ) : null}
    </section>
  );
}

function Desk({ error, onError }: { error: string | null; onError: (t: string | null) => void }) {
  const d = tool.use((x) => x);
  const { system, command, log, macros, chinese } = d;
  const guide = useGuides((s) => s.guides[system]);
  const loading = useGuides((s) => s.loading === system);
  const broken = useGuides((s) => s.error);
  const [busy, setBusy] = useState<'roll' | 'trial' | null>(null);
  const [back, setBack] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const quick = QUICK[system];
  const labels = useMemo(() => new Map(quick ?? []), [quick]);
  const more = (guide?.commands ?? []).filter((c) => !labels.has(c)).slice(0, quick ? 24 : 40);
  const roll = async (c: string, s = system) => {
    setBusy('roll');
    onError(await rollCommand(s, c));
    setBack(-1);
    setBusy(null);
  };
  const setCommand = (c: string) =>
    tool.edit((n) => {
      n.command = c.slice(0, MAX_COMMAND);
    });
  const chip =
    'min-h-9 max-w-full cursor-pointer truncate rounded-md border border-border bg-surface px-3 py-1 text-left font-mono text-sm hover:border-accent focus-visible:outline-2 focus-visible:outline-focus';
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-4">
      <form
        className="flex min-w-0 flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void roll(command);
        }}
      >
        <div className="min-w-48 flex-1">
          <Field label={`指令（${systemOf(system).name}）`}>
            <TextInput
              ref={input}
              value={command}
              maxLength={MAX_COMMAND}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="font-mono"
              data-testid="any-dice-command"
              onFocus={tool.gesture.begin}
              onBlur={tool.gesture.commit}
              onChange={(e) => setCommand(e.target.value)}
              onKeyDown={(e) => {
                /* 上下鍵：叫回之前擲過的 */
                const past = [...new Set(log.filter((x) => x.system).map((x) => x.command))];
                const to = e.key === 'ArrowUp' ? back + 1 : e.key === 'ArrowDown' ? back - 1 : null;
                if (to === null || to < 0 || to >= past.length) return;
                e.preventDefault();
                setBack(to);
                setCommand(past[to]!);
              }}
            />
          </Field>
        </div>
        <Button
          type="submit"
          variant="primary"
          icon={<Dices />}
          loading={busy === 'roll'}
          disabled={busy !== null}
          data-testid="any-dice-roll"
        >
          擲
        </Button>
        <Button
          icon={<BarChart3 />}
          loading={busy === 'trial'}
          disabled={busy !== null}
          data-testid="any-dice-many"
          onClick={async () => {
            const c = command.trim();
            if (!c) return onError('先打一個指令，或按下面的按鈕。');
            setBusy('trial');
            try {
              const t = await askDice((api) => api.trial(system, c, TIMES), 60);
              onError(t ? null : `「${systemOf(system).name}」看不懂「${c}」。`);
              useSession.setState({ trial: t && { ...t, system, command: c } });
            } catch (e) {
              onError(sayError(e));
            }
            setBusy(null);
          }}
        >
          擲很多次
        </Button>
        <Button
          icon={<Star />}
          disabled={!command.trim() || macros.length >= MAX_MACROS}
          onClick={() => {
            tool.edit((n) => {
              n.macros.push({ id: freshId('m'), name: '', command: command.trim(), system });
            });
            toast({ title: '存進「自己的指令」了', tone: 'success' });
          }}
        >
          存起來
        </Button>
      </form>
      {error || broken ? (
        <Notice
          tone="danger"
          action={
            broken ? (
              <Button size="sm" onClick={() => void openSystem(system)}>
                再試一次
              </Button>
            ) : undefined
          }
        >
          {error ?? broken}
        </Notice>
      ) : null}
      {macros.length ? (
        <section aria-label="自己的指令" className="flex min-w-0 flex-col gap-2">
          <h2 className="m-0 text-sm font-semibold text-muted">自己的指令</h2>
          <div className="flex min-w-0 flex-wrap gap-2">
            {macros.map((m) => (
              <button
                key={m.id}
                type="button"
                className={chip}
                disabled={busy !== null}
                title={m.command}
                onClick={() => void roll(m.command, m.system || system)}
              >
                {m.name ? <span className="font-ui">{m.name}</span> : m.command}
              </button>
            ))}
          </div>
        </section>
      ) : null}
      <section aria-label="這個系統的指令" className="flex min-w-0 flex-col gap-2">
        <h2 className="m-0 text-sm font-semibold text-muted">
          這個系統的指令{loading ? '（下載中…）' : ''}
        </h2>
        <div
          className="flex max-h-32 min-w-0 flex-wrap gap-2 overflow-auto p-0.5"
          data-testid="any-dice-quick"
        >
          {(quick ?? []).map(([c, t]) => (
            <button
              key={c}
              type="button"
              className={chip}
              disabled={busy !== null}
              onClick={() => {
                setCommand(c);
                void roll(c);
              }}
            >
              {c} <span className="font-ui text-xs text-muted">{t}</span>
            </button>
          ))}
          {more.map((c) => (
            <button
              key={c}
              type="button"
              className={chip}
              disabled={busy !== null}
              onClick={() => {
                setCommand(c);
                void roll(c);
              }}
            >
              {c}
            </button>
          ))}
        </div>
        {more.length ? (
          <p className="m-0 text-xs text-muted">
            沒有中文的是從系統說明裡找出來、確認能擲的，意思看「說明」分頁。
          </p>
        ) : null}
      </section>
      <div className="rounded-lg border border-border bg-surface p-4">
        {log[0] ? (
          <ResultCard key={log[0].id} entry={log[0]} chinese={chinese} />
        ) : (
          <div className="flex min-h-56 flex-col items-center justify-center gap-2 text-center text-muted">
            <Dices aria-hidden className="size-10" />
            <p className="m-0">按「擲」或上面的指令，結果會出現在這裡。</p>
          </div>
        )}
      </div>
      <TrialCard />
      <LogPanel log={log} chinese={chinese} />
    </div>
  );
}
function LogPanel({ log, chinese }: { log: readonly Entry[]; chinese: boolean }) {
  const toast = useToast();
  if (log.length < 2) return null;
  return (
    <section aria-label="擲過的" className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <h2 className="m-0 mr-auto text-sm font-semibold text-muted">擲過的（{log.length}）</h2>
        <Button
          size="sm"
          icon={<Copy />}
          onClick={async () => {
            const ok = await copyText(logText(log, chinese));
            toast({ title: ok ? '複製好了' : '複製失敗', tone: ok ? 'success' : 'danger' });
          }}
        >
          全部複製
        </Button>
        <Button
          size="sm"
          onClick={() => downloadText(`${logText(log, chinese)}\n`, '擲骰紀錄.txt')}
        >
          存成文字檔
        </Button>
        <Button
          size="sm"
          icon={<Trash2 />}
          onClick={() =>
            tool.edit((d) => {
              d.log = [];
            })
          }
        >
          清掉
        </Button>
      </div>
      <ol
        className="m-0 flex max-h-96 list-none flex-col overflow-auto rounded-lg border border-border bg-surface p-0"
        data-testid="any-dice-log"
      >
        {log.slice(1).map((e) => (
          <li
            key={e.id}
            className="flex min-w-0 gap-3 border-0 border-b border-solid border-border px-3 py-2 text-sm last:border-b-0"
          >
            <time className="shrink-0 text-xs leading-6 text-muted tabular-nums">
              {clock(e.at)}
            </time>
            <span className="min-w-0 flex-1 whitespace-pre-line break-words">
              <span className="font-mono text-muted">{e.command}</span>{' '}
              <span className={TONE[e.outcome]}>
                {e.secret ? '（蓋住的）' : shownText(e, chinese)}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function App() {
  const system = tool.use((d) => d.system);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setError(null);
    void openSystem(system);
  }, [system]);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      pictureFonts={false}
      settings={
        <>
          <Tabs
            aria-label="設定分類"
            defaultValue="system"
            items={[
              { value: 'system', label: '系統', content: <SystemTab /> },
              { value: 'macros', label: '指令', content: <MacroTab /> },
              { value: 'tables', label: '自己的表', content: <TableTab onError={setError} /> },
              { value: 'guide', label: '說明', content: <GuideTab /> },
            ]}
          />
          <Section title="結果怎麼顯示" persistKey="any-dice:show">
            <F.Switch label="先蓋住" hint="擲完要自己按一下才看得到。" {...F.on('secret')} />
            <F.Switch
              label="常見的日文換成中文"
              hint="例如「ファンブル」換成「大失敗」。"
              {...F.on('chinese')}
            />
          </Section>
        </>
      }
      preview={<Desk error={error} onError={setError} />}
    />
  );
}
