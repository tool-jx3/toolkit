// @vitest-environment jsdom
/**
 * useAudioPlayback（2026-12-09 改成時鐘）：用假的 AudioPlayer 與 requestAnimationFrame 檢查
 * - 播放中時間只寫進 `clock`（每個畫面讀 `player.time()`），呼叫的元件不重新 render；
 * - 播放、暫停、播完、跳時間、載入、拿掉音樂（`player.subscribe`）時 playing／duration／loaded 跟著改，時鐘同時更新；
 * - Transport 收到展開的回傳值自己訂閱時間。
 */
import { act, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AudioPlayer } from '@/core/audio';
import { Transport, UiProvider, useAudioPlayback } from '@/ui';

/** 只有 useAudioPlayback 用到的部分；now 是假的音訊時間 */
class FakePlayer {
  now = 0;
  playing = false;
  duration = 0;
  buffer: object | null = null;
  private offset = 0;
  private startAt = 0;
  private listeners = new Set<() => void>();
  time() {
    if (!this.buffer) return 0;
    return this.playing ? Math.min(this.duration, this.now - this.startAt) : this.offset;
  }
  load(duration: number) {
    this.buffer = {};
    this.duration = duration;
    this.offset = 0;
    this.playing = false;
    this.emit();
  }
  unload() {
    this.buffer = null;
    this.duration = 0;
    this.playing = false;
    this.offset = 0;
    this.emit();
  }
  async play(from?: number) {
    if (!this.buffer) return;
    this.startAt = this.now - (from ?? this.offset);
    this.playing = true;
    this.emit();
  }
  pause() {
    if (!this.buffer) return;
    this.offset = this.time();
    const was = this.playing;
    this.playing = false;
    if (was) this.emit();
  }
  seek(t: number) {
    if (!this.buffer) return;
    const c = Math.max(0, Math.min(this.duration, t));
    if (this.playing) this.startAt = this.now - c;
    else this.offset = c;
    this.emit();
  }
  /** 播到結尾（AudioBufferSourceNode 的 onended） */
  end() {
    this.playing = false;
    this.offset = this.duration;
    this.emit();
  }
  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  private emit() {
    for (const fn of [...this.listeners]) fn();
  }
}

let queue = new Map<number, FrameRequestCallback>();
let seq = 0;
/** 音訊時間前進 sec 秒並跑一輪 rAF */
const frame = (p: FakePlayer, sec = 0.02) =>
  act(() => {
    p.now += sec;
    const cbs = [...queue.values()];
    queue = new Map();
    for (const cb of cbs) cb(0);
  });

beforeEach(() => {
  queue = new Map();
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    seq += 1;
    queue.set(seq, cb);
    return seq;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => queue.delete(id));
});
afterEach(() => vi.unstubAllGlobals());

function setup(p: FakePlayer | null) {
  const renders = { n: 0 };
  const hook = renderHook(
    ({ player }: { player: FakePlayer | null }) => {
      renders.n++;
      return useAudioPlayback(player as unknown as AudioPlayer | null);
    },
    { initialProps: { player: p } },
  );
  return { ...hook, renders };
}

describe('useAudioPlayback', () => {
  it('播放中不重新 render：時間每個畫面寫進時鐘、訂閱者收到；回傳值沒有 time', () => {
    const p = new FakePlayer();
    p.load(10);
    const { result, renders } = setup(p);
    expect('time' in result.current).toBe(false);
    expect(result.current.loaded).toBe(true);
    expect(result.current.duration).toBe(10);
    const got: number[] = [];
    result.current.clock.subscribe((t) => got.push(t));
    act(() => void p.play());
    expect(result.current.playing).toBe(true);
    const n = renders.n;
    for (let i = 0; i < 50; i++) frame(p);
    expect(renders.n).toBe(n);
    expect(result.current.clock.time).toBeCloseTo(1, 6);
    expect(got).toHaveLength(50);
    expect(got.at(-1)).toBeCloseTo(1, 6);
  });

  it('暫停、跳時間、從頭播放：playing 與時鐘同時更新；暫停中跳時間立刻通知', () => {
    const p = new FakePlayer();
    p.load(10);
    const { result } = setup(p);
    act(() => result.current.onPlayingChange(true));
    for (let i = 0; i < 10; i++) frame(p);
    act(() => result.current.toggle());
    expect(result.current.playing).toBe(false);
    expect(result.current.clock.time).toBeCloseTo(0.2, 6);
    /* 暫停中不再排畫面 */
    expect(queue.size).toBe(0);
    const got: number[] = [];
    result.current.clock.subscribe((t) => got.push(t));
    act(() => result.current.onTimeChange(4));
    expect(got).toEqual([4]);
    expect(result.current.clock.time).toBe(4);
    act(() => result.current.onRestart());
    expect(result.current.playing).toBe(true);
    expect(result.current.clock.time).toBe(0);
    frame(p, 0.5);
    expect(result.current.clock.time).toBeCloseTo(0.5, 6);
  });

  it('播完停在結尾、迴圈停下；拿掉音樂時歸零；player 換成 null 時歸零', () => {
    const p = new FakePlayer();
    p.load(1);
    const { result, rerender } = setup(p);
    act(() => void p.play());
    frame(p, 0.6);
    act(() => p.end());
    expect(result.current.playing).toBe(false);
    expect(result.current.clock.time).toBe(1);
    expect(queue.size).toBe(0);
    act(() => p.unload());
    expect(result.current.loaded).toBe(false);
    expect(result.current.clock.time).toBe(0);
    p.load(3);
    rerender({ player: p });
    act(() => p.seek(2));
    expect(result.current.clock.time).toBe(2);
    rerender({ player: null });
    expect(result.current.clock.time).toBe(0);
    expect(result.current.loaded).toBe(false);
    expect(result.current.duration).toBe(0);
  });

  it('Transport 自己訂閱：播放中只有播放列的時間跟著更新', () => {
    const p = new FakePlayer();
    p.load(90);
    let hostRenders = 0;
    function Host() {
      hostRenders++;
      const playback = useAudioPlayback(p as unknown as AudioPlayer);
      return (
        <UiProvider>
          <Transport
            {...playback}
            fps={1}
            formatTime={(t) =>
              `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
            }
          />
        </UiProvider>
      );
    }
    render(<Host />);
    act(() => void p.play());
    const n = hostRenders;
    for (let i = 0; i < 4; i++) frame(p, 16);
    expect(hostRenders).toBe(n);
    expect(screen.getByTestId('transport-time')).toHaveTextContent('1:04／1:30');
    expect(screen.getByRole('slider', { name: '時間軸' })).toHaveAttribute('aria-valuenow', '64');
  });
});
