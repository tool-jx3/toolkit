/** 原稿的一章：章名、內文、加記號的按鈕 */
import { BookOpen, ChevronDown, GripVertical, SeparatorHorizontal, Trash2 } from 'lucide-react';
import { type ReactNode, type Ref, useMemo, useRef } from 'react';
import { cn, IconButton, MenuButton, TextInput } from '@/ui';
import {
  type HighlightLine,
  HighlightTextArea,
  type HighlightTextAreaHandle,
} from '@/ui/HighlightTextArea';
import { NOTATION } from './markup';
import { BODY_MAX, type Chapter, tool } from './model';

interface Wrap {
  label: string;
  before: string;
  after: string;
  /** 加上之後選起來的地方：內文、或後半記號裡的字 */
  select?: { from: number; length: number };
}
const pair = (label: string, tag: string, value = ''): Wrap => ({
  label,
  before: `[${tag}${value}]`,
  after: `[/${tag}]`,
});

const RUBY: Wrap = {
  label: '注音',
  before: '｜',
  after: '《讀音》',
  select: { from: 1, length: 2 },
};
const DOTS: Wrap = { label: '著重號', before: '《《', after: '》》' };
const SIZES = [0.7, 0.85, 1.3, 1.6, 2].map((n) => pair(`${n} 倍`, '大小', `=${n}`));
const SHIFTS = (['上', '下', '左', '右'] as const).map((d) => pair(`往${d}`, '偏移', `=${d},0.3`));

const EFFECTS = [
  { wrap: pair('粗體', '粗體') },
  { wrap: pair('塗黑', '塗黑'), description: '印成黑塊，PDF 裡也找不到原本的字' },
  { wrap: pair('反白', '反白'), description: '黑底白字' },
  { wrap: pair('鏡像', '鏡像'), description: '左右翻過來' },
];

/** 原稿上色：記號用主色，字照舊 */
function paint(body: string): HighlightLine[] {
  const plain = body.length > 120_000;
  return body.split('\n').map((line) => {
    if (plain) return { content: line };
    const parts: ReactNode[] = [];
    let last = 0;
    const mark = (at: number, text: string) =>
      parts.push(
        <span key={at} className="text-accent">
          {text}
        </span>,
      );
    for (const m of line.matchAll(NOTATION)) {
      const at = m.index;
      parts.push(line.slice(last, at));
      if (m[2]) {
        mark(at, m[0][0]);
        parts.push(m[1]);
        mark(at + 1 + m[1].length, m[2]);
      } else mark(at, m[0]);
      last = at + m[0].length;
    }
    return { content: parts.length ? [...parts, line.slice(last)] : line };
  });
}

export function ChapterCard({
  chapter,
  index,
  open,
  onOpen,
  onRemove,
  onPage,
  page,
  chars,
  area,
}: {
  chapter: Chapter;
  index: number;
  open: boolean;
  onOpen: (open: boolean) => void;
  onRemove: () => void;
  onPage: (src: number) => void;
  /** 這一章從第幾頁開始（印在頁面上的號碼） */
  page: number | null;
  chars: number;
  area: Ref<HighlightTextAreaHandle>;
}) {
  const inner = useRef<HighlightTextAreaHandle>(null);
  const lines = useMemo(() => (open ? paint(chapter.body) : []), [open, chapter.body]);
  const name = chapter.title.trim() || `第 ${index + 1} 章`;
  const set = (patch: Partial<Chapter>) =>
    tool.edit((d) => {
      const c = d.chapters.find((x) => x.id === chapter.id);
      if (c) Object.assign(c, patch);
    });
  /* 從選單按的：等選單關好、焦點還完再改，不然選好的地方會被還焦點蓋掉 */
  const later = (w: Wrap) => setTimeout(() => wrap(w), 30);
  const wrap = (w: Wrap) => {
    const t = inner.current?.textarea;
    if (!t) return;
    const { selectionStart: s, selectionEnd: e } = t;
    const mid = t.value.slice(s, e) || '字';
    inner.current?.insertText(w.before + mid + w.after, s, e);
    const from = s + w.before.length;
    if (w.select) {
      const at = from + mid.length + w.select.from;
      t.setSelectionRange(at, at + w.select.length);
    } else t.setSelectionRange(from, from + mid.length);
  };
  const line = (text: string) => {
    const t = inner.current?.textarea;
    if (!t) return;
    const at = t.selectionStart;
    const head = at > 0 && t.value[at - 1] !== '\n' ? '\n' : '';
    const tail = t.value[at] !== '\n' ? '\n' : '';
    inner.current?.insertText(`${head}${text}${tail}`, at, at);
  };
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="chapter">
      <div className="flex min-w-0 items-center gap-1">
        <span
          data-drag-handle
          aria-hidden
          className="inline-flex shrink-0 cursor-grab touch-none text-muted [&_svg]:size-4"
        >
          <GripVertical />
        </span>
        <IconButton
          size="sm"
          label={open ? `收起「${name}」` : `打開「${name}」`}
          aria-expanded={open}
          icon={<ChevronDown className={cn('transition-transform', !open && '-rotate-90')} />}
          onClick={() => onOpen(!open)}
        />
        <TextInput
          aria-label={`第 ${index + 1} 章的章名`}
          placeholder={`第 ${index + 1} 章（章名）`}
          className="min-w-0 flex-1"
          maxLength={200}
          value={chapter.title}
          onFocus={tool.gesture.begin}
          onBlur={tool.gesture.commit}
          onChange={(e) => set({ title: e.target.value })}
        />
        <IconButton size="sm" label={`刪除「${name}」`} icon={<Trash2 />} onClick={onRemove} />
      </div>
      {open ? (
        <>
          <div
            className="flex min-w-0 flex-wrap items-center gap-1"
            role="toolbar"
            aria-label="加記號"
          >
            <MenuButton
              size="sm"
              label="注音"
              title="選好字再按"
              items={[
                {
                  label: '注音、讀音',
                  description: '｜漢字《讀音》，字的旁邊',
                  onSelect: () => later(RUBY),
                },
                {
                  label: '著重號',
                  description: '《《這樣》》，每個字旁邊一點',
                  onSelect: () => later(DOTS),
                },
              ]}
            />
            <MenuButton
              size="sm"
              label="大小"
              items={SIZES.map((w) => ({ label: w.label, onSelect: () => later(w) }))}
            />
            <MenuButton
              size="sm"
              label="偏移"
              items={SHIFTS.map((w, i) => ({
                label: w.label,
                description: i ? undefined : '越後面的字偏得越遠',
                onSelect: () => later(w),
              }))}
            />
            <MenuButton
              size="sm"
              label="效果"
              items={EFFECTS.map(({ wrap: w, description }) => ({
                label: w.label,
                description,
                onSelect: () => later(w),
              }))}
            />
            <IconButton
              size="sm"
              label="換頁"
              icon={<SeparatorHorizontal />}
              onClick={() => line('[換頁]')}
            />
            <IconButton
              size="sm"
              label="看游標在哪一頁"
              icon={<BookOpen />}
              onClick={() => onPage(inner.current?.textarea?.selectionStart ?? 0)}
            />
          </div>
          <HighlightTextArea
            ref={(h) => {
              inner.current = h;
              if (typeof area === 'function') area(h);
            }}
            aria-label={`「${name}」的內文`}
            placeholder="貼上內文"
            className="h-72 min-h-32 w-full resize-y rounded-md border border-border bg-surface focus-within:border-accent"
            textClassName="p-3 text-[15px] leading-[1.8]"
            spellCheck={false}
            maxLength={BODY_MAX}
            value={chapter.body}
            lines={lines}
            onFocus={tool.gesture.begin}
            onBlur={tool.gesture.commit}
            onChange={(e) => set({ body: e.target.value })}
          />
        </>
      ) : null}
      <p className="m-0 text-muted text-xs tabular-nums">
        {chars.toLocaleString('en-US')} 字{page === null ? '' : `，從第 ${page} 頁開始`}
      </p>
    </div>
  );
}
