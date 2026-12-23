/** 隊伍背包：誰拿著什麼、背多重、平分公費。規格：docs/refactor/specs/party-bag.md */
import { useDeferredValue, useMemo, useState } from 'react';
import { Button, Section, Tabs, TextOutputPanel } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { bagPicture } from './art';
import {
  type BagDoc,
  type BagItem,
  bagText,
  type Coin,
  countsText,
  heldBy,
  MAX_COINS,
  MAX_ITEMS,
  MAX_PEOPLE,
  money,
  newCoin,
  newItem,
  newPerson,
  type Person,
  personName,
  purseOf,
  split,
  tool,
  weightOf,
} from './model';
import { S } from './strings';

const F = createDocFields(tool);

function ItemsTab() {
  const items = tool.use((d) => d.items);
  const people = tool.use((d) => d.people);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(items, id);
  const on = <K extends keyof BagItem>(k: K) => ({
    get: (d: BagDoc) => (d.items[i] ?? newItem())[k],
    set: (d: BagDoc, v: BagItem[K]) => {
      const x = d.items[i];
      if (x) x[k] = v;
    },
  });
  const whose = (h: string | null) => {
    const k = people.findIndex((p) => p.id === h);
    return k < 0 ? S.pool : personName({ people }, k);
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="東西" persistKey="party-bag:items">
        <PickList
          aria-label="東西"
          items={items}
          selectedId={items[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.items))}
          create={() => newItem(items[i]?.holder ?? null)}
          name={(x) => `${x.name.trim() || '（沒有名字）'}${x.qty === 1 ? '' : ` ×${x.qty}`}`}
          meta={(x) => whose(x.holder)}
          max={MAX_ITEMS}
          addLabel="加一樣"
          removeLabel="拿掉這樣"
          empty="還沒有東西。"
        />
      </Section>
      {i >= 0 ? (
        <Section title="這樣東西" persistKey="party-bag:item">
          <F.Text label="名稱" maxLength={30} testId="bag-name" {...on('name')} />
          <F.Pick
            label="誰拿著"
            get={(d) => d.items[i]?.holder ?? 'pool'}
            set={(d, v) => {
              const x = d.items[i];
              if (x) x.holder = v === 'pool' ? null : v;
            }}
            options={[
              { value: 'pool', label: S.pool },
              ...people.map((p, k) => ({ value: p.id, label: personName({ people }, k) })),
            ]}
          />
          <div className="grid grid-cols-2 gap-3">
            <F.Num label="幾個" min={0} max={99999} {...on('qty')} />
            <F.Num label="一個多重" min={0} max={99999} step={0.5} {...on('weight')} />
          </div>
          <F.Num
            label="一個值多少"
            hint="用最小的錢幣算。"
            min={0}
            max={1_000_000_000}
            {...on('value')}
          />
          <F.Text label="備註" maxLength={60} {...on('note')} />
        </Section>
      ) : null}
    </div>
  );
}
function PeopleTab() {
  const people = tool.use((d) => d.people);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(people, id);
  const on = <K extends keyof Person>(k: K) => ({
    get: (d: BagDoc) => (d.people[i] ?? newPerson())[k],
    set: (d: BagDoc, v: Person[K]) => {
      const x = d.people[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="隊員" persistKey="party-bag:people">
        <PickList
          aria-label="隊員"
          items={people}
          selectedId={people[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) =>
            tool.edit((d) => {
              fn(d.people);
              /* 離隊的人手上的東西放回公用袋 */
              for (const x of d.items)
                if (x.holder && !d.people.some((p) => p.id === x.holder)) x.holder = null;
            })
          }
          create={newPerson}
          name={(_, k) => personName({ people }, k)}
          meta={(p) => (p.capacity ? `${p.capacity}` : '不限')}
          max={MAX_PEOPLE}
          addLabel="加一位"
          removeLabel="拿掉這位"
          empty="還沒有隊員。"
        />
        {i >= 0 ? (
          <>
            <F.Text label="名字" maxLength={16} {...on('name')} />
            <F.Num label="背得動多重" hint="0 是不限。" min={0} max={99999} {...on('capacity')} />
          </>
        ) : null}
      </Section>
      <Section title="整份清單" persistKey="party-bag:sheet">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="重量的單位" maxLength={6} {...F.on('unit')} />
      </Section>
    </div>
  );
}
function MoneyTab() {
  const d = tool.use((x) => x);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(d.coins, id);
  const on = <K extends keyof Coin>(k: K) => ({
    get: (n: BagDoc) => (n.coins[i] ?? newCoin())[k],
    set: (n: BagDoc, v: Coin[K]) => {
      const x = n.coins[i];
      if (x) x[k] = v;
    },
  });
  const s = split(d.coins, d.people.length, d.change);
  const total = purseOf(d.coins);
  const gap = s.shares.length
    ? Math.max(...s.shares.map((x) => x.total)) - Math.min(...s.shares.map((x) => x.total))
    : 0;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="公費" persistKey="party-bag:coins">
        <PickList
          aria-label="錢幣"
          items={d.coins}
          selectedId={d.coins[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((n) => fn(n.coins))}
          create={newCoin}
          name={(c) => c.name.trim() || '（沒有名字）'}
          meta={(c) => `${c.count}`}
          max={MAX_COINS}
          min={1}
          addLabel="加一種"
          removeLabel="拿掉這種"
        />
        {i >= 0 ? (
          <>
            <F.Num label="有幾個" min={0} max={10_000_000} {...on('count')} />
            <div className="grid grid-cols-2 gap-3">
              <F.Text label="名稱" maxLength={8} {...on('name')} />
              <F.Num label="值幾個最小的" min={1} max={1_000_000} {...on('value')} />
            </div>
          </>
        ) : null}
      </Section>
      <Section title={`平分給 ${d.people.length} 個人`} persistKey="party-bag:split">
        <F.Switch label="可以找錢" hint="關掉就把手上的錢幣直接發下去。" {...F.on('change')} />
        {s.shares.length ? (
          <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm" data-testid="bag-split">
            {s.shares.map((x, k) => (
              <li
                key={d.people[k]!.id}
                className="flex justify-between gap-3 rounded-md bg-surface-2 px-3 py-1.5"
              >
                <strong>{personName(d, k)}</strong>
                <span className="text-right">{countsText(x, s.coins)}</span>
              </li>
            ))}
            <li className="px-3 py-1 text-muted">
              {d.change
                ? s.rest.total
                  ? `分不完，留在公費：${countsText(s.rest, s.coins)}`
                  : '剛好分完。'
                : gap
                  ? `全部分完，最多和最少的差 ${money(gap, d.coins)}。`
                  : '全部分完，每個人一樣多。'}
            </li>
          </ul>
        ) : (
          <p className="m-0 text-muted text-sm">先加隊員。</p>
        )}
        <Button
          disabled={!s.shares.length || s.rest.total === total}
          onClick={() =>
            tool.edit((n) => {
              s.coins.forEach((c, k) => {
                const x = n.coins.find((y) => y.id === c.id);
                if (x) x.count = s.rest.counts[k]!;
              });
            })
          }
        >
          分掉
        </Button>
      </Section>
    </div>
  );
}
export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const picture = useMemo(() => bagPicture(d), [d]);
  const name = d.title.trim() || S.name;
  const heavy = live.people.flatMap((p, i) => {
    const w = weightOf(heldBy(live, p.id));
    return p.capacity && w > p.capacity
      ? [`${personName(live, i)}多背了 ${Math.round((w - p.capacity) * 100) / 100} ${live.unit}`]
      : [];
  });
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="items"
          items={[
            { value: 'items', label: '東西', content: <ItemsTab /> },
            { value: 'people', label: '隊員', content: <PeopleTab /> },
            { value: 'money', label: '錢', content: <MoneyTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <PictureExport current={{ name, picture }} />
                  <TextOutputPanel title="文字版" text={bagText(d)} />
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <PictureStage picture={picture} label="隊伍背包預覽" testId="bag-canvas" />
          <p className="m-0" role="status">
            {heavy.length ? `背太重：${heavy.join('、')}。` : ''}
          </p>
        </div>
      }
    />
  );
}
