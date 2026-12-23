/** 右邊：搜尋與篩選、清單（同系列收成一列）、缺集 */
import { ChevronDown, ChevronRight, ListFilter, Search } from 'lucide-react';
import { type ReactNode, useMemo, useState } from 'react';
import {
  Button,
  Checkbox,
  cn,
  Field,
  PRESSED_CLASS,
  Segmented,
  Select,
  TextInput,
  useToast,
} from '@/ui';
import { OptionalNumberInput } from '@/ui/OptionalNumberInput';
import { setTotal, useView, wishMissing } from './actions';
import {
  type Book,
  type Filter,
  FORM_LABEL,
  FORMS,
  KIND_LABEL,
  KINDS,
  keyOf,
  LIMITS,
  MAX_VOLUME,
  NO_FILTER,
  nameOf,
  PRIORITY_LABEL,
  placeText,
  ranges,
  SCOPES,
  type Scope,
  type SeriesGroup,
  SORTS,
  type Sort,
  STATUS_LABEL,
  STATUSES,
  tool,
  used,
} from './model';

const SCOPE_LABEL: Record<Scope, string> = {
  owned: '有的',
  wish: '想買',
  lent: '借出',
  twice: '買兩次',
  all: '全部',
};
const SORT_LABEL: Record<Sort, string> = {
  added: '新加的在前',
  title: '書名',
  system: '系統',
  status: '讀了沒',
  priority: '多想要',
};
const ANY = '\u0000';

export function Filters({ value, onChange }: { value: Filter; onChange: (f: Filter) => void }) {
  const books = tool.use((d) => d.books);
  const { sort, fold } = useView((s) => s.data);
  const patch = useView((s) => s.patch);
  const [open, setOpen] = useState(false);
  const set = (p: Partial<Filter>) => onChange({ ...value, ...p });
  const systems = useMemo(() => used(books.map((b) => b.system)), [books]);
  const places = useMemo(() => used(books.flatMap((b) => b.copies.map((c) => c.place))), [books]);
  const on = [
    value.kind !== 'any',
    value.status !== 'any',
    value.form !== 'any',
    !!value.system,
    !!value.place,
  ].filter(Boolean).length;
  const any = (label: string) => ({ value: ANY, label });
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="relative">
        <Search
          aria-hidden
          className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 size-4 text-muted"
        />
        <TextInput
          type="search"
          aria-label="找書"
          placeholder="找書名、作者、系統、買的地方、備註"
          value={value.query}
          maxLength={LIMITS.title}
          className="pl-8"
          onChange={(e) => set({ query: e.target.value })}
        />
      </div>
      <Segmented
        aria-label="看哪些"
        value={value.scope}
        onValueChange={(scope) => set({ scope })}
        options={SCOPES.map((s) => ({ value: s, label: SCOPE_LABEL[s] }))}
        columns={5}
        size="sm"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          icon={<ListFilter />}
          aria-expanded={open}
          pressedLook={open || on > 0}
          onClick={() => setOpen(!open)}
        >
          {on ? `篩選（${on}）` : '篩選'}
        </Button>
        <Select<Sort>
          aria-label="排序"
          value={sort}
          onValueChange={(v) => patch({ sort: v })}
          options={SORTS.map((s) => ({ value: s, label: SORT_LABEL[s] }))}
          size="sm"
          className="w-36"
        />
        <Checkbox
          checked={fold}
          onCheckedChange={(v) => patch({ fold: v })}
          label="同系列收成一列"
        />
      </div>
      {open ? (
        <div className="grid grid-cols-2 gap-2 rounded-md bg-surface-2 p-3 sm:grid-cols-3">
          <Field label="系統">
            <Select
              value={value.system || ANY}
              onValueChange={(v) => set({ system: v === ANY ? '' : v })}
              options={[any('全部'), ...systems.map((s) => ({ value: s, label: s }))]}
            />
          </Field>
          <Field label="類型">
            <Select<Filter['kind']>
              value={value.kind}
              onValueChange={(kind) => set({ kind })}
              options={[
                { value: 'any', label: '全部' },
                ...KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] })),
              ]}
            />
          </Field>
          <Field label="讀了沒">
            <Select<Filter['status']>
              value={value.status}
              onValueChange={(status) => set({ status })}
              options={[
                { value: 'any', label: '全部' },
                ...STATUSES.map((k) => ({ value: k, label: STATUS_LABEL[k] })),
              ]}
            />
          </Field>
          <Field label="形式">
            <Select<Filter['form']>
              value={value.form}
              onValueChange={(form) => set({ form })}
              options={[
                { value: 'any', label: '全部' },
                ...FORMS.map((k) => ({ value: k, label: FORM_LABEL[k] })),
              ]}
            />
          </Field>
          <Field label="買在哪裡">
            <Select
              value={value.place || ANY}
              onValueChange={(v) => set({ place: v === ANY ? '' : v })}
              options={[any('全部'), ...places.map((s) => ({ value: s, label: s }))]}
            />
          </Field>
          <div className="flex items-end">
            <Button
              size="sm"
              disabled={!on}
              onClick={() => onChange({ ...NO_FILTER, query: value.query, scope: value.scope })}
            >
              清掉篩選
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Tag({ children, tone }: { children: ReactNode; tone?: 'accent' | 'warning' }) {
  return (
    <span
      className={cn(
        'shrink-0 whitespace-nowrap rounded-sm px-1.5 py-px text-xs',
        tone === 'accent'
          ? 'bg-accent-soft text-accent'
          : tone === 'warning'
            ? 'bg-warning-soft text-warning'
            : 'bg-surface-3 text-muted',
      )}
    >
      {children}
    </span>
  );
}

export function BookRow({
  book: b,
  selected,
  onSelect,
  extra,
}: {
  book: Book;
  selected?: boolean;
  onSelect?: () => void;
  extra?: ReactNode;
}) {
  const meta = [
    b.system.trim(),
    b.author.trim(),
    placeText(b).replace(/沒寫地方（(..)）/g, '$1'),
    b.wish && b.price ? `${b.price.toLocaleString('en-US')} 元` : '',
  ].filter(Boolean);
  const body = (
    <>
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <strong className="min-w-0 text-sm [overflow-wrap:anywhere]">{nameOf(b)}</strong>
        <Tag>{KIND_LABEL[b.kind]}</Tag>
        {b.wish ? (
          <Tag tone="accent">{onSelect ? `想買・${PRIORITY_LABEL[b.priority]}` : '想買'}</Tag>
        ) : onSelect ? (
          <Tag>{STATUS_LABEL[b.status]}</Tag>
        ) : null}
        {b.lentTo.trim() && !b.wish ? (
          <Tag tone="warning">
            借給{b.lentTo.trim()}
            {b.lentOn ? `（${b.lentOn}）` : ''}
          </Tag>
        ) : null}
        {extra}
      </span>
      {meta.length ? (
        <span className="text-muted text-xs [overflow-wrap:anywhere]">{meta.join('・')}</span>
      ) : null}
    </>
  );
  const box =
    'flex w-full min-w-0 flex-col items-start gap-0.5 rounded-md border px-3 py-2 text-left';
  return onSelect ? (
    <button
      type="button"
      aria-pressed={!!selected}
      onClick={onSelect}
      className={cn(
        'focus-visible:focus-ring cursor-pointer',
        box,
        selected ? PRESSED_CLASS : 'border-border bg-surface hover:bg-surface-2',
      )}
    >
      {body}
    </button>
  ) : (
    <div className={cn(box, 'border-border bg-surface')}>{body}</div>
  );
}

const PAGE = 100;
export function BookList({
  books,
  groups,
  selected,
  onSelect,
}: {
  books: readonly Book[];
  /** 整個書架的系列（算缺集） */
  groups: readonly SeriesGroup[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const fold = useView((s) => s.data.fold);
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const [shown, setShown] = useState(PAGE);
  const rows = useMemo(() => {
    const out: { key: string; name: string; books: Book[] }[] = [];
    const at = new Map<string, { key: string; name: string; books: Book[] }>();
    for (const b of books) {
      const key = fold && b.volume !== null ? keyOf(b.series) : '';
      const g = key ? at.get(key) : undefined;
      if (g) g.books.push(b);
      else {
        const row = { key: key || b.id, name: b.series.trim(), books: [b] };
        if (key) at.set(key, row);
        out.push(row);
      }
    }
    return out;
  }, [books, fold]);
  const info = useMemo(() => new Map(groups.map((g) => [g.key, g])), [groups]);
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <ul
        aria-label="書"
        className="m-0 flex min-w-0 list-none flex-col gap-1.5 p-0"
        data-testid="shelf-list"
      >
        {rows.slice(0, shown).map((r) => {
          if (r.books.length < 2) {
            const b = r.books[0]!;
            return (
              <li key={b.id} className="min-w-0">
                <BookRow book={b} selected={b.id === selected} onSelect={() => onSelect(b.id)} />
              </li>
            );
          }
          const open = opened.has(r.key);
          const list = [...r.books].sort((a, b) => (a.volume ?? 0) - (b.volume ?? 0));
          const missing = info.get(r.key)?.missing ?? [];
          return (
            <li key={r.key} className="min-w-0 rounded-md border border-border bg-surface">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => {
                  const next = new Set(opened);
                  if (!next.delete(r.key)) next.add(r.key);
                  setOpened(next);
                }}
                className="focus-visible:focus-ring flex w-full min-w-0 cursor-pointer items-start gap-2 rounded-md px-3 py-2 text-left hover:bg-surface-2"
              >
                {open ? (
                  <ChevronDown aria-hidden className="mt-0.5 size-4 shrink-0" />
                ) : (
                  <ChevronRight aria-hidden className="mt-0.5 size-4 shrink-0" />
                )}
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <strong className="min-w-0 text-sm [overflow-wrap:anywhere]">{r.name}</strong>
                    <Tag>{list.length} 本</Tag>
                    {missing.length ? <Tag tone="warning">缺 {missing.length} 集</Tag> : null}
                  </span>
                  <span className="text-muted text-xs">
                    第 {ranges(list.map((b) => b.volume!))} 集
                  </span>
                </span>
              </button>
              {open ? (
                <ul className="m-0 flex list-none flex-col gap-1.5 p-2 pt-0">
                  {list.map((b) => (
                    <li key={b.id}>
                      <BookRow
                        book={b}
                        selected={b.id === selected}
                        onSelect={() => onSelect(b.id)}
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
      {rows.length > shown ? (
        <Button onClick={() => setShown(shown + PAGE)}>
          再列 {Math.min(PAGE, rows.length - shown)} 筆（還有 {rows.length - shown} 筆）
        </Button>
      ) : null}
    </div>
  );
}

export function SeriesList({ groups }: { groups: readonly SeriesGroup[] }) {
  const toast = useToast();
  const list = groups.filter((g) => g.owned.length + g.wished.length > 0);
  if (!list.length)
    return (
      <p className="m-0 text-muted text-sm">
        還沒有系列。書的「系列名稱」和「第幾集」填了就會列在這裡。
      </p>
    );
  return (
    <ul
      aria-label="系列"
      className="m-0 flex min-w-0 list-none flex-col gap-2 p-0"
      data-testid="shelf-series"
    >
      {list.map((g) => {
        const buy = g.missing.filter((v) => !g.wished.includes(v));
        return (
          <li
            key={g.key}
            className="flex min-w-0 flex-wrap items-end justify-between gap-3 rounded-md border border-border bg-surface px-3 py-2.5"
          >
            <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5 text-sm">
              <strong className="[overflow-wrap:anywhere]">{g.name}</strong>
              <span className="text-muted">
                {g.owned.length ? `有第 ${ranges(g.owned)} 集` : '一集都還沒有'}
                {g.wished.length ? `，想買第 ${ranges(g.wished)} 集` : ''}
              </span>
              <span className={g.missing.length ? 'text-warning' : 'text-success'}>
                {g.missing.length
                  ? `缺第 ${ranges(g.missing)} 集`
                  : g.total
                    ? '全部收齊了'
                    : '目前沒有缺'}
              </span>
            </div>
            <div className="flex items-end gap-2">
              <Field label="全部幾集" className="w-24">
                <OptionalNumberInput
                  aria-label={`${g.name}全部幾集`}
                  value={g.total || null}
                  min={1}
                  max={MAX_VOLUME}
                  placeholder="不知道"
                  onChange={(v) => setTotal(g.name, v ?? 0)}
                />
              </Field>
              <Button
                disabled={!buy.length}
                onClick={() => {
                  const n = wishMissing(g);
                  toast({ title: `${n} 集放進想買清單`, tone: 'success' });
                }}
              >
                缺的放進想買
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
