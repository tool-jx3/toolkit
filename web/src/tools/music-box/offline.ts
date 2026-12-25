/** 把整首算成聲音檔（和播放用同一套線路） */
import { type PcmAudio, pcmFromAudioBuffer } from '@/core/audio';
import { type MusicBoxDoc, planSet } from './model';
import { type Plan, planKit } from './plan';
import { boxKit } from './sound';

export const RATE = 44100;
/** 齒輪一秒轉幾格（原速時） */
export const COGS = 9;
export const planOf = (d: MusicBoxDoc): Plan => planKit().make(planSet(d));
/** 齒輪的聲音在第幾秒：跟著速度變慢 */
export function cogTimes(plan: Plan, perBeat: number, loop: boolean): number[] {
  const out: number[] = [];
  const end = loop ? plan.total : plan.secAt(plan.last);
  /* 每一格轉過固定的拍數 */
  const step = perBeat / COGS;
  const n = Math.floor(plan.last / step);
  const whole = loop ? plan.last / Math.max(1, n) : step;
  for (let i = 0; i < n; i++) {
    const at = plan.secAt(i * whole);
    if (at < end) out.push(at);
  }
  return out;
}

export async function renderSound(d: MusicBoxDoc): Promise<PcmAudio> {
  const plan = planOf(d);
  const loop = d.end === 'loop';
  /* 重複的：連彈三次取中間那次，頭尾的餘音才接得起來 */
  const rounds = loop ? Math.max(2, Math.ceil(5 / plan.total) + 1) : 1;
  const frames = Math.ceil(plan.total * rounds * RATE);
  const ctx = new OfflineAudioContext(2, frames, RATE);
  const kit = boxKit();
  const box = kit.wire(ctx, ctx.destination, d.sound);
  if (d.wind && !loop) box.windUp(0.1);
  const cogs = d.sound.gears > 0 ? cogTimes(plan, d.bpm / 60, loop) : [];
  for (let r = 0; r < rounds + (loop ? 1 : 0); r++) {
    const from = r * plan.total;
    for (const h of plan.hits) box.strike(h.p, from + h.at, powerOf(h.i, d), true);
    for (const t of cogs) if (from + t < plan.total * rounds) box.tick(from + t);
  }
  const all = pcmFromAudioBuffer(await ctx.startRendering());
  const skip = loop ? Math.round(plan.total * (rounds - 1) * RATE) : 0;
  const size = loop ? Math.round(plan.total * RATE) : frames;
  const channels = all.channels.map((c) => c.slice(skip, skip + size));
  let peak = 0;
  for (const c of channels) for (const x of c) peak = Math.max(peak, Math.abs(x));
  /* 太小聲的拉大；音量調小的維持比例 */
  const k = peak > 0 ? Math.min((0.89 * (0.35 + 0.65 * (d.sound.volume / 100))) / peak, 6) : 1;
  const fade = Math.round(0.4 * RATE);
  for (const c of channels)
    for (let i = 0; i < c.length; i++)
      c[i]! *= k * (loop ? 1 : Math.min(1, (c.length - 1 - i) / fade));
  return { sampleRate: RATE, channels };
}
/** 每一下的力道稍微不同，不會像機器 */
export const powerOf = (i: number, d: Pick<MusicBoxDoc, 'notes' | 'bar'>): number => {
  const n = d.notes[i];
  const strong = n && n.t % (d.bar * 12) === 0 ? 0.08 : 0;
  return 0.86 + strong + 0.06 * Math.sin(i * 12.9);
};
