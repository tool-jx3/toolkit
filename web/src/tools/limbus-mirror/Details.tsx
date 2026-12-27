/** 右邊打開的說明：飾品、卡包、事件。裡面的名稱可以一直點下去，也可以回上一個 */
import { ArrowLeft, Check, Heart } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Button, Dialog, Segmented } from '@/ui';
import {
  type Boss,
  eventById,
  eventsOfPack,
  type Fusion,
  type Gift,
  giftById,
  type Pack,
  packById,
  packsOfEvent,
  STATUSES,
  sourcesOf,
} from './data';
import { EventBody } from './EventCard';
import { toggleGift, tool } from './model';
import {
  Effect,
  GiftChip,
  GiftTags,
  NameChip,
  OpenProvider,
  PackChip,
  Tag,
  type Target,
} from './parts';
import { bossLines, eventTitle, LEVEL_LABEL, packFloors, S } from './strings';

/** 觀測一個飾品要的星芒，照等級 */
const OBSERVE = [0, 70, 160, 270];

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h3 className="m-0 text-base font-bold">{title}</h3>
      {children}
    </section>
  );
}
const Row = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-1.5">{children}</div>
);

export function Recipe({ fusion }: { fusion: Fusion }) {
  const own = tool.use((d) => d.plan.own);
  const groups = fusion.need ?? fusion.r;
  return (
    <div className="flex flex-col gap-2">
      {fusion.r && fusion.r.length > 1 ? (
        <p className="m-0 text-sm text-muted">{S.recipeAny}</p>
      ) : null}
      {groups.map((group) => {
        const list = fusion.need ? group.slice(1) : group;
        return (
          <div key={group.join('-')} className="flex flex-col gap-1.5">
            {fusion.need ? (
              <p className="m-0 text-sm text-muted">{S.recipeNeed(group[0] ?? 0)}</p>
            ) : null}
            <Row>
              {list.map((id, i) => (
                <span key={id} className="inline-flex max-w-full items-center gap-1.5">
                  {i && !fusion.need ? <span className="text-muted">＋</span> : null}
                  <GiftChip id={id} done={own.includes(id)} />
                </span>
              ))}
            </Row>
          </div>
        );
      })}
    </div>
  );
}

function GiftDetail({ gift }: { gift: Gift }) {
  const [level, setLevel] = useState(0);
  const wished = tool.use((d) => d.plan.wish.includes(gift.id));
  const owned = tool.use((d) => d.plan.own.includes(gift.id));
  const from = sourcesOf(gift.id);
  const hasPlace = !!(from.packs.length || from.rewards.length || from.events.length || gift.u);
  const text = gift.d[Math.min(level, gift.d.length - 1)] ?? '';
  const statuses = [...new Set([...text.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1] ?? ''))].filter(
    (n) => STATUSES.has(n),
  );
  return (
    <>
      <Row>
        <GiftTags gift={gift} />
        {gift.c ? <Tag>{S.price(gift.c)}</Tag> : null}
        {gift.o && OBSERVE[gift.t] ? <Tag>{S.observe(OBSERVE[gift.t] ?? 0)}</Tag> : null}
        {gift.h ? <Tag>{S.hardOnly}</Tag> : null}
        {gift.b ? <Tag>{S.starting}</Tag> : null}
        {gift.m ? <Tag>{S.material}</Tag> : null}
      </Row>
      <Row>
        <Button pressed={wished} onClick={() => toggleGift('wish', gift.id)}>
          <Heart aria-hidden className="size-4" />
          {S.wish}
        </Button>
        <Button pressed={owned} onClick={() => toggleGift('own', gift.id)}>
          <Check aria-hidden className="size-4" />
          {S.own}
        </Button>
      </Row>
      <Block title={S.effect}>
        {gift.d.length > 1 ? (
          <Segmented
            aria-label={S.level}
            value={String(level)}
            options={gift.d.map((_, i) => ({ value: String(i), label: LEVEL_LABEL[i] }))}
            onValueChange={(v) => setLevel(Number(v))}
          />
        ) : null}
        <Effect text={text} />
      </Block>
      {statuses.length ? (
        <Block title={S.statuses}>
          <dl className="m-0 flex flex-col gap-2 text-sm">
            {statuses.map((name) => (
              <div key={name}>
                <dt className="font-bold">{name}</dt>
                <dd className="m-0 whitespace-pre-line text-muted">{STATUSES.get(name)}</dd>
              </div>
            ))}
          </dl>
        </Block>
      ) : null}
      {from.fusion ? (
        <Block title={S.recipe}>
          <Recipe fusion={from.fusion} />
        </Block>
      ) : null}
      {hasPlace || !from.fusion ? (
        <Block title={S.where}>
          {from.rewards.length ? (
            <>
              <p className="m-0 text-sm text-muted">{S.whereReward}</p>
              <Row>
                {from.rewards.map((p) => (
                  <PackChip key={p.id} pack={p} />
                ))}
              </Row>
            </>
          ) : null}
          {gift.u ? (
            <>
              <p className="m-0 text-sm text-muted">{S.whereTurns}</p>
              <Row>
                <GiftChip id={gift.u} />
              </Row>
            </>
          ) : null}
          {from.packs.length ? (
            <Row>
              {from.packs.map((p) => (
                <PackChip key={p.id} pack={p} />
              ))}
            </Row>
          ) : null}
          {from.events.length ? (
            <Row>
              {from.events.map((e) => (
                <NameChip key={e.id} target={{ kind: 'event', id: e.id }}>
                  事件：{eventTitle(e)}
                </NameChip>
              ))}
            </Row>
          ) : null}
          {!hasPlace ? (
            <p className="m-0 text-sm text-muted">
              {gift.y ? S.whereCommon : gift.m ? S.whereVestige : S.whereUnknown}
            </p>
          ) : null}
        </Block>
      ) : null}
      {from.usedIn.length ? (
        <Block title={S.usedIn}>
          <Row>
            {from.usedIn.map((f) => (
              <GiftChip key={f.g} id={f.g} />
            ))}
          </Row>
        </Block>
      ) : null}
      <OtherNames names={gift.a} />
    </>
  );
}

const OtherNames = ({ names }: { names: string }) =>
  names ? (
    <p className="m-0 text-xs text-muted">
      {S.otherNames}：{names.split('｜').join('、')}
    </p>
  ) : null;

function BossRow({ boss }: { boss: Boss }) {
  const lines = bossLines(boss);
  return (
    <li className="flex flex-col gap-0.5">
      <b>{boss.n}</b>
      {lines?.weak ? (
        <span className="text-sm">
          <span className="text-muted">{S.weak}：</span>
          {lines.weak}
        </span>
      ) : null}
      {lines?.resist ? (
        <span className="text-sm">
          <span className="text-muted">{S.resist}：</span>
          {lines.resist}
        </span>
      ) : null}
    </li>
  );
}

function PackDetail({ pack }: { pack: Pack }) {
  const own = tool.use((d) => d.plan.own);
  const events = eventsOfPack(pack);
  const floors = packFloors(pack);
  return (
    <>
      <Row>
        {floors.length ? floors.map((f) => <Tag key={f}>{f}</Tag>) : <Tag>{S.packNowhere}</Tag>}
        {pack.dif ? <Tag tone="bad">{S.packHard}</Tag> : null}
      </Row>
      {pack.r ? (
        <Block title={S.packReward}>
          <Row>
            {pack.r.map((id) => (
              <GiftChip key={id} id={id} done={own.includes(id)} />
            ))}
          </Row>
        </Block>
      ) : null}
      <Block title={S.packGifts}>
        {pack.g.length ? (
          <Row>
            {pack.g.map((id) => (
              <GiftChip key={id} id={id} done={own.includes(id)} />
            ))}
          </Row>
        ) : (
          <p className="m-0 text-sm text-muted">{S.none}</p>
        )}
      </Block>
      {pack.b.length ? (
        <Block title={S.packBoss}>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {pack.b.map((b) => (
              <BossRow key={b.n} boss={b} />
            ))}
          </ul>
          {pack.b.some((b) => b.p) ? (
            <p className="m-0 text-xs text-muted">{S.packBossNote}</p>
          ) : null}
        </Block>
      ) : null}
      {(
        [
          [S.packOwnEvents, events.own],
          [S.packEvents, events.common],
        ] as const
      ).map(([title, list]) =>
        list.length ? (
          <Block key={title} title={title}>
            <Row>
              {list.map((e) => (
                <NameChip key={e.id} target={{ kind: 'event', id: e.id }}>
                  {eventTitle(e)}
                </NameChip>
              ))}
            </Row>
          </Block>
        ) : null,
      )}
      <OtherNames names={pack.a} />
    </>
  );
}

function EventDetail({ id }: { id: number }) {
  const event = eventById.get(id);
  if (!event) return null;
  const packs = packsOfEvent(event);
  return (
    <>
      <EventBody event={event} />
      {event.z ? null : (
        <Block title={S.eventPacks}>
          {packs.length ? (
            <Row>
              {packs.map((p) => (
                <PackChip key={p.id} pack={p} />
              ))}
            </Row>
          ) : (
            <p className="m-0 text-sm text-muted">{S.eventPacksUnknown}</p>
          )}
        </Block>
      )}
    </>
  );
}

function titleOf({ kind, id }: Target): string {
  if (kind === 'gift') return giftById.get(id)?.n ?? '';
  if (kind === 'pack') return packById.get(id)?.n ?? '';
  const event = eventById.get(id);
  return event ? eventTitle(event) : '';
}

/** 外面包著整個畫面：裡面任何地方都可以用 `useOpen()` 打開說明 */
export function DetailHost({ children }: { children: ReactNode }) {
  const [trail, setTrail] = useState<Target[]>([]);
  const now = trail.at(-1);
  const gift = now?.kind === 'gift' ? giftById.get(now.id) : undefined;
  const pack = now?.kind === 'pack' ? packById.get(now.id) : undefined;
  const open = (t: Target) =>
    setTrail((list) => {
      const last = list.at(-1);
      return last?.kind === t.kind && last.id === t.id ? list : [...list, t];
    });
  return (
    <OpenProvider value={open}>
      {children}
      <Dialog
        open={!!now}
        onOpenChange={(on) => {
          if (!on) setTrail([]);
        }}
        placement="right"
        size="md"
        title={now ? titleOf(now) : ''}
        footer={
          trail.length > 1 ? (
            <Button onClick={() => setTrail((list) => list.slice(0, -1))}>
              <ArrowLeft aria-hidden className="size-4" />
              {S.back}：{titleOf(trail.at(-2) as Target)}
            </Button>
          ) : undefined
        }
      >
        {now ? (
          <div
            key={`${now.kind}-${now.id}`}
            // 換到另一個時從最上面看起
            ref={(el) => el?.parentElement?.scrollTo?.({ top: 0 })}
            className="flex flex-col gap-4"
            data-testid="detail"
          >
            {gift ? <GiftDetail gift={gift} /> : null}
            {pack ? <PackDetail pack={pack} /> : null}
            {now.kind === 'event' ? <EventDetail id={now.id} /> : null}
          </div>
        ) : null}
      </Dialog>
    </OpenProvider>
  );
}
