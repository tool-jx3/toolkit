import { useState } from 'react';
import { Chips, Field, Section, Segmented, TextInput } from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { useMediaQuery } from '@/ui/useMediaQuery';
import { DetailHost } from './Details';
import { KEYWORDS, SINS } from './data';
import { FusionView } from './FusionView';
import { GuideView } from './GuideView';
import { EventsView, GiftsView, PacksView } from './ListViews';
import {
  ANY,
  DIFFICULTIES,
  EVENT_KINDS,
  type MirrorDoc,
  MODES,
  type Mode,
  SOURCES,
  tool,
} from './model';
import { PlanView } from './PlanView';
import { DIFFICULTY_LABEL, EVENT_KIND_LABEL, MODE_LABEL, S, SOURCE_LABEL } from './strings';

type Searchable = Exclude<Mode, 'guide' | 'plan'>;
const searchable = (mode: Mode): mode is Searchable => mode !== 'guide' && mode !== 'plan';

const withAll = (none: number, names: readonly string[], first = 0) => [
  { value: String(none), label: S.all },
  ...names.map((label, i) => ({ value: String(i + first), label })),
];
const KEYWORD_ITEMS = withAll(ANY, KEYWORDS);
const SIN_ITEMS = withAll(ANY, SINS);
const TIER_ITEMS = withAll(0, [1, 2, 3, 4, 5].map(S.tierName), 1);
const FLOOR_ITEMS = withAll(0, [1, 2, 3, 4, 5].map(S.floorName), 1);

function Pick({
  label,
  value,
  items,
  onPick,
}: {
  label: string;
  value: string | number;
  items: { value: string; label: string }[];
  onPick: (d: MirrorDoc, v: string) => void;
}) {
  return (
    <Field label={label}>
      <Chips
        aria-label={label}
        value={String(value)}
        items={items}
        onPick={(v) => tool.edit((d) => onPick(d, v))}
      />
    </Field>
  );
}

function Filters({ mode }: { mode: Searchable }) {
  const doc = tool.use((d) => d);
  if (mode === 'gifts')
    return (
      <>
        <Pick
          label={S.keyword}
          value={doc.gift.keyword}
          items={KEYWORD_ITEMS}
          onPick={(d, v) => {
            d.gift.keyword = Number(v);
          }}
        />
        <Pick
          label={S.tier}
          value={doc.gift.tier}
          items={TIER_ITEMS}
          onPick={(d, v) => {
            d.gift.tier = Number(v);
          }}
        />
        <Pick
          label={S.source}
          value={doc.gift.source}
          items={SOURCES.map((v) => ({ value: v, label: SOURCE_LABEL[v] }))}
          onPick={(d, v) => {
            d.gift.source = v as MirrorDoc['gift']['source'];
          }}
        />
        <Pick
          label={S.sin}
          value={doc.gift.sin}
          items={SIN_ITEMS}
          onPick={(d, v) => {
            d.gift.sin = Number(v);
          }}
        />
      </>
    );
  if (mode === 'packs')
    return (
      <>
        <Pick
          label={S.difficulty}
          value={doc.pack.difficulty}
          items={[
            { value: 'all', label: S.all },
            ...DIFFICULTIES.map((v) => ({ value: v, label: DIFFICULTY_LABEL[v] })),
          ]}
          onPick={(d, v) => {
            d.pack.difficulty = v as MirrorDoc['pack']['difficulty'];
          }}
        />
        {doc.pack.difficulty === 'I' || doc.pack.difficulty === 'X' ? null : (
          <Pick
            label={S.floor}
            value={doc.pack.floor}
            items={FLOOR_ITEMS}
            onPick={(d, v) => {
              d.pack.floor = Number(v);
            }}
          />
        )}
      </>
    );
  if (mode === 'events')
    return (
      <>
        <Pick
          label={S.eventKind}
          value={doc.event.kind}
          items={EVENT_KINDS.map((v) => ({ value: v, label: EVENT_KIND_LABEL[v] }))}
          onPick={(d, v) => {
            d.event.kind = v as MirrorDoc['event']['kind'];
          }}
        />
        <Pick
          label={S.checkSin}
          value={doc.event.sin}
          items={SIN_ITEMS}
          onPick={(d, v) => {
            d.event.sin = Number(v);
          }}
        />
      </>
    );
  return (
    <Pick
      label={S.keyword}
      value={doc.fusion.keyword}
      items={KEYWORD_ITEMS}
      onPick={(d, v) => {
        d.fusion.keyword = Number(v);
      }}
    />
  );
}

/** 收起來時標題列寫目前選了什麼 */
function summaryOf(d: MirrorDoc, mode: Searchable): string {
  const keyword = (k: number) => (k === ANY ? '' : (KEYWORDS[k] ?? ''));
  const sin = (s: number) => (s === ANY ? '' : (SINS[s] ?? ''));
  const floor = d.pack.difficulty === 'I' || d.pack.difficulty === 'X' ? 0 : d.pack.floor;
  const parts = {
    gifts: [
      keyword(d.gift.keyword),
      d.gift.tier ? S.tierName(d.gift.tier) : '',
      d.gift.source === 'all' ? '' : SOURCE_LABEL[d.gift.source],
      sin(d.gift.sin),
    ],
    packs: [
      d.pack.difficulty === 'all' ? '' : DIFFICULTY_LABEL[d.pack.difficulty],
      floor ? S.floorName(floor) : '',
    ],
    events: [d.event.kind === 'all' ? '' : EVENT_KIND_LABEL[d.event.kind], sin(d.event.sin)],
    fusion: [keyword(d.fusion.keyword)],
  }[mode].filter(Boolean);
  return parts.join('、') || S.all;
}

export function App() {
  const doc = tool.use((d) => d);
  const { mode } = doc;
  /* 手機上先收起來，結果才不會被推到很下面 */
  const wide = useMediaQuery('(min-width: 1024px)');
  const [queries, setQueries] = useState({ gifts: '', packs: '', events: '', fusion: '' });
  const finding = searchable(mode);
  return (
    <DetailHost>
      <DocToolShell
        tool={tool}
        usage={S.usage}
        pictureFonts={false}
        settings={null}
        preview={null}
        body={
          <div
            className={
              finding
                ? 'grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(300px,360px)_minmax(0,1fr)]'
                : 'flex flex-col gap-4'
            }
          >
            <aside aria-label="設定" className="flex min-w-0 flex-col gap-3">
              <h2 className="sr-only">設定</h2>
              <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3">
                <Field label={S.modes}>
                  <Segmented
                    value={mode}
                    columns={3}
                    options={MODES.map((v) => ({ value: v, label: MODE_LABEL[v] }))}
                    onValueChange={(v) =>
                      tool.edit((d) => {
                        d.mode = v;
                      })
                    }
                  />
                </Field>
                {finding ? (
                  <Field label={S.search}>
                    <TextInput
                      type="search"
                      value={queries[mode]}
                      placeholder={S.searchHint[mode]}
                      onChange={(e) => setQueries({ ...queries, [mode]: e.target.value })}
                    />
                  </Field>
                ) : null}
              </div>
              {finding ? (
                <Section
                  title={S.filter}
                  defaultOpen={wide}
                  persistKey={wide ? 'mirror-filter' : 'mirror-filter-small'}
                  summary={summaryOf(doc, mode)}
                >
                  <div className="flex flex-col gap-3">
                    <Filters mode={mode} />
                  </div>
                </Section>
              ) : null}
            </aside>
            <section aria-label="結果" className="flex min-w-0 flex-col gap-3">
              <h2 className="sr-only">{MODE_LABEL[mode]}</h2>
              {mode === 'gifts' ? <GiftsView query={queries.gifts} /> : null}
              {mode === 'packs' ? <PacksView query={queries.packs} /> : null}
              {mode === 'events' ? <EventsView query={queries.events} /> : null}
              {mode === 'fusion' ? <FusionView query={queries.fusion} /> : null}
              {mode === 'guide' ? <GuideView /> : null}
              {mode === 'plan' ? <PlanView /> : null}
            </section>
          </div>
        }
      />
    </DetailHost>
  );
}
