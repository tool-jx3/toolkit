/** 自己擺元素：疊在預覽上的操作層（點選、拖曳、縮放、旋轉）與下面的工具列。剪紙、塗鴉、文字紙條、花紋紙共用 */
import {
  ArrowDownToLine,
  ArrowUpToLine,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  FlipHorizontal2,
  Layers,
  Palette,
  Plus,
  Replace,
  Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { HitRegion, Placement } from '@/core/scene';
import { createRandom, mix } from '@/core/vector/kit';
import { Button, Field, IconButton, Notice, Segmented, Slider, Toggle } from '@/ui';
import { LayoutCanvas, type LayoutSticker } from '@/ui/LayoutCanvas';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { canvasSize, newPiece } from './layout';
import {
  type BarrierDoc,
  DOODLE_IDS,
  type Doodle,
  FIX,
  ITEM_MAX,
  type Items,
  type Kind,
  LAYERS,
  type LayerId,
  PAPERS,
  type Part,
  type Piece,
  SHAPES,
  type Sheet,
  SIZE_RANGE,
  type Strip,
  tool,
} from './model';
import { PropDialog, useDoodleDraw, usePaperDraw } from './PropPalette';
import { pieceName } from './props';
import { DOODLES, itemsOf, roll, SHAPE_PATH, sheetTones } from './scenery';
import {
  DOODLE_LABEL,
  KIND_LABEL,
  KIND_UNIT,
  LAYER_LABEL,
  PAPER_LABEL,
  SHAPE_LABEL,
} from './strings';

interface Props {
  /** 現在擺的是哪一種 */
  kind: Kind;
  selected: number | null;
  /** kind 不給就是同一種 */
  onSelect: (index: number | null, kind?: Kind) => void;
}
const PICK_ORDER = ['pieces', 'strips', 'sheets', 'scribbles'] as const;
type Any = Items[Kind];
/** 整類關掉的看不到，也點不到；圓窗有自己的開關 */
const isHidden = (hide: readonly Part[], kind: Kind, p: Any): boolean =>
  hide.includes(kind === 'sheets' && (p as Sheet).pale ? 'window' : kind);
const listOf = (d: BarrierDoc, kind: Kind) => itemsOf(d, d.layer, kind) as Any[];
/** 自動排的先變成自己擺的，再改 */
const edit = <K extends Kind>(kind: K, recipe: (list: Items[K][]) => void) => {
  const list = listOf(tool.now(), kind);
  tool.edit((d) => {
    const l = d[d.layer] as unknown as Record<Kind, Any[] | null>;
    l[kind] ??= list;
    recipe(l[kind] as Items[K][]);
  });
};
const patch = <K extends Kind>(kind: K, i: number, next: Partial<Items[K]>) =>
  edit(kind, (list) => {
    const p = list[i];
    const fixed = p && FIX[kind]({ ...p, ...next });
    if (fixed) list[i] = fixed;
  });
const nameOf = (kind: Kind, p: Any): string =>
  kind === 'pieces'
    ? pieceName((p as Piece).id)
    : kind === 'scribbles'
      ? DOODLE_LABEL[(p as Doodle).id]
      : kind === 'strips'
        ? KIND_LABEL.strips
        : (p as Sheet).pale
          ? '圓窗'
          : `${PAPER_LABEL[(p as Sheet).paper]}花紋紙`;
/** 在畫面上的框 */
function placementOf(d: Pick<BarrierDoc, 'canvas'>, kind: Kind, p: Any): Placement {
  const { W, H, M } = canvasSize(d);
  const s = (p.size / 100) * M;
  const [width, height] =
    kind === 'strips'
      ? [((p as Strip).long / 100) * W, s]
      : [s, kind === 'sheets' ? s * (p as Sheet).ratio : s];
  return { cx: (p.x / 100) * W, cy: (p.y / 100) * H, width, height, rotation: p.turn };
}
/** 別種元素點得到的範圍（不跟著轉） */
function regionOf(d: BarrierDoc, kind: Kind, p: Any, i: number): HitRegion {
  const q = placementOf(d, kind, p);
  return {
    key: `${kind}:${i}`,
    label: `選${KIND_LABEL[kind]}：${nameOf(kind, p)}（第 ${i + 1} ${KIND_UNIT[kind]}）`,
    box: { x: q.cx - q.width / 2, y: q.cy - q.height / 2, width: q.width, height: q.height },
  };
}

export function ArrangeLayer({ kind, selected, onSelect }: Props) {
  const d = tool.use((v) => v);
  const { W, H, M } = canvasSize(d);
  const hide = d[d.layer].hide;
  const list = useMemo(() => listOf(d, kind), [d, kind]);
  /* 別種的也點得到，點了就換成擺那一種。花紋紙佔滿畫面，要先選「花紋紙」才點得到 */
  const regions = useMemo(
    () =>
      kind === 'sheets'
        ? []
        : (['strips', 'pieces', 'scribbles'] as const)
            .filter((k) => k !== kind && !hide.includes(k))
            .flatMap((k) => listOf(d, k).map((p, i) => regionOf(d, k, p, i))),
    [d, kind, hide],
  );
  const moved = useRef(false);
  const stickers = list.map(
    (p, i): LayoutSticker => ({
      id: String(i),
      label: `${nameOf(kind, p)}（第 ${i + 1} ${KIND_UNIT[kind]}）`,
      placement: placementOf(d, kind, p),
      hidden: isHidden(hide, kind, p),
    }),
  );
  const place = (id: string, p: Placement) =>
    patch(kind, Number(id), {
      x: (p.cx / W) * 100,
      y: (p.cy / H) * 100,
      size: ((kind === 'strips' ? p.height : p.width) / M) * 100,
      turn: p.rotation,
      ...(kind === 'strips' ? { long: (p.width / W) * 100 } : {}),
    } as Partial<Any>);
  const [min, max] = SIZE_RANGE[kind];
  return (
    <LayoutCanvas
      width={W}
      height={H}
      aria-label={`${LAYER_LABEL[d.layer]}的${KIND_LABEL[kind]}`}
      regions={regions}
      onPick={(key) => {
        const [k, i] = key.split(':') as [Kind, string];
        onSelect(Number(i), k);
      }}
      stickers={stickers}
      selectedSticker={selected === null ? null : String(selected)}
      onSelectSticker={(id) => onSelect(id === null ? null : Number(id))}
      stickerGestures
      stickerRange={{
        min: (M * min) / 100,
        max: kind === 'strips' ? W * 2 : (M * max) / 100,
      }}
      onStickerChange={(id, p, phase) => {
        if (phase === 'start') {
          moved.current = false;
          tool.gesture.begin();
        } else if (phase === 'end') {
          /* 只是點一下：不動它（有些剪紙本來就有一半在畫面外） */
          if (moved.current) place(id, p);
          tool.gesture.commit();
        } else {
          moved.current = true;
          place(id, p);
        }
      }}
      onStickerDelete={(id) => {
        edit(kind, (all) => all.splice(Number(id), 1));
        onSelect(null);
      }}
    />
  );
}

/* ---------- 每一種自己的設定 ---------- */
/** 一條滑桿：拖曳是一步復原 */
function Live({
  label,
  value,
  onChange,
  ...range
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <Field label={label}>
      <Slider
        {...range}
        value={value}
        onChange={tool.gesture.live(onChange)}
        onCommit={tool.gesture.commit}
      />
    </Field>
  );
}
function Switch({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Field label={label} layout="inline">
      <Toggle checked={value} onCheckedChange={onChange} />
    </Field>
  );
}
/** 從這個結界的顏色裡挑一個 */
function Ink({
  label,
  colors,
  value,
  onChange,
}: {
  label: string;
  colors: readonly string[];
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <Field label={label}>
      <Segmented
        value={String(value)}
        onValueChange={(v) => onChange(Number(v))}
        options={colors.map((c, i) => ({
          value: String(i),
          label: (
            <span
              className="block size-5 rounded-full border border-border"
              style={{ background: c }}
            />
          ),
          ariaLabel: `${label}：第 ${i + 1} 色`,
        }))}
      />
    </Field>
  );
}
function PieceMore({ p, i }: { p: Piece; i: number }) {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-2">
      <Switch
        label="從上面吊下來"
        value={p.hang}
        onChange={(hang) => patch('pieces', i, { hang })}
      />
      <Switch label="深色紙邊" value={p.dark} onChange={(dark) => patch('pieces', i, { dark })} />
    </div>
  );
}
function DoodleMore({ p, i }: { p: Doodle; i: number }) {
  const [base, a, b, c, dark] = tool.use((d) => d.colors);
  const draw = useDoodleDraw(72);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Live
          label="粗細"
          min={1}
          max={20}
          step={0.5}
          value={p.thick}
          onChange={(thick) => patch('scribbles', i, { thick })}
        />
        <Ink
          label="顏色"
          colors={[mix(base, '#ffffff', 0.82), a, b, c, dark]}
          value={p.color}
          onChange={(color) => patch('scribbles', i, { color })}
        />
      </div>
      <ThumbToggles
        aria-label="換成哪一種塗鴉"
        values={[p.id]}
        onToggle={(id) => patch('scribbles', i, { id, rough: roughDoodle(id, i) })}
        draw={draw}
        dim={false}
        size={72}
        minItemWidth={68}
        options={DOODLE_IDS.map((v) => ({ value: v, label: DOODLE_LABEL[v] }))}
      />
    </>
  );
}
function StripMore({ p, i, layer }: { p: Strip; i: number; layer: LayerId }) {
  const empty = tool.use((d) => !d[layer].runes.trim());
  return (
    <>
      {empty ? (
        <p className="m-0 text-sm text-muted">要先在「細節」寫魔女文字，紙條才會出現。</p>
      ) : null}
      <Live
        label="長度"
        min={5}
        max={200}
        unit="%"
        value={p.long}
        onChange={(long) => patch('strips', i, { long })}
      />
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Switch label="深色紙" value={p.dark} onChange={(dark) => patch('strips', i, { dark })} />
        <Switch
          label="中間留空的地方斷開"
          value={p.gap}
          onChange={(gap) => patch('strips', i, { gap })}
        />
      </div>
    </>
  );
}
function SheetMore({ p, i }: { p: Sheet; i: number }) {
  const colors = tool.use((d) => d.colors);
  const tones = useMemo(() => sheetTones(colors), [colors]);
  const draw = usePaperDraw(72);
  const plain = p.paper === 'plain' || p.pale > 0;
  return (
    <>
      <Field label="外形">
        <Segmented
          value={p.shape}
          onValueChange={(shape) =>
            patch('sheets', i, {
              shape,
              rough: roll(createRandom(`shape-${shape}-${i}`), (q) => SHAPE_PATH[shape](q, 1)),
              ratio: shape === 'panel' ? 2 : 1,
            })
          }
          options={SHAPES.map((v) => ({ value: v, label: SHAPE_LABEL[v] }))}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Ink
          label="底色"
          colors={tones}
          value={p.a}
          onChange={(a) => patch('sheets', i, { a, pale: 0 })}
        />
        {plain ? null : (
          <Ink
            label="花紋的顏色"
            colors={tones}
            value={p.b}
            onChange={(b) => patch('sheets', i, { b })}
          />
        )}
        {plain ? null : (
          <Live
            label="花紋的大小"
            min={8}
            max={120}
            value={p.grain}
            onChange={(grain) => patch('sheets', i, { grain })}
          />
        )}
      </div>
      <ThumbToggles
        aria-label="換成哪一種花紋"
        values={[p.paper]}
        onToggle={(paper) => patch('sheets', i, { paper, pale: 0 })}
        draw={draw}
        dim={false}
        size={72}
        minItemWidth={68}
        options={PAPERS.map((v) => ({ value: v, label: PAPER_LABEL[v] }))}
      />
    </>
  );
}
const roughDoodle = (id: Doodle['id'], n: number) =>
  roll(createRandom(`doodle-${id}-${n}`), DOODLES[id].pts);
/** 新加的一個，放在正中間（剪紙另外從對話框挑） */
function newItem(kind: Exclude<Kind, 'pieces'>, n: number): unknown {
  if (kind === 'scribbles')
    return { id: 'star', rough: roughDoodle('star', n), size: 18, color: 4, thick: 5 };
  if (kind === 'strips') return { size: 5.4, long: 60, dark: n % 2 === 1 };
  const shape = 'scallop';
  return {
    shape,
    rough: roll(createRandom(`shape-${n}`), (q) => SHAPE_PATH[shape](q, 1)),
    size: 45,
    paper: 'dot',
    a: n % 3,
    b: 7,
  };
}

export function ArrangeBar({ kind, selected, onSelect }: Props) {
  const d = tool.use((v) => v);
  const { both, layer } = d;
  const manual = d[layer][kind] !== null;
  const hidden = d[layer].hide.includes(kind);
  const list = useMemo(() => listOf(d, kind), [d, kind]);
  const [dialog, setDialog] = useState<'add' | 'swap' | null>(null);
  const n = list.length;
  const seen = list.flatMap((q, k) => (isHidden(d[layer].hide, kind, q) ? [] : [k]));
  const i = selected !== null && seen.includes(selected) ? selected : null;
  const p = i === null ? null : list[i]!;
  const other: LayerId = layer === 'back' ? 'front' : 'back';
  const full = n >= ITEM_MAX[kind];
  const unit = KIND_UNIT[kind];
  const label = KIND_LABEL[kind];
  const step = (by: number) => {
    const at = i === null ? (by > 0 ? -1 : 0) : seen.indexOf(i);
    onSelect(seen[(at + by + seen.length) % seen.length] ?? null);
  };
  /** 換前後：陣列後面的畫在上面 */
  const order = (to: number) => {
    if (i === null) return;
    edit(kind, (all) => {
      const [it] = all.splice(i, 1);
      if (it) all.splice(to, 0, it);
    });
    onSelect(to);
  };
  const [min, max] = SIZE_RANGE[kind];
  const piece = kind === 'pieces' ? (p as Piece | null) : null;
  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="barrier-arrange-bar">
      <div className="flex flex-wrap gap-2">
        <Segmented<Kind>
          aria-label="擺哪一種"
          value={kind}
          onValueChange={(k) => onSelect(null, k)}
          options={PICK_ORDER.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
        />
        {both ? (
          <Segmented<LayerId>
            aria-label="擺哪一層"
            value={layer}
            onValueChange={(v) => {
              onSelect(null);
              tool.edit((q) => {
                q.layer = v;
              });
            }}
            options={LAYERS.map((v) => ({ value: v, label: `擺${LAYER_LABEL[v]}` }))}
          />
        ) : null}
      </div>
      {hidden ? (
        <Notice
          action={
            <Button
              size="sm"
              onClick={() =>
                tool.edit((q) => {
                  q[q.layer].hide = q[q.layer].hide.filter((v) => v !== kind);
                })
              }
            >
              打開
            </Button>
          }
        >
          {LAYER_LABEL[layer]}的{label}現在整類關掉了。
        </Notice>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          icon={<Plus />}
          disabled={full || hidden}
          onClick={() => {
            if (kind === 'pieces') {
              setDialog('add');
              return;
            }
            edit(kind, (all) => {
              const q = FIX[kind](newItem(kind, n));
              if (q) (all as Any[]).push(q);
            });
            onSelect(n);
          }}
        >
          加一{unit}
        </Button>
        <IconButton
          label={`選上一${unit}`}
          icon={<ChevronLeft />}
          disabled={!seen.length}
          onClick={() => step(-1)}
        />
        <IconButton
          label={`選下一${unit}`}
          icon={<ChevronRight />}
          disabled={!seen.length}
          onClick={() => step(1)}
        />
        <p className="m-0 min-w-0 text-sm" data-testid="barrier-selected">
          {p && i !== null
            ? `${nameOf(kind, p)}（第 ${i + 1} ${unit}，共 ${n} ${unit}）`
            : n
              ? `點一${unit}${label}就能拖曳（共 ${n} ${unit}）`
              : `這一層沒有${label}`}
        </p>
      </div>
      {p && i !== null ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Live
              label="大小"
              min={min}
              max={max}
              step={0.5}
              unit="%"
              value={p.size}
              onChange={(size) => patch(kind, i, { size } as Partial<Any>)}
            />
            <Live
              label="角度"
              min={-180}
              max={180}
              unit="°"
              value={p.turn}
              onChange={(turn) => patch(kind, i, { turn } as Partial<Any>)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              icon={<ChevronUp />}
              disabled={i === n - 1}
              onClick={() => order(i + 1)}
            >
              往前
            </Button>
            <Button size="sm" icon={<ChevronDown />} disabled={!i} onClick={() => order(i - 1)}>
              往後
            </Button>
            <Button
              size="sm"
              icon={<ArrowUpToLine />}
              disabled={i === n - 1}
              onClick={() => order(n - 1)}
            >
              最前面
            </Button>
            <Button size="sm" icon={<ArrowDownToLine />} disabled={!i} onClick={() => order(0)}>
              最後面
            </Button>
            {piece ? (
              <>
                <Button
                  size="sm"
                  icon={<FlipHorizontal2 />}
                  onClick={() => patch('pieces', i, { flip: !piece.flip })}
                >
                  左右翻
                </Button>
                <Button
                  size="sm"
                  icon={<Palette />}
                  onClick={() => patch('pieces', i, { tone: (piece.tone + 1) % 3 })}
                >
                  換配色
                </Button>
                <Button size="sm" icon={<Replace />} onClick={() => setDialog('swap')}>
                  換一種
                </Button>
              </>
            ) : null}
            <Button
              size="sm"
              icon={<Copy />}
              disabled={full}
              onClick={() => {
                edit(kind, (all) => {
                  const q = FIX[kind]({ ...p, x: p.x + 3, y: p.y + (piece?.hang ? 0 : 3) });
                  if (q) (all as Any[]).push(q);
                });
                onSelect(n);
              }}
            >
              複製
            </Button>
            <Button
              size="sm"
              icon={<Layers />}
              onClick={() => {
                const now = tool.now();
                const here = list.filter((_, k) => k !== i);
                const there = [...(itemsOf(now, other, kind) as Any[]), p].slice(-ITEM_MAX[kind]);
                tool.edit((q) => {
                  const put = (v: LayerId, all: Any[]) => {
                    (q[v] as unknown as Record<Kind, Any[] | null>)[kind] = all;
                  };
                  put(layer, here);
                  put(other, there);
                  q[other].hide = q[other].hide.filter((v) => v !== kind);
                  q.both = true;
                });
                onSelect(null);
              }}
            >
              移到{LAYER_LABEL[other]}
            </Button>
            {piece ? (
              <Button
                size="sm"
                icon={<Trash2 />}
                onClick={() => {
                  /* 自動排的記下不要這一種，其他的照樣自動排 */
                  tool.edit((q) => {
                    const l = q[q.layer];
                    if (l.pieces) l.pieces = l.pieces.filter((v) => v.id !== piece.id);
                    else l.skip.push(piece.id);
                  });
                  onSelect(null);
                }}
              >
                同一種全部拿掉
              </Button>
            ) : null}
            <Button
              size="sm"
              variant="danger"
              icon={<Trash2 />}
              onClick={() => {
                edit(kind, (all) => all.splice(i, 1));
                onSelect(null);
              }}
            >
              刪除
            </Button>
          </div>
          {kind === 'pieces' ? <PieceMore p={p as Piece} i={i} /> : null}
          {kind === 'scribbles' ? <DoodleMore p={p as Doodle} i={i} /> : null}
          {kind === 'strips' ? <StripMore p={p as Strip} i={i} layer={layer} /> : null}
          {kind === 'sheets' ? <SheetMore p={p as Sheet} i={i} /> : null}
        </>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={!n || hidden}
          onClick={() => {
            edit(kind, (all) => all.splice(0));
            onSelect(null);
          }}
        >
          全部拿掉
        </Button>
        <Button
          size="sm"
          disabled={!manual}
          onClick={() => {
            tool.edit((q) => {
              q[q.layer][kind] = null;
            });
            onSelect(null);
          }}
        >
          改回自動排
        </Button>
      </div>
      <PropDialog
        title={dialog === 'swap' ? '換成哪一種' : '加哪一種剪紙'}
        open={dialog !== null}
        onOpenChange={(v) => {
          if (!v) setDialog(null);
        }}
        now={dialog === 'swap' ? piece?.id : undefined}
        onPick={(id) => {
          if (dialog === 'swap' && i !== null) patch('pieces', i, { id });
          else {
            edit('pieces', (all) => {
              all.push(newPiece(id));
            });
            onSelect(n);
          }
        }}
      />
    </div>
  );
}
