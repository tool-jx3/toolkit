/** 示範的音效：即時合成，沒有取樣。自給自足，匯出 HTML 時用 toString() 放進去 */
import type { SoundName } from './types';

export function feelSound() {
  let ac: AudioContext | null = null;
  let out: GainNode | null = null;
  let hiss: AudioBuffer | null = null;
  /** 同一種聲音太密就跳過，不然會糊成一片 */
  const last: Partial<Record<SoundName, number>> = {};
  const boot = (): AudioContext | null => {
    if (!ac) {
      if (typeof AudioContext === 'undefined') return null;
      ac = new AudioContext();
      out = ac.createGain();
      out.gain.value = 0.32;
      out.connect(ac.createDynamicsCompressor()).connect(ac.destination);
      hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = hiss.getChannelData(0);
      let s = 1;
      for (let i = 0; i < d.length; i++) {
        s = (s * 16807) % 2147483647;
        d[i] = s / 1073741823 - 1;
      }
    }
    if (ac.state === 'suspended') void ac.resume();
    return ac;
  };
  /** 音量：馬上起來、照指數掉到 0 */
  const env = (a: AudioContext, at: number, len: number, vol: number) => {
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    g.connect(out!);
    return g;
  };
  const tone = (
    type: OscillatorType,
    from: number,
    to: number,
    len: number,
    vol: number,
    wait = 0,
  ) => {
    const a = ac!;
    const at = a.currentTime + wait;
    const o = a.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + len);
    o.connect(env(a, at, len, vol));
    o.start(at);
    o.stop(at + len + 0.02);
  };
  const noise = (
    from: number,
    to: number,
    len: number,
    vol: number,
    type: BiquadFilterType = 'lowpass',
  ) => {
    const a = ac!;
    const at = a.currentTime;
    const n = a.createBufferSource();
    const f = a.createBiquadFilter();
    n.buffer = hiss;
    n.loop = true;
    f.type = type;
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(to, at + len);
    n.connect(f).connect(env(a, at, len, vol));
    n.start(at, (at * 7) % 0.8);
    n.stop(at + len + 0.02);
  };
  const make: Record<SoundName, (v: number) => void> = {
    jump: (v) => tone('triangle', 300, 720, 0.14, 0.45 * v),
    land(v) {
      tone('sine', 150, 55, 0.12, 0.7 * v);
      noise(1200, 300, 0.09, 0.25 * v);
    },
    swing: (v) => noise(700, 3600, 0.13, 0.35 * v, 'bandpass'),
    hit(v) {
      noise(6500, 700, 0.11, 0.6 * v);
      tone('square', 240, 70, 0.1, 0.3 * v);
    },
    heavy(v) {
      noise(4200, 180, 0.32, 0.75 * v);
      tone('sine', 130, 34, 0.36, 1 * v);
    },
    coin(v) {
      tone('triangle', 988, 990, 0.09, 0.4 * v);
      tone('triangle', 1319, 1321, 0.24, 0.4 * v, 0.07);
    },
    hurt(v) {
      tone('sawtooth', 340, 90, 0.2, 0.3 * v);
      noise(1800, 300, 0.12, 0.3 * v);
    },
    tick: (v) => tone('triangle', 1250, 820, 0.04, 0.32 * v),
    no(v) {
      tone('square', 165, 150, 0.09, 0.2 * v);
      tone('square', 125, 115, 0.12, 0.2 * v, 0.1);
    },
  };
  return {
    play(name: SoundName, level = 1) {
      const a = boot();
      if (!a || a.currentTime - (last[name] ?? -1) < 0.03) return;
      last[name] = a.currentTime;
      make[name](Math.max(0.05, level));
    },
    /** 使用者按了按鈕時先叫起來（瀏覽器規定要有操作才能出聲） */
    wake: () => void boot(),
    stop() {
      void ac?.close();
      ac = null;
    },
  };
}
export type FeelSound = ReturnType<typeof feelSound>;
