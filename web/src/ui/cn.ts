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
