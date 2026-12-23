/** 一本書的內容 */
import { ExternalLink, PackageCheck, Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import {
  Button,
  buttonClass,
  Chips,
  Field,
  IconButton,
  Notice,
  Section,
  Segmented,
  TextInput,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { OptionalNumberInput } from '@/ui/OptionalNumberInput';
import { bought, setTotal } from './actions';
import { IsbnField } from './IsbnField';
import { libraryUrl } from './lookup';
import {
  type Book,
  duplicatesOf,
  FORM_LABEL,
  FORMS,
  KIND_LABEL,
  KINDS,
  keyOf,
  LIMITS,
  MAX_COPIES,
  MAX_VOLUME,
  nameOf,
  newBook,
  newCopy,
  PLACES,
  PRIORITIES,
  PRIORITY_LABEL,
  readIsbn,
  type ShelfDoc,
  STATUS_LABEL,
  STATUSES,
  tool,
  used,
} from './model';

const F = createDocFields(tool);
const BLANK = newBook();
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

export function BookTab({ id, onRemoved }: { id: string | null; onRemoved: () => void }) {
  const books = tool.use((d) => d.books);
  const totals = tool.use((d) => d.series);
  const b = books.find((x) => x.id === id);
  const systems = useMemo(() => used(books.map((x) => x.system)).slice(0, 8), [books]);
  const dups = useMemo(() => (b ? duplicatesOf(books, b) : []), [books, b]);
  if (!b) return <p className="m-0 text-muted text-sm">在右邊的清單點一本書，就能在這裡改。</p>;
  const edit = (fn: (x: Book) => void) =>
    tool.edit((d) => {
      const x = d.books.find((y) => y.id === id);
      if (x) fn(x);
    });
  const put = <K extends keyof Book>(k: K, v: Book[K]) =>
    edit((x) => {
      x[k] = v;
    });
  const on = <K extends keyof Book>(k: K) => ({
    get: (d: ShelfDoc) => (d.books.find((x) => x.id === id) ?? BLANK)[k],
    set: (d: ShelfDoc, v: Book[K]) => {
      const x = d.books.find((y) => y.id === id);
      if (x) x[k] = v;
    },
  });
  const total = totals.find((s) => keyOf(s.name) === keyOf(b.series))?.total ?? 0;
  const query = b.isbn || b.title.trim() || b.series.trim();
  return (
    <div className="flex min-w-0 flex-col gap-4" data-testid="shelf-book" key={b.id}>
      {dups.length ? (
        <Notice tone="warning">
          和《{nameOf(dups[0]!)}》重複了{dups[0]!.wish ? '，那本在想買清單' : ''}。
        </Notice>
      ) : null}
      <Section title="這本書" persistKey="book-shelf:book">
        <F.Text label="書名" maxLength={LIMITS.title} testId="shelf-title" {...on('title')} />
        <F.Text label="系統" maxLength={LIMITS.system} {...on('system')} />
        {systems.length ? (
          <Chips
            aria-label="用過的系統"
            items={systems}
            value={b.system}
            onPick={(s) => put('system', s === b.system ? '' : s)}
          />
        ) : null}
        <F.Pick
          label="類型"
          options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
          {...on('kind')}
        />
        <F.Pick
          label="讀了沒"
          options={STATUSES.map((k) => ({ value: k, label: STATUS_LABEL[k] }))}
          testId="shelf-status"
          {...on('status')}
        />
        <F.Text label="作者" maxLength={LIMITS.person} {...on('author')} />
        <F.Text label="出版社" maxLength={LIMITS.person} {...on('publisher')} />
        <IsbnField
          key={b.id}
          value={b.isbn}
          onChange={(isbn) => put('isbn', isbn)}
          onFound={(f) =>
            edit((x) => {
              x.title ||= f.title;
              x.author ||= f.author;
              x.publisher ||= f.publisher;
            })
          }
        />
        <F.Text label="備註" rows={3} maxLength={LIMITS.note} {...on('note')} />
      </Section>

      <Section title="系列" persistKey="book-shelf:book-series">
        <F.Text label="系列名稱" maxLength={LIMITS.series} {...on('series')} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="第幾集">
            <OptionalNumberInput
              value={b.volume}
              min={0}
              max={MAX_VOLUME}
              onChange={(v) => put('volume', v)}
            />
          </Field>
          <Field label="全部幾集">
            <OptionalNumberInput
              value={total || null}
              min={1}
              max={MAX_VOLUME}
              placeholder="不知道"
              disabled={!keyOf(b.series)}
              onChange={(v) => setTotal(b.series, v ?? 0)}
            />
          </Field>
        </div>
      </Section>

      <Section title={b.wish ? '想買' : '買在哪裡'} persistKey="book-shelf:book-copies">
        {b.wish ? (
          <>
            <Button variant="primary" icon={<PackageCheck />} onClick={() => bought(b.id)}>
              買到了
            </Button>
            <Field label="多想要">
              <Segmented
                value={String(b.priority)}
                onValueChange={(v) => put('priority', Number(v) as Book['priority'])}
                options={PRIORITIES.map((p) => ({ value: String(p), label: PRIORITY_LABEL[p] }))}
                fullWidth
              />
            </Field>
          </>
        ) : null}
        {b.copies.map((c, i) => (
          <div key={c.id} className="flex min-w-0 items-end gap-2">
            <F.Text
              label={b.wish ? '打算買在哪裡' : b.copies.length > 1 ? `第 ${i + 1} 個地方` : '地方'}
              maxLength={LIMITS.place}
              get={(d) =>
                d.books.find((x) => x.id === id)?.copies.find((y) => y.id === c.id)?.place ?? ''
              }
              set={(d, v) => {
                const x = d.books.find((y) => y.id === id)?.copies.find((y) => y.id === c.id);
                if (x) x.place = v;
              }}
            />
            <Segmented
              aria-label="形式"
              value={c.form}
              onValueChange={(form) =>
                edit((x) => {
                  const y = x.copies.find((z) => z.id === c.id);
                  if (y) y.form = form;
                })
              }
              options={FORMS.map((f) => ({ value: f, label: FORM_LABEL[f] }))}
            />
            <IconButton
              label="拿掉這個地方"
              icon={<Trash2 />}
              onClick={() =>
                put(
                  'copies',
                  b.copies.filter((y) => y.id !== c.id),
                )
              }
            />
          </div>
        ))}
        {b.copies.length < MAX_COPIES ? (
          <>
            <Chips
              aria-label="加一個地方"
              items={[...PLACES]}
              onPick={(p) =>
                edit((x) => void x.copies.push(newCopy(p, DIGITAL.has(p) ? 'digital' : 'paper')))
              }
            />
            <Button
              size="sm"
              icon={<Plus />}
              onClick={() => edit((x) => void x.copies.push(newCopy()))}
            >
              自己打
            </Button>
          </>
        ) : null}
        <F.Num label="價格" unit="元" min={0} max={9_999_999} {...on('price')} />
      </Section>

      {b.wish ? null : (
        <Section
          title="借出去"
          persistKey="book-shelf:book-lent"
          defaultOpen={false}
          summary={b.lentTo.trim() || '在自己手上'}
        >
          <F.Text
            label="借給誰"
            maxLength={LIMITS.lent}
            get={on('lentTo').get}
            set={(d, v) => {
              const x = d.books.find((y) => y.id === id);
              if (!x) return;
              x.lentTo = v;
              if (v.trim() && !x.lentOn) x.lentOn = today();
              if (!v) x.lentOn = '';
            }}
          />
          <Field label="哪一天借的">
            <TextInput
              type="date"
              value={b.lentOn}
              disabled={!b.lentTo.trim()}
              onChange={(e) => put('lentOn', e.target.value.slice(0, 10))}
            />
          </Field>
          <Button
            disabled={!b.lentTo.trim()}
            onClick={() =>
              edit((x) => {
                x.lentTo = '';
                x.lentOn = '';
              })
            }
          >
            還回來了
          </Button>
        </Section>
      )}

      <div className="flex flex-wrap gap-2">
        {query ? (
          <a
            className={buttonClass()}
            href={libraryUrl(readIsbn(b.isbn) ?? query)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink className="size-4" />
            查圖書館有沒有
          </a>
        ) : null}
        <Button
          variant="danger"
          icon={<Trash2 />}
          onClick={() => {
            tool.edit((d) => {
              d.books = d.books.filter((x) => x.id !== b.id);
            });
            onRemoved();
          }}
        >
          從書架拿掉
        </Button>
      </div>
    </div>
  );
}
const DIGITAL: ReadonlySet<string> = new Set([
  '讀墨',
  'Kobo',
  'BOOK☆WALKER',
  'DriveThruRPG',
  'BOOTH',
  'itch.io',
  'D&D Beyond',
]);
