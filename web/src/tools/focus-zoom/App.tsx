/** 集中線放大動畫：一張圖咚、咚、咚地拉近，加上集中線與字，存成動圖或影片。規格：docs/refactor/specs/focus-zoom.md */
import { Crosshair, Play } from 'lucide-react';
import { type KeyboardEvent, type PointerEvent, useDeferredValue, useMemo, useState } from 'react';
import { createAssetStore, useAssetBitmaps } from '@/core/assets';
import { createAudioPlayer, wavBlob } from '@/core/audio';
import type { SampleSpec } from '@/core/figure/sample';
import {
  Button,
  ExportPanel,
  Field,
  FieldRow,
  FontPicker,
  LoopThumb,
  Notice,
  Section,
  Segmented,
  Tabs,
  TemplateGallery,
  TextArea,
  ThumbChoice,
  useToast,
} from '@/ui';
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
import { usePictureFonts } from '@/ui/usePictureFonts';
import type { Playback } from '@/ui/usePlayback';
import { useSamplePerson } from '@/ui/useSamplePerson';
import {
  finalView,
  focusClip,
  paintAim,
  paintFrame,
  paintLines,
  repeated,
  type Source,
  stillAt,
} from './draw';
import {
  BACKS,
  ENDS,
  FLASHES,
  type FocusZoomDoc,
  frameSize,
  GROWS,
  imageIds,
  initialDoc,
  LINES,
  type LineKind,
  MAX_HITS,
  MAX_TEXT,
  MOVES,
  RATIOS,
  REDRAWS,
  SNAPS,
  SOUNDS,
  SPOTS,
  tool,
  WHENS,
} from './model';
import { planOf } from './motion';
import { applyPreset, PRESETS } from './presets';
import { hitTrack, repeatHits } from './sound';
import * as L from './strings';

const { S } = L;
const F = createDocFields(tool);
const assets = createAssetStore(tool.id);
const files = docAssets(tool, assets, imageIds);
const audio = createAudioPlayer();
/** 還沒放圖時的人 */
const SAMPLE: SampleSpec = {
  person: '宅邸的女僕',
  view: 'bust',
  height: 1080,
  ratio: 1,
  look: { eyeL: 'wide', eyeR: 'wide', brow: 'raised', mouth: 'open' },
};
const options = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
/** 介面寫秒，存的是 1/100 秒 */
const seconds = (k: 'lead' | 'gap' | 'slow' | 'hold') => ({
  get: (d: FocusZoomDoc) => d[k] / 100,
  set: (d: FocusZoomDoc, v: number) => {
    d[k] = Math.round(v * 100);
  },
});
type View = 'play' | 'aim';

/* ---------- 圖片 ---------- */
const THUMB = { width: 192, height: 108 };
function Presets({ image }: { image: Source | null }) {
  const d = useDeferredValue(tool.use((v) => v));
  const templates = useMemo(
    () =>
      PRESETS.map((p) => {
        const doc = structuredClone(d);
        applyPreset(doc, p);
        const scene = { d: doc, image, w: THUMB.width, h: THUMB.height };
        const { duration } = planOf(doc);
        return {
          id: p.id,
          name: p.name,
          data: p,
          thumbnail: ({ playing }: { playing: boolean }) => (
            <LoopThumb
              {...THUMB}
              draw={(ctx, u) => paintFrame(ctx, scene, u * duration)}
              playing={playing}
              stillTime={stillAt(doc)}
              period={duration}
            />
          ),
        };
      }),
    [d, image],
  );
  return (
    <TemplateGallery
      size="sm"
      confirm={false}
      templates={templates}
      onApply={(t) => tool.edit((v) => applyPreset(v, t.data))}
    />
  );
}
function PictureTab({
  image,
  missing,
  onAim,
}: {
  image: Source | null;
  missing: boolean;
  onAim: () => void;
}) {
  const value = tool.use((d) => d.image);
  const back = tool.use((d) => d.back);
  const ratio = tool.use((d) => d.ratio);
  const moved = tool.use((d) => d.shiftX !== 0 || d.shiftY !== 0 || d.scale !== 100);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="圖" persistKey="focus-zoom:image">
        <DocImage
          assets={assets}
          value={value}
          maxSide={2048}
          library="photo"
          label="放一張圖"
          onChange={(v) => {
            tool.edit((d) => {
              d.image = v;
              /* 還對著示範的人的臉：先移到人像的臉常在的高度 */
              const { aimX, aimY } = initialDoc();
              if (v && d.aimX === aimX && d.aimY === aimY) d.aimY = 40;
            });
            if (v) onAim();
          }}
        />
        {missing ? <Notice tone="warning">這張圖讀不到了，請再放一次。</Notice> : null}
        <Button icon={<Crosshair />} onClick={onAim}>
          選要放大的地方
        </Button>
      </Section>
      <Section
        title="現成的效果"
        description="換整套動作、線和字的樣子，不動你的圖。"
        persistKey="focus-zoom:presets"
      >
        <Presets image={image} />
      </Section>
      <Section title="畫面" persistKey="focus-zoom:frame">
        <F.Seg
          label="形狀"
          columns={3}
          {...F.on('ratio')}
          options={options(RATIOS, L.RATIO_LABEL)}
        />
        <F.Num label="長邊" min={240} max={1920} unit="px" {...F.on('long')} />
        {ratio !== 'image' ? (
          <F.Seg
            label="圖怎麼放"
            {...F.on('fit')}
            options={[
              { value: 'cover', label: '填滿畫面' },
              { value: 'contain', label: '整張放進來' },
            ]}
          />
        ) : null}
        <F.Slide label="圖的大小" min={30} max={300} unit="%" {...F.on('scale')} />
        <FieldRow columns={2}>
          <F.Num label="左右移" min={-100} max={100} unit="%" {...F.on('shiftX')} />
          <F.Num label="上下移" min={-100} max={100} unit="%" {...F.on('shiftY')} />
        </FieldRow>
        {moved ? (
          <Button
            onClick={() =>
              tool.edit((d) => {
                d.scale = 100;
                d.shiftX = 0;
                d.shiftY = 0;
              })
            }
          >
            放回原位
          </Button>
        ) : null}
      </Section>
      <Section title="底" persistKey="focus-zoom:back">
        <F.Seg
          label="底"
          hint="去背的圖、沒填滿畫面的圖才看得到。"
          {...F.on('back')}
          options={options(BACKS, L.BACK_LABEL)}
        />
        {back !== 'clear' ? (
          <F.Color label={back === 'glow' ? '中間的顏色' : '底的顏色'} {...F.on('backColor')} />
        ) : null}
        {back === 'glow' ? <F.Color label="外圈的顏色" {...F.on('backEdge')} /> : null}
      </Section>
    </div>
  );
}

/* ---------- 拉近 ---------- */
function MoveTab({ onAim }: { onAim: () => void }) {
  const move = tool.use((d) => d.move);
  const hits = tool.use((d) => d.hits);
  const tilt = tool.use((d) => d.tilt);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="怎麼拉近" persistKey="focus-zoom:move">
        <F.Seg label="拉近的方式" {...F.on('move')} options={options(MOVES, L.MOVE_LABEL)} />
        {move === 'hits' ? (
          <F.Slide label="咚幾下" min={1} max={MAX_HITS} unit="下" {...F.on('hits')} />
        ) : null}
        {move !== 'still' ? (
          <F.Slide label="最後放大到" min={110} max={800} step={5} unit="%" {...F.on('zoom')} />
        ) : null}
        {move === 'hits' ? (
          <>
            {hits > 1 ? (
              <F.Seg
                label="每一下拉近多少"
                {...F.on('grow')}
                options={options(GROWS, L.GROW_LABEL)}
              />
            ) : null}
            <F.Seg label="動作" {...F.on('snap')} options={options(SNAPS, L.SNAP_LABEL)} />
          </>
        ) : null}
        <Button icon={<Crosshair />} onClick={onAim}>
          選要放大的地方
        </Button>
      </Section>
      <Section title="時間" persistKey="focus-zoom:time">
        {move !== 'still' ? (
          <F.Slide
            label="拉近之前先停"
            min={0}
            max={2}
            step={0.05}
            unit="秒"
            {...seconds('lead')}
          />
        ) : null}
        {move === 'hits' && hits > 1 ? (
          <F.Slide label="每一下隔" min={0.1} max={2} step={0.02} unit="秒" {...seconds('gap')} />
        ) : null}
        {move === 'slow' ? (
          <F.Slide label="拉近花" min={0.5} max={8} step={0.1} unit="秒" {...seconds('slow')} />
        ) : null}
        <F.Slide
          label={move === 'still' ? '一輪幾秒' : '最後停多久'}
          min={0.2}
          max={5}
          step={0.1}
          unit="秒"
          {...seconds('hold')}
        />
        {move !== 'still' ? (
          <F.Seg label="接回開頭" {...F.on('end')} options={options(ENDS, L.END_LABEL)} />
        ) : null}
      </Section>
      <Section title="力道" persistKey="focus-zoom:force">
        {move !== 'still' ? (
          <F.Slide label="震動" min={0} max={300} step={5} unit="%" {...F.on('shake')} />
        ) : null}
        <F.Slide
          label="歪頭"
          hint="負的往左歪，正的往右歪。"
          min={-30}
          max={30}
          unit="°"
          {...F.on('tilt')}
        />
        {move === 'hits' && hits > 1 && tilt !== 0 ? (
          <F.Switch label="一下左、一下右" {...F.on('swing')} />
        ) : null}
        {move === 'hits' ? (
          <F.Seg
            label="打中的那一刻"
            hint="閃一格；怕閃光的人看了可能不舒服。"
            columns={4}
            {...F.on('flash')}
            options={options(FLASHES, L.FLASH_LABEL)}
          />
        ) : null}
        <F.Switch
          label={move === 'hits' ? '最後一下變黑白' : '圖變黑白'}
          hint="集中線和字照樣有顏色。"
          {...F.on('gray')}
        />
      </Section>
    </div>
  );
}

/* ---------- 集中線 ---------- */
function LineTab() {
  const line = tool.use((d) => d.line);
  const behind = tool.use((d) => d.behind);
  const image = tool.use((d) => d.image);
  const move = tool.use((d) => d.move);
  const color = tool.use((d) => d.lineColor);
  const dark = tool.use((d) => (d.back === 'clear' ? '#8d93a1' : d.backColor));
  const draw = useMemo(
    () => (ctx: CanvasRenderingContext2D, kind: LineKind, u: number) => {
      const [w, h] = [THUMB.width, THUMB.height];
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, w, h);
      const spec = { kind, w, h, x: w / 2, y: h / 2, amount: 0.6, width: 1.3, hole: 0.7 };
      paintLines(ctx, { ...spec, seed: Math.floor(u * 6) }, color, 1);
    },
    [color, dark],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="線的樣子" persistKey="focus-zoom:line">
        <ThumbChoice<LineKind>
          aria-label="線的樣子"
          value={line}
          onValueChange={(v) =>
            tool.edit((d) => {
              d.line = v;
            })
          }
          options={options(LINES, L.LINE_LABEL)}
          draw={draw}
          thumbWidth={THUMB.width}
          thumbHeight={THUMB.height}
          frames={6}
          fps={12}
        />
        {line !== 'none' ? (
          <>
            <F.Color label="線的顏色" {...F.on('lineColor')} />
            <F.Slide label="多少" min={20} max={250} step={5} unit="%" {...F.on('amount')} />
            <F.Slide label="粗細" min={30} max={300} step={5} unit="%" {...F.on('width')} />
            <F.Slide
              label="中間留多大"
              hint="越小，線越靠近臉。"
              min={20}
              max={160}
              unit="%"
              {...F.on('hole')}
            />
            <F.Slide label="濃淡" min={10} max={100} unit="%" {...F.on('alpha')} />
          </>
        ) : null}
      </Section>
      {line !== 'none' ? (
        <Section title="線怎麼動" persistKey="focus-zoom:line-move">
          <F.Seg
            label="閃動"
            columns={4}
            {...F.on('redraw')}
            options={options(REDRAWS, L.REDRAW_LABEL)}
          />
          {move !== 'still' ? (
            <F.Switch
              label="還沒拉近就有線"
              hint="不打開的話，第一下的時候線才出現。"
              {...F.on('early')}
            />
          ) : null}
          <F.Switch label="線畫在圖的後面" hint="去背的圖才看得到線。" {...F.on('behind')} />
          {behind && image && /\.jpe?g$/i.test(image.name) ? (
            <Notice>這張是 JPG，沒有透明的地方，線會整個被圖蓋住。</Notice>
          ) : null}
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
      ) : null}
    </div>
  );
}

/* ---------- 文字 ---------- */
function TextTab() {
  const text = tool.use((d) => d.text);
  const font = tool.use((d) => d.font);
  const move = tool.use((d) => d.move);
  const put = (v: string) =>
    tool.edit((d) => {
      d.text = v;
    });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="字" persistKey="focus-zoom:text">
        <Field label="要放的字" hint="可以不放。換行就分成好幾行。">
          <TextArea
            value={text}
            rows={3}
            maxLength={MAX_TEXT}
            onChange={(e) => put(e.target.value)}
          />
        </Field>
        <div className="flex flex-wrap gap-1.5">
          {L.PHRASES.map((p) => (
            <Button key={p} size="sm" onClick={() => put(p)}>
              {p}
            </Button>
          ))}
        </div>
        {move === 'hits' ? (
          <F.Seg label="什麼時候出現" {...F.on('when')} options={options(WHENS, L.WHEN_LABEL)} />
        ) : null}
      </Section>
      <Section title="字的樣子" persistKey="focus-zoom:text-look">
        <F.Seg label="位置" columns={3} {...F.on('spot')} options={options(SPOTS, L.SPOT_LABEL)} />
        <Field label="字型">
          <FontPicker
            value={font}
            previewText={text.trim() || '等一下！'}
            onChange={(v) =>
              tool.edit((d) => {
                d.font = { ...v };
              })
            }
          />
        </Field>
        <F.Slide
          label="大小"
          hint="放不下的時候會自動縮小。"
          min={40}
          max={250}
          step={5}
          unit="%"
          {...F.on('textSize')}
        />
        <F.Slide label="歪幾度" min={-30} max={30} unit="°" {...F.on('textTilt')} />
        <F.Color label="字的顏色" {...F.on('textColor')} />
        <F.Color label="外框的顏色" {...F.on('rimColor')} />
        <F.Slide label="外框粗細" min={0} max={250} step={5} unit="%" {...F.on('rim')} />
      </Section>
    </div>
  );
}

/* ---------- 匯出 ---------- */
function OutputTab({
  clip,
  playback,
  name,
}: {
  clip: PictureClip;
  playback: Playback;
  name: string;
}) {
  const toast = useToast();
  const [kind, setKind] = useState<'motion' | 'movie'>('motion');
  const [times, setTimes] = useState<'1' | '2' | '3' | '5'>('2');
  const clear = tool.use((d) => d.back === 'clear');
  const sound = tool.use((d) => d.sound);
  const move = tool.use((d) => d.move);
  const n = Number(times);
  const track = (many: number) => {
    const d = tool.now();
    const plan = planOf(d);
    return hitTrack(
      d.sound,
      repeatHits(plan.hits, plan.duration, many),
      plan.duration * many,
      plan.hits.length,
    );
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented
        aria-label="存成什麼"
        fullWidth
        value={kind}
        onValueChange={setKind}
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
          format="gif"
          fps={20}
          webpQuality={0.86}
          colorOptions={[256, 0]}
          sequence
        />
      ) : (
        <>
          <Section title="聲音" persistKey="focus-zoom:sound">
            {move === 'hits' ? (
              <>
                <F.Seg
                  label="每一下的聲音"
                  columns={4}
                  {...F.on('sound')}
                  options={options(SOUNDS, L.SOUND_LABEL)}
                />
                {sound !== 'none' ? (
                  <Button
                    icon={<Play />}
                    onClick={() => {
                      const pcm = track(1);
                      if (!pcm) return;
                      playback.onTimeChange(0);
                      playback.play();
                      void audio
                        .load(wavBlob(pcm))
                        .then(() => audio.play())
                        .catch(() => toast({ title: '這個瀏覽器放不出聲音', tone: 'danger' }));
                    }}
                  >
                    聽聽看
                  </Button>
                ) : null}
              </>
            ) : (
              <p className="m-0 text-muted text-sm">「一下一下」拉近時才有聲音。</p>
            )}
          </Section>
          <Field label="連播幾次" hint="太短的影片，有些網站不會重播。">
            <Segmented
              value={times}
              onValueChange={setTimes}
              options={(['1', '2', '3', '5'] as const).map((v) => ({ value: v, label: `${v} 次` }))}
            />
          </Field>
          <ExportPanel
            title="影片"
            formats={[
              {
                id: 'mp4',
                label: 'MP4',
                description: clear
                  ? '影片沒有透明，會墊白底；要透明請選 WebM。'
                  : '手機、X、剪輯軟體都能用。',
                animated: true,
              },
              {
                id: 'webm',
                label: 'WebM',
                description: clear ? '背景透明，OBS 可以直接疊。' : '連底一起存。',
                animated: true,
              },
            ]}
            defaultSettings={{ format: 'mp4', fps: 30, scale: 1 }}
            fpsOptions={[24, 30, 60]}
            scaleOptions={[0.5, 1, 1.5, 2]}
            baseSize={{ width: clip.width, height: clip.height }}
            resetKey={`${times} ${sound}`}
            onExport={(s, ctx) => {
              const many = repeated(clip, n);
              const pcm = track(n);
              return exportClipMovie(
                s.format === 'mp4' && clear ? onWhite(many) : many,
                pcm && { pcm, start: 0 },
                { format: s.format, fps: s.fps, scale: s.scale, name, fallback: S.name },
                ctx,
              );
            }}
          />
        </>
      )}
    </div>
  );
}
/** 影片不能透明：先畫，再把白色墊到後面 */
const onWhite = (clip: PictureClip): PictureClip => ({
  ...clip,
  render: (ctx, t) => {
    clip.render!(ctx, t);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, clip.width, clip.height);
    ctx.restore();
  },
});

/* ---------- 預覽 ---------- */
/** 在圖上點、拖曳，選要放大的地方；放開就回去播放 */
function AimLayer({ box, onDone }: { box: ReturnType<typeof finalView>; onDone: () => void }) {
  const x = tool.use((d) => d.aimX);
  const y = tool.use((d) => d.aimY);
  const set = (ax: number, ay: number) =>
    tool.edit((d) => {
      d.aimX = Math.round(Math.min(100, Math.max(0, ax)));
      d.aimY = Math.round(Math.min(100, Math.max(0, ay)));
    });
  const point = (e: PointerEvent<HTMLButtonElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    set(((e.clientX - b.left) / b.width) * 100, ((e.clientY - b.top) / b.height) * 100);
  };
  const key = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 5 : 1;
    const by = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[e.key];
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onDone();
    }
    if (!by) return;
    e.preventDefault();
    set(x + by[0]!, y + by[1]!);
  };
  return (
    <button
      type="button"
      data-testid="aim-layer"
      aria-label={`要放大的地方：左右 ${x}%、上下 ${y}%。用方向鍵移動，按 Enter 看動畫`}
      className="focus-visible:focus-ring absolute inset-0 cursor-crosshair touch-none border-0 bg-transparent p-0"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        tool.gesture.begin();
        point(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) point(e);
      }}
      onPointerUp={() => {
        tool.gesture.commit();
        onDone();
      }}
      onPointerCancel={() => tool.gesture.commit()}
      onKeyDown={key}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute border-2 border-white border-dashed shadow-[0_0_0_1px_rgba(0,0,0,0.7)]"
        style={{
          left: `${box.left}%`,
          top: `${box.top}%`,
          width: `${box.size}%`,
          height: `${box.size}%`,
        }}
      />
      <span
        aria-hidden="true"
        className="-translate-x-1/2 -translate-y-1/2 pointer-events-none absolute flex size-10 items-center justify-center rounded-full border-2 border-white bg-black/45 text-white shadow-1"
        style={{ left: `${x}%`, top: `${y}%` }}
      >
        <Crosshair className="size-6" />
      </span>
    </button>
  );
}

export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const [view, setView] = useState<View>('play');
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps, missing } = useAssetBitmaps(assets, imageIds(d));
  const own = (d.image && bitmaps.get(d.image.id)) || null;
  const person = useSamplePerson(d.image ? null : SAMPLE);
  const image: Source | null = d.image ? own : person;
  const fonts = usePictureFonts([[d.font.family, d.font.weight]], d.text);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好了要重畫
  const clip = useMemo(() => focusClip(d, image), [d, image, fonts]);
  const still = useMemo((): PictureClip => {
    const { width, height } = frameSize(d);
    return {
      ...clip,
      render: (ctx) => paintAim(ctx, { d, image, w: width, h: height }),
    };
  }, [d, image, clip]);
  const playback = useClipPlayback(clip);
  const aim = () => setView('aim');
  const play = () => {
    setView('play');
    playback.onTimeChange(0);
    playback.play();
  };
  const name = `${S.name}${d.text.trim() ? `-${d.text.trim().replace(/\s+/g, '')}` : ''}`;
  return (
    <DocToolShell
      tool={tool}
      pictureFonts={false}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="picture"
          items={[
            {
              value: 'picture',
              label: '圖片',
              content: <PictureTab image={image} missing={missing.length > 0} onAim={aim} />,
            },
            { value: 'move', label: '拉近', content: <MoveTab onAim={aim} /> },
            { value: 'line', label: '集中線', content: <LineTab /> },
            { value: 'text', label: '文字', content: <TextTab /> },
            {
              value: 'output',
              label: '匯出',
              content: <OutputTab clip={clip} playback={playback} name={name} />,
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<View>
            aria-label="預覽"
            value={view}
            onValueChange={(v) => (v === 'aim' ? aim() : play())}
            options={[
              { value: 'play', label: '動畫' },
              { value: 'aim', label: '對準哪裡' },
            ]}
          />
          <PictureMotionStage
            clip={view === 'aim' ? still : clip}
            playback={playback}
            transport={view === 'play'}
            label={`${S.name}預覽`}
            testId="focus-canvas"
          >
            {view === 'aim' ? (
              <AimLayer box={finalView(d, clip.width, clip.height)} onDone={play} />
            ) : null}
          </PictureMotionStage>
          {view === 'aim' ? (
            <p className="m-0 text-muted text-sm">
              點一下要放大的地方，放開就播放。虛線框是最後看得到的範圍。
            </p>
          ) : null}
        </div>
      }
    />
  );
}
