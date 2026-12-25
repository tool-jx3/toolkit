/** 範例長地圖：畫一小塊，照它的樣子長出一大張。規格：docs/refactor/specs/map-grow.md */
import { Eraser, PaintBucket, Pencil, PinOff, Plus, Shuffle, Trash2 } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { canvasToBlob, loadImage, makeCanvas } from '@/core/image';
import type { Grown, LearnProblem } from '@/core/wfc';
import { growAway } from '@/core/wfc/client';
import { Button, Field, Notice, PRESSED_CLASS, Section, useToast } from '@/ui';
import { CellPainter } from '@/ui/CellPainter';
import { createDocFields } from '@/ui/docFields';
import { ImageDrop } from '@/ui/ImageDrop';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { SendMapButton } from '@/ui/SendMap';
import { ThumbChoice } from '@/ui/ThumbChoice';
import { cellOf, drawingOf, finished, growClip, mapPicture, toCanvas } from './art';
import {
  usePreset as applyPreset,
  dropTerrain,
  flood,
  type GrowDoc,
  MAX_OUT,
  MAX_SAMPLE,
  MAX_TERRAINS,
  MIN_OUT,
  MIN_SAMPLE,
  REACHES,
  requestOf,
  resizeOut,
  resizeSample,
  SPINS,
  sampleFromPixels,
  tool,
} from './model';
import { PRESETS, readRows } from './presets';
import { reach } from './reach';
import { render, STYLES } from './render';
import { PROBLEM, REACH_LABEL, S, SPIN_LABEL, STYLE_LABEL } from './strings';
import { LOOK, LOOKS, terrain } from './terrain';

const F = createDocFields(tool);
type Mode = 'draw' | 'fill';

/** 範例的縮圖：畫一次就記著 */
const thumbs = new Map<string, HTMLCanvasElement>();
function drawThumb(ctx: CanvasRenderingContext2D, id: string): void {
  let c = thumbs.get(id);
  if (!c) {
    const p = PRESETS.find((x) => x.id === id)!;
    const g = readRows(p.rows, p.paint)!;
    c = toCanvas(render({ ...g, cell: 14, style: 'map', seed: 3, blank: '' }));
    thumbs.set(id, c);
  }
  const k = Math.max(ctx.canvas.width / c.width, ctx.canvas.height / c.height);
  const w = c.width * k;
  const h = c.height * k;
  ctx.drawImage(c, (ctx.canvas.width - w) / 2, (ctx.canvas.height - h) / 2, w, h);
}

/** 選一種地形來畫（範例與長出來的共用） */
function Brushes({ brush, onBrush }: { brush: number; onBrush: (i: number) => void }) {
  const palette = tool.use((d) => d.palette);
  return (
    <div role="radiogroup" aria-label="畫什麼" className="flex flex-wrap gap-1.5">
      {palette.map((t, i) => (
        // biome-ignore lint/a11y/useSemanticElements: 一排小色塊，選一個
        <button
          // biome-ignore lint/suspicious/noArrayIndexKey: 地形沒有自己的 id，順序就是編號
          key={i}
          type="button"
          role="radio"
          aria-checked={i === brush}
          onClick={() => onBrush(i)}
          className={`flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2 text-sm focus-visible:outline-2 focus-visible:outline-focus ${i === brush ? PRESSED_CLASS : 'border-border bg-surface-2 hover:bg-surface-3'}`}
        >
          <span
            aria-hidden
            className="size-4 rounded-sm border border-border-strong"
            style={{ background: t.color }}
          />
          {t.name || LOOK[t.look].label}
        </button>
      ))}
    </div>
  );
}

function SampleTab({ brush, onBrush }: { brush: number; onBrush: (i: number) => void }) {
  const d = tool.use((v) => v);
  const toast = useToast();
  const [mode, setMode] = useState<Mode>('draw');
  const canvas = useRef<HTMLCanvasElement>(null);
  const { cells, w, h, palette } = d;
  const cell = 24;
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const px = render({
      width: w,
      height: h,
      cells,
      palette,
      cell,
      style: 'map',
      seed: 3,
      blank: '',
    });
    ctx.putImageData(
      new ImageData(px.data as Uint8ClampedArray<ArrayBuffer>, px.width, px.height),
      0,
      0,
    );
    ctx.fillStyle = 'rgba(20,18,24,.28)';
    for (let x = 1; x < w; x++) ctx.fillRect(x * cell, 0, 1, px.height);
    for (let y = 1; y < h; y++) ctx.fillRect(0, y * cell, px.width, 1);
  }, [cells, w, h, palette]);
  const same = PRESETS.find((p) => readRows(p.rows, p.paint)!.cells.join() === cells.join())?.id;
  const readPicture = async (blob: Blob) => {
    try {
      const img = await loadImage(blob);
      /* 小圖照原本的像素，大圖縮到放得下 */
      const k = Math.min(1, 32 / Math.max(img.width, img.height));
      const iw = Math.max(MIN_SAMPLE, Math.round(img.width * k));
      const ih = Math.max(MIN_SAMPLE, Math.round(img.height * k));
      const ctx = makeCanvas(iw, ih).getContext('2d') as CanvasRenderingContext2D;
      ctx.imageSmoothingEnabled = k < 1;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, iw, ih);
      const next = sampleFromPixels(ctx.getImageData(0, 0, iw, ih).data, iw, ih);
      tool.edit((n) => {
        Object.assign(n, next, { pins: {}, ground: false, fence: false });
      });
      onBrush(0);
    } catch {
      toast({ title: '這張圖打不開，換一張試試。', tone: 'danger' });
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="自己畫的範例" persistKey="map-grow:sample">
        <Brushes brush={brush} onBrush={onBrush} />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            icon={<Pencil />}
            pressed={mode === 'draw'}
            onClick={() => setMode('draw')}
          >
            畫
          </Button>
          <Button
            size="sm"
            icon={<PaintBucket />}
            pressed={mode === 'fill'}
            onClick={() => setMode('fill')}
          >
            倒滿
          </Button>
        </div>
        <div className="relative mx-auto w-full" style={{ maxWidth: Math.min(420, w * 30) }}>
          <canvas
            ref={canvas}
            width={w * cell}
            height={h * cell}
            aria-hidden
            data-testid="grow-sample"
            className="block h-auto w-full rounded-sm"
          />
          <CellPainter
            width={w}
            height={h}
            label="範例：拖曳畫上選好的地形，方向鍵移動、空白鍵畫"
            testId="grow-sample-paint"
            describe={(i) =>
              `第 ${(i % w) + 1} 欄第 ${Math.floor(i / w) + 1} 列：${palette[cells[i]!]?.name ?? ''}`
            }
            onStart={(i) => {
              tool.gesture.begin();
              if (mode === 'fill')
                tool.edit((n) => {
                  n.cells = flood(n.cells, n.w, n.h, i, brush);
                });
            }}
            onPaint={(list) => {
              if (mode === 'draw')
                tool.edit((n) => {
                  for (const i of list) n.cells[i] = brush;
                });
            }}
            onEnd={tool.gesture.commit}
          />
        </div>
        <F.Num
          label="範例的寬"
          min={MIN_SAMPLE}
          max={MAX_SAMPLE}
          unit="格"
          get={(n) => n.w}
          set={(n, v) => resizeSample(n, v, n.h)}
        />
        <F.Num
          label="範例的高"
          min={MIN_SAMPLE}
          max={MAX_SAMPLE}
          unit="格"
          get={(n) => n.h}
          set={(n, v) => resizeSample(n, n.w, v)}
        />
        <ImageDrop
          compact
          label="用一張小圖當範例（像素畫最好）"
          multiple={false}
          onFiles={(files) => (files[0] ? readPicture(files[0]) : undefined)}
        />
      </Section>
      <Section title="內建的範例" persistKey="map-grow:presets">
        <ThumbChoice
          aria-label="內建的範例"
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          value={same ?? ''}
          onValueChange={(id) => {
            tool.edit((n) => applyPreset(n, PRESETS.find((p) => p.id === id)!));
            onBrush(0);
          }}
          draw={drawThumb}
          thumbWidth={200}
          thumbHeight={140}
          minItemWidth={104}
        />
      </Section>
    </div>
  );
}
function RuleTab() {
  const tile = tool.use((d) => d.tile);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="長多大" persistKey="map-grow:size">
        <F.Slide
          label="寬"
          min={MIN_OUT}
          max={MAX_OUT}
          unit="格"
          get={(d) => d.width}
          set={(d, v) => resizeOut(d, v, d.height)}
        />
        <F.Slide
          label="高"
          min={MIN_OUT}
          max={MAX_OUT}
          unit="格"
          get={(d) => d.height}
          set={(d, v) => resizeOut(d, d.width, v)}
        />
        <F.Num
          label="編號"
          hint="同一個範例、同一個編號，長出來的一樣。"
          min={1}
          max={99999}
          {...F.on('seed')}
        />
      </Section>
      <Section title="怎麼學" persistKey="map-grow:learn">
        <F.Seg
          label="一次看幾格"
          hint="3 比較像範例，2 變化比較多、也比較長得滿。"
          get={(d) => `${d.size}`}
          set={(d, v) => {
            d.size = v === '2' ? 2 : 3;
          }}
          options={[
            { value: '2', label: '2 × 2' },
            { value: '3', label: '3 × 3' },
          ]}
        />
        <F.Seg
          label="範例可以怎麼用"
          columns={1}
          {...F.on('spin')}
          options={SPINS.map((v) => ({ value: v, label: SPIN_LABEL[v] }))}
        />
        <F.Slide
          label="大片一樣的地方少一點"
          hint="空地、石頭太多時往右調。"
          min={0}
          max={100}
          {...F.on('even')}
        />
        <F.Switch label="範例的左右、上下是接起來的" hint="花紋、街區用。" {...F.on('wrap')} />
        <F.Switch label="從側面看的圖" hint="範例最下面一列只會長在最下面。" {...F.on('ground')} />
      </Section>
      <Section title="邊緣與路" persistKey="map-grow:edge">
        <F.Switch
          label="外圍封起來"
          hint="最外面一圈和範例的左上角一樣。"
          disabled={tile}
          {...F.on('fence')}
        />
        <F.Switch label="長出來的左右、上下接得起來" hint="要鋪滿背景時用。" {...F.on('tile')} />
        <F.Seg
          label="走不到的地方"
          columns={3}
          {...F.on('reach')}
          options={REACHES.map((v) => ({ value: v, label: REACH_LABEL[v] }))}
        />
      </Section>
    </div>
  );
}
function LookTab({ brush, onBrush }: { brush: number; onBrush: (i: number) => void }) {
  const palette = tool.use((d) => d.palette);
  const i = Math.min(brush, palette.length - 1);
  const it = {
    look: {
      get: (d: GrowDoc) => (d.palette[i] ?? d.palette[0]!).look,
      set: (d: GrowDoc, v: GrowDoc['palette'][number]['look']) => {
        const t = d.palette[i];
        if (!t) return;
        if (t.name === LOOK[t.look].label) t.name = LOOK[v].label;
        t.look = v;
        t.color = LOOK[v].color;
      },
    },
    color: {
      get: (d: GrowDoc) => (d.palette[i] ?? d.palette[0]!).color,
      set: (d: GrowDoc, v: string) => {
        const t = d.palette[i];
        if (t) t.color = v;
      },
    },
    name: {
      get: (d: GrowDoc) => (d.palette[i] ?? d.palette[0]!).name,
      set: (d: GrowDoc, v: string) => {
        const t = d.palette[i];
        if (t) t.name = v;
      },
    },
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="地形" persistKey="map-grow:terrain">
        <Brushes brush={i} onBrush={onBrush} />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            icon={<Plus />}
            disabled={palette.length >= MAX_TERRAINS}
            onClick={() => {
              tool.edit((d) => {
                const next = LOOKS.find((l) => d.palette.every((t) => t.look !== l)) ?? 'plain';
                d.palette.push(terrain(next));
              });
              onBrush(palette.length);
            }}
          >
            加一種
          </Button>
          <Button
            size="sm"
            icon={<Trash2 />}
            disabled={palette.length < 2}
            onClick={() => {
              tool.edit((d) => dropTerrain(d, i));
              onBrush(Math.max(0, i - 1));
            }}
          >
            拿掉這一種
          </Button>
        </div>
        <F.Text label="名字" maxLength={12} {...it.name} />
        <F.Pick
          label="畫成"
          {...it.look}
          options={LOOKS.map((l) => ({ value: l, label: LOOK[l].label }))}
        />
        <F.Color label="顏色" {...it.color} />
      </Section>
      <Section title="畫法" persistKey="map-grow:style">
        <F.Seg
          label="畫法"
          columns={2}
          {...F.on('style')}
          options={STYLES.map((v) => ({ value: v, label: STYLE_LABEL[v] }))}
        />
        <F.Switch label="格線" {...F.on('grid')} />
        <F.Color label="格線的顏色" {...F.on('gridColor')} />
        <F.Color label="還沒長的地方" {...F.on('blank')} />
        <F.Text label="圖的名字" hint="存檔的檔名。" maxLength={60} {...F.on('title')} />
      </Section>
    </div>
  );
}

/** 把範例丟去 Worker 長；回傳最後一次長好的 */
function useGrown(d: GrowDoc) {
  const key = JSON.stringify(requestOf(d));
  const [state, setState] = useState<{
    key: string;
    grown: Grown | null;
    problem: LearnProblem | 'failed' | null;
    /** 長的時候的地形：還沒長好就換了範例，先照原本的畫 */
    palette: GrowDoc['palette'];
  }>({ key: '', grown: null, problem: null, palette: d.palette });
  const { palette } = d;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只改顏色、名字不用重長
  useEffect(() => {
    let live = true;
    growAway(JSON.parse(key)).then(
      (r) => {
        if (live)
          setState((s) =>
            typeof r === 'string'
              ? { ...s, key, problem: r }
              : { key, grown: r, problem: null, palette },
          );
      },
      () => {
        if (live) setState((s) => ({ ...s, key, problem: 'failed' }));
      },
    );
    return () => {
      live = false;
    };
  }, [key]);
  return { ...state, busy: state.key !== key };
}

export function App() {
  const d: GrowDoc = useDeferredValue(tool.use((v) => v));
  const [brush, setBrush] = useState(2);
  const [rub, setRub] = useState(false);
  const [view, setView] = useState('map');
  const { grown, problem, busy, palette: old } = useGrown(d);
  /* 範例換成地形比較少的、新的還沒長好：格子的編號在新的地形裡找不到，先用原本的 */
  const palette = useMemo(
    () => (grown?.cells.some((c) => c >= d.palette.length) ? old : d.palette),
    [grown, old, d.palette],
  );
  const { style, seed, blank, reach: way, seconds } = d;
  const cell = cellOf(d);
  /* 走不到的地方處理完的格子；設定改了、新的還沒長好時先用舊的 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: 固定的格子跟著 grown 一起換
  const cells = useMemo(
    () => (grown ? finished({ ...d, palette }, grown) : null),
    [grown, way, palette],
  );
  const art = useMemo(() => {
    const g = grown && cells ? { ...grown, cells } : { width: 1, height: 1, cells: [-1] };
    return toCanvas(render(drawingOf({ palette, style, seed, blank }, g, cell)));
  }, [grown, cells, palette, style, seed, blank, cell]);
  const clip = useMemo(
    () =>
      grown
        ? growClip({ seconds, blank, palette }, grown, art)
        : {
            width: 1,
            height: 1,
            duration: 1,
            loop: false,
            frame: () => ({ width: 1, height: 1, items: [] }),
          },
    [grown, art, seconds, blank, palette],
  );
  const motion = useMemo(
    () => ({ label: '長出來的過程', clip, fps: 20, fpsOptions: [12, 20, 30], gap: 1.5 }),
    [clip],
  );
  const pick = Math.min(brush, d.palette.length - 1);
  const pins = Object.keys(d.pins).length;
  const walk = useMemo(
    () => (cells && grown ? reach(cells, grown.width, grown.height, palette) : null),
    [cells, grown, palette],
  );
  const picture = useCallback(
    () => mapPicture({ ...d, palette, width: grown?.width ?? 1, height: grown?.height ?? 1 }, art),
    [d, palette, art, grown],
  );
  const views = useMemo(
    () => [
      {
        value: 'map',
        label: '長出來的',
        picture,
        overlay: grown ? (
          <>
            <Pins d={d} />
            <CellPainter
              width={d.width}
              height={d.height}
              label="長出來的地圖：拖曳固定選好的地形，右鍵取消固定；方向鍵移動、空白鍵固定、Delete 取消"
              testId="grow-pin"
              describe={(i) =>
                `第 ${(i % d.width) + 1} 欄第 ${Math.floor(i / d.width) + 1} 列：${palette[cells?.[i] ?? -1]?.name ?? '空的'}${d.pins[i] === undefined ? '' : '（固定的）'}`
              }
              onStart={tool.gesture.begin}
              onEnd={tool.gesture.commit}
              onPaint={(list, erase) =>
                tool.edit((n) => {
                  for (const i of list)
                    if (erase || rub) delete n.pins[i];
                    else n.pins[i] = pick;
                })
              }
            />
          </>
        ) : null,
      },
    ],
    [picture, d, grown, cells, palette, pick, rub],
  );
  const holes = grown ? grown.cells.reduce((s, c) => s + (c < 0 ? 1 : 0), 0) : 0;
  return (
    <PictureToolShell
      tool={tool}
      id="grow"
      name={S.name}
      title={d.title}
      usage={S.usage}
      start="map"
      view={view}
      onView={setView}
      tabs={[
        { value: 'sample', label: '範例', content: <SampleTab brush={pick} onBrush={setBrush} /> },
        { value: 'rule', label: '長法', content: <RuleTab /> },
        { value: 'look', label: '樣子', content: <LookTab brush={pick} onBrush={setBrush} /> },
      ]}
      motion={motion}
      views={views}
      exact
      stage={{ maxViewportHeight: 'min(48dvh, 560px)' }}
      waiting={busy}
      below={
        busy
          ? '正在長…'
          : grown
            ? `${grown.width} × ${grown.height} 格，存成 ${art.width} × ${art.height}${walk?.open ? `，走得過去的地方有 ${Math.round((walk.main / walk.open) * 100)}% 連在一起` : ''}`
            : null
      }
      strip={
        <div className="flex min-w-0 flex-col gap-3">
          {problem ? (
            <Notice tone="warning">
              {problem === 'failed' ? '沒有長成功，再按一次「換一張」試試。' : PROBLEM[problem]}
            </Notice>
          ) : holes && !busy ? (
            <Notice tone="warning">
              有 {holes} 格長不出來
              {pins || d.fence ? '：固定的格子和範例搭不起來。少固定幾格' : ''}
              ，或換一張、把範例畫豐富一點、「一次看幾格」改成 2。
            </Notice>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              icon={<Shuffle />}
              data-testid="grow-next"
              onClick={() =>
                tool.edit((n) => {
                  n.seed = ((n.seed * 7919 + 104729) % 99999) + 1;
                })
              }
            >
              換一張
            </Button>
            {view === 'map' ? (
              <>
                <Button icon={<Eraser />} pressed={rub} onClick={() => setRub(!rub)}>
                  擦掉固定的
                </Button>
                <Button
                  icon={<PinOff />}
                  disabled={!pins}
                  onClick={() =>
                    tool.edit((n) => {
                      n.pins = {};
                    })
                  }
                >
                  全部取消固定{pins ? `（${pins} 格）` : ''}
                </Button>
              </>
            ) : null}
          </div>
          {view === 'map' ? (
            <Field label="在圖上直接畫" hint="畫過的格子會固定住，其他的重新配合它。">
              <Brushes
                brush={pick}
                onBrush={(i) => {
                  setBrush(i);
                  setRub(false);
                }}
              />
            </Field>
          ) : null}
        </div>
      }
      options={
        <>
          <F.Slide
            label="一格"
            hint={cell < d.cell ? `圖太大了，改成 ${cell} px。` : undefined}
            min={8}
            max={96}
            step={4}
            unit="px"
            {...F.on('cell')}
          />
          <SendMapButton
            from="map-grow"
            name={d.title}
            disabled={!grown || busy}
            make={async () => ({ blob: await canvasToBlob(art, 'image/png'), gridPx: cell })}
          />
        </>
      }
      output={
        <Section title="長出來的過程" persistKey="map-grow:clip">
          <F.Slide label="幾秒" min={2} max={12} unit="秒" {...F.on('seconds')} />
        </Section>
      }
    />
  );
}
/** 固定的格子標一個小框（只有畫面上看得到，不會存進圖） */
function Pins({ d }: { d: GrowDoc }) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
      viewBox={`0 0 ${d.width} ${d.height}`}
      preserveAspectRatio="none"
    >
      {Object.keys(d.pins).map((k) => (
        <rect
          key={k}
          x={(Number(k) % d.width) + 0.12}
          y={Math.floor(Number(k) / d.width) + 0.12}
          width={0.76}
          height={0.76}
          fill="none"
          stroke="#ffe27a"
          strokeWidth={0.12}
        />
      ))}
    </svg>
  );
}
