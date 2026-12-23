/** 「部位」：一個一個挑，或直接改字 */
import { useEffect, useState } from 'react';
import { isCommon } from '@/core/textart';
import { Button, cn, Field, PRESSED_CLASS, Section, Segmented, TextArea, Toggle } from '@/ui';
import { Pills } from '@/ui/TextShelf';
import { pickFace, tool, useFinder } from './model';
import {
  CHEEKS,
  DECO_GROUPS,
  DECOS,
  type DecoGroup,
  EARS,
  EYE_GROUPS,
  EYES,
  type EyeGroup,
  MOUTHS,
  NO_DECO,
  type Pair,
  POSE_GROUPS,
  POSES,
  type Pose,
  type PoseGroup,
  SHELLS,
  TOPS,
} from './parts';
import {
  compose,
  type Face,
  type Head,
  MAX_TEXT,
  makeHead,
  parse,
  poseOf,
  type Side,
  withHead,
} from './rules';
import {
  DECO_GROUP_LABEL,
  EYE_GROUP_LABEL,
  PART_LABEL,
  PARTS,
  type PartTab,
  POSE_GROUP_LABEL,
} from './strings';

interface Item {
  key: string;
  text: string;
  label: string;
  on: boolean;
  pick: () => void;
}
function Grid({ items, wide, label }: { items: readonly Item[]; wide?: boolean; label: string }) {
  return (
    <fieldset
      className={cn(
        'm-0 grid min-w-0 gap-1.5 border-0 p-0',
        wide
          ? 'grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))]'
          : 'grid-cols-[repeat(auto-fill,minmax(3.75rem,1fr))]',
      )}
      data-testid="kao-parts"
    >
      <legend className="sr-only">{label}</legend>
      {items.map((i) => (
        <button
          key={i.key}
          type="button"
          aria-pressed={i.on}
          aria-label={i.label}
          title={i.label}
          onClick={i.pick}
          className={cn(
            'flex min-h-11 min-w-0 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-md border px-1 py-1 text-base focus-visible:outline-2 focus-visible:outline-focus',
            i.on ? PRESSED_CLASS : 'border-border bg-surface hover:border-accent',
          )}
        >
          <span className="max-w-full truncate whitespace-pre leading-snug">{i.text}</span>
          {wide && i.label !== i.text ? (
            <span className="max-w-full truncate text-xs text-muted">{i.label}</span>
          ) : null}
        </button>
      ))}
    </fieldset>
  );
}

/** 動作的示意：手擺在臉的旁邊 */
const poseSample = (p: Pose): string =>
  p.low ? p.low : `${p.before}(${p.inL}・${p.inR})${p.mid ? `${p.mid}(・)` : ''}${p.after}`;
const decoSample = (d: string): string => (d === NO_DECO ? '沒有' : d.replace('%', '(・)'));

function TextPart({ face }: { face: Face }) {
  const now = compose(face);
  const [draft, setDraft] = useState(now);
  useEffect(() => setDraft(now), [now]);
  const apply = () => {
    if (draft.trim() && draft !== now) pickFace(parse(draft));
  };
  return (
    <>
      <Field label="顏文字" hint="也可以貼上別處看到的，看得出五官的會自動拆成零件。">
        <TextArea
          value={draft}
          rows={4}
          maxLength={MAX_TEXT}
          data-testid="kao-text"
          onChange={(e) => setDraft(e.target.value)}
        />
      </Field>
      <Button
        data-testid="kao-text-apply"
        disabled={!draft.trim() || draft === now}
        onClick={apply}
      >
        套用
      </Button>
    </>
  );
}

export function PartsTab({ side }: { side: Side }) {
  const face = tool.use((d) => d.face);
  const common = useFinder((s) => s.data.common === true);
  const [part, setPart] = useState<PartTab>('eyes');
  const h = face[side];
  const [eyeGroup, setEyeGroup] = useState<EyeGroup | 'all'>('all');
  const [poseGroup, setPoseGroup] = useState<PoseGroup | null>(null);
  const poseTab = poseGroup ?? poseOf(face).group;
  const [decoGroup, setDecoGroup] = useState<DecoGroup | null>(null);
  const decoTab = decoGroup ?? DECO_GROUPS.find((g) => DECOS[g].includes(face.deco)) ?? 'star';
  const see = (text: string, on: boolean) => on || !common || isCommon(text);
  const put = (over: Partial<Head>) => pickFace(withHead(face, side, over));
  const pairs = (list: readonly Pair[], field: 'cheeks' | 'ears' | 'shell'): Item[] =>
    list
      .filter((p) => see(p.l + p.r, h[field] === p.key))
      .map((p) => ({
        key: p.key,
        text: p.l || p.r ? `${p.l} ${p.r}` : '沒有',
        label: p.label,
        on: h[field] === p.key,
        pick: () => put({ [field]: p.key }),
      }));
  const locked = h.raw !== null && ['eyes', 'mouth', 'cheeks', 'ears', 'shell'].includes(part);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented<PartTab>
        aria-label="部位"
        value={part}
        onValueChange={setPart}
        columns={4}
        options={PARTS.map((value) => ({ value, label: PART_LABEL[value] }))}
      />
      <Section title={PART_LABEL[part]} fixed>
        {locked ? (
          <>
            <p className="m-0 text-sm text-muted">
              這個顏文字拆不出五官，只能加動作、加裝飾或直接改字。
            </p>
            <Button onClick={() => pickFace(withHead(face, side, makeHead()))}>
              換成一張新的臉
            </Button>
          </>
        ) : null}
        {!locked && part === 'eyes' ? (
          <>
            <Pills<EyeGroup | 'all'>
              label="哪一種眼睛"
              value={eyeGroup}
              options={[
                { value: 'all', label: '全部' },
                ...EYE_GROUPS.map((value) => ({ value, label: EYE_GROUP_LABEL[value] })),
              ]}
              onChange={setEyeGroup}
            />
            <Grid
              label="眼睛"
              items={EYES.map((e) => ({ e, on: h.eyes[0] === e.l && h.eyes[1] === e.r }))
                .filter(({ e, on }) => see(e.l + e.r, on))
                .filter(({ e }) => eyeGroup === 'all' || e.group === eyeGroup)
                .map(({ e, on }) => ({
                  key: `${e.l} ${e.r}`,
                  text: `${e.l} ${e.r}`,
                  label: `${e.l} ${e.r}`,
                  on,
                  pick: () => put({ eyes: [e.l, e.r] }),
                }))}
            />
          </>
        ) : null}
        {!locked && part === 'mouth' ? (
          <Grid
            label="嘴巴"
            items={[
              {
                key: 'none',
                text: '沒有',
                label: '沒有嘴巴',
                on: h.mouth === '',
                pick: () => put({ mouth: '' }),
              },
              ...MOUTHS.filter((m) => see(m.text, h.mouth === m.text)).map((m) => ({
                key: m.text,
                text: m.text,
                label: m.text,
                on: h.mouth === m.text,
                pick: () => put({ mouth: m.text }),
              })),
            ]}
          />
        ) : null}
        {!locked && part === 'cheeks' ? (
          <Grid wide label="臉頰" items={pairs(CHEEKS, 'cheeks')} />
        ) : null}
        {!locked && part === 'ears' ? (
          <>
            <Grid wide label="臉旁邊的耳朵" items={pairs(EARS, 'ears')} />
            <p className="m-0 text-sm font-medium">頭上多一行</p>
            <Grid
              wide
              label="頭上多一行"
              items={TOPS.filter((t) => see(t.text, h.top === t.text)).map((t) => ({
                key: t.text,
                text: t.text || '沒有',
                label: t.label,
                on: h.top === t.text,
                pick: () => put({ top: t.text }),
              }))}
            />
          </>
        ) : null}
        {!locked && part === 'shell' ? (
          <>
            <Grid wide label="輪廓" items={pairs(SHELLS, 'shell')} />
            <Field label="眼睛和嘴巴分開一點" layout="inline">
              <Toggle checked={h.gap} onCheckedChange={(gap) => put({ gap })} />
            </Field>
            <Field label="五官和輪廓分開一點" layout="inline">
              <Toggle checked={h.pad} onCheckedChange={(pad) => put({ pad })} />
            </Field>
          </>
        ) : null}
        {part === 'pose' ? (
          <>
            <Pills<PoseGroup>
              label="哪一種動作"
              value={poseTab}
              options={POSE_GROUPS.map((value) => ({ value, label: POSE_GROUP_LABEL[value] }))}
              onChange={setPoseGroup}
            />
            <Grid
              wide
              label="動作"
              items={POSES.filter(
                (p) => p.group === poseTab && see(poseSample(p), face.pose === p.id),
              ).map((p) => ({
                key: p.id,
                text: poseSample(p),
                label: p.label,
                on: face.pose === p.id,
                pick: () => pickFace({ ...face, pose: p.id }),
              }))}
            />
          </>
        ) : null}
        {part === 'deco' ? (
          <>
            <Pills<DecoGroup>
              label="哪一種裝飾"
              value={decoTab}
              options={DECO_GROUPS.map((value) => ({ value, label: DECO_GROUP_LABEL[value] }))}
              onChange={setDecoGroup}
            />
            <Grid
              wide
              label="裝飾"
              items={[NO_DECO, ...DECOS[decoTab]]
                .filter((d) => see(d, face.deco === d))
                .map((d) => ({
                  key: d,
                  text: decoSample(d),
                  label: decoSample(d),
                  on: face.deco === d,
                  pick: () => pickFace({ ...face, deco: d }),
                }))}
            />
          </>
        ) : null}
        {part === 'text' ? <TextPart face={face} /> : null}
      </Section>
    </div>
  );
}
