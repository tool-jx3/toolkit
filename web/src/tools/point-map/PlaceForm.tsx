/** 選了一個地點時的設定（規格 F03～F08、F20） */
import { ArrowRight, EyeOff, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Chips,
  Field,
  FieldRow,
  IconButton,
  Section,
  Segmented,
  Select,
  TextInput,
  useToast,
} from '@/ui';
import {
  addRoute,
  movePlaceToPage,
  patchPlace,
  removeItems,
  setPlaceBox,
  setPlaceNumber,
  toPolygon,
} from './actions';
import { editionOf, exitsOf } from './edition';
import { NumberField, Switch, TextField } from './fields';
import { exitText, pageTitle, placeTitle, toExitEntry } from './listing';
import { LIMITS, type Page, PLACE_MIN, type Place, SHAPES, TONES, uid } from './model';
import { patchView, select, useDoc, useUi } from './store';
import { S } from './strings';
import { colorsOf } from './themes';

const T = S.place;

/** 六種顏色：照目前的配色 */
function ToneField({ place }: { place: Place }) {
  const look = useDoc((s) => s.data.look);
  const c = useMemo(() => colorsOf(look), [look]);
  return (
    <Field label={T.tone}>
      <Segmented
        columns={6}
        value={String(place.tone)}
        onValueChange={(v) => patchPlace(place.id, { tone: Number(v) })}
        options={Array.from({ length: TONES }, (_, i) => ({
          value: String(i),
          ariaLabel: T.toneName(i + 1),
          label: (
            <span
              aria-hidden
              className="block h-5 w-7 rounded-sm border border-border-strong"
              style={{ background: c.fills[i] }}
            />
          ),
        }))}
      />
    </Field>
  );
}

function Tags({ place }: { place: Place }) {
  const [draft, setDraft] = useState('');
  const add = (t: string) => {
    const tag = t.trim().slice(0, LIMITS.tag);
    if (!tag || place.tags.includes(tag) || place.tags.length >= LIMITS.tags) return;
    patchPlace(place.id, { tags: [...place.tags, tag] });
  };
  const full = place.tags.length >= LIMITS.tags;
  return (
    <Field label={T.tags} hint={T.gmOnly}>
      <div className="flex min-w-0 flex-col gap-2">
        {place.tags.length ? (
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {place.tags.map((t) => (
              <li
                key={t}
                className="inline-flex items-center gap-1 rounded-sm border border-border bg-surface-2 py-0.5 pr-0.5 pl-2 text-xs text-fg"
              >
                {t}
                <button
                  type="button"
                  className="focus-visible:focus-ring inline-flex size-5 items-center justify-center rounded-sm text-muted hover:text-fg"
                  aria-label={T.tagRemove(t)}
                  onClick={() => patchPlace(place.id, { tags: place.tags.filter((x) => x !== t) })}
                >
                  <X aria-hidden className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <Chips
          aria-label={T.tagAdd}
          items={T.tagPresets.filter((t) => !place.tags.includes(t))}
          onPick={add}
          disabled={full}
        />
        <div className="flex gap-1.5">
          <TextInput
            aria-label={T.tagAdd}
            value={draft}
            maxLength={LIMITS.tag}
            placeholder={T.tagPlaceholder}
            disabled={full}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
              e.preventDefault();
              add(draft);
              setDraft('');
            }}
          />
          <Button
            icon={<Plus />}
            disabled={full || !draft.trim()}
            onClick={() => {
              add(draft);
              setDraft('');
            }}
          >
            {T.tagAdd}
          </Button>
        </div>
      </div>
    </Field>
  );
}

function People({ place }: { place: Place }) {
  const set = (people: Place['people']) => patchPlace(place.id, { people });
  return (
    <Section title={T.people} description={T.gmOnly} persistKey="point-map:people">
      {place.people.length ? (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {place.people.map((p) => {
            const patch = (v: Partial<typeof p>) =>
              set(place.people.map((x) => (x.id === p.id ? { ...x, ...v } : x)));
            return (
              <li key={p.id} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] gap-1.5">
                <TextField
                  aria-label={T.person}
                  placeholder={T.person}
                  value={p.name}
                  max={LIMITS.name}
                  onChange={(name) => patch({ name })}
                />
                <TextField
                  aria-label={T.stats}
                  placeholder={T.statsPlaceholder}
                  value={p.stats}
                  max={LIMITS.stats}
                  onChange={(stats) => patch({ stats })}
                />
                <IconButton
                  label={T.personRemove(p.name)}
                  icon={<Trash2 />}
                  onClick={() => set(place.people.filter((x) => x.id !== p.id))}
                />
              </li>
            );
          })}
        </ul>
      ) : null}
      <Button
        className="self-start"
        size="sm"
        icon={<Plus />}
        disabled={place.people.length >= LIMITS.people}
        onClick={() => set([...place.people, { id: uid('n'), name: '', stats: '' }])}
      >
        {T.personAdd}
      </Button>
    </Section>
  );
}

function Routes({ place }: { place: Place }) {
  const doc = useDoc((s) => s.data);
  const toast = useToast();
  const [to, setTo] = useState('');
  const ed = useMemo(() => editionOf(doc, 'gm'), [doc]);
  const exits = useMemo(() => exitsOf(ed).get(place.id) ?? [], [ed, place.id]);
  const groups = useMemo(
    () =>
      ed.pages
        .map((p, i) => ({
          label: pageTitle(p, i),
          options: p.places
            .filter((q) => q.id !== place.id)
            .map((q) => ({ value: q.id, label: placeTitle(ed, q) })),
        }))
        .filter((g) => g.options.length),
    [ed, place.id],
  );
  const known = groups.some((g) => g.options.some((o) => o.value === to));
  return (
    <Section title={T.routes} persistKey="point-map:exits">
      {exits.length ? (
        <ul className="m-0 flex list-none flex-col gap-1 p-0" data-testid="exits">
          {exits.map((e) => {
            const target = placeTitle(ed, e.to);
            return (
              <li key={e.route.id} className="flex min-w-0 items-center gap-1">
                <button
                  type="button"
                  className="focus-visible:focus-ring flex min-w-0 flex-1 items-center gap-1.5 rounded-sm px-2 py-1.5 text-left text-sm text-fg hover:bg-surface-2"
                  aria-label={T.routeOpen(target)}
                  onClick={() => select([e.route.id])}
                >
                  <span className="min-w-0 flex-1 break-words">{exitText(toExitEntry(ed, e))}</span>
                  {e.route.secret ? (
                    <EyeOff aria-hidden className="size-4 shrink-0 text-muted" />
                  ) : null}
                </button>
                <IconButton
                  label={T.routeDelete(target)}
                  icon={<Trash2 />}
                  size="sm"
                  onClick={() => {
                    removeItems([e.route.id]);
                    select([place.id]);
                  }}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">{T.routesNone}</p>
      )}
      {groups.length ? (
        <Field label={T.routeTo}>
          <div className="flex min-w-0 gap-1.5">
            <Select
              className="min-w-0 flex-1"
              value={known ? to : ''}
              onValueChange={setTo}
              options={groups}
              placeholder={T.routePick}
            />
            <Button
              icon={<ArrowRight />}
              disabled={!known}
              onClick={() => {
                const reason = addRoute(place.id, to);
                if (reason) toast({ title: reason, tone: 'warning', replace: true });
                setTo('');
              }}
            >
              {T.routeAdd}
            </Button>
          </div>
        </Field>
      ) : null}
    </Section>
  );
}

export function PlaceForm({ page, place }: { page: Page; place: Place }) {
  const pages = useDoc((s) => s.data.pages);
  const wantName = useUi((s) => s.wantName);
  const toast = useToast();
  const name = useRef<HTMLInputElement>(null);
  const first = useMemo(() => {
    let n = 1;
    for (const p of pages) {
      if (p.id === page.id) break;
      n += p.places.length;
    }
    return n;
  }, [pages, page.id]);
  useEffect(() => {
    if (!wantName) return;
    useUi.setState({ wantName: false });
    name.current?.focus();
    name.current?.select();
  }, [wantName]);

  const box = { x: place.x, y: place.y, w: place.w, h: place.h };
  return (
    <>
      <Section title={T.section} fixed>
        <Field label={T.name}>
          <TextField
            inputRef={name}
            value={place.name}
            max={LIMITS.name}
            placeholder={T.namePlaceholder}
            onChange={(v) => patchPlace(place.id, { name: v })}
            data-testid="place-name"
          />
        </Field>
        <Field label={T.text}>
          <TextField
            rows={3}
            value={place.text}
            max={LIMITS.text}
            placeholder={T.textPlaceholder}
            onChange={(v) => patchPlace(place.id, { text: v })}
          />
        </Field>
        <Field label={T.memo}>
          <TextField
            rows={3}
            value={place.memo}
            max={LIMITS.text}
            placeholder={T.memoPlaceholder}
            onChange={(v) => patchPlace(place.id, { memo: v })}
          />
        </Field>
        <Switch
          label={T.secret}
          hint={T.secretHint}
          checked={place.secret}
          onChange={(secret) => patchPlace(place.id, { secret })}
        />
        <Tags place={place} />
      </Section>
      <Routes place={place} />
      <People place={place} />
      <Section title={T.shape} persistKey="point-map:shape" summary={S.shapes[place.shape]}>
        <Field label={T.shape}>
          <Segmented
            columns={3}
            value={place.shape}
            onValueChange={(shape) => {
              if (shape === 'poly') toPolygon(place.id);
              else patchPlace(place.id, { shape, corners: undefined });
            }}
            options={SHAPES.map((v) => ({ value: v, label: S.shapes[v] }))}
          />
        </Field>
        <ToneField place={place} />
        <FieldRow columns={2}>
          <NumberField
            label={T.w}
            value={place.w}
            min={PLACE_MIN}
            max={page.w}
            unit="px"
            onChange={(w) => setPlaceBox(place.id, { ...box, w })}
          />
          <NumberField
            label={T.h}
            value={place.h}
            min={PLACE_MIN}
            max={page.h}
            unit="px"
            onChange={(h) => setPlaceBox(place.id, { ...box, h })}
          />
          <NumberField
            label={T.x}
            value={place.x}
            min={0}
            max={page.w - place.w}
            unit="px"
            onChange={(x) => setPlaceBox(place.id, { ...box, x })}
          />
          <NumberField
            label={T.y}
            value={place.y}
            min={0}
            max={page.h - place.h}
            unit="px"
            onChange={(y) => setPlaceBox(place.id, { ...box, y })}
          />
        </FieldRow>
      </Section>
      <Section title={T.order} persistKey="point-map:order" defaultOpen={false}>
        <NumberField
          label={T.no}
          hint={T.noHint}
          value={first + page.places.indexOf(place)}
          min={first}
          max={first + page.places.length - 1}
          onChange={(n) => setPlaceNumber(place.id, n, first)}
        />
        {pages.length > 1 ? (
          <Field label={T.movePage}>
            <Select
              value={page.id}
              onValueChange={(id) => {
                const reason = movePlaceToPage(place.id, id);
                if (reason) toast({ title: reason, tone: 'warning', replace: true });
                else patchView({ tab: 'item' });
              }}
              options={pages.map((p, i) => ({ value: p.id, label: pageTitle(p, i) }))}
            />
          </Field>
        ) : null}
      </Section>
    </>
  );
}
