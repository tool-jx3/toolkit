/** 內文的工具列 */
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import {
  ALargeSmall,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Asterisk,
  Baseline,
  Bold,
  EyeOff,
  Highlighter,
  ImagePlus,
  Italic,
  Languages,
  Link2,
  List,
  ListOrdered,
  Minus,
  Plus,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Table2,
  Underline,
  Undo2,
} from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import { pickFiles } from '@/core/files';
import type { Tint } from '@/core/tiptap/tints';
import { Button, IconButton, MenuButton, Select, TextInput } from '@/ui';
import { EditorPop, TintSwatches } from '@/ui/EditorBits';
import { tool } from './store';

const BLOCKS = [
  { value: 'p', label: '內文' },
  { value: 'h1', label: '大標題' },
  { value: 'h2', label: '中標題' },
  { value: 'h3', label: '小標題' },
] as const;
const SIZES = [
  { value: '', label: '一般大小' },
  { value: 'sm', label: '小' },
  { value: 'lg', label: '大' },
  { value: 'xl', label: '特大' },
] as const;

const Rule = () => <span aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-border" />;

function RubyForm({ editor, close }: { editor: Editor; close: () => void }) {
  const [text, setText] = useState<string>(editor.getAttributes('ruby').rt ?? '');
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const chain = editor.chain().focus().extendMarkRange('ruby');
        if (text.trim()) chain.setMark('ruby', { rt: text.trim() }).run();
        else chain.unsetMark('ruby').run();
        close();
      }}
    >
      <TextInput
        autoFocus
        aria-label="讀音"
        placeholder="讀音，例如 ㄔㄠˊ ㄒㄧˋ"
        value={text}
        maxLength={60}
        onChange={(e) => setText(e.target.value)}
      />
      <Button type="submit" size="sm" variant="primary">
        {text.trim() ? '加上注音' : '拿掉注音'}
      </Button>
    </form>
  );
}

function LinkForm({ editor, close }: { editor: Editor; close: () => void }) {
  const pages = tool.use((d) => d.pages);
  const [query, setQuery] = useState('');
  const { from, to, empty } = editor.state.selection;
  const picked = empty ? '' : editor.state.doc.textBetween(from, to, ' ').replace(/[[\]|]/g, '');
  const put = (title: string) => {
    const text = picked && picked !== title ? `[[${title}|${picked}]]` : `[[${title}]]`;
    editor.chain().focus().insertContentAt({ from, to }, text).run();
    close();
  };
  const web = /^(https?:\/\/|mailto:)\S+$/i.test(query.trim());
  const found = pages.filter((x) => x.title.includes(query.trim()));
  return (
    <div className="flex flex-col gap-2">
      <TextInput
        autoFocus
        aria-label="找一頁，或貼網址"
        placeholder="找一頁，或貼網址"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {web ? (
        <Button
          size="sm"
          variant="primary"
          onClick={() => {
            const href = query.trim();
            const chain = editor.chain().focus();
            if (empty)
              chain
                .insertContent({
                  type: 'text',
                  text: href,
                  marks: [{ type: 'link', attrs: { href } }],
                })
                .run();
            else chain.setLink({ href }).run();
            close();
          }}
        >
          連到這個網址
        </Button>
      ) : (
        <ul className="max-h-60 overflow-y-auto">
          {found.map((x) => (
            <li key={x.id}>
              <button
                type="button"
                className="w-full truncate rounded-sm px-2 py-1.5 text-left hover:bg-surface-3 focus-visible:focus-ring"
                onClick={() => put(x.title)}
              >
                {x.title}
              </button>
            </li>
          ))}
        </ul>
      )}
      {editor.isActive('link') ? (
        <Button
          size="sm"
          onClick={() => {
            editor.chain().focus().extendMarkRange('link').unsetLink().run();
            close();
          }}
        >
          拿掉網址
        </Button>
      ) : null}
    </div>
  );
}

export function Toolbar({
  editor,
  onImages,
}: {
  editor: Editor;
  onImages: (files: File[]) => void;
}) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      block: e.isActive('heading') ? `h${e.getAttributes('heading').level}` : 'p',
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      strike: e.isActive('strike'),
      mask: e.isActive('mask'),
      ul: e.isActive('bulletList'),
      ol: e.isActive('orderedList'),
      quote: e.isActive('blockquote'),
      center: e.isActive({ textAlign: 'center' }),
      right: e.isActive({ textAlign: 'right' }),
      tint: (e.getAttributes('tint').color ?? 'none') as Tint,
      marker: (e.getAttributes('marker').color ?? 'none') as Tint,
      size: (e.getAttributes('textSize').size ?? '') as string,
      ruby: e.isActive('ruby'),
      link: e.isActive('link'),
      empty: e.state.selection.empty,
      table: e.isActive('table'),
      undo: e.can().undo(),
      redo: e.can().redo(),
    }),
  });
  const run = () => editor.chain().focus();
  const bar = useRef<HTMLDivElement>(null);
  /** 選單關掉時會把焦點還給按鈕：接回內文，選完就能繼續打字 */
  const then = (act: () => unknown) => () => {
    const el = bar.current;
    const back = () => editor.view.focus();
    el?.addEventListener('focusin', back, { once: true });
    setTimeout(() => el?.removeEventListener('focusin', back), 600);
    act();
  };
  const mark = (label: string, icon: ReactNode, on: boolean, act: () => void, off = false) => (
    <IconButton
      size="sm"
      variant="ghost"
      label={label}
      icon={icon}
      pressed={on}
      disabled={off}
      onClick={act}
    />
  );
  const put = (type: string, attrs: Record<string, unknown> = {}, wrap = false) =>
    then(() => {
      if (wrap && !editor.state.selection.empty && editor.can().wrapIn(type, attrs))
        return run().wrapIn(type, attrs).run();
      return run()
        .insertContent({ type, attrs, ...(wrap ? { content: [{ type: 'paragraph' }] } : {}) })
        .run();
    });
  const tintPick = (name: 'tint' | 'marker', close: () => void) => (
    <TintSwatches
      value={s[name]}
      onPick={(color) => {
        if (color === 'none') run().unsetMark(name).run();
        else run().setMark(name, { color }).run();
        close();
      }}
    />
  );
  return (
    <div
      ref={bar}
      role="toolbar"
      aria-label="內文的格式"
      className="flex flex-wrap items-center gap-0.5 rounded-t-lg border-border border-b bg-surface px-2 py-1.5"
    >
      <MenuButton
        size="sm"
        label="放進"
        icon={<Plus />}
        menuLabel="放進一個區塊"
        data-testid="insert"
        items={[
          {
            label: '折疊',
            description: '按了才打開，適合放劇透與長的補充',
            onSelect: put('panel', { kind: 'fold' }, true),
          },
          {
            label: '框',
            description: '把一段內容框起來',
            onSelect: put('panel', { kind: 'box' }, true),
          },
          {
            label: '作者筆記',
            description: '只有自己看得到，匯出時不會放',
            onSelect: put('panel', { kind: 'secret' }, true),
          },
          {
            label: '能力圖',
            description: '多角形或長條，可以兩三組比較',
            onSelect: put('abilities'),
          },
          { label: '年表', description: '時間與發生的事', onSelect: put('timeline') },
          {
            label: '頁面清單',
            description: '自動列出某一類或某個標籤的頁',
            onSelect: put('pageList'),
          },
          {
            label: '關係圖',
            description: '把做好的關係圖放進來',
            onSelect: then(() =>
              run()
                .insertContent({
                  type: 'chartView',
                  attrs: { chart: tool.now().charts[0]?.id ?? '' },
                })
                .run(),
            ),
          },
        ]}
      />
      <Select
        size="sm"
        className="w-24"
        aria-label="段落的樣子"
        value={s.block}
        onValueChange={(v) =>
          then(() => {
            if (v === 'p') run().setParagraph().run();
            else
              run()
                .setHeading({ level: Number(v[1]) as 1 | 2 | 3 })
                .run();
          })()
        }
        options={BLOCKS}
      />
      {mark('粗體', <Bold />, s.bold, () => run().toggleBold().run())}
      {mark('斜體', <Italic />, s.italic, () => run().toggleItalic().run())}
      {mark('底線', <Underline />, s.underline, () => run().toggleUnderline().run())}
      {mark('刪除線', <Strikethrough />, s.strike, () => run().toggleStrike().run())}
      {mark(
        s.empty && !s.mask ? '遮字（先選字）' : '遮字',
        <EyeOff />,
        s.mask,
        () => run().toggleMark('mask', {}, { extendEmptyMarkRange: true }).run(),
        s.empty && !s.mask,
      )}
      <EditorPop label="文字顏色" icon={<Baseline />} pressed={s.tint !== 'none'}>
        {(close) => tintPick('tint', close)}
      </EditorPop>
      <EditorPop label="螢光筆" icon={<Highlighter />} pressed={s.marker !== 'none'}>
        {(close) => tintPick('marker', close)}
      </EditorPop>
      <EditorPop label="文字大小" icon={<ALargeSmall />} pressed={!!s.size}>
        {(close) => (
          <div className="grid grid-cols-2 gap-1">
            {SIZES.map((o) => (
              <Button
                key={o.value}
                size="sm"
                pressed={s.size === o.value}
                onClick={() => {
                  if (o.value) run().setMark('textSize', { size: o.value }).run();
                  else run().unsetMark('textSize').run();
                  close();
                }}
              >
                {o.label}
              </Button>
            ))}
          </div>
        )}
      </EditorPop>
      <EditorPop
        label={s.empty && !s.ruby ? '注音（先選字）' : '注音'}
        icon={<Languages />}
        pressed={s.ruby}
        disabled={s.empty && !s.ruby}
      >
        {(close) => <RubyForm editor={editor} close={close} />}
      </EditorPop>
      <EditorPop label="連結" icon={<Link2 />} pressed={s.link}>
        {(close) => <LinkForm editor={editor} close={close} />}
      </EditorPop>
      {mark('註腳', <Asterisk />, false, () => {
        const at = editor.state.selection.to;
        run()
          .insertContentAt(at, { type: 'note', attrs: { text: '' } })
          .setNodeSelection(at)
          .run();
      })}
      <IconButton
        size="sm"
        variant="ghost"
        label="清除格式"
        icon={<RemoveFormatting />}
        onClick={() => run().unsetAllMarks().run()}
      />
      <Rule />
      {mark('項目清單', <List />, s.ul, () => run().toggleBulletList().run())}
      {mark('編號清單', <ListOrdered />, s.ol, () => run().toggleOrderedList().run())}
      {mark('引用', <Quote />, s.quote, () => run().toggleBlockquote().run())}
      {mark('靠左', <AlignLeft />, !s.center && !s.right, () => run().unsetTextAlign().run())}
      {mark('置中', <AlignCenter />, s.center, () => run().setTextAlign('center').run())}
      {mark('靠右', <AlignRight />, s.right, () => run().setTextAlign('right').run())}
      <Rule />
      {s.table ? (
        <MenuButton
          size="sm"
          label="表格"
          icon={<Table2 />}
          items={[
            { label: '下面加一列', onSelect: then(() => run().addRowAfter().run()) },
            { label: '上面加一列', onSelect: then(() => run().addRowBefore().run()) },
            { label: '右邊加一欄', onSelect: then(() => run().addColumnAfter().run()) },
            { label: '左邊加一欄', onSelect: then(() => run().addColumnBefore().run()) },
            { label: '合併或拆開選到的格子', onSelect: then(() => run().mergeOrSplit().run()) },
            { label: '第一列當標題（切換）', onSelect: then(() => run().toggleHeaderRow().run()) },
            {
              label: '第一欄當標題（切換）',
              onSelect: then(() => run().toggleHeaderColumn().run()),
            },
            { label: '刪除這一列', onSelect: then(() => run().deleteRow().run()) },
            { label: '刪除這一欄', onSelect: then(() => run().deleteColumn().run()) },
            { label: '刪除整個表格', onSelect: then(() => run().deleteTable().run()) },
          ]}
        />
      ) : (
        <IconButton
          size="sm"
          variant="ghost"
          label="放一個表格"
          icon={<Table2 />}
          onClick={() => run().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
        />
      )}
      <IconButton
        size="sm"
        variant="ghost"
        label="放圖片"
        icon={<ImagePlus />}
        onClick={async () => onImages(await pickFiles({ accept: 'image/*', multiple: true }))}
      />
      <IconButton
        size="sm"
        variant="ghost"
        label="分隔線"
        icon={<Minus />}
        onClick={() => run().setHorizontalRule().run()}
      />
      <Rule />
      {mark('復原內文', <Undo2 />, false, () => run().undo().run(), !s.undo)}
      {mark('重做內文', <Redo2 />, false, () => run().redo().run(), !s.redo)}
    </div>
  );
}
