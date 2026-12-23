/** 合併 className（略過 false／null／undefined） */
export function cn(...parts: (string | false | null | undefined | 0)[]): string {
  return parts.filter(Boolean).join(' ');
}

/**
 * className 裡有沒有指定寬度（w-*、size-*、flex-1）。
 * 元件預設 w-full；呼叫端給了寬度時就不要再加 w-full，避免兩個寬度互相衝突。
 */
export function hasWidthClass(className?: string): boolean {
  return !!className && /(^|\s)(w-|size-|flex-1(\s|$))/.test(className);
}

/** 呼叫端沒有指定寬度時才補 w-full */
export const fullWidthUnless = (className?: string): string =>
  hasWidthClass(className) ? '' : 'w-full';

/**
 * 可以點的卡片（範本卡、ThumbChoice、首頁的工具卡）：滑鼠移上去浮起 1 px、出現柔和陰影（`--shadow-lift`）。
 * 設定減少動態時只出現陰影、不移動；停用的卡片不浮起。2026-12-13 介面質感第一批。
 * 和卡片自己的 `transition-colors` 一起用時拿掉那個（這裡的 `transition` 已經包含顏色）。
 */
export const LIFT_ON_HOVER =
  'transition duration-(--duration-fast) not-disabled:hover:shadow-lift motion-safe:not-disabled:hover:-translate-y-px';

/**
 * 浮起的選取（2026-12-13 介面質感第二批）：選取中的選項是軌道上浮起的一顆按鈕——`--surface-raised` 底、1 px 主色框、
 * 主色粗體字、淡陰影，取代實心主色（畫面上的實心色塊只留給主要按鈕）。沒選的選項給 1 px 透明框（`border border-transparent`），
 * 選取時尺寸不變。九宮格位置（AnchorPicker、AnchorGrid）用它；Segmented 用 `data-[state=on]:` 的同一組（Segmented.tsx 的 SEGMENT_ON）。
 * 工具自己寫的單選按鈕組也可以用（例：`cn('border border-transparent', on ? RAISED_SELECTED : 'text-muted')`）。
 */
export const RAISED_SELECTED = 'border-accent bg-surface-raised font-bold text-accent shadow-1';

/**
 * 按下的切換鈕、選取中的小按鈕（2026-12-13 介面質感第二批）：淡主色底、主色框、主色字（再加 `border` 才有框）。
 * `Button`／`IconButton` 的 `pressed` 就是這一組；工具自己寫的切換鈕、標籤篩選、選項小按鈕也用它，不要用實心的
 * `bg-accent text-accent-contrast`（實心主色只留給主要按鈕）。
 * 例：`cn('rounded-full border px-2.5', on ? PRESSED_CLASS : 'border-border bg-surface-2')`
 */
export const PRESSED_CLASS = 'border-accent bg-accent-soft text-accent-hover';

/**
 * 區塊標題（Section 的標題、和 Section 同一層的卡片標題：ExportPanel、TextOutputPanel、PostEditor）：14 px、700
 * （2026-12-13 介面質感第二批；以前 13 px、600，和欄位標籤 13 px、500 幾乎分不出來）。欄位標籤照舊。
 */
export const SECTION_TITLE_CLASS = 'text-base font-bold text-fg';
