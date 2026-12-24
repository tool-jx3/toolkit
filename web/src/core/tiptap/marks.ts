/**
 * Tiptap 的標記（2026-12-24 從 scenario-desk 搬來）：tint 文字顏色、marker 螢光筆、ruby 注音，
 * 以及用 `data-<名稱>` 存屬性的小工具。不含 React。
 */
import { Mark } from '@tiptap/core';
import { TINTS } from './tints';

const oneOf = <T extends string>(list: readonly T[], v: string | null, fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;

/** 用 data-<名稱> 存的屬性 */
export const dataAttr = <T extends string>(name: string, fallback: T, list?: readonly T[]) => ({
  default: fallback,
  parseHTML: (el: HTMLElement) => {
    const v = el.getAttribute(`data-${name}`);
    return list ? oneOf(list, v, fallback) : (v ?? fallback);
  },
  renderHTML: (attrs: Record<string, unknown>) =>
    attrs[name] ? { [`data-${name}`]: String(attrs[name]) } : {},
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
