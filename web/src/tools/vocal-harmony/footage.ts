/** 用歌聲那個影片檔的畫面當背景：預覽跟著播放走，匯出時一格一格取 */
import { useEffect, useState } from 'react';
import { makeCanvas } from '@/core/image';
import { createVideoGrabber, openVideo, type VideoHandle } from '@/core/video';
import type { Playback } from '@/ui/usePlayback';
import { assets, type HarmonyDoc, type MediaRef } from './model';
import type { Look } from './show';

type Footage = NonNullable<Look['footage']>;

/** 填滿畫面，超出的從中間裁掉 */
const cover =
  (source: CanvasImageSource, w: number, h: number): Footage =>
  (g, W, H) => {
    const k = Math.max(W / w, H / h);
    g.imageSmoothingQuality = 'high';
    g.drawImage(source, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k);
    return true;
  };

export const footageOf = (d: HarmonyDoc): MediaRef | null =>
  d.voice?.video && d.footage ? d.voice : null;

/** 差這麼多秒就直接跳過去 */
const DRIFT = 0.18;

/** 預覽：看不見的影片元素跟著播放的時間 */
export function useFootage(ref: MediaRef | null, from: number, playback: Playback): Footage | null {
  const id = ref?.id;
  const [video, setVideo] = useState<VideoHandle | null>(null);
  /* 停著的時候跳到新的位置，畫面好了要重畫一次：換一個新的函式就會重畫 */
  const [draw, setDraw] = useState<Footage | null>(null);
  useEffect(() => {
    if (!id) return;
    const stop = new AbortController();
    let mine: VideoHandle | null = null;
    void (async () => {
      const blob = await assets.get(id);
      if (!blob || stop.signal.aborted) return;
      mine = await openVideo(blob, { signal: stop.signal });
      if (stop.signal.aborted) mine.close();
      else setVideo(mine);
    })().catch(() => undefined);
    return () => {
      stop.abort();
      mine?.close();
      setVideo(null);
      setDraw(null);
    };
  }, [id]);

  const { clock, playing } = playback;
  useEffect(() => {
    if (!video) return;
    const { video: el, width, height, duration } = video;
    const paint = () => setDraw(() => cover(el, width, height));
    const follow = () => {
      const want = Math.min(duration - 0.05, from + clock.time);
      const late = Math.abs(el.currentTime - want);
      if (playing && want < duration - 0.06) {
        if (late > DRIFT) el.currentTime = want;
        if (el.paused) void el.play().catch(() => undefined);
      } else {
        if (!el.paused) el.pause();
        if (late > 0.02 && !el.seeking) el.currentTime = want;
      }
    };
    const seeked = () => {
      if (playing) return;
      paint();
      /* 拖時間軸時，跳的途中又移到別的地方 */
      follow();
    };
    el.addEventListener('seeked', seeked);
    paint();
    follow();
    const off = clock.subscribe(follow);
    return () => {
      off();
      el.removeEventListener('seeked', seeked);
      el.pause();
    };
  }, [video, clock, from, playing]);
  return draw;
}

/** 匯出：每一格先 `at(t)` 取好畫面，再用 `draw` 畫 */
export async function footageForExport(
  ref: MediaRef,
  from: number,
): Promise<{
  draw: Footage;
  at: (t: number, signal?: AbortSignal) => Promise<void>;
  close: () => void;
}> {
  const blob = await assets.get(ref.id);
  if (!blob) throw new Error('找不到影片檔，請再放一次。');
  const grabber = createVideoGrabber(blob);
  const { width, height, duration } = await grabber.ready;
  const still = makeCanvas(width, height);
  const g = still.getContext('2d') as CanvasRenderingContext2D | null;
  if (!g) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return {
    draw: cover(still, width, height),
    at: (t, signal) =>
      grabber.frameAt(
        Math.min(duration - 0.02, from + t),
        (v) => {
          g.drawImage(v, 0, 0, width, height);
        },
        { signal },
      ),
    close: () => grabber.close(),
  };
}
