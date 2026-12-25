/** 立繪加手與道具：幫立繪補上手，讓角色拿杯子、撐傘、戴貓耳。規格：docs/refactor/specs/hand-prop.md */
import { Eraser, Move, Pipette, Undo2 } from 'lucide-react';
import { type PointerEvent, useCallback, useDeferredValue, useMemo, useRef, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { drawPicture, type Shape } from '@/core/vector';
import { Button, Section, Segmented, Select } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { Field } from '@/ui/Field';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell, type PictureView } from '@/ui/PictureToolShell';
import { LoopThumb, ThumbChoice } from '@/ui/ThumbChoice';
import { finishOf, handPicture, placeOf, stageOf, toLocal, unitOf } from './art';
import { hand, POSES, type PoseId, SLEEVES, type SleeveId } from './hand';
import {
  assetIds,
  assets,
  type HandDoc,
  type Item,
  MAX_ITEMS,
  MAX_POINTS,
  MAX_STROKES,
  newItem,
  SAMPLE_COUNT,
  SKINS,
  tool,
} from './model';
import { drawProp, PROPS, type PropDef, type PropGroup, propOf } from './props';
import { GROUP_LABEL, POSE_LABEL, S, SLEEVE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, assetIds);
type Mode = 'move' | 'erase' | 'skin';
const INK = { line: '', w: 4, shade: true };
const nameOf = (i: Item): string =>
  i.prop === 'image'
    ? '自己的圖'
    : (propOf(i.prop)?.name ?? (i.pose === 'none' ? '空的' : POSE_LABEL[i.pose]));

/** 縮圖：畫在 96 × 96 裡 */
const paint = (ctx: CanvasRenderingContext2D, items: readonly Shape[], y: number, scale: number) =>
  drawPicture(ctx, { width: 96, height: 96, items: [{ type: 'group', x: 48, y, scale, items }] });
const LONG = new Set(['umbrella', 'staff', 'sword', 'katana', 'balloon']);
function PropThumb({
  def,
  onPick,
  disabled,
}: {
  def: PropDef;
  onPick: () => void;
  disabled: boolean;
}) {
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const [y, k] =
        def.group === 'face'
          ? [40, 0.36]
          : !def.pose
            ? [66, 0.36]
            : def.pose === 'hang'
              ? [14, 0.36]
              : def.pose === 'grip'
                ? [60, 0.35]
                : [74, 0.42];
      paint(
        ctx,
        drawProp(def, INK, def.main, def.sub),
        LONG.has(def.id) ? 78 : y,
        LONG.has(def.id) ? 0.2 : k,
      );
    },
    [def],
  );
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onPick}
      className="flex min-w-0 flex-col items-center gap-1 rounded-md border border-border bg-surface p-1 text-xs hover:border-accent focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50"
    >
      <LoopThumb width={96} height={96} draw={draw} playing={false} aria-hidden />
      <span className="w-full shrink-0 truncate leading-5">{def.name}</span>
    </button>
  );
}
const at = <K extends keyof Item>(n: number, key: K) => ({
  get: (d: HandDoc) => (d.items[n] ?? BLANK)[key],
  set: (d: HandDoc, v: Item[K]) => {
    const i = d.items[n];
    if (i) i[key] = v;
  },
});
const BLANK = newItem('');

function AddTab({ onAdd }: { onAdd: (id: string) => void }) {
  const [group, setGroup] = useState<PropGroup>('drink');
  const full = tool.use((d) => d.items.length >= MAX_ITEMS);
  const image = tool.use((d) => d.image);
  const sample = tool.use((d) => d.sample);
  const add = (item: Item) => {
    tool.edit((d) => {
      const s = stageOf(d);
      /* 全身的立繪手比較小，半身的比較大 */
      item.size = Math.round(item.size * Math.min(1.9, Math.max(0.8, (s.w / s.h) * 1.7)));
      d.items.push(item);
    });
    onAdd(item.id);
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="立繪" persistKey="hand-prop:base">
        <DocImage
          cutout
          assets={assets}
          value={image}
          maxSide={3000}
          label="拖放或貼上立繪（去背 PNG）"
          onChange={(v) =>
            tool.edit((d) => {
              d.image = v;
            })
          }
        />
        {!image && (
          <Button
            size="sm"
            onClick={() =>
              tool.edit((d) => {
                d.sample = (sample + 1) % SAMPLE_COUNT;
              })
            }
          >
            換一個範例人物
          </Button>
        )}
        <F.Slide label="上面與兩邊多留多少" min={0} max={100} unit="%" {...F.on('pad')} />
        <F.Switch label="下面也多留" {...F.on('foot')} />
      </Section>
      <Section title="加東西" persistKey="hand-prop:add">
        <Field label="種類">
          <Select<PropGroup>
            value={group}
            onValueChange={setGroup}
            data-testid="hand-prop-group"
            options={(Object.keys(GROUP_LABEL) as PropGroup[]).map((value) => ({
              value,
              label: GROUP_LABEL[value],
            }))}
          />
        </Field>
        <div
          className="grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-2"
          data-testid="hand-prop-list"
        >
          {PROPS.filter((p) => p.group === group).map((p) => (
            <PropThumb key={p.id} def={p} disabled={full} onPick={() => add(newItem(p.id))} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={full} onClick={() => add(newItem('', 'peace'))}>
            只加一隻手
          </Button>
          <Button size="sm" disabled={full} onClick={() => add(newItem('image', 'grip'))}>
            拿自己的圖
          </Button>
        </div>
      </Section>
    </div>
  );
}
function ItemTab({ picked, onPick }: { picked: string | null; onPick: (id: string) => void }) {
  const items = tool.use((d) => d.items);
  const look = tool.use((d) => d);
  const n = pickedIndex(items, picked);
  const i = items[n];
  const def = i ? propOf(i.prop) : undefined;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, pose: PoseId | 'none') => {
      if (pose === 'none') {
        drawPicture(ctx, { width: 96, height: 96, items: [] });
        return;
      }
      const h = hand(
        {
          pose,
          skin: look.skin,
          nail: look.nail,
          sleeve: look.sleeve,
          sleeveColor: look.sleeveColor,
        },
        INK,
        def?.wide ?? 12,
      );
      paint(ctx, [...h.back, ...h.front], pose === 'hang' ? 72 : pose === 'edge' ? 40 : 48, 0.3);
    },
    [look.skin, look.nail, look.sleeve, look.sleeveColor, def],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="圖上的東西" persistKey="hand-prop:items">
        <PickList<Item>
          aria-label="圖上的東西（下面的在上層）"
          items={items}
          selectedId={i?.id ?? null}
          onSelect={onPick}
          onItems={(fn) => tool.edit((d) => fn(d.items))}
          create={() => ({ ...newItem('', 'grip') })}
          name={nameOf}
          meta={(x) => (x.behind ? '在後面' : '')}
          max={MAX_ITEMS}
          addLabel="加一隻手"
          removeLabel="拿掉選到的"
          empty="還沒有加東西。"
        />
      </Section>
      {i && (
        <>
          <Section title="位置" persistKey="hand-prop:place">
            <F.Slide label="大小" min={10} max={500} {...at(n, 'size')} />
            <F.Slide label="角度" min={-180} max={180} unit="°" {...at(n, 'turn')} />
            <F.Slide label="左右" min={-200} max={1200} {...at(n, 'x')} />
            <F.Slide label="上下" min={-200} max={1200} {...at(n, 'y')} />
            <F.Switch label="左右相反（換另一隻手）" {...at(n, 'mirror')} />
            <F.Switch label="躲到立繪後面" {...at(n, 'behind')} />
          </Section>
          <Section title="手勢" persistKey="hand-prop:pose">
            <ThumbChoice<PoseId | 'none'>
              aria-label="手勢"
              value={i.pose}
              onValueChange={(v) => tool.edit((d) => at(n, 'pose').set(d, v))}
              options={[
                { value: 'none', label: '沒有手' },
                ...POSES.map((v) => ({ value: v, label: POSE_LABEL[v] })),
              ]}
              draw={draw}
              thumbWidth={96}
              thumbHeight={96}
              minItemWidth={76}
            />
            {i.pose !== 'none' && i.pose !== 'edge' && (
              <F.Slide label="手臂多長" min={55} max={220} unit="%" {...at(n, 'arm')} />
            )}
          </Section>
          <Section title="道具" persistKey="hand-prop:prop">
            <F.Pick
              label="拿什麼"
              testId="hand-prop-pick"
              get={(d) => at(n, 'prop').get(d) || 'none'}
              set={(d, v) => {
                const x = d.items[n];
                if (!x) return;
                const next = newItem(v === 'none' ? '' : v);
                x.prop = next.prop;
                x.main = next.main;
                x.sub = next.sub;
                if (v !== 'none')
                  x.pose = v === 'image' ? (x.pose === 'none' ? 'grip' : x.pose) : next.pose;
              }}
              options={[
                {
                  label: '其他',
                  options: [
                    { value: 'none', label: '空手' },
                    { value: 'image', label: '自己的圖' },
                  ],
                },
                ...(Object.keys(GROUP_LABEL) as PropGroup[]).map((g) => ({
                  label: GROUP_LABEL[g],
                  options: PROPS.filter((p) => p.group === g).map((p) => ({
                    value: p.id,
                    label: p.name,
                  })),
                })),
              ]}
            />
            {i.prop === 'image' && (
              <DocImage
                cutout
                assets={assets}
                value={i.image}
                label="拖放或貼上道具的圖"
                library="item"
                onChange={(v) => tool.edit((d) => at(n, 'image').set(d, v))}
              />
            )}
            {def && (
              <div className="grid grid-cols-2 gap-3">
                <F.Color label="主要的顏色" {...at(n, 'main')} />
                <F.Color label="第二個顏色" {...at(n, 'sub')} />
              </div>
            )}
            {i.prop && (
              <>
                <F.Slide label="道具另外放大" min={20} max={400} unit="%" {...at(n, 'propScale')} />
                <F.Slide label="道具的角度" min={-180} max={180} unit="°" {...at(n, 'propTurn')} />
                <F.Slide label="道具往左右移" min={-200} max={200} {...at(n, 'propX')} />
                <F.Slide label="道具往上下移" min={-200} max={200} {...at(n, 'propY')} />
              </>
            )}
          </Section>
        </>
      )}
    </div>
  );
}
function LookTab({ onSkin }: { onSkin: () => void }) {
  const d = tool.use((v) => v);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, sleeve: SleeveId) => {
      const h = hand(
        { pose: 'open', skin: d.skin, nail: d.nail, sleeve, sleeveColor: d.sleeveColor },
        INK,
      );
      paint(ctx, [...h.back, ...h.front], 26, 0.36);
    },
    [d.skin, d.nail, d.sleeveColor],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="手" persistKey="hand-prop:hand">
        <F.Color label="膚色" {...F.on('skin')} />
        <div className="flex flex-wrap gap-2">
          {SKINS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`膚色 ${c}`}
              aria-pressed={d.skin === c}
              className="size-8 rounded-full border-2 border-border focus-visible:outline-2 focus-visible:outline-focus aria-pressed:border-accent"
              style={{ background: c }}
              onClick={() =>
                tool.edit((x) => {
                  x.skin = c;
                })
              }
            />
          ))}
          <Button size="sm" icon={<Pipette />} onClick={onSkin}>
            從立繪取膚色
          </Button>
        </div>
        <F.Switch
          label="塗指甲油"
          get={(x) => !!x.nail}
          set={(x, v) => {
            x.nail = v ? '#d9435f' : '';
          }}
        />
        {d.nail && <F.Color label="指甲的顏色" {...F.on('nail')} />}
      </Section>
      <Section title="袖子" persistKey="hand-prop:sleeve">
        <ThumbChoice<SleeveId>
          aria-label="袖子"
          value={d.sleeve}
          onValueChange={(v) =>
            tool.edit((x) => {
              x.sleeve = v;
            })
          }
          options={SLEEVES.map((v) => ({ value: v, label: SLEEVE_LABEL[v] }))}
          draw={draw}
          thumbWidth={96}
          thumbHeight={96}
          minItemWidth={76}
        />
        <F.Color label="袖子、手套的顏色" {...F.on('sleeveColor')} />
      </Section>
      <Section title="線條" persistKey="hand-prop:ink">
        <F.Slide
          label="線的粗細"
          min={0}
          max={120}
          hint="照立繪的線調；0 是沒有線。"
          {...F.on('width')}
        />
        <F.Switch label="線的顏色照底色" {...F.on('auto')} />
        {!d.auto && <F.Color label="線的顏色" {...F.on('line')} />}
        <F.Switch label="陰影與光澤" {...F.on('shade')} />
      </Section>
      <Section title="整張圖" persistKey="hand-prop:sheet">
        <F.Slide label="外圍描邊" min={0} max={60} {...F.on('outline')} />
        {d.outline > 0 && <F.Color label="描邊的顏色" {...F.on('outlineColor')} />}
        <F.Switch label="加底色" {...F.on('backOn')} />
        {d.backOn && <F.Color label="底色" {...F.on('back')} />}
      </Section>
    </div>
  );
}
/** 擦掉、取膚色：蓋在圖上接滑鼠 */
function DrawLayer({
  d,
  index,
  mode,
  size,
  images,
  onDone,
}: {
  d: HandDoc;
  index: number;
  mode: 'erase' | 'skin';
  size: number;
  images: ReadonlyMap<string, ImageBitmap>;
  onDone: () => void;
}) {
  const s = stageOf(d);
  const [pos, setPos] = useState<[number, number] | null>(null);
  const on = useRef(false);
  const item = d.items[index];
  const r = (size / 1000) * s.h;
  const point = (e: PointerEvent): [number, number] => {
    const b = e.currentTarget.getBoundingClientRect();
    return [
      ((e.clientX - b.left) / b.width) * s.width,
      ((e.clientY - b.top) / b.height) * s.height,
    ];
  };
  const rub = (p: [number, number], first: boolean) => {
    tool.edit((x) => {
      const i = x.items[index];
      if (!i) return;
      const [lx, ly] = toLocal(stageOf(x), i, ...p).map((v) => Math.round(v * 10) / 10) as [
        number,
        number,
      ];
      const last = i.erase[i.erase.length - 1];
      if (first || !last) {
        if (i.erase.length < MAX_STROKES)
          i.erase.push({ r: Math.round((r / unitOf(stageOf(x), i)) * 10) / 10, pts: [lx, ly] });
      } else if (last.pts.length < MAX_POINTS) last.pts.push(lx, ly);
    });
  };
  const sample = ([x, y]: [number, number]) => {
    const c = document.createElement('canvas');
    c.width = c.height = 7;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    drawPicture(ctx, {
      width: 7,
      height: 7,
      items: [
        {
          type: 'group',
          x: 3.5 - x,
          y: 3.5 - y,
          items: handPicture({ ...d, items: [] }, images).items,
        },
      ],
    });
    const px = ctx.getImageData(0, 0, 7, 7).data;
    const sum = [0, 0, 0, 0];
    for (let k = 0; k < px.length; k += 4) {
      const a = px[k + 3]!;
      sum[0]! += px[k]! * a;
      sum[1]! += px[k + 1]! * a;
      sum[2]! += px[k + 2]! * a;
      sum[3]! += a;
    }
    if (sum[3]! < 255) return;
    const hex = `#${[0, 1, 2]
      .map((k) =>
        Math.round(sum[k]! / sum[3]!)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
    tool.edit((v) => {
      v.skin = hex;
    });
    onDone();
  };
  return (
    <svg
      viewBox={`0 0 ${s.width} ${s.height}`}
      className="absolute inset-0 size-full cursor-crosshair touch-none"
      role="img"
      aria-label={mode === 'erase' ? '在圖上拖曳，擦掉選到的東西' : '點立繪的皮膚，取得膚色'}
      data-testid={`hand-prop-${mode}`}
      onPointerDown={(e) => {
        const p = point(e);
        if (mode === 'skin') {
          sample(p);
          return;
        }
        if (!item) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        on.current = true;
        tool.gesture.begin();
        rub(p, true);
      }}
      onPointerMove={(e) => {
        const p = point(e);
        setPos(p);
        if (on.current) rub(p, false);
      }}
      onPointerUp={() => {
        if (on.current) tool.gesture.commit();
        on.current = false;
      }}
      onPointerCancel={() => {
        if (on.current) tool.gesture.commit();
        on.current = false;
      }}
      onPointerLeave={() => setPos(null)}
    >
      {mode === 'erase' && pos && (
        <circle
          cx={pos[0]}
          cy={pos[1]}
          r={r}
          fill="#ffffff55"
          stroke="#222222"
          strokeWidth={s.h * 0.002}
        />
      )}
    </svg>
  );
}
export function App() {
  const live = tool.use((v) => v);
  const d = useDeferredValue(live);
  const [picked, setPicked] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('move');
  const [brush, setBrush] = useState(18);
  const [tab, setTab] = useState('add');
  useAssetCleanup(tool, assets, assetIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    useMemo(() => assetIds(d).filter((x): x is string => !!x), [d]),
  );
  const index = pickedIndex(d.items, picked);
  const item = d.items[index];
  const views = useMemo((): PictureView[] => {
    const s = stageOf(d);
    const finish = finishOf(d);
    const move = (
      <PictureHandles
        width={s.width}
        height={s.height}
        label="圖上的東西"
        gesture={tool.gesture}
        selectedId={d.items[index]?.id ?? null}
        onSelect={(id) => {
          setPicked(id);
          setTab('item');
        }}
        onMove={(id, x, y) =>
          tool.edit((v) => {
            const i = v.items.find((q) => q.id === id);
            if (!i) return;
            i.x = Math.round(((x - s.x) / s.w) * 1000);
            i.y = Math.round(((y - s.y) / s.h) * 1000);
          })
        }
        items={d.items.map((i) => {
          const [x, y] = placeOf(s, i);
          const u = unitOf(s, i);
          return { id: i.id, label: nameOf(i), x, y, w: u * 130, h: u * 130 };
        })}
      />
    );
    return [
      {
        value: 'all',
        label: '完成圖',
        picture: () => handPicture(d, bitmaps),
        finish,
        overlay:
          mode === 'move' ? (
            move
          ) : (
            <DrawLayer
              d={d}
              index={index}
              mode={mode}
              size={brush}
              images={bitmaps}
              onDone={() => setMode('move')}
            />
          ),
      },
      {
        value: 'only',
        label: '只有手與道具',
        picture: () => handPicture(d, bitmaps, true),
        finish,
      },
    ];
  }, [d, bitmaps, index, mode, brush]);
  return (
    <PictureToolShell
      tool={tool}
      id="hand-prop"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tab={tab}
      onTab={setTab}
      tabs={[
        {
          value: 'add',
          label: '加東西',
          content: (
            <AddTab
              onAdd={(id) => {
                setPicked(id);
                setMode('move');
              }}
            />
          ),
        },
        { value: 'item', label: '選到的', content: <ItemTab picked={picked} onPick={setPicked} /> },
        { value: 'look', label: '手與線條', content: <LookTab onSkin={() => setMode('skin')} /> },
      ]}
      views={views}
      strip={
        <div className="flex flex-wrap items-end gap-3">
          <Segmented<Mode>
            aria-label="在圖上做什麼"
            value={mode}
            onValueChange={setMode}
            options={[
              { value: 'move', label: '移動', icon: <Move /> },
              { value: 'erase', label: '擦掉', icon: <Eraser /> },
              { value: 'skin', label: '取膚色', icon: <Pipette /> },
            ]}
          />
          {mode === 'erase' && (
            <>
              <Segmented<string>
                aria-label="橡皮擦大小"
                value={String(brush)}
                onValueChange={(v) => setBrush(Number(v))}
                options={[
                  { value: '7', label: '小' },
                  { value: '18', label: '中' },
                  { value: '40', label: '大' },
                ]}
              />
              <Button
                size="sm"
                icon={<Undo2 />}
                disabled={!item?.erase.length}
                onClick={() =>
                  tool.edit((v) => {
                    const i = v.items[index];
                    if (i) i.erase = [];
                  })
                }
              >
                把擦掉的補回來
              </Button>
              <p className="text-sm text-muted">
                {item ? `正在擦：${nameOf(item)}` : '先加一個東西。'}
              </p>
            </>
          )}
        </div>
      }
      files={files}
    />
  );
}
