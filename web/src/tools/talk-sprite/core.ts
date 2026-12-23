/**
 * 說話立繪的規則：聲音多大 → 嘴巴、動作。編輯器的動畫匯出和做好的網頁共用。
 * 每個函式都會用 `toString()` 放進匯出的 HTML，所以**不可以**用到函式外面的東西。
 */

export interface TalkMotion {
  /** 麥克風太小聲時放大（倍） */
  gain: number;
  /** 0～100，超過才算在說話 */
  gate: number;
  /** 停下來之後，嘴巴多久才閉（毫秒） */
  hold: number;
  /** volume＝跟著音量開合；flap＝說話時一直開合 */
  mouth: 'volume' | 'flap';
  /** 有沒有半開的圖 */
  half: boolean;
  talk: 'none' | 'bounce' | 'hop' | 'nod' | 'shake' | 'grow';
  /** 0～100 */
  talkAmount: number;
  idle: 'none' | 'breathe' | 'sway' | 'float';
  idleAmount: number;
  /** 0～100，超過算大聲；101＝不用 */
  loudAt: number;
  loud: 'none' | 'jump' | 'shake' | 'zoom';
  /** 每分鐘眨幾次；0＝不眨 */
  blink: number;
}
export interface TalkState {
  t: number;
  /** 平滑後的音量 0～100 */
  level: number;
  /** 還算在說話的剩餘時間（秒） */
  left: number;
  /** 這次開口多久了；-1＝沒有在說話 */
  since: number;
  /** 說話的動作有多大（0～1，慢慢進出） */
  sway: number;
  /** 大聲之後過了多久；-1＝沒有 */
  loud: number;
  /** 上一次大聲之後，要先變小聲才算下一次 */
  armed: boolean;
  /** 下一次眨眼還有多久 */
  wink: number;
  seed: number;
  mouth: 0 | 1 | 2;
}
export interface TalkPose {
  /** 0 閉、1 半開、2 張開 */
  mouth: 0 | 1 | 2;
  shut: boolean;
  talking: boolean;
  loud: boolean;
  /** 位移是圖高的比例；轉的角度是度 */
  x: number;
  y: number;
  turn: number;
  sx: number;
  sy: number;
  /** 0＝沒在說話、1＝在說話（變暗、發光用） */
  lit: number;
}

export function talkRules(m: TalkMotion) {
  const LOUD = 0.9;
  const SHUT = 0.13;
  const start = (seed = 1): TalkState => ({
    t: 0,
    level: 0,
    left: 0,
    since: -1,
    sway: 0,
    loud: -1,
    armed: true,
    wink: m.blink > 0 ? 60 / m.blink / 2 : 0,
    seed: seed % 2147483647 || 1,
    mouth: 0,
  });
  /** 振幅（0～1）→ 0～100：-54 dB 以下是 0，-6 dB 以上是 100 */
  const loudness = (amp: number): number => {
    const db = 20 * Math.log10(Math.max(1e-6, amp * m.gain));
    return Math.max(0, Math.min(100, ((db + 54) / 48) * 100));
  };
  /** 往前走 dt 秒；amp 是這段時間的振幅 */
  const step = (s: TalkState, amp: number, dt: number): void => {
    s.t += dt;
    const now = loudness(amp);
    s.level += (now - s.level) * (1 - Math.exp(-dt / (now > s.level ? 0.018 : 0.07)));
    const on = s.level >= m.gate;
    s.left = on ? m.hold / 1000 : Math.max(0, s.left - dt);
    const talking = on || s.left > 0;
    s.since = talking ? (s.since < 0 ? 0 : s.since + dt) : -1;
    s.sway += ((talking ? 1 : 0) - s.sway) * (1 - Math.exp(-dt / 0.09));
    if (!talking) s.mouth = 0;
    else if (m.mouth === 'flap') {
      const p = (s.since * 5.5) % 1;
      s.mouth = p < 0.5 ? 2 : m.half && (p < 0.62 || p > 0.88) ? 1 : 0;
    } else {
      /* 剛停的時候先半開，再閉上；開與合的界線差一點，不會一直抖 */
      const top = m.gate + (100 - m.gate) * (s.mouth === 2 ? 0.22 : 0.32);
      const wide = m.half ? s.level >= top : on;
      s.mouth = wide ? 2 : m.half && s.level >= m.gate * 0.8 ? 1 : !m.half && on ? 2 : 0;
    }
    if (s.loud >= 0) {
      s.loud += dt;
      if (s.loud > LOUD) s.loud = -1;
    }
    if (s.level >= m.loudAt) {
      if (s.armed) s.loud = 0;
      s.armed = false;
    } else if (s.level < m.loudAt * 0.75) s.armed = true;
    if (m.blink > 0) {
      s.wink -= dt;
      if (s.wink < -SHUT) {
        s.seed = (s.seed * 16807) % 2147483647;
        const r = s.seed / 2147483647;
        /* 偶爾連眨兩下 */
        s.wink = r < 0.12 ? 0.12 : (60 / m.blink) * (0.45 + r * 1.1);
      }
    }
  };
  const pose = (s: TalkState): TalkPose => {
    const a = (m.talkAmount / 100) * s.sway;
    const b = m.idleAmount / 100;
    const p: TalkPose = {
      mouth: s.mouth,
      shut: m.blink > 0 && s.wink <= 0,
      talking: s.since >= 0,
      loud: s.loud >= 0,
      x: 0,
      y: 0,
      turn: 0,
      sx: 1,
      sy: 1,
      lit: s.sway,
    };
    const wave = (hz: number) => Math.sin(s.t * hz * Math.PI * 2);
    if (m.idle === 'breathe') {
      p.sy += (wave(0.25) * 0.5 + 0.5) * 0.03 * b;
      p.sx -= (wave(0.25) * 0.5 + 0.5) * 0.01 * b;
    } else if (m.idle === 'sway') p.turn += wave(0.25) * 4 * b;
    else if (m.idle === 'float') p.y += (wave(0.25) * 0.5 - 0.5) * 0.06 * b;
    if (m.talk === 'bounce') {
      const up = Math.abs(Math.sin(s.t * Math.PI * 3.2));
      p.y -= up * 0.07 * a;
      p.sy += (up - 0.5) * 0.05 * a;
      p.sx -= (up - 0.5) * 0.03 * a;
    } else if (m.talk === 'nod') p.turn += wave(1.7) * 5 * a;
    else if (m.talk === 'shake') p.x += (wave(7.3) * 0.6 + wave(11.1) * 0.4) * 0.02 * a;
    else if (m.talk === 'grow') {
      p.sx += 0.14 * a;
      p.sy += 0.14 * a;
    } else if (m.talk === 'hop' && s.since >= 0 && s.since < 0.34) {
      /* 開口的時候跳一下 */
      const q = s.since / 0.34;
      p.y -= 4 * q * (1 - q) * 0.12 * (m.talkAmount / 100);
    }
    if (s.loud >= 0) {
      const q = s.loud / LOUD;
      const fade = 1 - q;
      if (m.loud === 'jump') p.y -= Math.abs(Math.sin(q * Math.PI * 2)) * 0.16 * fade;
      else if (m.loud === 'shake') {
        p.x += Math.sin(s.t * 71) * 0.03 * fade;
        p.y += Math.sin(s.t * 57) * 0.018 * fade;
      } else if (m.loud === 'zoom') {
        const z = Math.sin(Math.min(1, q * 3) * (Math.PI / 2)) * (q > 0.6 ? (1 - q) / 0.4 : 1);
        p.sx += 0.22 * z;
        p.sy += 0.22 * z;
      }
    }
    return p;
  };
  return { start, step, pose, loudness };
}
export type TalkRules = ReturnType<typeof talkRules>;

/**
 * SHA-256 再轉 Base64（OBS 的 WebSocket 密碼要用）。OBS 開本機檔案時不算安全的網頁，沒有 `crypto.subtle`，所以自己算。
 */
export function shaBase64(text: string): string {
  const bytes = Array.from(new TextEncoder().encode(text));
  const primes: number[] = [];
  for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n);
  const frac = (v: number) => Math.floor((v - Math.floor(v)) * 4294967296) | 0;
  const K = primes.map((p) => frac(Math.cbrt(p)));
  const H = primes.slice(0, 8).map((p) => frac(Math.sqrt(p)));
  const bits = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bits / 2 ** (8 * i)) & 255);
  const rot = (v: number, n: number) => (v >>> n) | (v << (32 - n));
  for (let at = 0; at < bytes.length; at += 64) {
    const w: number[] = [];
    for (let i = 0; i < 64; i++) {
      if (i < 16) {
        const j = at + i * 4;
        w.push((bytes[j]! << 24) | (bytes[j + 1]! << 16) | (bytes[j + 2]! << 8) | bytes[j + 3]!);
        continue;
      }
      const x = w[i - 15]!;
      const y = w[i - 2]!;
      const s0 = rot(x, 7) ^ rot(x, 18) ^ (x >>> 3);
      const s1 = rot(y, 17) ^ rot(y, 19) ^ (y >>> 10);
      w.push((w[i - 16]! + s0 + w[i - 7]! + s1) | 0);
    }
    let [a, b, c, d, e, f, g, h] = H as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    for (let i = 0; i < 64; i++) {
      const s1 = rot(e, 6) ^ rot(e, 11) ^ rot(e, 25);
      const t1 = (h + s1 + ((e & f) ^ (~e & g)) + K[i]! + w[i]!) | 0;
      const s0 = rot(a, 2) ^ rot(a, 13) ^ rot(a, 22);
      const t2 = (s0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, i) => {
      H[i] = (H[i]! + v) | 0;
    });
  }
  return btoa(
    H.map((v) =>
      String.fromCharCode((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255),
    ).join(''),
  );
}

export interface Meter {
  name: string;
  /** 振幅 0～1 */
  amp: number;
}
/** obs-websocket 的 InputVolumeMeters → 每個音訊來源現在多大聲 */
export function readMeters(data: unknown): Meter[] {
  const list = (data as { inputs?: unknown } | null)?.inputs;
  if (!Array.isArray(list)) return [];
  return list.flatMap((x: { inputName?: unknown; inputLevelsMul?: unknown }) => {
    if (typeof x?.inputName !== 'string') return [];
    const levels = Array.isArray(x.inputLevelsMul) ? x.inputLevelsMul : [];
    /* 每個聲道是 [平均, 最大, 進來時的最大]，已經乘上音量 */
    const amp = levels.reduce((n: number, ch: unknown) => {
      const v = Array.isArray(ch) ? Number(ch[0]) : 0;
      return Number.isFinite(v) ? Math.max(n, v) : n;
    }, 0);
    return [{ name: x.inputName, amp }];
  });
}
/** 要聽哪一個：指定的名字；沒有指定時，名字像麥克風的，再來是第一個。找不到＝-1 */
export function pickMeter(list: readonly { name: string }[], want: string): number {
  const name = want.trim().toLowerCase();
  if (name) return list.findIndex((m) => m.name.trim().toLowerCase() === name);
  const mic = list.findIndex((m) => /mic|aux|麥克風|麦克风|マイク/i.test(m.name));
  return mic >= 0 ? mic : list.length ? 0 : -1;
}
