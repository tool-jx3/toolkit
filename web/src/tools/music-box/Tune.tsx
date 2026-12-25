/** 曲子：現成的、隨機作曲、簡譜、MIDI 檔，和整首的速度與長度。 */
import { Dices, FlipHorizontal2, FlipVertical2, Music, Repeat2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { KEY_INFO, KEYS, type Key, parseMelody } from '@/tools/melody-puzzle/rules';
import {
  Button,
  Chips,
  Field,
  FileDrop,
  Notice,
  Section,
  Select,
  TextArea,
  Toggle,
  useToast,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { compose, MOOD_IDS } from './compose';
import { readMidi } from './midi';
import { MAX_BPM, MIN_BPM, type MusicBoxDoc, tool } from './model';
import {
  type Arp,
  accompany,
  beatsFor,
  HIGH,
  harmonize,
  LOW,
  MAX_BEATS,
  MAX_NOTES,
  type Note,
  TICKS,
  tidy,
} from './music';
import { live } from './session';
import { SONGS, songTune, type Tune } from './songs';
import { MOOD_LABEL } from './strings';

const F = createDocFields(tool);
const DEGREE = [0, 2, 4, 5, 7, 9, 11];

function put(t: Pick<Tune, 'title' | 'bpm' | 'bar' | 'beats' | 'notes'>) {
  tool.edit((d) => {
    d.title = t.title;
    d.bpm = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(t.bpm)));
    d.bar = t.bar;
    d.beats = t.beats;
    d.notes = t.notes;
  });
  live.seek(0);
}
/** 簡譜 → 音符，可以配伴奏 */
export function fromNumbers(
  src: string,
  key: Key,
  octave: number,
  bar: number,
  arp: Arp | 'none',
  minor: boolean,
): { notes: Note[]; beats: number; bad: string[] } {
  const m = parseMelody(src, 800);
  const tonic = KEY_INFO[key].tonic + 12 * octave;
  const tune: Note[] = [];
  let at = 0;
  for (const n of m.bars.flat()) {
    if (n.degree)
      tune.push({
        t: Math.round(at * TICKS),
        p: tonic + DEGREE[n.degree - 1]! + n.acc + 12 * n.oct,
      });
    at += n.beats;
  }
  const beats = Math.min(
    Math.floor(MAX_BEATS / bar) * bar,
    Math.max(1, Math.ceil(at / bar - 1e-6)) * bar,
  );
  const more =
    arp === 'none'
      ? []
      : harmonize(tune, beats, bar, minor ? tonic + 9 : tonic, minor).flatMap((c, i) =>
          accompany(c, i * bar, bar, arp),
        );
  const inside = tune.map((n) => {
    let p = n.p;
    while (p > HIGH) p -= 12;
    while (p < LOW) p += 12;
    return { t: n.t, p };
  });
  return { notes: tidy([...inside, ...more], beats), beats, bad: m.bad };
}

function Numbers() {
  const bar = tool.use((d) => d.bar);
  const [src, setSrc] = useState('');
  const [key, setKey] = useState<Key>('C');
  const [octave, setOctave] = useState('1');
  const [arp, setArp] = useState<Arp | 'none'>('roll');
  const [minor, setMinor] = useState(false);
  const made = src.trim() ? fromNumbers(src, key, Number(octave), bar, arp, minor) : null;
  return (
    <Section title="貼簡譜" persistKey="music-box:numbers" defaultOpen={false}>
      <Field
        label="簡譜"
        hint="1～7 是音、0 是休止；' 高八度、, 低八度；- 多一拍、_ 減半、. 附點；| 分小節。"
      >
        <TextArea
          rows={4}
          maxLength={4000}
          value={src}
          placeholder="1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 -"
          onChange={(e) => setSrc(e.target.value)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="調">
          <Select
            value={key}
            onValueChange={setKey}
            options={KEYS.map((k) => ({ value: k, label: k === 'Bb' ? 'B♭' : k }))}
          />
        </Field>
        <Field label="音高">
          <Select
            value={octave}
            onValueChange={setOctave}
            options={[
              { value: '0', label: '低' },
              { value: '1', label: '中' },
              { value: '2', label: '高' },
            ]}
          />
        </Field>
      </div>
      <Field label="自動配伴奏" hint="照旋律猜和弦，猜錯的地方再到紙帶上改。">
        <Select
          value={arp}
          onValueChange={setArp}
          options={[
            { value: 'none', label: '不要' },
            { value: 'roll', label: '琶音' },
            { value: 'alberti', label: '分散和弦' },
            { value: 'waltz', label: '圓舞曲（三拍）' },
            { value: 'sparse', label: '只有低音' },
          ]}
        />
      </Field>
      {arp !== 'none' && (
        <Toggle checked={minor} onCheckedChange={setMinor} label="小調（用 6 當主音）" />
      )}
      {!!made?.bad.length && (
        <Notice tone="warning">看不懂的字：{[...new Set(made.bad)].slice(0, 12).join(' ')}</Notice>
      )}
      <Button
        icon={<Music />}
        disabled={!made?.notes.length}
        data-testid="numbers-go"
        onClick={() =>
          made &&
          tool.edit((d) => {
            d.notes = made.notes;
            d.beats = made.beats;
          })
        }
      >
        打成紙帶
      </Button>
    </Section>
  );
}

/** 每小節幾拍、長度改了：放不下的音拿掉 */
const setBars = (d: MusicBoxDoc, bars: number, bar = d.bar) => {
  d.bar = bar;
  d.beats = Math.min(Math.floor(MAX_BEATS / bar), Math.max(1, bars)) * bar;
  d.notes = tidy(d.notes, d.beats);
};
const shift = (by: number) =>
  tool.edit((d) => {
    d.notes = tidy(
      d.notes.map((n) => ({ t: n.t, p: Math.min(127, Math.max(0, n.p + by)) })),
      d.beats,
    );
  });

export function TuneTab() {
  const { title, notes, beats, bar } = tool.use((d) => d);
  const [mood, setMood] = useState('全部');
  const toast = useToast();
  const songs = SONGS.filter((s) => mood === '全部' || s.mood === mood);
  const canTwice = notes.length > 0 && beats * 2 <= MAX_BEATS && notes.length * 2 <= MAX_NOTES;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="現成的曲子" fixed description="都是著作權已經過期的老曲子，伴奏是本站配的。">
        <Chips
          aria-label="曲子的種類"
          items={['全部', '安靜', '古典', '節慶', '不安'].map((v) => ({ value: v, label: v }))}
          value={mood}
          onPick={setMood}
        />
        <Chips
          aria-label="現成的曲子"
          size="md"
          items={songs.map((s) => ({ value: s.id, label: s.name, title: s.by }))}
          value={SONGS.find((s) => s.name === title)?.id ?? null}
          onPick={(id) => {
            const s = SONGS.find((x) => x.id === id);
            if (s) put(songTune(s));
          }}
        />
      </Section>
      <Section title="隨機作一首" fixed description="每按一次都是新的旋律。">
        <Chips
          aria-label="心情"
          size="md"
          items={MOOD_IDS.map((m) => ({ value: m, label: MOOD_LABEL[m], icon: <Dices /> }))}
          onPick={(m) =>
            put(compose(m as (typeof MOOD_IDS)[number], Math.floor(Math.random() * 1e9)))
          }
        />
      </Section>
      <Section title="整首" fixed>
        <F.Text label="曲名" maxLength={60} {...F.on('title')} />
        <F.Slide label="速度" min={MIN_BPM} max={MAX_BPM} unit="拍／分" {...F.on('bpm')} />
        <F.Slide
          label="長度"
          min={1}
          max={Math.floor(MAX_BEATS / bar)}
          unit="小節"
          get={(d) => Math.ceil(d.beats / d.bar)}
          set={(d, v) => setBars(d, v)}
        />
        <F.Slide
          label="一小節幾拍"
          min={2}
          max={8}
          get={(d) => d.bar}
          set={(d, v) => setBars(d, Math.ceil(d.beats / v), v)}
        />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => shift(12)}>
            高八度
          </Button>
          <Button size="sm" onClick={() => shift(1)}>
            高半音
          </Button>
          <Button size="sm" onClick={() => shift(-1)}>
            低半音
          </Button>
          <Button size="sm" onClick={() => shift(-12)}>
            低八度
          </Button>
          <Button
            size="sm"
            icon={<FlipHorizontal2 />}
            title="像把紙帶從尾巴放進去"
            onClick={() =>
              tool.edit((d) => {
                const last = Math.max(...d.notes.map((n) => n.t), 0);
                d.notes = tidy(
                  d.notes.map((n) => ({ t: last - n.t, p: n.p })),
                  d.beats,
                );
              })
            }
          >
            前後倒過來
          </Button>
          <Button
            size="sm"
            icon={<FlipVertical2 />}
            title="像把紙帶翻面放進去"
            onClick={() =>
              tool.edit((d) => {
                if (!d.notes.length) return;
                const all = d.notes.map((n) => n.p);
                const sum = Math.min(...all) + Math.max(...all);
                d.notes = tidy(
                  d.notes.map((n) => ({ t: n.t, p: sum - n.p })),
                  d.beats,
                );
              })
            }
          >
            高低翻過來
          </Button>
          <Button
            size="sm"
            icon={<Repeat2 />}
            disabled={!canTwice}
            onClick={() =>
              tool.edit((d) => {
                const by = d.beats * TICKS;
                d.beats *= 2;
                d.notes = tidy(
                  [...d.notes, ...d.notes.map((n) => ({ t: n.t + by, p: n.p }))],
                  d.beats,
                );
              })
            }
          >
            後面再接一次
          </Button>
          <Button
            size="sm"
            icon={<Trash2 />}
            disabled={!notes.length}
            onClick={() =>
              tool.edit((d) => {
                d.notes = [];
              })
            }
          >
            全部補起來
          </Button>
        </div>
        <p className="m-0 text-xs text-muted" data-testid="tune-count">
          現在有 {notes.length} 個洞、{Math.ceil(beats / bar)} 小節。
        </p>
      </Section>
      <Numbers />
      <Section title="放 MIDI 檔" persistKey="music-box:midi" defaultOpen={false}>
        <FileDrop
          accept=".mid,.midi,audio/midi,audio/x-midi"
          paste="off"
          compact
          label="拖放 .mid 檔"
          hint={`最多 ${MAX_BEATS} 拍、${MAX_NOTES} 個音；鼓的那一軌不放進來。`}
          onReject={() => toast({ title: '這不是 MIDI 檔', tone: 'danger' })}
          onFiles={async ([file]) => {
            if (!file) return;
            try {
              const t = readMidi(new Uint8Array(await file.arrayBuffer()), MAX_BEATS, MAX_NOTES);
              if (!t.notes.length) throw new Error('檔案裡沒有音符。');
              const beatsNow = Math.max(t.beats, beatsFor(t.notes, t.bar));
              put({
                ...t,
                beats: beatsNow,
                title: t.title || file.name.replace(/\.midi?$/i, '').slice(0, 60),
              });
              toast({
                title: `放進 ${t.notes.length} 個音`,
                description: t.cut ? '曲子太長，後面的沒有放進來。' : undefined,
                tone: t.cut ? 'warning' : 'success',
              });
            } catch (e) {
              toast({
                title: '讀不了這個 MIDI 檔',
                description: e instanceof Error ? e.message : undefined,
                tone: 'danger',
              });
            }
          }}
        />
      </Section>
    </div>
  );
}
