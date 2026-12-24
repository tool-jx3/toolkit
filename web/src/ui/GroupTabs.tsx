/**
 * 群組分頁：同一群組的工具互相切換（一般連結，每個工具仍是獨立網址）。
 * 群組只有一個工具時不顯示。已上線的頁面只列已上線的工具（`groupTabTools`）。
 * 分頁永遠只佔一行：放不下時整列橫向捲動（觸控可滑、鍵盤 Tab 聚焦時自動捲到），開頁時目前的分頁捲進可見範圍。
 * 還有分頁藏在左右兩端外時，那一端淡出（提示可以捲動）；捲到底的那一端不淡出。
 * 最後一個分頁的字整個看得到、只有右邊的內距在外面時也不淡出（不然它的最後一個字會被淡掉）。
 * 開頁捲動時左端對齊到一個完整的分頁（2026-12-13 介面質感第二批）：淡出的範圍裡只剩分頁之間的空白，
 * 不會露出前一個分頁的半個字；目前的分頁在最後幾個時，分頁列尾端補一段空白讓它捲得到。
 */
import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react';
import { GROUPS, getTool, groupTabTools, hrefToTool, type ToolEntry } from '@/registry';
import { cn } from './cn';

export interface GroupTabsProps {
  toolId: string;
  /** 指定分頁清單（預設從 registry 找同群組的工具；元件展示頁用） */
  tools?: readonly ToolEntry[];
  className?: string;
}

/** 淡出的寬度（rem） */
const FADE_REM = 1.5;
const FADE = `${FADE_REM}rem`;

/** 兩端的淡出遮罩（只在那一端還有內容時淡出） */
function fadeMask(left: boolean, right: boolean): CSSProperties | undefined {
  if (!left && !right) return undefined;
  const mask = `linear-gradient(to right, ${left ? 'transparent' : '#000'} 0, #000 ${FADE}, #000 calc(100% - ${FADE}), ${right ? 'transparent' : '#000'} 100%)`;
  return { maskImage: mask, WebkitMaskImage: mask };
}

/** 一個分頁在分頁列裡的位置（px，從分頁列內容的左端算）：外框的左端與寬，和左右內距 */
export interface TabBox {
  left: number;
  width: number;
  padLeft: number;
  padRight: number;
}

/**
 * 開頁時分頁列要捲到哪裡（2026-12-13）：
 * - 目前的分頁在不捲動時就整個看得到（字不在右端淡出的範圍裡）→ 不捲。
 * - 否則捲到「某個分頁的字剛好從左端淡出範圍的右邊開始」的位置（前一個分頁的字剛好在左端外面，淡出的範圍裡只有空白），
 *   取讓目前的分頁整個看得到的最小那一個；目前的分頁比可見寬度還寬時，讓它的字從淡出範圍的右邊開始。
 * - 捲動位置超過內容能捲的範圍時，`tail` 是分頁列尾端要補的空白。
 * `fade`＝淡出的寬度（px），`view`＝分頁列的可見寬度。
 */
export function tabScrollTarget(
  tabs: readonly TabBox[],
  current: number,
  view: number,
  fade: number,
): { scroll: number; tail: number } {
  const cur = tabs[current];
  const last = tabs[tabs.length - 1];
  if (!cur || !last) return { scroll: 0, tail: 0 };
  const content = last.left + last.width;
  if (content <= view) return { scroll: 0, tail: 0 };
  const isLast = current === tabs.length - 1;
  /* 目前的分頁的右端（字的右端）要在可見範圍裡；後面還有分頁時，右端也會淡出，字要留在淡出範圍的左邊 */
  const curRight = isLast ? cur.left + cur.width : cur.left + cur.width - cur.padRight + fade;
  if (curRight <= view) return { scroll: 0, tail: 0 };
  const stop = (t: TabBox) => Math.max(0, Math.round(t.left + t.padLeft - fade));
  let scroll = stop(cur);
  for (let k = 1; k < current; k++) {
    const t = tabs[k];
    if (t && stop(t) + view >= curRight) {
      scroll = stop(t);
      break;
    }
  }
  return { scroll, tail: Math.max(0, Math.ceil(scroll + view - content)) };
}

/** 量分頁列裡每個分頁的位置（從內容的左端算，不受目前的捲動影響） */
function measureTabs(nav: HTMLElement): { tabs: TabBox[]; current: number } {
  const base = nav.getBoundingClientRect().left + nav.clientLeft - nav.scrollLeft;
  const links = [...nav.querySelectorAll<HTMLElement>('li > a')];
  const tabs = links.map((a) => {
    const r = a.getBoundingClientRect();
    const cs = getComputedStyle(a);
    return {
      left: r.left - base,
      width: r.width,
      padLeft: Number.parseFloat(cs.paddingLeft) || 0,
      padRight: Number.parseFloat(cs.paddingRight) || 0,
    };
  });
  return { tabs, current: links.findIndex((a) => a.getAttribute('aria-current') === 'page') };
}

/** 最後一個分頁的字有沒有超出分頁列的右端（只有內距超出時不算） */
function lastTextHidden(nav: HTMLElement): boolean {
  const { tabs } = measureTabs(nav);
  const last = tabs[tabs.length - 1];
  return !!last && last.left + last.width - last.padRight > nav.scrollLeft + nav.clientWidth;
}

/** 淡出的寬度（px） */
function fadePx(): number {
  return FADE_REM * (Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
}

export function GroupTabs({ toolId, tools, className }: GroupTabsProps) {
  const navRef = useRef<HTMLElement>(null);
  const tool = tools?.find((t) => t.id === toolId) ?? getTool(toolId);
  const siblings = tool ? (tools ?? groupTabTools(tool, import.meta.env.DEV)) : [];
  /* 開頁時捲到的位置；使用者自己捲過（滑動、滾輪、Tab 聚焦捲過去）之後是 null，之後不再自動對齊 */
  const aim = useRef<number | null>(0);
  /*
   * 對齊（開頁時；字型載入或版面改變而使用者還沒自己捲過時再對一次）。
   * 尾端的空白直接寫在清單的 style 上（React 不管這個元素的 style），同一個時間點就捲得到，不必等下一次畫面更新。
   */
  const align = () => {
    const nav = navRef.current;
    if (!nav || aim.current === null) return;
    const { tabs, current } = measureTabs(nav);
    if (current < 0) return;
    const t = tabScrollTarget(tabs, current, nav.clientWidth, fadePx());
    const list = nav.firstElementChild as HTMLElement | null;
    if (list) list.style.paddingRight = t.tail ? `${t.tail}px` : '';
    aim.current = t.scroll;
    nav.scrollLeft = t.scroll;
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換工具或分頁清單時重新對齊
  useLayoutEffect(() => {
    aim.current = 0;
    align();
  }, [toolId, siblings.length]);
  const [edges, setEdges] = useState({ left: false, right: false });
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換工具或分頁清單時重新掛上
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const update = () => {
      const max = nav.scrollWidth - nav.clientWidth;
      const left = nav.scrollLeft > 1;
      const right = nav.scrollLeft < max - 1 && lastTextHidden(nav);
      setEdges((e) => (e.left === left && e.right === right ? e : { left, right }));
    };
    /*
     * 使用者自己動過分頁列（滾輪、按住拖、觸控滑、Tab 聚焦捲過去、鍵盤）之後不再自動對齊。
     * 看輸入事件而不是捲動位置：分頁列變寬時瀏覽器會把捲動位置夾回範圍內，那不是使用者捲的
     */
    const userMoved = () => {
      aim.current = null;
    };
    const INPUTS = ['wheel', 'pointerdown', 'touchstart', 'keydown', 'focusin'] as const;
    const onResize = () => {
      align();
      update();
    };
    update();
    nav.addEventListener('scroll', update, { passive: true });
    for (const type of INPUTS) nav.addEventListener(type, userMoved, { passive: true });
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onResize);
    ro?.observe(nav);
    if (nav.firstElementChild) ro?.observe(nav.firstElementChild);
    return () => {
      nav.removeEventListener('scroll', update);
      for (const type of INPUTS) nav.removeEventListener(type, userMoved);
      ro?.disconnect();
    };
  }, [toolId, siblings.length]);
  if (!tool || siblings.length < 2) return null;
  return (
    <nav
      ref={navRef}
      aria-label={`${GROUPS[tool.group].name}工具`}
      data-fade-left={edges.left || undefined}
      data-fade-right={edges.right || undefined}
      style={fadeMask(edges.left, edges.right)}
      className={cn(
        'min-w-0 overflow-x-auto overscroll-x-contain [scrollbar-width:thin]',
        className,
      )}
    >
      <ul className="m-0 flex w-max list-none gap-1 p-0">
        {siblings.map((t) => {
          const current = t.id === tool.id;
          return (
            <li key={t.id}>
              <a
                href={current ? undefined : hrefToTool(t)}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'inline-flex h-7 items-center whitespace-nowrap rounded-md px-2.5 text-sm no-underline',
                  current
                    ? 'bg-accent-soft font-medium text-fg'
                    : 'text-muted hover:bg-surface-2 hover:text-fg',
                )}
              >
                {t.name}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
