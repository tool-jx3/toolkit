/**
 * 音樂盒的聲音，全部用算的：每根齒的波形、房間的殘響、上發條與齒輪聲，和把它們接起來的 Web Audio 線路。
 * 自給自足：玩家的網頁用 `toString()` 放進去，不可以用到函式外面的東西。
 */
export type BoxKind = 'modern' | 'vintage' | 'antique' | 'eternal';
export type RoomKind = 'none' | 'small' | 'hall';
export interface SoundSet {
  kind: BoxKind;
  room: RoomKind;
  /** 0～100：殘響多少、餘音多長、顫音多深、機械聲多大、整體音量 */
  reverb: number;
  ring: number;
  vibrato: number;
  gears: number;
  volume: number;
  /** 斷掉的齒（MIDI 編號）：只剩喀一聲 */
  broken: readonly number[];
}
export interface Wired {
  /** 在 when 秒彈一根齒；ahead：倒著的聲音提早開始，讓最大聲的那一刻落在 when */
  strike(p: number, when: number, power?: number, ahead?: boolean): void;
  tick(when: number, power?: number): void;
  /** 上發條：從 when 開始，回傳用掉幾秒 */
  windUp(when: number): number;
  set(next: SoundSet): void;
  /** 還沒響的都不要了；hush：正在響的也收掉 */
  clear(hush?: boolean): void;
  close(): void;
}

export function boxKit() {
  /** 倒著的聲音有多長 */
  const SWELL = 1.5;
  const WIND = 2.1;
  /** 0～1 的固定亂數 */
  const rnd = (a: number, b: number) => {
    let h = Math.imul((a | 0) ^ 0x3c6ef372, 0x9e3779b1) ^ Math.imul((b | 0) + 0x1b87, 0x85ebca77);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  };
  const hiss = (seed: number) => {
    let s = Math.imul(seed + 7, 0x6d2b79f5) >>> 0;
    return () => {
      s ^= s << 13;
      s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5;
      s >>>= 0;
      return s / 2147483648 - 1;
    };
  };
  /* 金屬片一端固定時的振動：第二、第三個模式約是 6.27、17.55 倍；整數倍的是盒子與撥動帶出來的 */
  const VOICE = {
    modern: { off: 0, beat: 0.35, long: 1, high: 1, pluck: 0.5, buzz: 0, body: 0.5, dark: 1 },
    vintage: {
      off: 7,
      beat: 0.8,
      long: 0.72,
      high: 0.7,
      pluck: 0.9,
      buzz: 0.12,
      body: 1,
      dark: 0.6,
    },
    antique: {
      off: 19,
      beat: 1.6,
      long: 0.5,
      high: 1.25,
      pluck: 1.5,
      buzz: 0.5,
      body: 1.5,
      dark: 0.42,
    },
    eternal: { off: 3, beat: 0.5, long: 1.15, high: 0.6, pluck: 0, buzz: 0, body: 0.2, dark: 0.8 },
  };
  /** 一根齒的波形 */
  const tooth = (kind: BoxKind, p: number, rate: number, broken = false): Float32Array => {
    const v = VOICE[kind] || VOICE.modern;
    const cents = v.off * (rnd(p, 11) * 2 - 1);
    const f = 440 * 2 ** ((p - 69) / 12 + cents / 1200);
    const noise = hiss(p * 31);
    if (broken) {
      /* 斷掉的齒：撥到根部，只有悶悶的喀 */
      const out = new Float32Array(Math.round(rate * 0.09));
      let lp = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / rate;
        lp += (noise() - lp) * 0.35;
        out[i] = (lp * 0.5 + Math.sin(2 * Math.PI * 310 * t) * 0.25) * Math.exp(-t / 0.012);
      }
      return out;
    }
    /* 小音樂盒的齒：低音約 4 秒、高音約 2 秒聽不見（tau 是掉到 0.37 倍的秒數） */
    const tau = 0.44 * v.long * (523 / f) ** 0.55;
    const len = Math.min(5, Math.max(0.5, tau * 7));
    const n = Math.round(len * rate);
    const out = new Float32Array(n);
    const lean = 0.9 + rnd(p, 5) * 0.2;
    const split = 1 + (0.0004 + 0.0007 * rnd(p, 3)) * v.beat;
    const parts: number[][] = [
      [1, 0.46, tau],
      [split, 0.18, tau * 0.8],
      /* 剛撥下去的那一下比較響，很快就掉下來 */
      [1, 0.42, tau * 0.16],
      [2.002, 0.1 * v.high * lean, tau * 0.42],
      [3.01, 0.045 * v.high, tau * 0.25],
      [6.267 * lean ** 0.12, 0.17 * v.high, 0.07 * v.long + tau * 0.05],
      [17.55, 0.05 * v.high, 0.018],
    ];
    if (v.buzz) parts.push([4.03, 0.05 * v.buzz, tau * 0.3], [5.37, 0.07 * v.buzz, tau * 0.22]);
    const limit = rate * 0.45;
    for (const part of parts) {
      const [k, a, fall] = part as [number, number, number];
      const hz = f * k;
      if (hz > limit) continue;
      /* 高的部分在老的盒子裡比較悶 */
      const dull = 1 / Math.sqrt(1 + (hz / (9000 * v.dark)) ** 2);
      /* 盒子很小，推不動低音：太低的部分變小聲，旋律才在上面 */
      const amp = a * dull * (1 / Math.sqrt(1 + (700 / hz) ** 2));
      /* 旋轉的複數，比每格算 sin 快 */
      const w = (2 * Math.PI * hz) / rate;
      const d = Math.exp(-1 / (fall * rate));
      const [c, s] = [Math.cos(w) * d, Math.sin(w) * d];
      let [x, y] = [amp, 0];
      for (let i = 0; i < n; i++) {
        out[i] += y;
        const nx = x * c - y * s;
        y = x * s + y * c;
        x = nx;
      }
    }
    /* 撥動：先擦到再彈開，盒子跟著響一下 */
    let [lp, hp] = [0, 0];
    const body = [
      [185, 0.05, 0.045],
      [430, 0.045, 0.03],
      [980, 0.03, 0.018],
    ];
    const pluck = Math.min(n, Math.round(rate * 0.16));
    for (let i = 0; i < pluck; i++) {
      const t = i / rate;
      const x = noise();
      lp += (x - lp) * 0.6;
      hp = lp - hp * 0.2;
      let add = hp * 0.16 * v.pluck * Math.exp(-t / 0.0035);
      for (const b of body)
        add +=
          Math.sin(2 * Math.PI * (b[0] as number) * t) *
          (b[1] as number) *
          v.body *
          Math.exp(-t / (b[2] as number));
      out[i] += add;
    }
    if (v.buzz) {
      /* 阻尼的小毛刷鬆了：剛開始有一點沙沙的顫 */
      let q = 0;
      const m = Math.min(n, Math.round(rate * 0.22));
      for (let i = 0; i < m; i++) {
        q += (noise() - q) * 0.4;
        out[i] += q * 0.09 * v.buzz * Math.abs(out[i]!) * 4 * Math.exp(-i / rate / 0.07);
      }
    }
    /* 頭尾收乾淨 */
    const level = 0.85;
    const tail = Math.round(rate * 0.04);
    for (let i = 0; i < n; i++)
      out[i] = Math.tanh(out[i]! * 1.15) * level * Math.min(1, i / 24, (n - i) / tail);
    if (kind !== 'eternal') return out;
    /* 倒過來：從沒有聲音慢慢長大，到那一刻停住 */
    const m = Math.round(SWELL * rate);
    const back = new Float32Array(m + Math.round(rate * 0.05));
    for (let i = 0; i < m; i++) {
      const j = m - 1 - i;
      const k = i / m;
      back[i] = (out[j] ?? 0) * Math.min(1, k * 3) * 0.9;
    }
    const end = back[m - 1]!;
    for (let i = m; i < back.length; i++) back[i] = end * (1 - (i - m) / (back.length - m)) ** 2;
    return back;
  };

  /** 房間：兩個聲道的殘響波形 */
  const room = (kind: RoomKind, rate: number): Float32Array[] => {
    const hall = kind === 'hall';
    const len = hall ? 3.6 : 0.9;
    const fall = hall ? 0.72 : 0.17;
    const n = Math.round(len * rate);
    const taps = hall
      ? [0.019, 0.031, 0.043, 0.061, 0.083]
      : [0.0032, 0.0071, 0.0113, 0.0171, 0.0239, 0.031];
    return [0, 1].map((side) => {
      const out = new Float32Array(n);
      const noise = hiss(91 + side * 17 + (hall ? 5 : 0));
      let lp = 0;
      let sum = 0;
      const wait = Math.round((hall ? 0.022 : 0.004) * rate);
      for (let i = wait; i < n; i++) {
        const t = (i - wait) / rate;
        /* 越後面越悶 */
        const open = (hall ? 0.5 : 0.42) * Math.exp(-t / (hall ? 1.1 : 0.25)) + 0.06;
        lp += (noise() - lp) * open;
        out[i] = lp * Math.exp(-t / fall) * Math.min(1, t / (hall ? 0.05 : 0.004));
      }
      taps.forEach((at, i) => {
        const j = Math.round((at * (side ? 1.13 : 1) + rnd(i, side) * 0.002) * rate);
        if (j < n) out[j] += (hall ? 0.5 : 0.9) * (rnd(i, side + 4) > 0.5 ? 1 : -1) * 0.8 ** i;
      });
      for (const x of out) sum += x * x;
      const k = 1 / Math.sqrt(sum || 1);
      for (let i = 0; i < n; i++) out[i] *= k * Math.min(1, (n - i) / (rate * 0.05));
      return out;
    });
  };
  /** 齒輪轉一格 */
  const cog = (rate: number, seed: number): Float32Array => {
    const out = new Float32Array(Math.round(rate * 0.035));
    const noise = hiss(seed);
    const f = 2600 + rnd(seed, 1) * 1400;
    let lp = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / rate;
      lp += (noise() - lp) * 0.5;
      out[i] =
        (lp * 0.5 + Math.sin(2 * Math.PI * f * t) * 0.35) * Math.exp(-t / 0.004) +
        Math.sin(2 * Math.PI * 240 * t) * 0.1 * Math.exp(-t / 0.01);
    }
    return out;
  };
  /** 棘輪一格：上發條用 */
  const ratchet = (rate: number, seed: number): Float32Array => {
    const out = new Float32Array(Math.round(rate * 0.06));
    const noise = hiss(seed + 40);
    let lp = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / rate;
      lp += (noise() - lp) * 0.45;
      out[i] =
        lp * 0.8 * Math.exp(-t / 0.005) +
        Math.sin(2 * Math.PI * (1850 + seed * 40) * t) * 0.25 * Math.exp(-t / 0.008) +
        Math.sin(2 * Math.PI * 330 * t) * 0.3 * Math.exp(-t / 0.014);
    }
    return out;
  };

  const wire = (ctx: BaseAudioContext, out: AudioNode, first: SoundSet): Wired => {
    let set = first;
    const input = ctx.createGain();
    const dry = ctx.createGain();
    const wet = ctx.createGain();
    const master = ctx.createGain();
    const machine = ctx.createGain();
    const conv = ctx.createConvolver();
    conv.normalize = false;
    /* 很多音一起響時不要破 */
    const guard = ctx.createDynamicsCompressor();
    guard.threshold.value = -6;
    guard.knee.value = 6;
    guard.ratio.value = 4;
    guard.attack.value = 0.004;
    guard.release.value = 0.16;
    const wave = ctx.createOscillator();
    const deep = ctx.createGain();
    wave.frequency.value = 5.1;
    wave.connect(deep);
    wave.start();
    input.connect(dry).connect(master);
    input.connect(conv).connect(wet).connect(master);
    machine.connect(master);
    machine.connect(conv);
    master.connect(guard).connect(out);
    let hasRoom: RoomKind | null = null;
    const store = new Map<string, AudioBuffer>();
    const buffer = (key: string, make: () => Float32Array[]) => {
      let b = store.get(key);
      if (!b) {
        const data = make();
        b = ctx.createBuffer(data.length, (data[0] as Float32Array).length, ctx.sampleRate);
        for (let c = 0; c < data.length; c++)
          b.copyToChannel(data[c] as Float32Array<ArrayBuffer>, c);
        store.set(key, b);
      }
      return b;
    };
    const tune = (now: number) => {
      const glide = (a: AudioParam, v: number) =>
        now > 0 ? a.setTargetAtTime(v, now, 0.03) : a.setValueAtTime(v, 0);
      const r = set.room === 'none' ? 0 : set.reverb / 100;
      glide(wet.gain, r * (set.room === 'hall' ? 0.75 : 0.95));
      glide(dry.gain, 1 - r * (set.room === 'hall' ? 0.45 : 0.3));
      glide(master.gain, (set.volume / 100) * 0.95);
      glide(machine.gain, (set.gears / 100) * 0.2);
      glide(deep.gain, (set.vibrato / 100) * 28);
      if (set.room !== hasRoom) {
        hasRoom = set.room;
        conv.buffer =
          set.room === 'none'
            ? null
            : buffer(`room ${set.room}`, () => room(set.room, ctx.sampleRate));
      }
    };
    tune(0);
    interface Live {
      src: AudioBufferSourceNode;
      amp: GainNode;
      from: number;
      p: number;
    }
    let live: Live[] = [];
    const launch = (b: AudioBuffer, to: AudioNode, from: number, skip: number, p: number) => {
      const src = ctx.createBufferSource();
      const amp = ctx.createGain();
      src.buffer = b;
      src.connect(amp).connect(to);
      src.start(from, skip);
      const it = { src, amp, from, p };
      live.push(it);
      src.onended = () => {
        amp.disconnect();
        live = live.filter((x) => x !== it);
      };
      return it;
    };
    return {
      strike(p, when, power = 1, ahead = false) {
        const dead = set.broken.includes(p);
        const b = buffer(`${set.kind} ${p} ${dead}`, () => [
          tooth(set.kind, p, ctx.sampleRate, dead),
        ]);
        /* 同一根齒再撥一次之前，阻尼會先讓它停下來 */
        for (const x of live)
          if (x.p === p && x.from < when)
            x.amp.gain.setTargetAtTime(0, Math.max(0, when - 0.012), 0.004);
        const back = set.kind === 'eternal' && !dead;
        let from = when;
        let skip = 0;
        if (back && ahead) from = when - SWELL;
        else if (back) skip = SWELL * 0.62;
        if (from < ctx.currentTime) {
          skip += ctx.currentTime - from;
          from = ctx.currentTime;
        }
        if (skip >= b.duration) return;
        const it = launch(b, input, from, skip, p);
        it.amp.gain.setValueAtTime(power * 0.8, from);
        deep.connect(it.src.detune);
        /* 餘音：100 是自然的長度，越小越快停 */
        if (!back && set.ring < 100)
          it.amp.gain.setTargetAtTime(0, from + 0.03, 0.05 + 1.3 * (set.ring / 100) ** 1.8);
      },
      tick(when, power = 1) {
        if (set.gears <= 0) return;
        const n = Math.floor(Math.abs(Math.sin(when * 91.7)) * 5);
        const b = buffer(`cog ${n}`, () => [cog(ctx.sampleRate, n)]);
        launch(b, machine, Math.max(ctx.currentTime, when), 0, -1).amp.gain.value = power;
      },
      windUp(when) {
        /* 轉三次，每次七格 */
        for (let turn = 0; turn < 3; turn++)
          for (let i = 0; i < 7; i++) {
            const at = when + turn * 0.62 + 0.05 + 0.42 * (i / 6) ** 0.85;
            const n = i % 4;
            const b = buffer(`ratchet ${n}`, () => [ratchet(ctx.sampleRate, n)]);
            launch(b, input, Math.max(ctx.currentTime, at), 0, -2).amp.gain.value =
              0.16 + 0.05 * turn;
          }
        return WIND;
      },
      set(next) {
        set = next;
        tune(ctx.currentTime);
      },
      clear(hush = false) {
        const now = ctx.currentTime;
        for (const x of live)
          if (x.from > now) x.src.stop();
          else if (hush) {
            x.amp.gain.cancelScheduledValues(now);
            x.amp.gain.setTargetAtTime(0, now, 0.02);
            x.src.stop(now + 0.15);
          }
      },
      close() {
        for (const x of live) x.src.stop();
        live = [];
        wave.stop();
        guard.disconnect();
      },
    };
  };
  return { SWELL, WIND, tooth, room, cog, ratchet, wire };
}
export type BoxKit = ReturnType<typeof boxKit>;
