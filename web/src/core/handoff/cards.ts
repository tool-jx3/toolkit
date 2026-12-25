/** `meta.cards`：一次送一組卡（送的一邊用 `@/ui/SendCards`，收的是卡牌與小冊子列印） */
export interface SentCard {
  name: string;
  front: Blob;
  /** 這一張自己的背面 */
  back?: Blob;
}
export interface SentCards {
  cards: SentCard[];
  /** 成品的大小（mm） */
  sizeMm: { w: number; h: number } | null;
}

/** 看不懂的那一張略過；一張都沒有時 null */
export function readHandoffCards(meta: Record<string, unknown> | undefined): SentCards | null {
  const raw = Array.isArray(meta?.cards) ? meta.cards : [];
  const cards = raw.flatMap((v: Partial<SentCard> | null): SentCard[] =>
    v?.front instanceof Blob
      ? [
          {
            name: typeof v.name === 'string' ? v.name.slice(0, 200) : '',
            front: v.front,
            ...(v.back instanceof Blob ? { back: v.back } : {}),
          },
        ]
      : [],
  );
  if (!cards.length) return null;
  const size = meta?.sizeMm as { w?: unknown; h?: unknown } | undefined;
  const { w, h } = size ?? {};
  const fine = (n: unknown): n is number => typeof n === 'number' && n > 0 && n < 1000;
  return { cards, sizeMm: fine(w) && fine(h) ? { w, h } : null };
}
