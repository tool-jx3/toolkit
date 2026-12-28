/** 盤面分頁：卡片盒、底、格線、選到的東西怎麼擺、放置清單 */
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceBetween,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceBetween,
  ArrowDownToLine,
  ArrowUpToLine,
  Copy,
  FlipHorizontal2,
  Grid3x3,
  GripVertical,
  Lock,
  Trash2,
  Type,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { addImageFile } from '@/core/assets';
import {
  Button,
  Checkbox,
  Field,
  IconButton,
  ImageDrop,
  NumberInput,
  Section,
  Select,
  TextInput,
  useToast,
} from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { SortableList } from '@/ui/SortableList';
import { DRAG_TYPE } from './BoardLayer';
import { F } from './bind';
import { type AlignTo, alignItems, freeSpot, spreadItems, tidyItems } from './board';
import type { Photos } from './face';
import { AUTO, sizeOf } from './look';
import {
  assets,
  BLENDS,
  type BlendId,
  type Board,
  type Card,
  type CardsDoc,
  cardTitle,
  type Item,
  MAX_ITEMS,
  makeItem,
  newId,
  tool,
} from './model';
import { PART_OPTIONS } from './options';
import { BLEND_LABEL } from './strings';
import { CardThumb } from './Thumb';
import { THEME_GROUPS, THEMES } from './themes';

const SIZES = {
  '1600x900': '1600 × 900',
  '1920x1080': '1920 × 1080',
  '1280x720': '1280 × 720',
  '1200x1200': '1200 × 1200',
  '900x1600': '900 × 1600',
} as const;
const onBoard = <K extends keyof Board>(k: K) => ({
  get: (d: CardsDoc): Board[K] => d.board[k],
  set: (d: CardsDoc, v: Board[K]): void => {
    d.board[k] = v;
  },
});

/** 放一張卡到盤面；沒指定位置時放在中間附近 */
export function placeCard(id: string, x?: number, y?: number): string {
  const item = makeItem({ card: id });
  tool.edit((d) => {
    const card = d.cards.find((c) => c.id === id);
    if (!card || d.board.items.length >= MAX_ITEMS) return;
    const [w, h] = sizeOf(card.design);
    /* 和已經放著的一樣大 */
    const same = d.board.items.findLast(
      (i) => i.kind === 'card' && Math.abs(i.w / i.h - w / h) < 0.02,
    );
    item.w = same?.w ?? Math.round(d.board.w * (w > h ? 0.24 : 0.15));
    item.h = Math.round((item.w * h) / w);
    const [sx, sy] = freeSpot(d.board, item.w, item.h);
    item.x = Math.round(x ?? sx);
    item.y = Math.round(y ?? sy);
    d.board.items.push(item);
  });
  return item.id;
}
function Palette({
  photos,
  tick,
  setPicked,
}: {
  photos: Photos;
  tick: number;
  setPicked: (ids: string[]) => void;
}) {
  const cards = tool.use((d) => d.cards);
  const [find, setFind] = useState('');
  const word = find.trim().toLowerCase();
  const list = word
    ? cards.filter((c) => `${c.name} ${c.tag} ${c.foot}`.toLowerCase().includes(word))
    : cards;
  const add = (c: Card) => setPicked([placeCard(c.id)]);
  return (
    <Section
      title="卡片盒"
      description="按一下放到盤面上，也可以直接拖過去。"
      persistKey="evidence-cards:palette"
    >
      {cards.length > 6 ? (
        <TextInput
          value={find}
          placeholder="找卡片"
          aria-label="找卡片"
          onChange={(e) => setFind(e.target.value)}
        />
      ) : null}
      <div
        className="grid max-h-80 min-w-0 grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2 overflow-y-auto p-0.5"
        data-testid="evidence-palette"
      >
        {list.map((c) => (
          <button
            key={c.id}
            type="button"
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(DRAG_TYPE, c.id);
              e.dataTransfer.effectAllowed = 'copy';
            }}
            onClick={() => add(c)}
            className="flex min-w-0 cursor-grab flex-col gap-1 rounded-md border border-border bg-surface-2 p-1 text-left text-fg hover:border-accent focus-visible:focus-ring"
          >
            <span className="flex flex-1 items-center justify-center">
              <CardThumb card={c} photos={photos} tick={tick} side={180} className="max-h-24" />
            </span>
            <span className="truncate text-xs">{cardTitle(c)}</span>
          </button>
        ))}
      </div>
      <Button
        wrap
        onClick={() => {
          const ids = tool.now().cards.map((c) => placeCard(c.id));
          tool.edit((d) => tidyItems(d.board.items, d.board));
          setPicked(ids);
        }}
      >
        每一張都放上去並排好
      </Button>
    </Section>
  );
}
function Extra({ setPicked }: { setPicked: (ids: string[]) => void }) {
  const toast = useToast();
  return (
    <Section title="圖片與文字" defaultOpen={false} persistKey="evidence-cards:board-extra">
      <ImageDrop
        compact
        multiple
        library="item"
        label="把圖片放到盤面上"
        onFiles={async (files) => {
          const ids: string[] = [];
          for (const file of files) {
            try {
              const { ref } = await addImageFile(assets, file, { maxSide: 1600 });
              tool.edit((d) => {
                if (d.board.items.length >= MAX_ITEMS) return;
                const k = Math.min(
                  1,
                  (d.board.w * 0.3) / ref.width,
                  (d.board.h * 0.5) / ref.height,
                );
                const [w, h] = [Math.round(ref.width * k), Math.round(ref.height * k)];
                const [x, y] = freeSpot(d.board, w, h);
                const item = makeItem({ kind: 'image', image: ref, w, h, x, y, shadow: false });
                ids.push(item.id);
                d.board.items.push(item);
              });
            } catch {
              toast({ title: `讀不了「${file.name}」`, tone: 'danger' });
            }
          }
          if (ids.length) setPicked(ids);
        }}
      />
      <Button
        icon={<Type />}
        onClick={() => {
          const item = makeItem({ kind: 'text', text: '第一章', w: 480, h: 100 });
          tool.edit((d) => {
            item.x = d.board.w / 2;
            item.y = Math.round(d.board.h * 0.08);
            d.board.items.push(item);
          });
          setPicked([item.id]);
        }}
      >
        加一段文字
      </Button>
    </Section>
  );
}
function Ground() {
  const b = tool.use((d) => d.board);
  const size = `${b.w}x${b.h}`;
  const design = <
    K extends 'theme' | 'ground' | 'scene' | 'scatter' | 'seed' | 'vignette' | 'groundPower',
  >(
    k: K,
  ) => ({
    get: (d: CardsDoc) => d.board.design[k],
    set: (d: CardsDoc, v: CardsDoc['board']['design'][K]) => {
      d.board.design[k] = v;
    },
  });
  const parts = (k: 'ground' | 'scene' | 'scatter') => [
    { value: AUTO as string, label: '交給主題' },
    ...PART_OPTIONS[k],
  ];
  return (
    <Section title="盤面的底" persistKey="evidence-cards:ground">
      <Field label="盤面大小">
        <Select
          value={size in SIZES ? size : 'custom'}
          onValueChange={(v) => {
            const [w, h] = v.split('x').map(Number);
            if (w && h)
              tool.edit((d) => {
                d.board.w = w;
                d.board.h = h;
              });
          }}
          options={[
            ...Object.entries(SIZES).map(([value, label]) => ({ value, label })),
            { value: 'custom', label: '自訂（下面填）' },
          ]}
        />
      </Field>
      <F.Num label="寬" unit="px" min={200} max={6000} {...onBoard('w')} />
      <F.Num label="高" unit="px" min={200} max={6000} {...onBoard('h')} />
      <F.Pick
        label="主題"
        options={THEME_GROUPS.map((label, g) => ({
          label,
          options: THEMES.filter((t) => t.group === g).map((t) => ({ value: t.id, label: t.name })),
        }))}
        testId="evidence-board-theme"
        {...design('theme')}
      />
      <F.Pick<string>
        label="底紋"
        options={parts('ground')}
        get={(d) => d.board.design.ground}
        set={(d, v) => {
          (d.board.design as { ground: string }).ground = v;
        }}
      />
      <F.Slide label="底紋深淺" unit="%" min={0} max={100} {...design('groundPower')} />
      <F.Pick<string>
        label="底邊的風景"
        options={parts('scene')}
        get={(d) => d.board.design.scene}
        set={(d, v) => {
          (d.board.design as { scene: string }).scene = v;
        }}
      />
      <F.Switch
        label="加上主題的外框"
        get={(d) => !d.board.bare}
        set={(d, v) => {
          d.board.bare = !v;
        }}
      />
      <Field label="改用自己的圖當底">
        <DocImage
          assets={assets}
          library="photo"
          value={b.image}
          maxSide={2560}
          onChange={(v) =>
            tool.edit((d) => {
              d.board.image = v;
            })
          }
        />
      </Field>
      <F.Num label="格線間隔" unit="px" min={4} max={400} {...onBoard('grid')} />
      <F.Switch
        label="顯示格線"
        hint="關著時，拖曳的時候才會出現。不會存進圖裡。"
        {...onBoard('showGrid')}
      />
      <F.Switch label="吸附格線" hint="拖曳時按住 Alt 可以暫時不吸附。" {...onBoard('snap')} />
    </Section>
  );
}
const ALIGNS: readonly [AlignTo, string, ReactNode][] = [
  ['left', '靠左對齊', <AlignStartVertical key="l" />],
  ['centre', '左右置中', <AlignCenterVertical key="c" />],
  ['right', '靠右對齊', <AlignEndVertical key="r" />],
  ['top', '靠上對齊', <AlignStartHorizontal key="t" />],
  ['middle', '上下置中', <AlignCenterHorizontal key="m" />],
  ['bottom', '靠下對齊', <AlignEndHorizontal key="b" />],
];
function Picked({
  picked,
  setPicked,
  card,
}: {
  picked: readonly string[];
  setPicked: (ids: string[]) => void;
  card: Card;
}) {
  const items = tool.use((d) => d.board.items);
  const list = items.filter((i) => picked.includes(i.id));
  const first = list[0];
  if (!first)
    return (
      <p className="m-0 text-sm text-muted">
        在盤面上點一個東西來調整。按住 Shift 可以多選，在空白處拖曳可以框選。
      </p>
    );
  const all = (fn: (i: Item) => void) =>
    tool.edit((d) => {
      for (const i of d.board.items) if (picked.includes(i.id)) fn(i);
    });
  const group = (fn: (list: Item[], b: Board) => void) =>
    tool.edit((d) =>
      fn(
        d.board.items.filter((i) => picked.includes(i.id)),
        d.board,
      ),
    );
  const one = list.length === 1;
  /* 好幾個一起調時，數字欄改的是每一個 */
  const num = (label: string, k: 'x' | 'y' | 'w' | 'h', min: number, max: number) => (
    <Field label={label}>
      <NumberInput
        value={Math.round(first[k])}
        min={min}
        max={max}
        unit="px"
        onChange={tool.gesture.live((v: number) =>
          all((i) => {
            if (k === 'w') i.h = Math.max(8, Math.round((i.h * v) / i.w));
            if (k === 'h') i.w = Math.max(8, Math.round((i.w * v) / i.h));
            i[k] = v;
          }),
        )}
        onCommit={tool.gesture.commit}
      />
    </Field>
  );
  const bind = <K extends keyof Item>(k: K) => ({
    get: (d: CardsDoc): Item[K] => (d.board.items.find((i) => i.id === first.id) ?? first)[k],
    set: (d: CardsDoc, v: Item[K]) => {
      for (const i of d.board.items) if (picked.includes(i.id)) i[k] = v;
    },
  });
  const cards = list.filter((i) => i.kind === 'card');
  return (
    <Section
      title={one ? '選到的東西' : `選到的 ${list.length} 個`}
      persistKey="evidence-cards:picked"
    >
      <div className="flex flex-wrap gap-1">
        {ALIGNS.map(([to, label, icon]) => (
          <IconButton
            key={to}
            label={label}
            icon={icon}
            onClick={() => group((l, b) => alignItems(l, to, b))}
          />
        ))}
        <IconButton
          label="左右平均分布"
          icon={<AlignHorizontalSpaceBetween />}
          disabled={list.length < 3}
          onClick={() => group((l) => spreadItems(l, 'x'))}
        />
        <IconButton
          label="上下平均分布"
          icon={<AlignVerticalSpaceBetween />}
          disabled={list.length < 3}
          onClick={() => group((l) => spreadItems(l, 'y'))}
        />
        <IconButton
          label="排成格子"
          icon={<Grid3x3 />}
          disabled={one}
          onClick={() => group(tidyItems)}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {one ? num('中心 X', 'x', 0, 6000) : null}
        {one ? num('中心 Y', 'y', 0, 6000) : null}
        {num('寬', 'w', 8, 6000)}
        {num('高', 'h', 8, 6000)}
      </div>
      {first.kind === 'text' && one ? (
        <>
          <F.Text label="文字" rows={2} maxLength={200} {...bind('text')} />
          <F.Color label="顏色" {...bind('color')} />
        </>
      ) : null}
      <F.Slide label="角度" unit="°" min={-180} max={180} {...bind('rotate')} />
      <F.Slide label="不透明度" unit="%" min={0} max={100} {...bind('opacity')} />
      <F.Pick<BlendId>
        label="混合模式"
        options={BLENDS.map((value) => ({ value, label: BLEND_LABEL[value] }))}
        {...bind('blend')}
      />
      <F.Switch label="影子" {...bind('shadow')} />
      <F.Switch label="鎖住位置" {...bind('locked')} />
      <div className="flex flex-wrap gap-2">
        {cards.length ? (
          <Button
            size="sm"
            icon={<FlipHorizontal2 />}
            data-testid="evidence-flip"
            onClick={() =>
              all((i) => {
                if (i.kind === 'card') i.back = !i.back;
              })
            }
          >
            翻面
          </Button>
        ) : null}
        <Button
          size="sm"
          icon={<ArrowUpToLine />}
          onClick={() =>
            tool.edit((d) => {
              d.board.items = [
                ...d.board.items.filter((i) => !picked.includes(i.id)),
                ...d.board.items.filter((i) => picked.includes(i.id)),
              ];
            })
          }
        >
          移到最上面
        </Button>
        <Button
          size="sm"
          icon={<ArrowDownToLine />}
          onClick={() =>
            tool.edit((d) => {
              d.board.items = [
                ...d.board.items.filter((i) => picked.includes(i.id)),
                ...d.board.items.filter((i) => !picked.includes(i.id)),
              ];
            })
          }
        >
          移到最下面
        </Button>
        <Button
          size="sm"
          icon={<Copy />}
          onClick={() => {
            const made = list.map((i) => ({
              ...structuredClone(i),
              id: newId(),
              x: i.x + 30,
              y: i.y + 30,
              locked: false,
            }));
            tool.edit((d) => {
              d.board.items.push(...made.slice(0, MAX_ITEMS - d.board.items.length));
            });
            setPicked(made.map((i) => i.id));
          }}
        >
          複製
        </Button>
        <Button
          size="sm"
          icon={<Trash2 />}
          data-testid="evidence-remove-items"
          onClick={() => {
            tool.edit((d) => {
              d.board.items = d.board.items.filter((i) => !picked.includes(i.id));
            });
            setPicked([]);
          }}
        >
          拿掉
        </Button>
      </div>
      {cards.length ? (
        <Button
          wrap
          onClick={() =>
            tool.edit((d) => {
              const ids = new Set(cards.map((i) => i.card));
              for (const c of d.cards)
                if (ids.has(c.id) && c.id !== card.id) {
                  const { size, w, h } = c.design;
                  c.design = { ...structuredClone(card.design), size, w, h };
                }
            })
          }
        >
          這幾張換成「{cardTitle(card)}」的外觀
        </Button>
      ) : null}
    </Section>
  );
}
function Placed({
  picked,
  setPicked,
}: {
  picked: readonly string[];
  setPicked: (ids: string[]) => void;
}) {
  const doc = tool.use((d) => d);
  const { items } = doc.board;
  /* 清單上面的疊在上面 */
  const rows = [...items].reverse();
  const nameOf = (i: Item) =>
    i.kind === 'card'
      ? cardTitle(doc.cards.find((c) => c.id === i.card) ?? doc.cards[0]!)
      : i.kind === 'text'
        ? i.text || '文字'
        : (i.image?.name ?? '圖片');
  return (
    <Section
      title={`放在盤面上的（${items.length}）`}
      description="上面的疊在上面，拖曳可以換順序。"
      persistKey="evidence-cards:placed"
    >
      <SortableList
        aria-label="放在盤面上的東西"
        className="max-h-72 overflow-y-auto"
        mode="drop"
        items={rows}
        getId={(i) => i.id}
        selectedId={picked.length === 1 ? picked[0]! : null}
        onSelect={(id) => setPicked([id])}
        onMove={(a, b) =>
          tool.edit((d) => {
            const l = [...d.board.items].reverse();
            const [x] = l.splice(a, 1);
            if (x) l.splice(b, 0, x);
            d.board.items = l.reverse();
          })
        }
        empty={<p className="m-0 text-sm text-muted">還沒有東西，從卡片盒放一張上來。</p>}
        renderItem={(i) => (
          <div className="flex min-w-0 items-center gap-2 py-1 pr-2">
            <GripVertical
              data-drag-handle
              aria-hidden
              className="size-4 shrink-0 touch-none text-muted"
            />
            <Checkbox
              checked={picked.includes(i.id)}
              aria-label={`選取${nameOf(i)}`}
              onCheckedChange={(v) =>
                setPicked(
                  v
                    ? [...picked.filter((q) => q !== i.id), i.id]
                    : picked.filter((q) => q !== i.id),
                )
              }
            />
            <span className="min-w-0 flex-1 truncate text-sm">{nameOf(i)}</span>
            {i.back && i.kind === 'card' ? (
              <span className="shrink-0 text-xs text-muted">背面</span>
            ) : null}
            {i.locked ? (
              <Lock aria-label="鎖住了" className="size-3.5 shrink-0 text-muted" />
            ) : null}
          </div>
        )}
      />
    </Section>
  );
}
export function BoardTab({
  card,
  photos,
  tick,
  picked,
  setPicked,
}: {
  card: Card;
  photos: Photos;
  tick: number;
  picked: readonly string[];
  setPicked: (ids: string[]) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Palette photos={photos} tick={tick} setPicked={setPicked} />
      <Picked picked={picked} setPicked={setPicked} card={card} />
      <Placed picked={picked} setPicked={setPicked} />
      <Extra setPicked={setPicked} />
      <Ground />
    </div>
  );
}
