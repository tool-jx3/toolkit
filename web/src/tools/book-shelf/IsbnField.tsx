/** ISBN 欄：打完檢查數字，可以查書名補空的欄位 */
import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, Field, TextInput, useToast } from '@/ui';
import { type FoundBook, lookupIsbn } from './lookup';
import { readIsbn } from './model';

export function IsbnField({
  value,
  onChange,
  onFound,
}: {
  value: string;
  onChange: (isbn: string) => void;
  onFound: (found: FoundBook) => void;
}) {
  const toast = useToast();
  const [text, setText] = useState(value);
  const [busy, setBusy] = useState(false);
  /* 復原、重做時跟著變 */
  useEffect(() => setText(value), [value]);
  const isbn = readIsbn(text);
  const bad = !!text.trim() && !isbn;
  const look = async () => {
    if (!isbn) return;
    setBusy(true);
    try {
      const f = await lookupIsbn(isbn);
      if (f) onFound(f);
      toast(
        f
          ? { title: `查到《${f.title}》`, description: '只補空的欄位。', tone: 'success' }
          : { title: '查不到這本', description: '中文、日文書常常查不到。', tone: 'warning' },
      );
    } catch {
      toast({ title: '連不上 Open Library，等一下再試', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex min-w-0 items-end gap-2">
      <Field label="ISBN" className="min-w-0 flex-1" error={bad ? '數字不對，還沒存。' : undefined}>
        <TextInput
          value={text}
          maxLength={24}
          inputMode="numeric"
          onChange={(e) => {
            const t = e.target.value;
            setText(t);
            const next = t.trim() ? readIsbn(t) : '';
            if (next !== null && next !== value) onChange(next);
          }}
          onBlur={() => {
            if (isbn) setText(isbn);
          }}
        />
      </Field>
      <Button icon={<Search />} loading={busy} disabled={!isbn || busy} onClick={() => void look()}>
        查書名
      </Button>
    </div>
  );
}
