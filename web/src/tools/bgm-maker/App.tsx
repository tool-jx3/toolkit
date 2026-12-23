/** 配樂產生器：選氣氛 → 自動作曲 → 播放、收藏、匯出 MP3／WAV／MIDI。規格：docs/refactor/specs/bgm-maker.md */
import { Dices, Music, Pause, Play, Star, Trash2, WandSparkles } from 'lucide-react';
import {
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { downloadBlob, safeFileName } from '@/core/files';
import { Button, IconButton, Notice, Section, Select, Tabs, TextInput } from '@/ui';
import { AudioExport } from '@/ui/AudioExport';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { Field } from '@/ui/Field';
import { Slider } from '@/ui/Slider';
import { ThumbChoice } from '@/ui/ThumbChoice';
import { Toggle } from '@/ui/Toggle';
import { Transport } from '@/ui/Transport';
import { useAudioPlayback } from '@/ui/useAudioPlayback';
import { songMidi } from './midi';
import {
  applyBand,
  type BgmDoc,
  BPM_RANGE,
  bandNow,
  bandOf,
  bpmOf,
  choicesOf,
  ENDS,
  isOn,
  kitIn,
  MAX_KEPT,
  mixOf,
  numberOf,
  type Recipe,
  readNumber,
  recipeOf,
  SEEDS,
  songOf,
  tool,
  voiceIn,
} from './model';
import { BAND_IDS, type BandId, JINGLE_IDS, MOOD_IDS, PARTS, type Part } from './moods';
import { songSeconds } from './render';
import { drawRoll, drawThumb, PART_COLOR } from './roll';
import { audioOf, player, playWhenReady, request, useSession } from './session';
import {
  ACCENT_LABEL,
  BAND_LABEL,
  END_LABEL,
  JINGLE_LABEL,
  KEY_NAMES,
  KIT_LABEL,
  MOOD_LABEL,
  PART_LABEL,
  S,
  VOICE_LABEL,
} from './strings';

const F = createDocFields(tool);
const clock = (s: number): string =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const SOUND_LABEL: Readonly<Record<string, string>> = {
  ...VOICE_LABEL,
  ...KIT_LABEL,
  ...ACCENT_LABEL,
};
/* 鼓組與樂器有同名的編號（lofi…），鼓另外查 */
const soundLabel = (p: Part, id: string): string =>
  (p === 'drums' ? (KIT_LABEL as Record<string, string>)[id] : SOUND_LABEL[id]) ?? id;
const moodName = (r: Recipe): string =>
  r.kind === 'bgm' ? MOOD_LABEL[r.mood][0] : JINGLE_LABEL[r.jingle][0];
export const nameOf = (r: Recipe): string => `${moodName(r)}-${numberOf(r)}`;
const MOOD_OPTIONS = MOOD_IDS.map((v) => ({
  value: v,
  label: MOOD_LABEL[v][0],
  description: MOOD_LABEL[v][1],
}));
const JINGLE_OPTIONS = JINGLE_IDS.map((v) => ({
  value: v,
  label: JINGLE_LABEL[v][0],
  description: JINGLE_LABEL[v][1],
}));
const newSeed = () => 1 + Math.floor(Math.random() * SEEDS);
function compose(change: (d: BgmDoc) => void): void {
  playWhenReady();
  tool.edit(change);
}

function SongTab() {
  const kind = tool.use((d) => d.kind);
  const mood = tool.use((d) => d.mood);
  const jingle = tool.use((d) => d.jingle);
  const end = tool.use((d) => d.end);
  const short = tool.use((d) => d.short);
  const auto = tool.use((d) => bpmOf({ ...recipeOf(d), bpm: 0 }));
  const bpm = tool.use((d) => d.bpm);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="作什麼" persistKey="bgm-maker:kind">
        <F.Seg
          label="種類"
          {...F.on('kind')}
          options={[
            { value: 'bgm', label: '配樂' },
            { value: 'jingle', label: '短曲' },
          ]}
        />
        {kind === 'bgm' ? (
          <ThumbChoice
            aria-label="氣氛"
            options={MOOD_OPTIONS}
            value={mood}
            onValueChange={(v) =>
              compose((d) => {
                d.mood = v;
              })
            }
            draw={drawThumb}
            thumbWidth={192}
            thumbHeight={96}
            minItemWidth={104}
            stillTime={1}
            renderMeta={(o) => o.description}
          />
        ) : (
          <ThumbChoice
            aria-label="短曲的種類"
            options={JINGLE_OPTIONS}
            value={jingle}
            onValueChange={(v) =>
              compose((d) => {
                d.jingle = v;
              })
            }
            draw={drawThumb}
            thumbWidth={192}
            thumbHeight={96}
            minItemWidth={104}
            stillTime={1}
            renderMeta={(o) => o.description}
          />
        )}
      </Section>
      <Section title="長度與速度" persistKey="bgm-maker:length">
        {kind === 'bgm' ? (
          <>
            <F.Slide
              label="長度"
              hint="照小節湊整，會差幾秒。"
              min={10}
              max={300}
              step={5}
              unit="秒"
              {...F.on('seconds')}
            />
            <F.Seg
              label="結尾"
              hint="當 BGM 一直播就選循環；剪影片選另外兩種。"
              {...F.on('end')}
              options={ENDS.map((v) => ({ value: v, label: END_LABEL[v] }))}
            />
            {end !== 'loop' && <F.Switch label="前面加前奏" {...F.on('intro')} />}
          </>
        ) : (
          <>
            <F.Switch
              label="指定長度"
              get={(d) => d.short > 0}
              set={(d, v) => {
                d.short = v ? 5 : 0;
              }}
            />
            {short > 0 && (
              <F.Slide
                label="總長"
                hint="拉長時前面會多一段鋪陳，縮短時收掉尾音。"
                min={1.5}
                max={15}
                step={0.5}
                unit="秒"
                {...F.on('short')}
              />
            )}
          </>
        )}
        <F.Switch
          label="自訂速度"
          hint={bpm ? undefined : `現在照建議：每分鐘 ${auto} 拍`}
          get={(d) => d.bpm > 0}
          set={(d, v) => {
            d.bpm = v ? bpmOf({ ...recipeOf(d), bpm: 0 }) : 0;
          }}
        />
        {bpm > 0 && (
          <F.Slide
            label="速度"
            min={BPM_RANGE[0]}
            max={BPM_RANGE[1]}
            unit="拍／分"
            {...F.on('bpm')}
          />
        )}
        <F.Pick
          label="調"
          get={(d) => String(d.key)}
          set={(d, v) => {
            d.key = Number(v);
          }}
          options={[
            { value: '-1', label: '隨曲子' },
            ...KEY_NAMES.map((n, i) => ({ value: String(i), label: n })),
          ]}
        />
      </Section>
    </div>
  );
}

function PartRow({ part }: { part: Part }) {
  const r = tool.use((d) => d);
  const on = isOn(r, part);
  const auto =
    part === 'accent'
      ? '隨曲子'
      : `建議：${soundLabel(part, part === 'drums' ? bandOf(r).drums : bandOf(r)[part])}`;
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-surface-2 p-3">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="size-3 shrink-0 rounded-full"
          style={{ background: PART_COLOR[part] }}
        />
        <strong className="min-w-0 flex-1 truncate text-sm">{PART_LABEL[part]}</strong>
        <Toggle
          aria-label={`${PART_LABEL[part]}：開`}
          checked={on}
          onCheckedChange={(v) =>
            tool.edit((d) => {
              d.parts[part].state = v ? 'on' : 'off';
            })
          }
        />
      </div>
      {on && (
        <>
          <Select
            aria-label={`${PART_LABEL[part]}的${part === 'drums' ? '鼓組' : '聲音'}`}
            value={r.parts[part].voice || 'auto'}
            onValueChange={(v) =>
              tool.edit((d) => {
                d.parts[part].voice = v === 'auto' ? '' : v;
              })
            }
            options={[
              { value: 'auto', label: auto },
              ...choicesOf(part).map((v) => ({ value: v, label: soundLabel(part, v) })),
            ]}
          />
          <Slider
            aria-label={`${PART_LABEL[part]}的音量`}
            min={0}
            max={150}
            step={5}
            unit="%"
            value={r.parts[part].volume}
            onChange={tool.gesture.live((v: number) =>
              tool.edit((d) => {
                d.parts[part].volume = v;
              }),
            )}
            onCommit={tool.gesture.commit}
          />
        </>
      )}
    </div>
  );
}
function BandTab() {
  const band = tool.use(bandNow);
  const kind = tool.use((d) => d.kind);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="樂器" persistKey="bgm-maker:band">
        <Field label="一次全部換掉">
          <Select
            value={band}
            onValueChange={(v) => {
              if (v !== 'custom') tool.edit((d) => applyBand(d, v as BandId | 'auto'));
            }}
            options={[
              { value: 'auto', label: '照氣氛建議' },
              ...(band === 'custom' ? [{ value: 'custom', label: '自己配的' }] : []),
              ...BAND_IDS.map((v) => ({ value: v, label: BAND_LABEL[v] })),
            ]}
          />
        </Field>
        {PARTS.map((p) => (
          <PartRow key={p} part={p} />
        ))}
      </Section>
      <Section title="其他" persistKey="bgm-maker:mix">
        {kind === 'bgm' && (
          <F.Seg
            label="點綴音多常出現"
            get={(d) => String(d.often)}
            set={(d, v) => {
              d.often = Number(v);
            }}
            options={[
              { value: '0', label: '偶爾' },
              { value: '1', label: '普通' },
              { value: '2', label: '常常' },
            ]}
          />
        )}
        <F.Slide label="殘響" min={0} max={200} step={10} unit="%" {...F.on('reverb')} />
      </Section>
    </div>
  );
}

function KeptTab() {
  const kept = tool.use((d) => d.kept);
  const now = tool.use((d) => JSON.stringify(recipeOf(d)));
  return (
    <Section title="收藏的曲子" persistKey="bgm-maker:kept">
      {!kept.length && (
        <p className="m-0 text-sm text-muted">
          聽到喜歡的，按「收藏這一首」留下來。一場團要用的收集好，可以一次下載。
        </p>
      )}
      {kept.map((k, i) => (
        <div key={k.id} className="flex min-w-0 items-center gap-2">
          <IconButton
            label={`換成「${k.name}」`}
            icon={<Play />}
            variant={JSON.stringify(k.recipe) === now ? 'primary' : undefined}
            onClick={() => compose((d) => Object.assign(d, structuredClone(k.recipe)))}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <TextInput
              aria-label={`第 ${i + 1} 首的名稱`}
              value={k.name}
              maxLength={60}
              onFocus={tool.gesture.begin}
              onBlur={tool.gesture.commit}
              onChange={(e) =>
                tool.edit((d) => {
                  d.kept[i]!.name = e.target.value;
                })
              }
            />
            <span className="truncate text-xs text-muted">{nameOf(k.recipe)}</span>
          </div>
          <IconButton
            label={`刪除「${k.name}」`}
            icon={<Trash2 />}
            onClick={() =>
              tool.edit((d) => {
                d.kept.splice(i, 1);
              })
            }
          />
        </div>
      ))}
    </Section>
  );
}

function OutputTab() {
  const doc = tool.use((d) => d);
  const r = useMemo(() => recipeOf(doc), [doc]);
  const name = doc.title.trim() || nameOf(r);
  const loops = (x: Recipe) => x.kind === 'bgm' && x.end === 'loop';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="聲音" persistKey="bgm-maker:audio">
        <F.Text label="檔名" placeholder={nameOf(r)} maxLength={60} {...F.on('title')} />
        <AudioExport
          current={{ name, build: () => audioOf(r), loop: loops(r) }}
          bundle={
            doc.kept.length
              ? {
                  label: `下載全部收藏（${doc.kept.length} 首，ZIP）`,
                  name: '配樂',
                  build: () =>
                    doc.kept.map((k) => ({
                      name: k.name.trim() || nameOf(k.recipe),
                      build: () => audioOf(k.recipe),
                      loop: loops(k.recipe),
                    })),
                }
              : undefined
          }
          testId="bgm-audio"
        />
        {loops(r) && (
          <p className="m-0 text-xs text-muted">
            循環的曲子首尾相接。WAV 裡寫了循環點，遊戲引擎讀得到。
          </p>
        )}
      </Section>
      <Section title="MIDI" persistKey="bgm-maker:midi">
        <p className="m-0 text-sm text-muted">只有音符沒有聲音，每個聲部一軌，給編曲軟體改。</p>
        <Button
          icon={<Music />}
          data-testid="bgm-midi"
          onClick={() => {
            const bytes = songMidi(songOf(r), name, mixOf(r).voices, PART_LABEL, (p) => isOn(r, p));
            downloadBlob(
              new Blob([bytes as BlobPart], { type: 'audio/midi' }),
              `${safeFileName(name)}.mid`,
            );
          }}
        >
          下載 MIDI
        </Button>
      </Section>
    </div>
  );
}

function Roll({ recipe, seconds }: { recipe: Recipe; seconds: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const song = useMemo(() => songOf(recipe), [recipe]);
  useLayoutEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (c && ctx) drawRoll(ctx, c.width, c.height, song, (p) => isOn(recipe, p));
  }, [song, recipe]);
  /* 圖只到最後一拍，後面的尾音不在圖上 */
  const body = (song.beats * 60) / song.bpm;
  useEffect(() => {
    let raf = 0;
    const move = () => {
      if (head.current)
        head.current.style.left = `${Math.min(100, (player.time() / Math.max(0.1, body)) * 100)}%`;
      raf = requestAnimationFrame(move);
    };
    move();
    return () => cancelAnimationFrame(raf);
  }, [body]);
  const seek = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const box = e.currentTarget.getBoundingClientRect();
      player.seek(Math.min(seconds, Math.max(0, ((e.clientX - box.left) / box.width) * body)));
    },
    [body, seconds],
  );
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div
        className="relative cursor-pointer touch-pan-y overflow-hidden rounded-md border border-border"
        onPointerDown={seek}
        onPointerMove={(e) => {
          if (e.buttons & 1) seek(e);
        }}
      >
        <canvas
          ref={canvas}
          width={1600}
          height={520}
          role="img"
          aria-label={`${nameOf(recipe)}的音符圖，按一下跳到那裡`}
          className="block h-auto w-full"
          data-testid="bgm-roll"
        />
        <div
          ref={head}
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white"
          style={{ left: 0 }}
        />
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {PARTS.map((p) => (
          <span
            key={p}
            className="flex items-center gap-1.5"
            style={{ opacity: isOn(recipe, p) ? 1 : 0.45 }}
          >
            <span className="size-2.5 rounded-full" style={{ background: PART_COLOR[p] }} />
            {PART_LABEL[p]}
          </span>
        ))}
      </div>
    </div>
  );
}
function NumberField() {
  const number = tool.use(numberOf);
  const [text, setText] = useState(number);
  useEffect(() => setText(number), [number]);
  const apply = () => {
    const n = readNumber(text);
    if (!n) setText(number);
    else if (n.seed !== tool.now().seed || n.tune !== tool.now().tune)
      compose((d) => Object.assign(d, n));
  };
  return (
    <div className="flex items-center gap-2 text-sm text-muted">
      編號
      <TextInput
        aria-label="編號"
        className="w-28"
        value={text}
        inputMode="numeric"
        maxLength={10}
        data-testid="bgm-number"
        onChange={(e) => setText(e.target.value)}
        onBlur={apply}
        onKeyDown={(e) => {
          if (e.key === 'Enter') apply();
        }}
      />
    </div>
  );
}

export function App() {
  const doc = tool.use((d) => d);
  const key = JSON.stringify(recipeOf(doc));
  const recipe = useMemo(() => JSON.parse(key) as Recipe, [key]);
  const song = useMemo(() => songOf(recipe), [recipe]);
  const { busy, error, ready } = useSession();
  const playback = useAudioPlayback(player);
  useEffect(() => request(recipe), [recipe]);
  useEffect(() => () => player.pause(), []);
  const seconds = songSeconds(song);
  const kept = doc.kept.some((k) => JSON.stringify(k.recipe) === key);
  const facts = [
    `${KEY_NAMES[song.key]} ${song.minor ? '小調' : '大調'}`,
    `每分鐘 ${Math.round(song.bpm)} 拍`,
    `${clock(seconds)}`,
    ...(recipe.kind === 'bgm' ? [END_LABEL[recipe.end]] : []),
  ];
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      shortcuts={[
        { keys: 'space', label: '播放／暫停', group: '播放', handler: () => playback.toggle() },
      ]}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="song"
          items={[
            { value: 'song', label: '曲子', content: <SongTab /> },
            { value: 'band', label: '樂器', content: <BandTab /> },
            { value: 'kept', label: '收藏', content: <KeptTab /> },
            { value: 'output', label: '匯出', content: <OutputTab /> },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex min-w-0 flex-wrap items-end justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="m-0 text-xl font-bold">{moodName(recipe)}</h2>
              <p className="m-0 text-sm text-muted" data-testid="bgm-facts">
                {facts.join('・')}
              </p>
            </div>
            <NumberField />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              icon={<Dices />}
              data-testid="bgm-new"
              onClick={() =>
                compose((d) => {
                  d.seed = newSeed();
                  d.tune = 0;
                })
              }
            >
              作一首新的
            </Button>
            <Button
              icon={<WandSparkles />}
              onClick={() =>
                compose((d) => {
                  d.tune = (d.tune % 999) + 1;
                })
              }
            >
              只換旋律
            </Button>
            <Button
              icon={playback.playing ? <Pause /> : <Play />}
              disabled={!ready}
              data-testid="bgm-play"
              onClick={playback.toggle}
            >
              {playback.playing ? '暫停' : '播放'}
            </Button>
            <Button
              icon={<Star />}
              disabled={kept || doc.kept.length >= MAX_KEPT}
              onClick={() =>
                tool.edit((d) => {
                  d.kept.push({
                    id: crypto.randomUUID(),
                    name: nameOf(recipe),
                    recipe: structuredClone(recipe),
                  });
                })
              }
            >
              {kept ? '已收藏' : '收藏這一首'}
            </Button>
            {song.loop && (
              <Button
                disabled={!ready}
                onClick={() => void player.play(Math.max(0, player.duration - 4))}
              >
                聽接縫
              </Button>
            )}
          </div>
          {error && <Notice tone="danger">{error}</Notice>}
          <Roll recipe={recipe} seconds={seconds} />
          <Transport {...playback} fps={1} formatTime={clock} disabled={!ready} />
          <p className="m-0 min-h-5 text-sm text-muted" data-testid="bgm-status" role="status">
            {busy ? '正在準備聲音…' : `${voiceNames(recipe)}`}
          </p>
        </div>
      }
    />
  );
}
const voiceNames = (r: Recipe): string =>
  [
    ...(['melody', 'chords', 'pad', 'bass'] as const)
      .filter((p) => isOn(r, p))
      .map((p) => VOICE_LABEL[voiceIn(r, p)]),
    ...(isOn(r, 'drums') ? [KIT_LABEL[kitIn(r)]] : []),
  ]
    .filter((v, i, a) => a.indexOf(v) === i)
    .join('、');
