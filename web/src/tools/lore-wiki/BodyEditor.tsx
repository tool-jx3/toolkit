/** 內文編輯器：工具列、[[ 的建議清單、放圖 */
import { type Editor, Extension } from '@tiptap/core';
import { Placeholder } from '@tiptap/extensions';
import { EditorState, Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { EditorContent, ReactNodeViewRenderer, useEditor } from '@tiptap/react';
import { FilePlus2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { addImageFile, ImageLoadError } from '@/core/assets';
import { pageImageSaves } from '@/core/storage';
import { cn, useToast } from '@/ui';
import {
  AbilitiesView,
  ChartBlockView,
  NoteView,
  PageListView,
  PanelView,
  PictureView,
  TimelineView,
} from './Blocks';
import { assets } from './images';
import { INLINE } from './inline';
import { cleanTitle, type Doc, findTitle, KIND_NAMES, type Page, titleKey } from './model';
import { extensionsWith, PLAIN_BLOCKS } from './schema';
import { editPage, tool } from './store';
import { Toolbar } from './Toolbar';

const B = PLAIN_BLOCKS;
const view = ReactNodeViewRenderer;
const blocks = extensionsWith({
  panel: B.panel.extend({ addNodeView: () => view(PanelView) }),
  note: B.note.extend({ addNodeView: () => view(NoteView) }),
  picture: B.picture.extend({ addNodeView: () => view(PictureView) }),
  abilities: B.abilities.extend({ addNodeView: () => view(AbilitiesView) }),
  timeline: B.timeline.extend({ addNodeView: () => view(TimelineView) }),
  pageList: B.pageList.extend({ addNodeView: () => view(PageListView) }),
  chart: B.chart.extend({ addNodeView: () => view(ChartBlockView) }),
});

/** [[連結]] 與 ||遮字|| 在編輯時標出顏色；還沒有的頁是紅的 */
const Marks = Extension.create({
  name: 'wikiMarks',
  addProseMirrorPlugins: () => [
    new Plugin({
      key: new PluginKey('wikiMarks'),
      props: {
        decorations(state) {
          const have = new Set(tool.now().pages.map((x) => titleKey(x.title)));
          const out: Decoration[] = [];
          state.doc.descendants((n, pos) => {
            if (!n.isText || !n.text) return;
            for (const m of n.text.matchAll(INLINE)) {
              const cls =
                m[3] !== undefined
                  ? 'lw-maskmark'
                  : have.has(titleKey(m[1] ?? ''))
                    ? 'lw-link'
                    : 'lw-link new';
              out.push(
                Decoration.inline(pos + m.index, pos + m.index + m[0].length, { class: cls }),
              );
            }
          });
          return DecorationSet.create(state.doc, out);
        },
      },
    }),
  ],
});

/** 內文壞掉（別的版本存的節點）時當成空白 */
function safeNode(e: Editor, body: Doc) {
  try {
    const n = e.schema.nodeFromJSON(structuredClone(body));
    n.check();
    return n;
  } catch {
    return e.schema.nodeFromJSON({ type: 'doc', content: [{ type: 'paragraph' }] });
  }
}

interface Ask {
  from: number;
  to: number;
  query: string;
  x: number;
  y: number;
}
/** 游標前面是不是正在打 [[… */
function asking(e: Editor, box: HTMLElement | null): Ask | null {
  const { selection } = e.state;
  if (!selection.empty || !e.isFocused) return null;
  const { $from, from } = selection;
  if (!$from.parent.isTextblock) return null;
  const before = $from.parent.textBetween(0, $from.parentOffset, '\n', '\ufffc');
  const m = /\[\[([^[\]|\n\ufffc]{0,60})$/.exec(before);
  if (!m || !box) return null;
  const after = $from.parent.textBetween(
    $from.parentOffset,
    Math.min($from.parent.content.size, $from.parentOffset + 2),
    '\n',
    '\ufffc',
  );
  const at = e.view.coordsAtPos(from);
  const b = box.getBoundingClientRect();
  return {
    from: from - (m[1]?.length ?? 0),
    to: from + (after === ']]' ? 2 : 0),
    query: m[1] ?? '',
    x: Math.min(at.left - b.left, Math.max(0, b.width - 250)),
    y: at.bottom - b.top + 4,
  };
}

const commit = { timer: 0 as ReturnType<typeof setTimeout> | 0 };
/** 打一陣子算一步復原 */
function typing(): void {
  tool.gesture.begin();
  if (commit.timer) clearTimeout(commit.timer);
  commit.timer = setTimeout(endTyping, 1000);
}
function endTyping(): void {
  if (commit.timer) clearTimeout(commit.timer);
  commit.timer = 0;
  tool.store.endGesture();
}

/** 除了最後的空段落，內容是不是一樣 */
function sameBody(e: Editor, body: Doc | undefined): boolean {
  if (!body) return false;
  const text = (j: Doc) => {
    const list = [...(j.content ?? [])];
    while (list.at(-1)?.type === 'paragraph' && !list.at(-1)?.content?.length) list.pop();
    return JSON.stringify(list);
  };
  const before = e.schema.nodeFromJSON(body).toJSON() as Doc;
  return text(before) === text(e.state.doc.toJSON() as Doc);
}

export function BodyEditor({ page }: { page: Page }) {
  const toast = useToast();
  const pages = tool.use((d) => d.pages);
  const box = useRef<HTMLDivElement>(null);
  /** 編輯器自己送出去的內文；和存著的不一樣＝從外面改過（復原、改頁名） */
  const sent = useRef<Doc>(page.body);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [pick, setPick] = useState(0);
  const key = titleKey(ask?.query ?? '');
  const found = ask
    ? pages
        .filter((x) => x.id !== page.id && titleKey(x.title).includes(key))
        .sort(
          (a, b) =>
            Number(titleKey(b.title).startsWith(key)) - Number(titleKey(a.title).startsWith(key)),
        )
        .slice(0, 7)
    : [];
  const fresh = ask?.query.trim() && !findTitle(pages, ask.query) ? cleanTitle(ask.query) : '';
  const options = [...found.map((x) => x.title), ...(fresh ? [fresh] : [])];
  const at = Math.min(pick, options.length - 1);

  const editor = useEditor({
    extensions: [
      ...blocks,
      Marks,
      Placeholder.configure({
        placeholder: '從這裡開始寫。打 [[ 可以連到別的頁面，||像這樣|| 會把字遮起來。',
      }),
    ],
    content: { type: 'doc', content: [{ type: 'paragraph' }] },
    editorProps: {
      attributes: {
        class: 'lw-doc min-h-80 px-4 py-5 sm:px-8',
        'aria-label': '內文',
      },
      handleKeyDown: (_v, e) => menu.current(e),
      handlePaste(_v, event) {
        const files = [...(event.clipboardData?.files ?? [])];
        /* 從 Word、網頁貼上時也會附一張截圖：有文字就貼文字 */
        if (!files.length || event.clipboardData?.getData('text/plain')) return false;
        void addImages(files);
        return true;
      },
      handleDrop(v, event) {
        const files = [...(event.dataTransfer?.files ?? [])];
        if (!files.length || !files.every((f) => f.type.startsWith('image/'))) return false;
        event.preventDefault();
        void addImages(files, v.posAtCoords({ left: event.clientX, top: event.clientY })?.pos);
        return true;
      },
    },
    onUpdate: ({ editor: e }) => {
      /* 打開頁面時編輯器會自己在最後補一個空段落，不算改過 */
      if (!e.isFocused && sameBody(e, tool.now().pages.find((x) => x.id === page.id)?.body)) return;
      const json = e.getJSON() as Doc;
      sent.current = json;
      typing();
      editPage(page.id, (x) => {
        x.body = json;
      });
    },
    onSelectionUpdate: ({ editor: e }) => {
      setPick(0);
      setAsk(asking(e, box.current));
    },
    onTransaction: ({ editor: e, transaction }) => {
      if (transaction.docChanged) setAsk(asking(e, box.current));
    },
    onBlur: () => {
      endTyping();
      setAsk(null);
    },
  });

  const link = (title: string) => {
    if (!ask) return;
    editor.chain().focus().insertContentAt({ from: ask.from, to: ask.to }, `${title}]]`).run();
    setAsk(null);
  };
  const onKey = (e: KeyboardEvent): boolean => {
    if (!ask || !options.length || e.isComposing) return false;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      setPick((at + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
      return true;
    }
    if (e.key === 'Enter' || e.key === 'Tab') {
      link(options[at] ?? '');
      return true;
    }
    if (e.key === 'Escape') {
      setAsk(null);
      return true;
    }
    return false;
  };
  const menu = useRef(onKey);
  menu.current = onKey;

  const addImages = async (files: File[], pos?: number) => {
    for (const file of files) {
      const work = addImageFile(assets, file, { maxSide: 1600 });
      void pageImageSaves().track(work);
      try {
        const { ref, persisted } = await work;
        const content = {
          type: 'picture',
          attrs: {
            asset: ref.id,
            alt: '',
            width: 60,
            align: 'center',
            w: ref.width,
            h: ref.height,
          },
        };
        if (pos === undefined) editor.chain().focus().insertContent(content).run();
        else editor.chain().focus().insertContentAt(pos, content).run();
        if (!persisted) toast({ title: '這張圖沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
      } catch (e) {
        toast({
          title: e instanceof ImageLoadError ? `讀不了「${file.name}」這張圖` : '圖片沒有放進去',
          tone: 'danger',
        });
      }
    }
  };

  const loaded = useRef(false);
  /* 第一次與從外面改過（復原、改頁名）時重新讀；編輯器自己的復原從這裡重新開始 */
  useEffect(() => {
    if (editor.isDestroyed || (loaded.current && page.body === sent.current)) return;
    loaded.current = true;
    sent.current = page.body;
    editor.view.updateState(
      EditorState.create({ doc: safeNode(editor, page.body), plugins: editor.state.plugins }),
    );
    editor.view.dispatch(editor.state.tr.setMeta('addToHistory', false));
  }, [editor, page.body]);
  useEffect(() => endTyping, []);

  return (
    <section
      ref={box}
      aria-label="內文"
      className="relative min-w-0 rounded-lg border border-border bg-surface"
    >
      <div className="sticky top-(--sticky-top) z-20">
        <Toolbar editor={editor} onImages={addImages} />
      </div>
      <EditorContent editor={editor} />
      {ask && options.length ? (
        <ul
          aria-label="連到哪一頁"
          className="absolute z-30 w-60 rounded-md border border-border bg-surface p-1 text-sm shadow-2"
          style={{ left: ask.x, top: ask.y }}
          data-testid="link-menu"
        >
          {options.map((title, i) => (
            <li key={title}>
              <button
                type="button"
                tabIndex={-1}
                aria-current={i === at}
                /* 按下時不要讓編輯器失去焦點 */
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => link(title)}
                className={cn(
                  'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left hover:bg-surface-3',
                  i === at && 'bg-accent-soft',
                )}
              >
                {i < found.length ? (
                  <>
                    <span className="min-w-0 flex-1 truncate">{title}</span>
                    <span className="text-xs text-muted">
                      {KIND_NAMES[found[i]?.kind ?? 'other']}
                    </span>
                  </>
                ) : (
                  <>
                    <FilePlus2 aria-hidden className="size-4 text-muted" />
                    <span className="min-w-0 flex-1 truncate">連到「{title}」（還沒有這一頁）</span>
                  </>
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
