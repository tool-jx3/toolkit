/** 檢查文字：貼上大綱，照那一年的狀態上色，列出要改的 */
import { type ReactNode, useMemo } from 'react';
import { Button, cn, Notice, TextOutputPanel } from '@/ui';
import { HighlightTextArea } from '@/ui/HighlightTextArea';
import { Found, foundIn } from './Found';
import { findItems, type Hit, lookAt, yearInText } from './lookup';
import { MAX_TEXT, MAX_YEAR, MIN_YEAR, tool } from './model';
import { toneClass } from './parts';
import { listText, S } from './strings';

export function TextView() {
  const text = tool.use((d) => d.text);
  const place = tool.use((d) => d.place);
  const year = tool.use((d) => d.year);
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

  const rows = useMemo(() => foundIn(hits, place, year), [hits, place, year]);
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
          <Found rows={rows} place={place} year={year} />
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
