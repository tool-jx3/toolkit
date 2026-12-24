/** 衣服：整套換、一件一件換，每一件都能改顏色與花樣 */
import { Palette, Shirt } from 'lucide-react';
import { Button, Field, Notice, Section, Select } from '@/ui';
import { Ink, Live } from './bits';
import { itemOf, WEAR } from './catalog';
import { Col, DollPicker, useDoll } from './DollPanel';
import { editDoll, setWear, undress, wearSet } from './edits';
import { PRINT_LABEL, PRINTS, type Print } from './materials';
import { type GridOption, optionsOf, PartGrid } from './PartGrid';
import { SET_LIST, type SetId, wearOf } from './sets';
import { SLOT_LABEL } from './strings';
import { SLOTS, type Slot, type Wear } from './types';

const NONE: GridOption<string> = { value: 'none', label: '不穿' };
export const listOf = (slot: string): GridOption<string>[] => [
  NONE,
  ...optionsOf(WEAR[slot] as Record<string, { label: string }>),
];
const OPTIONS = Object.fromEntries(SLOTS.map((s) => [s, listOf(s)])) as Record<
  Slot,
  GridOption<string>[]
>;
const SETS_OPTIONS = optionsOf(SET_LIST);
const PRINT_OPTIONS = PRINTS.map((value) => ({ value, label: PRINT_LABEL[value] }));

/** 一件的顏色與花樣 */
export function WearColors({
  slot,
  wear,
  onChange,
}: {
  slot: string;
  wear: Wear;
  onChange: (f: (w: Wear) => void) => void;
}) {
  const it = itemOf(slot, wear.id);
  return (
    <div className="flex flex-col gap-3 rounded-md border border-border p-2.5">
      <div className="grid grid-cols-3 gap-2">
        {(['a', 'b', 'c'] as const).map((k, i) => (
          <Field key={k} label={['主色', '第二色', '第三色'][i] as string}>
            <Ink
              value={wear[k]}
              showInput={false}
              onChange={(v) =>
                onChange((w) => {
                  w[k] = v;
                })
              }
            />
          </Field>
        ))}
      </div>
      <Field label="布料的花樣">
        <Select<Print>
          value={wear.print}
          options={PRINT_OPTIONS}
          onValueChange={(v) =>
            onChange((w) => {
              w.print = v;
            })
          }
        />
      </Field>
      {wear.print === 'plain' ? null : (
        <Field label="花樣大小">
          <Live
            value={wear.size}
            min={0.4}
            max={2.5}
            step={0.05}
            unit="倍"
            onChange={(v) =>
              onChange((w) => {
                w.size = v;
              })
            }
          />
        </Field>
      )}
      <Button
        size="sm"
        onClick={() =>
          onChange((w) => {
            if (it)
              Object.assign(w, {
                a: it.ink[0],
                b: it.ink[1],
                c: it.ink[2],
                print: 'plain',
                size: 1,
              });
          })
        }
      >
        回到原本的顏色
      </Button>
    </div>
  );
}
function One({ slot }: { slot: Slot }) {
  const d = useDoll();
  const w = d.wear[slot];
  const name = w ? (itemOf(slot, w.id)?.label ?? '') : '不穿';
  const hidden = slot === 'bottom' && w && d.wear.top && itemOf('top', d.wear.top.id)?.whole;
  return (
    <Section
      title={SLOT_LABEL[slot]}
      persistKey={`animal-booth:wear-${slot}`}
      defaultOpen={slot === 'top' || slot === 'head'}
      summary={name}
    >
      {hidden ? <Notice tone="info">現在的上衣是連身的，褲子和裙子看不到。</Notice> : null}
      <PartGrid
        label={SLOT_LABEL[slot]}
        kind={slot}
        value={w?.id ?? 'none'}
        options={OPTIONS[slot]}
        onChange={(id) => setWear(slot, id === 'none' ? null : wearOf(slot, id))}
      />
      {w ? (
        <WearColors
          slot={slot}
          wear={w}
          onChange={(f) =>
            editDoll((x) => {
              const v = x.wear[slot];
              if (v) f(v);
            })
          }
        />
      ) : null}
    </Section>
  );
}
/** 三個顏色一組，隨機分給身上的衣服 */
const PALETTES: readonly [string, string, string][] = [
  ['#ffb3c7', '#fff6f0', '#e8758f'],
  ['#9cc9f0', '#fffdf8', '#5b86c4'],
  ['#ffd978', '#fff8e6', '#e39a4a'],
  ['#a9d8b8', '#fdfbef', '#5f9a78'],
  ['#c9b6f0', '#fff7fd', '#8a6fc8'],
  ['#e8785f', '#fff0dc', '#8a4a40'],
  ['#4f5a80', '#f2e9da', '#d9a94e'],
  ['#3f3a48', '#f3ecf0', '#c8506a'],
  ['#c9a27c', '#fff6e8', '#7a5a44'],
  ['#8fd3d0', '#fff4f0', '#f08a8a'],
];
function recolor(): void {
  const pick = PALETTES[Math.floor(Math.random() * PALETTES.length)] as (typeof PALETTES)[number];
  editDoll((d) => {
    for (const [i, s] of SLOTS.entries()) {
      const w = d.wear[s];
      if (!w) continue;
      const [a, b, c] = pick;
      /* 上衣用淡的、外套與下身用深的，才分得出層次 */
      const order =
        s === 'outer' || s === 'bottom' || s === 'feet'
          ? [c, a, b]
          : s === 'top' && d.wear.outer
            ? [b, a, c]
            : i % 2
              ? [c, b, a]
              : [a, b, c];
      Object.assign(w, { a: order[0], b: order[1], c: order[2] });
    }
  });
}
export function WearPanel() {
  const d = useDoll();
  const any = SLOTS.some((s) => d.wear[s]);
  return (
    <Col>
      <DollPicker />
      <div className="flex flex-wrap gap-1.5">
        <Button icon={<Palette />} disabled={!any} onClick={recolor} data-testid="booth-recolor">
          換一組顏色
        </Button>
        <Button icon={<Shirt />} disabled={!any} onClick={undress}>
          全部脫掉
        </Button>
      </div>
      <Section
        title="整套"
        description="衣服和手上的東西一起換，換完還是可以一件一件改。"
        persistKey="animal-booth:sets"
      >
        <PartGrid<SetId | ''>
          label="整套"
          kind="set"
          value=""
          options={SETS_OPTIONS}
          onChange={(id) => id && wearSet(id)}
        />
      </Section>
      {SLOTS.map((s) => (
        <One key={s} slot={s} />
      ))}
    </Col>
  );
}
