/** 原稿：書名、讀檔、搜尋、一章一章的內文 */
import {
  BookText,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  ChevronUp,
  FileInput,
  Plus,
} from 'lucide-react';
import { type RefObject, useDeferredValue, useMemo, useState } from 'react';
import { pickFiles } from '@/core/files';
import {
  Button,
  Field,
  IconButton,
  Section,
  SortableList,
  StatGrid,
  TextInput,
  useConfirm,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import type { HighlightTextAreaHandle } from '@/ui/HighlightTextArea';
import { ChapterCard } from './Chapter';
import { CHAPTERS_MAX, newChapter, tool } from './model';
import { sampleDoc } from './sample';
import { type Jump, useBookCtx } from './useBook';

const F = createDocFields(tool);
export const TEXT_ACCEPT = '.txt,.md,.markdown,.json,text/plain,text/markdown,application/json';
const FOUND_MAX = 5000;

function Search() {
  const chapters = tool.use((d) => d.chapters);
  const { toSource, toPage } = useBookCtx();
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(-1);
  const later = useDeferredValue(query);
  const found = useMemo(() => {
    const out: Jump[] = [];
    const q = later.toLowerCase();
    if (!q) return out;
    chapters.forEach((c, chapter) => {
      const body = c.body.toLowerCase();
      for (
        let i = body.indexOf(q);
        i >= 0 && out.length < FOUND_MAX;
        i = body.indexOf(q, i + q.length)
      )
        out.push({ chapter, start: i, end: i + q.length });
    });
    return out;
  }, [chapters, later]);
  const go = (step: number) => {
    if (!found.length) return;
    const n =
      at < 0 ? (step > 0 ? 0 : found.length - 1) : (at + step + found.length) % found.length;
    setAt(n);
    toPage(found[n].chapter, found[n].start);
    toSource(found[n]);
  };
  return (
    <Field label="搜尋全部的章">
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        <TextInput
          type="search"
          aria-label="搜尋全部的章"
          className="min-w-24 flex-1"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setAt(-1);
          }}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
            e.preventDefault();
            go(e.shiftKey ? -1 : 1);
          }}
        />
        <span className="text-muted text-sm tabular-nums" role="status" data-testid="search-count">
          {later
            ? found.length
              ? `${at >= 0 ? `${at + 1} / ` : ''}${found.length} 處`
              : '沒有'
            : ''}
        </span>
        <IconButton
          label="上一處"
          icon={<ChevronUp />}
          disabled={!found.length}
          onClick={() => go(-1)}
        />
        <IconButton
          label="下一處"
          icon={<ChevronDown />}
          disabled={!found.length}
          onClick={() => go(1)}
        />
      </div>
    </Field>
  );
}

export function ManuscriptTab({
  opened,
  setOpened,
  areas,
  onFiles,
}: {
  opened: ReadonlySet<string>;
  setOpened: (ids: ReadonlySet<string>) => void;
  areas: RefObject<Map<string, HighlightTextAreaHandle>>;
  onFiles: (files: File[]) => Promise<void>;
}) {
  const chapters = tool.use((d) => d.chapters);
  const { book, toPage } = useBookCtx();
  const confirm = useConfirm();
  const empty = chapters.every((c) => !c.body.trim() && !c.title.trim());
  const open = (id: string, on: boolean) => {
    const next = new Set(opened);
    if (on) next.add(id);
    else next.delete(id);
    setOpened(next);
  };
  const add = () => {
    const c = newChapter();
    tool.edit((d) => {
      d.chapters.push(c);
    });
    open(c.id, true);
  };
  const remove = async (id: string) => {
    const c = chapters.find((x) => x.id === id);
    if (!c) return;
    if (
      c.body.trim() &&
      !(await confirm({
        title: `刪掉「${c.title.trim() || '這一章'}」？`,
        confirmLabel: '刪除',
        danger: true,
      }))
    )
      return;
    tool.edit((d) => {
      d.chapters = d.chapters.filter((x) => x.id !== id);
      if (!d.chapters.length) d.chapters = [newChapter()];
    });
  };
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title="書" fixed>
        <F.Text
          label="書名"
          rows={2}
          maxLength={300}
          {...F.on('title')}
          hint="可以分兩行，書名頁照著換行。"
        />
        <F.Text label="作者" maxLength={200} {...F.on('author')} />
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<FileInput />}
            onClick={async () => {
              const files = await pickFiles({ accept: TEXT_ACCEPT, multiple: true });
              if (files.length) await onFiles(files);
            }}
          >
            讀稿子的檔案
          </Button>
          {empty ? (
            <Button
              icon={<BookText />}
              onClick={() => {
                const d = sampleDoc();
                tool.replace(d);
                setOpened(new Set([d.chapters[0].id]));
              }}
            >
              放進範例
            </Button>
          ) : null}
        </div>
        <StatGrid
          aria-label="字數"
          columns={3}
          testId="book-stats"
          items={[
            { label: '字數', value: book.chars.reduce((a, n) => a + n, 0).toLocaleString('en-US') },
            { label: '章', value: chapters.length },
            { label: '頁', value: book.pages.length },
          ]}
        />
      </Section>
      <Section
        title="內文"
        fixed
        actions={
          <>
            <IconButton
              size="sm"
              label="全部打開"
              icon={<ChevronsUpDown />}
              onClick={() => setOpened(new Set(chapters.map((c) => c.id)))}
            />
            <IconButton
              size="sm"
              label="全部收起"
              icon={<ChevronsDownUp />}
              onClick={() => setOpened(new Set())}
            />
          </>
        }
      >
        <Search />
        <SortableList
          aria-label="章"
          items={chapters}
          getId={(c) => c.id}
          handleOnly
          mode="drop"
          onMove={(from, to) =>
            tool.edit((d) => {
              const [c] = d.chapters.splice(from, 1);
              d.chapters.splice(to, 0, c);
            })
          }
          itemClassName="p-2"
          renderItem={(c) => {
            const i = chapters.indexOf(c);
            return (
              <ChapterCard
                chapter={c}
                index={i}
                open={opened.has(c.id)}
                onOpen={(on) => open(c.id, on)}
                onRemove={() => void remove(c.id)}
                onPage={(src) => toPage(i, src)}
                page={book.starts[i] ?? null}
                chars={book.chars[i] ?? 0}
                area={(h) => {
                  if (h) areas.current.set(c.id, h);
                  else areas.current.delete(c.id);
                }}
              />
            );
          }}
        />
        <Button icon={<Plus />} disabled={chapters.length >= CHAPTERS_MAX} onClick={add}>
          加一章
        </Button>
      </Section>
    </div>
  );
}
