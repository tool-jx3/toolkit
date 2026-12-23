/** 檢查：印刷前要看的地方，和一行一行的排版問題 */
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Button, Checkbox, Field, IconButton, IssueList, Section, StatGrid, Toggle } from '@/ui';
import { useVirtualRows } from '@/ui/useVirtualRows';
import type { Mark } from './book';
import { MARK_LABEL, printIssues } from './check';
import { paperOf, useBookView } from './model';
import { useBookCtx } from './useBook';

type Kind = Mark['kind'];
const KINDS: readonly Kind[] = ['tag', 'value', 'image', 'head', 'small', 'tail', 'loose'];
const ROW = 52;

export function CheckTab() {
  const { book, setPage, toSource } = useBookCtx();
  const marksOn = useBookView((s) => s.data.marks);
  const patch = useBookView((s) => s.patch);
  const [off, setOff] = useState<ReadonlySet<Kind>>(new Set(['tail']));
  const [at, setAt] = useState(-1);
  const list = useRef<HTMLDivElement>(null);
  const issues = useMemo(() => printIssues(book), [book]);
  const counts = useMemo(() => {
    const m = new Map<Kind, number>();
    for (const x of book.marks) m.set(x.kind, (m.get(x.kind) ?? 0) + 1);
    return m;
  }, [book.marks]);
  const marks = useMemo(() => book.marks.filter((m) => !off.has(m.kind)), [book.marks, off]);
  const rows = useVirtualRows({
    count: marks.length,
    scrollRef: list,
    rowHeight: ROW,
    minCount: 60,
  });
  const now = Math.min(at, marks.length - 1);
  const go = (i: number, scroll = true) => {
    const m = marks[i];
    if (!m) return;
    setAt(i);
    setPage(m.page);
    if (scroll) rows.scrollToIndex(i);
  };
  const paper = paperOf(book.doc.page);
  const inner = book.pages.filter((p) => p.side !== null).length;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title="印之前" fixed>
        <StatGrid
          aria-label="書的規格"
          columns={2}
          items={[
            { label: '內頁', value: inner, unit: '頁' },
            { label: '大小', value: `${paper.w} × ${paper.h}`, unit: 'mm' },
          ]}
        />
        <IssueList aria-label="印刷前的檢查" items={issues} empty="沒有要注意的地方。" />
      </Section>
      <Section title="排版" fixed>
        <div className="flex min-w-0 flex-col gap-1">
          {KINDS.filter((k) => counts.get(k)).map((k) => (
            <Checkbox
              key={k}
              label={`${MARK_LABEL[k]}（${counts.get(k)}）`}
              checked={!off.has(k)}
              onCheckedChange={(v) => {
                const next = new Set(off);
                if (v) next.delete(k);
                else next.add(k);
                setOff(next);
                setAt(-1);
              }}
            />
          ))}
        </div>
        <Field label="在預覽上標出來" layout="inline">
          <Toggle checked={marksOn} onCheckedChange={(v) => patch({ marks: v })} />
        </Field>
        {marks.length ? (
          <>
            <div className="flex items-center gap-1">
              <IconButton label="第一個" icon={<ChevronsLeft />} onClick={() => go(0)} />
              <IconButton
                label="上一個"
                icon={<ChevronLeft />}
                disabled={now === 0}
                onClick={() => go(now < 0 ? marks.length - 1 : now - 1)}
              />
              <span className="min-w-16 text-center text-sm tabular-nums" role="status">
                {now < 0 ? `${marks.length} 處` : `${now + 1} / ${marks.length}`}
              </span>
              <IconButton
                label="下一個"
                icon={<ChevronRight />}
                disabled={now === marks.length - 1}
                onClick={() => go(now + 1)}
              />
              <IconButton
                label="最後一個"
                icon={<ChevronsRight />}
                onClick={() => go(marks.length - 1)}
              />
              <Button
                size="sm"
                className="ml-auto"
                disabled={now < 0}
                onClick={() =>
                  toSource({
                    chapter: marks[now].chapter,
                    start: marks[now].src,
                    end: marks[now].end,
                  })
                }
              >
                改這裡
              </Button>
            </div>
            <div
              ref={list}
              className="max-h-96 min-w-0 overflow-y-auto rounded-md border border-border"
              data-testid="mark-list"
            >
              <div style={{ height: rows.padTop }} />
              {marks.slice(rows.start, rows.end).map((m, k) => {
                const i = rows.start + k;
                return (
                  <button
                    // biome-ignore lint/suspicious/noArrayIndexKey: 順序就是身分
                    key={i}
                    type="button"
                    aria-current={i === now || undefined}
                    onClick={() => go(i, false)}
                    className="flex h-[52px] w-full min-w-0 cursor-pointer flex-col justify-center border-0 border-border border-b bg-transparent px-3 text-left text-fg text-sm hover:bg-surface-2 aria-[current]:bg-accent-soft"
                  >
                    <span className="w-full truncate">{m.text || '（空的）'}</span>
                    <span className="text-muted text-xs">
                      第 {m.page + 1} 張・{MARK_LABEL[m.kind]}
                    </span>
                  </button>
                );
              })}
              <div style={{ height: rows.padBottom }} />
            </div>
          </>
        ) : (
          <p className="m-0 text-muted text-sm">
            {book.marks.length ? '勾選上面的項目就會列出來。' : '沒有排版的問題。'}
          </p>
        )}
      </Section>
    </div>
  );
}
