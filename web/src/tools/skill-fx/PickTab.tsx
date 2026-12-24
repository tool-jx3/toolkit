/** 挑特效：精選、招式、組合、零件；整個換掉，或調整過再疊上去 */
import { MAX_LAYERS } from '@/core/spellfx';
import {
  Field,
  LoopThumb,
  Section,
  Segmented,
  Slider,
  TemplateGallery,
  type TemplateItem,
  useToast,
} from '@/ui';
import { KINDS } from './catalog';
import { paintThumb, THUMB } from './clip';
import { mergeSpell } from './fit';
import { SAMPLES, type Sample, SHEET_COLUMNS, SHEET_ROWS, type Shelf } from './gallery';
import { tool, wear } from './model';
import { FIT_LIMITS, type Fit, PLAIN_FIT } from './rules';
import type { Focus } from './shared';
import sheet from './thumbs.webp?url';

/**
 * 平常是大圖裡的一格，滑鼠停上去才真的畫。
 * 不接指標：按下去的瞬間換成會動的那一個時，瀏覽器會因為按到的東西不見了而不算點擊。
 */
function Thumb({ index, sample, playing }: { index: number; sample: Sample; playing: boolean }) {
  const [from, to, still] = sample.play;
  if (playing)
    return (
      <LoopThumb
        {...THUMB}
        className="pointer-events-none"
        playing
        period={to - from}
        stillTime={-1}
        draw={(ctx, u) => paintThumb(ctx, sample.spell(), u < 0 ? still : from + u * (to - from))}
      />
    );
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
const cards = (shelf: Shelf): TemplateItem<Sample>[] =>
  SAMPLES.flatMap((s, i) =>
    s.shelf === shelf
      ? [
          {
            id: s.id,
            name: s.name,
            description: s.note,
            tags: s.kind ? [s.kind] : undefined,
            thumbnail: ({ playing }: { playing: boolean }) => (
              <Thumb index={i} sample={s} playing={playing} />
            ),
            data: s,
          },
        ]
      : [],
  );
const SHELVES: Record<Shelf, TemplateItem<Sample>[]> = {
  show: cards('show'),
  skill: cards('skill'),
  combo: cards('combo'),
  part: cards('part'),
};
const SHELF_OPTIONS: readonly { value: Shelf; label: string }[] = [
  { value: 'show', label: '精選' },
  { value: 'skill', label: '招式' },
  { value: 'combo', label: '組合' },
  { value: 'part', label: '零件' },
];
const SHELF_HINT: Record<Shelf, string> = {
  show: '六份完整的特效，直接用或拿來改。',
  skill: '有蓄力、飛行和三種結果的招式。挑好以後到「試放」玩。',
  combo: '用零件配好的 88 種搭配。',
  part: '256 個小特效，適合一個一個疊起來。',
};
const FIT_FIELDS: readonly { key: keyof Fit; label: string; unit?: string }[] = [
  { key: 'scale', label: '大小', unit: '倍' },
  { key: 'start', label: '晚幾秒開始', unit: '秒' },
  { key: 'lift', label: '往上移', unit: 'cm' },
  { key: 'glow', label: '亮度', unit: '倍' },
  { key: 'hue', label: '換色（轉色相）', unit: '°' },
  { key: 'speed', label: '速度', unit: '倍' },
];
const match = (t: TemplateItem<Sample>, query: string) =>
  query.split(/\s+/).every((w) => t.data.words.includes(w));

/** 挑到哪裡：換到別的分頁再回來要還在 */
export interface Picking {
  shelf: Shelf;
  adding: boolean;
  fit: Fit;
  last: string | null;
}
export const PICKING: Picking = { shelf: 'show', adding: false, fit: PLAIN_FIT, last: null };

export function PickTab({
  focus,
  picking,
  onPicking,
  onWear,
}: {
  focus: Focus;
  picking: Picking;
  onPicking: (next: Picking) => void;
  /** 整個換掉了；at 是縮圖那一刻（秒） */
  onWear: (at: number) => void;
}) {
  const { shelf, adding, fit, last } = picking;
  const set = (part: Partial<Picking>) => onPicking({ ...picking, ...part });
  const layers = tool.use((d) => d.spell.layers.length);
  const toast = useToast();
  const apply = (s: Sample) => {
    if (adding) {
      let added: number[] | null = null;
      tool.edit((d) => {
        added = mergeSpell(d.spell, s.spell(), fit);
        /* 加了會演完的東西就不是首尾相接的了 */
        if (added && !d.spell.layers.every((l) => !l.delay && !l.after)) d.loop = false;
      });
      if (!added) {
        toast({
          title: `「${s.name}」放不下`,
          description: `它有 ${s.spell().layers.length} 層，現在已經有 ${layers} 層，最多 ${MAX_LAYERS} 層。先到「圖層」拿掉幾層。`,
          tone: 'warning',
        });
        return;
      }
      focus.set(added[0]!);
      toast({ title: `已加上「${s.name}」`, tone: 'success' });
    } else {
      tool.edit((d) => wear(d, s.wear()));
      focus.set(tool.now().spell.layers[0]!.id);
      onWear(s.play[2]);
    }
    set({ last: s.id });
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Field
        label="按下去"
        hint={
          adding ? `現在有 ${layers} 層，最多 ${MAX_LAYERS} 層。` : '會換掉現在的特效，可以復原。'
        }
      >
        <Segmented<'swap' | 'add'>
          value={adding ? 'add' : 'swap'}
          onValueChange={(v) => set({ adding: v === 'add' })}
          options={[
            { value: 'swap', label: '換成這個' },
            { value: 'add', label: '加進來' },
          ]}
          fullWidth
        />
      </Field>
      {adding && (
        <Section title="加進來之前先調整" persistKey="skill-fx:fit" defaultOpen={false}>
          {FIT_FIELDS.map(({ key, label, unit }) => (
            <Field key={key} label={label}>
              <Slider
                min={FIT_LIMITS[key][0]}
                max={FIT_LIMITS[key][1]}
                step={FIT_LIMITS[key][2]}
                unit={unit}
                value={fit[key]}
                onChange={(v) => set({ fit: { ...fit, [key]: v } })}
              />
            </Field>
          ))}
        </Section>
      )}
      <Field label="從哪裡挑" hint={SHELF_HINT[shelf]}>
        <Segmented<Shelf>
          value={shelf}
          onValueChange={(v) => set({ shelf: v })}
          options={SHELF_OPTIONS}
          fullWidth
        />
      </Field>
      <TemplateGallery<Sample>
        key={shelf}
        size="sm"
        confirm={false}
        aria-label={`${SHELF_OPTIONS.find((o) => o.value === shelf)!.label}的特效`}
        templates={SHELVES[shelf]}
        tagOrder={KINDS.map((k) => k.name)}
        activeId={last}
        search={
          shelf === 'combo' || shelf === 'part'
            ? { label: '找特效', placeholder: '找特效，例如：火、閃電、蓮花', match }
            : undefined
        }
        onApply={(t) => apply(t.data)}
      />
    </div>
  );
}
