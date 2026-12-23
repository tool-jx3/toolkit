/**
 * 閱讀區的操作：點段落複製、拖曳選取、Ctrl＋C、滑過時頁面與旁邊的文字一起標出來。
 * 事件都掛在閱讀區上，一份 PDF 有幾千個段落也只有一組監聽器；標示直接寫在元素的 data-* 上，不重畫頁面。
 */
import { type RefObject, useEffect, useRef } from 'react';
import { copyText } from '@/core/files';
import type { Paragraph } from '@/core/pdf/reading/paragraphs';
import { caretAt, rangeIn, selectedText } from './selection';

export interface GestureCallbacks {
  onParagraph: (length: number) => void;
  onSelection: (length: number) => void;
  onFailed: () => void;
}

const COPIED_MS = 2200;
/** 移動超過這麼多才算拖曳（px） */
const DRAG_SLOP = 4;
/** 拖到離上下邊這麼近時自動捲動（px） */
const EDGE = 24;

export function usePageGestures(
  scroller: RefObject<HTMLElement | null>,
  pages: RefObject<HTMLElement | null>,
  paras: readonly Paragraph[],
  callbacks: GestureCallbacks,
  enabled: boolean,
): void {
  const latest = useRef({ paras, callbacks });
  latest.current = { paras, callbacks };

  useEffect(() => {
    const root = pages.current;
    const view = scroller.current;
    if (!enabled || !root || !view) return;
    const life = new AbortController();
    const on = { signal: life.signal };

    /* ---------- 標示 ---------- */
    const mark = (name: 'data-lit' | 'data-copied', para: string | null) => {
      for (const el of root.querySelectorAll(`[${name}]`)) el.removeAttribute(name);
      if (para === null) return;
      for (const el of root.querySelectorAll(`[data-para="${para}"]`)) el.setAttribute(name, '');
    };
    const paraAt = (e: Event) =>
      (e.target as Element | null)?.closest<HTMLElement>('[data-para]')?.dataset.para ?? null;

    root.addEventListener(
      'pointerover',
      (e) => {
        if (!e.buttons) mark('data-lit', paraAt(e));
      },
      on,
    );
    root.addEventListener('pointerleave', () => mark('data-lit', null), on);

    /* ---------- 點段落 ---------- */
    let copiedTimer = 0;
    /** 拖曳結束、或只是取消選取的那一下，不複製段落（會蓋掉剛複製的文字） */
    let skipClick = false;

    root.addEventListener(
      'click',
      async (e) => {
        if (skipClick || rangeIn(root)) {
          skipClick = false;
          return;
        }
        const index = paraAt(e);
        const para = index === null ? undefined : latest.current.paras[Number(index)];
        if (!para) return;
        if (!(await copyText(para.text))) {
          latest.current.callbacks.onFailed();
          return;
        }
        mark('data-copied', index);
        clearTimeout(copiedTimer);
        copiedTimer = window.setTimeout(() => mark('data-copied', null), COPIED_MS);
        latest.current.callbacks.onParagraph(para.text.length);
      },
      on,
    );

    /* ---------- 拖曳選取 ---------- */
    let drag: {
      x: number;
      y: number;
      node: Node;
      offset: number;
      moved: boolean;
      /** 自動捲動的速度（px／次） */
      speed: number;
    } | null = null;
    let scrollTimer = 0;

    const extend = (x: number, y: number) => {
      const caret = drag?.node.isConnected ? caretAt(root, x, y) : null;
      if (drag && caret) {
        getSelection()?.setBaseAndExtent(drag.node, drag.offset, caret.node, caret.offset);
      }
    };
    const stop = () => {
      drag = null;
      clearInterval(scrollTimer);
      scrollTimer = 0;
    };

    root.addEventListener('dragstart', (e) => e.preventDefault(), on);
    root.addEventListener(
      'pointerdown',
      (e) => {
        skipClick = rangeIn(root) !== null;
        /* 選取留在開始的那一邊，另一邊的字不會跟著選到 */
        if (e.button === 0 && !e.shiftKey) {
          const side = (e.target as Element).closest<HTMLElement>('[data-side]')?.dataset.side;
          root.dataset.from = side ?? 'page';
        }
      },
      { ...on, capture: true },
    );
    root.addEventListener(
      'mousedown',
      (e) => {
        if (e.button !== 0 || !(e.target as Element).closest('[data-sheet]')) return;
        const caret = caretAt(root, e.clientX, e.clientY);
        const sel = getSelection();
        if (!caret || !sel) return;
        e.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur();
        const start = { x: e.clientX, y: e.clientY, speed: 0 };
        if (e.shiftKey && rangeIn(root) && sel.anchorNode) {
          drag = { ...start, node: sel.anchorNode, offset: sel.anchorOffset, moved: true };
          extend(e.clientX, e.clientY);
        } else {
          sel.removeAllRanges();
          drag = { ...start, ...caret, moved: false };
        }
      },
      on,
    );
    window.addEventListener(
      'mousemove',
      (e) => {
        if (!drag) return;
        if (!(e.buttons & 1)) {
          stop();
          return;
        }
        if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < DRAG_SLOP) return;
        Object.assign(drag, { moved: true, x: e.clientX, y: e.clientY });
        extend(e.clientX, e.clientY);

        const box = view.getBoundingClientRect();
        const above = e.clientY - (Math.max(box.top, 0) + EDGE);
        const below = e.clientY - (Math.min(box.bottom, innerHeight) - EDGE);
        drag.speed = above < 0 ? Math.max(-40, above / 2) : below > 0 ? Math.min(40, below / 2) : 0;
        if (drag.speed && !scrollTimer) {
          scrollTimer = window.setInterval(() => {
            if (!drag?.speed) return;
            view.scrollTop += drag.speed;
            extend(drag.x, drag.y);
          }, 30);
        }
      },
      on,
    );
    window.addEventListener(
      'mouseup',
      () => {
        if (drag?.moved) {
          skipClick = true;
          /* 在閱讀區外放開時沒有 click，馬上還原 */
          setTimeout(() => {
            skipClick = false;
          }, 0);
        }
        stop();
      },
      on,
    );

    document.addEventListener(
      'copy',
      (e) => {
        const range = rangeIn(root);
        if (!range || !e.clipboardData) return;
        const side = root.dataset.from === 'text' ? 'text' : 'page';
        const text = selectedText(root, range, side, latest.current.paras);
        if (!text) return;
        e.clipboardData.setData('text/plain', text);
        e.preventDefault();
        latest.current.callbacks.onSelection(text.length);
      },
      on,
    );

    return () => {
      life.abort();
      stop();
      clearTimeout(copiedTimer);
    };
  }, [enabled, pages, scroller]);

  /* 段落重新編號之後，舊的標示會落在別的段落上 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: 段落換了才要清
  useEffect(() => {
    for (const el of pages.current?.querySelectorAll('[data-lit], [data-copied]') ?? []) {
      el.removeAttribute('data-lit');
      el.removeAttribute('data-copied');
    }
  }, [paras, pages]);
}
