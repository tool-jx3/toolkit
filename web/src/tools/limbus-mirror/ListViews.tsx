/** 飾品、卡包、事件的清單 */
import { eventsOfPack, type Gift, type MirrorEvent, type Pack } from './data';
import { EventBody } from './EventCard';
import { findEvents, findGifts, findPacks } from './lookup';
import { tool } from './model';
import { GiftTags, LongList, Tag, useOpen } from './parts';
import { eventTitle, packFloors, plainEffect, S } from './strings';

const CARD =
  'flex h-full w-full cursor-pointer flex-col gap-1.5 rounded-lg border border-border bg-surface px-3 py-2.5 text-left shadow-1 outline-none hover:border-border-strong hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-focus';
const GRID = 'grid grid-cols-1 gap-2 md:grid-cols-2 2xl:grid-cols-3';

export function Count({ n, unit }: { n: number; unit: string }) {
  return (
    <p className="m-0 text-sm text-muted" role="status">
      {S.count(n, unit)}
    </p>
  );
}

function GiftCard({ gift }: { gift: Gift }) {
  const open = useOpen();
  const own = tool.use((d) => d.plan.own.includes(gift.id));
  const wish = tool.use((d) => d.plan.wish.includes(gift.id));
  return (
    <li data-gift={gift.id}>
      <button type="button" className={CARD} onClick={() => open({ kind: 'gift', id: gift.id })}>
        <b>{gift.n}</b>
        <span className="flex flex-wrap gap-1">
          <GiftTags gift={gift} />
          {own ? <Tag tone="good">{S.own}</Tag> : wish ? <Tag tone="accent">{S.wish}</Tag> : null}
        </span>
        <span className="line-clamp-2 text-sm text-muted">{plainEffect(gift.d[0] ?? '')}</span>
      </button>
    </li>
  );
}

export function GiftsView({ query }: { query: string }) {
  const filter = tool.use((d) => d.gift);
  const wish = tool.use((d) => d.plan.wish);
  const found = findGifts(filter, query, wish);
  return (
    <>
      <Count n={found.length} unit="個飾品" />
      <LongList items={found} step={48} resetKey={JSON.stringify([filter, query])} className={GRID}>
        {(g) => <GiftCard key={g.id} gift={g} />}
      </LongList>
    </>
  );
}

function PackCard({ pack }: { pack: Pack }) {
  const open = useOpen();
  const own = eventsOfPack(pack).own.length;
  return (
    <li data-pack={pack.id}>
      <button type="button" className={CARD} onClick={() => open({ kind: 'pack', id: pack.id })}>
        <b>{pack.n}</b>
        <span className="flex flex-wrap gap-1">
          {packFloors(pack).map((f) => (
            <Tag key={f}>{f}</Tag>
          ))}
          {pack.dif ? <Tag tone="bad">{S.packHard}</Tag> : null}
        </span>
        <span className="text-sm text-muted">
          {[
            pack.r ? '打完一定會拿到飾品' : '',
            pack.g.length ? `限定飾品 ${pack.g.length} 個` : '',
            own ? `專屬事件 ${own} 個` : '',
            pack.b.length ? `頭目：${pack.b.map((b) => b.n).join('、')}` : '',
          ]
            .filter(Boolean)
            .join('　')}
        </span>
      </button>
    </li>
  );
}

export function PacksView({ query }: { query: string }) {
  const filter = tool.use((d) => d.pack);
  const found = findPacks(filter, query);
  return (
    <>
      <Count n={found.length} unit="個卡包" />
      <LongList items={found} step={48} resetKey={JSON.stringify([filter, query])} className={GRID}>
        {(p) => <PackCard key={p.id} pack={p} />}
      </LongList>
    </>
  );
}

function EventCard({ event }: { event: MirrorEvent }) {
  const open = useOpen();
  return (
    <li
      data-event={event.id}
      className="flex flex-col gap-2 rounded-lg border border-border bg-surface px-3 py-3 shadow-1"
    >
      <h3 className="m-0 flex flex-wrap items-center gap-2 text-base font-bold">
        {eventTitle(event)}
        {event.u ? <Tag>{S.mine}</Tag> : null}
      </h3>
      <EventBody event={event} />
      {event.z ? null : (
        <button
          type="button"
          onClick={() => open({ kind: 'event', id: event.id })}
          className="cursor-pointer self-start rounded-sm border-0 bg-transparent p-0 text-sm text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-focus"
        >
          {S.eventPacks}
          <span className="sr-only">：{eventTitle(event)}</span>
        </button>
      )}
    </li>
  );
}

export function EventsView({ query }: { query: string }) {
  const filter = tool.use((d) => d.event);
  const found = findEvents(filter, query);
  return (
    <>
      <Count n={found.length} unit="個事件" />
      <LongList
        items={found}
        step={16}
        resetKey={JSON.stringify([filter, query])}
        className="grid grid-cols-1 items-start gap-3 xl:grid-cols-2"
      >
        {(e) => <EventCard key={e.id} event={e} />}
      </LongList>
    </>
  );
}
