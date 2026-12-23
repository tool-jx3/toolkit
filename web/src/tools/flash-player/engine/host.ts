/**
 * 播放器：把 Ruffle 裝在一個同網域的 iframe 裡。
 * - 時間由 PlayerClock 控制（播放、暫停、逐格），聲音由 virtualAudioContext 跟著走。
 * - 動畫不能連到外面：iframe 的 fetch 只給使用者放進來的檔案，開新網頁、呼叫網頁程式都關掉。
 * - 遊戲的存檔（SharedObject）放在自己的前綴底下，不和網站的設定混在一起。
 * Ruffle 的程式和 WebAssembly 有 5 MB（壓縮後），開了動畫才下載。
 */
import ruffleUrl from '@ruffle-rs/ruffle/ruffle.js?url';
import { type AudioChunk, type PlayerAudio, virtualAudioContext } from './audio';
import { captureTime, PlayerClock } from './clock';
import { describeRequest, type FileRequest, findFile } from './files';

/* 檔名帶著版本的雜湊，用萬用字元找；另一份給很舊的瀏覽器（mvp），不放上網站 */
const [wasmUrl = ''] = Object.values(
  import.meta.glob<string>('../../../../node_modules/@ruffle-rs/ruffle/ruffle_web_bg.*.wasm', {
    query: '?url',
    import: 'default',
    eager: true,
  }),
);

const SAVE_PREFIX = 'trpg-toolkit:flash-player:save:';
/** 視窗在背景或電腦很忙時，一次最多補這麼多時間 */
const MAX_GAP_MS = 100;
/** 播放器一次更新最多補 5 格，再多就跳過：逐格錄製時一次不要走超過 3 格 */
const MOST_FRAMES = 3;

export interface MovieFile {
  name: string;
  data: Uint8Array<ArrayBuffer>;
}

export interface MovieMeta {
  width: number;
  height: number;
  frameRate: number;
  numFrames: number;
  swfVersion: number;
  backgroundColor: string | null;
  isActionScript3: boolean;
}

export type Quality = 'low' | 'medium' | 'high' | 'best';

export interface MovieOptions {
  transparent: boolean;
  quality: Quality;
}

export type PlayerProblem = 'download' | 'unsupported' | 'broken' | 'crashed';
export class PlayerError extends Error {
  readonly problem: PlayerProblem;
  constructor(problem: PlayerProblem, cause?: unknown) {
    super(problem, { cause });
    this.problem = problem;
  }
}

export interface HostEvents {
  onPlayingChange?: (playing: boolean) => void;
  /** 動畫想讀、但找不到的檔案 */
  onMissing?: (request: FileRequest) => void;
  onProblem?: (error: PlayerError) => void;
  /** 沒有硬體加速，播放可能會慢 */
  onSlow?: () => void;
}

interface RuffleElement extends HTMLElement {
  ruffle(): {
    load(options: Record<string, unknown>): Promise<void>;
    readonly metadata: MovieMeta | null;
  };
}
type RuffleWindow = Window &
  typeof globalThis & {
    RufflePlayer?: {
      config?: Record<string, unknown>;
      newest?: () => { createPlayer(): RuffleElement };
    };
  };

const PAGE =
  '<!doctype html><html style="height:100%"><head><meta charset="utf-8"></head>' +
  '<body style="height:100%;margin:0;overflow:hidden;background:transparent"></body></html>';

/** 逐格錄製時每一格交出來的畫面（下一格之前要用完） */
export type FrameSink = (canvas: HTMLCanvasElement, index: number) => void | Promise<void>;

/** 動畫要了檔案之後，等這麼久讓播放器讀進去，錄到的才和平常播放一樣 */
const FILE_WAIT_MS = 60;

const yieldTask = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });

export class PlayerHost {
  readonly frame: HTMLIFrameElement;
  private readonly events: HostEvents;
  private readonly clock = new PlayerClock();
  private audio: PlayerAudio | null = null;
  private player: RuffleElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ratio = 1;
  private volume = 1;
  private files: readonly MovieFile[] = [];
  private raf = 0;
  private last = 0;
  /** 動畫上一次要檔案是什麼時候 */
  private lastFetch = Number.NEGATIVE_INFINITY;
  /** 錄製時一次最多走幾毫秒 */
  private longest = 100;
  private playing = false;
  private stepping = false;
  private dead = false;
  private live: { index: number; fps: number; from: number; sink: FrameSink } | null = null;

  constructor(frame: HTMLIFrameElement, events: HostEvents = {}) {
    this.frame = frame;
    this.events = events;
  }

  /** 把 iframe 準備好、載入播放器（只做一次） */
  private async boot(): Promise<void> {
    const doc = this.frame.contentDocument;
    const win = this.frame.contentWindow as RuffleWindow | null;
    if (!doc || !win) throw new PlayerError('unsupported');
    /* document.write 讓 iframe 的網址和這一頁相同，動畫的相對路徑才解得開 */
    doc.open();
    doc.write(PAGE);
    doc.close();
    this.patch(win);
    const script = doc.createElement('script');
    script.src = new URL(ruffleUrl, document.baseURI).href;
    await new Promise<void>((resolve, reject) => {
      script.onload = () => resolve();
      script.onerror = () => reject(new PlayerError('download'));
      doc.head.append(script);
    });
    const api = win.RufflePlayer?.newest?.();
    if (!api) throw new PlayerError('unsupported');
    this.player = api.createPlayer();
    this.player.style.cssText = 'display:block;width:100%;height:100%';
    doc.body.append(this.player);
    /* 播放器自己的英文視窗會蓋住畫面、擋住滑鼠；要說的話改由這一頁用中文說 */
    const style = doc.createElement('style');
    style.textContent = '.modal,#unmute-overlay,#panic,#message-overlay{display:none!important}';
    const root = this.player.shadowRoot;
    root?.append(style);
    /* 沒有硬體加速時，滑鼠移到畫面上它才會打開那個視窗 */
    const slow = root?.querySelector('#hardware-acceleration-modal');
    if (slow)
      new MutationObserver(() => {
        if (!slow.classList.contains('hidden')) this.events.onSlow?.();
      }).observe(slow, { attributeFilter: ['class'] });
    win.addEventListener('error', () => this.checkCrash());
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  private patch(win: RuffleWindow): void {
    const { clock } = this;
    const define = (target: object, key: string, d: PropertyDescriptor) =>
      Object.defineProperty(target, key, { configurable: true, ...d });
    win.requestAnimationFrame = clock.request;
    win.cancelAnimationFrame = clock.cancel;
    define(win.performance, 'now', { value: clock.now });
    const RealDate = win.Date as DateConstructor;
    const epoch = Date.now();
    const at = () => epoch + clock.before + clock.now();
    win.Date = new Proxy(RealDate, {
      construct: (T, args) => (args.length ? Reflect.construct(T, args) : new T(at())),
      apply: () => new RealDate(at()).toString(),
      get: (T, key) => (key === 'now' ? at : Reflect.get(T, key)),
    });
    define(win, 'devicePixelRatio', { get: () => this.ratio });
    /* 分頁切到背景時由這裡暫停，不讓播放器自己停（逐格錄製要繼續） */
    define(win.document, 'hidden', { get: () => false });
    define(win.document, 'visibilityState', { get: () => 'visible' });
    define(win, 'localStorage', { value: savesOnly(win) });
    win.fetch = this.fetchFor(win, win.fetch.bind(win));
    win.open = () => null;
    if (win.AudioContext)
      win.AudioContext = virtualAudioContext(win.AudioContext, (audio) => {
        this.audio = audio;
        audio.setVolume(this.volume);
        if (this.stepping) audio.hold();
      });
    /* 畫完之後還讀得到畫面 */
    const proto = win.HTMLCanvasElement.prototype;
    const getContext = proto.getContext as (
      this: HTMLCanvasElement,
      kind: string,
      options?: object,
    ) => RenderingContext | null;
    proto.getContext = function (this: HTMLCanvasElement, kind: string, options?: object) {
      return getContext.call(
        this,
        kind,
        /webgl/.test(kind) ? { ...options, preserveDrawingBuffer: true } : options,
      );
    } as typeof proto.getContext;
    win.RufflePlayer = {
      config: {
        autoplay: 'on',
        unmuteOverlay: 'hidden',
        splashScreen: false,
        contextMenu: 'off',
        polyfills: false,
        letterbox: 'off',
        allowScriptAccess: false,
        allowNetworking: 'internal',
        openUrlMode: 'deny',
        backgroundExecutionMode: 'none',
        upgradeToHttps: false,
        /* WebGPU 的畫面讀不出來 */
        preferredRenderer: 'wgpu-webgl',
        /* 用電腦裡的字型畫動態文字：內建的字型沒有中文、日文 */
        deviceFontRenderer: 'canvas',
        logLevel: 'error',
      },
    };
  }

  /**
   * 播放器只拿得到自己的 WebAssembly 和使用者放進來的檔案。
   * 回應要用那個視窗自己的 Response 做，播放器才認得。
   */
  private fetchFor(win: RuffleWindow, load: typeof fetch): typeof fetch {
    return async (input) => {
      const url = typeof input === 'object' && 'url' in input ? input.url : String(input);
      if (/\/ruffle_web[^/]*\.wasm$/.test(url)) {
        if (/mvp/.test(url)) throw new PlayerError('unsupported');
        return load(new URL(wasmUrl, document.baseURI));
      }
      this.lastFetch = performance.now();
      const request = describeRequest(url, document.baseURI);
      const file = findFile(this.files, request);
      if (file) return new win.Response(file.data);
      this.events.onMissing?.(request);
      return new win.Response(null, { status: 404 });
    };
  }

  private checkCrash(): boolean {
    if (this.dead) return true;
    if (!this.player?.shadowRoot?.querySelector('#panic')) return false;
    this.dead = true;
    this.setPlaying(false);
    this.events.onProblem?.(new PlayerError('crashed'));
    return true;
  }

  private onVisibility = () => {
    if (!this.stepping) this.audio?.setPaused(document.hidden || !this.playing);
    this.last = performance.now();
  };

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const gap = Math.min(MAX_GAP_MS, Math.max(0, now - this.last));
    this.last = now;
    if (this.stepping || this.dead || !this.canvas) return;
    if (!this.playing) {
      this.clock.tick(0);
      return;
    }
    this.clock.tick(gap);
    const { live, canvas } = this;
    if (!live) return;
    const due = Math.floor(((this.clock.time - live.from) / 1000) * live.fps);
    /* 掉格時同一個畫面補進每一格，時間才不會變短 */
    while (live.index <= due) void live.sink(canvas, live.index++);
  };

  /** 從頭開始放一部動畫（換檔、重播、改設定都用它） */
  async load(
    file: MovieFile,
    files: readonly MovieFile[],
    options: MovieOptions,
    { play = true }: { play?: boolean } = {},
  ): Promise<MovieMeta> {
    this.files = files;
    if (!this.player) await this.boot();
    const player = this.player as RuffleElement;
    this.canvas = null;
    this.live = null;
    this.clock.restart();
    try {
      await player.ruffle().load({
        data: file.data,
        swfFileName: file.name.replace(/\.exe$/i, '.swf').replace(/^.*\//, ''),
        wmode: options.transparent ? 'transparent' : 'opaque',
        quality: options.quality,
      });
    } catch (e) {
      throw new PlayerError(e instanceof PlayerError ? e.problem : 'broken', e);
    }
    const meta = player.ruffle().metadata;
    this.canvas = player.shadowRoot?.querySelector('canvas') ?? null;
    if (!meta || !this.canvas || this.checkCrash()) throw new PlayerError('broken');
    const frameMs = 1000 / (meta.frameRate || 24);
    this.longest = MOST_FRAMES * frameMs;
    /* 播放器要過一格的時間才會畫出第一格：先走完，之後的時間 0 就是第一格 */
    this.clock.tick(frameMs);
    this.setPlaying(play);
    return { ...meta };
  }

  /** 畫面的細緻度：動畫的 1 px 畫成幾個像素 */
  setRatio(ratio: number): void {
    if (!this.stepping) this.ratio = ratio;
  }

  setVolume(volume: number): void {
    this.volume = volume;
    this.audio?.setVolume(volume);
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  setPlaying(playing: boolean): void {
    const changed = this.playing !== playing;
    this.playing = playing;
    if (!this.stepping) this.audio?.setPaused(!playing || document.hidden);
    if (changed) this.events.onPlayingChange?.(playing);
  }

  focus(): void {
    this.frame.contentWindow?.focus();
    this.player?.focus();
  }

  /** 目前的畫面（複製一份） */
  snapshot(ratio = this.ratio): HTMLCanvasElement | null {
    const { canvas } = this;
    if (!canvas || this.stepping) return null;
    const before = this.ratio;
    this.ratio = ratio;
    this.clock.tick(0);
    const copy = document.createElement('canvas');
    copy.width = canvas.width;
    copy.height = canvas.height;
    copy.getContext('2d')?.drawImage(canvas, 0, 0);
    this.ratio = before;
    this.clock.tick(0);
    return copy;
  }

  /** 暫停時往前走一小段 */
  nudge(ms: number): void {
    if (this.stepping || this.dead) return;
    this.setPlaying(false);
    this.audio?.hold();
    this.audio?.advance(ms / 1000);
    this.clock.tick(ms);
    this.audio?.release();
    this.audio?.setPaused(true);
  }

  /**
   * 一格一格錄：和電腦快慢無關，每一格都剛好隔 1 ÷ fps 秒。錄完停在最後一格。
   * skip：先往前走幾秒再開始錄。
   */
  async capture(o: {
    fps: number;
    frames: number;
    ratio: number;
    skip?: number;
    sink: FrameSink;
    signal?: AbortSignal;
  }): Promise<{ audio: AudioChunk[]; rate: number }> {
    const { canvas, clock } = this;
    if (!canvas || this.stepping || this.dead) throw new PlayerError('broken');
    const before = this.ratio;
    this.setPlaying(false);
    this.stepping = true;
    this.ratio = o.ratio;
    this.audio?.hold();
    const forward = (ms: number) => {
      const steps = Math.max(1, Math.ceil(ms / this.longest));
      for (let i = 0; i < steps; i++) {
        this.audio?.advance(ms / steps / 1000);
        clock.tick(ms / steps);
      }
      if (this.checkCrash()) throw new PlayerError('crashed');
    };
    const settle = async () => {
      await yieldTask();
      while (performance.now() - this.lastFetch < FILE_WAIT_MS)
        await new Promise((r) => setTimeout(r, 10));
    };
    try {
      clock.tick(0);
      await settle();
      const pace = 1000 / o.fps;
      for (let left = (o.skip ?? 0) * 1000; left > 0.01; left -= pace) {
        if (o.signal?.aborted) throw o.signal.reason;
        forward(Math.min(pace, left));
        await settle();
      }
      const stop = this.audio?.record();
      const from = clock.time;
      for (let i = 0; i < o.frames; i++) {
        if (o.signal?.aborted) throw o.signal.reason;
        forward(from + captureTime(i, o.fps) - clock.time);
        await o.sink(canvas, i);
        await settle();
      }
      /* 停在這一段的結尾，之後可以接著錄下一段 */
      forward(from + (o.frames * 1000) / o.fps - clock.time);
      return { audio: stop?.() ?? [], rate: this.audio?.sampleRate ?? 44100 };
    } finally {
      this.ratio = before;
      this.stepping = false;
      this.audio?.release();
      this.audio?.setPaused(true);
      if (!this.dead) clock.tick(0);
    }
  }

  /** 邊玩邊錄：照真正的時間播放，同時把畫面交給 sink；回傳的函式停止並交出聲音 */
  startLive(o: { fps: number; ratio: number; sink: FrameSink }): () => {
    audio: AudioChunk[];
    rate: number;
    seconds: number;
  } {
    const before = this.ratio;
    this.ratio = o.ratio;
    this.setPlaying(true);
    const from = this.clock.time;
    const stop = this.audio?.record();
    this.live = { index: 0, fps: o.fps, from, sink: o.sink };
    return () => {
      const seconds = (this.live?.index ?? 0) / o.fps;
      this.live = null;
      this.ratio = before;
      return { audio: stop?.() ?? [], rate: this.audio?.sampleRate ?? 44100, seconds };
    };
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.dead = true;
    this.playing = false;
    this.audio?.setPaused(true);
    this.player?.remove();
    this.player = null;
    this.canvas = null;
  }
}

/** 只看得到自己前綴的 localStorage（播放器用 `存檔[名稱]` 的寫法讀寫） */
function savesOnly(win: Window): Storage {
  const store = win.localStorage;
  const keys = () =>
    Object.keys(store)
      .filter((k) => k.startsWith(SAVE_PREFIX))
      .map((k) => k.slice(SAVE_PREFIX.length));
  const methods: Record<string, unknown> = {
    key: (i: number) => keys()[i] ?? null,
    getItem: (k: string) => store.getItem(SAVE_PREFIX + k),
    setItem: (k: string, v: string) => store.setItem(SAVE_PREFIX + k, v),
    removeItem: (k: string) => store.removeItem(SAVE_PREFIX + k),
    clear: () => {
      for (const k of keys()) store.removeItem(SAVE_PREFIX + k);
    },
  };
  return new Proxy({} as Storage, {
    get(_, k) {
      if (typeof k !== 'string') return undefined;
      if (k === 'length') return keys().length;
      return methods[k] ?? store.getItem(SAVE_PREFIX + k) ?? undefined;
    },
    set(_, k, v) {
      store.setItem(SAVE_PREFIX + String(k), String(v));
      return true;
    },
    deleteProperty(_, k) {
      store.removeItem(SAVE_PREFIX + String(k));
      return true;
    },
    has: (_, k) => store.getItem(SAVE_PREFIX + String(k)) !== null,
    ownKeys: keys,
    getOwnPropertyDescriptor: (_, k) => {
      const value = store.getItem(SAVE_PREFIX + String(k));
      return value === null
        ? undefined
        : { value, writable: true, enumerable: true, configurable: true };
    },
  });
}
