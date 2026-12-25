/** 全文搜尋與取代、同一個詞的不同寫法 */
import { Replace, Search } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Dialog,
  Field,
  Notice,
  SECTION_TITLE_CLASS,
  Tabs,
  TextArea,
  TextInput,
} from '@/ui';
import { EraCheckPanel } from '@/ui/EraCheck';
import { reveal, setFind } from './editor';
import type { Doc, Docs, Page } from './model';
import {
  findAll,
  findVariants,
  formFinder,
  type Hit,
  indexesOf,
  replaceInDoc,
  replaceText,
} from './search';
import { usePrefs } from './send';
import { editWork, openPage, setDoc, touch, useDesk, useWork, workNow } from './store';
import { docText } from './text';

/** 全部換掉；傳回換了幾個與還原的方法。group：統一寫法時同一組的寫法，只換和清單上算的一樣的 */
export function replaceAll(
  query: string,
  to: string,
  group?: readonly string[],
): { count: number; undo: () => void } {
  const { docs, stamp } = useDesk.getState();
  const before = workNow();
  const find = group ? formFinder(group) : indexesOf;
  let count = 0;
  const changed: [string, Doc][] = [];
  for (const p of before.pages) {
    const doc = docs[p.id];
    const r = doc ? replaceInDoc(doc, query, to, find) : null;
    if (!r) continue;
    count += r.count;
    changed.push([p.id, r.doc]);
  }
  for (const [id, doc] of changed) setDoc(id, doc, true);
  const titles = before.pages.map((p) => replaceText(p.title, query, to, find));
  const inTitles = titles.reduce((n, t) => n + t.count, 0);
  if (inTitles)
    editWork((d) => {
      d.pages.forEach((p, i) => {
        p.title = titles[i].text;
      });
    });
  const id = useDesk.getState().id;
  return {
    count: count + inTitles,
    undo: () => {
      if (useDesk.getState().id !== id) return;
      if (inTitles) useWork.temporal.getState().undo();
      const now = useDesk.getState();
      const next = { ...now.stamp };
      for (const [page] of changed) next[page] = (next[page] ?? stamp[page] ?? 0) + 1;
      useDesk.setState({
        docs: { ...now.docs, ...Object.fromEntries(changed.map(([p]) => [p, docs[p]])) },
        stamp: next,
      });
      touch();
    },
  };
}

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setFind('');
          onClose();
        }
      }}
      title="搜尋"
      placement="right"
      size="sm"
    >
      <Tabs
        aria-label="搜尋的方式"
        items={[
          { value: 'find', label: '找字與取代', content: <Find onClose={onClose} /> },
          { value: 'variants', label: '寫法不一致', content: <Variants /> },
          { value: 'era', label: '檢查年代', content: <Era /> },
        ]}
      />
    </Dialog>
  );
}

/** 結果寫在對話框裡：對話框開著時，外面的通知按不到 */
function useReplace() {
  const [done, setDone] = useState<{ text: string; undo?: () => void } | null>(null);
  /** 好幾個詞換成同一個時，一起復原 */
  const replace = (queries: readonly string[], to: string, group?: readonly string[]) => {
    const results = queries.map((q) => replaceAll(q, to, group));
    const count = results.reduce((n, r) => n + r.count, 0);
    const names = queries.map((q) => `「${q}」`).join('、');
    setDone(
      count
        ? {
            text: `換掉了 ${count} 個${names}`,
            undo: () => {
              for (const r of [...results].reverse()) r.undo();
            },
          }
        : { text: `沒有${names}可以換` },
    );
  };
  const note = done ? (
    <Notice
      tone={done.undo ? 'success' : 'info'}
      action={
        done.undo ? (
          <Button
            size="sm"
            onClick={() => {
              done.undo?.();
              setDone(null);
            }}
          >
            復原取代
          </Button>
        ) : undefined
      }
    >
      {done.text}
    </Notice>
  ) : null;
  return { replace, note };
}

function Find({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [to, setTo] = useState('');
  const host = useDesk((s) => s.host);
  const docs = useDesk((s) => s.docs);
  const pages = useWork((s) => s.data.pages);
  const q = useDeferredValue(query);
  const { hits, more } = useMemo(() => findAll(pages, docs, q), [pages, docs, q]);
  const { replace, note } = useReplace();
  useEffect(() => setFind(q), [q]);
  const go = (h: Hit) => {
    openPage(h.page);
    onClose();
    const at = h.from;
    /* 等這一頁換好、對話框關掉再捲過去 */
    if (at !== null)
      setTimeout(() => {
        reveal(at, q.length);
        setFind('');
      }, 120);
  };
  const groups = new Map<string, Hit[]>();
  for (const h of hits) groups.set(h.page, [...(groups.get(h.page) ?? []), h]);
  return (
    <div className="flex flex-col gap-3">
      <Field label="找什麼">
        <TextInput
          autoFocus
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </Field>
      {host ? null : (
        <Field label="換成">
          <div className="flex gap-2">
            <TextInput value={to} onChange={(e) => setTo(e.target.value)} />
            <Button icon={<Replace />} disabled={!hits.length} onClick={() => replace([query], to)}>
              全部取代
            </Button>
          </div>
        </Field>
      )}
      {note}
      <p role="status" className="text-xs text-muted">
        {q ? (hits.length ? `找到 ${hits.length}${more ? ' 個以上' : ' 個'}` : '沒有找到') : ''}
      </p>
      {[...groups].map(([page, list]) => (
        <section key={page}>
          <h3 className={SECTION_TITLE_CLASS}>
            {pages.find((p) => p.id === page)?.title || '（沒有標題）'}
          </h3>
          <ul>
            {list.map((h, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 結果照位置排，沒有自己的 id
              <li key={i}>
                <button
                  type="button"
                  className="w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-surface-3 focus-visible:focus-ring"
                  onClick={() => go(h)}
                >
                  {h.around[0]}
                  <mark className="rounded-sm bg-warning text-warning-contrast">{h.around[1]}</mark>
                  {h.around[2]}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

const allText = (pages: readonly Page[], docs: Docs) =>
  pages.map((p) => `${p.title}\n${docText(docs[p.id])}`).join('\n');

function Era() {
  const docs = useDesk((s) => s.docs);
  const pages = useWork((s) => s.data.pages);
  const text = useMemo(() => allText(pages, docs), [pages, docs]);
  return <EraCheckPanel text={text} />;
}

function Variants() {
  const docs = useDesk((s) => s.docs);
  const host = useDesk((s) => s.host);
  const pages = useWork((s) => s.data.pages);
  const custom = usePrefs((s) => s.data.variants);
  const own = useDeferredValue(custom);
  const list = useMemo(() => {
    return findVariants(allText(pages, docs), own);
  }, [pages, docs, own]);
  const { replace, note } = useReplace();
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">同一個詞寫成兩種時列在這裡。按一種寫法，其他的就換成它。</p>
      {note}
      {list.length ? (
        <ul className="flex flex-col gap-2">
          {list.map((v) => (
            <li key={v.forms.map((f) => f.text).join()} className="flex flex-wrap gap-2">
              {v.forms.map((f) => (
                <Button
                  key={f.text}
                  size="sm"
                  disabled={host}
                  icon={<Search />}
                  onClick={() =>
                    replace(
                      v.forms.map((o) => o.text).filter((t) => t !== f.text),
                      f.text,
                      v.forms.map((o) => o.text),
                    )
                  }
                >
                  {`都用「${f.text}」（現在 ${f.count} 個）`}
                </Button>
              ))}
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className="text-sm">
          沒有找到寫法不一致的詞。
        </p>
      )}
      <Field label="自己加的詞" hint="一行一組，用空格分開，例如「何敏 何小姐 車掌」。">
        <TextArea
          rows={4}
          value={custom}
          maxLength={5000}
          onChange={(e) => usePrefs.getState().patch({ variants: e.target.value })}
        />
      </Field>
    </div>
  );
}
