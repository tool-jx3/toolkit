/**
 * 紀錄（規格 F24～F26）：照原因增減奇妙、思念、夢、回憶；每次增減的紀錄（最新的在上，可以篩選、清空）。
 */
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  Button,
  Field,
  NumberInput,
  Section,
  Segmented,
  Select,
  TextInput,
  useConfirm,
} from '@/ui';
import { bump, clearLog } from './actions';
import { type Character, LOG_LIMIT, type LogEntry, RESOURCE_KEYS, type ResourceKey } from './model';
import { useView } from './store';
import { RESOURCE_LABELS, S } from './strings';

const pad = (n: number) => String(n).padStart(2, '0');

/** 紀錄的時間：「12/01 21:04」（讀不懂的時間空白） */
export function logTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function Row({ e }: { e: LogEntry }) {
  return (
    <li className="flex min-w-0 flex-wrap items-baseline gap-x-2 border-b border-border py-1 text-sm last:border-b-0">
      <span className="font-mono text-xs text-muted tabular-nums">{logTime(e.at)}</span>
      <span className="font-medium tabular-nums">
        {S.logTab.row(RESOURCE_LABELS[e.resource], e.delta, e.after)}
      </span>
      {e.reason ? <span className="min-w-0 text-muted">{e.reason}</span> : null}
    </li>
  );
}

export function LogTab({ character: c }: { character: Character }) {
  const L = S.logTab;
  const confirm = useConfirm();
  const filter = useView((v) => v.data.logFilter);
  const [resource, setResource] = useState<ResourceKey>('wonder');
  const [amount, setAmount] = useState(1);
  const [reason, setReason] = useState('');
  const entries = c.log
    .filter((e) => filter === 'all' || e.resource === filter)
    .slice()
    .reverse();
  const apply = (sign: 1 | -1) => {
    if (amount > 0) bump(resource, sign * amount, reason.trim());
  };
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title={L.adjustTitle} fixed>
        <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-[7rem_6rem_minmax(0,1fr)]">
          <Field label={L.resource}>
            <Select<ResourceKey>
              value={resource}
              onValueChange={setResource}
              options={RESOURCE_KEYS.map((k) => ({ value: k, label: RESOURCE_LABELS[k] }))}
            />
          </Field>
          <Field label={L.amount}>
            <NumberInput value={amount} onChange={setAmount} min={1} max={999} />
          </Field>
          <Field label={L.reason} className="col-span-2 sm:col-span-1">
            <TextInput
              value={reason}
              placeholder={L.reasonPlaceholder}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button icon={<Plus />} onClick={() => apply(1)}>
            {L.add}
          </Button>
          <Button icon={<Minus />} onClick={() => apply(-1)}>
            {L.sub}
          </Button>
        </div>
      </Section>
      <Section
        title={L.listTitle}
        fixed
        actions={
          <Button
            size="sm"
            variant="ghost"
            icon={<Trash2 />}
            disabled={!c.log.length}
            onClick={async () => {
              if (
                await confirm({
                  title: L.clearTitle,
                  description: L.clearDescription,
                  confirmLabel: L.clear,
                  danger: true,
                })
              )
                clearLog();
            }}
          >
            {L.clear}
          </Button>
        }
      >
        <Segmented<ResourceKey | 'all'>
          aria-label={L.filter}
          value={filter}
          onValueChange={(v) => useView.getState().patch({ logFilter: v })}
          options={[
            { value: 'all', label: L.filterAll },
            ...RESOURCE_KEYS.map((k) => ({ value: k, label: RESOURCE_LABELS[k] })),
          ]}
          fullWidth
        />
        {entries.length ? (
          <ol
            aria-label={L.listTitle}
            className="m-0 flex list-none flex-col p-0"
            data-testid="log-list"
          >
            {entries.map((e) => (
              <Row key={e.id} e={e} />
            ))}
          </ol>
        ) : (
          <p className="m-0 text-sm text-muted">{L.empty}</p>
        )}
        <p className="m-0 text-xs text-muted">{L.count(c.log.length, LOG_LIMIT)}</p>
      </Section>
    </div>
  );
}
