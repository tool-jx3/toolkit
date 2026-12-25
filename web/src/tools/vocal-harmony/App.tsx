/**
 * 歌聲和聲產生器：一段清唱 → 自動配上一部高的、一部低的和聲，存成聲音或有畫面的影片。
 * 規格：docs/refactor/specs/vocal-harmony.md。
 */
import { Mic, Square } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { canRecord } from '@/core/audio/recorder';
import {
  AudioDrop,
  Button,
  Chips,
  ExportPanel,
  Field,
  Notice,
  ProgressBar,
  Section,
  Segmented,
  Select,
  Tabs,
  Toggle,
  Transport,
  useToast,
} from '@/ui';
import { AudioExport } from '@/ui/AudioExport';
import { exportClipMovie } from '@/ui/clipMovie';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { type PictureClip, PictureMotionStage } from '@/ui/PictureMotion';
import { ThumbChoice } from '@/ui/ThumbChoice';
import { useAudioPlayback } from '@/ui/useAudioPlayback';
import { type Playback, usePlayback } from '@/ui/usePlayback';
import { NoteEditor, SectionEditor } from './Editor';
import { footageForExport, footageOf, useFootage } from './footage';
import { FX_PRESETS, FX_RANGE, type Fx, fxPreset, matchFx } from './fx';
import { type Kind, TAIL_SECONDS } from './mixdown';
import {
  assetIds,
  assets,
  type HarmonyDoc,
  MAX_SECONDS,
  RATIO_IDS,
  RATIOS,
  STYLES,
  type Style,
  tool,
} from './model';
import { PALETTE_IDS, type PaletteId, paletteOf } from './palettes';
import { makeScene, type Scene } from './scene';
import {
  fresh,
  LISTEN,
  type Listen,
  listenTo,
  player,
  record,
  scoreOf,
  sectionsOf,
  soundOf,
  stopRecord,
  takeFile,
  update,
  useSession,
} from './session';
import { drawShow, type Look, showWords } from './show';
import { HOP_SECONDS } from './signal';
import { FX_PRESET_LABEL, LISTEN_LABEL, RATIO_LABEL, S, STAGE_LABEL, STYLE_LABEL } from './strings';
import { keyName } from './theory';

const F = createDocFields(tool);
const files = docAssets(tool, assets, assetIds);
const clockText = (t: number) =>
  `${Math.floor(t / 60)}:${Math.floor(Math.max(0, t) % 60)
    .toString()
    .padStart(2, '0')}`;

/* ---------- 歌聲 ---------- */

const MEDIA = 'audio/*,video/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.opus,.mp4,.mov,.webm';

function useTake() {
  const toast = useToast();
  return async (slot: 'voice' | 'inst', blob: Blob, name: string) => {
    try {
      const { cut, persisted } = await takeFile(slot, blob, name);
      if (cut)
        toast({
          title: `一次最多 ${MAX_SECONDS / 60} 分鐘，先取前面這段`,
          description: '在「要用哪一段」可以換到別的地方。',
          tone: 'warning',
        });
      if (!persisted) toast({ title: '這個檔案沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
    } catch (e) {
      toast({
        title: `讀不了「${name}」`,
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    }
  };
}

function Recorder() {
  const recording = useSession((s) => s.recording);
  const inst = tool.use((d) => d.inst);
  const [band, setBand] = useState(false);
  const [failed, setFailed] = useState(false);
  const take = useTake();
  if (!canRecord()) return <Notice tone="info">這個瀏覽器不能錄音，請改放音檔。</Notice>;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {recording ? (
        <>
          <div className="flex items-center gap-3">
            <span className="font-mono text-lg">{clockText(recording.seconds)}</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
              <span
                className="block h-full bg-success"
                style={{ width: `${Math.round(recording.level * 100)}%` }}
              />
            </span>
          </div>
          <Button variant="danger" icon={<Square />} onClick={stopRecord}>
            停止
          </Button>
        </>
      ) : (
        <Button
          icon={<Mic />}
          onClick={async () => {
            setFailed(false);
            try {
              const blob = await record(band && !!inst);
              await take('voice', blob, '錄音');
            } catch {
              setFailed(true);
            }
          }}
        >
          錄音
        </Button>
      )}
      {inst && !recording ? (
        <Field label="錄的時候放伴奏" hint="要戴耳機，不然伴奏會錄進去。" layout="inline">
          <Toggle checked={band} onCheckedChange={setBand} />
        </Field>
      ) : null}
      {failed ? (
        <Notice tone="danger">不能用麥克風。請在瀏覽器的網址列旁允許這個網站使用麥克風。</Notice>
      ) : null}
    </div>
  );
}

function VoiceTab() {
  const voice = tool.use((d) => d.voice);
  const inst = tool.use((d) => d.inst);
  const key = tool.use((d) => d.key);
  const facts = useSession((s) => s.take?.facts);
  const whole = useSession((s) => s.take?.whole ?? 0);
  const take = useTake();
  const guess = facts?.keys[0]?.key;
  const second = facts?.keys[1]?.key;
  const range = (k: 'from' | 'to') => ({
    min: 0,
    max: Math.round(whole * 10) / 10,
    step: 0.5,
    unit: '秒',
    get: (d: HarmonyDoc) => d[k],
    set: (d: HarmonyDoc, v: number) => {
      if (d[k] === v) return;
      d[k] = v;
      fresh(d);
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="歌聲" persistKey="vocal-harmony:voice">
        <AudioDrop
          sounds={false}
          label="把清唱的檔案拖到這裡"
          buttonLabel="選擇音檔或影片"
          hint="只有一個人唱、沒有伴奏的最準。MP3、WAV、M4A、MP4 等。"
          accept={MEDIA}
          aria-label="歌聲的檔案"
          status={
            voice
              ? { tone: 'success', message: voice.name || '歌聲' }
              : { tone: 'info', message: '現在是示範的歌聲（程式合成的）。' }
          }
          onFile={(f) => void take('voice', f, f.name)}
        />
        <Recorder />
        {voice ? (
          <Button
            onClick={() =>
              tool.edit((d) => {
                d.voice = null;
                d.from = 0;
                d.to = 0;
                fresh(d);
              })
            }
          >
            換回示範的歌聲
          </Button>
        ) : null}
      </Section>
      <Section title="要用哪一段" persistKey="vocal-harmony:range">
        <F.Num label="從第幾秒" {...range('from')} />
        <F.Num
          label="到第幾秒"
          hint={`0 是到最後。一次最多 ${MAX_SECONDS / 60} 分鐘。換了範圍，改過的段落和音會重來。`}
          {...range('to')}
        />
      </Section>
      <Section title="伴奏" persistKey="vocal-harmony:inst">
        <AudioDrop
          sounds={false}
          label="把伴奏拖到這裡"
          buttonLabel="選擇伴奏"
          hint="可以不放。放了會一起混進去，和弦也會照伴奏配。"
          accept={MEDIA}
          aria-label="伴奏的檔案"
          status={inst ? { tone: 'success', message: inst.name || '伴奏' } : null}
          onFile={(f) => void take('inst', f, f.name)}
        />
        {inst ? (
          <>
            <F.Slide label="音量" min={0} max={150} step={5} unit="%" {...F.on('instGain')} />
            <F.Num
              label="伴奏晚一點"
              hint="對不準時調這裡。負的是早一點。"
              min={-5000}
              max={5000}
              step={10}
              unit="毫秒"
              {...F.on('instDelay')}
            />
            <Button
              onClick={() =>
                tool.edit((d) => {
                  d.inst = null;
                })
              }
            >
              拿掉伴奏
            </Button>
          </>
        ) : null}
      </Section>
      <Section title="調" persistKey="vocal-harmony:key">
        <Field
          label="這首歌的調"
          hint={
            second === undefined
              ? undefined
              : `和聲聽起來不對的話，先試試 ${keyName(second)}。換了調，改過的音會重來。`
          }
        >
          <Select
            value={key === null ? 'auto' : String(key)}
            data-testid="harmony-key"
            options={[
              {
                value: 'auto',
                label: guess === undefined ? '自動' : `自動（${keyName(guess)}）`,
              },
              ...Array.from({ length: 12 }, (_, k) => ({ value: String(k), label: keyName(k) })),
            ]}
            onValueChange={(v) =>
              tool.edit((d) => {
                d.key = v === 'auto' ? null : Number(v);
                d.edits = [];
              })
            }
          />
        </Field>
      </Section>
    </div>
  );
}

/* ---------- 和聲 ---------- */

function HarmonyTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="要哪幾部" persistKey="vocal-harmony:parts">
        <F.Switch label="上和聲" {...F.on('up')} />
        <F.Switch label="下和聲" {...F.on('lo')} />
        <F.Switch
          label="最後一個音配主和弦"
          hint="聽起來有結束的感覺。只唱到一半的片段可以關掉。"
          {...F.on('endOnTonic')}
        />
      </Section>
      <Section title="和聲的聲音" persistKey="vocal-harmony:blend">
        <F.Slide
          label="柔和"
          hint="越高音越平滑、越悶，像在後面合音；0 會照著主唱的抖音唱。"
          min={0}
          max={100}
          step={5}
          unit="%"
          {...F.on('mellow')}
        />
        <F.Slide
          label="左右分開"
          hint="上和聲在左，下和聲在右。"
          min={0}
          max={100}
          step={5}
          unit="%"
          {...F.on('width')}
        />
        <F.Slide label="殘響" min={0} max={200} step={5} unit="%" {...F.on('room')} />
      </Section>
      <Section title="音量" persistKey="vocal-harmony:levels">
        <F.Slide label="主唱" min={0} max={150} step={5} unit="%" {...F.on('leadGain')} />
        <F.Slide label="和聲" min={0} max={200} step={5} unit="%" {...F.on('harmonyGain')} />
      </Section>
    </div>
  );
}

/* ---------- 效果 ---------- */

function FxTab() {
  const fx = tool.use((d) => d.fx);
  const inst = tool.use((d) => d.inst);
  const slide = (k: keyof typeof FX_RANGE, label: string, hint?: string) => {
    const [min, max, step, unit] = FX_RANGE[k];
    return (
      <F.Slide
        label={label}
        hint={hint}
        min={min}
        max={max}
        step={step}
        unit={unit}
        get={(d) => d.fx[k]}
        set={(d, v) => {
          d.fx[k] = v;
        }}
      />
    );
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="整組換" persistKey="vocal-harmony:fx-presets">
        <Chips
          aria-label="效果的組合"
          items={Object.keys(FX_PRESETS).map((value) => ({
            value,
            label: FX_PRESET_LABEL[value],
          }))}
          value={matchFx(fx) ?? ''}
          onPick={(id) =>
            tool.edit((d) => {
              d.fx = { ...fxPreset(id), pocket: d.fx.pocket };
            })
          }
        />
        <p className="m-0 text-xs text-muted">加在主唱與和聲上，不加在伴奏上。</p>
      </Section>
      <Section title="清乾淨" persistKey="vocal-harmony:fx-clean">
        {slide('lowCut', '切掉低音的隆隆聲')}
        {slide('gate', '沒唱時變安靜', '壓低換氣之間的雜音。')}
        {fx.gate ? slide('gateDb', '多小聲算沒唱') : null}
        {slide('deess', '壓低「嘶」的聲音')}
        {fx.deess ? (
          <F.Seg<Fx['deessHz']>
            label="從多高開始壓"
            get={(d) => d.fx.deessHz}
            set={(d, v) => {
              d.fx.deessHz = v;
            }}
            options={[
              { value: '5500', label: '5.5k' },
              { value: '6500', label: '6.5k' },
              { value: '8000', label: '8k' },
            ]}
          />
        ) : null}
      </Section>
      <Section title="音色" persistKey="vocal-harmony:fx-tone">
        {slide('mud', '悶的部分（400 Hz）')}
        {slide('presence', '清楚的部分（3.5 kHz）')}
        {slide('air', '空氣感（8 kHz 以上）')}
        {slide('warm', '溫暖的破音')}
      </Section>
      <Section title="大小聲與回聲" persistKey="vocal-harmony:fx-level">
        {slide('comp', '拉平大小聲')}
        {slide('echo', '回聲')}
        {fx.echo ? (
          <>
            {slide('echoMs', '隔多久')}
            {slide('echoRepeat', '重複多少')}
          </>
        ) : null}
        {slide('boost', '整體更大聲')}
        {inst ? slide('pocket', '唱的時候伴奏讓開', '伴奏在人聲的音域小聲一點。') : null}
      </Section>
    </div>
  );
}

/* ---------- 畫面 ---------- */

const PALETTES = PALETTE_IDS.map((id) => ({ id, ...paletteOf(id) }));

function PaletteField() {
  const value = tool.use((d) => d.palette);
  return (
    <Field label="配色">
      <ThumbChoice<PaletteId>
        value={value}
        options={PALETTES.map((p) => ({ value: p.id, label: p.label }))}
        thumbWidth={120}
        thumbHeight={60}
        minItemWidth={64}
        animate={false}
        draw={drawSwatch}
        onValueChange={(v) =>
          tool.edit((d) => {
            d.palette = v;
          })
        }
      />
    </Field>
  );
}
function drawSwatch(g: CanvasRenderingContext2D, id: PaletteId): void {
  const p = paletteOf(id);
  const wash = g.createLinearGradient(0, 0, 40, 60);
  wash.addColorStop(0, p.from);
  wash.addColorStop(1, p.to);
  g.fillStyle = wash;
  g.fillRect(0, 0, 120, 60);
  [p.up, p.lead, p.lo].forEach((c, i) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(32 + i * 28, 30, 11, 0, Math.PI * 2);
    g.fill();
  });
}

function LookTab({ scene, look, at }: { scene: Scene | null; look: Look; at: number }) {
  const voice = tool.use((d) => d.voice);
  const footage = tool.use((d) => d.footage);
  const style = tool.use((d) => d.style);
  const image = tool.use((d) => d.image);
  const { palette } = look;
  const draw = useCallback(
    (g: CanvasRenderingContext2D, id: Style, t: number) => {
      if (!scene) return;
      const plain = { ...look, style: id, palette, labels: false, title: '', artist: '' };
      drawShow(g, 240, 135, at + t * 4, scene, { ...plain, image: null, footage: null });
    },
    [scene, look, palette, at],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="樣子" persistKey="vocal-harmony:style">
        <ThumbChoice<Style>
          aria-label="樣子"
          value={style}
          options={STYLES.map((value) => ({
            value,
            label: STYLE_LABEL[value][0],
            description: STYLE_LABEL[value][1],
          }))}
          thumbWidth={240}
          thumbHeight={135}
          minItemWidth={96}
          period={4}
          stillTime={0}
          draw={draw}
          onValueChange={(v) =>
            tool.edit((d) => {
              d.style = v;
            })
          }
        />
        <PaletteField />
        <F.Seg
          label="畫面比例"
          columns={3}
          {...F.on('ratio')}
          options={RATIO_IDS.map((value) => ({ value, label: RATIO_LABEL[value] }))}
        />
      </Section>
      <Section title="文字" persistKey="vocal-harmony:words">
        <F.Text label="歌名" maxLength={80} testId="harmony-title" {...F.on('title')} />
        <F.Text label="演唱者" maxLength={80} {...F.on('artist')} />
        <F.Switch label="顯示和弦與音名" {...F.on('labels')} />
      </Section>
      <Section title="背景" persistKey="vocal-harmony:back">
        {voice?.video ? (
          <>
            <F.Switch label="用影片原本的畫面" {...F.on('footage')} />
            {footage ? <F.Switch label="在上面疊歌聲的畫面與文字" {...F.on('overlay')} /> : null}
          </>
        ) : null}
        {voice?.video && footage ? null : (
          <DocImage
            assets={assets}
            value={image}
            maxSide={1920}
            library="photo"
            label="放一張背景圖"
            onChange={(v) =>
              tool.edit((d) => {
                d.image = v;
              })
            }
          />
        )}
      </Section>
    </div>
  );
}

/* ---------- 匯出 ---------- */

const KIND_LABEL: Record<Exclude<Kind, 'lead'>, string> = {
  mix: '主唱加和聲',
  harmony: '只有和聲',
  up: '只有上和聲',
  lo: '只有下和聲',
};
type SoundKind = keyof typeof KIND_LABEL;

function SoundExport({ name }: { name: string }) {
  const inst = tool.use((d) => d.inst);
  const [kind, setKind] = useState<SoundKind>('mix');
  const [plain, setPlain] = useState(false);
  const [backing, setBacking] = useState(true);
  const one = (k: SoundKind) => ({
    name: `${name}－${KIND_LABEL[k]}`,
    build: () => soundOf(k, { plain, backing }),
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Field label="要存哪一種" hint="四種的長度與音量都對得起來，可以在別的軟體裡疊回去。">
        <Select<SoundKind>
          value={kind}
          onValueChange={setKind}
          data-testid="harmony-kind"
          options={(Object.keys(KIND_LABEL) as SoundKind[]).map((value) => ({
            value,
            label: KIND_LABEL[value],
          }))}
        />
      </Field>
      <Field label="加上效果與殘響" hint="要自己混音的話關掉，拿到乾的聲音。" layout="inline">
        <Toggle checked={!plain} onCheckedChange={(v) => setPlain(!v)} />
      </Field>
      {inst && kind === 'mix' ? (
        <Field label="連伴奏一起" layout="inline">
          <Toggle checked={backing} onCheckedChange={setBacking} />
        </Field>
      ) : null}
      <AudioExport
        testId="harmony-audio"
        current={one(kind)}
        bundle={{
          label: '四種一起下載',
          name,
          build: () => (Object.keys(KIND_LABEL) as SoundKind[]).map(one),
        }}
      />
    </div>
  );
}

interface Film {
  scene: Scene;
  look: Look;
  from: number;
  width: number;
  height: number;
}
function MovieExport({ film, name, playback }: { film: Film; name: string; playback: Playback }) {
  const d = tool.use((v) => v);
  const { scene, look, width, height, from } = film;
  const clipOf = (l: Look): PictureClip => ({
    width,
    height,
    duration: scene.seconds + TAIL_SECONDS,
    loop: false,
    frame: () => showWords(width, height, l),
    render: (g, t) => drawShow(g as CanvasRenderingContext2D, width, height, t, scene, l),
  });
  return (
    <ExportPanel
      formats={[
        { id: 'mp4', label: 'MP4', description: '有聲音，哪裡都能放。', animated: true },
        { id: 'png', label: 'PNG', description: '現在停住的這一格，可以當封面。', animated: false },
      ]}
      defaultSettings={{ format: 'mp4', fps: 30, scale: 1 }}
      fpsOptions={[24, 30, 60]}
      scaleOptions={[0.5, 1]}
      baseSize={{ width, height }}
      resetKey={film}
      onExport={async (s, ctx) => {
        const ref = footageOf(d);
        const footage = ref ? await footageForExport(ref, from) : null;
        const clip = clipOf({ ...look, footage: footage?.draw ?? null });
        try {
          if (s.format === 'png') {
            const t = playback.clock.time;
            await footage?.at(t);
            const canvas = document.createElement('canvas');
            canvas.width = width * s.scale;
            canvas.height = height * s.scale;
            const g = canvas.getContext('2d');
            if (!g) throw new Error('這個瀏覽器沒辦法建立畫布。');
            g.scale(s.scale, s.scale);
            clip.render?.(g, t);
            const blob = await new Promise<Blob>((ok, no) =>
              canvas.toBlob((b) => (b ? ok(b) : no(new Error('存不成 PNG。'))), 'image/png'),
            );
            return {
              blob,
              fileName: `${name}.png`,
              width: canvas.width,
              height: canvas.height,
            };
          }
          const pcm = await soundOf('mix');
          return await exportClipMovie(
            clip,
            { pcm, start: 0 },
            {
              format: 'mp4',
              fps: s.fps,
              scale: s.scale,
              name,
              fallback: S.name,
              before: footage?.at,
            },
            ctx,
          );
        } finally {
          footage?.close();
        }
      }}
    />
  );
}

/* ---------- 預覽 ---------- */

/** 有聲音時照聲音的時間走 */
function usePlay(duration: number, first: number): Playback {
  const silent = usePlayback({ duration, autoPlay: false });
  const audio = useAudioPlayback(player);
  /* 停在第一個音唱出來之後，不要停在空白的開頭 */
  const at = useRef(-1);
  useEffect(() => {
    if (at.current === first || !audio.loaded || player.playing) return;
    at.current = first;
    player.seek(first);
  }, [first, audio.loaded]);
  useEffect(() => () => player.pause(), []);
  if (!audio.loaded) return silent;
  return {
    ...silent,
    ...audio,
    loop: false,
    play: () => void player.play(),
    pause: () => player.pause(),
  };
}

function Status() {
  const stage = useSession((s) => s.stage);
  const progress = useSession((s) => s.progress);
  const error = useSession((s) => s.error);
  const missing = useSession((s) => s.missing);
  if (missing) return <Notice tone="warning">找不到音檔了，請再放一次。</Notice>;
  if (stage)
    return (
      <div className="flex items-center gap-3 text-sm text-muted" role="status">
        <span className="shrink-0">{STAGE_LABEL[stage]}</span>
        <ProgressBar
          label={STAGE_LABEL[stage]}
          value={stage === 'analyze' && progress < 1 ? progress : null}
        />
      </div>
    );
  return error ? <Notice tone="danger">{error}</Notice> : null;
}

export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const take = useSession((s) => s.take);
  const plan = useSession((s) => s.plan);
  const listen = useSession((s) => s.listen);
  const busy = useSession((s) => s.stage !== null);
  useAssetCleanup(tool, assets, assetIds);
  const { bitmaps } = useAssetBitmaps(assets, d.image ? [d.image.id] : []);

  /* 只有聲音的設定改了才重算 */
  const { title, artist, ratio, style, palette, labels, image, footage, overlay, ...audible } = d;
  const heard = JSON.stringify(audible);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 畫面的設定不影響聲音
  useEffect(() => update(tool.now()), [heard]);

  const { edits, sections, up, lo } = d;
  const scene = useMemo(() => {
    if (!take || !plan?.notes.length) return null;
    const score = scoreOf(plan, { edits });
    return makeScene({
      wave: take.mono,
      f0: take.facts.f0,
      seconds: take.seconds,
      sections: sectionsOf(plan, { sections }, take.seconds),
      notes: score.notes.map((n, i) => ({
        from: n.start * HOP_SECONDS,
        to: n.end * HOP_SECONDS,
        lead: n.midi,
        up: up ? (score.up[i] ?? null) : null,
        lo: lo ? (score.lo[i] ?? null) : null,
        chord: plan.chords[i] ?? '',
      })),
    });
  }, [take, plan, edits, sections, up, lo]);

  const duration = scene ? scene.seconds + TAIL_SECONDS : 1;
  /* 縮圖與一開始的畫面：找一個三部都在唱的地方 */
  const first = useMemo(() => {
    const n =
      scene?.notes.find((v) => v.up !== null && v.lo !== null && v.to - v.from > 0.4) ??
      scene?.notes[0];
    return n ? Math.min((n.from + n.to) / 2, n.from + 0.4) : 0;
  }, [scene]);
  const opened = useRef(0);
  if (!opened.current && scene) opened.current = first;
  const playback = usePlay(duration, opened.current);
  const film = useFootage(footageOf(d), take?.from ?? 0, playback);
  const bitmap = d.image ? bitmaps.get(d.image.id) : undefined;
  const look = useMemo(
    (): Look => ({
      style,
      palette: paletteOf(palette),
      labels,
      title: title.trim(),
      artist: artist.trim(),
      image: bitmap ? { source: bitmap, width: bitmap.width, height: bitmap.height } : null,
      footage: film,
      overlay,
    }),
    [style, palette, labels, title, artist, bitmap, film, overlay],
  );
  const [width, height] = RATIOS[ratio];
  const clip = useMemo(
    (): PictureClip => ({
      width,
      height,
      duration,
      loop: false,
      heavy: true,
      frame: () => showWords(width, height, look),
      render: (g, t) => {
        if (scene) drawShow(g as CanvasRenderingContext2D, width, height, t, scene, look);
      },
    }),
    [scene, look, width, height, duration],
  );
  const name = title.trim() || S.name;
  const editor = take && plan?.notes.length ? { take, plan } : null;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="voice"
          items={[
            { value: 'voice', label: '歌聲', content: <VoiceTab /> },
            { value: 'harmony', label: '和聲', content: <HarmonyTab /> },
            { value: 'fx', label: '聲音', content: <FxTab /> },
            {
              value: 'look',
              label: '畫面',
              content: <LookTab scene={scene} look={look} at={first} />,
            },
            {
              value: 'output',
              label: '匯出',
              content: (
                <Output
                  film={scene ? { scene, look, width, height, from: take?.from ?? 0 } : null}
                  name={name}
                  playback={playback}
                />
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <PictureMotionStage
            clip={clip}
            label={`${S.name}預覽`}
            testId="harmony-stage"
            playback={playback}
            transport={false}
            backgrounds={[]}
            /* 矮一點，下面的段落和音才看得到 */
            maxViewportHeight="min(40dvh, 420px)"
          />
          {/* 一首歌不循環，所以不用共用的那一排（有循環的按鈕） */}
          <Transport
            clock={playback.clock}
            duration={playback.duration}
            playing={playback.playing}
            onTimeChange={playback.onTimeChange}
            onPlayingChange={playback.onPlayingChange}
            onRestart={playback.onRestart}
          />
          <Status />
          <Segmented<Listen>
            aria-label="聽哪一個"
            value={listen}
            onValueChange={listenTo}
            fullWidth
            options={LISTEN.map((value) => ({ value, label: LISTEN_LABEL[value] }))}
          />
          <p className="m-0 text-sm text-muted" data-testid="harmony-below" data-busy={busy}>
            {editor
              ? `${editor.plan.notes.length} 個音，${keyName(editor.plan.key)}，${clockText(
                  editor.take.seconds,
                )}，${width} × ${height}`
              : '還沒有旋律'}
          </p>
          {editor ? (
            <>
              <SectionEditor {...editor} clock={playback.clock} seek={playback.onTimeChange} />
              <NoteEditor {...editor} clock={playback.clock} seek={playback.onTimeChange} />
            </>
          ) : null}
        </div>
      }
    />
  );
}

function Output({ film, name, playback }: { film: Film | null; name: string; playback: Playback }) {
  const [kind, setKind] = useState('sound');
  if (!film) return <Notice tone="info">先放一段唱歌的聲音。</Notice>;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented
        aria-label="要存成什麼"
        value={kind}
        onValueChange={setKind}
        options={[
          { value: 'sound', label: '聲音' },
          { value: 'movie', label: '影片' },
        ]}
      />
      {kind === 'sound' ? (
        <SoundExport name={name} />
      ) : (
        <MovieExport film={film} name={name} playback={playback} />
      )}
    </div>
  );
}
