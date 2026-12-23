/**
 * 給播放器用的 AudioContext。平常照真正的時間出聲；逐格錄製時改用自己的時鐘：
 * 畫面往前一格，聲音也剛好往前一格，錄得比播放快或慢都不會走音、不會跑掉。
 *
 * Ruffle 把聲音混成一小段一小段（約 0.05 秒）的緩衝，排好幾點播、播完再要下一段，
 * 所以只要接手「現在幾點」和「哪一段播完了」就可以控制它；混好的聲音也從這裡抄一份。
 */

/** 混好的一小段聲音 */
export interface AudioChunk {
  /** 相對於錄製開始的時間（秒），可能是負的 */
  at: number;
  channels: Float32Array[];
}

/** 把一小段一小段的聲音接成一整段（純函式） */
export function joinChunks(
  chunks: readonly AudioChunk[],
  seconds: number,
  rate: number,
): Float32Array[] {
  const n = Math.max(1, Math.round(seconds * rate));
  const out = [new Float32Array(n), new Float32Array(n)];
  /* 緊接在上一段後面的就直接接上，不照時間四捨五入，避免接縫重疊或漏掉一個取樣 */
  let next = Number.NaN;
  for (const c of chunks) {
    const len = c.channels[0]?.length ?? 0;
    const want = Math.round(c.at * rate);
    const at = Math.abs(want - next) <= 2 ? next : want;
    next = at + len;
    out.forEach((ch, k) => {
      const src = c.channels[k] ?? c.channels[0];
      if (!src) return;
      const from = Math.max(0, -at);
      const count = Math.min(len, n - at) - from;
      if (count > 0) ch.set(src.subarray(from, from + count), at + from);
    });
  }
  return out;
}

/** 有沒有聲音（全部都是 0 就不必放進影片） */
export const isSilent = (channels: readonly Float32Array[]): boolean =>
  channels.every((ch) => ch.every((v) => Math.abs(v) < 1e-4));

interface Pending {
  node: VirtualSource;
  buffer: AudioBuffer;
  start: number;
  end: number;
  real: AudioBufferSourceNode | null;
}

interface VirtualSource {
  buffer: AudioBuffer | null;
  onended: (() => void) | null;
  connect(): void;
  disconnect(): void;
  start(when?: number): void;
  stop(): void;
}

/** 目前這個播放器的聲音 */
export interface PlayerAudio {
  readonly sampleRate: number;
  /** 改用自己的時鐘（不出聲） */
  hold(): void;
  /** 自己的時鐘往前走 */
  advance(seconds: number): void;
  /** 換回真正的時間 */
  release(): void;
  /** 暫停、繼續出聲 */
  setPaused(paused: boolean): void;
  setVolume(volume: number): void;
  /** 開始抄一份；回傳的函式停止並交出抄到的 */
  record(): () => AudioChunk[];
}

type ContextClass = typeof AudioContext;

/** 做出要裝進播放器那個視窗的 AudioContext；每次播放器建立新的就交給 onCreate */
export function virtualAudioContext(
  Base: ContextClass,
  onCreate: (audio: PlayerAudio) => void,
): ContextClass {
  return class VirtualAudioContext extends Base {
    constructor(options?: AudioContextOptions) {
      super(options);
      const real = {
        now: () => super.currentTime,
        source: () => super.createBufferSource(),
        suspend: () => super.suspend(),
        resume: () => super.resume(),
      };
      const gain = this.createGain();
      gain.connect(super.destination);

      let held = false;
      let paused = false;
      let clock = 0;
      let shift = 0;
      let pending: Pending[] = [];
      let tape: { from: number; chunks: AudioChunk[] } | null = null;
      const now = () => (held ? clock : real.now() + shift);

      const finish = (p: Pending) => {
        pending = pending.filter((x) => x !== p);
        p.node.onended?.();
      };
      const sound = (p: Pending) => {
        const node = real.source();
        node.buffer = p.buffer;
        node.connect(gain);
        const late = Math.max(0, now() - p.start);
        node.onended = () => finish(p);
        node.start(Math.max(0, p.start - shift), Math.min(late, p.buffer.duration));
        p.real = node;
      };
      const silence = (p: Pending) => {
        if (!p.real) return;
        p.real.onended = null;
        p.real.stop();
        p.real.disconnect();
        p.real = null;
      };
      /* 換成假的節點：排程由上面接手 */
      const createSource = (): VirtualSource => {
        const node: VirtualSource = {
          buffer: null,
          onended: null,
          connect() {},
          disconnect() {},
          stop() {},
          start(when = 0) {
            const { buffer } = node;
            if (!buffer) return;
            const start = Math.max(when, now());
            const p: Pending = { node, buffer, start, end: start + buffer.duration, real: null };
            pending.push(p);
            if (tape)
              tape.chunks.push({
                /* 混音的當下就是畫面的當下：不算排隊等播的時間，聲音才會對上畫面 */
                at: start - buffer.duration - tape.from,
                channels: Array.from({ length: buffer.numberOfChannels }, (_, i) =>
                  buffer.getChannelData(i).slice(),
                ),
              });
            if (!held) sound(p);
          },
        };
        return node;
      };
      Object.defineProperties(this, {
        currentTime: { get: now },
        /* 瀏覽器還沒放行出聲時也照常播放，不然播放器會蓋上「按一下取消靜音」 */
        state: { get: () => 'running' },
        createBufferSource: { value: createSource },
        suspend: { value: async () => {} },
        resume: {
          value: async () => {
            if (!held && !paused) await real.resume();
          },
        },
      });

      onCreate({
        sampleRate: this.sampleRate,
        hold() {
          if (held) return;
          clock = now();
          held = true;
          pending.forEach(silence);
        },
        advance(seconds) {
          const goal = clock + seconds;
          for (;;) {
            const p = pending.reduce<Pending | null>((a, b) => (a && a.end <= b.end ? a : b), null);
            if (!p || p.end > goal) break;
            clock = Math.max(clock, p.end);
            finish(p);
          }
          clock = goal;
        },
        release() {
          if (!held) return;
          held = false;
          shift = clock - real.now();
          for (const p of pending) sound(p);
        },
        setPaused(v) {
          paused = v;
          void (v ? real.suspend() : real.resume()).catch(() => {});
        },
        setVolume(v) {
          gain.gain.value = v;
        },
        record() {
          const mine = { from: now(), chunks: [] as AudioChunk[] };
          tape = mine;
          return () => {
            if (tape === mine) tape = null;
            return mine.chunks;
          };
        },
      });
    }
  };
}
