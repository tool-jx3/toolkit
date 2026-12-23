/** 音符 → 標準 MIDI 檔（格式 1）：每個聲部一軌，附速度、拍號、調號與段落標記，給編曲軟體用 */
import type { Song } from './compose';
import type { Part, Pitched } from './moods';
import type { DrumKey } from './patterns';
import { ACCENT_IDS, type VoiceId, voiceOf } from './voices';

const PPQ = 480;
const GM_DRUM: Readonly<Record<DrumKey, number>> = {
  K: 36,
  S: 38,
  H: 42,
  O: 46,
  C: 49,
  T: 50,
  M: 47,
  L: 45,
  P: 39,
  W: 76,
  Z: 70,
};
type Event = { at: number; order: number; bytes: number[] };
const varLen = (n: number): number[] => {
  const out = [n & 0x7f];
  for (let v = n >> 7; v > 0; v >>= 7) out.unshift((v & 0x7f) | 0x80);
  return out;
};
const meta = (type: number, data: readonly number[]): number[] => [
  0xff,
  type,
  ...varLen(data.length),
  ...data,
];
const utf8 = (s: string): number[] => [...new TextEncoder().encode(s)];
const be = (n: number, bytes: number): number[] =>
  Array.from({ length: bytes }, (_, i) => (n >> ((bytes - 1 - i) * 8)) & 255);
function chunk(events: readonly Event[], end: number): number[] {
  const body: number[] = [];
  let last = 0;
  for (const e of [...events].sort((a, b) => a.at - b.at || a.order - b.order)) {
    body.push(...varLen(e.at - last), ...e.bytes);
    last = e.at;
  }
  body.push(...varLen(Math.max(0, end - last)), ...meta(0x2f, []));
  return [0x4d, 0x54, 0x72, 0x6b, ...be(body.length, 4), ...body];
}
/** 升降記號的數量：C 大調是 0，每上五度加一個升號 */
const SHARPS = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5];

export function songMidi(
  song: Song,
  title: string,
  voices: Record<Pitched, VoiceId>,
  names: Record<Part, string>,
  isOn: (p: Part) => boolean,
): Uint8Array {
  const tick = (beat: number) => Math.max(0, Math.round(beat * PPQ));
  const end = tick(song.beats);
  const sf = SHARPS[song.minor ? (song.key + 3) % 12 : song.key]!;
  const mark = (at: number, text: string): Event => ({ at, order: 0, bytes: meta(6, utf8(text)) });
  const head: Event[] = [
    { at: 0, order: 0, bytes: meta(3, utf8(title)) },
    { at: 0, order: 0, bytes: meta(0x51, be(Math.round(60_000_000 / song.bpm), 3)) },
    { at: 0, order: 0, bytes: meta(0x58, [4, 2, 24, 8]) },
    { at: 0, order: 0, bytes: meta(0x59, [sf & 255, song.minor ? 1 : 0]) },
    ...song.parts.map((p) => mark(tick(p.t), p.label)),
    ...(song.loop ? [mark(end, 'Loop End')] : []),
  ];
  const tracks = [chunk(head, end)];
  const notes = (
    channel: number,
    list: readonly { t: number; d: number; pitch: number; vel: number }[],
  ) =>
    list.flatMap((n): Event[] => {
      const from = tick(n.t);
      const pitch = Math.min(127, Math.max(0, n.pitch));
      const vel = Math.min(127, Math.max(1, Math.round(n.vel * 108)));
      return [
        { at: from, order: 2, bytes: [0x90 | channel, pitch, vel] },
        { at: Math.max(from + 1, tick(n.t + n.d)), order: 1, bytes: [0x80 | channel, pitch, 0] },
      ];
    });
  (['melody', 'chords', 'pad', 'bass'] as const).forEach((part, i) => {
    if (!isOn(part) || !song.tracks[part].length) return;
    const voice = voiceOf(voices[part]);
    const list = song.tracks[part].map((n) => ({ ...n, pitch: n.pitch + (voice.shift ?? 0) }));
    tracks.push(
      chunk(
        [
          { at: 0, order: 0, bytes: meta(3, utf8(names[part])) },
          { at: 0, order: 0, bytes: [0xc0 | i, voice.gm] },
          ...notes(i, list),
        ],
        end,
      ),
    );
  });
  if (isOn('drums') && song.hits.length)
    tracks.push(
      chunk(
        [
          { at: 0, order: 0, bytes: meta(3, utf8(names.drums)) },
          ...notes(
            9,
            song.hits.map((h) => ({ t: h.t, d: 0.2, pitch: GM_DRUM[h.key], vel: h.vel })),
          ),
        ],
        end,
      ),
    );
  if (isOn('accent') && song.accents.length)
    tracks.push(
      chunk(
        [
          { at: 0, order: 0, bytes: meta(3, utf8(names.accent)) },
          ...notes(
            5,
            song.accents.map((a) => ({
              t: a.t,
              d: 0.5,
              pitch: 48 + ACCENT_IDS.indexOf(a.id),
              vel: a.vel,
            })),
          ),
        ],
        end,
      ),
    );
  return new Uint8Array([
    ...[0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1],
    ...be(tracks.length, 2),
    ...be(PPQ, 2),
    ...tracks.flat(),
  ]);
}
