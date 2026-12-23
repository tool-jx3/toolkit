/** 「屬性」分頁（規格 F56～F58）：7 個屬性的名稱、顏色、用素材包的哪一組圖 */
import { RotateCcw } from 'lucide-react';
import { readableTextColor } from '@/core/color';
import {
  Button,
  ColorField,
  Field,
  GestureScope,
  Section,
  Select,
  TextInput,
  useConfirm,
} from '@/ui';
import { defaultAttrs, LEN, NONE_COLOR, PACK_SINS, type PackSin } from './model';
import { gesture, resetAttrs, useDoc, useLibrary } from './store';
import { S } from './strings';

const DEFAULT_ATTRS = defaultAttrs();
const label = (s: string) => s[0].toUpperCase() + s.slice(1);

export function AttrsTab() {
  const attrs = useDoc((s) => s.data.attrs);
  const hasPack = useLibrary((l) => !!l.data.pack);
  const confirm = useConfirm();
  const set = (i: number, fn: (a: (typeof attrs)[number]) => void) =>
    useDoc.getState().update((d) => fn(d.attrs[i]));
  return (
    <Section title={S.attrs.title} description={S.attrs.description} fixed>
      <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label={S.attrs.title}>
        {attrs.map((a, i) => (
          <li
            key={a.id}
            className="flex min-w-0 flex-col gap-1.5 rounded-md border border-border p-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden
                className="flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                style={{ background: a.color, color: readableTextColor(a.color) }}
              >
                {[...(a.name || '・')][0]}
              </span>
              <TextInput
                aria-label={S.attrs.name(i)}
                value={a.name}
                maxLength={LEN.attrName}
                className="min-w-0 flex-1"
                onFocus={gesture.begin}
                onBlur={() => {
                  if (!useDoc.getState().data.attrs[i].name.trim())
                    set(i, (x) => {
                      x.name = DEFAULT_ATTRS[i].name;
                    });
                  gesture.commit();
                }}
                onChange={(e) =>
                  set(i, (x) => {
                    x.name = e.target.value.replace(/[\r\n]/g, '');
                  })
                }
              />
            </div>
            <GestureScope gesture={gesture}>
              <ColorField
                aria-label={S.attrs.color(a.name)}
                value={a.color}
                onChange={(v) =>
                  set(i, (x) => {
                    x.color = v.slice(0, 7);
                  })
                }
              />
            </GestureScope>
            {hasPack ? (
              <Field label={S.attrs.pack(a.name)} hint={i === 0 ? S.attrs.packHint : undefined}>
                <Select<string>
                  value={a.pack || '__none'}
                  onValueChange={(v) =>
                    set(i, (x) => {
                      x.pack = v === '__none' ? '' : (v as PackSin);
                    })
                  }
                  options={[
                    { value: '__none', label: S.attrs.packNone },
                    ...PACK_SINS.map((p) => ({ value: p, label: label(p) })),
                  ]}
                />
              </Field>
            ) : null}
          </li>
        ))}
        <li className="flex items-center gap-2 rounded-md border border-dashed border-border p-2 text-sm text-muted">
          <span
            aria-hidden
            className="size-7 shrink-0 rounded-full"
            style={{ background: NONE_COLOR }}
          />
          {S.attrs.none}
        </li>
      </ul>
      <div>
        <Button
          size="sm"
          variant="ghost"
          icon={<RotateCcw />}
          onClick={async () => {
            if (
              await confirm({
                title: S.attrs.resetTitle,
                description: S.attrs.resetDesc,
                danger: true,
              })
            )
              resetAttrs();
          }}
        >
          {S.attrs.reset}
        </Button>
      </div>
    </Section>
  );
}
