/** 「地點」分頁：沒有選取時是這一頁的地點清單，選了東西時是它的設定 */
import { ArrowLeft, Copy, EyeOff, Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { Button, Field, Notice, Section, Segmented, Select, SortableList, useToast } from '@/ui';
import {
  addPlaceSomewhere,
  duplicateItems,
  patchRoute,
  pickedOf,
  removeItems,
  reorderPlace,
  setMarkSize,
  setRouteKind,
  setSecret,
} from './actions';
import { drawnIn, editionOf, headingOf } from './edition';
import { InkField, SliderField, Switch, TextField } from './fields';
import { placeTitle } from './listing';
import {
  type Doc,
  type Doodle,
  HEADINGS,
  KINDS,
  LIMITS,
  MARK_MAX,
  MARK_MIN,
  type Mark,
  type Page,
  placeIndex,
  type Route,
  WAYS,
} from './model';
import { PlaceForm } from './PlaceForm';
import { SymbolField } from './SymbolField';
import { askName, edit, pageOf, select, useDoc, useUi, useView } from './store';
import { S } from './strings';

function PlaceRow({ name, hidden }: { name: string; hidden: boolean }) {
  return (
    <span className="grid flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5 text-sm">
      <span className="truncate">{name}</span>
      {hidden ? <EyeOff aria-label={S.place.secret} className="size-4 text-muted" /> : null}
    </span>
  );
}

function PlaceList({ doc, page }: { doc: Doc; page: Page }) {
  const complain = useComplain();
  const ed = useMemo(() => editionOf(doc, 'gm'), [doc]);
  const addOne = () => {
    const made = addPlaceSomewhere();
    if ('error' in made) {
      complain(made.error);
      return;
    }
    select([made.id]);
    askName();
  };
  return (
    <Section
      fixed
      title={S.item.list}
      actions={<small className="text-muted">{S.item.pageCount(page.places.length)}</small>}
    >
      <SortableList
        items={page.places}
        getId={(p) => p.id}
        renderItem={(p) => <PlaceRow name={placeTitle(ed, p)} hidden={p.secret} />}
        itemClassName="flex items-center px-2 py-1.5"
        empty={<p className="m-0 text-sm text-muted">{S.item.none}</p>}
        mode="drop"
        onMove={reorderPlace}
        onSelect={(id) => select([id])}
        aria-label={S.item.list}
      />
      <Button data-testid="add-place" className="self-start" onClick={addOne} icon={<Plus />}>
        {S.item.add}
      </Button>
    </Section>
  );
}

const T = S.route;

/** 做不到的時候說原因 */
function useComplain() {
  const toast = useToast();
  return (reason: string | null) => {
    if (reason) toast({ title: reason, tone: 'warning', replace: true });
  };
}

function RouteForm({ doc, route }: { doc: Doc; route: Route }) {
  const at = placeIndex(doc.pages);
  const ed = useMemo(() => editionOf(doc, 'gm'), [doc]);
  const a = at.get(route.a);
  const b = at.get(route.b);
  if (!a || !b) return null;
  const [na, nb] = [placeTitle(ed, a.place), placeTitle(ed, b.place)];
  const cross = a.pageIndex !== b.pageIndex;
  const auto = headingOf({ ...route, heading: 'auto' }, 'a', a.page, b.page);
  return (
    <Section title={T.section} fixed description={T.between(na, nb)}>
      <Field label={T.kind}>
        <Segmented
          columns={3}
          value={route.kind}
          onValueChange={(k) => setRouteKind(route.id, k)}
          options={KINDS.map((v) => ({ value: v, label: S.kinds[v] }))}
        />
      </Field>
      <Field label={T.label}>
        <TextField
          value={route.label}
          max={LIMITS.label}
          placeholder={T.labelPlaceholder}
          onChange={(label) => patchRoute(route.id, { label })}
        />
      </Field>
      <Field label={T.way}>
        <Select
          value={route.way}
          onValueChange={(way) => patchRoute(route.id, { way })}
          options={WAYS.map((v) => ({
            value: v,
            label: v === 'both' ? T.both : v === 'go' ? T.only(na, nb) : T.only(nb, na),
          }))}
        />
      </Field>
      {cross ? (
        <Field label={T.heading} hint={T.crossPage}>
          <Segmented
            value={route.heading}
            onValueChange={(heading) => patchRoute(route.id, { heading })}
            options={HEADINGS.map((v) => ({
              value: v,
              label: v === 'auto' ? T.headingAuto(T.headings[auto]) : T.headings[v],
            }))}
          />
        </Field>
      ) : null}
      <Switch
        label={T.secret}
        checked={route.secret}
        onChange={(v) => patchRoute(route.id, { secret: v })}
      />
      <Field label={T.memo}>
        <TextField
          rows={2}
          value={route.memo}
          max={LIMITS.text}
          placeholder={T.memoPlaceholder}
          onChange={(memo) => patchRoute(route.id, { memo })}
        />
      </Field>
      {cross ? null : (
        <div className="grid justify-items-start gap-1">
          <Button
            size="sm"
            onClick={() => patchRoute(route.id, { bends: [] })}
            disabled={route.bends.length === 0}
          >
            {T.straighten}
          </Button>
          <small className="text-muted">
            {route.bends.length ? T.bends(route.bends.length) : T.bendHint}
          </small>
        </div>
      )}
    </Section>
  );
}

/** 「未公開」的開關；畫在未公開的地點裡時，說明關著也看不到 */
function DrawnSecret({ page, item }: { page: Page; item: Mark | Doodle }) {
  const veiled = !item.secret && drawnIn(page).veiled.has(item.id);
  return (
    <Switch
      label={S.mark.secret}
      hint={veiled ? S.mark.veiled : undefined}
      checked={item.secret}
      onChange={(v) => setSecret([item.id], v)}
    />
  );
}

function MarkForm({ page, mark }: { page: Page; mark: Mark }) {
  const change = (v: Pick<Partial<Mark>, 'symbol' | 'turn' | 'ink'>) =>
    edit((d) => {
      const live = pageOf(d, page.id).marks.find((m) => m.id === mark.id);
      Object.assign(live ?? {}, v);
    });
  return (
    <Section fixed title={S.mark.section}>
      <SymbolField value={mark.symbol} onChange={(symbol) => change({ symbol })} />
      <SliderField
        label={S.mark.size}
        unit="px"
        min={MARK_MIN}
        max={MARK_MAX}
        value={mark.size}
        onChange={(size) => setMarkSize(mark.id, size)}
      />
      <SliderField
        label={S.mark.turn}
        unit="°"
        min={-180}
        max={180}
        step={5}
        value={mark.turn}
        onChange={(turn) => change({ turn })}
      />
      <InkField value={mark.ink} onChange={(ink) => change({ ink })} />
      <DrawnSecret page={page} item={mark} />
    </Section>
  );
}

function DoodleForm({ page, doodle }: { page: Page; doodle: Doodle }) {
  const change = (v: Pick<Partial<Doodle>, 'width' | 'ink'>) =>
    edit((d) => {
      const live = pageOf(d, page.id).doodles.find((x) => x.id === doodle.id);
      Object.assign(live ?? {}, v);
    });
  return (
    <Section fixed title={S.doodle.section}>
      <SliderField
        label={S.doodle.width}
        unit="px"
        min={1}
        max={40}
        value={doodle.width}
        onChange={(width) => change({ width })}
      />
      <InkField value={doodle.ink} onChange={(ink) => change({ ink })} />
      <DrawnSecret page={page} item={doodle} />
    </Section>
  );
}

/** 選了東西時最上面的一列：回清單、複製、刪除（只選路線時不能複製） */
function PickedBar({ ids, copyable }: { ids: readonly string[]; copyable: boolean }) {
  const complain = useComplain();
  return (
    <div className="flex justify-between gap-2">
      <Button variant="ghost" size="sm" onClick={() => select([])} icon={<ArrowLeft />}>
        {S.item.back}
      </Button>
      <span className="inline-flex gap-1.5">
        {copyable && (
          <Button size="sm" onClick={() => complain(duplicateItems(ids))} icon={<Copy />}>
            {S.item.duplicate}
          </Button>
        )}
        <Button size="sm" onClick={() => removeItems(ids)} icon={<Trash2 />}>
          {S.item.remove}
        </Button>
      </span>
    </div>
  );
}

function ManyForm({ items }: { items: readonly { id: string; secret: boolean }[] }) {
  return (
    <Section fixed title={S.item.many(items.length)}>
      <Switch
        label={S.place.secret}
        checked={items.every((x) => x.secret)}
        onChange={(v) =>
          setSecret(
            items.map((x) => x.id),
            v,
          )
        }
      />
      <Notice>{S.item.manyHint}</Notice>
    </Section>
  );
}

export function ItemTab() {
  const sel = useUi((u) => u.sel);
  const doc = useDoc((d) => d.data);
  const page = pageOf(
    doc,
    useView((v) => v.data.pageId),
  );
  const { places, routes, marks, doodles } = useMemo(
    () => pickedOf(doc, page, sel),
    [doc, page, sel],
  );
  const items = [...places, ...routes, ...marks, ...doodles];
  if (items.length === 0) return <PlaceList doc={doc} page={page} />;

  const form = () => {
    if (items.length > 1) return <ManyForm items={items} />;
    if (places.length) return <PlaceForm key={places[0].id} page={page} place={places[0]} />;
    if (routes.length) return <RouteForm key={routes[0].id} doc={doc} route={routes[0]} />;
    if (marks.length) return <MarkForm page={page} mark={marks[0]} />;
    return <DoodleForm page={page} doodle={doodles[0]} />;
  };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <PickedBar ids={items.map((x) => x.id)} copyable={routes.length < items.length} />
      {form()}
    </div>
  );
}
