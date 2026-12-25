/** 設定的前三個分頁：範本、立繪、分色 */
import { Dices, FlipHorizontal2, Shuffle } from 'lucide-react';
import { useCallback, useMemo } from 'react';
import { peekArt, useArts } from '@/core/artlib/sources';
import { imageSize } from '@/core/image';
import { drawPicture } from '@/core/vector';
import { Button, Field, Section, ThumbChoice } from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { frameShot, pickPreset, setImage, setSample } from './actions';
import { FIGURE_H, FIGURE_W, type FigureId, figurePicture } from './figure';
import {
  assets,
  MAX_SIDE,
  MIN_SIDE,
  resize,
  SAMPLES,
  type SampleId,
  SHOTS,
  type ShotId,
  SIZE_IDS,
  SIZES,
  type SpotDoc,
  STATUES,
} from './model';
import { INK_KEYS, INK_LABEL, type Inks, PALETTES, paletteOf } from './palettes';
import { PATTERN_IDS, PATTERNS, type PatternId, TILE, tileShapes } from './patterns';
import { PRESETS, shuffle, tool } from './presets';
import { FADE_STYLES, FADES, FILLS } from './tone';
import type { Canvas } from './toner';

const F = createDocFields(tool);
const opts = <V extends string>(m: Record<V, string>) =>
  (Object.keys(m) as V[]).map((value) => ({ value, label: m[value] }));
const reseed = (d: SpotDoc) => {
  d.seed = (d.seed % 99999) + 1;
};

const PRESET_OPTIONS = PRESETS.map((p) => ({ value: p.id, label: p.name }));
const PALETTE_OPTIONS = PALETTES.map(([name]) => ({ value: name, label: name }));
const inksOf = (name: string): Inks | undefined => PALETTES.find(([n]) => n === name)?.[1];
/** 斜斜的五段：深、主、中、淡、留白，右下角兩點點綴 */
function drawPalette(ctx: CanvasRenderingContext2D, name: string) {
  const c = inksOf(name);
  if (!c) return;
  const { width: w, height: h } = ctx.canvas;
  ctx.fillStyle = c.paper;
  ctx.fillRect(0, 0, w, h);
  const cut = [0.24, 0.52, 0.68, 0.8];
  for (let i = 3; i >= 0; i--) {
    ctx.fillStyle = c[INK_KEYS[i]!];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * (cut[i]! + 0.1), 0);
    ctx.lineTo(w * (cut[i]! - 0.1), h);
    ctx.lineTo(0, h);
    ctx.fill();
  }
  for (const [k, x] of [
    ['gold', 0.8],
    ['hot', 0.92],
  ] as const) {
    ctx.fillStyle = c[k];
    ctx.fillRect(w * x - h * 0.07, h * 0.72, h * 0.14, h * 0.14);
  }
}

export function PresetTab({
  thumbs,
}: {
  thumbs: { get: (id: string) => Canvas | undefined; done: number };
}) {
  const custom = tool.use((d) => d.size === 'custom');
  const palette = tool.use((d) => paletteOf(d.inks));
  const { get, done } = thumbs;
  // biome-ignore lint/correctness/useExhaustiveDependencies: done 變了＝又好了一張小圖，要重畫
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: string) => {
      const { width: w, height: h } = ctx.canvas;
      const c = get(id);
      if (c) {
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(c, 0, 0, w, h);
        return;
      }
      const p = PRESETS.find((v) => v.id === id);
      const inks = p && inksOf(p.palette);
      if (!inks) return;
      ctx.fillStyle = inks.paper;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = inks.pale;
      ctx.fillRect(0, h * 0.3, w, h * 0.4);
    },
    [get, done],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="範本" persistKey="spot-color:preset">
        <ThumbChoice
          aria-label="範本"
          options={PRESET_OPTIONS}
          value=""
          onValueChange={(id) => void pickPreset(id)}
          draw={draw}
          thumbWidth={204}
          thumbHeight={289}
          minItemWidth={92}
        />
        <Button icon={<Dices />} data-testid="spot-shuffle" onClick={() => tool.edit(shuffle)}>
          隨機擺一套
        </Button>
      </Section>
      <Section title="配色" persistKey="spot-color:palette">
        <ThumbChoice
          aria-label="現成的配色"
          options={PALETTE_OPTIONS}
          value={palette}
          onValueChange={(name) =>
            tool.edit((d) => {
              const c = inksOf(name);
              if (c) d.inks = { ...c };
            })
          }
          draw={drawPalette}
          thumbWidth={184}
          thumbHeight={92}
          minItemWidth={84}
        />
      </Section>
      <Section title="自己調顏色" persistKey="spot-color:inks" defaultOpen={false}>
        {INK_KEYS.map((k) => (
          <F.Color
            key={k}
            label={INK_LABEL[k]}
            get={(d) => d.inks[k]}
            set={(d, v) => {
              d.inks[k] = v;
            }}
          />
        ))}
      </Section>
      <Section title="尺寸" persistKey="spot-color:size">
        <F.Pick<SpotDoc['size']>
          label="圖片尺寸"
          hint="換尺寸時裝飾不會被拉扁。"
          get={(d) => d.size}
          set={(d, v) =>
            resize(d, (q) => {
              if (v === 'custom' && q.size !== 'custom')
                [q.width, q.height] = [SIZES[q.size][1], SIZES[q.size][2]];
              q.size = v;
            })
          }
          options={[
            ...SIZE_IDS.map((value) => ({
              value,
              label: `${SIZES[value][0]}（${SIZES[value][1]} × ${SIZES[value][2]}）`,
            })),
            { value: 'custom' as const, label: '自訂' },
          ]}
        />
        {custom
          ? (['width', 'height'] as const).map((k) => (
              <F.Num
                key={k}
                label={k === 'width' ? '寬' : '高'}
                min={MIN_SIDE}
                max={MAX_SIDE}
                unit="px"
                get={(d) => d[k]}
                set={(d, v) =>
                  resize(d, (q) => {
                    q[k] = v;
                  })
                }
              />
            ))
          : null}
        <F.Text label="檔名" maxLength={40} testId="spot-name" {...F.on('name')} />
      </Section>
    </div>
  );
}

const SAMPLE_OPTIONS = SAMPLES.map((s) => ({ value: s.id, label: s.name }));
export function FigureTab({ hasImage }: { hasImage: boolean }) {
  const image = tool.use((d) => d.image);
  const sample = tool.use((d) => d.sample);
  const solo = tool.use((d) => d.solo);
  const arts = useArts(STATUES);
  const { tick } = arts;
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick 變了＝館藏圖讀好一張，要重畫
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: SampleId) => {
      const { width: w, height: h } = ctx.canvas;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      if (!id.startsWith('art:')) {
        drawPicture(
          ctx,
          { ...figurePicture(id as FigureId), background: '#ffffff' },
          Math.min(w / FIGURE_W, h / FIGURE_H),
        );
        return;
      }
      const img = peekArt(id.slice(4));
      if (!img) return;
      const s = imageSize(img);
      const k = Math.min(w / s.width, h / s.height) * 0.94;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        img as CanvasImageSource,
        (w - s.width * k) / 2,
        (h - s.height * k) / 2,
        s.width * k,
        s.height * k,
      );
    },
    [tick],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="放上圖片" persistKey="spot-color:image">
        <DocImage
          cutout
          assets={assets}
          value={image}
          maxSide={3000}
          library="item"
          label="拖放或貼上立繪、照片"
          onChange={(v) => void setImage(v)}
        />
        {image ? (
          <F.Switch
            label="去掉單色背景"
            hint="還沒去背、背景是一個顏色的圖才需要。"
            {...F.on('cut')}
          />
        ) : null}
      </Section>
      <Section title="位置" persistKey="spot-color:place">
        <Field label="取景">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(SHOTS) as ShotId[]).map((s) => (
              <Button key={s} size="sm" disabled={solo} onClick={() => void frameShot(s)}>
                {SHOTS[s]}
              </Button>
            ))}
          </div>
        </Field>
        <F.Slide
          label="大小"
          min={50}
          max={5000}
          step={10}
          unit="px"
          disabled={solo}
          get={(d) => Math.round(d.place.w)}
          set={(d, v) => {
            d.place.w = v;
          }}
        />
        <Button
          icon={<FlipHorizontal2 />}
          disabled={solo}
          onClick={() =>
            tool.edit((d) => {
              d.place.flip = !d.place.flip;
            })
          }
        >
          左右翻
        </Button>
        <F.Switch label="不要畫立繪" hint="只留下裝飾，可以當背景或疊圖。" {...F.on('solo')} />
      </Section>
      {hasImage ? null : (
        <Section
          title="先用內建的人試"
          persistKey="spot-color:sample"
          description="前六位是本站畫的，後面是公有領域的雕像。成品可以自由使用。"
        >
          <ThumbChoice<SampleId>
            aria-label="內建的人"
            options={SAMPLE_OPTIONS}
            value={sample}
            onValueChange={(v) => void setSample(v)}
            draw={draw}
            thumbWidth={180}
            thumbHeight={234}
            minItemWidth={84}
          />
        </Section>
      )}
    </div>
  );
}

const PATTERN_OPTIONS = PATTERN_IDS.map((value) => ({ value, label: PATTERNS[value] }));
function PatternPick() {
  const value = tool.use((d) => d.pattern);
  const main = tool.use((d) => d.inks.main);
  const draw = useMemo(
    () => (ctx: CanvasRenderingContext2D, id: PatternId) =>
      drawPicture(
        ctx,
        {
          width: TILE,
          height: TILE,
          background: main,
          items: id === 'none' ? [] : tileShapes(id),
        },
        ctx.canvas.width / TILE,
      ),
    [main],
  );
  return (
    <Field label="花紋">
      <ThumbChoice<PatternId>
        aria-label="花紋"
        options={PATTERN_OPTIONS}
        value={value}
        onValueChange={(v) =>
          tool.edit((d) => {
            d.pattern = v;
          })
        }
        draw={draw}
        thumbWidth={116}
        thumbHeight={116}
        minItemWidth={62}
      />
    </Field>
  );
}
export function ToneTab() {
  const pattern = tool.use((d) => d.pattern);
  const fade = tool.use((d) => d.fade);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="顏色怎麼分" persistKey="spot-color:split">
        <F.Slide
          label="留白"
          hint="越多，亮的地方越快變成紙的顏色。"
          min={0}
          max={100}
          unit="%"
          {...F.on('white')}
        />
        <F.Slide label="深色" min={0} max={100} unit="%" {...F.on('dark')} />
        <F.Slide
          label="色塊的大小"
          hint="越大越像剪影，越小越留得住細節。"
          min={0}
          max={100}
          unit="%"
          {...F.on('flat')}
        />
        <F.Slide label="筆觸" min={0} max={100} unit="%" {...F.on('stroke')} />
        <F.Slide label="顆粒" min={0} max={100} unit="%" {...F.on('grain')} />
      </Section>
      <Section title="線條" persistKey="spot-color:line">
        <F.Slide label="線的多少" min={0} max={100} unit="%" {...F.on('line')} />
        <F.Slide label="線的粗細" min={50} max={300} step={5} unit="%" {...F.on('lineWidth')} />
        <F.Slide label="斷線" min={0} max={100} unit="%" {...F.on('broken')} />
      </Section>
      <Section title="點綴色" persistKey="spot-color:accent">
        <F.Slide
          label="鮮豔的地方變成點綴一"
          hint="原圖裡很鮮豔的紅、橘、黃，例如眼睛、髮飾。"
          min={0}
          max={100}
          unit="%"
          {...F.on('warm')}
        />
        <F.Slide label="一部分線條換成點綴二" min={0} max={100} unit="%" {...F.on('hot')} />
      </Section>
      <Section title="圖案填色" persistKey="spot-color:pattern">
        <PatternPick />
        {pattern === 'none' ? null : (
          <>
            <F.Seg label="填在哪裡" columns={2} options={opts(FILLS)} {...F.on('fill')} />
            <F.Slide label="明顯" min={0} max={100} unit="%" {...F.on('patternAmount')} />
            <F.Slide label="大小" min={30} max={300} step={5} unit="%" {...F.on('patternSize')} />
            <F.Slide label="換成點綴一" min={0} max={100} unit="%" {...F.on('gild')} />
          </>
        )}
      </Section>
      <Section title="邊緣消失" persistKey="spot-color:fade">
        <F.Pick label="從哪一邊" options={opts(FADES)} {...F.on('fade')} />
        {fade === 'none' ? null : (
          <>
            <F.Seg label="怎麼消失" options={opts(FADE_STYLES)} {...F.on('fadeStyle')} />
            <F.Slide label="多少" min={0} max={100} unit="%" {...F.on('fadeAmount')} />
          </>
        )}
        <Button icon={<Shuffle />} onClick={() => tool.edit(reseed)}>
          換一種筆觸
        </Button>
      </Section>
    </div>
  );
}
