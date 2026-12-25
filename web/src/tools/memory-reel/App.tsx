/** 走馬燈影片：照片、字幕、彈幕、配樂 → 有聲音的影片。規格：docs/refactor/specs/memory-reel.md */
import { Shuffle } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { addImageFiles, createAssetStore, useAssetBitmaps } from '@/core/assets';
import { createAudioPlayer, decodeAudio, type PcmAudio, pcmDuration } from '@/core/audio';
import { MOOD_IDS } from '@/tools/bgm-maker/moods';
import { MOOD_LABEL } from '@/tools/bgm-maker/strings';
import { Button, ExportPanel, Notice, Section, Segmented, Tabs, useToast } from '@/ui';
import { AudioDrop } from '@/ui/AudioFile';
import { exportClipMovie } from '@/ui/clipMovie';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { ImageDrop } from '@/ui/ImageDrop';
import { PickList, pickedIndex } from '@/ui/PickList';
import { type PictureClip, PictureMotionExport, PictureMotionStage } from '@/ui/PictureMotion';
import { useAudioPlayback } from '@/ui/useAudioPlayback';
import { type Playback, usePlayback } from '@/ui/usePlayback';
import { reelFrames } from './art';
import {
  assetIds,
  CAPTIONS,
  FILM,
  type FilmKey,
  imageIds,
  LASTS,
  LOOKS,
  MAX_SLIDES,
  MODES,
  MOVES,
  newSlide,
  noFilm,
  RATIO_IDS,
  RATIOS,
  type ReelDoc,
  type Slide,
  TONES,
  tool,
} from './model';
import { mixTrack } from './sound';
import { stockOf } from './stock';
import {
  CAPTION_LABEL,
  FILM_LABEL,
  LAST_LABEL,
  MODE_LABEL,
  MOVE_LABEL,
  RATIO_LABEL,
  S,
  TONE_LABEL,
} from './strings';

const F = createDocFields(tool);
const assets = createAssetStore(tool.id);
const files = docAssets(tool, assets, assetIds);
const MAX_SIDE = 1920;
const choices = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const sub = <G extends 'chat' | 'music', K extends keyof ReelDoc[G]>(g: G, k: K) => ({
  get: (d: ReelDoc) => d[g][k],
  set: (d: ReelDoc, v: ReelDoc[G][K]) => {
    d[g][k] = v;
  },
});

/* ---------- 照片 ---------- */
function PhotosTab({ id, onPick }: { id: string | null; onPick: (id: string) => void }) {
  const toast = useToast();
  const slides = tool.use((d) => d.slides);
  const usual = tool.use((d) => d.seconds);
  const i = pickedIndex(slides, id);
  const one = slides[i]!;
  const on = <K extends keyof Slide>(k: K) => ({
    get: (d: ReelDoc) => (d.slides[i] ?? d.slides[0]!)[k],
    set: (d: ReelDoc, v: Slide[K]) => {
      const s = d.slides[i];
      if (s) s[k] = v;
    },
  });
  const add = async (list: File[]) => {
    const { loaded, failed } = await addImageFiles(assets, list, { maxSide: MAX_SIDE });
    if (failed.length) toast({ title: `讀不了：${failed.join('、')}`, tone: 'danger' });
    if (!loaded.length) return;
    let first = '';
    tool.edit((d) => {
      /* 還沒放過照片時，範例全部換掉 */
      if (d.slides.every((s) => !s.image)) d.slides = [];
      const room = MAX_SLIDES - d.slides.length;
      for (const l of loaded.slice(0, room)) {
        const s = newSlide(l.ref);
        first ||= s.id;
        d.slides.push(s);
      }
    });
    if (first) onPick(first);
    if (loaded.some((l) => !l.persisted))
      toast({ title: '有照片沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="照片" persistKey="memory-reel:photos">
        <ImageDrop
          label="一次放好幾張照片"
          hint={`最多 ${MAX_SLIDES} 張，照放進來的順序排。`}
          multiple
          compact
          library="photo"
          onFiles={add}
        />
        <div className="max-h-[38dvh] overflow-auto">
          <PickList
            aria-label="照片"
            data-testid="reel-slides"
            items={slides}
            selectedId={one.id}
            onSelect={onPick}
            onItems={(fn) =>
              tool.edit((d) => {
                fn(d.slides);
              })
            }
            create={() => newSlide()}
            name={(s, k) => s.text.split('\n')[0]?.trim() || s.image?.name || `第 ${k + 1} 張`}
            meta={(s) => (s.image ? `${s.seconds || usual} 秒` : '範例圖')}
            min={1}
            max={MAX_SLIDES}
            addLabel="加一張"
            removeLabel="刪掉選取的"
          />
        </div>
      </Section>
      <Section title={`第 ${i + 1} 張`} persistKey="memory-reel:slide">
        <DocImage
          assets={assets}
          value={one.image}
          maxSide={MAX_SIDE}
          library="photo"
          label="換這一張"
          onChange={(v) =>
            tool.edit((d) => {
              const s = d.slides[i];
              if (s) s.image = v;
            })
          }
        />
        <F.Text label="字幕" rows={2} maxLength={160} testId="reel-text" {...on('text')} />
        <F.Slide
          label="停幾秒"
          hint="0 是照「放映」的設定。"
          min={0}
          max={15}
          step={0.5}
          unit="秒"
          {...on('seconds')}
        />
        <F.Pick label="鏡頭" options={choices(MOVES, MOVE_LABEL)} {...on('move')} />
        <F.Slide label="對準左右" min={0} max={100} {...on('fx')} />
        <F.Slide label="對準上下" min={0} max={100} {...on('fy')} />
      </Section>
    </div>
  );
}
/* ---------- 放映 ---------- */
function ShowTab() {
  const mode = tool.use((d) => d.mode);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="放映方式" persistKey="memory-reel:mode">
        <F.Seg
          label="照片怎麼出現"
          columns={2}
          {...F.on('mode')}
          options={choices(MODES, MODE_LABEL)}
        />
        <F.Seg
          label="畫面比例"
          columns={4}
          {...F.on('ratio')}
          options={choices(RATIO_IDS, RATIO_LABEL)}
        />
        <F.Slide label="一張停幾秒" min={1} max={15} step={0.5} unit="秒" {...F.on('seconds')} />
        <F.Slide label="前後重疊幾秒" min={0} max={4} step={0.1} unit="秒" {...F.on('fade')} />
        {mode === 'dissolve' ? (
          <F.Slide label="鏡頭移動多少" min={0} max={60} unit="%" {...F.on('zoom')} />
        ) : null}
      </Section>
      <Section title="開始與結束" persistKey="memory-reel:ends">
        <F.Switch label="放映前倒數 3、2、1" {...F.on('leader')} />
        <F.Seg
          label="最後一張怎麼結束"
          columns={2}
          {...F.on('last')}
          options={choices(LASTS, LAST_LABEL)}
        />
      </Section>
    </div>
  );
}
function FilmTab() {
  const now = tool.use((d) => JSON.stringify([d.tone, d.film]));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="整組換" persistKey="memory-reel:looks">
        <div className="flex flex-wrap gap-2">
          {Object.entries(LOOKS).map(([key, l]) => {
            const film = { ...noFilm(), ...l.film };
            return (
              <Button
                key={key}
                size="sm"
                aria-pressed={JSON.stringify([l.tone, film]) === now}
                onClick={() =>
                  tool.edit((d) => {
                    d.tone = l.tone;
                    d.film = film;
                  })
                }
              >
                {l.label}
              </Button>
            );
          })}
        </div>
      </Section>
      <Section title="照片的顏色" persistKey="memory-reel:tone">
        <F.Seg label="顏色" columns={3} {...F.on('tone')} options={choices(TONES, TONE_LABEL)} />
        <F.Switch label="慢慢忘記" hint="越後面的照片越沒有顏色。" {...F.on('forget')} />
      </Section>
      <Section title="舊底片" persistKey="memory-reel:film">
        {FILM.map((k: FilmKey) => (
          <F.Slide
            key={k}
            label={FILM_LABEL[k]}
            min={0}
            max={100}
            get={(d) => d.film[k]}
            set={(d, v) => {
              d.film[k] = v;
            }}
          />
        ))}
      </Section>
    </div>
  );
}
function WordsTab() {
  const roll = tool.use((d) => d.roll);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="開頭" persistKey="memory-reel:opening">
        <F.Text
          label="開頭的字"
          hint="空著就直接從照片開始。"
          rows={3}
          maxLength={200}
          {...F.on('opening')}
        />
        <F.Slide label="幾秒" min={1.5} max={12} step={0.5} unit="秒" {...F.on('openSeconds')} />
      </Section>
      <Section title="結尾" persistKey="memory-reel:ending">
        <F.Text
          label="結尾的字"
          hint="空著就沒有。"
          rows={4}
          maxLength={1200}
          {...F.on('ending')}
        />
        <F.Switch label="往上捲" hint="像電影最後的名單。" {...F.on('roll')} />
        <F.Slide
          label="幾秒"
          min={1.5}
          max={roll ? 60 : 15}
          step={0.5}
          unit="秒"
          {...F.on('endSeconds')}
        />
      </Section>
      <Section title="字幕" persistKey="memory-reel:caption">
        <F.Seg
          label="樣子"
          columns={3}
          {...F.on('caption')}
          options={choices(CAPTIONS, CAPTION_LABEL)}
        />
        <F.Slide label="大小" min={50} max={200} step={5} unit="%" {...F.on('captionSize')} />
        <F.Color label="顏色" {...F.on('captionColor')} />
        <F.Seg
          label="字體"
          get={(d) => (d.serif ? 'serif' : 'sans')}
          set={(d, v) => {
            d.serif = v === 'serif';
          }}
          options={[
            { value: 'serif', label: '明體' },
            { value: 'sans', label: '黑體' },
          ]}
        />
      </Section>
      <Section title="影片的名字" persistKey="memory-reel:title">
        <F.Text label="存檔用的名字" maxLength={60} {...F.on('title')} />
      </Section>
    </div>
  );
}
function ChatTab() {
  const on = tool.use((d) => d.chat.on);
  return (
    <Section title="彈幕" persistKey="memory-reel:chat">
      <F.Switch label="放彈幕" {...sub('chat', 'on')} />
      {on ? (
        <>
          <F.Text
            label="自己寫的"
            hint="一行一句。前面寫秒數就在那時候出現，例如「12 等一下」。"
            rows={6}
            maxLength={2000}
            {...sub('chat', 'own')}
          />
          <F.Switch label="只放自己寫的" {...sub('chat', 'onlyOwn')} />
          <F.Slide label="自動的有多少" min={0} max={100} {...sub('chat', 'amount')} />
          <F.Slide label="字的大小" min={50} max={200} step={5} unit="%" {...sub('chat', 'size')} />
          <Button
            icon={<Shuffle />}
            onClick={() =>
              tool.edit((d) => {
                d.chat.seed = (d.chat.seed % 9999) + 1;
              })
            }
          >
            換一批
          </Button>
        </>
      ) : null}
    </Section>
  );
}
/* ---------- 音樂 ---------- */
interface Sound {
  /** 整支影片的聲音 */
  track: PcmAudio | null;
  busy: boolean;
  error: string | null;
}
function MusicTab({ sound }: { sound: Sound }) {
  const from = tool.use((d) => d.music.from);
  const file = tool.use((d) => d.file);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="音樂" persistKey="memory-reel:music">
        <F.Seg
          label="從哪裡來"
          {...sub('music', 'from')}
          options={[
            { value: 'mood', label: '內建配樂' },
            { value: 'file', label: '自己的音檔' },
            { value: 'none', label: '沒有' },
          ]}
        />
        {from === 'mood' ? (
          <>
            <F.Pick
              label="氣氛"
              {...sub('music', 'mood')}
              options={MOOD_IDS.map((v) => ({
                value: v,
                label: `${MOOD_LABEL[v][0]}（${MOOD_LABEL[v][1]}）`,
              }))}
            />
            <F.Num
              label="曲子的編號"
              hint="和「配樂產生器」同一個編號是同一首。"
              min={1}
              max={99999}
              {...sub('music', 'seed')}
            />
            <Button
              icon={<Shuffle />}
              onClick={() =>
                tool.edit((d) => {
                  d.music.seed = 1 + Math.floor(Math.random() * 99999);
                })
              }
            >
              換一首
            </Button>
          </>
        ) : null}
        {from === 'file' ? (
          <>
            <AudioDrop
              sounds="ambience"
              label="把音樂檔拖到這裡"
              aria-label="音樂檔"
              status={file ? { tone: 'success', message: file.name } : null}
              onFile={async (f) => {
                const added = await assets.add(f);
                tool.edit((d) => {
                  d.file = { id: added.id, name: f.name };
                  d.music.start = 0;
                });
              }}
            />
            {file ? (
              <>
                <F.Num
                  label="從第幾秒開始"
                  min={0}
                  max={3600}
                  step={0.5}
                  {...sub('music', 'start')}
                />
                <Button
                  onClick={() =>
                    tool.edit((d) => {
                      d.file = null;
                    })
                  }
                >
                  拿掉音檔
                </Button>
              </>
            ) : null}
          </>
        ) : null}
        {from === 'none' ? null : (
          <F.Slide label="音量" min={0} max={150} step={5} unit="%" {...sub('music', 'volume')} />
        )}
        <F.Slide
          label="放映機的聲音"
          hint="喀喀喀的轉動聲。"
          min={0}
          max={100}
          step={5}
          {...sub('music', 'projector')}
        />
        {sound.busy ? <Notice tone="info">正在準備聲音…</Notice> : null}
        {sound.error ? <Notice tone="danger">{sound.error}</Notice> : null}
      </Section>
    </div>
  );
}
const RECIPE_SECONDS = 60;
let decoded: { id: string; pcm: PcmAudio } | null = null;
async function musicOf(m: ReelDoc['music'], file: ReelDoc['file']): Promise<PcmAudio | null> {
  if (m.from === 'none' || m.volume <= 0) return null;
  if (m.from === 'file') {
    if (!file) return null;
    if (decoded?.id === file.id) return decoded.pcm;
    const blob = await assets.get(file.id);
    if (!blob) throw new Error('找不到音檔，請再放一次。');
    const pcm = await decodeAudio(await blob.arrayBuffer());
    decoded = { id: file.id, pcm };
    return pcm;
  }
  /* 作曲的程式用到才載入 */
  const [bgm, { audioOf }] = await Promise.all([
    import('@/tools/bgm-maker/model'),
    import('@/tools/bgm-maker/session'),
  ]);
  return audioOf({
    ...bgm.recipeOf(bgm.initial()),
    mood: m.mood,
    seed: m.seed,
    seconds: RECIPE_SECONDS,
  });
}
function useSound(seconds: number): Sound {
  const music = useDeferredValue(tool.use((d) => d.music));
  const file = tool.use((d) => d.file);
  const [state, setState] = useState<Sound>({ track: null, busy: true, error: null });
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, busy: true, error: null }));
    /* 拖滑桿時等停下來再算 */
    const wait = setTimeout(async () => {
      let pcm: PcmAudio | null = null;
      let error: string | null = null;
      try {
        pcm = await musicOf(music, file);
      } catch (e) {
        error = e instanceof Error ? e.message : '聲音準備不了。';
      }
      if (!alive) return;
      const quiet = !pcm && !music.projector;
      setState({
        track: quiet
          ? null
          : mixTrack({
              seconds,
              music: pcm,
              loop: music.from === 'mood',
              start: music.from === 'file' ? music.start : 0,
              volume: music.volume / 100,
              projector: music.projector / 100,
            }),
        busy: false,
        error,
      });
    }, 350);
    return () => {
      alive = false;
      clearTimeout(wait);
    };
  }, [music, file, seconds]);
  return state;
}
const player = createAudioPlayer();
const toBuffer = (pcm: PcmAudio): AudioBuffer => {
  const b = new AudioBuffer({
    length: pcm.channels[0]!.length,
    sampleRate: pcm.sampleRate,
    numberOfChannels: pcm.channels.length,
  });
  pcm.channels.forEach((c, i) => {
    b.copyToChannel(c as Float32Array<ArrayBuffer>, i);
  });
  return b;
};
/** 有聲音時照聲音的時間走，沒有時自己跑 */
function useShow(sound: Sound, duration: number, first: number): Playback {
  /* 一開始停在照片上，不是倒數的「3」 */
  const at = useRef<number | null>(first);
  const silent = usePlayback({ duration, autoPlay: false });
  const audio = useAudioPlayback(player);
  const { track } = sound;
  const mine = useRef(silent);
  mine.current = silent;
  useEffect(() => {
    if (sound.busy && !track) return;
    const from = at.current ?? (player.buffer ? player.time() : mine.current.clock.time);
    at.current = null;
    if (!track) {
      player.unload();
      mine.current.onTimeChange(from);
      return;
    }
    const was = player.playing;
    player.use(toBuffer(track));
    player.seek(Math.min(from, pcmDuration(track)));
    if (was) void player.play();
  }, [track, sound.busy]);
  useEffect(() => () => player.pause(), []);
  useEffect(() => {
    if (track) mine.current.pause();
  }, [track]);
  if (!track || !audio.loaded) return silent;
  return {
    ...silent,
    ...audio,
    duration,
    loop: false,
    play: () => void player.play(),
    pause: () => player.pause(),
  };
}
/* ---------- 匯出 ---------- */
function OutputTab({
  clip,
  sound,
  playback,
  name,
}: {
  clip: PictureClip;
  sound: Sound;
  playback: Playback;
  name: string;
}) {
  const [kind, setKind] = useState('movie');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented
        aria-label="要存成什麼"
        value={kind}
        onValueChange={setKind}
        options={[
          { value: 'movie', label: '有聲音的影片' },
          { value: 'motion', label: '動圖' },
        ]}
      />
      {kind === 'movie' ? (
        <ExportPanel
          title="影片"
          formats={[
            {
              id: 'mp4',
              label: 'MP4',
              description: '有聲音，哪裡都能放。',
              animated: true,
            },
          ]}
          defaultSettings={{ format: 'mp4', fps: 30, scale: 1 }}
          fpsOptions={[24, 30, 60]}
          scaleOptions={[0.5, 1, 1.5]}
          baseSize={{ width: clip.width, height: clip.height }}
          resetKey={clip}
          extra={
            <p className="m-0 text-sm text-muted">
              {`長 ${clip.duration.toFixed(1)} 秒，${sound.busy ? '聲音還在準備。' : sound.track ? '有聲音。' : '沒有聲音。'}`}
            </p>
          }
          onExport={(s, ctx) => {
            if (sound.busy) throw new Error('聲音還在準備，等一下再按。');
            return exportClipMovie(
              clip,
              sound.track && { pcm: sound.track, start: 0 },
              { format: 'mp4', fps: s.fps, scale: s.scale, name, fallback: S.name },
              ctx,
            );
          }}
        />
      ) : (
        <>
          <Notice tone="info">動圖沒有聲音，而且長的影片檔案會很大。20 秒以內比較適合。</Notice>
          <PictureMotionExport
            clip={clip}
            name={name}
            playback={playback}
            fps={12}
            fpsOptions={[8, 10, 12, 15, 24]}
            scaleOptions={[0.25, 0.375, 0.5, 1]}
          />
        </>
      )}
    </div>
  );
}

export function App() {
  const d: ReelDoc = useDeferredValue(tool.use((v) => v));
  useAssetCleanup(tool, assets, assetIds);
  const { bitmaps, missing } = useAssetBitmaps(assets, imageIds(d));
  const [id, setId] = useState<string | null>(null);
  /* 音樂的設定不影響畫面 */
  const { music: _m, file: _f, title, ...look } = d;
  const key = JSON.stringify(look);
  const clip = useMemo((): PictureClip => {
    const doc = { ...tool.now(), ...JSON.parse(key) } as ReelDoc;
    const reel = reelFrames(doc, stockOf(doc, bitmaps));
    return {
      width: reel.width,
      height: reel.height,
      duration: reel.plan.duration,
      loop: false,
      frame: reel.frame,
      heavy: true,
    };
  }, [key, bitmaps]);
  const shots = useMemo(
    () =>
      reelFrames({ ...d, chat: { ...d.chat, on: false } }, { photos: [], gray: null, grain: [] })
        .plan,
    [d],
  );
  const sound = useSound(clip.duration);
  const start = shots.shots[1] ?? shots.shots[0]!;
  const playback = useShow(sound, clip.duration, (start.from + start.to) / 2);
  const jump = playback.onTimeChange;
  /* 選一張就跳到那一張 */
  const pick = useCallback(
    (next: string) => {
      setId(next);
      const s = shots.shots[d.slides.findIndex((x) => x.id === next)];
      if (s && !playback.playing) jump(s.from + (s.to - s.from) * 0.5);
    },
    [shots, d.slides, playback.playing, jump],
  );
  const [w, h] = RATIOS[d.ratio];
  const name = title.trim() || S.name;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="photos"
          items={[
            { value: 'photos', label: '照片', content: <PhotosTab id={id} onPick={pick} /> },
            { value: 'show', label: '放映', content: <ShowTab /> },
            { value: 'film', label: '底片', content: <FilmTab /> },
            { value: 'words', label: '文字', content: <WordsTab /> },
            { value: 'chat', label: '彈幕', content: <ChatTab /> },
            { value: 'music', label: '音樂', content: <MusicTab sound={sound} /> },
            {
              value: 'output',
              label: '匯出',
              content: <OutputTab clip={clip} sound={sound} playback={playback} name={name} />,
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          {missing.length ? (
            <Notice tone="warning">有 {missing.length} 張照片找不到了，請重新放。</Notice>
          ) : null}
          <PictureMotionStage
            clip={clip}
            label={`${S.name}預覽`}
            testId="reel-motion"
            playback={playback}
          />
          <p className="m-0 text-sm text-muted" data-testid="reel-below">
            {`${d.slides.length} 張，${clip.duration.toFixed(1)} 秒，${w} × ${h}，${
              sound.busy ? '聲音準備中' : sound.track ? '有聲音' : '沒有聲音'
            }`}
          </p>
        </div>
      }
    />
  );
}
