/**
 * 內建的 20 種音效，全部由程式算出來（單聲道、44.1 kHz、−1～1，決定性亂數）。純函式，Node 也能跑。
 *
 * 做法：打擊聲是幾個會衰減的正弦（共振）加一小段濾過的雜訊；連續的聲音是濾波頻率會動的雜訊；
 * 喉嚨的聲音是鋸齒波過三個共振峰。最後一律接淡入淡出、推到同樣的響度。
 */
import { createRandom, type Random } from '@/core/timeline/random';

export const RATE = 44100;
export const SOUND_IDS = [
  'knock',
  'creak',
  'slam',
  'lock',
  'steps',
  'glass',
  'thunder',
  'gunshot',
  'blade',
  'punch',
  'heartbeat',
  'growl',
  'shriek',
  'whisper',
  'bell',
  'phone',
  'alarm',
  'magic',
  'coins',
  'dice',
] as const;
export type SoundId = (typeof SOUND_IDS)[number];

type Buf = Float32Array;
type Curve = (t: number) => number;
const make = (seconds: number): Buf => new Float32Array(Math.round(seconds * RATE));
const noise = (seconds: number, r: Random): Buf => make(seconds).map(() => r.signed());
/** 疊上去（at：秒） */
function put(out: Buf, x: Buf, at: number, gain = 1): void {
  const o = Math.round(at * RATE);
  for (let i = Math.max(0, -o); i < x.length && o + i < out.length; i++)
    out[o + i]! += x[i]! * gain;
}
/** 音量的變化 */
function shape(x: Buf, f: Curve): Buf {
  for (let i = 0; i < x.length; i++) x[i]! *= f(i / RATE);
  return x;
}
/** 狀態變數濾波器：頻率可以一直變（每 16 個取樣更新一次） */
function filter(x: Buf, kind: 'low' | 'band' | 'high', freq: number | Curve, q = 0.7): Buf {
  let [a, b] = [0, 0];
  let [g, k1, k2, k3] = [0, 0, 0, 0];
  const k = 1 / q;
  for (let i = 0; i < x.length; i++) {
    if (i % 16 === 0) {
      const f = typeof freq === 'number' ? freq : freq(i / RATE);
      g = Math.tan((Math.PI * Math.min(RATE * 0.45, Math.max(12, f))) / RATE);
      k1 = 1 / (1 + g * (g + k));
      k2 = g * k1;
      k3 = g * k2;
    }
    const v3 = x[i]! - b;
    const v1 = k1 * a + k2 * v3;
    const v2 = b + k2 * a + k3 * v3;
    a = 2 * v1 - a;
    b = 2 * v2 - b;
    x[i] = kind === 'low' ? v2 : kind === 'band' ? v1 * k : x[i]! - k * v1 - v2;
  }
  return x;
}
/** 會衰減的共振：[頻率, 音量, 幾秒掉到 1/1000]… */
function modes(
  seconds: number,
  list: readonly (readonly [number, number, number])[],
  bend = 0,
): Buf {
  const out = make(seconds);
  for (const [f, amp, t60] of list) {
    let p = 0;
    const drop = 6.9 / t60;
    for (let i = 0; i < out.length; i++) {
      const t = i / RATE;
      p += (2 * Math.PI * f * (1 + bend * Math.exp(-t * 30))) / RATE;
      out[i]! += Math.sin(p) * amp * Math.exp(-t * drop);
    }
  }
  return out;
}
/** 一小段雜訊的敲擊 */
const tick = (
  r: Random,
  seconds: number,
  freq: number,
  q: number,
  fall: number,
  kind: 'low' | 'band' | 'high' = 'band',
): Buf => shape(filter(noise(seconds, r), kind, freq, q), (t) => Math.exp(-t * fall));
/** 簡單的殘響：雜訊衰減的尾巴（用幾條梳狀延遲） */
function room(x: Buf, seconds: number, mix: number, dull = 0.4): Buf {
  const out = x.slice();
  for (const [ms, sign] of [
    [29.7, 1],
    [37.1, -1],
    [41.1, 1],
    [43.7, -1],
    [53.3, 1],
    [61.9, -1],
  ] as const) {
    const n = Math.round((ms / 1000) * RATE);
    const fb = 0.001 ** (ms / 1000 / seconds);
    const line = new Float32Array(n);
    let low = 0;
    let p = 0;
    for (let i = 0; i < x.length; i++) {
      const y = line[p]!;
      low = y * (1 - dull) + low * dull;
      line[p] = x[i]! + low * fb;
      p = (p + 1) % n;
      out[i]! += y * mix * sign * 0.4;
    }
  }
  return out;
}
/** 慢慢晃動的亂數曲線（speed：每秒幾個點） */
function wobble(r: Random, seconds: number, speed: number): Curve {
  const pts = Array.from({ length: Math.ceil(seconds * speed) + 3 }, () => r.signed());
  return (t) => {
    const x = Math.max(0, t * speed);
    const i = Math.min(pts.length - 2, Math.floor(x));
    const f = x - i;
    const s = f * f * (3 - 2 * f);
    return pts[i]! * (1 - s) + pts[i + 1]! * s;
  };
}
/** 鋸齒波（帶一點雜訊），頻率會動 */
function throat(seconds: number, pitch: Curve, breath: number, r: Random): Buf {
  let p = 0;
  let jitter = 0;
  return make(seconds).map((_, i) => {
    if (i % 64 === 0) jitter = r.signed();
    p += (pitch(i / RATE) * (1 + jitter * 0.03)) / RATE;
    p -= Math.floor(p);
    return (1 - p * 2) * (1 - breath) + r.signed() * breath;
  });
}
const mixOf = (...list: Buf[]): Buf => {
  const out = new Float32Array(Math.max(...list.map((b) => b.length)));
  for (const b of list) put(out, b, 0);
  return out;
};
const clip = (x: Buf, drive: number): Buf => x.map((v) => Math.tanh(v * drive));
/** 起音 a 秒、結束前 b 秒淡出 */
const swell =
  (total: number, a: number, b: number): Curve =>
  (t) =>
    Math.min(1, t / a) * Math.min(1, Math.max(0, (total - t) / b));

const MAKERS: Record<SoundId, (r: Random) => Buf> = {
  knock: (r) => {
    const out = make(1.9);
    for (const [i, at] of [0.02, 0.36, 0.7].entries()) {
      const k = 1 - i * 0.06;
      put(
        out,
        modes(
          0.4,
          [
            [128 * k, 1, 0.16],
            [212 * k, 0.6, 0.12],
            [388, 0.35, 0.08],
            [610, 0.16, 0.05],
          ],
          0.25,
        ),
        at,
        r.range(0.85, 1),
      );
      put(out, tick(r, 0.05, 1500, 0.8, 130), at, 0.7);
    }
    return room(out, 0.7, 0.16);
  },
  creak: (r) => {
    const s = 2.6;
    const slow = wobble(r, s, 5);
    /* 木頭一格一格地卡：不規則的脈衝打在共振上 */
    const x = make(s);
    let next = 0;
    for (let i = 0; i < x.length; i++) {
      const t = i / RATE;
      if (i >= next) {
        x[i] = r.range(0.4, 1);
        const rate = 60 + 95 * Math.sin((Math.PI * t) / s) + slow(t) * 38;
        next = i + (RATE / Math.max(16, rate)) * r.range(0.86, 1.14);
      }
    }
    const up: Curve = (t) => 1 + 0.32 * Math.sin((Math.PI * t) / s) + slow(t) * 0.05;
    const body = mixOf(
      filter(x.slice(), 'band', (t) => 540 * up(t), 14),
      filter(x.slice(), 'band', (t) => 1180 * up(t), 18),
      shape(
        filter(x.slice(), 'band', (t) => 2350 * up(t), 16),
        () => 0.6,
      ),
    );
    return room(
      shape(body, (t) => swell(s, 0.25, 0.5)(t) * (0.65 + 0.35 * slow(t * 1.3))),
      0.9,
      0.2,
    );
  },
  slam: (r) => {
    const out = make(2);
    put(
      out,
      modes(
        0.9,
        [
          [58, 1.2, 0.5],
          [96, 0.8, 0.34],
          [171, 0.5, 0.2],
          [263, 0.3, 0.14],
        ],
        0.6,
      ),
      0.02,
    );
    put(out, tick(r, 0.4, 900, 0.5, 26, 'low'), 0.02, 1.6);
    put(out, tick(r, 0.1, 2600, 1.2, 70), 0.07, 0.4);
    for (let i = 0; i < 5; i++)
      put(out, tick(r, 0.05, 1900, 3, 90), 0.16 + i * 0.045, 0.22 / (i + 1));
    return room(clip(out, 1.3), 1.5, 0.3);
  },
  lock: (r) => {
    const out = make(1.1);
    const click = (at: number, k: number, g: number) => {
      put(out, tick(r, 0.04, 3200 * k, 2, 160), at, g);
      put(
        out,
        modes(0.2, [
          [1240 * k, 0.4, 0.07],
          [2870 * k, 0.28, 0.05],
          [4310 * k, 0.16, 0.04],
        ]),
        at,
        g,
      );
    };
    click(0.02, 1.1, 0.4);
    click(0.13, 0.95, 0.45);
    click(0.42, 0.7, 1);
    put(
      out,
      modes(0.3, [
        [148, 0.9, 0.12],
        [320, 0.5, 0.09],
      ]),
      0.425,
    );
    click(0.47, 0.85, 0.5);
    return room(out, 0.4, 0.12);
  },
  steps: (r) => {
    const out = make(3.3);
    for (let i = 0; i < 5; i++) {
      const at = 0.04 + i * 0.6 + r.signed() * 0.015;
      const k = i % 2 ? 0.92 : 1;
      put(
        out,
        modes(
          0.25,
          [
            [92 * k, 0.9, 0.1],
            [174 * k, 0.45, 0.07],
          ],
          0.4,
        ),
        at,
        0.9,
      );
      put(out, tick(r, 0.07, 1250 * k, 1, 85), at, 0.9);
      put(out, tick(r, 0.09, 720 * k, 0.8, 60), at + 0.085, 0.4);
    }
    return room(out, 1.1, 0.26);
  },
  glass: (r) => {
    const out = make(2);
    put(out, tick(r, 0.3, 3800, 0.5, 24, 'high'), 0.01, 1.3);
    put(out, tick(r, 0.12, 900, 0.7, 50), 0.01, 0.7);
    for (let i = 0; i < 46; i++) {
      const at = 0.015 + (i < 18 ? r.range(0, 0.09) : 0.1 + r.next() ** 1.7 * 1.2);
      const f = 2100 * 2 ** r.range(0, 2.1);
      put(
        out,
        modes(0.35, [
          [f, 0.3, r.range(0.06, 0.32)],
          [f * 1.53, 0.17, 0.12],
          [f * 2.31, 0.08, 0.07],
        ]),
        at,
        r.range(0.3, 1) * (i < 18 ? 1 : 0.6),
      );
    }
    return room(out, 0.6, 0.14, 0.15);
  },
  thunder: (r) => {
    const s = 6;
    const roll = wobble(r, s, 4.5);
    const deep = filter(
      filter(noise(s, r), 'low', (t) => 60 + 520 * Math.exp(-t * 1.5), 0.7),
      'low',
      700,
    );
    shape(deep, (t) => Math.exp(-t * 0.62) * (0.7 + 0.5 * roll(t)) * Math.min(1, t / 0.05) * 6);
    const crack = make(s);
    for (let i = 0; i < 12; i++)
      put(
        crack,
        tick(r, 0.3, 1400 * r.range(0.6, 1.8), 0.5, 22),
        0.02 + r.next() ** 2 * 0.55,
        r.range(0.4, 1),
      );
    const sub = shape(
      filter(noise(s, r), 'low', 85, 1),
      (t) => 7 * Math.exp(-t * 0.75) * (0.6 + 0.55 * roll(t * 0.7)) * Math.min(1, t / 0.12),
    );
    return shape(room(clip(mixOf(deep, crack, sub), 0.8), 3, 0.22, 0.7), swell(s, 0.004, 1.6));
  },
  gunshot: (r) => {
    const out = make(2.2);
    put(out, tick(r, 0.5, 5200, 0.5, 30, 'low'), 0.01, 2.6);
    put(
      out,
      modes(
        0.4,
        [
          [74, 1.6, 0.22],
          [132, 0.8, 0.14],
        ],
        1.6,
      ),
      0.01,
    );
    put(out, tick(r, 0.03, 6000, 0.6, 220, 'high'), 0.01, 1.8);
    put(out, tick(r, 1.5, 620, 0.5, 4.6, 'low'), 0.05, 0.7);
    return room(clip(out, 1.9), 1.7, 0.24, 0.5);
  },
  blade: (r) => {
    const s = 1.7;
    const draw = shape(
      filter(noise(s, r), 'band', (t) => 2600 + 5200 * Math.min(1, t / 0.4), 3),
      (t) => (t < 0.42 ? (t / 0.42) ** 1.6 : Math.exp(-(t - 0.42) * 22)) * 1.5,
    );
    const ring = make(s);
    put(
      ring,
      modes(1.25, [
        [2380, 0.3, 1.1],
        [3610, 0.26, 0.9],
        [5230, 0.2, 0.7],
        [7120, 0.12, 0.5],
      ]),
      0.4,
    );
    return room(mixOf(draw, ring), 0.8, 0.14, 0.1);
  },
  punch: (r) => {
    const out = make(0.8);
    put(
      out,
      shape(filter(noise(0.16, r), 'band', 900, 0.8), (t) => (t / 0.16) ** 2),
      0,
      0.35,
    );
    put(
      out,
      modes(
        0.4,
        [
          [66, 1.4, 0.2],
          [118, 0.7, 0.12],
        ],
        1.4,
      ),
      0.15,
    );
    put(out, tick(r, 0.12, 700, 0.6, 38, 'low'), 0.15, 1.7);
    put(out, tick(r, 0.04, 2700, 0.8, 120), 0.15, 0.7);
    return room(clip(out, 1.6), 0.4, 0.1);
  },
  heartbeat: (r) => {
    const out = make(3.4);
    for (let i = 0; i < 4; i++) {
      const at = 0.05 + i * 0.84;
      put(
        out,
        modes(
          0.3,
          [
            [52, 1, 0.2],
            [84, 0.6, 0.13],
            [156, 0.35, 0.09],
          ],
          0.5,
        ),
        at,
      );
      put(
        out,
        modes(
          0.26,
          [
            [64, 0.75, 0.15],
            [103, 0.4, 0.1],
            [188, 0.22, 0.07],
          ],
          0.4,
        ),
        at + 0.27,
      );
      put(out, tick(r, 0.08, 190, 0.8, 55, 'low'), at, 0.8);
      put(out, tick(r, 0.07, 240, 0.8, 60, 'low'), at + 0.27, 0.5);
    }
    return clip(out, 1.5);
  },
  growl: (r) => {
    const s = 3;
    const w = wobble(r, s, 7);
    const pitch: Curve = (t) => 48 + 16 * Math.sin((Math.PI * t) / s) + w(t) * 5;
    const x = throat(s, pitch, 0.3, r);
    const y = throat(s, (t) => pitch(t) * 1.49, 0.2, r);
    const src = mixOf(
      x,
      shape(y, () => 0.6),
    );
    const open: Curve = (t) => 0.75 + 0.5 * Math.sin((Math.PI * t) / s);
    const body = mixOf(
      filter(src.slice(), 'band', (t) => 270 * open(t), 3),
      filter(src.slice(), 'band', (t) => 690 * open(t), 4),
      shape(
        filter(src.slice(), 'band', (t) => 1750 * open(t), 4),
        () => 0.42,
      ),
      shape(filter(src.slice(), 'low', 130), () => 0.7),
    );
    let p = 0;
    for (let i = 0; i < body.length; i++) {
      p += (24 + w(i / RATE) * 7) / RATE;
      body[i]! *= 0.62 + 0.38 * Math.sin(2 * Math.PI * p);
    }
    return room(shape(clip(body, 2.2), swell(s, 0.35, 0.9)), 1.4, 0.2, 0.55);
  },
  shriek: (r) => {
    const s = 2;
    const w = wobble(r, s, 16);
    const pitch: Curve = (t) =>
      620 + 760 * Math.min(1, t / 0.22) - 330 * Math.max(0, t - 0.7) + w(t) * 95;
    const src = mixOf(
      throat(s, pitch, 0.25, r),
      shape(
        throat(s, (t) => pitch(t) * 1.06, 0.1, r),
        () => 0.8,
      ),
    );
    const body = mixOf(
      filter(src.slice(), 'band', 1500, 2),
      filter(src.slice(), 'band', 3100, 3),
      shape(filter(src.slice(), 'high', 5000), () => 0.3),
    );
    return room(
      shape(clip(body, 2), (t) => Math.min(1, t / 0.05) * Math.exp(-Math.max(0, t - 0.8) * 3.2)),
      2,
      0.3,
      0.3,
    );
  },
  whisper: (r) => {
    const s = 3.6;
    const out = make(s);
    /* 一個個音節：氣音過兩個一直換位置的共振峰，前面偶爾一個ㄙ */
    for (let t = 0.1; t < s - 0.5; ) {
      const len = r.range(0.11, 0.27);
      const [a, b, c] = [r.range(380, 880), r.range(1100, 2400), r.range(380, 880)];
      const src = noise(len, r);
      const v = mixOf(
        filter(src.slice(), 'band', (x) => a + ((c - a) * x) / len, 5),
        filter(src.slice(), 'band', (x) => b * (1 + 0.25 * (x / len)), 7),
        shape(filter(src.slice(), 'high', 4200), () => 0.16),
      );
      const g = r.range(0.45, 1);
      put(
        out,
        shape(v, (x) => Math.sin((Math.PI * x) / len) ** 0.8),
        t,
        g,
      );
      if (r.next() < 0.45)
        put(
          out,
          shape(filter(noise(0.12, r), 'band', r.pick([4300, 6200]), 1.4), (x) =>
            Math.sin((Math.PI * x) / 0.12),
          ),
          t - 0.07,
          0.5 * g,
        );
      t += len * r.range(0.8, 1.05) + (r.next() < 0.2 ? r.range(0.16, 0.36) : 0);
    }
    return room(shape(out, swell(s, 0.3, 0.6)), 1.8, 0.3, 0.3);
  },
  bell: (r) => {
    const f = 196;
    const x = modes(6, [
      [f * 0.5, 0.5, 6],
      [f, 0.7, 4.6],
      [f * 1.19, 0.45, 3.7],
      [f * 1.5, 0.3, 3],
      [f * 2, 0.6, 3.3],
      [f * 2.52, 0.22, 2],
      [f * 2.67, 0.2, 1.8],
      [f * 3.02, 0.24, 1.5],
      [f * 4.1, 0.16, 1],
      [f * 5.4, 0.1, 0.6],
    ]);
    put(x, tick(r, 0.05, 2400, 0.8, 100), 0, 0.7);
    return shape(room(x, 2.4, 0.14, 0.4), swell(6, 0.002, 1.5));
  },
  phone: () => {
    const s = 4;
    const out = make(s);
    const ring = (from: number) => {
      for (let k = 0; k < 26; k++) {
        const f = k % 2 ? 1480 : 1190;
        put(
          out,
          modes(0.5, [
            [f, 0.5, 0.42],
            [f * 2.41, 0.24, 0.2],
            [f * 4.07, 0.1, 0.1],
          ]),
          from + k * 0.042,
          0.5,
        );
      }
    };
    ring(0.02);
    ring(1.9);
    return shape(room(out, 0.5, 0.1, 0.2), swell(s, 0.002, 0.4));
  },
  alarm: () => {
    const s = 4;
    let p = 0;
    const x = make(s).map((_, i) => {
      const t = i / RATE;
      /* 一秒上下一次的警笛 */
      p += (560 + 420 * (0.5 - 0.5 * Math.cos(2 * Math.PI * t))) / RATE;
      return Math.tanh(2.2 * Math.sin(2 * Math.PI * p) + 0.6 * Math.sin(4 * Math.PI * p));
    });
    return room(
      shape(filter(x, 'low', 3600), (t) => swell(s, 0.03, 0.12)(t) * 0.8),
      1.1,
      0.16,
    );
  },
  magic: (r) => {
    const s = 2.8;
    const out = make(s);
    const scale = [0, 2, 4, 7, 9];
    for (let i = 0; i < 26; i++) {
      const n = scale[i % 5]! + 12 * Math.floor(i / 5);
      const f = 392 * 2 ** (n / 12) * r.range(0.998, 1.002);
      if (f < 12000)
        put(
          out,
          modes(1.1, [
            [f, 0.26, 0.8],
            [f * 2.01, 0.12, 0.5],
            [f * 3.98, 0.06, 0.25],
          ]),
          0.04 + i * 0.042,
          0.8,
        );
    }
    put(
      out,
      shape(
        filter(noise(1.5, r), 'band', (t) => 900 * 2 ** (t * 2.4), 3),
        (t) => Math.sin((Math.PI * t) / 1.5) ** 2,
      ),
      0,
      0.5,
    );
    return shape(room(out, 2.4, 0.3, 0.1), swell(s, 0.01, 0.8));
  },
  coins: (r) => {
    const out = make(1.8);
    for (let i = 0; i < 11; i++) {
      const at = 0.02 + (i < 6 ? i * 0.075 : 0.45 + (i - 6) * 0.11) + r.range(0, 0.03);
      const f = r.range(3300, 5600);
      put(
        out,
        modes(0.6, [
          [f, 0.42, 0.4],
          [f * 1.47, 0.32, 0.3],
          [f * 2.09, 0.2, 0.2],
          [f * 2.56, 0.1, 0.14],
        ]),
        at,
        r.range(0.4, 1) * (1 - i * 0.05),
      );
      put(out, tick(r, 0.02, 5200, 1, 260, 'high'), at, 0.4);
    }
    return room(out, 0.4, 0.1, 0.1);
  },
  dice: (r) => {
    const out = make(1.7);
    let at = 0.02;
    /* 彈跳：間隔越來越短、越來越小聲 */
    for (let i = 0; i < 17; i++) {
      const g = (1 - i / 19) * r.range(0.6, 1);
      const f = r.range(1350, 2500);
      put(
        out,
        modes(0.09, [
          [f, 0.7, 0.035],
          [f * 1.86, 0.4, 0.024],
          [310, 0.5, 0.04],
        ]),
        at,
        g,
      );
      put(out, tick(r, 0.025, 3400, 0.9, 230), at, g * 0.9);
      at += (0.13 - i * 0.0055) * r.range(0.45, 1.3);
    }
    return room(out, 0.35, 0.12);
  },
};
/** 濾掉聽不到的低頻、推到差不多的響度（最大聲的 0.1 秒一樣大，峰值不超過 0.9）、頭尾淡入淡出 */
function finish(raw: Buf): Buf {
  const x = filter(raw, 'high', 22);
  const win = Math.round(RATE * 0.1);
  let [peak, loud, sum] = [1e-6, 1e-6, 0];
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!;
    peak = Math.max(peak, Math.abs(v));
    sum += v * v - (i >= win ? x[i - win]! ** 2 : 0);
    loud = Math.max(loud, Math.sqrt(Math.max(0, sum) / win));
  }
  const gain = Math.min(0.9 / peak, 0.3 / loud);
  const tail = Math.min(x.length, Math.round(RATE * 0.06));
  return x.map((v, i) => v * gain * Math.min(1, i / 40) * Math.min(1, (x.length - 1 - i) / tail));
}
const cache = new Map<SoundId, Buf>();
/** 一種音效（算過的記著；不要改回傳的陣列） */
export function synth(id: SoundId): Buf {
  let x = cache.get(id);
  if (!x) {
    x = finish(MAKERS[id](createRandom(`sound-${id}`)));
    cache.set(id, x);
  }
  return x;
}
