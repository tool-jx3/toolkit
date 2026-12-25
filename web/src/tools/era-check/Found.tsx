/** 文章裡提到的東西：要改的排前面，可以展開看詳細（檢查文字、別的工具的「檢查年代」共用） */
import { useState } from 'react';
import { Button } from '@/ui';
import type { Item, PlaceId, State } from './data';
import { type Hit, type Look, lookAt } from './lookup';
import { ItemDetail, StateBadge } from './parts';
import { lookLine, S } from './strings';

const ORDER: readonly State[] = ['none', 'gone', 'rare', 'unknown', 'seen', 'common'];

export interface FoundRow {
  item: Item;
  /** 提到幾次 */
  n: number;
  look: Look;
  /** 第一次提到的地方 */
  first: Hit;
}
export function foundIn(hits: readonly Hit[], place: PlaceId, year: number): FoundRow[] {
  const all = new Map<Item, { n: number; first: Hit }>();
  for (const h of hits) {
    const old = all.get(h.item);
    if (old) old.n++;
    else all.set(h.item, { n: 1, first: h });
  }
  return [...all]
    .map(([item, v]) => ({ item, ...v, look: lookAt(item, place, year) }))
    .sort((a, b) => ORDER.indexOf(a.look.state) - ORDER.indexOf(b.look.state));
}

const AROUND = 12;
/** 前後各十幾個字，找得到是哪一句 */
function Around({ text, hit }: { text: string; hit: Hit }) {
  const from = Math.max(text.lastIndexOf('\n', hit.start - 1) + 1, hit.start - AROUND);
  const line = text.indexOf('\n', hit.end);
  const to = Math.min(line < 0 ? text.length : line, hit.end + AROUND);
  return (
    <span className="text-sm text-muted">
      …{text.slice(from, hit.start)}
      <b className="text-fg">{text.slice(hit.start, hit.end)}</b>
      {text.slice(hit.end, to)}…
    </span>
  );
}

export function Found({
  rows,
  place,
  year,
  text,
}: {
  rows: readonly FoundRow[];
  place: PlaceId;
  year: number;
  /** 給了就列出第一次提到的那一句 */
  text?: string;
}) {
  const [open, setOpen] = useState('');
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {rows.map(({ item, n, look, first }) => (
        <li
          key={item.id}
          data-item={item.id}
          className="flex flex-col gap-1 rounded-lg border border-border bg-surface px-3 py-2.5 shadow-1"
        >
          <span className="flex flex-wrap items-center gap-2">
            <b>{item.name}</b>
            <StateBadge state={look.state} />
            {n > 1 ? <span className="text-xs text-muted">{S.text.times(n)}</span> : null}
            <Button
              size="sm"
              variant="ghost"
              className="ml-auto"
              aria-expanded={open === item.id}
              aria-label={`${S.quiz.review}：${item.name}`}
              onClick={() => setOpen(open === item.id ? '' : item.id)}
            >
              {S.quiz.review}
            </Button>
          </span>
          {text === undefined ? null : <Around text={text} hit={first} />}
          <span className="text-sm text-muted">{lookLine(item, place, look)}</span>
          {open !== item.id && look.state === 'none' ? (
            <span className="text-sm">
              {S.instead}：{item.instead}
            </span>
          ) : null}
          {open === item.id ? (
            <div className="mt-1 border-t border-border pt-2.5">
              <ItemDetail item={item} place={place} year={year} />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
