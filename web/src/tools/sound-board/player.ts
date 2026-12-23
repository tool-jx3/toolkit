/** 播放：每一格可以疊著響；「重複」的再按一次停。不存檔的部分都在這裡 */
import { create } from 'zustand';
import { decodeAudio, type PcmAudio } from '@/core/audio';
import { assets, type Pad, tool } from './model';
import { RATE, synth } from './synth';

/** 正在響的格子：id → 幾個聲音 */
export const usePlaying = create<{ on: Record<string, number>; missing: Record<string, true> }>(
  () => ({ on: {}, missing: {} }),
);
interface Voice {
  pad: string;
  node: AudioBufferSourceNode;
  gain: GainNode;
}
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const voices = new Set<Voice>();
const clips = new Map<string, Promise<PcmAudio | null>>();

const count = (pad: string, by: number) =>
  usePlaying.setState((s) => {
    const n = (s.on[pad] ?? 0) + by;
    const on = { ...s.on };
    if (n > 0) on[pad] = n;
    else delete on[pad];
    return { on };
  });
/** 這一格原本的聲音（還沒調音量與快慢）；音檔不見了是 null */
export function source(p: Pad): Promise<PcmAudio | null> {
  if (!p.file) return Promise.resolve({ sampleRate: RATE, channels: [synth(p.sound)] });
  const { id } = p.file;
  let c = clips.get(id);
  if (!c) {
    c = assets.get(id).then((b) => (b ? decodeAudio(b) : null));
    c.catch(() => clips.delete(id));
    clips.set(id, c);
  }
  return c;
}
/** 照音量與快慢算好（匯出用） */
export async function rendered(p: Pad): Promise<PcmAudio> {
  const s = await source(p);
  if (!s) throw new Error('找不到這一格的音檔，請再選一次。');
  const k = p.rate / 100;
  const g = p.volume / 100;
  const n = Math.max(1, Math.round(s.channels[0]!.length / k));
  return {
    sampleRate: s.sampleRate,
    channels: s.channels.map((x) =>
      new Float32Array(n).map((_, i) => {
        const t = i * k;
        const j = Math.floor(t);
        const a = x[j] ?? 0;
        return Math.max(-1, Math.min(1, (a + ((x[j + 1] ?? 0) - a) * (t - j)) * g));
      }),
    ),
  };
}
const level = () => (tool.now().volume / 100) ** 1.5;
export function setVolume(): void {
  if (ctx && master) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.02);
}
function fade(v: Voice, seconds: number): void {
  if (!ctx) return;
  const t = ctx.currentTime;
  v.gain.gain.cancelScheduledValues(t);
  v.gain.gain.setValueAtTime(v.gain.gain.value, t);
  v.gain.gain.linearRampToValueAtTime(0, t + seconds);
  v.node.stop(t + seconds + 0.02);
}
export function stopPad(id: string, seconds = 0.15): void {
  for (const v of voices) if (v.pad === id) fade(v, seconds);
}
export function stopAll(): void {
  for (const v of voices) fade(v, 0.35);
}
export async function trigger(p: Pad): Promise<void> {
  if (p.loop && usePlaying.getState().on[p.id]) {
    stopPad(p.id, 0.3);
    return;
  }
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = level();
    /* 疊很多個也不會破音 */
    master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  }
  void ctx.resume();
  const pcm = await source(p).catch(() => null);
  usePlaying.setState((s) => {
    const missing = { ...s.missing };
    if (pcm) delete missing[p.id];
    else missing[p.id] = true;
    return { missing };
  });
  if (!pcm || !ctx || !master) return;
  const buf = ctx.createBuffer(pcm.channels.length, pcm.channels[0]!.length, pcm.sampleRate);
  for (const [i, c] of pcm.channels.entries()) buf.copyToChannel(c as Float32Array<ArrayBuffer>, i);
  const node = ctx.createBufferSource();
  node.buffer = buf;
  node.loop = p.loop;
  node.playbackRate.value = p.rate / 100;
  const gain = ctx.createGain();
  gain.gain.value = p.volume / 100;
  node.connect(gain).connect(master);
  const v: Voice = { pad: p.id, node, gain };
  voices.add(v);
  count(p.id, 1);
  node.onended = () => {
    voices.delete(v);
    count(p.id, -1);
    gain.disconnect();
  };
  node.start();
}
