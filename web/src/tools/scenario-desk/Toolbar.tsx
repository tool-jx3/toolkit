/** 內文的工具列 */
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Baseline,
  Bold,
  Highlighter,
  ImagePlus,
  Italic,
  Languages,
  Link2,
  List,
  ListOrdered,
  Minus,
  PanelTop,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Table2,
  Underline,
  Undo2,
  Zap,
} from 'lucide-react';
import { Popover } from 'radix-ui';
import { type ReactNode, useRef, useState } from 'react';
import { pickFiles } from '@/core/files';
import { Button, cn, IconButton, MenuButton, Select, TextInput } from '@/ui';
import {
  CALLOUT_KINDS,
  CALLOUT_NAMES,
  CARD_KINDS,
  CARD_NAMES,
  type CalloutKind,
  type CardKind,
  TINTS,
  type Tint,
} from './model';
import { TINT_NAMES } from './palette';
import { useDesk, useWork } from './store';

const CARD_HINTS: Record<CardKind, string> = {
  desc: '唸給玩家聽的場景描寫',
  line: 'NPC 說的話',
  info: '調查到的線索、手冊',
  secret: '只給一部分人看的內容',
  cmd: '骰子指令，照原樣送出',
};
const CALLOUT_HINTS: Record<CalloutKind, string> = {
  gm: '真相、內幕；匯出時可以拿掉',
  check: '要擲什麼、成功失敗怎麼辦',
  tip: '帶團時的建議',
  warn: '不能忘記的事',
  fold: '長的補充，可以收起來',
};

/** 把選到的段落包進去；卡片裡只能放文字與清單，包不進去時放一張空的 */
export function insertBlock(e: Editor, type: 'sendCard' | 'callout', kind: string): void {
  const attrs = { kind };
  const { empty } = e.state.selection;
  if (!empty && e.can().wrapIn(type, attrs)) {
    e.chain().focus().wrapIn(type, attrs).run();
    return;
  }
  const here = e.state.selection.$from.parent;
  if (empty && here.isTextblock && here.content.size && e.can().wrapIn(type, attrs)) {
    e.chain().focus().wrapIn(type, attrs).run();
    return;
  }
  e.chain()
    .focus()
    .insertContent({ type, attrs, content: [{ type: 'paragraph' }] })
    .run();
}

function Pop({
  label,
  icon,
  pressed,
  disabled,
  children,
}: {
  label: string;
  icon: ReactNode;
  pressed?: boolean;
  disabled?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <IconButton
          size="sm"
          variant="ghost"
          label={label}
          icon={icon}
          disabled={disabled}
          className={pressed ? 'text-accent' : undefined}
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={6}
          collisionPadding={8}
          aria-label={label}
          className="z-50 w-64 max-w-[calc(100vw-1rem)] rounded-md border border-border bg-surface p-2 text-sm shadow-2"
        >
          {children(() => setOpen(false))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Swatches({ value, onPick }: { value: Tint; onPick: (t: Tint) => void }) {
  return (
    <div className="grid grid-cols-4 gap-1">
      {TINTS.map((t) => (
        <button
          key={t}
          type="button"
          aria-pressed={value === t}
          onClick={() => onPick(t)}
          data-tint={t}
          className={cn(
            'flex flex-col items-center gap-1 rounded-sm border p-1.5 text-xs hover:bg-surface-3 focus-visible:focus-ring',
            value === t ? 'border-accent' : 'border-transparent',
          )}
        >
          <span
            aria-hidden
            className={cn(
              'size-5 rounded-full border border-border-strong',
              t === 'none' ? '' : 'bg-(--k)',
            )}
          />
          {t === 'none' ? '沒有' : TINT_NAMES[t]}
        </button>
      ))}
    </div>
  );
}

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
        placeholder="讀音，例如 ㄊㄨㄟˋ ㄙㄜˋ"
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

/** 連到別頁：選到的字變成連結；沒有選字時放進那一頁的標題 */
function PageLinkForm({ editor, close }: { editor: Editor; close: () => void }) {
  const pages = useWork((s) => s.data.pages);
  const here = useDesk((s) => s.page);
  const [query, setQuery] = useState('');
  const current: string = editor.getAttributes('pageLink').page ?? '';
  const found = pages.filter((p) => p.id !== here && p.title.includes(query.trim()));
  const link = (page: string, title: string) => {
    const mark = { type: 'pageLink', attrs: { page } };
    const chain = editor.chain().focus();
    if (current) chain.extendMarkRange('pageLink').setMark('pageLink', { page }).run();
    else if (!editor.state.selection.empty) chain.setMark('pageLink', { page }).run();
    else chain.insertContent({ type: 'text', text: title || '（沒有標題）', marks: [mark] }).run();
    close();
  };
  return (
    <div className="flex flex-col gap-2">
      <TextInput
        autoFocus
        aria-label="找一頁"
        placeholder="找一頁"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ul className="max-h-60 overflow-y-auto">
        {found.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className={cn(
                'w-full truncate rounded-sm px-2 py-1.5 text-left hover:bg-surface-3 focus-visible:focus-ring',
                p.id === current && 'font-bold text-accent',
              )}
              style={{ paddingLeft: `${0.5 + p.depth}rem` }}
              onClick={() => link(p.id, p.title)}
            >
              {p.title || '（沒有標題）'}
            </button>
          </li>
        ))}
      </ul>
      {found.length ? null : <p className="px-2 text-xs text-muted">沒有符合的頁。</p>}
      {current ? (
        <Button
          size="sm"
          onClick={() => {
            editor.chain().focus().extendMarkRange('pageLink').unsetMark('pageLink').run();
            close();
          }}
        >
          拿掉連結
        </Button>
      ) : null}
    </div>
  );
}

const BLOCKS = [
  { value: 'p', label: '內文' },
  { value: 'h1', label: '大標題' },
  { value: 'h2', label: '中標題' },
  { value: 'h3', label: '小標題' },
] as const;

const Rule = () => <span aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-border" />;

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
      ul: e.isActive('bulletList'),
      ol: e.isActive('orderedList'),
      quote: e.isActive('blockquote'),
      center: e.isActive({ textAlign: 'center' }),
      right: e.isActive({ textAlign: 'right' }),
      tint: (e.getAttributes('tint').color ?? 'none') as Tint,
      marker: (e.getAttributes('marker').color ?? 'none') as Tint,
      ruby: e.isActive('ruby'),
      link: e.isActive('pageLink'),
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
  const mark = (label: string, icon: ReactNode, on: boolean, act: () => void) => (
    <IconButton size="sm" variant="ghost" label={label} icon={icon} pressed={on} onClick={act} />
  );
  return (
    <div
      ref={bar}
      role="toolbar"
      aria-label="內文的格式"
      className="flex flex-wrap items-center gap-0.5 border-border border-b bg-surface px-2 py-1.5"
    >
      <MenuButton
        size="sm"
        variant="primary"
        label="卡片"
        icon={<Zap />}
        menuLabel="放一張送出卡片"
        items={CARD_KINDS.map((k) => ({
          label: CARD_NAMES[k],
          description: CARD_HINTS[k],
          onSelect: then(() => insertBlock(editor, 'sendCard', k)),
        }))}
      />
      <MenuButton
        size="sm"
        label="框"
        icon={<PanelTop />}
        menuLabel="放一個框"
        items={CALLOUT_KINDS.map((k) => ({
          label: CALLOUT_NAMES[k],
          description: CALLOUT_HINTS[k],
          onSelect: then(() => insertBlock(editor, 'callout', k)),
        }))}
      />
      <Rule />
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
      <Pop label="文字顏色" icon={<Baseline />} pressed={s.tint !== 'none'}>
        {(close) => (
          <Swatches
            value={s.tint}
            onPick={(color) => {
              if (color === 'none') run().unsetMark('tint').run();
              else run().setMark('tint', { color }).run();
              close();
            }}
          />
        )}
      </Pop>
      <Pop label="螢光筆" icon={<Highlighter />} pressed={s.marker !== 'none'}>
        {(close) => (
          <Swatches
            value={s.marker}
            onPick={(color) => {
              if (color === 'none') run().unsetMark('marker').run();
              else run().setMark('marker', { color }).run();
              close();
            }}
          />
        )}
      </Pop>
      <Pop
        label={s.empty && !s.ruby ? '注音（先選字）' : '注音'}
        icon={<Languages />}
        pressed={s.ruby}
        disabled={s.empty && !s.ruby}
      >
        {(close) => <RubyForm editor={editor} close={close} />}
      </Pop>
      <Pop label="連到別頁" icon={<Link2 />} pressed={s.link}>
        {(close) => <PageLinkForm editor={editor} close={close} />}
      </Pop>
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
      <IconButton
        size="sm"
        variant="ghost"
        label="復原內文"
        icon={<Undo2 />}
        disabled={!s.undo}
        onClick={() => run().undo().run()}
      />
      <IconButton
        size="sm"
        variant="ghost"
        label="重做內文"
        icon={<Redo2 />}
        disabled={!s.redo}
        onClick={() => run().redo().run()}
      />
    </div>
  );
}
