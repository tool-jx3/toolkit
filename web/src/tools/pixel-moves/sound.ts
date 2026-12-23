/**
 * 八位元風格的小合成器（改寫自 Moveset UI 的 sound.js，MIT）：聲音全部即時合成，沒有取樣。
 * 自給自足：匯出玩家的 HTML 時用 `toString()` 放進去。`play(名稱, 數字)` 的數字是秒數、大小或第幾次，看聲音而定。
 */
export type SoundName =
  | 'tick'
  | 'charge'
  | 'beam'
  | 'gone'
  | 'ready'
  | 'back'
  | 'nope'
  | 'crack'
  | 'zap'
  | 'leap'
  | 'fall'
  | 'thud'
  | 'poof'
  | 'stitch'
  | 'leak'
  | 'sunburst'
  | 'ping'
  | 'shatter'
  | 'chill'
  | 'lull'
  | 'flare'
  | 'dizzy'
  | 'surf'
  | 'waft'
  | 'lick'
  | 'seep'
  | 'clang'
  | 'boing'
  | 'hum'
  | 'gulp'
  | 'rumble'
  | 'slash';

export function chipSound() {
  let ac: AudioContext | null = null;
  let out: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let t0 = 0;
  /** 音量的折線與頻率的折線：[幾秒, 值]；頻率的第三個值是 1 時滑過去，不然直接跳 */
  type Env = readonly (readonly [number, number])[];
  type Freq = readonly (readonly [number, number, number?])[];
  const boot = (): boolean => {
    if (!ac) {
      if (typeof AudioContext === 'undefined') return false;
      ac = new AudioContext();
      out = ac.createGain();
      out.gain.value = 0.3;
      const squash = ac.createDynamicsCompressor();
      out.connect(squash).connect(ac.destination);
      /* 位移暫存器的雜訊，比白噪音更像掌上遊戲機 */
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
      let reg = 0x7fff;
      for (let i = 0; i < d.length; i++) {
        if (i % 5 === 0) reg = (reg >> 1) | (((reg ^ (reg >> 1)) & 1) << 14);
        d[i] = reg & 1 ? 1 : -1;
      }
    }
    void ac.resume();
    return true;
  };
  const shape = (at: number, env: Env): GainNode => {
    const g = ac!.createGain();
    g.gain.setValueAtTime(0.0001, at);
    for (const [s, v] of env) g.gain.linearRampToValueAtTime(v || 0.0001, at + s);
    g.connect(out!);
    return g;
  };
  const tone = (type: OscillatorType, len: number, freq: Freq, env: Env, wait = 0) => {
    const o = ac!.createOscillator();
    const at = t0 + wait;
    o.type = type;
    for (const [s, f, glide] of freq) {
      if (glide) o.frequency.exponentialRampToValueAtTime(f, at + s);
      else o.frequency.setValueAtTime(f, at + s);
    }
    o.connect(shape(at, env));
    o.start(at);
    o.stop(at + len + 0.02);
  };
  const hiss = (
    len: number,
    from: number,
    to: number,
    env: Env,
    type: BiquadFilterType = 'lowpass',
  ) => {
    const n = ac!.createBufferSource();
    const f = ac!.createBiquadFilter();
    n.buffer = noise;
    n.loop = true;
    f.type = type;
    f.frequency.setValueAtTime(from, t0);
    f.frequency.exponentialRampToValueAtTime(to, t0 + len);
    n.connect(f).connect(shape(t0, env));
    n.start(t0, Math.random() * 0.5);
    n.stop(t0 + len + 0.02);
  };
  /** 一個接一個的短音 */
  const notes = (
    list: readonly number[],
    gap: number,
    vol = 0.2,
    type: OscillatorType = 'square',
    len = 0.1,
  ) => {
    for (const [i, f] of list.entries())
      tone(
        type,
        len,
        [[0, f]],
        [
          [0.003, vol],
          [len * 0.9, 0],
        ],
        i * gap,
      );
  };
  const slide = (type: OscillatorType, a: number, b: number, len: number, vol: number) =>
    tone(
      type,
      len,
      [
        [0, a],
        [len, b, 1],
      ],
      [
        [0.005, vol],
        [len, 0],
      ],
    );
  /** 一直抖的音高 */
  const wobble = (f: (k: number) => number, depth: number, len: number): [number, number][] =>
    Array.from({ length: 30 }, (_, i) => [(i * len) / 30, f(i / 30) + Math.sin(i * 1.7) * depth]);
  const hold = (len: number, vol: number, rise = 0.06): Env => [
    [rise, vol],
    [len * 0.8, vol * 0.85],
    [len, 0],
  ];

  const make: Record<SoundName, (n: number) => void> = {
    tick: () =>
      tone(
        'square',
        0.05,
        [
          [0, 880],
          [0.02, 1320],
        ],
        [
          [0.003, 0.2],
          [0.045, 0],
        ],
      ),
    charge(len) {
      tone(
        'square',
        len,
        Array.from(
          { length: 16 },
          (_, i) => [(i * len) / 16, 140 * 2 ** (i / 5) * (i % 2 ? 1.5 : 1)] as const,
        ),
        [
          [0.02, 0.14],
          [len * 0.95, 0.36],
          [len, 0],
        ],
      );
      tone(
        'triangle',
        len,
        [
          [0, 70],
          [len, 420, 1],
        ],
        [
          [0.02, 0.3],
          [len * 0.98, 0.5],
          [len, 0],
        ],
      );
    },
    beam(len) {
      hiss(len + 0.3, 7000, 900, [
        [0.004, 0.6],
        [0.09, 0.34],
        [len, 0.3],
        [len + 0.3, 0],
      ]);
      tone(
        'sawtooth',
        len + 0.1,
        Array.from(
          { length: Math.ceil(len / 0.03) },
          (_, i) => [i * 0.03, i % 2 ? 196 : 294] as const,
        ),
        [
          [0.005, 0.22],
          [len, 0.16],
          [len + 0.1, 0],
        ],
      );
      slide('sine', 170, 38, 0.4, 0.9);
    },
    gone: () => notes([523, 392, 262], 0.075),
    ready: () => notes([659, 988], 0.07),
    back: () => notes([392, 523, 659, 784], 0.06),
    nope: () => notes([150, 150], 0.11, 0.3, 'square', 0.08),
    crack(big) {
      hiss(0.3, 8000, 500, [
        [0.002, 0.55 * big],
        [0.05, 0.2],
        [0.28, 0],
      ]);
      slide('sawtooth', 1400, 90, 0.15, 0.2 * big);
    },
    zap: (len) =>
      tone(
        'square',
        len,
        Array.from(
          { length: Math.ceil(len / 0.022) },
          (_, i) => [i * 0.022, 180 + ((i * 7919) % 9) * 95] as const,
        ),
        [
          [0.004, 0.24],
          [len * 0.8, 0.18],
          [len, 0],
        ],
      ),
    leap: () => slide('square', 240, 1500, 0.23, 0.22),
    fall: (len) => slide('square', 1300, 260, len, 0.14),
    thud() {
      slide('sine', 150, 45, 0.21, 0.8);
      hiss(0.16, 1400, 300, [
        [0.003, 0.28],
        [0.15, 0],
      ]);
    },
    poof: () =>
      hiss(0.32, 3200, 400, [
        [0.01, 0.3],
        [0.3, 0],
      ]),
    stitch: (k) =>
      tone(
        'triangle',
        0.04,
        [[0, 420 + 500 * k]],
        [
          [0.002, 0.32],
          [0.035, 0],
        ],
      ),
    leak: () => slide('square', 620, 110, 0.39, 0.2),
    sunburst() {
      hiss(0.6, 9000, 700, [
        [0.004, 0.4],
        [0.12, 0.2],
        [0.58, 0],
      ]);
      notes([523, 659, 784, 1047, 1319], 0.05, 0.22);
    },
    ping() {
      notes([1175, 1760, 2349], 0.028, 0.2, 'triangle', 0.16);
      hiss(
        0.09,
        9000,
        3000,
        [
          [0.002, 0.16],
          [0.08, 0],
        ],
        'highpass',
      );
    },
    shatter() {
      hiss(
        0.4,
        9000,
        2400,
        [
          [0.002, 0.35],
          [0.38, 0],
        ],
        'highpass',
      );
      notes([2637, 2093, 2794, 1568, 1976], 0.035, 0.14, 'triangle', 0.12);
    },
    chill: () => notes([2093, 1760, 1568, 1319, 1568], 0.05, 0.16, 'triangle', 0.16),
    lull: () => notes([440, 370, 311, 247], 0.13, 0.18, 'triangle', 0.24),
    flare: () =>
      hiss(
        0.5,
        500,
        2600,
        [
          [0.05, 0.4],
          [0.48, 0],
        ],
        'bandpass',
      ),
    dizzy: () =>
      tone(
        'square',
        0.56,
        wobble(() => 500, 190, 0.56),
        [
          [0.005, 0.18],
          [0.55, 0],
        ],
      ),
    surf: (len) =>
      hiss(len, 500, 2400, [
        [len * 0.6, 0.32],
        [len, 0],
      ]),
    waft: (len) =>
      tone(
        'triangle',
        len,
        wobble((k) => 330 + Math.sin(k * 3.1) * 190, 26, len),
        hold(len, 0.24),
      ),
    lick: () =>
      tone(
        'square',
        0.2,
        [
          [0, 200],
          [0.09, 760, 1],
          [0.18, 260, 1],
        ],
        [
          [0.01, 0.18],
          [0.19, 0],
        ],
      ),
    seep(n) {
      tone(
        'square',
        0.22,
        [
          [0, 300 - n * 22],
          [0.07, 210 - n * 18],
          [0.14, 150 - n * 12],
        ],
        [
          [0.004, 0.22],
          [0.21, 0],
        ],
      );
      for (const i of [0, 1, 2])
        tone(
          'sine',
          0.06,
          [
            [0, 260 + i * 130 + n * 30],
            [0.05, 700 + i * 160, 1],
          ],
          [
            [0.004, 0.16],
            [0.055, 0],
          ],
          i * 0.065,
        );
    },
    clang(vol) {
      notes([1244, 1867, 2790, 3520], 0.004, 0.2 * vol, 'triangle', 0.7);
      hiss(
        0.12,
        9000,
        2600,
        [
          [0.001, 0.4 * vol],
          [0.11, 0],
        ],
        'highpass',
      );
      slide('sine', 190, 60, 0.19, 0.6 * vol);
    },
    boing: () =>
      tone(
        'triangle',
        0.32,
        Array.from(
          { length: 14 },
          (_, i) => [i * 0.022, 210 + (i % 2 ? 190 : 0) + i * 24] as const,
        ),
        [
          [0.004, 0.32],
          [0.31, 0],
        ],
      ),
    hum(len) {
      tone(
        'sine',
        len,
        wobble((k) => 420 + k * 260, 34, len),
        hold(len, 0.22, 0.1),
      );
      tone(
        'triangle',
        len,
        wobble((k) => 636 + k * 390, 40, len),
        hold(len, 0.11, 0.2),
      );
    },
    gulp: (i) => slide('square', 420 + i * 55, 640 + i * 75, 0.065, 0.16),
    rumble(len) {
      hiss(len, 260, 340, hold(len, 0.5));
      tone(
        'sine',
        len,
        wobble(() => 58, 12, len),
        hold(len, 0.4),
      );
    },
    slash() {
      for (const i of [0, 1, 2])
        tone(
          'sawtooth',
          0.12,
          [
            [0, 2200 - i * 300],
            [0.11, 180, 1],
          ],
          [
            [0.002, 0.16],
            [0.11, 0],
          ],
          i * 0.045,
        );
      hiss(0.5, 9000, 400, [
        [0.004, 0.45],
        [0.16, 0.25],
        [0.48, 0],
      ]);
    },
  };
  const preset: Partial<Record<SoundName, number>> = {
    charge: 0.7,
    beam: 1,
    zap: 0.5,
    fall: 0.4,
    surf: 0.8,
    waft: 0.6,
    hum: 1,
    rumble: 0.8,
    stitch: 0.5,
    gulp: 0,
    seep: 1,
  };
  return {
    play(name: string, n?: number) {
      const go = make[name as SoundName];
      if (!go || !boot()) return;
      t0 = ac!.currentTime + 0.005;
      go(n ?? preset[name as SoundName] ?? 1);
    },
    stop() {
      void ac?.close();
      ac = null;
    },
  };
}
export type ChipSound = typeof chipSound;
