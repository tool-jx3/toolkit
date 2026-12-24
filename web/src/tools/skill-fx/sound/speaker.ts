/** 預覽的聲音：從任何一秒開始播、一段一直重複，隨時可以停 */
import type { PcmAudio } from '@/core/audio';

export class Speaker {
  #ctx: AudioContext | null = null;
  #node: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  #buffer: AudioBuffer | null = null;
  /** 播到哪裡：開始的時刻與那時的位置 */
  #from = 0;
  #at = 0;

  /** 要在點擊、按鍵的當下呼叫，瀏覽器才准出聲 */
  wake(): AudioContext {
    this.#ctx ??= new AudioContext();
    if (this.#ctx.state === 'suspended') void this.#ctx.resume().catch(() => undefined);
    return this.#ctx;
  }
  load(pcm: PcmAudio | null): void {
    this.stop();
    this.#buffer = null;
    if (!pcm) return;
    const size = pcm.channels[0]!.length;
    const buffer = this.wake().createBuffer(pcm.channels.length, size, pcm.sampleRate);
    for (const [i, c] of pcm.channels.entries())
      buffer.copyToChannel(c as Float32Array<ArrayBuffer>, i);
    this.#buffer = buffer;
  }
  get playing(): boolean {
    return !!this.#node;
  }
  /** 現在播到第幾秒 */
  get time(): number {
    return this.#ctx ? this.#at + this.#ctx.currentTime - this.#from : 0;
  }
  play(
    at: number,
    { until, loop = false, volume = 1 }: { until?: number; loop?: boolean; volume?: number } = {},
  ) {
    this.stop();
    if (!this.#buffer) return;
    const ctx = this.wake();
    const end = Math.min(until ?? Number.POSITIVE_INFINITY, this.#buffer.duration);
    if (end - at < 0.005) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = this.#buffer;
    gain.gain.value = volume;
    source.connect(gain).connect(ctx.destination);
    if (loop) {
      source.loop = true;
      source.loopStart = at;
      source.loopEnd = end;
      source.start(0, at);
    } else source.start(0, at, end - at);
    this.#from = ctx.currentTime;
    this.#at = at;
    this.#node = { source, gain };
    source.onended = () => {
      if (this.#node?.source === source) this.#node = null;
    };
  }
  setVolume(v: number): void {
    const { currentTime } = this.#ctx ?? { currentTime: 0 };
    this.#node?.gain.gain.setTargetAtTime(v, currentTime, 0.03);
  }
  stop(): void {
    const node = this.#node;
    this.#node = null;
    if (!node || !this.#ctx) return;
    /* 淡掉一下下，不要「啪」一聲 */
    node.gain.gain.setTargetAtTime(0, this.#ctx.currentTime, 0.008);
    node.source.stop(this.#ctx.currentTime + 0.05);
  }
  close(): void {
    this.stop();
    void this.#ctx?.close().catch(() => undefined);
    this.#ctx = null;
    this.#buffer = null;
  }
}
