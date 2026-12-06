/**
 * 動畫播放狀態（requestAnimationFrame 驅動）。回傳值可直接展開給 Transport：
 *   const playback = usePlayback({ duration: 3, renderEachFrame: false });
 *   usePlaybackFrame(playback.clock, draw);       // 預覽的畫布每格自己畫
 *   <Transport {...playback} segments={segments} />
 * 使用者設定「減少動態效果」時預設不自動播放。
 * 從頭播放（onRestart）與改時間（onTimeChange、play 從結尾重來）立刻生效：播放中也不會被迴圈用舊的時間蓋掉，
 * 而且要求的那個時間至少顯示一個畫面才往下播（例如改設定後一定看得到第 1 格）。
 *
 * G2 擴充（都是選填，不給時行為不變）：
 * - `loopGap`：循環時每輪播完先停在最後一刻這麼多秒再從頭（例：檔案只播一次時，預覽每輪之間停 1.2 秒）。
 * - 播放速度：`rate` 是初始值（之後改 rate 也會跟著），回傳的 `rate`／`setRate` 給 Transport 的速度欄
 *   （`<Transport {...playback} onRateChange={playback.setRate} />`；不給 onRateChange 時 Transport 不顯示速度欄）。
 *
 * 2026-12「動畫預覽不要每格重繪」：
 * - 回傳多了 `clock`（`PlaybackClock`）：`clock.time` 是目前的時間，`clock.subscribe` 在時間改變時通知
 *   （播放中每格、拖時間軸、從頭播放…）；兩種寫法都有。
 * - 選項 `renderEachFrame: false`：時間不進 React 的 state，播放中、拖時間軸時整個元件**不會**重新 render；
 *   回傳值沒有 `time`（型別是 `ClockPlayback`）。預覽的畫布用 `usePlaybackFrame` 每格自己畫，要顯示時間的小元件用
 *   `usePlaybackTime` 自己訂閱，Transport 收到 `clock`（沒有 `time`）時自己訂閱。不給時（預設 true）和以前相同。
 * - 通知的時機（renderEachFrame: false）：播放中每格在這一格畫完之後（和以前重新繪製的時機相同）、單純改時間（拖時間軸）
 *   立刻通知；改時間的同時要播放或暫停
 *   （從頭播放、從結尾再播、暫停並停在某個時間、不循環播到最後停下）時，等 React 把新的 playing 畫上去之後才通知，
 *   訂閱者讀到的 playing 和時間一致（和以前「時間與 playing 同一次重新繪製」相同）。
 */
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';

export interface PlaybackOptions {
  duration: number;
  /** 預設循環（預設 true） */
  loop?: boolean;
  /** 開啟時自動播放（預設 true；減少動態效果時為 false） */
  autoPlay?: boolean;
  /** 播放速度倍率（預設 1） */
  rate?: number;
  /** 循環時每輪結尾多停幾秒（預設 0） */
  loopGap?: number;
  /**
   * 時間改變時更新回傳的 `time`，讓整個元件重新 render（預設 true，舊的寫法）。
   * 給 false：時間只從 `clock` 讀（`usePlaybackFrame`、`usePlaybackTime`、Transport 的 `clock`），回傳值沒有 `time`。
   * 元件存在期間不要切換。
   */
  renderEachFrame?: boolean;
}

/** 播放的時鐘：讀目前的時間、訂閱時間的改變（不經過 React 的 state） */
export interface PlaybackClock {
  /** 目前顯示的時間（秒）；播放中每格更新 */
  readonly time: number;
  /** 時間改變時呼叫 listener（播放中每格、拖時間軸、從頭播放…）；回傳取消訂閱的函式 */
  subscribe(listener: (time: number) => void): () => void;
}

/** 兩種寫法共同的部分 */
export interface PlaybackControls {
  duration: number;
  playing: boolean;
  loop: boolean;
  /** 目前的播放速度 */
  rate: number;
  /** 播放的時鐘（讀時間、訂閱時間的改變；不會讓元件重新 render） */
  clock: PlaybackClock;
  onTimeChange: (t: number) => void;
  onPlayingChange: (playing: boolean) => void;
  onLoopChange: (loop: boolean) => void;
  onRestart: () => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  /** 改播放速度（只影響預覽） */
  setRate: (rate: number) => void;
}

/** 舊的寫法（`renderEachFrame` 不給或 true）：`time` 每格更新，整個元件跟著重新 render */
export interface Playback extends PlaybackControls {
  time: number;
}

/** `renderEachFrame: false`：沒有 `time`，時間從 `clock` 讀 */
export type ClockPlayback = PlaybackControls;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 通知訂閱者；某個訂閱者出錯不會中斷播放迴圈或其他訂閱者（錯誤照樣丟出來，只是延到之後） */
const emit = (listeners: Set<(t: number) => void>, t: number) => {
  for (const l of [...listeners]) {
    try {
      l(t);
    } catch (err) {
      queueMicrotask(() => {
        throw err;
      });
    }
  }
};

export function usePlayback(options: PlaybackOptions & { renderEachFrame: false }): ClockPlayback;
export function usePlayback(options: PlaybackOptions): Playback;
export function usePlayback({
  duration,
  loop: initialLoop = true,
  autoPlay,
  rate: rateOption = 1,
  loopGap = 0,
  renderEachFrame = true,
}: PlaybackOptions): Playback | ClockPlayback {
  /* renderEachFrame: false 時不會更新（一直是 0） */
  const [time, setTimeState] = useState(0);
  const [playing, setPlaying] = useState(() => autoPlay ?? !prefersReducedMotion());
  /* 要求的 playing 與 React 已經畫上去的 playing（不一樣＝還在等重新繪製） */
  const requested = useRef(playing);
  const committed = useRef(playing);
  const [loop, setLoop] = useState(initialLoop);
  const [rate, setRateState] = useState(rateOption);
  /* 外部改了 rate 選項時跟著改 */
  useEffect(() => setRateState(rateOption), [rateOption]);
  const opts = useRef({ duration, loop, rate, loopGap, renderEachFrame });
  opts.current = { duration, loop, rate, loopGap, renderEachFrame };
  /*
   * 播放迴圈讀的時鐘。所有改時間的地方都同步寫進這裡（不等 React 重新繪製），
   * 否則「從頭播放」之後、重新繪製之前跑到的那一格會用舊的時間把歸零蓋掉。
   * clock 含循環結尾的停留（顯示的時間＝min(clock, duration)）。
   * held：外部要求的時間，迴圈的下一格先照原樣顯示（不往前推），保證看得到要求的那一格。
   */
  const clock = useRef({ clock: 0, time: 0, held: false });
  /* 對外的時鐘（物件與 subscribe 都固定不變，可以直接給 useSyncExternalStore） */
  const [pub] = useState(() => {
    const listeners = new Set<(t: number) => void>();
    const api: PlaybackClock = {
      get time() {
        return clock.current.time;
      },
      subscribe(listener) {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    };
    /* emitted：上次通知的時間；deferred：等 playing 畫上去之後才通知 */
    return { api, listeners, emitted: 0, deferred: false };
  });
  /** 通知訂閱者（和上次通知的時間一樣時不通知，和 React 的 state 一樣） */
  const notify = useCallback(() => {
    const t = clock.current.time;
    if (Object.is(pub.emitted, t)) return;
    pub.emitted = t;
    emit(pub.listeners, t);
  }, [pub]);
  /*
   * 播放中每格的通知排在這一格畫完之後的工作（MessageChannel，和以前 React 重新繪製的時機相同），不在 rAF 裡：
   * 2D 畫布在 rAF 裡畫，這一格的合成要等畫布點陣化完（軟體畫布〔willReadFrequently、沒有 GPU〕時主執行緒的時間多一倍以上），
   * 畫在這一格之後則和以前一樣。一格只排一次；送出時還在等 playing 畫上去的話改成等著。
   */
  const queued = useRef(false);
  const channel = useRef<MessageChannel | null>(null);
  useEffect(() => {
    if (typeof MessageChannel === 'undefined') return;
    const ch = new MessageChannel();
    ch.port1.onmessage = () => {
      queued.current = false;
      if (requested.current !== committed.current) pub.deferred = true;
      else notify();
    };
    channel.current = ch;
    return () => {
      ch.port1.onmessage = null;
      ch.port1.close();
      ch.port2.close();
      channel.current = null;
      queued.current = false;
    };
  }, [pub, notify]);
  /** 寫進時鐘並通知訂閱者（播放迴圈的每一格排在這一格之後）；舊的寫法另外更新 state */
  const setTime = useCallback(
    (t: number, fromTick = false) => {
      clock.current.time = t;
      if (opts.current.renderEachFrame) {
        notify();
        setTimeState(t);
      } else if (requested.current !== committed.current) pub.deferred = true;
      else if (fromTick && channel.current) {
        if (!queued.current) {
          queued.current = true;
          channel.current.port2.postMessage(0);
        }
      } else notify();
    },
    [pub, notify],
  );
  /** 播放／暫停（記下要求的值；時間的通知等它畫上去） */
  const changePlaying = useCallback(
    (p: boolean) => {
      requested.current = p;
      setPlaying(p);
      /* 又改回已經畫上去的值（不會重新繪製）：等著的通知馬上送出 */
      if (p === committed.current && pub.deferred) {
        pub.deferred = false;
        notify();
      }
    },
    [pub, notify],
  );
  useLayoutEffect(() => {
    committed.current = playing;
  });
  useEffect(() => {
    if (!pub.deferred || requested.current !== playing) return;
    pub.deferred = false;
    notify();
  }, [playing, pub, notify]);

  /** 迴圈自己推進時間 */
  const advance = useCallback(
    (c: number, t: number) => {
      clock.current.clock = c;
      setTime(t, true);
    },
    [setTime],
  );
  /** 外部要求的時間（重播、拖時間軸、改設定後從頭播放…） */
  const seek = useCallback(
    (t: number) => {
      clock.current.clock = t;
      clock.current.held = true;
      setTime(t);
    },
    [setTime],
  );

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const k = clock.current;
      /*
       * 已經要求暫停、React 還沒畫上去（這個迴圈要等那時才收掉）：不再推進時間，
       * 否則會蓋掉暫停時設好的時間（例：播到某一步的結尾停下，多走了一兩格）。迴圈照排，又要求播放時從現在接著走。
       */
      if (!requested.current) {
        last = now;
        raf = requestAnimationFrame(tick);
        return;
      }
      if (k.held) {
        k.held = false;
        last = now;
        raf = requestAnimationFrame(tick);
        return;
      }
      const { duration: d, loop: lp, rate: r, loopGap: gap } = opts.current;
      const dt = ((now - last) / 1000) * r;
      last = now;
      let c = k.clock + dt;
      let t: number;
      if (d <= 0) {
        c = 0;
        t = 0;
      } else if (c >= d) {
        if (lp) {
          const cycle = d + Math.max(0, gap);
          if (c >= cycle) c %= cycle;
          t = Math.min(c, d);
        } else {
          changePlaying(false);
          advance(d, d);
          return;
        }
      } else t = c;
      advance(c, t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, advance, changePlaying]);

  /* 總長變短時把時間夾回範圍內（舊的寫法看 state，和以前相同；不 render 時看時鐘） */
  useEffect(() => {
    const now = renderEachFrame ? time : clock.current.time;
    if (now > duration) seek(duration);
  }, [duration, time, renderEachFrame, seek]);

  const onTimeChange = useCallback(
    (t: number) => seek(Math.max(0, Math.min(opts.current.duration, t))),
    [seek],
  );
  const play = useCallback(() => {
    changePlaying(true);
    if (clock.current.time >= opts.current.duration) seek(0);
  }, [seek, changePlaying]);
  const pause = useCallback(() => changePlaying(false), [changePlaying]);
  const setRate = useCallback((r: number) => {
    if (Number.isFinite(r) && r > 0) setRateState(r);
  }, []);
  const controls: PlaybackControls = {
    duration,
    playing,
    loop,
    rate,
    clock: pub.api,
    onTimeChange,
    onPlayingChange: (p) => (p ? play() : pause()),
    onLoopChange: setLoop,
    onRestart: () => {
      changePlaying(true);
      seek(0);
    },
    play,
    pause,
    toggle: () => (playing ? pause() : play()),
    setRate,
  };
  return renderEachFrame ? { time, ...controls } : controls;
}

const NO_CLOCK: PlaybackClock = { time: 0, subscribe: () => () => {} };
const identity = (t: number) => t;

/**
 * 訂閱播放的時間：只有用這個 hook 的元件跟著時間重新 render（時間軸、目前秒數、目前階段這類小元件）。
 * `select` 把時間換成要顯示的值（例如第幾格、哪個階段、四捨五入到 0.01 秒），值沒變就不重新 render；
 * 要回傳數字、字串、布林這類原始值（每次回傳新的物件會一直重新 render）。clock 是 null／undefined 時以 0 秒計。
 *
 * 用一般的 state 更新（不用 useSyncExternalStore）：播放中的更新和以前每格 setState 同一個優先順序（預設），
 * 不會插隊打斷 `useDeferredValue`／transition 的 render（text-fx 的場景就是 deferred 算的；同步的更新每格打斷它，
 * 場景會一直重算）。render 時直接用 `select(clock.time)`，所以 props（select 依賴的東西）改了也是最新的值。
 */
export function usePlaybackTime(clock: PlaybackClock | null | undefined): number;
export function usePlaybackTime<T>(
  clock: PlaybackClock | null | undefined,
  select: (time: number) => T,
): T;
export function usePlaybackTime<T>(
  clock: PlaybackClock | null | undefined,
  select: (time: number) => T = identity as (t: number) => T,
): T {
  const c = clock ?? NO_CLOCK;
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const value = select(c.time);
  /* 畫上去的值與最新的 select（通知時比較用） */
  const shown = useRef({ value, select });
  useLayoutEffect(() => {
    shown.current = { value, select };
  });
  useLayoutEffect(() => {
    const check = () => {
      const s = shown.current;
      if (!Object.is(s.select(c.time), s.value)) rerender();
    };
    /* 掛上之前（render 到 layout effect 之間）時間就變了的話補一次 */
    check();
    return c.subscribe(check);
  }, [c]);
  return value;
}

/** 同一個 draw 在同一個時間只呼叫一次（例如改設定的重畫與等著的通知是同一格） */
const runOnce = (
  last: { current: { draw: unknown; t: number } | null },
  draw: (t: number) => void,
  t: number,
) => {
  if (last.current && last.current.draw === draw && Object.is(last.current.t, t)) return;
  last.current = { draw, t };
  draw(t);
};

/**
 * 每格自己畫：時間改變時（播放中每格、拖時間軸、從頭播放…）用新的時間呼叫 `draw`，元件本身不重新 render；
 * `draw` 換了（用 useCallback 包、依賴設定）時也用目前的時間畫一次（和以前 `useEffect(…, [設定, time])` 同一個時機；
 * `{ layout: true }` 時在畫面更新之前畫，同以前的 `useLayoutEffect`，例如畫布大小改了會被清空、不想閃一下空白）。
 * 同一個 `draw` 在同一個時間不會呼叫兩次。也可以拿來做「時間改變時要做的事」（例如把時間寫進別的 store）。
 * clock 是 null／undefined 時什麼都不做。
 */
export function usePlaybackFrame(
  clock: PlaybackClock | null | undefined,
  draw: (time: number) => void,
  options?: { layout?: boolean },
): void {
  const layout = !!options?.layout;
  const latest = useRef(draw);
  const last = useRef<{ draw: unknown; t: number } | null>(null);
  useLayoutEffect(() => {
    latest.current = draw;
  });
  useLayoutEffect(() => {
    if (layout && clock) runOnce(last, draw, clock.time);
  }, [clock, draw, layout]);
  useEffect(() => {
    if (!layout && clock) runOnce(last, draw, clock.time);
  }, [clock, draw, layout]);
  useEffect(() => clock?.subscribe((t) => runOnce(last, latest.current, t)), [clock]);
}
