/** 讀、寫標準 MIDI 檔。讀：只要音高與時間（鼓不要）；寫：一軌，樂器是音樂盒。 */
import { type Note, TICKS, tidy } from './music';

export interface MidiTune {
  title: string;
  bpm: number;
  bar: number;
  beats: number;
  notes: Note[];
  /** 太長或太多，只留前面 */
  cut: boolean;
}
const DRUMS = 9;
export function readMidi(data: Uint8Array, maxBeats: number, maxNotes: number): MidiTune {
  const v = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const word = (at: number) => String.fromCharCode(...data.subarray(at, at + 4));
  if (data.length < 14 || word(0) !== 'MThd') throw new Error('這不是 MIDI 檔。');
  const division = v.getUint16(12);
  if (division & 0x8000) throw new Error('這個 MIDI 檔用影格計時，讀不了。');
  let bpm = 0;
  let bar = 4;
  let barSet = false;
  let title = '';
  const found: { at: number; p: number }[] = [];
  let at = 8 + v.getUint32(4);
  while (at + 8 <= data.length) {
    const kind = word(at);
    const end = Math.min(data.length, at + 8 + v.getUint32(at + 4));
    let i = at + 8;
    at = end;
    if (kind !== 'MTrk') continue;
    const num = () => {
      let n = 0;
      for (let k = 0; k < 4 && i < end; k++) {
        const b = data[i++]!;
        n = (n << 7) | (b & 127);
        if (b < 128) break;
      }
      return n;
    };
    let now = 0;
    let run = 0;
    while (i < end) {
      now += num();
      let s = data[i]!;
      if (s >= 128) i++;
      else s = run;
      if (s === 0xff) {
        const type = data[i++]!;
        const len = num();
        const body = data.subarray(i, i + len);
        i += len;
        if (type === 0x51 && len === 3 && !bpm)
          bpm = 60_000_000 / ((body[0]! << 16) | (body[1]! << 8) | body[2]!);
        if (type === 0x58 && len >= 2 && !barSet) {
          bar = Math.max(1, Math.round((body[0]! * 4) / 2 ** body[1]!));
          barSet = true;
        }
        if (type === 3 && !title) title = new TextDecoder().decode(body).trim();
        if (type === 0x2f) break;
      } else if (s === 0xf0 || s === 0xf7) i += num();
      else if (s >= 128) {
        run = s;
        const cmd = s & 0xf0;
        const a = data[i++]!;
        const b = cmd === 0xc0 || cmd === 0xd0 ? 0 : data[i++]!;
        if (cmd === 0x90 && b > 0 && (s & 15) !== DRUMS) found.push({ at: now, p: a });
      } else break;
    }
  }
  if (!found.length) throw new Error('這個 MIDI 檔裡沒有音符（只有鼓的不算）。');
  /* 開頭的空白不要，對齊到小節 */
  const first = Math.floor(Math.min(...found.map((n) => n.at)) / division / bar) * bar;
  const all = found.map((n) => ({
    t: Math.round((n.at / division - first) * TICKS),
    p: n.p,
  }));
  const kept = all.filter((n) => n.t < maxBeats * TICKS);
  const notes = tidy(kept, maxBeats);
  const last = notes.at(-1)?.t ?? 0;
  const beats = Math.min(maxBeats, Math.ceil((last + 1) / TICKS / bar) * bar);
  return {
    title,
    bpm: Math.round(Math.min(240, Math.max(30, bpm || 120))),
    bar: Math.min(12, bar),
    beats: Math.max(bar, beats),
    notes,
    cut: kept.length < all.length || notes.length >= maxNotes,
  };
}

const PPQ = 480;
const varLen = (n: number): number[] => {
  const out = [n & 127];
  for (let x = n >> 7; x > 0; x >>= 7) out.unshift((x & 127) | 128);
  return out;
};
const be = (n: number, size: number) =>
  Array.from({ length: size }, (_, i) => (n >>> ((size - 1 - i) * 8)) & 255);
export function writeMidi(o: {
  title: string;
  bpm: number;
  bar: number;
  beats: number;
  notes: readonly Note[];
}): Uint8Array<ArrayBuffer> {
  const name = [...new TextEncoder().encode(o.title)];
  type Ev = { at: number; rank: number; bytes: number[] };
  const list: Ev[] = [
    { at: 0, rank: 0, bytes: [0xff, 3, ...varLen(name.length), ...name] },
    { at: 0, rank: 0, bytes: [0xff, 0x51, 3, ...be(Math.round(60_000_000 / o.bpm), 3)] },
    { at: 0, rank: 0, bytes: [0xff, 0x58, 4, o.bar, 2, 24, 8] },
    { at: 0, rank: 0, bytes: [0xc0, 10] },
  ];
  const next = new Map<number, number>();
  for (const n of [...o.notes].sort((a, b) => b.t - a.t)) {
    const from = Math.round((n.t / TICKS) * PPQ);
    /* 同一個音下一次響之前要先放開 */
    const to = Math.min(from + PPQ, (next.get(n.p) ?? Number.POSITIVE_INFINITY) - 1);
    next.set(n.p, from);
    list.push({ at: from, rank: 2, bytes: [0x90, n.p, 92] });
    list.push({ at: Math.max(from + 1, to), rank: 1, bytes: [0x80, n.p, 0] });
  }
  const body: number[] = [];
  let last = 0;
  for (const e of list.sort((a, b) => a.at - b.at || a.rank - b.rank)) {
    for (const b of varLen(e.at - last)) body.push(b);
    for (const b of e.bytes) body.push(b);
    last = e.at;
  }
  body.push(...varLen(Math.max(0, o.beats * PPQ - last)), 0xff, 0x2f, 0);
  const text = (s: string) => [...s].map((c) => c.charCodeAt(0));
  return new Uint8Array([
    ...text('MThd'),
    ...be(6, 4),
    ...be(0, 2),
    ...be(1, 2),
    ...be(PPQ, 2),
    ...text('MTrk'),
    ...be(body.length, 4),
    ...body,
  ]);
}
