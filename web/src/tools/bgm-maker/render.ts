/**
 * 混音：音符 → 立體聲。同一個音只算一次（重複的直接疊上去），所以一首兩分鐘的曲子幾秒就算完。
 * 循環的曲子把尾音折回開頭、殘響繞一圈，接縫聽不出來。
 */

import type { PcmAudio } from '@/core/audio';
import { hashSigned } from '@/core/timeline/random';
import type { Song, SongNote } from './compose';
import type { Part, Pitched } from './moods';
import { accent, drum, loudness, playTone } from './synth';
import { type KitId, type VoiceId, voiceOf } from './voices';

export const RATE = 44100;
export interface Mix {
  voices: Record<Pitched, VoiceId>;
  kit: KitId;
  /** 0～1.5；0＝關掉 */
  volume: Record<Part, number>;
  /** 殘響的倍率 */
  reverb: number;
  /** 變化用（人演奏的誤差） */
  seed: number;
}
/** 一個音的大小、左右、殘響 */
const LEVEL: Readonly<Record<Pitched, readonly [number, number, number]>> = {
  melody: [0.2, 0.06, 1],
  chords: [0.092, -0.18, 0.8],
  pad: [0.05, 0.2, 1.4],
  bass: [0.22, 0, 0.12],
};
const REF: Readonly<Record<Pitched, number>> = { melody: 74, chords: 62, pad: 64, bass: 40 };

class Bus {
  readonly left: Float32Array;
  readonly right: Float32Array;
  readonly send: Float32Array;
  constructor(
    readonly length: number,
    /** 循環：超過結尾的部分繞回開頭 */
    readonly wrap: boolean,
  ) {
    this.left = new Float32Array(length);
    this.right = new Float32Array(length);
    this.send = new Float32Array(length);
  }
  add(x: Float32Array, at: number, gain: number, pan: number, wet: number): void {
    const l = gain * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    const r = gain * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    let p = Math.round(at);
    if (this.wrap) p = ((p % this.length) + this.length) % this.length;
    for (let i = Math.max(0, -p); i < x.length; i++) {
      let q = p + i;
      if (q >= this.length) {
        if (!this.wrap) break;
        q %= this.length;
      }
      const v = x[i]!;
      this.left[q]! += v * l;
      this.right[q]! += v * r;
      this.send[q]! += v * gain * wet;
    }
  }
}

/** 殘響：八條延遲線互相餵（Householder），左右各取四條 */
function reverb(bus: Bus, seconds: number, amount: number): void {
  if (amount <= 0) return;
  const size = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map((n) => Math.round(n * 1.35));
  const lines = size.map((n) => new Float32Array(n));
  const keep = size.map((n) => 0.001 ** (n / RATE / seconds));
  const pos = size.map(() => 0);
  const damp = size.map(() => 0);
  const n = bus.length;
  /* 循環的曲子先空跑一圈，讓開頭就帶著結尾的殘響 */
  const warm = bus.wrap ? Math.min(n, Math.round(seconds * 1.2 * RATE)) : 0;
  let block = 0;
  let prev = 0;
  const read = new Float32Array(8);
  for (let i = -warm; i < n; i++) {
    const x = bus.send[i < 0 ? n + i : i]!;
    /* 去掉低頻，殘響才不會糊成一團 */
    block += 0.02 * (x - block);
    const input = x - block;
    let sum = 0;
    for (let k = 0; k < 8; k++) {
      const v = lines[k]![pos[k]!]!;
      damp[k]! += 0.42 * (v - damp[k]!);
      read[k] = damp[k]! * keep[k]!;
      sum += read[k]!;
    }
    sum *= 0.25;
    for (let k = 0; k < 8; k++) {
      lines[k]![pos[k]!] = read[k]! - sum + (k % 2 ? prev : input) * 0.5;
      pos[k] = pos[k]! + 1 === size[k] ? 0 : pos[k]! + 1;
    }
    prev = input;
    if (i < 0) continue;
    bus.left[i]! += (read[0]! + read[2]! + read[5]! - read[7]!) * amount;
    bus.right[i]! += (read[1]! + read[3]! + read[4]! - read[6]!) * amount;
  }
}
export const songSeconds = (song: Song): number => {
  const body = (song.beats * 60) / song.bpm;
  if (song.loop) return body;
  return Math.min(
    song.maxSeconds ?? Number.POSITIVE_INFINITY,
    body + (song.fadeFrom === null ? 2.2 : 0.1),
  );
};

/** pause：每算完一段讓出一次（回傳 false＝取消） */
export async function renderSong(
  song: Song,
  mix: Mix,
  onProgress?: (fraction: number) => void,
  pause?: () => Promise<boolean>,
): Promise<PcmAudio> {
  const beat = 60 / song.bpm;
  const seconds = songSeconds(song);
  const bus = new Bus(Math.max(1, Math.round(seconds * RATE)), song.loop);
  const loose = song.stiff ? 0 : 1;
  const parts = (Object.keys(LEVEL) as Pitched[]).filter(
    (p) => mix.volume[p] > 0 && song.tracks[p].length,
  );
  const total = parts.reduce((a, p) => a + song.tracks[p].length, 0) + song.hits.length + 60;
  let done = 0;
  let beatCount = 0;
  const tick = async () => {
    done++;
    if (++beatCount < 60) return;
    beatCount = 0;
    onProgress?.(done / total);
    if (pause && !(await pause())) throw new DOMException('取消', 'AbortError');
  };
  for (const part of parts) {
    const id = mix.voices[part];
    const voice = voiceOf(id);
    const shift = voice.shift ?? 0;
    const [level, pan, wet] = LEVEL[part];
    /* 每種樂器先彈一個標準音量一量，調成差不多大聲 */
    const gain =
      (level * mix.volume[part]) /
      Math.max(0.02, loudness(playTone(voice.tone, REF[part] + shift, 0.6, RATE), RATE));
    const cache = new Map<string, Float32Array>();
    let index = 0;
    for (const n of song.tracks[part] as SongNote[]) {
      const len = Math.max(0.03, Math.round(n.d * beat * 50) / 50);
      const key = `${n.pitch}:${len}:${n.wobble?.join() ?? ''}`;
      let x = cache.get(key);
      if (!x) {
        x = playTone(voice.tone, n.pitch + shift, len, RATE, n.wobble);
        cache.set(key, x);
      }
      index++;
      const late = loose * hashSigned(mix.seed, index, part.length) * 0.006 + loose * 0.004;
      const force = n.vel * (1 + loose * hashSigned(index, mix.seed, 3) * 0.06);
      /* 伴奏左右散開一點 */
      const side = pan + (part === 'chords' || part === 'pad' ? ((n.pitch % 5) - 2) * 0.09 : 0);
      bus.add(x, (n.t * beat + late) * RATE, gain * force, side, wet);
      await tick();
    }
  }
  if (mix.volume.drums > 0) {
    const cache = new Map<string, Float32Array>();
    const place: Record<string, number> = {
      H: 0.22,
      O: 0.25,
      C: -0.2,
      T: -0.3,
      M: 0,
      L: 0.25,
      Z: -0.3,
      W: 0.3,
    };
    for (const [i, h] of song.hits.entries()) {
      let x = cache.get(h.key);
      if (!x) {
        x = drum(mix.kit, h.key, RATE);
        cache.set(h.key, x);
      }
      const late = loose * hashSigned(mix.seed, i, 9) * 0.004;
      const force = h.vel * (1 + loose * hashSigned(i, mix.seed, 5) * 0.08);
      const wet =
        h.key === 'K' ? 0.08 : mix.kit === 'orchestral' || mix.kit === 'taiko' ? 0.7 : 0.3;
      bus.add(
        x,
        (h.t * beat + late) * RATE,
        0.52 * mix.volume.drums * force,
        place[h.key] ?? 0,
        wet,
      );
      await tick();
    }
  }
  if (mix.volume.accent > 0)
    for (const a of song.accents)
      bus.add(
        accent(a.id, a.tones, a.down, RATE),
        a.t * beat * RATE,
        mix.volume.accent * a.vel,
        a.pan,
        0.8,
      );
  reverb(bus, song.reverb[0], song.reverb[1] * mix.reverb * 1.5);
  if (song.lofi) tape(bus, mix.seed);
  finish(bus, song, beat);
  onProgress?.(1);
  return { sampleRate: RATE, channels: [bus.left, bus.right] };
}
/** 老錄音帶：悶、有沙沙聲與爆豆聲 */
function tape(bus: Bus, seed: number): void {
  const c = 1 - Math.exp((-2 * Math.PI * 5200) / RATE);
  for (const [k, ch] of [bus.left, bus.right].entries()) {
    let low = ch.at(-1) ?? 0;
    let hiss = 0;
    for (let i = 0; i < ch.length; i++) {
      low += c * (ch[i]! - low);
      const w = hashSigned(i, seed, k);
      hiss += 0.3 * (w - hiss);
      const pop = i % 97 === 0 && hashSigned(i, seed, 77) > 0.985 ? hashSigned(i, k, 5) * 0.06 : 0;
      ch[i] = low + hiss * 0.0035 + pop;
    }
  }
}
/** 音量調到最高點剛好、壓住太尖的峰、淡出、頭尾不爆音 */
function finish(bus: Bus, song: Song, beat: number): void {
  const n = bus.length;
  const both = [bus.left, bus.right];
  let sum = 0;
  for (const ch of both) for (let i = 0; i < n; i++) sum += ch[i]! ** 2;
  /* 平均音量拉到差不多，再用 tanh 壓住峰值 */
  const rms = Math.sqrt(sum / (n * 2));
  const gain = rms > 0 ? Math.min(4, 0.15 / rms) : 1;
  const fadeAt = song.fadeFrom === null ? null : song.fadeFrom * beat * RATE;
  const tail = song.loop ? 0 : Math.min(n, Math.round((song.maxSeconds ? 0.25 : 0.4) * RATE));
  let peak = 0;
  for (const ch of both)
    for (let i = 0; i < n; i++) {
      let x = ch[i]! * gain;
      const a = Math.abs(x);
      if (a > 0.6) x = Math.sign(x) * (0.6 + 0.38 * Math.tanh((a - 0.6) / 0.38));
      if (fadeAt !== null && i > fadeAt) x *= (1 - (i - fadeAt) / (n - fadeAt)) ** 1.6;
      if (tail && i > n - tail) x *= (n - i) / tail;
      ch[i] = x;
      peak = Math.max(peak, Math.abs(x));
    }
  const last = peak > 0 ? Math.min(2, 0.9 / peak) : 1;
  for (const ch of both) for (let i = 0; i < n; i++) ch[i]! *= last;
}
