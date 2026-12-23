/**
 * 打字機、信封的聲音（全部即時合成）與循環的環境音。
 * 自給自足：收信的網頁用 `toString()` 放進 HTML，不可以用到函式外面的東西。
 */
export interface LetterAudio {
  readonly on: boolean;
  /** 開關（第一次開要在使用者按了東西之後） */
  set(on: boolean): void;
  /** 換環境音：音檔的網址；null 是沒有 */
  ambience(url: string | null): void;
  levels(keys: number, ambience: number): void;
  key(): void;
  back(): void;
  bell(): void;
  line(): void;
  paper(): void;
  crack(): void;
  destroy(): void;
}

export function letterAudio(): LetterAudio {
  let ctx: AudioContext | null = null;
  let keys: GainNode | null = null;
  let bed: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let src: AudioBufferSourceNode | null = null;
  let url: string | null = null;
  let level = { keys: 0.6, bed: 0.45 };
  let on = false;
  let turn = 0;
  const wake = (): AudioContext | null => {
    if (ctx) return ctx;
    const AC = window.AudioContext;
    if (!AC) return null;
    ctx = new AC();
    keys = ctx.createGain();
    bed = ctx.createGain();
    keys.connect(ctx.destination);
    bed.connect(ctx.destination);
    keys.gain.value = level.keys;
    bed.gain.value = 0;
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  };
  const near = () => 0.92 + Math.random() * 0.16;
  /** 一小段雜訊：頻率、多窄、多長、多大聲 */
  const hit = (
    at: number,
    len: number,
    freq: number,
    q: number,
    gain: number,
    type: BiquadFilterType = 'bandpass',
    to = freq,
  ) => {
    if (!ctx || !keys || !noise) return;
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, at);
    if (to !== freq) f.frequency.exponentialRampToValueAtTime(to, at + len);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.003, len / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(f).connect(g).connect(keys);
    s.start(at, Math.random() * 0.4, len + 0.02);
  };
  const tone = (at: number, freq: number, len: number, gain: number, type: OscillatorType) => {
    if (!ctx || !keys) return;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(keys);
    o.start(at);
    o.stop(at + len + 0.02);
  };
  /** 可以出聲時才做 */
  const play = (fn: (t: number) => void) => () => {
    if (!on || !ctx || level.keys <= 0) return;
    fn(ctx.currentTime + 0.002);
  };
  const stopBed = () => {
    try {
      src?.stop();
    } catch {
      /* 還沒開始播 */
    }
    src = null;
  };
  const startBed = async () => {
    const mine = ++turn;
    stopBed();
    if (!on || !url || !ctx || !bed) return;
    try {
      const data = await (await fetch(url)).arrayBuffer();
      const buf = await ctx.decodeAudioData(data);
      if (mine !== turn || !on || !ctx || !bed) return;
      src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(bed);
      src.start();
      bed.gain.cancelScheduledValues(ctx.currentTime);
      bed.gain.setValueAtTime(0.0001, ctx.currentTime);
      bed.gain.linearRampToValueAtTime(level.bed, ctx.currentTime + 1.6);
    } catch {
      /* 解不開就沒有環境音 */
    }
  };
  return {
    get on() {
      return on;
    },
    set(v) {
      if (v === on) return;
      on = v;
      if (v) {
        void wake()?.resume();
        void startBed();
      } else {
        turn++;
        stopBed();
        void ctx?.suspend();
      }
    },
    ambience(next) {
      if (next === url) return;
      url = next;
      void startBed();
    },
    levels(k, b) {
      level = { keys: (k / 100) * 1.1, bed: (b / 100) * 0.9 };
      if (!ctx) return;
      keys?.gain.setTargetAtTime(level.keys, ctx.currentTime, 0.03);
      bed?.gain.cancelScheduledValues(ctx.currentTime);
      bed?.gain.setTargetAtTime(level.bed, ctx.currentTime, 0.08);
    },
    key: play((t) => {
      const n = near();
      hit(t, 0.012, 5200 * n, 0.8, 0.5);
      hit(t + 0.003, 0.055, 1500 * n, 1.6, 0.75);
      hit(t + 0.002, 0.07, 420 * n, 1.2, 0.5);
      tone(t, 128 * n, 0.05, 0.3, 'triangle');
      hit(t + 0.07, 0.02, 2900 * n, 2.4, 0.14);
    }),
    back: play((t) => {
      hit(t, 0.03, 1100 * near(), 2, 0.32);
      hit(t + 0.03, 0.03, 2300, 3, 0.16);
    }),
    bell: play((t) => {
      tone(t, 2093, 1.3, 0.16, 'sine');
      tone(t, 5630, 0.55, 0.05, 'sine');
      tone(t, 8900, 0.2, 0.025, 'sine');
    }),
    line: play((t) => {
      for (let i = 0; i < 13; i++) hit(t + i * 0.021, 0.016, 2700 + i * 55, 3, 0.16);
      hit(t, 0.29, 900, 0.8, 0.09, 'bandpass', 1700);
      hit(t + 0.3, 0.07, 520, 1, 0.75);
      tone(t + 0.3, 96, 0.09, 0.42, 'triangle');
    }),
    paper: play((t) => {
      hit(t, 0.42, 2600, 0.6, 0.16, 'highpass', 5200);
      hit(t + 0.1, 0.2, 3600, 0.9, 0.14);
      hit(t + 0.32, 0.16, 1900, 0.8, 0.12);
    }),
    crack: play((t) => {
      hit(t, 0.02, 3400, 0.8, 0.8);
      hit(t + 0.035, 0.05, 1500, 1.2, 0.6);
      tone(t, 170, 0.07, 0.3, 'triangle');
      hit(t + 0.08, 0.03, 4200, 1.4, 0.24);
    }),
    destroy() {
      turn++;
      on = false;
      stopBed();
      void ctx?.close().catch(() => undefined);
      ctx = null;
    },
  };
}
