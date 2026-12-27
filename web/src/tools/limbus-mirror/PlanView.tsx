/** 我的計畫：想要的飾品、還要找的、每一層的卡包、筆記、整理成文字 */
import { Check, X } from 'lucide-react';
import { useState } from 'react';
import {
  Button,
  Dialog,
  Field,
  IconButton,
  Section,
  Segmented,
  TextArea,
  TextOutputPanel,
} from '@/ui';
import { giftById, packById } from './data';
import { choicesFor, floorMode, giftLabel, stillNeeded, wantedIn } from './lookup';
import { DIFFICULTIES, FLOORS, toggleGift, tool } from './model';
import { GiftChip, PackChip, Tag } from './parts';
import { DIFFICULTY_LABEL, planText, S, whereText } from './strings';

function Wishes() {
  const wish = tool.use((d) => d.plan.wish);
  const own = tool.use((d) => d.plan.own);
  if (!wish.length)
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="m-0 text-muted">{S.planWishEmpty}</p>
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.mode = 'gifts';
            })
          }
        >
          {S.planGo}
        </Button>
      </div>
    );
  return (
    <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
      {wish.map((id) => (
        <li key={id} data-wish={id} className="flex max-w-full items-center gap-1">
          <GiftChip id={id} done={own.includes(id)} />
          <IconButton
            label={`不要了：${giftLabel(id)}`}
            onClick={() => toggleGift('wish', id)}
            icon={<X className="size-4" />}
          />
        </li>
      ))}
    </ul>
  );
}

function Needed() {
  const plan = tool.use((d) => d.plan);
  const needed = [...stillNeeded(plan)];
  if (!plan.wish.length) return null;
  return (
    <Section title={S.planNeed} fixed>
      {needed.length ? (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {needed.map((id) => (
            <li
              key={id}
              data-need={id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-2 first:border-t-0 first:pt-0"
            >
              <GiftChip id={id} note={plan.wish.includes(id) ? undefined : S.planMaterial} />
              <span className="min-w-0 flex-1 basis-40 text-sm text-muted">{whereText(id)}</span>
              <Button size="sm" onClick={() => toggleGift('own', id)}>
                <Check aria-hidden className="size-4" />
                {S.own}
                <span className="sr-only">：{giftById.get(id)?.n}</span>
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-success">{S.planNeedDone}</p>
      )}
      {plan.own.length ? (
        <Button
          size="sm"
          className="mt-3"
          onClick={() =>
            tool.edit((d) => {
              d.plan.own = [];
            })
          }
        >
          {S.planReset}
        </Button>
      ) : null}
    </Section>
  );
}

function Route() {
  const plan = tool.use((d) => d.plan);
  const [picking, setPicking] = useState(0);
  const needed = stillNeeded(plan);
  const pick = (floor: number, id: number) => {
    tool.edit((d) => {
      d.plan.route[floor - 1] = id;
    });
    setPicking(0);
  };
  return (
    <>
      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {plan.route.slice(0, FLOORS[plan.difficulty]).map((id, i) => {
          const floor = i + 1;
          const pack = packById.get(id);
          const wanted = pack ? wantedIn(pack, needed) : [];
          return (
            <li
              key={floor}
              data-floor={floor}
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border pt-2 first:border-t-0 first:pt-0"
            >
              <span className="flex w-24 shrink-0 flex-col">
                <b className="text-sm">{S.floorName(floor)}</b>
                <span className="text-xs text-muted">
                  {DIFFICULTY_LABEL[floorMode(plan.difficulty, floor)]}
                </span>
              </span>
              <span className="flex min-w-0 flex-1 basis-48 flex-wrap items-center gap-1.5">
                {pack ? <PackChip pack={pack} /> : null}
                {wanted.map((g) => (
                  <GiftChip key={g} id={g} />
                ))}
              </span>
              <span className="flex items-center gap-1">
                <Button size="sm" onClick={() => setPicking(floor)}>
                  {pack ? S.planChange : S.planPick}
                  <span className="sr-only">：{S.floorName(floor)}</span>
                </Button>
                {pack ? (
                  <IconButton
                    label={S.planClear(floor)}
                    onClick={() => pick(floor, 0)}
                    icon={<X className="size-4" />}
                  />
                ) : null}
              </span>
            </li>
          );
        })}
      </ol>
      <Dialog
        open={picking > 0}
        onOpenChange={(on) => {
          if (!on) setPicking(0);
        }}
        size="md"
        title={S.planPickTitle(picking)}
      >
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {picking
            ? choicesFor(plan, picking).map(({ pack, wanted, usedAt }) => (
                <li key={pack.id}>
                  <button
                    type="button"
                    data-choice={pack.id}
                    onClick={() => pick(picking, pack.id)}
                    className="flex w-full cursor-pointer flex-col gap-1 rounded-md border border-border bg-surface-2 px-3 py-2 text-left outline-none hover:border-border-strong hover:bg-surface-3 focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <b>{pack.n}</b>
                      {pack.dif ? <Tag tone="bad">{S.packHard}</Tag> : null}
                      {wanted.length ? <Tag tone="good">{S.planGives(wanted.length)}</Tag> : null}
                      {usedAt ? <Tag>{S.planUsed(usedAt)}</Tag> : null}
                    </span>
                    {wanted.length ? (
                      <span className="text-sm">{wanted.map(giftLabel).join('、')}</span>
                    ) : null}
                  </button>
                </li>
              ))
            : null}
        </ul>
      </Dialog>
    </>
  );
}

export function PlanView() {
  const plan = tool.use((d) => d.plan);
  const lines = planText(plan);
  const empty = !plan.wish.length && !plan.route.some(Boolean) && !plan.note.trim();
  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-4">
        <Section title={S.planWish} fixed>
          <Wishes />
        </Section>
        <Needed />
        <Section title={S.planNote} persistKey="mirror-note">
          <TextArea
            aria-label={S.planNote}
            rows={5}
            value={plan.note}
            placeholder={S.planNotePlaceholder}
            onChange={(e) =>
              tool.edit((d) => {
                d.plan.note = e.target.value;
              })
            }
          />
        </Section>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <Section title={S.planRoute} fixed>
          <div className="flex flex-col gap-3">
            <Field label={S.planDifficulty}>
              <Segmented
                value={plan.difficulty}
                onValueChange={(v) =>
                  tool.edit((d) => {
                    d.plan.difficulty = v;
                  })
                }
                options={DIFFICULTIES.map((v) => ({ value: v, label: DIFFICULTY_LABEL[v] }))}
                columns={2}
              />
            </Field>
            <Route />
          </div>
        </Section>
        {empty ? null : <TextOutputPanel title={S.planText} text={lines} />}
      </div>
    </div>
  );
}
