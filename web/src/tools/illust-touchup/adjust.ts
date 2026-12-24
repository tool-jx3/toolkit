/**
 * 預覽的調整：先用縮小的圖很快算出樣子（拖滑桿跟得上），停下來再算清楚的。匯出另外算原尺寸（exporting.ts）。
 */
import { create } from 'zustand';
import { type LightStats, lightStats } from '@/core/image/develop';
import { baseOf } from './base';
import { type Canvas, ctxOf, shrinkTo } from './canvas';
import { baseKey, type Item, planOf, type TouchDoc } from './model';
import { type LookPlan, lookFor } from './pixelApi';
import { PixelWorker } from './pixels';

const QUICK_SIDE = 1100;
/** 預覽最清楚到這裡（更大的圖放大看也夠了；匯出照原尺寸） */
export const SHARP_SIDE = 4096;
const REST_MS = 220;

export interface Shown {
  itemId: string;
  key: string;
  rgba: Uint8ClampedArray<ArrayBuffer>;
  width: number;
  height: number;
  sharp: boolean;
}
interface AdjustState {
  shown: Shown | null;
  /** 目前這張的明暗（自動補正、縮圖用） */
  stats: LightStats | null;
  /** 縮小的底圖（做組合的縮圖用） */
  small: Canvas | null;
  error: string | null;
}
export const useAdjust = create<AdjustState>(() => ({
  shown: null,
  stats: null,
  small: null,
  error: null,
}));

type Look = Pick<TouchDoc, 'look' | 'strength' | 'auto' | 'amount'>;
interface Job {
  item: Item;
  look: Look;
}
/** 縮小的和清楚的各用一個 Worker，清楚的還在算時拖滑桿也不會卡 */
const quick = new PixelWorker();
const sharp = new PixelWorker();
let quickKey = '';
let sharpKey = '';
let latest: Job | null = null;
let queued = false;
let running = false;
let sharpRunning = false;
let timer: ReturnType<typeof setTimeout> | undefined;

const pixels = (c: Canvas) => ctxOf(c, true).getImageData(0, 0, c.width, c.height).data;
export const statsOf = (base: Canvas): LightStats => lightStats(pixels(shrinkTo(base, QUICK_SIDE)));

async function drawQuick({ item, look }: Job): Promise<void> {
  const key = baseKey(item);
  if (quickKey !== key) {
    const small = shrinkTo(await baseOf(item), QUICK_SIDE);
    const rgba = pixels(small);
    const stats = lightStats(rgba);
    await quick.call('setBase', key, rgba, small.width, small.height);
    await quick.call('forget', [key]);
    quickKey = key;
    if (latest?.item.id === item.id) useAdjust.setState({ stats, small });
  }
  const { stats, small } = useAdjust.getState();
  if (!stats || !small) return;
  const rgba = await quick.call('develop', key, planOf(look, stats));
  if (!rgba) {
    quickKey = '';
    return;
  }
  /* 已經換了一張圖：不要閃一下舊的 */
  if (latest && latest.item.id !== item.id) return;
  useAdjust.setState({
    error: null,
    shown: {
      itemId: item.id,
      key,
      rgba,
      width: small.width,
      height: small.height,
      sharp: Math.max(item.width, item.height) <= QUICK_SIDE,
    },
  });
}
async function drawSharp(): Promise<void> {
  const job = latest;
  if (!job || sharpRunning) return;
  const { item, look } = job;
  if (Math.max(item.width, item.height) <= QUICK_SIDE) return;
  sharpRunning = true;
  try {
    const key = baseKey(item);
    const { stats } = useAdjust.getState();
    if (!stats || quickKey !== key) return;
    const big = shrinkTo(await baseOf(item), SHARP_SIDE);
    if (latest !== job) return;
    if (sharpKey !== key) {
      await sharp.call('setBase', key, pixels(big), big.width, big.height);
      await sharp.call('forget', [key]);
      sharpKey = key;
    }
    const rgba = await sharp.call('develop', key, planOf(look, stats));
    if (!rgba) sharpKey = '';
    else if (latest === job)
      useAdjust.setState({
        shown: { itemId: item.id, key, rgba, width: big.width, height: big.height, sharp: true },
      });
  } catch {
    /* 清楚的算不出來（記憶體不夠）：留著縮小的樣子 */
  } finally {
    sharpRunning = false;
    if (latest && latest !== job) rest();
  }
}
const rest = () => {
  clearTimeout(timer);
  timer = setTimeout(() => void drawSharp(), REST_MS);
};
async function pump(): Promise<void> {
  if (running) return;
  running = true;
  try {
    while (queued && latest) {
      queued = false;
      const job = latest;
      try {
        await drawQuick(job);
      } catch (e) {
        useAdjust.setState({ error: e instanceof Error ? e.message : String(e) });
      }
    }
  } finally {
    running = false;
  }
  rest();
}
/** 換了圖、數值、消除之後呼叫；同時只算最新的一次 */
export function requestAdjust(item: Item | null, look: Look): void {
  if (!item) {
    latest = null;
    queued = false;
    quickKey = '';
    clearTimeout(timer);
    useAdjust.setState({ shown: null, stats: null, small: null, error: null });
    return;
  }
  latest = { item, look };
  queued = true;
  void pump();
}
/** 「照自動的結果開始微調」：自動補正換算成滑桿的數值 */
export const autoValues = (d: Look): ReturnType<typeof lookFor> | null => {
  const { stats } = useAdjust.getState();
  return stats && d.auto !== 'off' ? lookFor(planOf(d, stats)) : null;
};
/** 匯出用：整張照原尺寸調整 */
export async function developFull(
  worker: PixelWorker,
  base: Canvas,
  plan: LookPlan,
): Promise<Uint8ClampedArray<ArrayBuffer>> {
  await worker.call('setBase', 'export', pixels(base), base.width, base.height);
  const rgba = await worker.call('develop', 'export', plan);
  await worker.call('forget', []);
  if (!rgba) throw new Error('調整沒有算完，請再試一次。');
  return rgba;
}
