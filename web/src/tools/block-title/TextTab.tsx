/** 字與圖案：打字、選字型、排在哪裡、改字形；圖示、圖片、板子。 */
import { Image, RotateCcw, Smile, Square } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { ICON_SETS, iconName, iconSetOf } from '@/core/pixelicon/catalog';
import { Button, Chips, Field, Section } from '@/ui';
import { CellPainter } from '@/ui/CellPainter';
import { DocImage } from '@/ui/DocImage';
import { FontPicker } from '@/ui/FontPicker';
import { ThumbChoice } from '@/ui/ThumbChoice';
import { change, F, num, on, usePicked } from './bind';
import { lettersOf, nativeGrid } from './glyphs';
import { LayerList } from './LayerList';
import { blockLetter, type Cells, cellRows } from './letters';
import {
  assets,
  EDIT_MAX,
  type LayerDoc,
  layerFrom,
  MAX_LAYERS,
  MAX_TEXT,
  PLACES,
  SHAPES,
  type ShapeKind,
  tool,
} from './model';
import { patchView, shown } from './session';
import { PLACE_LABEL, SHAPE_LABEL } from './strings';
import { drawIcon, ICON_THUMB } from './thumbs';

const addShape = (shape: ShapeKind) => {
  const l =
    shape === 'slab'
      ? layerFrom({
          kind: 'shape',
          shape,
          tex: 'wood',
          slabW: 560,
          slabH: 170,
          depth: 25,
          z: -45,
        })
      : layerFrom({
          kind: 'shape',
          shape,
          size: 80,
          depth: 25,
          outline: 4,
          y: 110,
          z: 5,
          outlineColor: '#120c12',
        });
  tool.edit((d) => {
    d.layers.push(l);
  });
  patchView({ layer: l.id });
};

export function TextTab() {
  const l = usePicked();
  const full = tool.use((d) => d.layers.length >= MAX_LAYERS);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <LayerList tools />
      <Field label="加圖案">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" icon={<Smile />} disabled={full} onClick={() => addShape('icon')}>
            加圖示
          </Button>
          <Button size="sm" icon={<Image />} disabled={full} onClick={() => addShape('image')}>
            加自己的圖
          </Button>
          <Button size="sm" icon={<Square />} disabled={full} onClick={() => addShape('slab')}>
            加板子
          </Button>
        </div>
      </Field>
      {l?.kind === 'text' ? <TextFields l={l} /> : l && <ShapeFields l={l} />}
    </div>
  );
}

function TextFields({ l }: { l: LayerDoc }) {
  const layers = tool.use((d) => d.layers);
  const i = layers.findIndex((v) => v.id === l.id);
  const before = layers
    .slice(0, i)
    .filter((v) => !v.hidden)
    .at(-1);
  const native = nativeGrid(l.font);
  return (
    <>
      <Section title="字" fixed>
        <F.Text
          label="內容"
          hint="英文大小寫一樣。前後的空格也算，可以用來留空。"
          maxLength={MAX_TEXT}
          testId="layer-text"
          {...on('text')}
        />
        <F.Seg
          label="排在哪裡"
          columns={2}
          options={PLACES.map((value) => ({ value, label: PLACE_LABEL[value] }))}
          {...on('place')}
        />
        {before?.kind === 'text' && (
          <F.Switch
            label="接在上一段的右邊"
            hint="同一行用兩種材質時用。排法和彎曲跟著那一行的第一段。"
            {...on('join')}
          />
        )}
        <F.Slide label="字距" step={1} unit="%" {...num('gap')} />
        <F.Slide label="空格多寬" step={5} unit="%" {...num('space')} />
      </Section>
      <Section title="字型" fixed>
        <F.Seg
          label="英文與數字"
          options={[
            { value: 'block', label: '厚磚體' },
            { value: 'font', label: '用下面的字型' },
          ]}
          {...on('face')}
        />
        <Field
          label="中文用的字型"
          hint="會切成一格一格的方塊。像素字型照它自己的格子切，最像積木；別的字型選粗的比較好看。"
        >
          <FontPicker
            value={l.font}
            previewText={l.text || undefined}
            onChange={(f) =>
              change((v) => {
                /* 像素字型的筆畫只有一格，要加粗才像積木；別的字型本來就粗 */
                if (!!nativeGrid(f) !== !!nativeGrid(v.font)) v.bold = nativeGrid(f) ? 2 : 0;
                v.font = f;
              })
            }
          />
        </Field>
        <F.Slide
          label="切成幾格高"
          hint={
            native
              ? `這個像素字型固定是 ${native} 格。`
              : '格子少比較有方塊感，格子多筆畫多的字才看得清楚。'
          }
          disabled={!!native}
          {...num('grid')}
        />
        <F.Slide label="加粗幾格" {...num('bold')} />
      </Section>
      <GlyphEditor l={l} key={l.id} />
    </>
  );
}

/** 自己改一個字的方塊 */
function GlyphEditor({ l }: { l: LayerDoc }) {
  const chars = [...new Set(l.text)].filter((c) => c.trim());
  const [pick, setPick] = useState('');
  const char = chars.includes(pick) ? pick : (chars[0] ?? '');
  /** 這一筆是拿掉方塊還是加方塊 */
  const erase = useRef(false);
  /* 字型外框是另外讀的，讀好時預覽會重畫，這裡跟著重算 */
  const book = shown.sources?.books.get(l.id) ?? null;
  const cells = useMemo(
    () => (char ? (lettersOf(l, book).find((v) => v.char === char)?.cells ?? null) : null),
    [l, book, char],
  );
  const mine = !!l.edits[char];
  const grid = cells ?? blockLetter('O');
  const save = (g: Cells) =>
    change((v) => {
      v.edits = { ...v.edits, [char]: cellRows(g) };
    });
  /** 右邊加一欄或減一欄 */
  const widen = (by: number) => {
    if (!grid) return;
    const w = grid.w + by;
    const next = new Uint8Array(w * grid.h);
    for (let y = 0; y < grid.h; y++)
      for (let x = 0; x < Math.min(w, grid.w); x++)
        next[y * w + x] = grid.cells[y * grid.w + x] ?? 0;
    if (next.some(Boolean)) save({ w, h: grid.h, cells: next });
  };
  if (!char || !grid) return null;
  return (
    <Section
      title="改字形"
      persistKey="block-title:glyph"
      defaultOpen={false}
      description="點格子加方塊，再點一次拿掉。只改這一段裡的這個字。"
    >
      <Chips aria-label="改哪個字" items={chars} value={char} onPick={setPick} />
      <div
        className="relative mx-auto w-full overflow-hidden rounded-md border border-border-strong bg-surface-2"
        style={{
          aspectRatio: `${grid.w} / ${grid.h}`,
          maxWidth: `${Math.min(22, (grid.w / grid.h) * 20)}rem`,
        }}
      >
        <svg
          aria-hidden
          viewBox={`0 0 ${grid.w} ${grid.h}`}
          className="absolute inset-0 size-full"
          shapeRendering="crispEdges"
        >
          <path
            fill="currentColor"
            d={Array.from(grid.cells, (v, i) =>
              v ? `M${i % grid.w} ${Math.floor(i / grid.w)}h1v1h-1z` : '',
            ).join('')}
          />
          <path
            className="stroke-border-strong"
            strokeWidth={0.04}
            d={
              Array.from({ length: grid.w - 1 }, (_, x) => `M${x + 1} 0V${grid.h}`).join('') +
              Array.from({ length: grid.h - 1 }, (_, y) => `M0 ${y + 1}H${grid.w}`).join('')
            }
          />
        </svg>
        <CellPainter
          width={grid.w}
          height={grid.h}
          label={`「${char}」的方塊：點一下加或拿掉，方向鍵移動、空白鍵改`}
          testId="glyph-cells"
          onStart={(i, right) => {
            tool.gesture.begin();
            erase.current = right || !!grid.cells[i];
          }}
          onPaint={(list) => {
            const now = tool.now().layers.find((v) => v.id === l.id) ?? l;
            const g = lettersOf(now, book).find((v) => v.char === char)?.cells ?? grid;
            const next = g.cells.slice();
            for (const i of list) next[i] = erase.current ? 0 : 1;
            /* 至少留一格 */
            if (next.some(Boolean)) save({ ...g, cells: next });
          }}
          onEnd={tool.gesture.commit}
          describe={(i) =>
            `第 ${(i % grid.w) + 1} 欄第 ${Math.floor(i / grid.w) + 1} 列：${grid.cells[i] ? '有方塊' : '空的'}`
          }
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={grid.w >= EDIT_MAX} onClick={() => widen(1)}>
          右邊加一欄
        </Button>
        <Button size="sm" disabled={grid.w <= 1} onClick={() => widen(-1)}>
          右邊減一欄
        </Button>
        <Button
          size="sm"
          icon={<RotateCcw />}
          disabled={!mine}
          onClick={() =>
            change((v) => {
              const { [char]: _, ...rest } = v.edits;
              v.edits = rest;
            })
          }
        >
          還原這個字
        </Button>
      </div>
    </Section>
  );
}

function ShapeFields({ l }: { l: LayerDoc }) {
  const [set, setSet] = useState(() => iconSetOf(l.icon));
  const icons = ICON_SETS.find((s) => s.id === set)?.ids ?? [];
  return (
    <Section title="圖案" fixed>
      <F.Seg
        label="種類"
        options={SHAPES.map((value) => ({ value, label: SHAPE_LABEL[value] }))}
        {...on('shape')}
      />
      {l.shape === 'icon' && (
        <>
          <Chips
            aria-label="圖示的種類"
            items={ICON_SETS.map((s) => ({ value: s.id, label: s.label }))}
            value={set}
            onPick={setSet}
          />
          <ThumbChoice
            aria-label="圖示"
            value={l.icon}
            options={icons.map((id) => ({ value: id, label: iconName(id) }))}
            onValueChange={(id) =>
              change((v) => {
                v.icon = id;
              })
            }
            draw={drawIcon}
            thumbWidth={ICON_THUMB}
            thumbHeight={ICON_THUMB}
            minItemWidth={64}
            animate={false}
          />
        </>
      )}
      {l.shape === 'image' && (
        <>
          <Field label="圖片" hint="去背的圖最好，透明的地方不會有方塊。">
            <DocImage
              cutout
              library="motif"
              assets={assets}
              value={l.image}
              maxSide={1024}
              onChange={(image) =>
                change((v) => {
                  v.image = image;
                })
              }
            />
          </Field>
          <F.Slide label="切成幾格" {...num('res')} />
        </>
      )}
      {l.shape === 'slab' && (
        <>
          <F.Slide label="板子多寬" step={10} unit="%" {...num('slabW')} />
          <F.Slide label="板子多高" step={10} unit="%" {...num('slabH')} />
        </>
      )}
      {l.shape !== 'slab' && (
        <F.Switch label="用圖案原本的顏色" hint="關掉就用「材質」選的。" {...on('own')} />
      )}
    </Section>
  );
}
