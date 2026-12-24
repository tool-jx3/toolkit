/** 局部動態圖：圈出插圖裡的幾個地方讓它們動，其他地方不變，存成接得起來的動圖。規格：docs/refactor/specs/cinemagraph.md */
import { Eye, ImageIcon } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { formatHex } from '@/core/color';
import {
  Button,
  ExportPanel,
  type ExportSettings,
  Notice,
  Section,
  Tabs,
  useWebpSupport,
} from '@/ui';
import { ThumbButton } from '@/ui/ChibiFields';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { pickedIndex } from '@/ui/PickList';
import { type PictureClip, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { Segmented } from '@/ui/Segmented';
import { ctxOf, sheet } from './area';
import { Engine, type Media } from './engine';
import { exportCine } from './exporting';
import { useFilms } from './films';
import { KIND } from './kinds';
import { assets, fileIds, imageIds, MAX_SIDE, sampleDoc, tool } from './model';
import { Overlay } from './Overlay';
import { SpotPanel } from './SpotPanel';
import { sampleArt } from './sampleArt';
import { SAMPLE_H, SAMPLE_IDS, SAMPLE_W, SAMPLES, type SampleId } from './samplePlans';
import { MODE_HINT, MODE_LABEL, MODES, type Mode, S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, fileIds);
type Tab = 'image' | 'spots' | 'output';

const drawSample = Object.fromEntries(
  SAMPLE_IDS.map((id) => [
    id,
    (ctx: CanvasRenderingContext2D) => {
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(sampleArt(id), 0, 0, ctx.canvas.width, ctx.canvas.height);
    },
  ]),
) as Record<SampleId, (ctx: CanvasRenderingContext2D) => void>;

function ImageTab({ toSpots }: { toSpots: () => void }) {
  const image = tool.use((d) => d.image);
  const sample = tool.use((d) => d.sample);
  const count = tool.use((d) => d.spots.length);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="你的圖" persistKey="cinemagraph:image">
        <DocImage
          assets={assets}
          value={image}
          maxSide={MAX_SIDE}
          label="拖放或貼上插圖、照片"
          library="photo"
          onChange={(v) =>
            tool.edit((d) => {
              if (!v) Object.assign(d, sampleDoc(d.sample), { seconds: d.seconds });
              else {
                /* 從範例換成自己的圖：範例圈的地方對不上，清掉 */
                if (!d.image) d.spots = [];
                d.image = v;
              }
            })
          }
        />
        {image && !count ? (
          <Notice
            action={
              <Button size="sm" onClick={toSpots}>
                會動的地方
              </Button>
            }
          >
            圖放好了，接著選哪裡要動。
          </Notice>
        ) : null}
        {!image ? (
          <p className="m-0 text-sm text-muted">放自己的圖之後，範例的動作會清掉。</p>
        ) : null}
      </Section>
      <Section title="長度" persistKey="cinemagraph:seconds">
        <F.Slide
          label="一圈幾秒"
          hint="播完從頭開始，中間接得起來。越長檔案越大。"
          min={1}
          max={20}
          step={0.5}
          unit="秒"
          {...F.on('seconds')}
        />
      </Section>
      <Section
        title="範例"
        description="換成範例會換掉現在的圖和動作，可以按復原。"
        persistKey="cinemagraph:samples"
      >
        <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0">
          {SAMPLE_IDS.map((id) => (
            <li key={id} className="min-w-0">
              <ThumbButton
                label={SAMPLES[id].name}
                draw={drawSample[id]}
                width={SAMPLE_W / 4}
                height={SAMPLE_H / 4}
                pressed={!image && sample === id}
                onClick={() => tool.replace(sampleDoc(id))}
              />
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

const NO_WEBP = '這個瀏覽器不支援輸出 WebP。';
function OutputTab({
  size,
  time,
}: {
  size: { width: number; height: number };
  time: () => number;
}) {
  const d = tool.use((v) => v);
  const webp = useWebpSupport();
  const [set, setSet] = useState<ExportSettings>(() => ({
    format: webp ? 'webp' : 'gif',
    fps: 15,
    plays: 0,
    scale: Math.max(size.width, size.height) > 1400 ? 0.5 : 1,
    quantize: false,
  }));
  const formats = useMemo(
    () => [
      {
        id: 'webp',
        label: 'WebP',
        description: '檔案小、顏色完整；CCFOLIA 可以用。',
        animated: true,
        supportsLoop: true,
        disabled: !webp,
        disabledReason: webp ? undefined : NO_WEBP,
      },
      {
        id: 'gif',
        label: 'GIF',
        description: '哪裡都能貼；最多 256 色，漸層會有顆粒。',
        animated: true,
        supportsLoop: true,
      },
      {
        id: 'mp4',
        label: 'MP4',
        description: '影片，貼到 X、放進 OBS 都可以；沒有聲音，不能透明。',
        animated: true,
      },
      {
        id: 'apng',
        label: 'APNG',
        description: '最清楚，檔案最大。',
        animated: true,
        supportsLoop: true,
      },
      { id: 'png', label: 'PNG', description: '現在停住的這一格，不會動。' },
    ],
    [webp],
  );
  return (
    <ExportPanel
      formats={formats}
      settings={set}
      onSettingsChange={setSet}
      baseSize={size}
      fpsOptions={[10, 12, 15, 20, 24, 30]}
      scaleOptions={[0.25, 0.5, 0.75, 1]}
      resetKey={d}
      headerShortcut
      onExport={(s, ctx) => exportCine(tool.now(), time(), s, ctx)}
    />
  );
}

export function App() {
  const d = tool.use((v) => v);
  useAssetCleanup(tool, assets, fileIds);
  const { bitmaps, missing } = useAssetBitmaps(
    assets,
    imageIds(d).filter((v): v is string => !!v),
  );
  const { films, busy, error } = useFilms(d);
  const [tab, setTab] = useState<Tab>('image');
  const [picked, setPicked] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('adjust');
  const [into, setInto] = useState<'pick' | 'color'>('pick');
  const [brush, setBrush] = useState(4);
  const [range, setRange] = useState(false);
  const [raw, setRaw] = useState(false);

  const image = d.image ? (bitmaps.get(d.image.id) ?? null) : sampleArt(d.sample);
  const engine = useMemo(() => (image ? new Engine(image) : null), [image]);
  const media = useMemo<Media>(() => ({ pictures: bitmaps, films }), [bitmaps, films]);
  const size = useMemo(
    () => ({
      width: engine?.image.width ?? d.image?.width ?? SAMPLE_W,
      height: engine?.image.height ?? d.image?.height ?? SAMPLE_H,
    }),
    [engine, d.image],
  );
  const clip = useMemo<PictureClip>(
    () => ({
      ...size,
      duration: d.seconds,
      loop: true,
      heavy: true,
      frame: () => ({ ...size, items: [] }),
      render(ctx, t) {
        const { width: w, height: h } = ctx.canvas;
        if (raw) engine?.still(ctx, w, h);
        else engine?.draw(ctx, d, media, t, w, h);
      },
    }),
    [engine, d, media, size, raw],
  );
  const playback = useClipPlayback(clip);

  const spot = d.spots[pickedIndex(d.spots, picked)] ?? null;
  const select = useCallback((id: string) => {
    setPicked(id);
    setMode('adjust');
  }, []);
  const editing = tab === 'spots' && !!spot;
  const shaped = !!spot && KIND[spot.kind].area === 'shape';
  /** 圖上那一點的顏色（取 5 × 5 的平均） */
  const colorAt = (x: number, y: number): string => {
    const c = sheet(1, 1);
    const g = ctxOf(c, true);
    if (image)
      g.drawImage(
        image,
        Math.max(0, x * image.width - 2),
        Math.max(0, y * image.height - 2),
        5,
        5,
        0,
        0,
        1,
        1,
      );
    const p = g.getImageData(0, 0, 1, 1).data;
    return formatHex({ r: p[0]!, g: p[1]!, b: p[2]!, a: 1 });
  };

  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      pictureFonts={false}
      {...files}
      settings={
        <Tabs<Tab>
          aria-label="設定分類"
          value={tab}
          onValueChange={(v) => {
            setTab(v);
            setMode('adjust');
          }}
          items={[
            {
              value: 'image',
              label: '圖片',
              content: <ImageTab toSpots={() => setTab('spots')} />,
            },
            {
              value: 'spots',
              label: '會動的地方',
              content: (
                <SpotPanel
                  spot={spot}
                  select={select}
                  mode={mode}
                  setMode={setMode}
                  brush={brush}
                  setBrush={setBrush}
                  busy={busy}
                  error={error}
                  pickColor={(to) => {
                    setInto(to);
                    setMode(mode === 'color' && into === to ? 'adjust' : 'color');
                  }}
                />
              ),
            },
            {
              value: 'output',
              label: '匯出',
              content: <OutputTab size={size} time={() => playback.clock.time} />,
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {editing ? (
              <>
                <Segmented
                  aria-label="在圖上做什麼"
                  value={mode === 'color' ? 'adjust' : mode}
                  onValueChange={(m) => setMode(m)}
                  options={MODES.filter((m) => m !== 'lasso' || shaped).map((value) => ({
                    value,
                    label: MODE_LABEL[value],
                  }))}
                />
                <Button size="sm" icon={<Eye />} pressed={range} onClick={() => setRange(!range)}>
                  顯示範圍
                </Button>
              </>
            ) : null}
            <Button size="sm" icon={<ImageIcon />} pressed={raw} onClick={() => setRaw(!raw)}>
              看原圖
            </Button>
          </div>
          {editing ? (
            <p className="m-0 text-sm text-muted" data-testid="cine-hint">
              {MODE_HINT[mode]}
            </p>
          ) : null}
          <PictureMotionStage
            clip={clip}
            label="局部動態圖的預覽"
            testId="cine-canvas"
            playback={playback}
            backgrounds={[]}
          >
            {editing && engine ? (
              <Overlay
                engine={engine}
                spots={d.spots}
                spot={spot}
                mode={mode}
                brush={brush}
                showMask={range}
                onMode={setMode}
                onSelect={select}
                onColor={(x, y) => {
                  const hex = colorAt(x, y);
                  tool.edit((v) => {
                    const s = v.spots.find((q) => q.id === spot?.id);
                    if (!s) return;
                    if (into === 'pick') s.pickColor = hex;
                    else s.color = hex;
                  });
                  setMode('adjust');
                }}
              />
            ) : null}
          </PictureMotionStage>
          {missing.length ? (
            <Notice tone="danger">有圖片讀不到（瀏覽器的資料可能已經清掉），請重新放。</Notice>
          ) : null}
        </div>
      }
    />
  );
}
