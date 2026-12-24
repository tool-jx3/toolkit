/** 左邊的用語清單：搜尋、分類、小圖。小圖是拍好的一張大圖，不會開很多個 3D 畫面。 */
import { GraduationCap, Star } from 'lucide-react';
import { Field, Select, TextInput } from '@/ui';
import { cn, PRESSED_CLASS } from '@/ui/cn';
import { type ModelDoc, tool } from './model';
import { LIST_ID } from './Preview';
import { findTerms } from './quiz';
import { type Filter, openTerm, patchView, useView } from './session';
import { CATS, TERMS, type Term } from './terms';
import sheet from './thumbs.webp?url';

export const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: `全部（${TERMS.length}）` },
  ...CATS.map((c) => ({
    value: c.id as Filter,
    label: `${c.name}（${TERMS.filter((t) => t.cat === c.id).length}）`,
  })),
  { value: 'star', label: '收藏的' },
  { value: 'new', label: '還沒學會的' },
];
export const inFilter = (f: Filter, d: Pick<ModelDoc, 'stars' | 'learned'>): Term[] =>
  TERMS.filter((t) =>
    f === 'all'
      ? true
      : f === 'star'
        ? d.stars.includes(t.id)
        : f === 'new'
          ? !d.learned.includes(t.id)
          : t.cat === f,
  );

/** 拍好的大圖一排幾張（和 scripts/modeling-terms-thumbs.mjs 一樣） */
export const COLS = 10;
const ROWS = Math.ceil(TERMS.length / COLS);
export function Thumb({ term, className }: { term: Term; className?: string }) {
  const i = TERMS.indexOf(term);
  return (
    <span
      aria-hidden
      className={cn('block aspect-[16/11] bg-surface-3', className)}
      style={{
        backgroundImage: `url(${sheet})`,
        backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
        backgroundPosition: `${((i % COLS) / (COLS - 1)) * 100}% ${(Math.floor(i / COLS) / (ROWS - 1)) * 100}%`,
      }}
    />
  );
}

export function TermList() {
  const { query, filter, term } = useView((s) => s.data);
  const stars = tool.use((d) => d.stars);
  const learned = tool.use((d) => d.learned);
  const asked = query.trim();
  const list = asked ? findTerms(asked) : inFilter(filter, { stars, learned });
  return (
    <div id={LIST_ID} className="flex min-w-0 scroll-mt-20 flex-col gap-3">
      <Field label="搜尋">
        <TextInput
          type="search"
          value={query}
          placeholder="倒角、bevel、把邊磨圓…"
          onChange={(e) => patchView({ query: e.target.value })}
        />
      </Field>
      <Field label="分類" hint={asked ? '搜尋時找全部的分類。' : undefined}>
        <Select
          value={filter}
          disabled={!!asked}
          onValueChange={(f) => patchView({ filter: f })}
          options={FILTERS}
        />
      </Field>
      <p className="m-0 text-xs text-muted" aria-live="polite">
        {list.length
          ? `${list.length} 個用語`
          : asked
            ? '找不到。換個說法，或打英文試試。'
            : filter === 'star'
              ? '還沒有收藏。按名字右邊的星星就會放進來。'
              : '全部都學會了。'}
      </p>
      <ul
        className="m-0 grid list-none grid-cols-2 gap-2 p-0"
        aria-label="用語"
        data-testid="term-list"
      >
        {list.map((t) => (
          <li key={t.id} className="min-w-0">
            <button
              type="button"
              aria-pressed={t.id === term}
              onClick={() => {
                openTerm(t.id);
                /* 手機：示範在清單的上面 */
                if (window.innerWidth < 1024)
                  document
                    .querySelector('[data-testid="term-title"]')
                    ?.scrollIntoView({ block: 'center' });
              }}
              className={cn(
                'flex w-full min-w-0 flex-col overflow-hidden rounded-md border border-border bg-surface text-left hover:border-border-strong',
                PRESSED_CLASS,
              )}
            >
              <Thumb term={t} className="w-full" />
              <span className="flex min-w-0 items-start gap-1 px-2 py-1.5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{t.zh}</span>
                  <span className="block truncate text-xs text-muted">{t.en}</span>
                </span>
                {stars.includes(t.id) && (
                  <Star
                    aria-label="已收藏"
                    className="mt-0.5 size-3.5 shrink-0 fill-current text-accent"
                  />
                )}
                {learned.includes(t.id) && (
                  <GraduationCap
                    aria-label="學會了"
                    className="mt-0.5 size-3.5 shrink-0 text-success"
                  />
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
