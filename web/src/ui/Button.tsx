/**
 * 按鈕與圖示按鈕。圖示按鈕一定要給 label（會成為 aria-label 與提示文字）。
 */
import { Loader2 } from 'lucide-react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cn, PRESSED_CLASS } from './cn';
import { Tooltip } from './Tooltip';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * 各變體的底色、字色、框。`press:`＝按著的時候（沒有停用）：底色比 hover 再深一階（2026-12-13 介面質感第一批；
 * 深色模式的 hover 往亮的方向，按下也往同一個方向再一階）。主要按鈕另外帶主色陰影（`tk-accent-shadow`，styles.css；
 * 只在淺色，放在 components 層，工具自己給 `shadow-*` 時以工具的為準）。
 */
const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'tk-accent-shadow bg-accent text-accent-contrast hover:bg-accent-hover press:bg-accent-active border border-transparent',
  secondary:
    'bg-surface-2 text-fg border border-border hover:bg-surface-3 hover:border-border-strong press:bg-surface-active',
  ghost: 'bg-transparent text-fg border border-transparent hover:bg-surface-2 press:bg-surface-3',
  /* 按下時拿掉 hover 的半透明、換成實色的 --danger-active（方向和其他變體一致） */
  danger:
    'bg-danger text-danger-contrast border border-transparent hover:opacity-90 press:bg-danger-active press:opacity-100',
};

/**
 * 切換型按鈕按下時：取代變體的底色、字色與框（兩個底色並存時哪個生效看 CSS 的順序，按下的樣子會被蓋掉）。
 * 顏色是 cn.ts 的 PRESSED_CLASS（工具自己寫的切換鈕也用它）。
 */
const PRESSED = `border ${PRESSED_CLASS}`;

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-7 px-2.5 text-xs gap-1.5',
  md: 'h-8 px-3 text-sm gap-2',
  lg: 'h-10 px-4 text-base gap-2',
};

/** 可以換行（wrap）時：高度改成最小高度、上下留一點內距，文字多時長高 */
const WRAP_SIZES: Record<ButtonSize, string> = {
  sm: 'min-h-7 px-2.5 py-0.5 text-xs gap-1.5',
  md: 'min-h-8 px-3 py-1 text-sm gap-2',
  lg: 'min-h-10 px-4 py-1.5 text-base gap-2',
};

/**
 * 按鈕的 class。wrap：放不下時文字換行（不換行時是固定高度、`whitespace-nowrap`；2026-12 共用層小修新增，
 * 以前工具要自己加 `h-auto! whitespace-normal!`）。
 */
export function buttonClass(
  variant: ButtonVariant = 'secondary',
  size: ButtonSize = 'md',
  className?: string,
  pressed?: boolean,
  wrap?: boolean,
) {
  return cn(
    wrap
      ? 'inline-flex min-w-0 select-none items-center justify-center whitespace-normal rounded-md font-medium'
      : 'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-md font-medium',
    'transition-colors duration-(--duration-fast) disabled:cursor-not-allowed disabled:opacity-50',
    'aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
    pressed ? PRESSED : VARIANTS[variant],
    wrap ? WRAP_SIZES[size] : SIZES[size],
    className,
  );
}

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** 文字左邊的圖示 */
  icon?: ReactNode;
  /** 顯示轉圈並停用 */
  loading?: boolean;
  /**
   * 窄畫面放不下時文字換行、按鈕長高（預設 false：不換行、固定高度）。
   * 一排並列、文字長短不一的按鈕用（例：vhs-frame 的樣子按鈕）。2026-12 共用層小修新增。
   */
  wrap?: boolean;
  /**
   * 切換型按鈕的狀態（aria-pressed）：按下時是淡主色底＋主色框與字（和 IconButton 的 `pressed` 相同），取代變體的顏色。
   * 2026-12-13 介面質感第二批新增（以前的切換鈕用 `variant={on ? 'primary' : 'secondary'}`，選取中是實心主色）；不給時和以前一樣。
   */
  pressed?: boolean;
  /**
   * 只要「按下」的樣子、不加 aria-pressed（2026-12-13 介面質感第二批）：語意由呼叫端給的情況——開合面板的按鈕（aria-expanded）、
   * 選單的觸發鈕、表示「現在不是預設值」的循環切換鈕。和 `pressed` 一起給時以 `pressed` 為準。
   */
  pressedLook?: boolean;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  loading,
  wrap,
  pressed,
  pressedLook,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass(variant, size, className, pressed ?? pressedLook, wrap)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-pressed={pressed}
      {...rest}
    >
      {loading ? (
        <Loader2 aria-hidden className="size-4 animate-spin" />
      ) : icon ? (
        <span aria-hidden className="inline-flex [&_svg]:size-4">
          {icon}
        </span>
      ) : null}
      {children}
    </button>
  );
}

export interface IconButtonProps extends Omit<ComponentPropsWithRef<'button'>, 'children'> {
  /** 按鈕的文字說明（aria-label＋提示） */
  label: string;
  icon: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** 切換型按鈕的狀態（aria-pressed） */
  pressed?: boolean;
  /** 不顯示滑鼠提示 */
  noTooltip?: boolean;
}

const ICON_SIZES: Record<ButtonSize, string> = { sm: 'size-7', md: 'size-8', lg: 'size-10' };

export function IconButton({
  label,
  icon,
  variant = 'ghost',
  size = 'md',
  pressed,
  noTooltip,
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  const btn = (
    <button
      type={type}
      aria-label={label}
      aria-pressed={pressed}
      className={cn(
        buttonClass(variant, size, undefined, pressed),
        ICON_SIZES[size],
        'px-0 [&_svg]:size-4',
        className,
      )}
      {...rest}
    >
      <span aria-hidden className="inline-flex">
        {icon}
      </span>
    </button>
  );
  return noTooltip ? btn : <Tooltip content={label}>{btn}</Tooltip>;
}
