/** 一個事件：開頭、每個選項的判定與結果、接著的那一頁 */
import type { ReactNode } from 'react';
import { type EventOption, eventById, type MirrorEvent } from './data';
import { ResultLine, SinTag, Tag } from './parts';
import { S } from './strings';

function Lines({ label, tone, lines }: { label?: string; tone?: 'good' | 'bad'; lines: string[] }) {
  return (
    <div className="flex items-start gap-2">
      {label ? <Tag tone={tone}>{label}</Tag> : null}
      <ul className="m-0 flex min-w-0 list-none flex-col gap-0.5 p-0">
        {lines.map((line) => (
          <ResultLine key={line} text={line} />
        ))}
      </ul>
    </div>
  );
}

function Check({ option }: { option: EventOption }) {
  if (!option.c) return null;
  const [target = 0, ...sins] = option.c;
  return (
    <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      <Tag tone="accent">{S.check}</Tag>
      {target ? <b>{S.target(target)}</b> : null}
      {sins.map((s) => (
        <SinTag key={s} s={s} />
      ))}
      {option.b?.length ? (
        <span className="text-muted">
          {S.bonus}：
          {option.b.map(([who, n]) => `${who} ${n > 0 ? '+' : '−'}${Math.abs(n)}`).join('、')}
        </span>
      ) : null}
    </p>
  );
}

/** 官方的提示只在沒有別的可以寫的時候放 */
const showsHint = (o: EventOption): boolean => !!o.h && !o.y && !o.x;

function Option({ option, trail }: { option: EventOption; trail: readonly number[] }) {
  const next = option.x && !trail.includes(option.x) ? eventById.get(option.x) : undefined;
  return (
    <li className="flex flex-col gap-1.5 border-t border-border pt-2.5 first:border-t-0 first:pt-0">
      <b>{option.m}</b>
      {option.w ? (
        <p className="m-0 text-sm text-warning">
          {S.need}：{option.w}
        </p>
      ) : null}
      <Check option={option} />
      {option.y ? (
        <Lines
          label={option.c ? S.success : undefined}
          tone={option.c ? 'good' : undefined}
          lines={option.y}
        />
      ) : null}
      {option.f ? <Lines label={S.fail} tone="bad" lines={option.f} /> : null}
      {showsHint(option) ? (
        <p className="m-0 text-sm text-muted">
          {S.hint}：{option.h}
        </p>
      ) : null}
      {option.y || option.f || option.h || option.x ? null : (
        <p className="m-0 text-sm text-muted">{S.unknown}</p>
      )}
      {next ? (
        <div className="flex flex-col gap-2 border-l-2 border-accent pl-3">
          <span className="text-sm font-bold text-accent-hover">{S.next}</span>
          <Options event={next} trail={trail} />
        </div>
      ) : null}
    </li>
  );
}

function Options({ event, trail }: { event: MirrorEvent; trail: readonly number[] }): ReactNode {
  return (
    <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
      {event.o.map((o) => (
        <Option key={o.m} option={o} trail={[...trail, event.id]} />
      ))}
    </ul>
  );
}

export function EventBody({ event }: { event: MirrorEvent }) {
  return (
    <div className="flex flex-col gap-3">
      {event.d ? <p className="m-0 text-sm text-muted">{event.d}</p> : null}
      <Options event={event} trail={[]} />
    </div>
  );
}
