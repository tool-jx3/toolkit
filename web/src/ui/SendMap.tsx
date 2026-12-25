/**
 * 「送到跑團工具」：把這張地圖連同一格的大小，直接在線上跑團桌、地圖演出產生器、地圖揭露台打開（`@/core/handoff`）。
 *
 * ```tsx
 * <SendMapButton from={TOOL_ID} name={d.title} make={async () => ({ blob, gridPx: 72 })} />
 * ```
 *
 * - `make` 畫出要送的圖；`gridPx` 是圖上一格幾 px（沒有格子就不給），收的那一邊照它排好格子。
 * - `to` 只留一個時是普通的按鈕，不出選單。
 * - 新分頁在點擊的當下開（之後才畫圖），瀏覽器才不會擋；送出的圖也留在「我的圖」，已經開著的跑團桌從那裡放進去。
 */
import { Film, Send, Swords, View } from 'lucide-react';
import type { ReactNode } from 'react';
import { safeFileName } from '@/core/files';
import { keepPics } from '@/core/mine/shelf';
import { getTool } from '@/registry';
import { Button, type ButtonSize, type ButtonVariant } from './Button';
import { MenuButton } from './MenuButton';
import { useSendOver } from './useSendOver';

export const MAP_TARGETS = ['online-table', 'map-fx', 'reveal-map'] as const;
export type MapTarget = (typeof MAP_TARGETS)[number];
export interface SentMap {
  blob: Blob;
  gridPx?: number;
  /** 其他要一起帶過去的（例：`rooms`） */
  meta?: Record<string, unknown>;
}

const ABOUT: Record<MapTarget, { icon: ReactNode; text: string }> = {
  'online-table': { icon: <Swords />, text: '當成桌面的地圖，格子排好' },
  'map-fx': { icon: <Film />, text: '加演出、一間一間蓋起來' },
  'reveal-map': { icon: <View />, text: '跑團時一塊一塊揭開' },
};

export function SendMapButton({
  from,
  name,
  make,
  to = MAP_TARGETS,
  disabled,
  variant = 'secondary',
  size,
}: {
  from: string;
  name: string;
  make: () => Promise<SentMap>;
  to?: readonly MapTarget[];
  disabled?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  const { send, busy } = useSendOver(from);
  const targets = to.filter((id) => getTool(id));
  const nameOf = (id: MapTarget) => getTool(id)?.name ?? '';
  const go = (target: MapTarget) =>
    send(target, async () => {
      const { blob, gridPx, meta } = await make();
      const title = name.trim() || getTool(from)?.name || '地圖';
      keepPics([{ blob, name: `${safeFileName(title)}.png` }], true);
      return { blob, name: title, meta: { ...meta, ...(gridPx ? { gridPx } : {}) } };
    });

  const only = targets.length === 1 ? targets[0] : undefined;
  if (only)
    return (
      <Button
        icon={ABOUT[only].icon}
        variant={variant}
        size={size}
        loading={busy}
        disabled={disabled}
        title={ABOUT[only].text}
        onClick={() => go(only)}
        data-testid={`send-${only}`}
      >
        在{nameOf(only)}開啟
      </Button>
    );
  return (
    <MenuButton
      label="送到跑團工具"
      icon={<Send />}
      variant={variant}
      size={size}
      disabled={disabled || busy}
      data-testid="send-map"
      items={targets.map((id) => ({
        label: nameOf(id),
        description: ABOUT[id].text,
        icon: ABOUT[id].icon,
        onSelect: () => go(id),
        'data-testid': `send-${id}`,
      }))}
    />
  );
}
