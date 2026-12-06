// @vitest-environment jsdom
/**
 * usePlayback 的「不每格重繪」寫法（2026-12，renderEachFrame: false）：
 * - 播放中、拖時間軸時呼叫 usePlayback 的元件不重新 render；時間從 clock 讀、訂閱。
 * - usePlaybackFrame（每格自己畫）、usePlaybackTime（小元件訂閱）、Transport 的 clock。
 * - 改時間的同時播放／暫停時，訂閱者讀到的 playing 和時間一致（等 React 畫上去才通知）。
 * - clock／held 的競態（usePlayback.test.tsx 的舊寫法測試）同樣成立。
 */
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { useCallback, useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type ClockPlayback,
  type PlaybackClock,
  type PlaybackOptions,
  Transport,
  UiProvider,
  usePlayback,
  usePlaybackFrame,
  usePlaybackTime,
} from '@/ui';

/**
 * 假的畫面更新時鐘：frame(ms) 讓時間前進 ms 毫秒、跑一輪 rAF 的回呼，再跑這一格之後排的工作（MessageChannel：
 * 播放中每格的通知排在這裡）。
 */
function fakeFrames() {
  let now = 1000;
  let seq = 0;
  const queue = new Map<number, FrameRequestCallback>();
  const tasks: (() => void)[] = [];
  class FakeChannel {
    port1 = { onmessage: null as null | (() => void), close() {} };
    port2 = {
      postMessage: () => {
        tasks.push(() => this.port1.onmessage?.());
      },
      close() {},
    };
  }
  vi.stubGlobal('MessageChannel', FakeChannel);
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    seq += 1;
    queue.set(seq, cb);
    return seq;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    queue.delete(id);
  });
  return {
    frame(ms = 16) {
      now += ms;
      const cbs = [...queue.values()];
      queue.clear();
      for (const cb of cbs) cb(now);
      for (const t of tasks.splice(0)) t();
    },
    /** rAF 跑完、這一格之後的工作還沒跑 */
    rafOnly(ms = 16) {
      now += ms;
      const cbs = [...queue.values()];
      queue.clear();
      for (const cb of cbs) cb(now);
    },
    get queuedTasks() {
      return tasks.length;
    },
    run(n: number, ms = 16) {
      for (let i = 0; i < n; i++) act(() => this.frame(ms));
    },
    get pending() {
      return queue.size;
    },
  };
}

type Opts = Omit<PlaybackOptions, 'renderEachFrame'>;

/** 呼叫 usePlayback（不每格重繪）的元件：記下 render 次數；訂閱者記下通知的時間與當時畫上去的 playing */
function setup(opts: Opts) {
  const renders = { n: 0 };
  const seen: { t: number; playing: boolean }[] = [];
  const hook = renderHook(
    (o: Opts) => {
      renders.n++;
      const pb = usePlayback({ ...o, renderEachFrame: false });
      const playing = useRef(pb.playing);
      playing.current = pb.playing;
      const draw = useCallback((t: number) => seen.push({ t, playing: playing.current }), []);
      usePlaybackFrame(pb.clock, draw);
      return pb;
    },
    { initialProps: opts },
  );
  return { ...hook, renders, seen };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('usePlayback（renderEachFrame: false）', () => {
  it('播放中不重新 render；clock.time 每格前進、訂閱者每格收到；回傳值沒有 time', () => {
    const clock = fakeFrames();
    const { result, renders, seen } = setup({ duration: 3, autoPlay: true });
    expect('time' in result.current).toBe(false);
    const before = renders.n;
    clock.run(50, 20);
    expect(result.current.clock.time).toBeCloseTo(1, 6);
    expect(renders.n).toBe(before);
    expect(seen.length).toBeGreaterThanOrEqual(50);
    expect(seen.at(-1)?.t).toBeCloseTo(1, 6);
  });

  it('播放中每格的通知在這一格的 rAF 之後（排在之後的工作），一格只排一次', () => {
    const clock = fakeFrames();
    const { result, seen } = setup({ duration: 3, autoPlay: true });
    clock.run(5, 20);
    const n = seen.length;
    act(() => clock.rafOnly(20));
    expect(result.current.clock.time).toBeCloseTo(0.12, 6);
    expect(seen.length).toBe(n);
    expect(clock.queuedTasks).toBe(1);
    /* 下一格：rAF 再推進一格，排著的那一次送出最新的時間（不會送兩次） */
    act(() => clock.frame(20));
    expect(seen.length).toBe(n + 1);
    expect(seen.at(-1)?.t).toBeCloseTo(0.14, 6);
  });

  it('從頭播放：迴圈在 React 重新繪製前先跑一格，也不會用舊的時間蓋掉歸零', () => {
    const clock = fakeFrames();
    const { result } = setup({ duration: 3, autoPlay: true });
    clock.run(60, 20);
    expect(result.current.clock.time).toBeCloseTo(1.2, 6);
    act(() => {
      result.current.onRestart();
      clock.frame(20);
    });
    expect(result.current.clock.time).toBe(0);
    expect(result.current.playing).toBe(true);
    clock.run(5, 20);
    expect(result.current.clock.time).toBeCloseTo(0.1, 6);
  });

  it('改時間（onTimeChange）同樣不會被迴圈蓋掉；單純改時間立刻通知（拖時間軸跟手）', () => {
    const clock = fakeFrames();
    const { result, seen } = setup({ duration: 10, autoPlay: true });
    clock.run(100, 20);
    seen.length = 0;
    act(() => {
      result.current.onTimeChange(0.5);
      /* 還在同一輪（React 還沒重新繪製）就已經通知 */
      expect(seen.at(-1)).toEqual({ t: 0.5, playing: true });
      clock.frame(20);
      clock.frame(20);
    });
    expect(result.current.clock.time).toBeCloseTo(0.52, 6);
  });

  it('暫停並改時間：等 playing 畫上去才通知（訂閱者讀到的 playing 是 false）', () => {
    const clock = fakeFrames();
    const { result, seen } = setup({ duration: 4, autoPlay: true });
    clock.run(10, 20);
    seen.length = 0;
    act(() => {
      result.current.pause();
      result.current.onTimeChange(2);
      expect(seen).toEqual([]);
      expect(result.current.clock.time).toBe(2);
    });
    expect(seen).toEqual([{ t: 2, playing: false }]);
    expect(result.current.playing).toBe(false);
    /* 暫停中再改時間：立刻通知 */
    act(() => result.current.onTimeChange(3));
    expect(seen.at(-1)).toEqual({ t: 3, playing: false });
  });

  it('要求暫停之後、React 畫上去之前的幾格不再推進時間（不蓋掉暫停時設好的時間）', () => {
    const clock = fakeFrames();
    const { result, seen } = setup({ duration: 4, autoPlay: true });
    clock.run(10, 20);
    seen.length = 0;
    act(() => {
      result.current.pause();
      result.current.onTimeChange(2.5);
      /* 迴圈要等 React 畫上 playing: false 才收掉：這之間的 rAF 不可以把時間往前推 */
      clock.frame(17);
      clock.frame(17);
      clock.frame(17);
      expect(result.current.clock.time).toBe(2.5);
    });
    expect(seen).toEqual([{ t: 2.5, playing: false }]);
    expect(clock.pending).toBe(0);
  });

  it('要求暫停、跑了一格、又要求播放（React 都還沒畫上去）：迴圈照常往前走', () => {
    const clock = fakeFrames();
    const { result } = setup({ duration: 4, autoPlay: true });
    clock.run(5, 20);
    const t0 = result.current.clock.time;
    act(() => {
      result.current.pause();
      clock.frame(20);
      expect(result.current.clock.time).toBe(t0);
      result.current.play();
    });
    expect(result.current.playing).toBe(true);
    clock.run(3, 20);
    expect(result.current.clock.time).toBeCloseTo(t0 + 0.06, 6);
  });

  it('從結尾再播、重播：通知時 playing 已經是 true；同一輪又改回原本的值時馬上通知', () => {
    const clock = fakeFrames();
    const { result, seen } = setup({ duration: 2, autoPlay: false, loop: false });
    act(() => result.current.onTimeChange(2));
    seen.length = 0;
    act(() => result.current.play());
    expect(seen).toEqual([{ t: 0, playing: true }]);
    clock.run(5, 20);
    act(() => result.current.pause());
    seen.length = 0;
    act(() => {
      result.current.play();
      result.current.onTimeChange(1);
      result.current.pause();
    });
    expect(seen).toEqual([{ t: 1, playing: false }]);
  });

  it('不循環播到最後：停在結尾，通知時 playing 已經是 false；再按播放從頭開始', () => {
    const clock = fakeFrames();
    const { result, seen } = setup({ duration: 0.5, autoPlay: true, loop: false });
    clock.run(30, 20);
    expect(result.current.playing).toBe(false);
    expect(result.current.clock.time).toBe(0.5);
    expect(seen.at(-1)).toEqual({ t: 0.5, playing: false });
    expect(clock.pending).toBe(0);
    act(() => result.current.play());
    expect(result.current.clock.time).toBe(0);
    clock.run(3, 20);
    expect(result.current.clock.time).toBeCloseTo(0.04, 6);
  });

  it('循環、循環結尾的停留、速度', () => {
    const clock = fakeFrames();
    const { result, rerender } = setup({ duration: 0.5, autoPlay: true, loopGap: 0.2 });
    clock.run(30, 20); // 0.6 秒：停在結尾
    expect(result.current.clock.time).toBe(0.5);
    clock.run(10, 20); // 0.8 秒：0.7 一輪 → 0.1
    expect(result.current.clock.time).toBeCloseTo(0.1, 6);
    rerender({ duration: 0.5, autoPlay: true, loopGap: 0.2, rate: 2 });
    const t0 = result.current.clock.time;
    clock.run(5, 20);
    expect(result.current.clock.time).toBeCloseTo(t0 + 0.2, 6);
  });

  it('總長變短時把時間夾回範圍內；時間沒變時不通知', () => {
    fakeFrames();
    const { result, rerender, seen } = setup({ duration: 4, autoPlay: false });
    act(() => result.current.onTimeChange(3));
    rerender({ duration: 2, autoPlay: false });
    expect(result.current.clock.time).toBe(2);
    expect(seen.at(-1)?.t).toBe(2);
    const n = seen.length;
    act(() => result.current.onTimeChange(2));
    expect(seen.length).toBe(n);
  });

  it('訂閱者出錯不會中斷播放迴圈與其他訂閱者（錯誤延到之後丟出）', () => {
    const clock = fakeFrames();
    const thrown: unknown[] = [];
    vi.stubGlobal('queueMicrotask', (fn: () => void) => {
      try {
        fn();
      } catch (e) {
        thrown.push(e);
      }
    });
    const { result } = renderHook(() =>
      usePlayback({ duration: 3, autoPlay: true, renderEachFrame: false }),
    );
    const got: number[] = [];
    const off1 = result.current.clock.subscribe(() => {
      throw new Error('壞掉的訂閱者');
    });
    const off2 = result.current.clock.subscribe((t) => got.push(t));
    clock.run(5, 20);
    expect(got).toHaveLength(5);
    expect(thrown).toHaveLength(5);
    expect(result.current.clock.time).toBeCloseTo(0.1, 6);
    off1();
    off2();
  });

  it('舊的寫法（預設）照舊每格更新 time，也有 clock', () => {
    const clock = fakeFrames();
    const { result } = renderHook(() => usePlayback({ duration: 3, autoPlay: true }));
    clock.run(10, 20);
    expect(result.current.time).toBeCloseTo(0.2, 6);
    expect(result.current.clock.time).toBeCloseTo(0.2, 6);
  });
});

describe('usePlaybackFrame', () => {
  function makeClock(): PlaybackClock & { set: (t: number) => void } {
    const ls = new Set<(t: number) => void>();
    let time = 0;
    return {
      get time() {
        return time;
      },
      subscribe(l) {
        ls.add(l);
        return () => ls.delete(l);
      },
      set(t) {
        time = t;
        for (const l of ls) l(t);
      },
    };
  }

  it('掛上時、draw 換了時用目前的時間畫；時間改變時畫；同一個 draw 同一個時間只畫一次', () => {
    const clock = makeClock();
    const calls: string[] = [];
    const { rerender, unmount } = renderHook(
      ({ k }: { k: string }) => {
        const draw = useCallback((t: number) => calls.push(`${k}@${t}`), [k]);
        usePlaybackFrame(clock, draw);
      },
      { initialProps: { k: 'a' } },
    );
    expect(calls).toEqual(['a@0']);
    act(() => clock.set(1));
    act(() => clock.set(1));
    expect(calls).toEqual(['a@0', 'a@1']);
    rerender({ k: 'a' });
    expect(calls).toEqual(['a@0', 'a@1']);
    rerender({ k: 'b' });
    expect(calls).toEqual(['a@0', 'a@1', 'b@1']);
    act(() => clock.set(2));
    expect(calls).toEqual(['a@0', 'a@1', 'b@1', 'b@2']);
    unmount();
    clock.set(3);
    expect(calls).toHaveLength(4);
  });

  it('layout：在畫面更新之前畫（同一次 render 的 layout effect）', () => {
    const clock = makeClock();
    const order: string[] = [];
    renderHook(() => {
      const draw = useCallback(() => order.push('draw'), []);
      usePlaybackFrame(clock, draw, { layout: true });
    });
    expect(order).toEqual(['draw']);
  });
});

describe('usePlaybackTime 與 Transport 的 clock', () => {
  function Bar({ playback }: { playback: ClockPlayback }) {
    return (
      <UiProvider>
        <Transport
          {...playback}
          segments={[
            { id: 'a', label: '前段', start: 0, end: 1 },
            { id: 'b', label: '後段', start: 1, end: 3 },
          ]}
        />
      </UiProvider>
    );
  }

  it('Transport 自己訂閱：時間、滑塊、目前的階段跟著時鐘；方向鍵用最新的時間', () => {
    const clock = fakeFrames();
    let parentRenders = 0;
    function Host() {
      parentRenders++;
      const pb = usePlayback({ duration: 3, autoPlay: true, renderEachFrame: false });
      return <Bar playback={pb} />;
    }
    render(<Host />);
    const n0 = parentRenders;
    clock.run(60, 20); // 1.2 秒
    expect(parentRenders).toBe(n0);
    expect(screen.getByTestId('transport-time')).toHaveTextContent('1.20／3.00 秒');
    const slider = screen.getByRole('slider', { name: '時間軸' });
    expect(slider).toHaveAttribute('aria-valuenow', '1.2');
    expect(slider).toHaveAttribute('aria-valuetext', '1.20 秒（後段），共 3.00 秒');
    expect(screen.getByText('後段').closest('li')).toHaveClass('font-medium');
    /* 暫停後 → 一格 */
    act(() => screen.getByRole('button', { name: '暫停' }).click());
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(screen.getByTestId('transport-time')).toHaveTextContent('1.23／3.00 秒');
  });

  it('給了 time 時照舊用 time（舊的寫法），不訂閱時鐘', () => {
    const onTime = vi.fn();
    const clockLike: PlaybackClock = { time: 2.5, subscribe: () => () => {} };
    render(
      <UiProvider>
        <Transport
          time={0.5}
          clock={clockLike}
          duration={3}
          playing={false}
          onTimeChange={onTime}
          onPlayingChange={() => {}}
        />
      </UiProvider>,
    );
    expect(screen.getByTestId('transport-time')).toHaveTextContent('0.50／3.00 秒');
    fireEvent.keyDown(screen.getByRole('slider', { name: '時間軸' }), { key: 'PageUp' });
    expect(onTime).toHaveBeenLastCalledWith(1.5);
  });

  it('select：選出的值沒變就不重新 render', () => {
    const clock = fakeFrames();
    let inner = 0;
    function Seconds({ c }: { c: PlaybackClock }) {
      inner++;
      const s = usePlaybackTime(c, (t) => Math.floor(t));
      return <span data-testid="sec">{s}</span>;
    }
    function Host() {
      const pb = usePlayback({ duration: 5, autoPlay: true, renderEachFrame: false });
      return <Seconds c={pb.clock} />;
    }
    render(<Host />);
    const n0 = inner;
    clock.run(60, 20); // 1.2 秒：0 → 1 只變一次
    expect(screen.getByTestId('sec')).toHaveTextContent('1');
    expect(inner - n0).toBe(1);
    /* clock 是 null 時以 0 秒計 */
    const { result } = renderHook(() => usePlaybackTime(null, (t) => t + 1));
    expect(result.current).toBe(1);
  });
});
