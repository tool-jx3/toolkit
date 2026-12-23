/** 加書：查有沒有買過、一本一本加、掃條碼、一整套、貼上清單 */
import { BookPlus, Heart, ScanBarcode } from 'lucide-react';
import { useId, useMemo, useRef, useState } from 'react';
import { decodeText } from '@/core/files';
import {
  Button,
  Chips,
  Field,
  FileDrop,
  Notice,
  NumberInput,
  Section,
  Segmented,
  Select,
  TextArea,
  TextInput,
  useToast,
} from '@/ui';
import { type AddResult, addNew, addOne, presets, useView } from './actions';
import { newOnes, readBooks } from './csv';
import {
  type Book,
  duplicatesOf,
  FORM_LABEL,
  FORMS,
  KIND_LABEL,
  KINDS,
  keyOf,
  LIMITS,
  looksLikeIsbn,
  MAX_BOOKS,
  MAX_VOLUME,
  matches,
  nameOf,
  newBook,
  PLACES,
  placeText,
  readIsbn,
  seriesBooks,
  tool,
  used,
} from './model';
import { ScanDialog } from './ScanDialog';

const HOW = {
  title: '',
  found: '',
  unknown: '查不到書名，先記下 ISBN。',
  offline: '連不上 Open Library，先記下 ISBN。',
} as const;
const FULL = `書架放滿了，最多 ${MAX_BOOKS} 本。`;

const where = (b: Book) =>
  b.wish
    ? '在想買清單'
    : [placeText(b), b.lentTo.trim() && `借給${b.lentTo.trim()}`].filter(Boolean).join('，') ||
      '書架上有';

function QuickAdd({ onPick }: { onPick: (id: string) => void }) {
  const books = tool.use((d) => d.books);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [scan, setScan] = useState(false);
  const [done, setDone] = useState<AddResult | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const scanButton = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const t = text.trim();
  const isbn = readIsbn(t);
  const like = useMemo(() => {
    if (keyOf(t).length < 2) return [];
    return books.filter((b) => matches(b, t));
  }, [books, t]);
  const same = useMemo(() => {
    if (!t) return null;
    return duplicatesOf(books, newBook(isbn ? { isbn } : { title: t }))[0] ?? null;
  }, [books, t, isbn]);
  const typo = !isbn && looksLikeIsbn(t);
  const add = async (wish: boolean, force = false) => {
    if (!t || busy || typo) return;
    setBusy(true);
    try {
      const r = await addOne(t, wish, force);
      setDone(r);
      if (r.kind === 'added') {
        setText('');
        input.current?.focus();
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <Section title="買過了嗎" persistKey="book-shelf:quick">
      <form
        className="flex min-w-0 flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void add(false);
        }}
      >
        <Field
          label="書名或 ISBN"
          error={typo ? '這組 ISBN 的數字不對，檢查有沒有打錯。' : undefined}
        >
          <TextInput
            ref={input}
            value={text}
            maxLength={LIMITS.title}
            autoComplete="off"
            aria-controls={listId}
            data-testid="shelf-quick"
            onChange={(e) => {
              setText(e.target.value);
              setDone(null);
            }}
          />
        </Field>
        <div id={listId} aria-live="polite" className="flex min-w-0 flex-col gap-1.5 empty:hidden">
          {t && !typo ? (
            <p className="m-0 text-muted text-sm" data-testid="shelf-like">
              {like.length
                ? `書架上有 ${like.length} 本像的：`
                : keyOf(t).length > 1
                  ? '書架上沒有。'
                  : ''}
            </p>
          ) : null}
          {like.slice(0, 5).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onPick(b.id)}
              className="focus-visible:focus-ring flex min-w-0 cursor-pointer flex-col items-start rounded-md border border-border bg-surface-2 px-3 py-1.5 text-left hover:bg-surface-3"
            >
              <strong className="max-w-full truncate text-sm">{nameOf(b)}</strong>
              <span className="text-muted text-xs">{where(b)}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            variant="primary"
            icon={<BookPlus />}
            loading={busy}
            disabled={!t || typo || busy || !!same}
          >
            加到書架
          </Button>
          <Button
            icon={<Heart />}
            disabled={!t || typo || busy || !!same}
            onClick={() => void add(true)}
          >
            加到想買
          </Button>
          <Button ref={scanButton} icon={<ScanBarcode />} onClick={() => setScan(true)}>
            掃條碼
          </Button>
        </div>
        {same ? (
          <Notice
            tone="warning"
            action={
              <Button size="sm" disabled={busy} onClick={() => void add(false, true)}>
                還是加一本
              </Button>
            }
          >
            《{nameOf(same)}》{same.wish ? '已經在想買清單。' : '已經有了。'}
          </Notice>
        ) : null}
        {done?.kind === 'added' ? (
          <Notice
            tone="success"
            action={
              <Button size="sm" onClick={() => onPick(done.book.id)}>
                改內容
              </Button>
            }
          >
            加了《{nameOf(done.book)}》。{HOW[done.how]}
          </Notice>
        ) : done?.kind === 'full' ? (
          <Notice tone="danger">{FULL}</Notice>
        ) : null}
      </form>
      <ScanDialog open={scan} onOpenChange={setScan} returnFocus={scanButton.current} />
    </Section>
  );
}

function Defaults() {
  const v = useView((s) => s.data);
  const patch = useView((s) => s.patch);
  const books = tool.use((d) => d.books);
  const systems = useMemo(() => used(books.map((b) => b.system)).slice(0, 8), [books]);
  const places = useMemo(
    () =>
      [...new Set([...used(books.flatMap((b) => b.copies.map((c) => c.place))), ...PLACES])].slice(
        0,
        10,
      ),
    [books],
  );
  return (
    <Section
      title="新加的書先填好"
      description="同一批書的系統、買的地方一樣時，先填在這裡。"
      persistKey="book-shelf:defaults"
      defaultOpen={false}
      summary={[v.system.trim(), v.place.trim()].filter(Boolean).join('、') || KIND_LABEL[v.kind]}
    >
      <Field label="系統">
        <TextInput
          value={v.system}
          maxLength={LIMITS.system}
          placeholder="CoC 7 版、D&D 5e…"
          onChange={(e) => patch({ system: e.target.value })}
        />
      </Field>
      {systems.length ? (
        <Chips
          aria-label="用過的系統"
          items={systems}
          value={v.system}
          onPick={(s) => patch({ system: s === v.system ? '' : s })}
        />
      ) : null}
      <Field label="類型">
        <Select
          value={v.kind}
          onValueChange={(kind) => patch({ kind })}
          options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
        />
      </Field>
      <Field label="買在哪裡">
        <TextInput
          value={v.place}
          maxLength={LIMITS.place}
          onChange={(e) => patch({ place: e.target.value })}
        />
      </Field>
      <Chips
        aria-label="常見的地方"
        items={places}
        value={v.place}
        onPick={(s) => patch({ place: s === v.place ? '' : s })}
      />
      <Field label="形式">
        <Segmented
          value={v.form}
          onValueChange={(form) => patch({ form })}
          options={FORMS.map((f) => ({ value: f, label: FORM_LABEL[f] }))}
          fullWidth
        />
      </Field>
    </Section>
  );
}

function WholeSeries() {
  const books = tool.use((d) => d.books);
  const toast = useToast();
  const [name, setName] = useState('');
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(10);
  const list = useMemo(
    () => (keyOf(name) ? seriesBooks(books, name, from, to, {}) : []),
    [books, name, from, to],
  );
  const all = Math.abs(to - from) + 1;
  const add = (wish: boolean) => {
    const n = addNew(seriesBooks(tool.now().books, name, from, to, presets(wish)));
    toast(
      n
        ? { title: `加了 ${n} 集${wish ? '到想買清單' : ''}`, tone: 'success' }
        : { title: FULL, tone: 'danger' },
    );
  };
  return (
    <Section title="加一整套" persistKey="book-shelf:series" defaultOpen={false}>
      <Field
        label="系列名稱"
        hint={
          list.length && list.length < all
            ? `${all - list.length} 集已經記過了，會跳過。`
            : undefined
        }
      >
        <TextInput
          value={name}
          maxLength={LIMITS.series}
          onChange={(e) => setName(e.target.value)}
          data-testid="shelf-series-name"
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="從第幾集">
          <NumberInput value={from} min={0} max={MAX_VOLUME} onChange={setFrom} />
        </Field>
        <Field label="到第幾集">
          <NumberInput value={to} min={0} max={MAX_VOLUME} onChange={setTo} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button disabled={!list.length} onClick={() => add(false)}>
          {list.length ? `加 ${list.length} 集到書架` : '加到書架'}
        </Button>
        <Button disabled={!list.length} onClick={() => add(true)}>
          全部放進想買
        </Button>
      </div>
      {keyOf(name) && !list.length ? (
        <p className="m-0 text-muted text-sm">這幾集都記過了。</p>
      ) : null}
    </Section>
  );
}

function Paste() {
  const books = tool.use((d) => d.books);
  const toast = useToast();
  const [text, setText] = useState('');
  const read = useMemo(() => readBooks(text), [text]);
  const fresh = useMemo(() => newOnes(books, read.books), [books, read]);
  const add = (wish: boolean) => {
    const base = presets(wish);
    const n = addNew(
      read.books.map((b) =>
        /* 表格寫了的照表格；沒寫的、一行一本的用先填好的 */
        ({
          ...b,
          system: b.system || base.system || '',
          kind: read.table ? b.kind : (base.kind ?? b.kind),
          copies: b.copies.length ? b.copies : presets(wish).copies!,
          wish: wish || b.wish,
        }),
      ),
    );
    const over = fresh.length - n;
    toast({
      title: n ? `加了 ${n} 本` : FULL,
      description: over > 0 && n ? `${FULL}還有 ${over} 本沒放進來。` : undefined,
      tone: over > 0 ? 'warning' : 'success',
    });
    if (n) setText('');
  };
  const skip = read.books.length - fresh.length;
  return (
    <Section title="貼上清單" persistKey="book-shelf:paste" defaultOpen={false}>
      <Field
        label="一行一本，或整份表格"
        hint="表格第一行要有「書名」或「ISBN」；從 Excel、Google 試算表複製就可以。"
      >
        <TextArea
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          data-testid="shelf-paste"
        />
      </Field>
      <FileDrop
        compact
        paste="off"
        accept=".csv,.tsv,.txt"
        label="或放一個 CSV 檔"
        onFiles={async ([f]) => {
          if (f) setText(decodeText(new Uint8Array(await f.arrayBuffer())).text);
        }}
      />
      {text.trim() ? (
        <p className="m-0 text-sm" role="status" data-testid="shelf-paste-count">
          讀到 {read.books.length} 本{skip ? `，${skip} 本已經有了會跳過` : ''}
          {read.skipped ? `，${read.skipped} 行沒有書名` : ''}。
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button disabled={!fresh.length} onClick={() => add(false)}>
          {fresh.length ? `加 ${fresh.length} 本` : '加進來'}
        </Button>
        <Button disabled={!fresh.length} onClick={() => add(true)}>
          全部放進想買
        </Button>
      </div>
    </Section>
  );
}

export function AddTab({ onPick }: { onPick: (id: string) => void }) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <QuickAdd onPick={onPick} />
      <Defaults />
      <WholeSeries />
      <Paste />
    </div>
  );
}
