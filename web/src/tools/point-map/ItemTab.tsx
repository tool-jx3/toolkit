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
  setRouteKind,
  setSecret,
} from './actions';
import { editionOf, headingOf } from './edition';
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
import { askName, edit, pageOf, select, uiNow, useDoc, useUi, useView } from './store';
import { S } from './strings';

function PlaceList({ doc, page }: { doc: Doc; page: Page }) {
  const toast = useToast();
  const ed = useMemo(() => editionOf(doc, 'gm'), [doc]);
  return (
    <Section
      title={S.item.list}
      fixed
      actions={
        <span className="text-xs text-muted tabular-nums">
          {S.item.pageCount(page.places.length)}
        </span>
      }
    >
      <SortableList
        aria-label={S.item.list}
        items={page.places}
        getId={(p) => p.id}
        onMove={reorderPlace}
        mode="drop"
        itemClassName="flex items-center px-2 py-1.5"
        onSelect={(id) => select([id])}
        empty={<p className="m-0 text-sm text-muted">{S.item.none}</p>}
        renderItem={(p) => (
          <span className="flex min-w-0 flex-1 items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{placeTitle(ed, p)}</span>
            {p.secret ? (
              <EyeOff aria-label={S.place.secret} className="size-4 shrink-0 text-muted" />
            ) : null}
          </span>
        )}
      />
      <Button
        className="self-start"
        icon={<Plus />}
        onClick={() => {
          const r = addPlaceSomewhere();
          if ('error' in r) return toast({ title: r.error, tone: 'warning', replace: true });
          select([r.id]);
          askName();
        }}
        data-testid="add-place"
      >
        {S.item.add}
      </Button>
    </Section>
  );
}

const T = S.route;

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
      {!cross ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            disabled={!route.bends.length}
            onClick={() => patchRoute(route.id, { bends: [] })}
          >
            {T.straighten}
          </Button>
          <span className="min-w-0 flex-1 text-xs text-muted">
            {route.bends.length ? T.bends(route.bends.length) : T.bendHint}
          </span>
        </div>
      ) : null}
    </Section>
  );
}

function MarkForm({ page, mark }: { page: Page; mark: Mark }) {
  const patch = (v: Partial<Mark>) =>
    edit((d) => {
      const m = pageOf(d, page.id).marks.find((x) => x.id === mark.id);
      if (m) Object.assign(m, v);
    });
  return (
    <Section title={S.mark.section} fixed>
      <SymbolField value={mark.symbol} onChange={(symbol) => patch({ symbol })} />
      <SliderField
        label={S.mark.size}
        value={mark.size}
        min={MARK_MIN}
        max={MARK_MAX}
        unit="px"
        onChange={(size) => patch({ size })}
      />
      <SliderField
        label={S.mark.turn}
        value={mark.turn}
        min={-180}
        max={180}
        step={5}
        unit="°"
        onChange={(turn) => patch({ turn })}
      />
      <InkField value={mark.ink} onChange={(ink) => patch({ ink })} />
      <Switch
        label={S.mark.secret}
        checked={mark.secret}
        onChange={(secret) => patch({ secret })}
      />
    </Section>
  );
}

function DoodleForm({ page, doodle }: { page: Page; doodle: Doodle }) {
  const patch = (v: Partial<Doodle>) =>
    edit((d) => {
      const s = pageOf(d, page.id).doodles.find((x) => x.id === doodle.id);
      if (s) Object.assign(s, v);
    });
  return (
    <Section title={S.doodle.section} fixed>
      <SliderField
        label={S.doodle.width}
        value={doodle.width}
        min={1}
        max={40}
        unit="px"
        onChange={(width) => patch({ width })}
      />
      <InkField value={doodle.ink} onChange={(ink) => patch({ ink })} />
      <Switch
        label={S.doodle.secret}
        checked={doodle.secret}
        onChange={(secret) => patch({ secret })}
      />
    </Section>
  );
}

export function ItemTab() {
  const doc = useDoc((s) => s.data);
  const pageId = useView((s) => s.data.pageId);
  const sel = useUi((s) => s.sel);
  const toast = useToast();
  const page = pageOf(doc, pageId);
  const own = useMemo(() => pickedOf(doc, page, sel), [doc, page, sel]);
  const all = [...own.places, ...own.routes, ...own.marks, ...own.doodles];
  if (!all.length) return <PlaceList doc={doc} page={page} />;
  const hidden = all.every((x) => x.secret);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <Button size="sm" variant="ghost" icon={<ArrowLeft />} onClick={() => select([])}>
          {S.item.back}
        </Button>
        <span className="flex-1" />
        {own.routes.length < all.length ? (
          <Button
            size="sm"
            icon={<Copy />}
            onClick={() => {
              const reason = duplicateItems(uiNow().sel);
              if (reason) toast({ title: reason, tone: 'warning', replace: true });
            }}
          >
            {S.item.duplicate}
          </Button>
        ) : null}
        <Button size="sm" icon={<Trash2 />} onClick={() => removeItems(all.map((x) => x.id))}>
          {S.item.remove}
        </Button>
      </div>
      {all.length > 1 ? (
        <Section title={S.item.many(all.length)} fixed>
          <Switch
            label={S.place.secret}
            checked={hidden}
            onChange={(v) =>
              setSecret(
                all.map((x) => x.id),
                v,
              )
            }
          />
          <Notice>{S.item.manyHint}</Notice>
        </Section>
      ) : own.places[0] ? (
        <PlaceForm key={own.places[0].id} page={page} place={own.places[0]} />
      ) : own.routes[0] ? (
        <RouteForm key={own.routes[0].id} doc={doc} route={own.routes[0]} />
      ) : own.marks[0] ? (
        <MarkForm page={page} mark={own.marks[0]} />
      ) : (
        <DoodleForm page={page} doodle={own.doodles[0]} />
      )}
    </div>
  );
}
