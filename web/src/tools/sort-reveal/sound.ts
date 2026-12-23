/** 跟著每一步響的聲音：位置越後面音越高，排完由低到高掃一次 */
import type { PcmAudio } from '@/core/audio';
import { momentAt, type Show } from './art';
import type { SortDoc } from './model';
import { stateAt } from './sorts';

const TICK = 1 / 36;
export function sortAudio(d: SortDoc, s: Show, sampleRate = 32000): PcmAudio {
  const out = new Float32Array(Math.ceil(s.duration * sampleRate));
  const n = Math.max(1, s.spots.length - 1);
  /* 五聲音階，亂跳也不刺耳 */
  const pitch = (v: number) => {
    const step = Math.round((v / n) * 19);
    return 196 * 2 ** ((Math.floor(step / 5) * 12 + [0, 2, 4, 7, 9][step % 5]!) / 12);
  };
  const beep = (t: number, hz: number, len: number, gain: number) => {
    const [at, size] = [Math.round(t * sampleRate), Math.round(len * sampleRate)];
    for (let i = 0; i < size && at + i < out.length; i++) {
      const q = i / sampleRate;
      const env = Math.min(1, i / (0.003 * sampleRate)) * (1 - i / size) ** 1.6;
      const p = (q * hz) % 1;
      /* 三角波加一點高八度 */
      const wave = 1 - 4 * Math.abs(p - 0.5) + 0.25 * Math.sin(4 * Math.PI * hz * q);
      out[at + i]! += wave * env * gain;
    }
  };
  let last = -1;
  for (let t = 0; t < s.duration; t += TICK) {
    const m = momentAt(s, t);
    if (m.phase === 'intro' || m.phase === 'done' || m.step === last) continue;
    last = m.step;
    const op = m.replay.ops[m.step];
    if (!op) continue;
    const i = op[0] === 'a' ? 0 : op[1];
    const v = op[0] === 'w' ? op[2] : (stateAt(m.replay, m.step)[i] ?? 0);
    beep(t, pitch(v), TICK * 2.4, op[0] === 'c' ? 0.2 : 0.32);
  }
  const end = s.parts.intro + s.parts.shuffle + s.parts.sort;
  for (let i = 0; i < 20; i++) beep(end + i * 0.022, pitch((i / 19) * n), 0.12, 0.26);
  const peak = out.reduce((a, v) => Math.max(a, Math.abs(v)), 0) || 1;
  const gain = ((d.volume / 100) * 0.9) / Math.max(1, peak);
  for (let i = 0; i < out.length; i++) out[i]! *= gain;
  return { sampleRate, channels: [out] };
}
