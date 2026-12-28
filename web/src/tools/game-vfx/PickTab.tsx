/** 挑特效：照屬性篩、打字找 */
import { useMemo } from 'react';
import { Chips, Field, TemplateGallery, type TemplateItem } from '@/ui';
import { EFFECTS, type Effect } from './catalog';
import { SHEET_COLUMNS, SHEET_ROWS } from './gallery';
import { tool, wear } from './model';
import { ELEMENTS, type Element, KINDS } from './rules';
import { ELEMENT_LABEL, KIND_LABEL } from './strings';
import sheet from './thumbs.webp?url';

/** 大圖（thumbs.webp）裡的一格 */
function Thumb({ index }: { index: number }) {
  const x = index % SHEET_COLUMNS;
  const y = Math.floor(index / SHEET_COLUMNS);
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none block size-full"
      style={{
        backgroundImage: `url(${sheet})`,
        backgroundSize: `${SHEET_COLUMNS * 100}% ${SHEET_ROWS * 100}%`,
        backgroundPosition: `${(x * 100) / (SHEET_COLUMNS - 1)}% ${(y * 100) / (SHEET_ROWS - 1)}%`,
      }}
    />
  );
}
const CARDS: readonly TemplateItem<Effect>[] = EFFECTS.map((e, i) => ({
  id: e.id,
  name: e.name,
  description: e.note,
  tags: [KIND_LABEL[e.kind]],
  thumbnail: <Thumb index={i} />,
  data: e,
}));
const wordsOf = (e: Effect) =>
  [e.name, e.note, KIND_LABEL[e.kind], ...e.schools.map((s) => ELEMENT_LABEL[s])].join(' ');
const match = (t: TemplateItem<Effect>, query: string) =>
  query.split(/\s+/).every((w) => wordsOf(t.data).includes(w));

export type Sieve = Element | 'all';
export function PickTab({
  sieve,
  onSieve,
  onWear,
}: {
  /** 只看哪一種屬性；換到別的分頁再回來要還在 */
  sieve: Sieve;
  onSieve: (next: Sieve) => void;
  onWear: () => void;
}) {
  const active = tool.use((d) => d.effect);
  const cards = useMemo(
    () => (sieve === 'all' ? CARDS : CARDS.filter((c) => c.data.schools.includes(sieve))),
    [sieve],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Field label="屬性">
        <Chips
          aria-label="屬性"
          value={sieve}
          onPick={(v) => onSieve(v as Sieve)}
          items={[
            { value: 'all', label: '全部' },
            ...ELEMENTS.map(([value, label]) => ({ value, label })),
          ]}
        />
      </Field>
      <TemplateGallery<Effect>
        key={sieve}
        size="sm"
        confirm={false}
        aria-label="特效"
        templates={cards}
        tagOrder={KINDS.map(([, label]) => label)}
        activeId={active}
        search={{ label: '找特效', placeholder: '找特效，例如：隕石、雷、劍', match }}
        onApply={(t) => {
          tool.edit((d) => wear(d, t.data.id));
          onWear();
        }}
      />
    </div>
  );
}
