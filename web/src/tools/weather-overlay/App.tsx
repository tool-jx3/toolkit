/** 天氣與彩光粒子：透明的循環動畫，也能疊在自己的圖上。規格：docs/refactor/specs/weather-overlay.md */
import { useDeferredValue, useMemo, useState } from 'react';
import { createAssetStore, useAssetBitmaps } from '@/core/assets';
import { Button, ExportPanel, Notice, Section, Segmented, Tabs } from '@/ui';
import { exportClipMovie } from '@/ui/clipMovie';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import {
  type PictureClip,
  PictureMotionExport,
  PictureMotionStage,
  useClipPlayback,
} from '@/ui/PictureMotion';
import type { Playback } from '@/ui/usePlayback';
import { weatherClip } from './draw';
import {
  BACKS,
  imageIds,
  isLight,
  KINDS,
  type Kind,
  LIGHTS,
  SIZES,
  setKind,
  tool,
  type WeatherDoc,
} from './model';
import { BACK_LABEL, KIND_LABEL, PALETTES, S } from './strings';

const F = createDocFields(tool);
const assets = createAssetStore(tool.id);
const files = docAssets(tool, assets, imageIds);
const MAX_SIDE = 1920;

function ParticleTab() {
  const light = tool.use((d) => isLight(d.kind));
  const pair = tool.use((d) => `${d.color} ${d.second}`);
  const kinds = {
    get: (d: WeatherDoc) => d.kind,
    set: setKind,
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="種類" persistKey="weather-overlay:kind">
        <F.Seg<Kind>
          label="彩光"
          hint="自己會發光，邊緣像稜鏡一樣分出彩虹色。"
          columns={4}
          {...kinds}
          options={LIGHTS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
        />
        <F.Seg<Kind>
          label="天氣"
          columns={4}
          {...kinds}
          options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
        />
      </Section>
      <Section title="樣子" persistKey="weather-overlay:look">
        <F.Slide label="多寡" min={10} max={250} unit="%" {...F.on('amount')} />
        <F.Slide label="大小" min={40} max={250} unit="%" {...F.on('size')} />
        <F.Slide label="快慢" min={20} max={250} unit="%" {...F.on('speed')} />
        {light ? (
          <>
            <F.Slide
              label="往哪裡飄"
              hint="0 往上、90 往右、180 往下、270 往左。"
              min={0}
              max={359}
              unit="°"
              {...F.on('angle')}
            />
            <F.Slide
              label="色散"
              hint="紅、綠、藍分得多開；0 是單純的光。"
              min={0}
              max={200}
              unit="%"
              {...F.on('chroma')}
            />
            <F.Slide
              label="景深"
              hint="太近、太遠的會模糊；0 是全部清楚。"
              min={0}
              max={100}
              unit="%"
              {...F.on('dof')}
            />
          </>
        ) : (
          <F.Slide
            label="風"
            hint="負的往左吹，正的往右吹。"
            min={-60}
            max={60}
            {...F.on('wind')}
          />
        )}
        <F.Slide label="濃淡" min={10} max={100} unit="%" {...F.on('alpha')} />
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種排法
        </Button>
      </Section>
      <Section title="顏色" persistKey="weather-overlay:color">
        {light ? (
          <div className="flex flex-wrap gap-2">
            {PALETTES.map((p) => (
              <Button
                key={p.name}
                size="sm"
                aria-pressed={pair === `${p.color} ${p.second}`}
                icon={
                  <span
                    className="block size-3.5 rounded-full border border-border"
                    style={{ background: `linear-gradient(135deg, ${p.color}, ${p.second})` }}
                  />
                }
                onClick={() =>
                  tool.edit((d) => {
                    d.color = p.color;
                    d.second = p.second;
                  })
                }
              >
                {p.name}
              </Button>
            ))}
          </div>
        ) : null}
        <F.Color label="顏色" {...F.on('color')} />
        {light ? <F.Color label="第二個顏色" {...F.on('second')} /> : null}
      </Section>
    </div>
  );
}
function FrameTab({ missing }: { missing: boolean }) {
  const size = tool.use((d) => `${d.width}x${d.height}`);
  const back = tool.use((d) => d.back);
  const image = tool.use((d) => d.image);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="底" persistKey="weather-overlay:back">
        <F.Seg
          label="底"
          hint="透明的可以疊在任何地方。"
          columns={4}
          {...F.on('back')}
          options={BACKS.map((v) => ({ value: v, label: BACK_LABEL[v] }))}
        />
        {back === 'color' ? <F.Color label="底的顏色" {...F.on('backColor')} /> : null}
        {back === 'image' ? (
          <>
            <DocImage
              assets={assets}
              value={image}
              maxSide={MAX_SIDE}
              library="photo"
              label="放一張圖"
              onChange={(v) =>
                tool.edit((d) => {
                  d.image = v;
                })
              }
            />
            {missing ? <Notice tone="warning">這張圖讀不到了，請再放一次。</Notice> : null}
            {image && size !== `${image.width}x${image.height}` ? (
              <Button
                onClick={() =>
                  tool.edit((d) => {
                    /* 太大、太小的圖照比例收進可以用的範圍 */
                    const k = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
                    const side = (v: number) => Math.max(200, Math.round(v * k));
                    d.width = side(image.width);
                    d.height = side(image.height);
                  })
                }
              >
                尺寸改成和圖一樣
              </Button>
            ) : null}
          </>
        ) : null}
      </Section>
      <Section title="畫面" persistKey="weather-overlay:frame">
        <F.Slide label="一輪幾秒" min={2} max={12} unit="秒" {...F.on('seconds')} />
        <F.Pick
          label="尺寸"
          get={(d) =>
            (SIZES as readonly string[]).includes(`${d.width}x${d.height}`)
              ? `${d.width}x${d.height}`
              : 'other'
          }
          set={(d, v) => {
            const [w, h] = v.split('x').map(Number);
            if (w && h) {
              d.width = w;
              d.height = h;
            }
          }}
          options={[
            ...SIZES.map((v) => ({ value: v as string, label: v.replace('x', ' × ') })),
            ...((SIZES as readonly string[]).includes(size)
              ? []
              : [{ value: 'other', label: '自訂' }]),
          ]}
        />
        <F.Num label="寬" min={200} max={1920} unit="px" {...F.on('width')} />
        <F.Num label="高" min={200} max={1920} unit="px" {...F.on('height')} />
      </Section>
    </div>
  );
}
type Output = 'motion' | 'movie';
function ExportTab({
  clip,
  name,
  playback,
  image,
}: {
  clip: PictureClip;
  name: string;
  playback: Playback;
  image: ImageBitmap | null;
}) {
  const back = tool.use((d) => d.back);
  /* 選了自己的圖但還沒放：和透明一樣 */
  const clear = back === 'none' || (back === 'image' && !image);
  const glowing = tool.use((d) => isLight(d.kind));
  const [kind, setOutput] = useState<Output>('motion');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented
        aria-label="存成什麼"
        fullWidth
        value={kind}
        onValueChange={setOutput}
        options={[
          { value: 'motion', label: '動圖' },
          { value: 'movie', label: '影片' },
        ]}
      />
      {kind === 'motion' ? (
        <PictureMotionExport
          clip={clip}
          name={name}
          playback={playback}
          format="webp"
          /* 柔光很多，無損的 WebP 會大到近三倍；APNG 減到 256 色更小 */
          webpQuality={glowing ? 0.86 : undefined}
          colorOptions={glowing ? [0, 256] : undefined}
          sequence={clear}
        />
      ) : (
        <ExportPanel
          title="影片"
          formats={[
            {
              id: 'mp4',
              label: 'MP4',
              description: clear
                ? '黑底。剪輯軟體把混合模式設成「濾色」，黑色就會消失。'
                : '連底一起存，哪裡都能放。',
              animated: true,
            },
            {
              id: 'webm',
              label: 'WebM',
              description: clear ? '背景透明，OBS 與部分剪輯軟體可以直接疊。' : '連底一起存。',
              animated: true,
            },
          ]}
          defaultSettings={{ format: 'mp4', fps: 30, scale: 1 }}
          fpsOptions={[24, 30, 60]}
          scaleOptions={[0.5, 1, 1.5]}
          baseSize={{ width: clip.width, height: clip.height }}
          resetKey={clip}
          onExport={(s, ctx) =>
            exportClipMovie(
              /* MP4 沒有透明：墊黑底 */
              s.format === 'mp4' && clear
                ? weatherClip({ ...tool.now(), back: 'black' }, image)
                : clip,
              null,
              { format: s.format, fps: s.fps, scale: s.scale, name, fallback: S.name },
              ctx,
            )
          }
        />
      )}
    </div>
  );
}

export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps, missing } = useAssetBitmaps(assets, imageIds(d));
  const image = (d.image && bitmaps.get(d.image.id)) || null;
  const clip = useMemo(() => weatherClip(d, image), [d, image]);
  const playback = useClipPlayback(clip);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="kind"
          items={[
            { value: 'kind', label: '粒子', content: <ParticleTab /> },
            {
              value: 'frame',
              label: '畫面',
              content: <FrameTab missing={missing.length > 0} />,
            },
            {
              value: 'output',
              label: '匯出',
              content: (
                <ExportTab
                  clip={clip}
                  name={`${S.name}-${KIND_LABEL[d.kind]}`}
                  playback={playback}
                  image={image}
                />
              ),
            },
          ]}
        />
      }
      preview={
        /* 疊在畫面上的透明動畫：背景鋪滿，預設用深色才看得清楚 */
        <PictureMotionStage
          clip={clip}
          playback={playback}
          label={`${S.name}：${KIND_LABEL[d.kind]}`}
          testId="weather-canvas"
          surface="plain"
          defaultBackground={{ kind: 'dark' }}
        />
      }
    />
  );
}
