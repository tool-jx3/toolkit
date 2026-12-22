/**
 * 錄音道具：錄一段話或放一個音檔，變成電話、答錄機、老收音機、怪物…，存成 MP3 或 WAV。
 * 規格：docs/refactor/specs/voice-fx.md。
 */
import { Download, Mic, Play, Scissors, Square, Trash2, VolumeX } from 'lucide-react';
import { type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { importAssetFiles, referencedAssetIds } from '@/core/assets';
import { type PcmAudio, wavBlob } from '@/core/audio';
import { AMBIENCE_CATEGORIES, ambienceSound, soundsInCategory } from '@/core/audio/ambience';
import { encodeMp3 } from '@/core/audio/mp3';
import { downloadBlob, safeFileName } from '@/core/files';
import {
  AudioDrop,
  Button,
  Chips,
  Field,
  IconButton,
  Notice,
  NumberInput,
  Section,
  Segmented,
  Tabs,
  Transport,
  useAudioPlayback,
  usePlaybackTime,
  useToast,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import type { PlaybackClock } from '@/ui/usePlayback';
import {
  assets,
  type Cue,
  type Fx,
  LIMITS,
  MAX_REGIONS,
  MAX_SECONDS,
  matchPreset,
  type NoiseKind,
  PRESETS,
  presetFx,
  type Region,
  tool,
} from './model';
import {
  canRecord,
  finished,
  load,
  PEAKS,
  player,
  playRange,
  record,
  requestRender,
  stopRecord,
  syncSource,
  takeBlob,
  useSession,
} from './session';

const F = createDocFields(tool);
const fx = <K extends keyof Fx>(k: K) => ({
  get: (d: { fx: Fx }): Fx[K] => d.fx[k],
  set: (d: { fx: Fx }, v: Fx[K]) => {
    d.fx[k] = v;
  },
});
const range = (k: keyof typeof LIMITS, step = 1) => ({
  min: LIMITS[k][0],
  max: LIMITS[k][1],
  step,
});

const USAGE = [
  '按「錄音」用麥克風錄一段（最長 3 分鐘），或放一個音檔。錄音只留在這個瀏覽器，不會上傳。',
  '「效果」分頁選一種，再微調；播放中改設定會接著播新的版本。',
  '在「原本的聲音」的波形上拖曳選一段：「只留這段」剪掉前後，「消音」用嗶聲、靜音或雜訊蓋掉（例如被抹去的名字）。',
  '「背景」分頁加底噪、環境音與提示音（電話的嘟嘟聲、答錄機的嗶聲）。',
  '「匯出」存成 MP3（CCFOLIA 可以放）或 WAV。',
];

const clock = (t: number) => {
  const s = Math.max(0, t);
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
};

/* ---------- 波形 ---------- */

function wavePath(peaks: Float32Array): string {
  let top = '';
  let low = '';
  for (let i = 0; i < peaks.length; i++) {
    const h = Math.max(0.6, (peaks[i] as number) * 46);
    top += `${i ? 'L' : 'M'}${i} ${(50 - h).toFixed(1)}`;
    low = `L${i} ${(50 + h).toFixed(1)}${low}`;
  }
  return `${top}${low}Z`;
}

function Playhead({ time, duration }: { time: PlaybackClock; duration: number }) {
  const t = usePlaybackTime(time);
  return (
    <span
      className="pointer-events-none absolute inset-y-0 w-0.5 bg-danger"
      style={{ left: `${duration > 0 ? Math.min(100, (t / duration) * 100) : 0}%` }}
    />
  );
}

function SourceWave({
  sel,
  setSel,
}: {
  sel: [number, number] | null;
  setSel: (v: [number, number] | null) => void;
}) {
  const source = useSession((s) => s.source);
  const trim = tool.use((d) => d.trim);
  const regions = tool.use((d) => d.regions);
  const box = useRef<HTMLDivElement>(null);
  const start = useRef<number | null>(null);
  const path = useMemo(() => (source ? wavePath(source.peaks) : ''), [source]);
  if (!source) return null;
  const { seconds } = source;
  const pct = (t: number) => `${Math.min(100, Math.max(0, (t / seconds) * 100))}%`;
  const at = (e: PointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    return r ? Math.min(seconds, Math.max(0, ((e.clientX - r.left) / r.width) * seconds)) : 0;
  };
  const end = trim.to > 0 ? trim.to : seconds;
  return (
    <div
      ref={box}
      role="img"
      aria-label={`原本的聲音，${clock(seconds)}`}
      data-testid="voice-source"
      className="relative h-24 cursor-text touch-pan-y select-none overflow-hidden rounded-md border border-border bg-surface-2"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        start.current = at(e);
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const a = start.current;
        if (a === null) return;
        const b = at(e);
        if (Math.abs(a - b) > seconds * 0.004) setSel([Math.min(a, b), Math.max(a, b)]);
      }}
      onPointerUp={(e) => {
        const a = start.current;
        start.current = null;
        if (a !== null && Math.abs(a - at(e)) <= seconds * 0.004) setSel(null);
      }}
      onPointerCancel={() => {
        start.current = null;
      }}
    >
      <svg
        className="absolute inset-0 size-full"
        viewBox={`0 0 ${PEAKS} 100`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d={path} className="fill-muted" />
      </svg>
      <span className="absolute inset-y-0 left-0 bg-surface/80" style={{ width: pct(trim.from) }} />
      <span className="absolute inset-y-0 right-0 bg-surface/80" style={{ left: pct(end) }} />
      {regions.map((r) => (
        <span
          key={`${r.from}-${r.to}-${r.kind}`}
          className="absolute inset-y-0 bg-danger/35"
          style={{ left: pct(r.from), width: pct(r.to - r.from) }}
        />
      ))}
      {sel ? (
        <span
          className="absolute inset-y-0 border-x-2 border-accent bg-accent/25"
          style={{ left: pct(sel[0]), width: pct(sel[1] - sel[0]) }}
        />
      ) : null}
    </div>
  );
}

const REGION_LABEL: Record<Region['kind'], string> = { beep: '嗶聲', mute: '靜音', static: '雜訊' };

function SourceEditor() {
  const toast = useToast();
  const source = useSession((s) => s.source);
  const missing = useSession((s) => s.missing);
  const loading = useSession((s) => s.loading);
  const name = tool.use((d) => d.source?.name);
  const trim = tool.use((d) => d.trim);
  const [sel, setSel] = useState<[number, number] | null>(null);
  const [kind, setKind] = useState<Region['kind']>('beep');
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換了聲音就取消選取
  useEffect(() => setSel(null), [source?.key]);
  const trimmed = trim.from > 0 || trim.to > 0;
  const edge = (i: 0 | 1) => (v: number) =>
    setSel((s) => {
      const n: [number, number] = [...(s ?? [0, source?.seconds ?? 0])];
      n[i] = v;
      return n[1] - n[0] > 0.02 ? n : s;
    });
  return (
    <section className="flex min-w-0 flex-col gap-2" aria-label="原本的聲音">
      <h2 className="m-0 text-sm font-semibold">
        原本的聲音
        <span className="ml-2 font-normal text-muted">
          {name || '示範聲音（程式合成的）'}
          {source ? `，${clock(source.seconds)}` : ''}
        </span>
      </h2>
      {missing ? (
        <Notice tone="warning">這個瀏覽器找不到這段錄音，請重新錄或再放一次檔案。</Notice>
      ) : loading ? (
        <Notice tone="progress">正在讀聲音…</Notice>
      ) : null}
      <SourceWave sel={sel} setSel={setSel} />
      {sel && source ? (
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-28">
            <Field label="從">
              <NumberInput
                value={Math.round(sel[0] * 100) / 100}
                onChange={edge(0)}
                min={0}
                max={source.seconds}
                step={0.05}
                unit="秒"
              />
            </Field>
          </div>
          <div className="w-28">
            <Field label="到">
              <NumberInput
                value={Math.round(sel[1] * 100) / 100}
                onChange={edge(1)}
                min={0}
                max={source.seconds}
                step={0.05}
                unit="秒"
              />
            </Field>
          </div>
          <Button icon={<Play />} onClick={() => void playRange(sel[0], sel[1])}>
            聽這段
          </Button>
          <Button
            icon={<Scissors />}
            onClick={() => {
              tool.edit((d) => {
                d.trim = { from: sel[0], to: sel[1] };
              });
              setSel(null);
            }}
          >
            只留這段
          </Button>
          <Button
            icon={<VolumeX />}
            onClick={() => {
              if (tool.now().regions.length >= MAX_REGIONS) {
                toast({ title: `最多消音 ${MAX_REGIONS} 段`, tone: 'warning' });
                return;
              }
              tool.edit((d) => {
                d.regions.push({ from: sel[0], to: sel[1], kind });
                d.regions.sort((a, b) => a.from - b.from);
              });
              setSel(null);
            }}
          >
            消音
          </Button>
          <Segmented<Region['kind']>
            aria-label="消音用什麼蓋掉"
            value={kind}
            onValueChange={setKind}
            options={(['beep', 'mute', 'static'] as const).map((v) => ({
              value: v,
              label: REGION_LABEL[v],
            }))}
          />
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <p className="m-0 text-xs text-muted">在波形上拖曳選一段，可以剪掉前後或消音。</p>
          {source ? (
            <Button size="sm" onClick={() => setSel([0, Math.min(source.seconds, 1)])}>
              用數字選一段
            </Button>
          ) : null}
          {trimmed ? (
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.trim = { from: 0, to: 0 };
                })
              }
            >
              還原剪掉的部分
            </Button>
          ) : null}
        </div>
      )}
      <Regions />
    </section>
  );
}

function Regions() {
  const regions = tool.use((d) => d.regions);
  if (!regions.length) return null;
  return (
    <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="消音的段落">
      {regions.map((r, i) => (
        <li
          key={`${r.from}-${r.to}-${r.kind}`}
          className="flex items-center gap-1 rounded-md border border-border bg-surface pl-2 text-xs"
        >
          {clock(r.from)}～{clock(r.to)} {REGION_LABEL[r.kind]}
          <IconButton
            size="sm"
            label={`拿掉 ${clock(r.from)} 的消音`}
            icon={<Trash2 />}
            onClick={() =>
              tool.edit((d) => {
                d.regions.splice(i, 1);
              })
            }
          />
        </li>
      ))}
    </ul>
  );
}

function ResultPlayer() {
  const peaks = useSession((s) => s.peaks);
  const result = useSession((s) => s.result);
  const which = useSession((s) => s.playing);
  const source = useSession((s) => s.source);
  const rendering = useSession((s) => s.rendering);
  const error = useSession((s) => s.error);
  const playback = useAudioPlayback(player);
  const shown = which === 'result' ? peaks : source?.peaks;
  const path = useMemo(() => (shown ? wavePath(shown) : ''), [shown]);
  return (
    <section className="flex min-w-0 flex-col gap-2" aria-label="成品">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="m-0 text-sm font-semibold">成品</h2>
        <Segmented<'result' | 'source'>
          aria-label="聽哪一個"
          value={which}
          onValueChange={(v) => {
            const was = player.playing;
            load(v);
            if (was) void player.play(0);
          }}
          options={[
            { value: 'result', label: '加了效果' },
            { value: 'source', label: '原本的' },
          ]}
        />
        <span className="text-xs text-muted" data-testid="voice-status" data-busy={rendering}>
          {rendering
            ? '處理中…'
            : result
              ? clock((result.channels[0]?.length ?? 0) / result.sampleRate)
              : ''}
        </span>
      </div>
      <div className="relative h-36 overflow-hidden rounded-md border border-border bg-surface-2">
        <svg
          className="absolute inset-0 size-full"
          viewBox={`0 0 ${PEAKS} 100`}
          preserveAspectRatio="none"
          role="img"
          aria-label="成品的波形"
          data-testid="voice-result"
        >
          <path d={path} className="fill-accent" />
        </svg>
        <Playhead time={playback.clock} duration={playback.duration} />
      </div>
      <Transport {...playback} fps={10} formatTime={clock} />
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </section>
  );
}

/* ---------- 設定 ---------- */

function VoiceTab() {
  const toast = useToast();
  const recording = useSession((s) => s.recording);
  const source = tool.use((d) => d.source);
  const [failed, setFailed] = useState<string | null>(null);
  const take = async (blob: Blob, name: string) => {
    try {
      const { cut, persisted } = await takeBlob(blob, name);
      setFailed(null);
      if (cut) toast({ title: '超過 3 分鐘，只留前 3 分鐘', tone: 'warning' });
      if (!persisted) toast({ title: '這段聲音沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
    } catch (e) {
      setFailed(e instanceof Error && e.message ? e.message : '讀不了這個檔案。');
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="錄音" persistKey="voice-fx:record">
        {recording ? (
          <>
            <div className="flex items-center gap-3">
              <span className="font-mono text-lg" data-testid="voice-time">
                {clock(recording.seconds)}
              </span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
                <span
                  className="block h-full bg-danger"
                  style={{ width: `${Math.round(recording.level * 100)}%` }}
                />
              </span>
            </div>
            <Button variant="primary" icon={<Square />} onClick={stopRecord}>
              停止
            </Button>
          </>
        ) : (
          <Button
            variant="primary"
            icon={<Mic />}
            disabled={!canRecord()}
            onClick={async () => {
              try {
                const blob = await record();
                await take(blob, '錄音');
              } catch (e) {
                const denied = e instanceof DOMException && e.name === 'NotAllowedError';
                setFailed(
                  denied
                    ? '瀏覽器沒有讓這個網頁用麥克風。請在網址列旁邊的設定打開，再按一次。'
                    : e instanceof DOMException && e.name === 'NotFoundError'
                      ? '找不到麥克風。'
                      : '錄音沒有成功，請再試一次。',
                );
              }
            }}
          >
            錄音
          </Button>
        )}
        <p className="m-0 text-xs text-muted">
          最長 {MAX_SECONDS / 60} 分鐘。錄音只留在這個瀏覽器，不會上傳。
        </p>
        <AudioDrop
          label="把音檔拖到這裡"
          buttonLabel="選擇音檔"
          onFile={(f) => void take(f, f.name)}
          onReject={() => setFailed('這不是音檔。')}
          aria-label="音檔"
        />
        {failed ? <Notice tone="danger">{failed}</Notice> : null}
        {source ? (
          <Button
            icon={<Trash2 />}
            onClick={() =>
              tool.edit((d) => {
                d.source = null;
                d.trim = { from: 0, to: 0 };
                d.regions = [];
              })
            }
          >
            拿掉，換回示範聲音
          </Button>
        ) : null}
      </Section>
    </div>
  );
}

function FxTab() {
  const now = tool.use((d) => d.fx);
  const on = matchPreset(now);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="種類" persistKey="voice-fx:preset">
        <Chips
          aria-label="效果的種類"
          items={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          value={on ?? undefined}
          onPick={(id) =>
            tool.edit((d) => {
              d.fx = presetFx(id);
            })
          }
        />
      </Section>
      <Section title="聲線" persistKey="voice-fx:voice">
        <F.Slide label="音高" {...range('pitch', 0.5)} unit="半音" {...fx('pitch')} />
        <F.Slide
          label="速度"
          hint="只變快慢，音高不變。"
          {...range('speed', 0.02)}
          unit="倍"
          {...fx('speed')}
        />
        <F.Slide label="低八度的疊聲" {...range('octave')} {...fx('octave')} />
        <F.Slide label="好幾個人一起說" {...range('choir')} {...fx('choir')} />
        <F.Slide label="機器人" {...range('robot')} {...fx('robot')} />
        {now.robot > 0 ? (
          <F.Slide label="機器人的震動" {...range('robotHz')} unit="Hz" {...fx('robotHz')} />
        ) : null}
        <F.Switch label="倒著播" {...fx('reverse')} />
      </Section>
      <Section title="機器" persistKey="voice-fx:machine">
        <F.Slide
          label="切掉低音"
          hint="越高越像電話。"
          {...range('lowCut', 10)}
          unit="Hz"
          {...fx('lowCut')}
        />
        <F.Slide
          label="切掉高音"
          hint="越低越悶。"
          {...range('highCut', 100)}
          unit="Hz"
          {...fx('highCut')}
        />
        <F.Slide label="破音" {...range('drive')} {...fx('drive')} />
        <F.Slide label="數位雜訊" {...range('crush')} {...fx('crush')} />
        <F.Slide label="轉速不穩" {...range('wobble')} {...fx('wobble')} />
        <F.Slide label="斷訊" {...range('dropout')} {...fx('dropout')} />
      </Section>
      <Section title="空間" persistKey="voice-fx:space">
        <F.Slide label="殘響" {...range('reverb')} {...fx('reverb')} />
        <F.Slide label="空間大小" {...range('reverbSize')} {...fx('reverbSize')} />
        <F.Switch label="殘響倒著來" hint="聲音還沒開始，尾音先到。" {...fx('reverbBack')} />
        <F.Slide label="回音" {...range('echo')} {...fx('echo')} />
        <F.Slide label="回音的間隔" {...range('echoMs', 10)} unit="毫秒" {...fx('echoMs')} />
      </Section>
    </div>
  );
}

const NOISE_LABEL: { value: NoiseKind; label: string }[] = [
  { value: 'none', label: '沒有' },
  { value: 'hiss', label: '錄音帶' },
  { value: 'static', label: '收音機' },
  { value: 'crackle', label: '唱片' },
  { value: 'hum', label: '電源' },
];
const CUE_LABEL: { value: Cue; label: string; description: string }[] = [
  { value: 'none', label: '沒有', description: '直接開始、直接結束。' },
  { value: 'phone', label: '電話', description: '響一聲、接起來；最後掛斷與嘟嘟聲。' },
  { value: 'machine', label: '答錄機', description: '嗶一聲開始，嗶一聲結束。' },
  { value: 'radio', label: '對講機', description: '按下與放開通話鈕的雜訊。' },
  { value: 'tape', label: '錄音機', description: '按鍵的聲音。' },
];

function BackTab() {
  const ambience = tool.use((d) => d.ambience);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="底噪與提示音" persistKey="voice-fx:noise">
        <F.Pick<NoiseKind> label="底噪" options={NOISE_LABEL} {...fx('noise')} />
        <F.Slide label="底噪的大小" {...range('noiseLevel')} {...fx('noiseLevel')} />
        <F.Pick<Cue> label="開頭與結尾" options={CUE_LABEL} testId="voice-cue" {...fx('cue')} />
      </Section>
      <Section title="環境音" persistKey="voice-fx:ambience">
        <F.Pick<string>
          label="種類"
          hint="和環境音混音器同一組，都是程式合成的。"
          testId="voice-ambience"
          get={(d) => d.ambience || 'none'}
          set={(d, v) => {
            d.ambience = v === 'none' ? '' : v;
          }}
          options={[
            { value: 'none', label: '沒有' },
            ...AMBIENCE_CATEGORIES.map((c) => ({
              label: c.label,
              options: soundsInCategory(c.id).map((s) => ({ value: s.id, label: s.label })),
            })),
          ]}
        />
        {ambience ? (
          <F.Slide
            label={`${ambienceSound(ambience)?.label ?? '環境音'}的大小`}
            min={0}
            max={100}
            {...F.on('ambienceLevel')}
          />
        ) : null}
      </Section>
    </div>
  );
}

async function encode(pcm: PcmAudio, format: 'mp3' | 'wav', kbps: number): Promise<Blob> {
  if (format === 'wav') return wavBlob(pcm);
  const bytes = await encodeMp3(pcm, { kbps });
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'audio/mpeg' });
}

function ExportTab() {
  const toast = useToast();
  const d = tool.use((x) => x);
  const result = useSession((s) => s.result);
  const [busy, setBusy] = useState(false);
  const seconds = result ? (result.channels[0]?.length ?? 0) / result.sampleRate : 0;
  const size = d.format === 'mp3' ? (seconds * Number(d.kbps)) / 8 / 1000 : (seconds * 88.2) / 1000;
  const preset = PRESETS.find((p) => p.id === matchPreset(d.fx))?.label ?? '自訂';
  const base = (d.source?.name ?? '示範聲音').replace(/\.[a-z0-9]{2,4}$/i, '');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="匯出" persistKey="voice-fx:export">
        <F.Seg
          label="格式"
          {...F.on('format')}
          options={[
            { value: 'mp3', label: 'MP3' },
            { value: 'wav', label: 'WAV' },
          ]}
        />
        {d.format === 'mp3' ? (
          <F.Seg
            label="品質"
            {...F.on('kbps')}
            options={[
              { value: '64', label: '64 kbps' },
              { value: '128', label: '128 kbps' },
              { value: '192', label: '192 kbps' },
            ]}
          />
        ) : null}
        <p className="m-0 text-sm text-muted">
          {clock(seconds)}，大約 {size.toFixed(1)} MB。CCFOLIA 的音效用 MP3 就好。
        </p>
        <Button
          variant="primary"
          icon={<Download />}
          loading={busy}
          disabled={busy}
          data-testid="voice-download"
          onClick={async () => {
            setBusy(true);
            try {
              const pcm = await finished();
              const blob = await encode(pcm, d.format, Number(d.kbps));
              const name = safeFileName(`${base}-${preset}.${d.format}`);
              downloadBlob(blob, name);
              toast({ title: `已下載 ${name}`, tone: 'success' });
            } catch (e) {
              toast({
                title: '匯出失敗',
                description: e instanceof Error ? e.message : undefined,
                tone: 'danger',
              });
            } finally {
              setBusy(false);
            }
          }}
        >
          下載 {d.format.toUpperCase()}
        </Button>
      </Section>
    </div>
  );
}

export function App() {
  const d = tool.use((x) => x);
  const key = useSession((s) => s.source?.key);
  const id = d.source?.id;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 來源換了（含復原）就重新載入
  useEffect(() => {
    void syncSource();
  }, [id]);
  const { fx: settings, trim, regions, ambience, ambienceLevel } = d;
  useEffect(() => {
    if (key) requestRender({ fx: settings, trim, regions, ambience, ambienceLevel });
  }, [key, settings, trim, regions, ambience, ambienceLevel]);
  useEffect(() => {
    const t = setTimeout(() => {
      void assets
        .gcStale(referencedAssetIds(tool.store, (x) => [x.source?.id]))
        .catch(() => undefined);
    }, 5000);
    return () => {
      clearTimeout(t);
      player.pause();
      stopRecord();
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={USAGE}
      getFiles={async () => {
        const at = tool.now().source?.id;
        return at ? assets.exportFiles([at]) : [];
      }}
      beforeLoad={async (next, files) => {
        await importAssetFiles(assets, files.entries());
        if (next.source && !(await assets.get(next.source.id)))
          throw new Error('專案檔裡沒有錄音。');
      }}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="voice"
          items={[
            { value: 'voice', label: '聲音', content: <VoiceTab /> },
            { value: 'fx', label: '效果', content: <FxTab /> },
            { value: 'back', label: '背景', content: <BackTab /> },
            { value: 'export', label: '匯出', content: <ExportTab /> },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-5">
          <SourceEditor />
          <ResultPlayer />
        </div>
      }
    />
  );
}
