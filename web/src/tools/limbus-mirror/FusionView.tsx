/** 合成：算材料的點數，與所有固定配方 */
import { Plus, X } from 'lucide-react';
import { Button, IconButton, Segmented, Toggle } from '@/ui';
import { Recipe } from './Details';
import { FUSIONS, type Fusion, giftById, materialsOf } from './data';
import { Count } from './ListViews';
import { cheapest, fuse, keywordChance, plain, wordsOf } from './lookup';
import { ANY, MAX_MATERIALS, tool } from './model';
import { GiftChip, LongList } from './parts';
import { S } from './strings';

const TIERS = [1, 2, 3, 4, 5];

function Calculator() {
  const { tiers, superShop } = tool.use((d) => d.fusion);
  const { points, tier } = fuse(tiers, superShop);
  return (
    <section
      aria-label={S.calc}
      className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 shadow-1"
    >
      <h3 className="m-0 text-base font-bold">{S.calc}</h3>
      <Toggle
        checked={superShop}
        onCheckedChange={(v) =>
          tool.edit((d) => {
            d.fusion.superShop = v;
          })
        }
        label={S.superShop}
      />
      <ul aria-label={S.calcMaterials} className="m-0 flex list-none flex-col gap-2 p-0">
        {tiers.map((t, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 材料沒有別的身分，照順序就好
          <li key={i} className="flex flex-wrap items-center gap-2">
            <Segmented
              aria-label={S.materialName(i + 1)}
              value={String(t)}
              options={TIERS.map((v) => ({ value: String(v), label: S.tierName(v) }))}
              onValueChange={(v) =>
                tool.edit((d) => {
                  d.fusion.tiers[i] = Number(v);
                })
              }
            />
            {tiers.length > 1 ? (
              <IconButton
                label={S.removeMaterial(i + 1)}
                onClick={() =>
                  tool.edit((d) => {
                    d.fusion.tiers.splice(i, 1);
                  })
                }
                icon={<X className="size-4" />}
              />
            ) : null}
          </li>
        ))}
      </ul>
      {tiers.length < MAX_MATERIALS ? (
        <Button
          className="self-start"
          onClick={() =>
            tool.edit((d) => {
              d.fusion.tiers.push(d.fusion.tiers.at(-1) ?? 1);
            })
          }
        >
          <Plus aria-hidden className="size-4" />
          {S.addMaterial}
        </Button>
      ) : null}
      <p className="m-0" data-testid="fusion-result" role="status">
        {tiers.length < 2 ? (
          S.tooFew
        ) : (
          <>
            {S.points(points)}，<b className="text-lg">{S.calcResult(tier)}</b>。
            <span className="block text-sm text-muted">
              {S.chance(keywordChance(tiers.length))}
            </span>
          </>
        )}
      </p>
      <div className="flex flex-col gap-1 text-sm">
        <h4 className="m-0 text-sm font-bold">{S.cheapest}</h4>
        <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
          {[1, 2, 3, 4].map((t) => (
            <div key={t} className="contents">
              <dt className="text-muted">{S.cheapestRow(t)}</dt>
              <dd className="m-0">
                {cheapest(t, superShop)
                  .map((list) => list.map((v) => S.tierName(v)).join('＋'))
                  .join('　或　')}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** 材料是不是都拿到了 */
const ready = (f: Fusion, own: readonly number[]): boolean =>
  f.need
    ? f.need.every(([n = 0, ...list]) => list.filter((id) => own.includes(id)).length >= n)
    : f.r.some((list) => list.every((id) => own.includes(id)));

const names = new Map(
  FUSIONS.map((f) => [
    f.g,
    plain(
      [f.g, ...materialsOf(f)]
        .map((id) => `${giftById.get(id)?.n} ${giftById.get(id)?.a}`)
        .join(' '),
    ),
  ]),
);

export function FusionView({ query }: { query: string }) {
  const keyword = tool.use((d) => d.fusion.keyword);
  const own = tool.use((d) => d.plan.own);
  const words = wordsOf(query);
  const found = FUSIONS.filter((f) => {
    const gift = giftById.get(f.g);
    return (
      gift &&
      (keyword === ANY || gift.k === keyword) &&
      words.every((w) => names.get(f.g)?.includes(w))
    );
  }).sort((a, b) => Number(ready(b, own)) - Number(ready(a, own)));
  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,400px)]">
      <div className="flex min-w-0 flex-col gap-3 xl:order-1">
        <h3 className="m-0 text-base font-bold">{S.recipes}</h3>
        <Count n={found.length} unit="種" />
        <LongList
          items={found}
          step={20}
          resetKey={`${keyword} ${query}`}
          className="flex flex-col gap-2"
        >
          {(f) => (
            <li
              key={f.g}
              data-fusion={f.g}
              className="flex flex-col gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 shadow-1"
            >
              <div className="flex flex-wrap items-center gap-2">
                <GiftChip id={f.g} done={own.includes(f.g)} />
                {ready(f, own) ? (
                  <span className="text-sm font-bold text-success">{S.readyOnly}</span>
                ) : null}
              </div>
              <Recipe fusion={f} />
            </li>
          )}
        </LongList>
      </div>
      <div className="-order-1 xl:order-2">
        <Calculator />
      </div>
    </div>
  );
}
