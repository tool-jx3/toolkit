/** 「衣服」「配件」分頁（規格 3.1）。 */
import { X } from 'lucide-react';
import { useCallback, useMemo } from 'react';
import { Button, Chips, Field, FieldRow, IconButton, Section, Select } from '@/ui';
import { THUMB_GRID, ThumbButton } from '@/ui/ChibiFields';
import { useToast } from '@/ui/Toast';
import { keysOf, PATTERN, STUFF, type StuffId } from './catalog';
import { PALETTES, TINTS } from './colors';
import { Hue, Picks, useBase } from './fields';
import { PATTERNS, type PatternId } from './figure/body';
import { GARMENTS, SLOTS, type Slot } from './figure/clothes';
import { EXTRA_BY_ID, EXTRA_GROUPS, EXTRAS, type ExtraGroup } from './figure/extras';
import { MAX_EXTRAS, piece, putOn, toggleExtra, tool } from './model';
import { COLORLESS } from './prompt';
import { recolor } from './random';
import { patchView, useView } from './session';
import { GROUP_LABEL, SLOT_LABEL } from './strings';
import { type Base, drawExtra, drawPiece, THUMB_W } from './thumbs';

function PieceFields({ slot }: { slot: Slot }) {
  const w = tool.use((d) => d.now.wear[slot]);
  if (!w) return null;
  const edit = (fn: (p: NonNullable<typeof w>) => void) =>
    tool.edit((d) => {
      const p = d.now.wear[slot];
      if (p) fn(p);
    });
  return (
    <>
      <FieldRow columns={2}>
        <Hue
          label="顏色"
          tints={TINTS}
          value={w.c}
          onChange={(d, v) => {
            const p = d.now.wear[slot];
            if (p) p.c = v;
          }}
        />
        <Hue
          label="第二色"
          hint="領子、花紋、滾邊。"
          tints={TINTS}
          value={w.c2}
          onChange={(d, v) => {
            const p = d.now.wear[slot];
            if (p) p.c2 = v;
          }}
        />
      </FieldRow>
      <FieldRow columns={2}>
        <Field label="花紋">
          <Select<PatternId>
            value={w.pattern}
            options={PATTERNS.map((value) => ({ value, label: PATTERN[value].zh }))}
            onValueChange={(v) =>
              edit((p) => {
                p.pattern = v;
              })
            }
          />
        </Field>
        <Field label="布料" hint="只寫進提示詞，圖不會變。">
          <Select<StuffId>
            value={w.stuff}
            options={keysOf(STUFF).map((value) => ({ value, label: STUFF[value].zh }))}
            onValueChange={(v) =>
              edit((p) => {
                p.stuff = v;
              })
            }
          />
        </Field>
      </FieldRow>
    </>
  );
}
export function WearTab() {
  const slot = useView((s) => s.data.slot);
  const wear = tool.use((d) => d.now.wear);
  const now = wear[slot]?.id ?? 'none';
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, b: Base, id: string) =>
      drawPiece(ctx, b, slot, id === 'none' ? '' : id),
    [slot],
  );
  const options = useMemo(
    () => [
      { value: 'none', label: '不穿' },
      ...GARMENTS.filter((g) => g.slot === slot).map((g) => ({ value: g.id, label: g.zh })),
    ],
    [slot],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="整套換色" persistKey="chara-prompt:palette" defaultOpen={false}>
        <div className="flex flex-wrap gap-2">
          {PALETTES.map((p) => (
            <Button key={p.id} size="sm" onClick={() => tool.edit((d) => recolor(d.now, p))}>
              <span
                aria-hidden
                className="mr-1 inline-flex overflow-hidden rounded-sm border border-border"
              >
                {p.c.map((c) => (
                  <span key={c} className="block h-3.5 w-2.5" style={{ background: c }} />
                ))}
              </span>
              {p.name}
            </Button>
          ))}
        </div>
      </Section>
      <Section title="穿什麼" fixed>
        <Chips
          aria-label="哪一件"
          size="md"
          items={SLOTS.map((value) => ({
            value,
            label: `${SLOT_LABEL[value]}${wear[value] ? ' ✓' : ''}`,
          }))}
          value={slot}
          onPick={(v) => patchView({ slot: v as Slot })}
        />
        {slot === 'dress' && <p className="m-0 text-sm text-muted">穿連身的會脫掉上衣和下身。</p>}
        <PieceFields slot={slot} />
        <Picks
          label={SLOT_LABEL[slot]}
          view={slot}
          value={now}
          options={options}
          onPick={(id) =>
            tool.edit((d) => {
              const old = d.now.wear[slot];
              /* 換款式時留著布料 */
              putOn(d.now, slot, id === 'none' ? null : piece(id, old ? { stuff: old.stuff } : {}));
            })
          }
          draw={draw}
        />
      </Section>
    </div>
  );
}

function ExtraButton({
  id,
  base,
  on,
  full,
}: {
  id: string;
  base: Base;
  on: boolean;
  full: () => void;
}) {
  const draw = useCallback((ctx: CanvasRenderingContext2D) => drawExtra(ctx, base, id), [base, id]);
  return (
    <ThumbButton
      label={EXTRA_BY_ID.get(id)!.zh}
      draw={draw}
      pressed={on}
      width={THUMB_W}
      height={THUMB_W}
      onClick={() => {
        if (!on && tool.now().now.extras.length >= MAX_EXTRAS) full();
        else tool.edit((d) => toggleExtra(d.now, id));
      }}
    />
  );
}
export function ExtrasTab() {
  const group = useView((s) => s.data.group);
  const extras = tool.use((d) => d.now.extras);
  const base = useBase();
  const toast = useToast();
  const count = (g: ExtraGroup) => extras.filter((e) => EXTRA_BY_ID.get(e.id)?.group === g).length;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {extras.length > 0 && (
        <Section title={`戴著的（${extras.length}）`} persistKey="chara-prompt:extras">
          <ul className="m-0 flex list-none flex-col gap-3 p-0" data-testid="chara-extras">
            {extras.map((e, i) => {
              const x = EXTRA_BY_ID.get(e.id)!;
              return (
                <li key={e.id} className="flex min-w-0 flex-col gap-1.5">
                  <span className="flex items-center justify-between gap-2 text-sm font-medium">
                    {x.zh}
                    <IconButton
                      size="sm"
                      label={`拿掉${x.zh}`}
                      icon={<X />}
                      onClick={() => tool.edit((d) => toggleExtra(d.now, e.id))}
                    />
                  </span>
                  {!COLORLESS.has(e.id) && (
                    <FieldRow columns={2}>
                      <Hue
                        label="顏色"
                        tints={TINTS}
                        value={e.c}
                        onChange={(d, v) => {
                          const p = d.now.extras[i];
                          if (p) p.c = v;
                        }}
                      />
                      {x.c !== x.c2 && (
                        <Hue
                          label="第二色"
                          tints={TINTS}
                          value={e.c2}
                          onChange={(d, v) => {
                            const p = d.now.extras[i];
                            if (p) p.c2 = v;
                          }}
                        />
                      )}
                    </FieldRow>
                  )}
                </li>
              );
            })}
          </ul>
        </Section>
      )}
      <Section title="加上什麼" fixed description={`可以選好幾個，最多 ${MAX_EXTRAS} 個。`}>
        <Chips
          aria-label="哪裡的配件"
          size="md"
          items={EXTRA_GROUPS.map((value) => ({
            value,
            label: `${GROUP_LABEL[value]}${count(value) ? ` ${count(value)}` : ''}`,
          }))}
          value={group}
          onPick={(v) => patchView({ group: v as ExtraGroup })}
        />
        <ul className={THUMB_GRID}>
          {EXTRAS.filter((e) => e.group === group).map((e) => (
            <li key={e.id} className="min-w-0">
              <ExtraButton
                id={e.id}
                base={base}
                on={extras.some((v) => v.id === e.id)}
                full={() => toast({ title: `最多 ${MAX_EXTRAS} 個，先拿掉一個`, tone: 'warning' })}
              />
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
