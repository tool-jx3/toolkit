/**
 * 用 core/audio 的 AudioPlayer 驅動共用播放列（Transport）：回傳值直接展開給 Transport。
 *
 * - 播放中每個畫面把目前時間（`player.time()`，Web Audio 的時間）寫進時鐘 `clock`；播完停在結尾（再按播放從頭）。
 * - 拖曳時間軸時 Transport 會先暫停、放開再播放（AudioPlayer 從新的位置接著播）。
 * - `player` 換了（或拿掉音樂）會重新訂閱。
 *
 * 2026-12-09（「動畫預覽不要每格重繪」的後續）：時間不進 React 的 state，播放中呼叫的元件**不會**每格重新 render；
 * 時間從 `clock`（`PlaybackClock`，同 usePlayback）讀：Transport 自己訂閱，小元件用 `usePlaybackTime`。
 * 只有播放／暫停、總長、有沒有載入改變時（`player.subscribe`）才重新 render。
 *
 * ```tsx
 * const player = useMemo(() => createAudioPlayer(), []);
 * const playback = useAudioPlayback(player);
 * <Transport {...playback} fps={1} formatTime={formatClock} />
 * ```
 * （music-frame 移植時新增）
 */
import { useCallback, useEffect, useState } from 'react';
import type { AudioPlayer } from '@/core/audio';
import { createPlaybackClock, type PlaybackClock } from './usePlayback';

export interface AudioPlayback {
  /** 音樂的時鐘（`clock.time` 是目前的時間；播放中每個畫面更新，不會讓元件重新 render） */
  clock: PlaybackClock;
  duration: number;
  playing: boolean;
  /** 有沒有載入音樂 */
  loaded: boolean;
  onTimeChange: (t: number) => void;
  onPlayingChange: (playing: boolean) => void;
  /** 從頭播放 */
  onRestart: () => void;
  /** 播放／暫停切換 */
  toggle: () => void;
}

interface AudioState {
  duration: number;
  playing: boolean;
  loaded: boolean;
}

const EMPTY: AudioState = { duration: 0, playing: false, loaded: false };

const stateOf = (player: AudioPlayer | null): AudioState =>
  player ? { duration: player.duration, playing: player.playing, loaded: !!player.buffer } : EMPTY;

/** 值都一樣時沿用原本的物件（不重新 render） */
const sameState = (a: AudioState, b: AudioState) =>
  Object.is(a.duration, b.duration) && a.playing === b.playing && a.loaded === b.loaded;

export function useAudioPlayback(player: AudioPlayer | null): AudioPlayback {
  const [src] = useState(() => createPlaybackClock(player?.time() ?? 0));
  const [state, setState] = useState(() => stateOf(player));

  useEffect(() => {
    if (!player) {
      setState(EMPTY);
      src.set(0);
      return;
    }
    let raf = 0;
    const frame = () => {
      src.set(player.time());
      raf = player.playing ? requestAnimationFrame(frame) : 0;
    };
    /* 播放、暫停、播完、跳時間、載入、拿掉音樂 */
    const sync = () => {
      cancelAnimationFrame(raf);
      src.set(player.time());
      const next = stateOf(player);
      setState((prev) => (sameState(prev, next) ? prev : next));
      if (player.playing) raf = requestAnimationFrame(frame);
    };
    sync();
    const off = player.subscribe(sync);
    return () => {
      off();
      cancelAnimationFrame(raf);
    };
  }, [player, src]);

  const onTimeChange = useCallback(
    (t: number) => {
      player?.seek(t);
    },
    [player],
  );
  const onPlayingChange = useCallback(
    (on: boolean) => {
      if (!player) return;
      if (on) void player.play();
      else player.pause();
    },
    [player],
  );
  const onRestart = useCallback(() => {
    void player?.play(0);
  }, [player]);
  const toggle = useCallback(() => {
    if (!player?.buffer) return;
    if (player.playing) player.pause();
    else void player.play();
  }, [player]);

  return { clock: src.clock, ...state, onTimeChange, onPlayingChange, onRestart, toggle };
}
