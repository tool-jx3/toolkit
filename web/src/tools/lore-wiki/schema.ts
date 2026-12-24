/** 內文可以放什麼（Tiptap 的節點與標記）；讀起來的樣子在 render.ts */
import { type Extensions, Mark, mergeAttributes, Node } from '@tiptap/core';
import { TableKit } from '@tiptap/extension-table';
import { TextAlign } from '@tiptap/extension-text-align';
import { StarterKit } from '@tiptap/starter-kit';
import { dataAttr, MarkerMark, RubyMark, TintMark } from '@/core/tiptap/marks';
import { TINTS } from '@/core/tiptap/tints';
import { newAbilities, PANEL_KINDS } from './blocks';
import { TEXT_SIZES } from './render';

/** 陣列、數字：整個寫成 JSON 放在 data-<名稱>，在編輯器裡複製貼上才不會掉 */
const jsonAttr = <T>(name: string, fallback: T) => ({
  default: fallback,
  parseHTML: (el: HTMLElement): T => {
    try {
      return (JSON.parse(el.getAttribute(`data-${name}`) ?? '') as T) ?? fallback;
    } catch {
      return fallback;
    }
  },
  renderHTML: (a: Record<string, unknown>) => ({ [`data-${name}`]: JSON.stringify(a[name]) }),
});

const atom = (name: string, attrs: Record<string, unknown>) =>
  Node.create({
    name,
    group: 'block',
    atom: true,
    draggable: true,
    addAttributes: () => attrs as never,
    parseHTML: () => [{ tag: `div[data-lw="${name}"]` }],
    renderHTML: ({ HTMLAttributes }) => [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-lw': name }),
    ],
  });

export const Panel = Node.create({
  name: 'panel',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes: () => ({
    kind: dataAttr('kind', 'fold', PANEL_KINDS),
    title: dataAttr('title', ''),
    sub: dataAttr('sub', ''),
    open: jsonAttr('open', false),
    tint: dataAttr('tint', 'none', TINTS),
  }),
  parseHTML: () => [{ tag: 'section[data-panel]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'section',
    mergeAttributes(HTMLAttributes, { 'data-panel': '' }),
    0,
  ],
});
export const Note = Node.create({
  name: 'note',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({ text: dataAttr('text', '') }),
  parseHTML: () => [{ tag: 'sup[data-lw-note]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'sup',
    mergeAttributes(HTMLAttributes, { 'data-lw-note': '' }),
    '註',
  ],
});
export const Picture = atom('picture', {
  asset: dataAttr('asset', ''),
  alt: dataAttr('alt', ''),
  width: jsonAttr('width', 60),
  align: dataAttr('align', 'center', ['left', 'center', 'right']),
  w: jsonAttr('w', 0),
  h: jsonAttr('h', 0),
});
const start = newAbilities();
export const AbilitiesBlock = atom('abilities', {
  title: dataAttr('title', start.title),
  style: dataAttr('style', start.style, ['radar', 'bars']),
  max: jsonAttr('max', start.max),
  labels: jsonAttr('labels', start.labels),
  sets: jsonAttr('sets', start.sets),
});
export const TimelineBlock = atom('timeline', { rows: jsonAttr('rows', [{ when: '', what: '' }]) });
export const PageListBlock = atom('pageList', {
  kind: dataAttr('kind', 'chara'),
  tag: dataAttr('tag', ''),
});
export const ChartBlock = atom('chartView', { chart: dataAttr('chart', '') });

export const MaskMark = Mark.create({
  name: 'mask',
  inclusive: false,
  parseHTML: () => [{ tag: 'span[data-mask]' }],
  renderHTML: () => ['span', { 'data-mask': '' }, 0],
});
export const SizeMark = Mark.create({
  name: 'textSize',
  addAttributes: () => ({ size: dataAttr('size', 'lg', TEXT_SIZES) }),
  parseHTML: () => [{ tag: 'span[data-size]' }],
  renderHTML: ({ HTMLAttributes }) => ['span', HTMLAttributes, 0],
});

export interface Blocks {
  panel: Node;
  note: Node;
  picture: Node;
  abilities: Node;
  timeline: Node;
  pageList: Node;
  chart: Node;
}
export const PLAIN_BLOCKS: Blocks = {
  panel: Panel,
  note: Note,
  picture: Picture,
  abilities: AbilitiesBlock,
  timeline: TimelineBlock,
  pageList: PageListBlock,
  chart: ChartBlock,
};
/** 區塊在編輯器裡的樣子（NodeView）由 Blocks.tsx 另外給 */
export const extensionsWith = (b: Blocks): Extensions => [
  StarterKit.configure({
    code: false,
    codeBlock: false,
    heading: { levels: [1, 2, 3] },
    link: { openOnClick: false, autolink: true, defaultProtocol: 'https' },
    dropcursor: { width: 2, color: 'var(--accent)' },
    undoRedo: { depth: 200 },
  }),
  TextAlign.configure({ types: ['heading', 'paragraph'], alignments: ['left', 'center', 'right'] }),
  TableKit.configure({ table: { resizable: false } }),
  TintMark,
  MarkerMark,
  RubyMark,
  SizeMark,
  MaskMark,
  ...Object.values(b),
];
