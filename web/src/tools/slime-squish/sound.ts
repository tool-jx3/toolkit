/** 戳到時的聲音：用 Web Audio 現場合成，沒有音檔。`squishKit` 自給自足，可以放進玩家的 HTML。 */
export interface Squish {
  /** kind：0 按下去、1 放開、2 拍一下、3 達成 */
  play(kind: 0 | 1 | 2 | 3, power: number): void;
  close(): void;
}
export function squishKit(): Squish {
  let ac: AudioContext | null = null;
  let noise: AudioBuffer | null = null;
  const ready = () => {
    if (!ac) {
      ac = new AudioContext();
      noise = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') void ac.resume();
    return ac;
  };
  /** 一聲「啵」：音高滑一下 */
  const blip = (
    a: AudioContext,
    t: number,
    from: number,
    to: number,
    long: number,
    loud: number,
  ) => {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(loud, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + long + 0.02);
  };
  /** 濕濕的摩擦聲 */
  const wet = (
    a: AudioContext,
    t: number,
    from: number,
    to: number,
    long: number,
    loud: number,
  ) => {
    const s = a.createBufferSource();
    const f = a.createBiquadFilter();
    const g = a.createGain();
    s.buffer = noise;
    f.type = 'bandpass';
    f.Q.value = 3.5;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(loud, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    s.connect(f).connect(g).connect(a.destination);
    s.start(t);
    s.stop(t + long);
  };
  return {
    play(kind, power) {
      if (typeof AudioContext === 'undefined') return;
      const a = ready();
      const t = a.currentTime + 0.005;
      const k = 0.5 + power / 200;
      const v = 0.92 + Math.random() * 0.16;
      if (kind === 0) {
        blip(a, t, 330 * v, 110 * v, 0.15, 0.22 * k);
        wet(a, t, 900 * v, 380, 0.13, 0.16 * k);
      } else if (kind === 1) {
        blip(a, t, 150 * v, 420 * v, 0.12, 0.16 * k);
        wet(a, t, 420, 1300 * v, 0.09, 0.09 * k);
      } else if (kind === 2) {
        blip(a, t, 210 * v, 62, 0.2, 0.36 * k);
        wet(a, t, 1900 * v, 420, 0.1, 0.34 * k);
      } else
        for (const [i, f] of [523, 659, 784, 1047].entries())
          blip(a, t + i * 0.09, f, f * 1.01, 0.32, 0.12);
    },
    close() {
      void ac?.close();
      ac = null;
    },
  };
}
