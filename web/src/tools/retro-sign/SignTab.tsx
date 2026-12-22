/** 「招牌」分頁：種類、樣子、顏色。 */
import { RotateCcw } from 'lucide-react';
import { Button, ColorField, Field, Section, Segmented, Slider, ThumbChoice, Toggle } from '@/ui';
import {
  CLOTHS_MAX,
  type Colors,
  type Doc,
  KINDS,
  type Kind,
  type Looks,
  newLooks,
  TURNABLE,
} from './model';
import { step, tweak, useDoc } from './store';
import { S } from './strings';
import { useKindThumbs } from './thumbs';

const T = S.sign;

/** 改這種招牌自己的樣子 */
const look = <K extends Kind>(kind: K, recipe: (l: Looks[K]) => void): void =>
  step((d: Doc) => recipe(d.looks[kind]));

function Pick<V extends string>({
  label,
  value,
  names,
  onChange,
}: {
  label: string;
  value: V;
  names: Record<V, string>;
  onChange: (v: V) => void;
}) {
  return (
    <Field label={label}>
      <Segmented
        value={value}
        onValueChange={onChange}
        options={(Object.keys(names) as V[]).map((v) => ({ value: v, label: names[v] }))}
      />
    </Field>
  );
}

function Switch({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Field label={label} layout="inline">
      <Toggle checked={on} onCheckedChange={onChange} />
    </Field>
  );
}

function KindOptions() {
  const kind = useDoc((s) => s.data.kind);
  const looks = useDoc((s) => s.data.looks);
  switch (kind) {
    case 'enamel': {
      const l = looks.enamel;
      return (
        <>
          <Pick
            label={T.edge}
            value={l.edge}
            names={T.edges}
            onChange={(v) =>
              look('enamel', (x) => {
                x.edge = v;
              })
            }
          />
          <Pick
            label={T.mount}
            value={l.mount}
            names={T.mounts}
            onChange={(v) =>
              look('enamel', (x) => {
                x.mount = v;
              })
            }
          />
        </>
      );
    }
    case 'lightbox':
      return (
        <Switch
          label={T.band}
          on={looks.lightbox.band}
          onChange={(v) =>
            look('lightbox', (x) => {
              x.band = v;
            })
          }
        />
      );
    case 'side':
      return (
        <>
          <Pick
            label={T.face}
            value={looks.side.face}
            names={T.faces}
            onChange={(v) =>
              look('side', (x) => {
                x.face = v;
              })
            }
          />
          <Pick
            label={T.toward}
            value={looks.side.toward}
            names={T.towards}
            onChange={(v) =>
              look('side', (x) => {
                x.toward = v;
              })
            }
          />
        </>
      );
    case 'neon':
      return (
        <>
          <Pick
            label={T.back}
            value={looks.neon.back}
            names={T.backs}
            onChange={(v) =>
              look('neon', (x) => {
                x.back = v;
              })
            }
          />
          <Switch
            label={T.border}
            on={looks.neon.border}
            onChange={(v) =>
              look('neon', (x) => {
                x.border = v;
              })
            }
          />
        </>
      );
    case 'wood':
      return (
        <>
          <Pick
            label={T.cut}
            value={looks.wood.cut}
            names={T.cuts}
            onChange={(v) =>
              look('wood', (x) => {
                x.cut = v;
              })
            }
          />
          <Switch
            label={T.gold}
            on={looks.wood.gold}
            onChange={(v) =>
              look('wood', (x) => {
                x.gold = v;
              })
            }
          />
          <Switch
            label={T.frame}
            on={looks.wood.frame}
            onChange={(v) =>
              look('wood', (x) => {
                x.frame = v;
              })
            }
          />
        </>
      );
    case 'noren':
      return (
        <>
          <Field label={T.cloths} hint={T.clothsHint}>
            <Slider
              value={looks.noren.cloths}
              min={0}
              max={CLOTHS_MAX}
              valueText={(v) => (v ? `${v}` : T.clothsAuto)}
              onChange={(v) =>
                tweak((d) => {
                  d.looks.noren.cloths = v;
                })
              }
            />
          </Field>
          <Switch
            label={T.long}
            on={looks.noren.long}
            onChange={(v) =>
              look('noren', (x) => {
                x.long = v;
              })
            }
          />
        </>
      );
    case 'lantern':
      return (
        <>
          <Pick
            label={T.shape}
            value={looks.lantern.shape}
            names={T.shapes}
            onChange={(v) =>
              look('lantern', (x) => {
                x.shape = v;
              })
            }
          />
          <Pick
            label={T.each}
            value={looks.lantern.each ? 'each' : 'one'}
            names={T.eachs}
            onChange={(v) =>
              look('lantern', (x) => {
                x.each = v === 'each';
              })
            }
          />
        </>
      );
    case 'awning':
      return (
        <Pick
          label={T.wave}
          value={looks.awning.wave ? 'wave' : 'straight'}
          names={T.waves}
          onChange={(v) =>
            look('awning', (x) => {
              x.wave = v === 'wave';
            })
          }
        />
      );
  }
}

/** 目前的樣子用不到的顏色不列出來 */
function colorKeys(d: Doc): (keyof Colors)[] {
  const all: (keyof Colors)[] = ['ground', 'ink', 'trim'];
  return all.filter((k) => {
    if (d.kind === 'noren') return k !== 'trim';
    if (d.kind === 'wood') return k === 'ground' || k === (d.looks.wood.gold ? 'trim' : 'ink');
    if (d.kind === 'neon') return k !== 'ground' || d.looks.neon.back === 'board';
    return true;
  });
}

export function SignTab() {
  const doc = useDoc((s) => s.data);
  const { kind } = doc;
  const { draw, count } = useKindThumbs();
  const colors = doc.looks[kind].colors;
  const fixed = T.fixed[kind];
  return (
    <div className="flex min-w-0 flex-col gap-3" data-kind-thumbs={count}>
      <Section title={T.kind} fixed>
        <ThumbChoice<Kind>
          aria-label={T.kind}
          options={KINDS.map((k) => ({ value: k, label: S.kinds[k] }))}
          value={kind}
          onValueChange={(v) =>
            step((d) => {
              d.kind = v;
            })
          }
          draw={draw}
          thumbWidth={192}
          thumbHeight={108}
        />
      </Section>
      <Section title={T.look} fixed description={TURNABLE.includes(kind) ? undefined : fixed}>
        {TURNABLE.includes(kind) ? (
          <Pick
            label={T.direction}
            value={doc.looks[kind].vertical ? 'down' : 'across'}
            names={T.directions}
            onChange={(v) =>
              step((d) => {
                d.looks[d.kind].vertical = v === 'down';
              })
            }
          />
        ) : null}
        <KindOptions />
      </Section>
      <Section title={T.colors} fixed>
        {colorKeys(doc).map((k) => (
          <Field key={k} label={T.color[kind][k]}>
            <ColorField
              value={colors[k]}
              onChange={(v) =>
                tweak((d) => {
                  d.looks[d.kind].colors[k] = v.slice(0, 7).toLowerCase();
                })
              }
            />
          </Field>
        ))}
        <Button
          size="sm"
          variant="ghost"
          icon={<RotateCcw />}
          className="self-start"
          onClick={() =>
            step((d) => {
              d.looks[d.kind].colors = newLooks()[d.kind].colors;
            })
          }
        >
          {T.resetColors}
        </Button>
      </Section>
    </div>
  );
}
