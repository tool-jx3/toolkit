/**
 * 聲音庫的對話框（由 SoundLibraryButton 用到才載入）：配樂產生器的氣氛與短曲、環境音混音器的環境音、音效板的音效。
 * 都是當場合成的，試聽和使用的是同一段；用的時候編成 MP3（配樂和環境音頭尾接得起來，可以一直循環）。
 */
import { Loader2, Play, RefreshCw, Square } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PcmAudio } from '@/core/audio';
import {
  AMBIENCE_CATEGORIES,
  ambienceSound,
  createAmbienceRenderer,
  defaultParams,
  pcmToAudioBuffer,
  soundsInCategory,
} from '@/core/audio/ambience';
import { encodeMp3 } from '@/core/audio/mp3';
import { safeFileName } from '@/core/files';
import { initial, recipeOf } from '@/tools/bgm-maker/model';
import { JINGLE_IDS, type JingleId, MOOD_IDS, type MoodId } from '@/tools/bgm-maker/moods';
import { audioOf } from '@/tools/bgm-maker/session';
import { JINGLE_LABEL, MOOD_LABEL } from '@/tools/bgm-maker/strings';
import { SOUND_NAME } from '@/tools/sound-board/strings';
import { RATE, SOUND_IDS, type SoundId, synth } from '@/tools/sound-board/synth';
import { Button, IconButton } from './Button';
import { cn } from './cn';
import { Dialog } from './Dialog';
import { Field } from './Field';
import { Segmented } from './Segmented';
import type { SoundTab } from './SoundLibraryButton';
import { useToast } from './Toast';

export interface SoundLibraryProps {
  first: SoundTab;
  multiple?: boolean;
  onFile: (file: File) => void;
  onClose: () => void;
  returnFocus?: HTMLElement | null;
}

const TABS: readonly { value: SoundTab; label: string }[] = [
  { value: 'bgm', label: '配樂' },
  { value: 'jingle', label: '短曲' },
  { value: 'ambience', label: '環境音' },
  { value: 'effect', label: '音效' },
];
const LENGTHS = [30, 60, 120] as const;
type Length = (typeof LENGTHS)[number];
interface Item {
  id: string;
  name: string;
  note: string;
}
const ITEMS: Record<SoundTab, readonly Item[]> = {
  bgm: MOOD_IDS.map((id) => ({ id, name: MOOD_LABEL[id][0], note: MOOD_LABEL[id][1] })),
  jingle: JINGLE_IDS.map((id) => ({ id, name: JINGLE_LABEL[id][0], note: JINGLE_LABEL[id][1] })),
  ambience: AMBIENCE_CATEGORIES.flatMap((c) =>
    soundsInCategory(c.id).map((s) => ({ id: s.id, name: s.label, note: c.label })),
  ),
  effect: SOUND_IDS.map((id) => ({ id, name: SOUND_NAME[id], note: '' })),
};
/** 有編號的（同一種氣氛可以換一首） */
const seeded = (tab: SoundTab) => tab === 'bgm' || tab === 'jingle';
const FIRST_SEED = 1204;

let ambience: ReturnType<typeof createAmbienceRenderer> | null = null;
async function build(tab: SoundTab, id: string, seed: number, seconds: Length): Promise<PcmAudio> {
  if (tab === 'effect') return { sampleRate: RATE, channels: [synth(id as SoundId)] };
  if (tab === 'ambience') {
    ambience ??= createAmbienceRenderer();
    const def = ambienceSound(id)!;
    return ambience.render(id, defaultParams(def), { duration: seconds, sampleRate: 44100, seed });
  }
  const base = { ...recipeOf(initial()), seed, seconds };
  return audioOf(
    tab === 'bgm'
      ? { ...base, kind: 'bgm', mood: id as MoodId }
      : { ...base, kind: 'jingle', jingle: id as JingleId },
  );
}

export function SoundLibrary({ first, multiple, onFile, onClose, returnFocus }: SoundLibraryProps) {
  const toast = useToast();
  const [tab, setTab] = useState<SoundTab>(first);
  const [seconds, setSeconds] = useState<Length>(60);
  const [seeds, setSeeds] = useState<Record<string, number>>({});
  /** 正在算的、正在放的（`分類:代號`） */
  const [busy, setBusy] = useState('');
  const [on, setOn] = useState('');
  const context = useRef<AudioContext | null>(null);
  const node = useRef<AudioBufferSourceNode | null>(null);
  /** 剛算好的那一段：試聽完按使用不用再算 */
  const last = useRef<{ key: string; pcm: PcmAudio } | null>(null);
  const turn = useRef(0);

  const stop = useCallback(() => {
    turn.current++;
    node.current?.stop();
    node.current = null;
    setOn('');
  }, []);
  useEffect(
    () => () => {
      turn.current++;
      void context.current?.close();
      context.current = null;
    },
    [],
  );
  const get = async (item: Item, seed: number): Promise<PcmAudio> => {
    const key = `${tab}:${item.id}:${seed}:${seconds}`;
    if (last.current?.key === key) return last.current.pcm;
    const pcm = await build(tab, item.id, seed, seconds);
    last.current = { key, pcm };
    return pcm;
  };
  const seedOf = (item: Item) => seeds[`${tab}:${item.id}`] ?? FIRST_SEED;

  const play = async (item: Item, seed = seedOf(item)) => {
    stop();
    const mine = turn.current;
    const id = `${tab}:${item.id}`;
    /* 要在點下去的當下建立，瀏覽器才讓它出聲 */
    context.current ??= new AudioContext();
    const ctx = context.current;
    void ctx.resume();
    setBusy(id);
    try {
      const pcm = await get(item, seed);
      if (mine !== turn.current) return;
      const src = ctx.createBufferSource();
      src.buffer = pcmToAudioBuffer(pcm);
      src.connect(ctx.destination);
      src.onended = () => {
        if (node.current !== src) return;
        node.current = null;
        setOn('');
      };
      src.start();
      node.current = src;
      setOn(id);
    } catch {
      toast({ title: '這個聲音算不出來', tone: 'danger' });
    } finally {
      setBusy((b) => (b === id ? '' : b));
    }
  };
  const use = async (item: Item) => {
    stop();
    const id = `${tab}:${item.id}`;
    setBusy(id);
    try {
      const pcm = await get(item, seedOf(item));
      const bytes = await encodeMp3(pcm, { kbps: 192 });
      const kind = TABS.find((t) => t.value === tab)!.label;
      onFile(
        new File([bytes as BlobPart], `${safeFileName(`${kind} ${item.name}`)}.mp3`, {
          type: 'audio/mpeg',
        }),
      );
      if (multiple) toast({ title: `已加入「${item.name}」`, tone: 'success' });
      else onClose();
    } catch (e) {
      toast({
        title: '這個聲音做不出來',
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    } finally {
      setBusy('');
    }
  };

  return (
    <Dialog
      title="聲音庫"
      description="本站自己合成的聲音，可以自由使用。要細調時到配樂產生器、環境音混音器、音效板。"
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      size="lg"
      returnFocus={returnFocus ?? null}
    >
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Segmented<SoundTab>
            size="sm"
            aria-label="聲音的種類"
            value={tab}
            onValueChange={(v) => {
              stop();
              setTab(v);
            }}
            options={TABS}
          />
          {tab === 'bgm' || tab === 'ambience' ? (
            <Field label="長度" layout="inline">
              <Segmented<string>
                size="sm"
                value={`${seconds}`}
                onValueChange={(v) => {
                  stop();
                  setSeconds(Number(v) as Length);
                }}
                options={LENGTHS.map((n) => ({ value: `${n}`, label: `${n} 秒` }))}
              />
            </Field>
          ) : null}
        </div>
        <ul
          className="m-0 grid list-none grid-cols-1 gap-1.5 p-0 sm:grid-cols-2"
          data-testid="sound-library"
        >
          {ITEMS[tab].map((item) => {
            const id = `${tab}:${item.id}`;
            const playing = on === id;
            return (
              <li
                key={id}
                className={cn(
                  'flex min-w-0 items-center gap-1 rounded-md border bg-surface-2 py-1 pr-1.5 pl-1',
                  playing ? 'border-accent' : 'border-border',
                )}
              >
                <IconButton
                  size="sm"
                  label={playing ? '停止試聽' : `試聽「${item.name}」`}
                  icon={
                    busy === id ? (
                      <Loader2 className="animate-spin" />
                    ) : playing ? (
                      <Square />
                    ) : (
                      <Play />
                    )
                  }
                  pressed={playing}
                  onClick={() => (playing ? stop() : void play(item))}
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm">{item.name}</span>
                  {item.note ? (
                    <span className="truncate text-xs text-muted">{item.note}</span>
                  ) : null}
                </span>
                {seeded(tab) ? (
                  <IconButton
                    size="sm"
                    label={`「${item.name}」換一首`}
                    icon={<RefreshCw />}
                    disabled={!!busy}
                    onClick={() => {
                      const seed = 1 + Math.floor(Math.random() * 99999);
                      setSeeds((s) => ({ ...s, [id]: seed }));
                      void play(item, seed);
                    }}
                  />
                ) : null}
                <Button
                  size="sm"
                  disabled={!!busy}
                  aria-label={`用「${item.name}」`}
                  onClick={() => void use(item)}
                >
                  使用
                </Button>
              </li>
            );
          })}
        </ul>
      </div>
    </Dialog>
  );
}
