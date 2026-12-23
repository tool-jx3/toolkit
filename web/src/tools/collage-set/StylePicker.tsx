/** 樣式的小圖：用現在的顏色、字型、圖片即時畫；換樣式與加元素共用 */
import { useCallback, useMemo, useState } from 'react';
import { Button, Dialog, Field, Segmented, Tabs, useToast } from '@/ui';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { type Ctx, lum } from './draw/base';
import { drawEl } from './draw/paint';
import { addEl, makeEl, patchEl } from './elements';
import { EL_MAX, type El, type Kind, type LayerId, SLOTS, type Slot, STYLES } from './model';
import { KIND_LABEL, SLOT_LABEL, STYLE_LABEL } from './strings';
import { tool } from './themes';

const THUMB = 144;
const EMPTY = new Map();
/** 小圖裡的大小（預設的太寬，字會看不清楚） */
const SHOW: Partial<Record<Kind, readonly [number, number]>> = {
  title: [520, 260],
  text: [250, 130],
  panels: [560, 340],
};
const kindOf = (v: string): [Kind, string] => v.split('|') as [Kind, string];

/** 畫一種樣式（`種類|樣式`）；像現在這個元素時帶著它的設定 */
function useStyleDraw(like?: El) {
  const colors = tool.use((d) => d.colors);
  const pics = tool.use((d) => d.pics);
  const fonts = tool.use((d) => d.fonts);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 顏色、圖、字型換了才重畫，其他欄位不影響小圖
  const env = useMemo(
    () => ({ d: tool.now(), colors: tool.now().colors, bitmaps: EMPTY, stamp: 'thumb' }),
    [colors, pics, fonts],
  );
  return useCallback(
    (ctx: CanvasRenderingContext2D, value: string) => {
      const [kind, style] = kindOf(value);
      const e = makeEl(kind, style, 'scene', 2);
      const size = kind === 'fall' || kind === 'smoke' || kind === 'wash' ? 520 : 0;
      const [w, h] = size ? [size, size] : (SHOW[kind] ?? [e.w, e.h]);
      const k = (THUMB * (size ? 1 : 0.86)) / Math.max(w, h);
      /* 發光線是亮的，底要暗 */
      const [paper, ink] = env.colors;
      ctx.fillStyle = style === 'edge' && lum(ink) < lum(paper) ? ink : paper;
      ctx.fillRect(0, 0, THUMB, THUMB);
      ctx.translate(THUMB / 2, THUMB / 2);
      ctx.scale(k, k);
      drawEl(
        ctx as Ctx,
        env,
        {
          ...e,
          seed: 7,
          ...(like?.kind === kind
            ? { a: like.a, b: like.b, c: like.c, mask: like.mask, src: like.src, pic: like.pic }
            : {}),
          ...(size ? { amount: 60 } : {}),
          x: 0,
          y: 0,
          w,
          h,
        },
        0.35,
        1,
        k,
      );
    },
    [env, like],
  );
}
const options = (kind: Kind, group?: string) =>
  STYLES[kind].map((s) => ({ value: `${kind}|${s}`, label: STYLE_LABEL[kind][s] ?? s, group }));

function StyleGrid({
  label,
  kinds,
  value,
  onPick,
  like,
}: {
  label: string;
  kinds: readonly Kind[];
  value?: string;
  onPick: (kind: Kind, style: string) => void;
  like?: El;
}) {
  const draw = useStyleDraw(like);
  return (
    <ThumbToggles
      aria-label={label}
      values={value ? [value] : []}
      onToggle={(v) => onPick(...kindOf(v))}
      draw={draw}
      size={THUMB}
      minItemWidth={92}
      dim={false}
      options={kinds.flatMap((k) => options(k, kinds.length > 1 ? KIND_LABEL[k] : undefined))}
    />
  );
}

/** 換這個元素的樣式 */
export function StyleField({ e }: { e: El }) {
  const [open, setOpen] = useState(false);
  if (STYLES[e.kind].length < 2) return null;
  const name = STYLE_LABEL[e.kind][e.style] ?? e.style;
  const title = e.kind === 'photo' || e.kind === 'item' ? '質感' : '樣式';
  return (
    <Field label={title}>
      <Button onClick={() => setOpen(true)} aria-label={`${title}：${name}，按下換一種`}>
        {name}
      </Button>
      <Dialog title={`換${title}`} open={open} onOpenChange={setOpen} size="lg">
        <StyleGrid
          label={title}
          kinds={[e.kind]}
          value={`${e.kind}|${e.style}`}
          like={e}
          onPick={(_, style) => {
            patchEl(e.id, { style });
            setOpen(false);
          }}
        />
      </Dialog>
    </Field>
  );
}

const ADD: readonly { id: string; label: string; kinds: readonly Kind[] }[] = [
  { id: 'pic', label: '圖片', kinds: ['item', 'photo'] },
  { id: 'frame', label: '框與角色', kinds: ['screen', 'panels', 'person'] },
  { id: 'type', label: '字', kinds: ['title', 'text'] },
  { id: 'hud', label: '小裝飾', kinds: ['hud', 'emblem', 'net'] },
  { id: 'prop', label: '立體小物', kinds: ['prop'] },
  { id: 'shape', label: '圖形', kinds: ['shape'] },
  { id: 'air', label: '天氣與光', kinds: ['fall', 'smoke', 'wash'] },
];
/** 加一個元素：每種樣式一張小圖，點了就加在中間並選取 */
export function AddDialog({
  open,
  onOpenChange,
  layer,
  onAdded,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** 正在看哪一層就加在哪一層 */
  layer: LayerId | null;
  onAdded: (id: string) => void;
}) {
  const toast = useToast();
  const add = (kind: Kind, style: string) => {
    const d = tool.now();
    const e = makeEl(kind, style, d.board, d.cast.length);
    if (layer) e.layer = layer;
    if (addEl(e)) onAdded(e.id);
    else toast({ title: `一個版面最多 ${EL_MAX} 個元素`, tone: 'warning' });
    onOpenChange(false);
  };
  return (
    <Dialog title="加元素" open={open} onOpenChange={onOpenChange} size="lg">
      <Tabs
        aria-label="元素種類"
        defaultValue="pic"
        items={ADD.map((g) => ({
          value: g.id,
          label: g.label,
          content: <StyleGrid label={g.label} kinds={g.kinds} onPick={add} />,
        }))}
      />
    </Dialog>
  );
}

/** 從五個顏色裡挑一個 */
export function SlotField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Slot;
  onChange: (v: Slot) => void;
}) {
  const colors = tool.use((d) => d.colors);
  return (
    <Field label={label}>
      <Segmented<string>
        value={String(value)}
        onValueChange={(v) => onChange(Number(v) as Slot)}
        options={SLOTS.map((s) => ({
          value: String(s),
          ariaLabel: SLOT_LABEL[s],
          label: (
            <span
              title={SLOT_LABEL[s]}
              className="block size-4 rounded-full border border-border"
              style={{ background: colors[s] }}
            />
          ),
        }))}
      />
    </Field>
  );
}
