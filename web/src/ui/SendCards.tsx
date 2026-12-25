/**
 * 「送到卡牌列印」（2026-12-25）：一次送一整組卡，正反面配好，在「卡牌與小冊子列印」直接接著排版（`@/core/handoff`）。
 *
 * ```tsx
 * <SendCardsButton from={TOOL_ID} make={async () => [{ name, front, back? }, …]} sizeMm={{ w: 54, h: 86 }} />
 * ```
 *
 * - `make` 按下之後才跑，畫出每一張的 PNG；`back` 是這一張自己的背面，沒有就不給。
 * - `sizeMm` 是成品的大小：收的那一邊還沒有卡時照它設定，已經有卡就不動。
 */
import { Printer } from 'lucide-react';
import type { SentCard } from '@/core/handoff/cards';
import { getTool } from '@/registry';
import { Button, type ButtonSize, type ButtonVariant } from './Button';
import { useSendOver } from './useSendOver';

const TO = 'card-print';

export function SendCardsButton({
  from,
  make,
  sizeMm,
  disabled,
  variant = 'secondary',
  size,
}: {
  from: string;
  make: () => Promise<SentCard[]>;
  sizeMm?: { w: number; h: number };
  disabled?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  const { send, busy } = useSendOver(from);
  return (
    <Button
      icon={<Printer />}
      variant={variant}
      size={size}
      loading={busy}
      disabled={disabled || busy}
      title="排成可以雙面列印、裁切的 PDF"
      data-testid="send-cards"
      onClick={() =>
        send(TO, async () => {
          const cards = await make();
          const first = cards[0];
          if (!first) throw new Error('沒有可以送的卡片。');
          return { blob: first.front, name: first.name, meta: { cards, sizeMm } };
        })
      }
    >
      在{getTool(TO)?.name}開啟
    </Button>
  );
}
