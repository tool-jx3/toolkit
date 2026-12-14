/**
 * 頁首的「匯出」捷徑（2026-12-13 介面質感第四批）：`ExportPanel` 給 `headerShortcut` 時把自己登記到 UiProvider，
 * 頁首（ToolHeader）就出現一顆「匯出」按鈕——按了把匯出區捲進畫面，焦點放在匯出區的第一個控制項（都停用時放在標題）。
 * - 不是實心主色：主要動作是匯出區裡的匯出、下載鈕；這顆只是捷徑（一般按鈕，和「專案」選單同一種）。
 * - **頁首不會變高**：量過頁首再決定樣子——放得下時「圖示＋匯出」，不然只有圖示（名稱照舊），還是放不下就不顯示
 *   （和第二批的自動儲存膠囊同一種做法；量的時候膠囊當成一行字，量完再替膠囊選一次）。
 * - 減少動態時直接跳過去，不平滑捲動。
 * 沒有登記（不給 `headerShortcut`、匯出區沒有掛上去）時頁首和以前一樣。
 */
import { Download } from 'lucide-react';
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { buttonClass } from './Button';
import { cn } from './cn';
import { Tooltip } from './Tooltip';

/** 登記的匯出區 */
export interface ExportShortcutTarget {
  /** 匯出區的外框（捲動的對象） */
  element: HTMLElement;
  /** 匯出區的標題（控制項都停用時焦點放這裡） */
  heading: HTMLElement | null;
}

/** 這一頁登記的匯出區（一頁有好幾個時用最先登記的那一個） */
export interface ExportShortcutRegistry {
  add: (target: ExportShortcutTarget) => () => void;
  current: () => ExportShortcutTarget | null;
  subscribe: (listener: () => void) => () => void;
}

export function createExportShortcutRegistry(): ExportShortcutRegistry {
  let list: ExportShortcutTarget[] = [];
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const l of listeners) l();
  };
  return {
    add: (target) => {
      list = [...list, target];
      emit();
      return () => {
        list = list.filter((t) => t !== target);
        emit();
      };
    },
    current: () => list[0] ?? null,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

const ExportShortcutContext = createContext<ExportShortcutRegistry | null>(null);

/** UiProvider 用：一頁一份登記表 */
export function ExportShortcutProvider({ children }: { children: ReactNode }) {
  const [registry] = useState(createExportShortcutRegistry);
  return (
    <ExportShortcutContext.Provider value={registry}>{children}</ExportShortcutContext.Provider>
  );
}

/** ExportPanel 用：enabled 時把匯出區登記上去（卸載、關掉時拿掉） */
export function useExportShortcutRegistration(
  enabled: boolean,
  element: { current: HTMLElement | null },
  heading: { current: HTMLElement | null },
): void {
  const registry = useContext(ExportShortcutContext);
  useEffect(() => {
    const el = element.current;
    if (!enabled || !registry || !el) return;
    return registry.add({ element: el, heading: heading.current });
  }, [enabled, registry, element, heading]);
}

const noSubscribe = () => () => {};
const noTarget = () => null;

/** 目前登記的匯出區（沒有 UiProvider 或沒有登記時 null） */
export function useExportShortcutTarget(): ExportShortcutTarget | null {
  const registry = useContext(ExportShortcutContext);
  return useSyncExternalStore(
    registry?.subscribe ?? noSubscribe,
    registry?.current ?? noTarget,
    noTarget,
  );
}

const FOCUSABLE =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/** 匯出區裡第一個可以用 Tab 到的控制項（停用的、看不到的不算） */
export function firstControl(root: HTMLElement): HTMLElement | null {
  for (const el of root.querySelectorAll<HTMLElement>(FOCUSABLE)) {
    if (el.tabIndex < 0) continue;
    if ((el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') continue;
    if (!el.getClientRects().length) continue;
    return entryItem(el);
  }
  return null;
}

/** 「整組只有一個 Tab 停留點」的容器（Radix 的分段選擇、工具列、分頁列…） */
const ROVING_GROUP = '[role="radiogroup"], [role="toolbar"], [role="tablist"], [role="listbox"]';
const ROVING_ITEM = '[role="radio"], [role="tab"], [role="option"], button';

/**
 * 容器拿到焦點時，Radix 會再把焦點交給裡面選中的那一項（呼叫 `focus()`，沒有 `preventScroll`，瀏覽器就直接跳過去、
 * 平滑捲動被打斷）。所以直接找那一項：選中的（`aria-checked`、`aria-selected`、`data-state="on"`），沒有時第一個能用的。
 * 不是這種容器時照原樣。
 */
export function entryItem(el: HTMLElement): HTMLElement {
  if (!el.matches(ROVING_GROUP)) return el;
  const items = [...el.querySelectorAll<HTMLElement>(ROVING_ITEM)].filter(
    (i) =>
      !(i as HTMLButtonElement).disabled &&
      i.getAttribute('aria-disabled') !== 'true' &&
      i.getClientRects().length > 0,
  );
  return (
    items.find(
      (i) =>
        i.getAttribute('aria-checked') === 'true' ||
        i.getAttribute('aria-selected') === 'true' ||
        i.getAttribute('data-state') === 'on',
    ) ??
    items[0] ??
    el
  );
}

/**
 * 捲到匯出區並給焦點：先開始捲動（減少動態時直接跳過去，不然平滑捲動），再把焦點放在第一個控制項（都停用時放在標題），
 * `preventScroll`——焦點不會讓瀏覽器自己跳過去、打斷平滑捲動。
 */
export function revealExportPanel(target: ExportShortcutTarget): void {
  const reduce =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const focus = firstControl(target.element) ?? target.heading ?? target.element;
  target.element.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  focus.focus({ preventScroll: true });
}

/** 按鈕的樣子：完整（圖示＋字）、只有圖示、不顯示 */
export type ExportShortcutFit = 'full' | 'icon' | 'hidden';

/** 頁首裡的自動儲存膠囊（ProjectMenu；量的時候當成一行字） */
const PILL = '[role="status"][data-tone]';

/**
 * 量頁首決定按鈕的樣子：頁首「沒有這顆按鈕、膠囊是一行字」時的高度與寬度是上限（＝改版前的頁首，第二批的膠囊只在不變高時才出現），
 * 依序試「完整」「只有圖示」，不比上限高、也不讓頁首橫向凸出去的就用；都不行就不顯示。最後再替膠囊選一次（膠囊不讓頁首變高才用膠囊，規則和
 * ProjectMenu 自己量的一樣，所以兩邊不會互相改來改去）。量的時候頁首裡捲過的元素（群組分頁列）量完放回原位。
 */
export function fitExportShortcut(button: HTMLElement): ExportShortcutFit {
  const header = button.closest('header');
  if (!header) return 'full';
  const scrolled = [...header.querySelectorAll<HTMLElement>('*')]
    .filter((e) => e.scrollLeft !== 0)
    .map((e) => [e, e.scrollLeft] as const);
  const pill = header.querySelector<HTMLElement>(PILL);
  const pillShown = !!pill && getComputedStyle(pill).display !== 'none';
  const height = () => header.getBoundingClientRect().height;
  /* 頁首橫向溢出的寬度（窄畫面時右邊的按鈕列不換行、整列太寬時會凸出頁首；群組分頁列自己捲動，不算） */
  const width = () => header.scrollWidth;
  const set = (fit: ExportShortcutFit) => button.setAttribute('data-fit', fit);
  if (pillShown) pill.setAttribute('data-compact', '');
  set('hidden');
  const limit = height() + 0.5;
  const wide = width() + 0.5;
  let fit: ExportShortcutFit = 'hidden';
  for (const f of ['full', 'icon'] as const) {
    set(f);
    if (height() <= limit && width() <= wide) {
      fit = f;
      break;
    }
  }
  set(fit);
  if (pillShown) {
    const plain = height();
    pill.removeAttribute('data-compact');
    if (height() > plain + 0.5) pill.setAttribute('data-compact', '');
  }
  for (const [e, left] of scrolled) e.scrollLeft = left;
  return fit;
}

/** 開頁、視窗或頁首的大小變了（字型載入、按鈕增減）時再量一次 */
function useShortcutFit(ref: { current: HTMLElement | null }, active: boolean) {
  useLayoutEffect(() => {
    if (active && ref.current) fitExportShortcut(ref.current);
  }, [active, ref]);
  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    let frame = 0;
    /* 下一格再量：不在 ResizeObserver 的回呼裡改版面 */
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fitExportShortcut(el));
    };
    window.addEventListener('resize', schedule);
    const header = el.closest('header');
    const ro =
      header && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    if (header) ro?.observe(header);
    void document.fonts?.ready.then(schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      ro?.disconnect();
    };
  }, [active, ref]);
}

export const EXPORT_SHORTCUT_LABEL = '前往匯出區';

/** 頁首的「匯出」按鈕（ToolHeader 用；沒有登記的匯出區時不畫） */
export function ExportShortcutButton() {
  const target = useExportShortcutTarget();
  const ref = useRef<HTMLButtonElement>(null);
  useShortcutFit(ref, !!target);
  if (!target) return null;
  return (
    <Tooltip content={EXPORT_SHORTCUT_LABEL}>
      <button
        ref={ref}
        type="button"
        aria-label={EXPORT_SHORTCUT_LABEL}
        data-export-shortcut=""
        onClick={() => revealExportPanel(target)}
        className={cn(
          buttonClass('secondary', 'sm'),
          'data-[fit=hidden]:hidden data-[fit=icon]:w-7 data-[fit=icon]:px-0',
        )}
      >
        <Download aria-hidden className="size-4" />
        <span className="[[data-fit=icon]>&]:hidden">匯出</span>
      </button>
    </Tooltip>
  );
}
