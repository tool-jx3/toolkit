/** 左邊的頁面清單：階層、收合、拖曳搬動，每頁還有幾張卡片沒送 */
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  EllipsisVertical,
  FilePlus2,
  IndentDecrease,
  IndentIncrease,
  ListRestart,
  Trash2,
} from 'lucide-react';
import { type DragEvent, useEffect, useRef, useState } from 'react';
import {
  Button,
  ContextMenu,
  type ContextMenuItem,
  type ContextMenuState,
  cn,
  contextMenuPoint,
  IconButton,
  useToast,
} from '@/ui';
import {
  type Doc,
  type DropWhere,
  hasChildren,
  indentPage,
  LIMITS,
  movePage,
  newId,
  newPage,
  nudgePage,
  type Page,
  subtree,
  visiblePages,
} from './model';
import { clearSent, editWork, openPage, setDoc, useDesk, useWork, workNow } from './store';
import { digest, progressOf, walk } from './text';

/** 在這一頁（和它底下的）後面加一頁，同一層 */
export function addPageAfter(id: string, title = ''): void {
  const { pages } = workNow();
  if (pages.length >= LIMITS.pages) return;
  const i = pages.findIndex((p) => p.id === id);
  const page = newPage(title, pages[i]?.depth ?? 0);
  editWork((d) => {
    d.pages.splice(i < 0 ? d.pages.length : subtree(pages, i)[1], 0, page);
  });
  openPage(page.id);
}

/** 複製一頁的內文：卡片換成新的 id，不會跟著原本那一頁打勾 */
function copyDoc(doc: Doc): Doc {
  const out = structuredClone(doc);
  walk(out, (n) => {
    if (n.type === 'sendCard') n.attrs = { ...n.attrs, id: newId('d') };
  });
  return out;
}

function duplicate(id: string): void {
  const { pages } = workNow();
  const i = pages.findIndex((p) => p.id === id);
  if (i < 0 || pages.length >= LIMITS.pages) return;
  const page: Page = {
    ...pages[i],
    id: newId('p'),
    title: `${pages[i].title}（複本）`,
    folded: false,
  };
  const doc = useDesk.getState().docs[id];
  if (doc) setDoc(page.id, copyDoc(doc));
  editWork((d) => {
    d.pages.splice(subtree(pages, i)[1], 0, page);
  });
  openPage(page.id);
}

export function PageTree() {
  const pages = useWork((s) => s.data.pages);
  const here = useDesk((s) => s.page);
  const host = useDesk((s) => s.host);
  const docs = useDesk((s) => s.docs);
  const sent = useDesk((s) => s.sent);
  const toast = useToast();
  const [menu, setMenu] = useState<ContextMenuState | null>(null);
  const [drop, setDrop] = useState<{ id: string; where: DropWhere } | null>(null);
  const dragging = useRef<string | null>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const row = list.current?.querySelector(`[data-page-row="${CSS.escape(here)}"]`);
    row?.scrollIntoView({ block: 'nearest' });
  }, [here]);

  const set = (next: Page[]) =>
    editWork((d) => {
      d.pages = next;
    });
  const remove = (page: Page, index: number) => {
    const [a, b] = subtree(pages, index);
    const gone = new Set(pages.slice(a, b).map((p) => p.id));
    const rest = pages.filter((p) => !gone.has(p.id));
    if (!rest.length) rest.push(newPage('第一頁'));
    editWork((d) => {
      d.pages = rest;
      for (const n of d.nodes) {
        if (!n.page || !gone.has(n.page)) continue;
        /* 流程圖的格子留著，字也留著 */
        n.label ||= pages.find((p) => p.id === n.page)?.title ?? '';
        n.page = null;
      }
    });
    if (gone.has(here)) openPage((rest[a] ?? rest[a - 1] ?? rest[0]).id);
    toast({
      title:
        b - a > 1 ? `已刪除「${page.title}」和底下 ${b - a - 1} 頁` : `已刪除「${page.title}」`,
      action: { label: '復原', onClick: () => useWork.temporal.getState().undo() },
    });
  };

  const itemsFor = (page: Page, index: number): ContextMenuItem[] => {
    const cards = digest(docs[page.id]).cards.filter((c) => sent[c.id]);
    const again: ContextMenuItem = {
      label: '這一頁的卡片改回還沒送',
      icon: <ListRestart />,
      disabled: !cards.length,
      onSelect: () => clearSent(cards.map((c) => c.id)),
    };
    if (host) return [again];
    return [
      { label: '後面加一頁', icon: <FilePlus2 />, onSelect: () => addPageAfter(page.id) },
      { label: '複製這一頁', icon: <Copy />, onSelect: () => duplicate(page.id) },
      {
        label: '往上搬',
        icon: <ArrowUp />,
        separatorBefore: true,
        onSelect: () => set(nudgePage(pages, page.id, -1)),
      },
      { label: '往下搬', icon: <ArrowDown />, onSelect: () => set(nudgePage(pages, page.id, 1)) },
      {
        label: '縮進一層',
        icon: <IndentIncrease />,
        disabled: index === 0 || page.depth > pages[index - 1].depth,
        onSelect: () => set(indentPage(pages, page.id, 1)),
      },
      {
        label: '退出一層',
        icon: <IndentDecrease />,
        disabled: page.depth === 0,
        onSelect: () => set(indentPage(pages, page.id, -1)),
      },
      { ...again, separatorBefore: true },
      {
        label: hasChildren(pages, index) ? '刪除這一頁和底下的' : '刪除這一頁',
        icon: <Trash2 />,
        danger: true,
        separatorBefore: true,
        onSelect: () => remove(page, index),
      },
    ];
  };

  const over = (e: DragEvent<HTMLLIElement>, id: string) => {
    if (!dragging.current) return;
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    const t = (e.clientY - r.top) / r.height;
    const where = t < 0.3 ? 'before' : t > 0.7 ? 'after' : 'inside';
    if (drop?.id !== id || drop.where !== where) setDrop({ id, where });
  };

  return (
    <>
      <ul ref={list} aria-label="頁面" className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {visiblePages(pages).map(({ page, index }) => {
          const { lead } = digest(docs[page.id]);
          const p = progressOf(docs[page.id], sent);
          const current = page.id === here;
          const parent = hasChildren(pages, index);
          const title = page.title || '（沒有標題）';
          return (
            <li
              key={page.id}
              data-page-row={page.id}
              draggable={!host}
              onDragStart={(e) => {
                dragging.current = page.id;
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', title);
              }}
              onDragOver={(e) => over(e, page.id)}
              onDrop={(e) => {
                if (!dragging.current || !drop) return;
                e.preventDefault();
                set(movePage(pages, dragging.current, drop.id, drop.where));
              }}
              onDragEnd={() => {
                dragging.current = null;
                setDrop(null);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                setMenu({ ...contextMenuPoint(e), items: itemsFor(page, index) });
              }}
              style={{ paddingLeft: `${page.depth * 0.875}rem` }}
              className={cn(
                'group relative flex items-center gap-0.5 rounded-md border',
                current ? 'border-accent bg-accent-soft' : 'border-transparent hover:bg-surface-2',
                drop?.id === page.id && drop.where === 'inside' && 'border-accent border-dashed',
                drop?.id === page.id &&
                  drop.where === 'before' &&
                  "before:absolute before:inset-x-0 before:-top-px before:h-0.5 before:bg-accent before:content-['']",
                drop?.id === page.id &&
                  drop.where === 'after' &&
                  "after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-accent after:content-['']",
              )}
            >
              {parent ? (
                <button
                  type="button"
                  aria-expanded={!page.folded}
                  aria-label={page.folded ? `打開「${title}」底下的頁` : `收起「${title}」底下的頁`}
                  className="shrink-0 rounded-sm p-1 text-muted hover:text-fg focus-visible:focus-ring"
                  onClick={() =>
                    editWork((d) => {
                      d.pages[index].folded = !page.folded;
                    })
                  }
                >
                  {page.folded ? (
                    <ChevronRight className="size-3.5" />
                  ) : (
                    <ChevronDown className="size-3.5" />
                  )}
                </button>
              ) : (
                <span className="w-5.5 shrink-0" />
              )}
              <button
                type="button"
                aria-current={current ? 'page' : undefined}
                className="flex min-w-0 flex-1 flex-col rounded-sm py-1.5 text-left focus-visible:focus-ring"
                onClick={() => openPage(page.id)}
              >
                <span className={cn('w-full truncate text-sm', current && 'font-bold')}>
                  {title}
                </span>
                {lead ? <span className="w-full truncate text-xs text-muted">{lead}</span> : null}
              </button>
              {p.total ? (
                <span
                  title={`${p.total} 張卡片，送過 ${p.done} 張`}
                  className={cn(
                    'shrink-0 rounded-sm px-1.5 text-xs tabular-nums',
                    p.done === p.total ? 'bg-success-soft text-success' : 'bg-surface-3 text-muted',
                  )}
                >
                  {p.done}/{p.total}
                </span>
              ) : null}
              <IconButton
                size="sm"
                variant="ghost"
                noTooltip
                label={`「${title}」的選單`}
                icon={<EllipsisVertical />}
                onClick={(e) =>
                  setMenu({
                    ...contextMenuPoint({ clientX: 0, clientY: 0, currentTarget: e.currentTarget }),
                    items: itemsFor(page, index),
                  })
                }
              />
            </li>
          );
        })}
      </ul>
      {host ? null : (
        <div className="border-border border-t p-2">
          <Button
            className="w-full"
            size="sm"
            icon={<FilePlus2 />}
            onClick={() => addPageAfter(here)}
          >
            加一頁
          </Button>
        </div>
      )}
      <ContextMenu state={menu} onClose={() => setMenu(null)} aria-label="這一頁" />
    </>
  );
}
