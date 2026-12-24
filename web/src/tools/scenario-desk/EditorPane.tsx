/** 一頁：標題、工具列、內文 */
import { Placeholder } from '@tiptap/extensions';
import { type Editor, EditorContent, ReactNodeViewRenderer, useEditor } from '@tiptap/react';
import { ChevronLeft, ChevronRight, CornerUpLeft, CornerUpRight } from 'lucide-react';
import { type CSSProperties, Fragment, useEffect } from 'react';
import { addImageFile, ImageLoadError } from '@/core/assets';
import { pageImageSaves } from '@/core/storage';
import { cn, IconButton, useToast } from '@/ui';
import { CalloutView, CardView, PictureView } from './blocks';
import { bindEditor, Finder, onEdited, syncPage } from './editor';
import { ancestors } from './model';
import { Callout, extensionsWith, Picture, SendCard } from './schema';
import { usePrefs } from './send';
import { assets } from './storage';
import { editWork, openPage, stepPage, travel, useDesk, useWork, workGesture } from './store';
import { Toolbar } from './Toolbar';

const extensions = [
  ...extensionsWith(
    SendCard.extend({
      addNodeView: () => ReactNodeViewRenderer(CardView),
      addKeyboardShortcuts() {
        return {
          /* 寫完一張卡片，跳到下面接著寫 */
          'Mod-Enter': () => {
            const { $from } = this.editor.state.selection;
            for (let d = $from.depth; d > 0; d--) {
              if ($from.node(d).type.name !== 'sendCard') continue;
              const after = $from.after(d);
              return this.editor
                .chain()
                .insertContentAt(after, { type: 'paragraph' })
                .setTextSelection(after + 1)
                .run();
            }
            return false;
          },
        };
      },
    }),
    Callout.extend({ addNodeView: () => ReactNodeViewRenderer(CalloutView) }),
    Picture.extend({ addNodeView: () => ReactNodeViewRenderer(PictureView) }),
  ),
  Placeholder.configure({
    placeholder: '在這裡寫這一頁。選一段文字再按「卡片」，就能在主持時按一下送出。',
  }),
  Finder,
];

export function EditorPane() {
  const id = useDesk((s) => s.id);
  const page = useDesk((s) => s.page);
  const stamp = useDesk((s) => s.stamp[s.page]);
  const host = useDesk((s) => s.host);
  const fontSize = usePrefs((s) => s.data.fontSize);
  const toast = useToast();

  /* 切到「資訊卡片」時編輯器會收掉，切回來重新開一個；中間有一瞬間是 null */
  const editor = useEditor({
    extensions,
    editorProps: {
      attributes: {
        class: 'sd-doc mx-auto min-h-72 max-w-4xl px-4 py-5 sm:px-8',
        'aria-label': '內文',
      },
      handleClickOn(_view, _pos, _node, _at, event) {
        const to = (event.target as HTMLElement)
          .closest?.('[data-page]')
          ?.getAttribute('data-page');
        /* 寫的時候要按住 Ctrl（⌘）才跳，平常點一下是放游標 */
        if (!to || !(useDesk.getState().host || event.ctrlKey || event.metaKey)) return false;
        openPage(to);
        return true;
      },
      handlePaste(_view, event) {
        const files = [...(event.clipboardData?.files ?? [])];
        /* 從 Word、網頁貼上時也會附一張截圖：有文字就貼文字 */
        if (!files.length || event.clipboardData?.getData('text/plain')) return false;
        void addImages(files);
        return true;
      },
      handleDrop(view, event) {
        const files = [...(event.dataTransfer?.files ?? [])];
        if (!files.length || !files.every((f) => f.type.startsWith('image/'))) return false;
        event.preventDefault();
        const at = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
        void addImages(files, at);
        return true;
      },
    },
    onUpdate: ({ editor: e }) => onEdited(e),
  }) as Editor | null;

  const addImages = async (files: File[], at?: number) => {
    for (const file of files) {
      const work = addImageFile(assets, file, { maxSide: 1600 });
      void pageImageSaves().track(work);
      try {
        const { ref, persisted } = await work;
        const content = {
          type: 'picture',
          attrs: { asset: ref.id, alt: ref.name.replace(/\.\w+$/, ''), width: 60 },
        };
        if (at === undefined) editor?.chain().focus().insertContent(content).run();
        else editor?.chain().focus().insertContentAt(at, content).run();
        if (!persisted) toast({ title: '這張圖存不進瀏覽器，重新整理後會不見', tone: 'warning' });
      } catch (e) {
        toast({
          title: e instanceof ImageLoadError ? `讀不了「${file.name}」這張圖` : '圖片沒有放進去',
          tone: 'danger',
        });
      }
    }
  };

  useEffect(() => {
    if (!editor) return;
    bindEditor(editor);
    syncPage();
    return () => bindEditor(null);
  }, [editor]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換劇本、換頁、內文從外面改過時重新讀
  useEffect(syncPage, [id, page, stamp]);
  useEffect(() => {
    editor?.setEditable(!host, false);
  }, [editor, host]);

  return (
    <section
      aria-label="這一頁"
      className="min-w-0 rounded-lg border border-border bg-surface"
      style={{ '--sd-size': `${fontSize}px` } as CSSProperties}
    >
      <PageHead />
      {host || !editor ? null : (
        <div className="sticky top-(--sticky-top) z-20">
          <Toolbar editor={editor} onImages={addImages} />
        </div>
      )}
      <EditorContent editor={editor} />
    </section>
  );
}

function PageHead() {
  const pages = useWork((s) => s.data.pages);
  const id = useDesk((s) => s.page);
  const host = useDesk((s) => s.host);
  const index = pages.findIndex((p) => p.id === id);
  const page = pages[index];
  if (!page) return null;
  const path = ancestors(pages, index).slice(0, -1);
  const title = 'min-w-0 flex-1 px-1.5 text-xl font-bold';
  return (
    <header className="border-border border-b px-3 py-2 sm:px-6">
      <div className="mx-auto max-w-[53rem]">
        <div className="flex min-h-7 items-center gap-1 text-xs text-muted">
          <IconButton
            size="sm"
            variant="ghost"
            label="回到剛才的頁"
            icon={<CornerUpLeft />}
            onClick={() => travel('back')}
          />
          <IconButton
            size="sm"
            variant="ghost"
            label="再往前"
            icon={<CornerUpRight />}
            onClick={() => travel('forward')}
          />
          <nav aria-label="這一頁的位置" className="min-w-0 flex-1 truncate">
            {path.map((p) => (
              <Fragment key={p.id}>
                <button
                  type="button"
                  className="rounded-sm hover:text-fg hover:underline focus-visible:focus-ring"
                  onClick={() => openPage(p.id)}
                >
                  {p.title || '（沒有標題）'}
                </button>
                {' ／ '}
              </Fragment>
            ))}
          </nav>
          <span className="tabular-nums">
            {index + 1}／{pages.length}
          </span>
          <IconButton
            size="sm"
            variant="ghost"
            label="上一頁"
            icon={<ChevronLeft />}
            disabled={index === 0}
            onClick={() => stepPage(-1)}
          />
          <IconButton
            size="sm"
            variant="ghost"
            label="下一頁"
            icon={<ChevronRight />}
            disabled={index === pages.length - 1}
            onClick={() => stepPage(1)}
          />
        </div>
        {host ? (
          <h2 className={cn(title, 'py-1')}>{page.title || '（沒有標題）'}</h2>
        ) : (
          <input
            aria-label="這一頁的標題"
            placeholder="這一頁的標題"
            value={page.title}
            maxLength={120}
            onFocus={workGesture.begin}
            onBlur={workGesture.commit}
            onChange={(e) =>
              editWork((d) => {
                const p = d.pages.find((x) => x.id === id);
                if (p) p.title = e.target.value;
              })
            }
            className={cn(
              title,
              'h-10 w-full rounded-sm border border-transparent bg-transparent placeholder:text-muted hover:border-border-strong focus:border-border-strong',
            )}
          />
        )}
      </div>
    </header>
  );
}
