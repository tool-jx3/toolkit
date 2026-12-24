/** 一樣一樣看：照狀態分組列出來，點開看各地的變化與出處 */
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Chips, cn, TextOutputPanel } from '@/ui';
import { ITEMS, type Item, type State } from './data';
import { type Look, lookAt, matches } from './lookup';
import { type Filter, type StateFilter, tool } from './model';
import { ItemDetail, StateBadge } from './parts';
import { SCENES } from './scenes';
import { listText, lookLine, S, STATE_LABEL, STATE_NOTE } from './strings';

/** 還沒有的放最前面：那是最容易穿幫的 */
const ORDER: readonly State[] = ['none', 'rare', 'seen', 'common', 'gone', 'unknown'];

export function inFilter(item: Item, filter: Filter): boolean {
  if (filter === 'all' || item.topic === filter) return true;
  const scene = SCENES.find((s) => s.id === filter);
  return !!scene && (scene.items as readonly string[]).includes(item.id);
}

function Row({ item, look }: { item: Item; look: Look }) {
  const [open, setOpen] = useState(false);
  const place = tool.use((d) => d.place);
  const year = tool.use((d) => d.year);
  return (
    <li className="rounded-lg border border-border bg-surface shadow-1" data-item={item.id}>
      <h4 className="m-0 font-normal">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex w-full cursor-pointer items-start gap-2.5 rounded-lg px-3 py-2.5 text-left hover:bg-surface-2"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2">
              <b>{item.name}</b>
              <StateBadge state={look.state} />
            </span>
            <span className="text-sm text-muted">{lookLine(item, place, look)}</span>
            {look.state === 'none' && !open ? (
              <span className="text-sm">
                {S.instead}：{item.instead}
              </span>
            ) : null}
          </span>
          <ChevronDown
            aria-hidden
            className={cn('mt-1 size-4 shrink-0 text-muted', open && 'rotate-180')}
          />
        </button>
      </h4>
      {open ? (
        <div className="border-t border-border px-3 py-3">
          <ItemDetail item={item} place={place} year={year} />
        </div>
      ) : null}
    </li>
  );
}

export function LookView({ query }: { query: string }) {
  const place = tool.use((d) => d.place);
  const year = tool.use((d) => d.year);
  const filter = tool.use((d) => d.filter);
  const show = tool.use((d) => d.show);
  const found = ITEMS.filter((i) => inFilter(i, filter) && matches(i, query));
  const rows = found.map((item) => ({ item, look: lookAt(item, place, year) }));
  const count = (s: State) => rows.filter((r) => r.look.state === s).length;
  const states = ORDER.filter((s) => count(s) > 0);
  const shown = show === 'all' || !states.includes(show) ? states : [show];
  return (
    <>
      <Chips
        aria-label={S.states}
        size="md"
        value={show === 'all' || states.includes(show) ? show : 'all'}
        onPick={(v) =>
          tool.edit((d) => {
            d.show = v as StateFilter;
          })
        }
        items={[
          { value: 'all', label: `${S.all} ${rows.length}` },
          ...states.map((s) => ({ value: s, label: `${STATE_LABEL[s]} ${count(s)}` })),
        ]}
      />
      {rows.length ? null : <p className="m-0 text-muted">{S.empty}</p>}
      {shown.map((s) => (
        <section key={s} aria-label={STATE_LABEL[s]} className="flex flex-col gap-2">
          <h3 className="m-0 flex flex-wrap items-baseline gap-x-2 text-base font-bold">
            {STATE_LABEL[s]}
            <span className="text-sm font-normal text-muted">{STATE_NOTE[s]}</span>
          </h3>
          <ul className="m-0 grid list-none grid-cols-1 items-start gap-2 p-0 2xl:grid-cols-2">
            {rows
              .filter((r) => r.look.state === s)
              .map((r) => (
                <Row key={r.item.id} item={r.item} look={r.look} />
              ))}
          </ul>
        </section>
      ))}
      {rows.length ? (
        <TextOutputPanel title={S.copyTitle} text={listText(found, place, year)} />
      ) : null}
    </>
  );
}
