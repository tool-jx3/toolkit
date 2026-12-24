/**
 * 把每一部唱好、調好音量、分到左右、加上殘響與伴奏，變成一條立體聲。純函式（Worker 與單元測試共用）。
 * 音量怎麼跟著主唱走，參考 UTAMITAI 的 dsp.js 與 app.js（MIT）。
 */
import type { PcmAudio } from '@/core/audio';
import { LAYER_MIX, type LayerMix, type Section } from './arrange';
import { louder, makeRoom, peakOf, reverb, treatVoice } from './effects';
import { type Fx, plainFx } from './fx';
import type { VoicePart } from './model';
import type { Note } from './pitch';
import { applyGain, filter, framePower, HOP, HOP_SECONDS, median, RATE, smooth } from './signal';
import { db } from './theory';
import { type Marks, sing, type TakeOptions } from './voice';

/** mix 整首、lead 主唱（沒有伴奏）、harmony 只有和聲、up／lo 單獨一部 */
export const KINDS = ['mix', 'lead', 'harmony', 'up', 'lo'] as const;
export type Kind = (typeof KINDS)[number];
/** 歌聲結束後多留幾秒給殘響 */
export const TAIL_SECONDS = 2;

export interface Voice {
  /** 單聲道，分析與合成用 */
  mono: Float32Array;
  /** 原本的聲道（1 或 2 條） */
  lead: Float32Array[];
  /** 伴奏；可能比歌聲長一點 */
  inst: Float32Array[] | null;
  f0: Float32Array;
  marks: Marks;
}
export interface Score {
  notes: readonly Note[];
  /** null＝這個音不唱 */
  up: readonly (number | null)[];
  lo: readonly (number | null)[];
}
export interface MixSettings {
  sections: readonly Section[];
  use: Readonly<Record<VoicePart, boolean>>;
  /** 0～1 */
  mellow: number;
  /** 0～1 */
  width: number;
  /** 以下是倍率 */
  leadGain: number;
  harmonyGain: number;
  instGain: number;
  room: number;
  /** 伴奏晚幾秒出來 */
  instDelay: number;
  fx: Fx;
}
export interface Mixer {
  /**
   * kind 不是 mix 時，音量照同一組設定的 mix 對齊，之後疊起來才會剛好；solo＝自己放到最大。
   * plain＝不加效果與殘響；raw＝只有主唱不加效果（和整首比較用）。
   */
  render(
    kind: Kind,
    score: Score,
    settings: MixSettings,
    options?: { plain?: boolean; solo?: boolean; raw?: boolean },
  ): PcmAudio;
}

const VOICES: Readonly<
  Record<VoicePart, { takes: readonly TakeStyle[]; low: number; high: number; side: number }>
> = {
  up: {
    takes: [
      { take: 1, seed: 1, formant: 0.05, delayMs: 4 },
      { take: 2, seed: 2, formant: 0.08, delayMs: 17 },
    ],
    low: 200,
    high: 8500,
    side: -0.64,
  },
  lo: {
    takes: [
      { take: 1, seed: 11, formant: -0.05, delayMs: 7 },
      { take: 2, seed: 12, formant: -0.08, delayMs: 21 },
    ],
    low: 145,
    high: 7400,
    side: 0.64,
  },
};
type TakeStyle = Omit<TakeOptions, 'mellow'>;
type Stereo = [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>];

export function createMixer(v: Voice): Mixer {
  const { mono, f0 } = v;
  const frames = Math.floor(mono.length / HOP) + 1;
  const power = framePower(mono, frames);
  const loudness = smooth(power, 8).map((p) => Math.sqrt(p) + 1e-6);
  const loudest = power.reduce((a, b) => Math.max(a, b), 0);
  /** 真的在唱的格子 */
  const singing = Uint8Array.from({ length: frames }, (_, i) =>
    (power[i] as number) > loudest * 3e-4 && f0[i] ? 1 : 0,
  );
  const lastSung = f0.findLastIndex((f) => f > 0);

  /* 留著上一次的結果：只動音量時不用重新合成 */
  const memo = new Map<string, { key: string; value: unknown }>();
  const keep = <T>(slot: string, key: string, make: () => T): T => {
    const had = memo.get(slot);
    if (had?.key === key) return had.value as T;
    memo.delete(slot);
    const value = make();
    memo.set(slot, { key, value });
    return value;
  };

  /** 唱一次，修好音色、音量跟著主唱走 */
  const takeOf = (part: VoicePart, index: 0 | 1, score: Score, mellow: number): Float32Array => {
    const style = VOICES[part];
    const key = JSON.stringify([mellow, score.notes, score[part]]);
    return keep(`${part}${index}`, key, () => {
      const y = sing(mono, f0, v.marks, score.notes, score[part], {
        ...(style.takes[index] as TakeStyle),
        mellow,
      });
      filter(y, 'highpass', style.low);
      filter(y, 'lowpass', style.high * (1.25 - 0.4 * mellow));
      filter(y, 'peaking', 3200, { q: 0.8, gain: -2.5 - 2 * mellow });
      filter(y, 'peaking', 6800, { q: 1.5, gain: -2 });
      const own = smooth(framePower(y, frames), 8);
      const follow = own.map((p, i) => (loudness[i] as number) / (Math.sqrt(p) + 1e-6));
      const limit = median(follow.filter((_, i) => singing[i])) * 2.3 || 1;
      const gain = smooth(
        follow.map((g, i) => Math.min(g, limit) * (singing[i] ? 1 : 0.03)),
        3,
      );
      for (let i = Math.max(0, lastSung - 25); i < frames; i++)
        gain[i] = (gain[i] as number) * Math.max(0, Math.min(1, (lastSung - i) / 25));
      applyGain(y, gain);
      return y;
    });
  };

  /** 每一格在哪一段 → 那一段的某個數值 */
  const curveOf = (
    sections: readonly Section[],
    pick: (m: LayerMix) => number | null,
    sigma: number,
  ) => {
    const out = new Float32Array(frames);
    let k = 0;
    for (let i = 0; i < frames; i++) {
      while (k < sections.length - 1 && i * HOP_SECONDS >= (sections[k] as Section).end) k++;
      const d = pick(LAYER_MIX[sections[k]?.layer ?? 'both']);
      out[i] = d === null ? 0 : db(d);
    }
    return smooth(out, sigma);
  };

  /** 兩部和聲排進左右聲道（還沒有效果） */
  const harmonyOf = (score: Score, s: MixSettings, parts: readonly VoicePart[]): Stereo => {
    const out: Stereo = [new Float32Array(mono.length), new Float32Array(mono.length)];
    const second = curveOf(s.sections, (m) => m.second, 4);
    for (const part of parts) {
      const plan = curveOf(s.sections, (m) => m[part], 4);
      if (!plan.some((g) => g > 1e-4)) continue;
      const main = takeOf(part, 0, score, s.mellow);
      /* 每一段量一次實際的音量，補到「比主唱小幾 dB」剛好 */
      const own = framePower(main, frames);
      const trim = new Float32Array(frames).fill(1);
      for (const sec of s.sections) {
        if (LAYER_MIX[sec.layer][part] === null) continue;
        const [a, b] = [
          Math.round(sec.start / HOP_SECONDS),
          Math.min(frames, Math.round(sec.end / HOP_SECONDS)),
        ];
        let [mine, lead, n] = [0, 0, 0];
        for (let i = a; i < b; i++)
          if (singing[i]) {
            mine += own[i] as number;
            lead += power[i] as number;
            n++;
          }
        if (n > 5)
          trim.fill(
            db(Math.max(-12, Math.min(9, -10 * Math.log10((mine + 1e-12) / (lead + 1e-12))))),
            a,
            b,
          );
      }
      const even = smooth(trim, 8);
      const first = plan.map(
        (g, i) => (g * (even[i] as number)) / Math.sqrt(1 + (second[i] as number) ** 2),
      );
      const place = (take: Float32Array, gain: Float32Array, pan: number) => {
        const y = Float32Array.from(take);
        applyGain(y, gain);
        const turn = ((Math.max(-1, Math.min(1, pan)) + 1) * Math.PI) / 4;
        const [l, r] = [Math.cos(turn) * Math.SQRT2, Math.sin(turn) * Math.SQRT2];
        for (let i = 0; i < y.length; i++) {
          out[0][i] = (out[0][i] as number) + (y[i] as number) * l;
          out[1][i] = (out[1][i] as number) + (y[i] as number) * r;
        }
      };
      const { side } = VOICES[part];
      place(main, first, side * s.width);
      const extra = first.map((g, i) => g * (second[i] as number));
      if (extra.some((g) => g > 1e-4))
        place(takeOf(part, 1, score, s.mellow), extra, -1.5 * side * s.width);
    }
    return out;
  };

  /** 加了效果的和聲與它的殘響（音量還沒乘） */
  const layersOf = (
    slot: string,
    score: Score,
    s: MixSettings,
    parts: readonly VoicePart[],
    fx: Fx,
    wet: boolean,
  ): { dry: Stereo; room: Stereo | null } => {
    const length = mono.length + RATE * TAIL_SECONDS;
    const what = [parts, s.sections, s.mellow, s.width, score.notes, ...parts.map((p) => score[p])];
    const treat = (x: Float32Array): Float32Array<ArrayBuffer> => {
      const y = new Float32Array(length);
      y.set(x);
      treatVoice(y, fx);
      return y;
    };
    return keep(`layers-${slot}`, JSON.stringify([what, fx, wet]), () => {
      const plain = harmonyOf(score, s, parts);
      const dry: Stereo = [treat(plain[0]), treat(plain[1])];
      if (!wet) return { dry, room: null };
      const send = curveOf(s.sections, (m) => m.room, 10);
      for (const c of plain) applyGain(c, send);
      const lengths = score.notes.map((n) => n.end - n.start);
      /* 唱得快的歌，殘響短一點 */
      const seconds = lengths.length && median(lengths) < 18 ? 0.95 : 1.3;
      return { dry, room: reverb(treat(plain[0]), treat(plain[1]), seconds, length) };
    });
  };

  const scales = new Map<string, number>();
  const render: Mixer['render'] = (
    kind,
    score,
    settings,
    { plain = false, solo = false, raw = false } = {},
  ) => {
    const s = settings;
    const fx = plain ? plainFx() : s.fx;
    const length = mono.length + RATE * TAIL_SECONDS;
    const out: Stereo = [new Float32Array(length), new Float32Array(length)];
    const add = (from: readonly Float32Array[], gain: number, at = 0) => {
      out.forEach((c, k) => {
        const x = (from[k] ?? from[0]) as Float32Array;
        const start = Math.max(0, at);
        const end = Math.min(c.length, x.length + at);
        for (let i = start; i < end; i++) c[i] = (c[i] as number) + (x[i - at] as number) * gain;
      });
    };
    const both = kind === 'mix' || kind === 'harmony';
    const parts = (['up', 'lo'] as const).filter((p) => (both ? s.use[p] : kind === p));
    if (parts.length) {
      const wet = !plain && s.room > 0;
      const { dry, room } = layersOf(both ? 'both' : 'one', score, s, parts, fx, wet);
      add(dry, s.harmonyGain);
      /* 有伴奏時殘響收一點，才不會糊 */
      if (room) add(room, s.harmonyGain * s.room * (v.inst ? 0.32 : 1));
    }
    if (kind === 'mix' || kind === 'lead') {
      const voiceFx = raw ? plainFx() : fx;
      const lead = keep('lead', JSON.stringify(voiceFx), () =>
        v.lead.map((c) => {
          const y = new Float32Array(length);
          y.set(c.subarray(0, length));
          return treatVoice(y, voiceFx);
        }),
      );
      add(lead, s.leadGain);
      if (v.inst && kind === 'mix') {
        const { inst } = v;
        const at = Math.round(s.instDelay * RATE);
        const band = keep('inst', JSON.stringify([fx.pocket, at]), () =>
          inst.map((c) => {
            if (!fx.pocket) return c;
            const y = Float32Array.from(c);
            makeRoom(y, mono, fx.pocket / 100, at);
            return y;
          }),
        );
        add(band, s.instGain, at);
      }
    }
    const { boost } = fx;
    const id = JSON.stringify([s, score.notes, score.up, score.lo, plain]);
    let scale: number;
    if (kind === 'mix' || solo) {
      louder(out, boost);
      const peak = peakOf(out);
      scale = peak > 0 ? (boost ? 0.89 : 0.86) / peak : 1;
      if (kind === 'mix') {
        scales.clear();
        scales.set(id, scale);
      }
    } else {
      if (!scales.has(id)) render('mix', score, settings, { plain });
      scale = (scales.get(id) ?? 1) * (raw ? 1 : db(boost));
    }
    for (const c of out)
      for (let i = 0; i < c.length; i++) c[i] = Math.max(-1, Math.min(1, (c[i] as number) * scale));
    return { sampleRate: RATE, channels: out };
  };
  return { render };
}
