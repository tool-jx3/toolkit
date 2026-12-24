/** 檢查文字：貼上大綱，照那一年的狀態上色，列出要改的 */
import { type ReactNode, useMemo, useState } from 'react';
import { Button, cn, Notice, TextOutputPanel } from '@/ui';
import { HighlightTextArea } from '@/ui/HighlightTextArea';
import type { Item, State } from './data';
import { findItems, type Hit, lookAt, yearInText } from './lookup';
import { MAX_TEXT, MAX_YEAR, MIN_YEAR, tool } from './model';
import { ItemDetail, StateBadge, toneClass } from './parts';
import { listText, lookLine, S } from './strings';

/** 要改的排前面 */
const ORDER: readonly State[] = ['none', 'gone', 'rare', 'unknown', 'seen', 'common'];

export function TextView() {
  const text = tool.use((d) => d.text);
  const place = tool.use((d) => d.place);
  const year = tool.use((d) => d.year);
  const [open, setOpen] = useState('');
  const hits = useMemo(() => findItems(text), [text]);
  const said = useMemo(() => yearInText(text), [text]);

  const lines = useMemo(() => {
    let at = 0;
    let i = 0;
    return text.split('\n').map((line) => {
      const end = at + line.length;
      const content: ReactNode[] = [];
      let from = at;
      for (let h: Hit | undefined = hits[i]; h && h.start < end; h = hits[++i]) {
        content.push(
          text.slice(from, h.start),
          <span
            key={h.start}
            className={cn('rounded-sm', toneClass(lookAt(h.item, place, year).state))}
          >
            {text.slice(h.start, h.end)}
          </span>,
        );
        from = h.end;
      }
      content.push(text.slice(from, end));
      at = end + 1;
      return { content: line ? content : '' };
    });
  }, [text, hits, place, year]);

  const rows = useMemo(() => {
    const times = new Map<Item, number>();
    for (const h of hits) times.set(h.item, (times.get(h.item) ?? 0) + 1);
    return [...times]
      .map(([item, n]) => ({ item, n, look: lookAt(item, place, year) }))
      .sort((a, b) => ORDER.indexOf(a.look.state) - ORDER.indexOf(b.look.state));
  }, [hits, place, year]);
  const bad = rows.some((r) => r.look.state === 'none');

  return (
    <>
      <HighlightTextArea
        aria-label={S.text.label}
        placeholder={S.text.placeholder}
        value={text}
        maxLength={MAX_TEXT}
        lines={lines}
        onFocus={tool.gesture.begin}
        onBlur={tool.gesture.commit}
        onChange={(e) => {
          const { value } = e.target;
          tool.edit((d) => {
            d.text = value;
          });
        }}
        className="h-64 rounded-md border border-border bg-surface focus-within:border-accent lg:h-80"
        textClassName="font-ui text-base leading-relaxed p-3"
      />
      {said && said.year !== year && said.year >= MIN_YEAR && said.year <= MAX_YEAR ? (
        <Notice
          action={
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.year = said.year;
                })
              }
            >
              {S.goYear(said.year)}
            </Button>
          }
        >
          {S.text.yearHint(said.as)}
        </Notice>
      ) : null}
      {rows.length ? (
        <section aria-label={S.text.found(rows.length)} className="flex flex-col gap-2">
          <h3 className="m-0 text-base font-bold">{S.text.found(rows.length)}</h3>
          {bad ? null : <Notice tone="success">{S.text.ok}</Notice>}
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {rows.map(({ item, n, look }) => (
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
          <p className="m-0 text-sm text-muted">{S.text.limit}</p>
          <TextOutputPanel
            title={S.text.copyTitle}
            text={listText(
              rows.map((r) => r.item),
              place,
              year,
            )}
          />
        </section>
      ) : (
        <p className="m-0 text-muted">{text.trim() ? S.text.none : S.text.empty}</p>
      )}
    </>
  );
}
