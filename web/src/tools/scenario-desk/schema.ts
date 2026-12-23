/**
 * 內文可以放什麼（Tiptap 的節點與標記）。不含 React 的部分：讀檔、搜尋取代、單元測試也用同一份。
 * - sendCard：送出卡片——主持時按一下就複製或送到 Discord 的一段。
 * - callout：框（主持人專用、檢定、提示、注意、可以收起來的補充）。
 * - picture：圖片（內容在資產庫，這裡只記 id）。
 * - 標記：tint 文字顏色、marker 螢光筆、ruby 注音、pageLink 連到別頁。
 */
import { type Extensions, getSchema, Mark, mergeAttributes, Node } from '@tiptap/core';
import { TableKit } from '@tiptap/extension-table';
import { TextAlign } from '@tiptap/extension-text-align';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { StarterKit } from '@tiptap/starter-kit';
import { CALLOUT_KINDS, CARD_KINDS, type CalloutKind, type CardKind, newId, TINTS } from './model';

export interface CardAttrs {
  id: string;
  kind: CardKind;
  title: string;
  /** 說話者的 id；空白＝沒有指定 */
  speaker: string;
  /** 送出的地方的 id；空白＝跟第一個 */
  channel: string;
}

export interface CalloutAttrs {
  kind: CalloutKind;
  title: string;
  folded: boolean;
}

export interface PictureAttrs {
  asset: string;
  alt: string;
  /** 佔內文寬度的 % */
  width: number;
}

const oneOf = <T extends string>(list: readonly T[], v: string | null, fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;

/** 用 data-<名稱> 存的屬性 */
const dataAttr = <T extends string>(name: string, fallback: T, list?: readonly T[]) => ({
  default: fallback,
  parseHTML: (el: HTMLElement) => {
    const v = el.getAttribute(`data-${name}`);
    return list ? oneOf(list, v, fallback) : (v ?? fallback);
  },
  renderHTML: (attrs: Record<string, unknown>) =>
    attrs[name] ? { [`data-${name}`]: String(attrs[name]) } : {},
});

const SIMPLE_BLOCKS = '(paragraph | bulletList | orderedList)+';

export const SendCard = Node.create({
  name: 'sendCard',
  group: 'block',
  content: SIMPLE_BLOCKS,
  defining: true,
  isolating: true,
  draggable: true,
  addAttributes() {
    return {
      id: dataAttr('id', ''),
      kind: dataAttr<CardKind>('kind', 'desc', CARD_KINDS),
      title: dataAttr('title', ''),
      speaker: dataAttr('speaker', ''),
      channel: dataAttr('channel', ''),
    };
  },
  parseHTML: () => [{ tag: 'section[data-card]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'section',
    mergeAttributes(HTMLAttributes, { 'data-card': '' }),
    0,
  ],
  /** 卡片的 id 不能重複（複製貼上、拆開都會重複）：後面的換成新的 */
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('cardIds'),
        props: {
          /* 貼上的卡片一律是新的卡片，不會繼承「送過了」 */
          transformPastedHTML: (html) => html.replace(/ data-id="[^"]*"/g, ''),
        },
        appendTransaction: (trs, _before, state) => {
          if (!trs.some((t) => t.docChanged)) return null;
          const seen = new Set<string>();
          const tr = state.tr;
          state.doc.descendants((node, pos) => {
            if (node.type.name !== 'sendCard') return true;
            const id = node.attrs.id as string;
            if (!id || seen.has(id)) {
              const fresh = newId('d');
              seen.add(fresh);
              tr.setNodeAttribute(pos, 'id', fresh);
            } else seen.add(id);
            return false;
          });
          return tr.docChanged ? tr.setMeta('addToHistory', false) : null;
        },
      }),
    ];
  },
});

export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes() {
    return {
      kind: dataAttr<CalloutKind>('kind', 'gm', CALLOUT_KINDS),
      title: dataAttr('title', ''),
      folded: {
        default: false,
        parseHTML: (el: HTMLElement) => el.hasAttribute('data-folded'),
        renderHTML: (a: Record<string, unknown>) => (a.folded ? { 'data-folded': '' } : {}),
      },
    };
  },
  parseHTML: () => [{ tag: 'aside[data-callout]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'aside',
    mergeAttributes(HTMLAttributes, { 'data-callout': '' }),
    0,
  ],
});

export const Picture = Node.create({
  name: 'picture',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      asset: dataAttr('asset', ''),
      alt: {
        default: '',
        parseHTML: (el: HTMLElement) => el.getAttribute('alt') ?? '',
        renderHTML: (a: Record<string, unknown>) => ({ alt: String(a.alt ?? '') }),
      },
      width: {
        default: 60,
        parseHTML: (el: HTMLElement) => {
          const v = Number(el.getAttribute('data-width'));
          return v >= 10 && v <= 100 ? v : 60;
        },
        renderHTML: (a: Record<string, unknown>) => ({ 'data-width': String(a.width) }),
      },
    };
  },
  parseHTML: () => [{ tag: 'img[data-asset]' }],
  renderHTML: ({ HTMLAttributes }) => ['img', HTMLAttributes],
});

/** 屬性一律由 parseHTML 讀：Tiptap 會用它蓋掉規則自己的 getAttrs */
const tintMark = (name: 'tint' | 'marker', attr: string, also: readonly string[] = []) =>
  Mark.create({
    name,
    addAttributes() {
      return {
        color: {
          default: 'red',
          parseHTML: (el: HTMLElement) =>
            oneOf(TINTS, el.getAttribute(attr), el.hasAttribute(attr) ? 'red' : 'yellow'),
          renderHTML: () => ({}),
        },
      };
    },
    parseHTML: () => [`span[${attr}]`, ...also].map((tag) => ({ tag })),
    renderHTML: ({ mark }) => ['span', { [attr]: mark.attrs.color }, 0],
  });

export const TintMark = tintMark('tint', 'data-tint');
export const MarkerMark = tintMark('marker', 'data-marker', ['mark']);

function rubyPart(el: HTMLElement, reading: boolean): string {
  if (reading) return [...el.querySelectorAll('rt')].map((x) => x.textContent).join('');
  const copy = el.cloneNode(true) as HTMLElement;
  for (const x of copy.querySelectorAll('rt, rp')) x.remove();
  return copy.textContent ?? '';
}

/** 注音：讀音記在屬性裡，用 CSS 畫在字的上面（編輯時游標不會跑進讀音）；匯出時換成真正的 <ruby> */
export const RubyMark = Mark.create({
  name: 'ruby',
  inclusive: false,
  excludes: 'ruby',
  addAttributes() {
    return {
      rt: {
        ...dataAttr('rt', ''),
        parseHTML: (el: HTMLElement) => el.getAttribute('data-rt') ?? rubyPart(el, true),
      },
    };
  },
  parseHTML: () => [
    { tag: 'span[data-rt]' },
    /* 網頁的注音：讀音收進屬性，本文字留下 */
    {
      tag: 'ruby',
      contentElement: (el) => {
        const base = (el as HTMLElement).cloneNode(false) as HTMLElement;
        base.textContent = rubyPart(el as HTMLElement, false);
        return base;
      },
    },
  ],
  renderHTML: ({ HTMLAttributes }) => ['span', HTMLAttributes, 0],
});

export const PageLinkMark = Mark.create({
  name: 'pageLink',
  inclusive: false,
  addAttributes() {
    return { page: dataAttr('page', '') };
  },
  parseHTML: () => [{ tag: 'span[data-page]' }],
  renderHTML: ({ HTMLAttributes }) => ['span', HTMLAttributes, 0],
});

/** 卡片與圖片的畫面由編輯器另外給（NodeView） */
export function extensionsWith(card: Node, callout: Node, picture: Node): Extensions {
  return [
    StarterKit.configure({
      code: false,
      codeBlock: false,
      heading: { levels: [1, 2, 3] },
      link: { openOnClick: false, autolink: true, defaultProtocol: 'https' },
      dropcursor: { width: 2, color: 'var(--accent)' },
      undoRedo: { depth: 200 },
    }),
    TextAlign.configure({
      types: ['heading', 'paragraph'],
      alignments: ['left', 'center', 'right'],
    }),
    TableKit.configure({ table: { resizable: false } }),
    TintMark,
    MarkerMark,
    RubyMark,
    PageLinkMark,
    card,
    callout,
    picture,
  ];
}

export const baseExtensions = extensionsWith(SendCard, Callout, Picture);
export const schema = getSchema(baseExtensions);
