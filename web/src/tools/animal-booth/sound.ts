/** 開拍的聲音：倒數、快門、印好了。都是現場合成的，沒有音檔。 */
let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    return ctx;
  } catch {
    return null;
  }
}
function tone(
  at: number,
  hz: number,
  long: number,
  loud: number,
  type: OscillatorType = 'sine',
): void {
  const c = audio();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = hz;
  const t = c.currentTime + at;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(loud, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + long + 0.02);
}
function hiss(at: number, long: number, loud: number, hz: number): void {
  const c = audio();
  if (!c) return;
  const n = Math.ceil(c.sampleRate * long);
  const b = c.createBuffer(1, n, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = c.createBufferSource();
  s.buffer = b;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = hz;
  f.Q.value = 0.7;
  const g = c.createGain();
  g.gain.value = loud;
  s.connect(f).connect(g).connect(c.destination);
  s.start(c.currentTime + at);
}
export const beep = (last: boolean): void => tone(0, last ? 1175 : 880, 0.16, 0.12, 'triangle');
export const shutter = (): void => {
  hiss(0, 0.05, 0.5, 3200);
  hiss(0.09, 0.08, 0.4, 1900);
};
export const ding = (): void => {
  for (const [i, hz] of [784, 988, 1319].entries()) tone(i * 0.11, hz, 0.5, 0.1, 'sine');
};
export const whir = (): void => hiss(0, 1.6, 0.05, 700);
export const wakeAudio = (): void => void audio();
