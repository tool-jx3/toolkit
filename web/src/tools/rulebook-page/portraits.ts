/** 立繪：讀圖、照風格加工；加工過的留著，換設定時只重做要重做的 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { type DrawableImage, imageSize, loadImage, makeCanvas } from '@/core/image';
import { assets, type Entry, type Look, type SampleId } from './model';
import type { Portraits } from './page';
import { makePortrait, type Portrait, portraitKey } from './portrait';
import bell from './samples/bell.webp';
import bone from './samples/bone.webp';
import lamp from './samples/lamp.webp';
import tide from './samples/tide.webp';

const SAMPLE_URL: Record<SampleId, string> = { lamp, bone, bell, tide };
const samples = new Map<SampleId, Promise<ImageBitmap>>();
const sampleImage = (id: SampleId): Promise<ImageBitmap> => {
  let p = samples.get(id);
  if (!p) {
    p = loadImage(SAMPLE_URL[id]);
    samples.set(id, p);
    p.catch(() => samples.delete(id));
  }
  return p;
};
export const sourceOf = (e: Pick<Entry, 'image' | 'sample'>): string =>
  e.image?.id ?? (e.sample ? `sample:${e.sample}` : '');
export const loadSource = (source: string): Promise<DrawableImage | undefined> =>
  source.startsWith('sample:')
    ? sampleImage(source.slice(7) as SampleId)
    : assets.bitmap(source).then((b) => b ?? undefined);

export interface PortraitState {
  portraits: Portraits;
  pending: number;
  /** 讀不到圖的職業 */
  missing: string[];
}
/** first：先做這一個（正在看的） */
export function usePortraits(entries: readonly Entry[], look: Look, first: string): PortraitState {
  const done = useRef(new Map<string, Portrait | null>());
  /** 每張圖上一次做好的樣子：重做的時候先用它 */
  const last = useRef(new Map<string, Portrait>());
  const [tick, setTick] = useState(0);
  const wants = useMemo(
    () =>
      entries
        .map((e) => ({ entry: e.id, source: sourceOf(e) }))
        .filter((w) => w.source)
        .map((w) => ({ ...w, key: portraitKey(w.source, look) })),
    [entries, look],
  );
  const list = JSON.stringify(
    [...wants]
      .sort((a, b) => Number(b.entry === first) - Number(a.entry === first))
      .map((w) => [w.source, w.key]),
  );
  const lookRef = useRef(look);
  lookRef.current = look;
  useEffect(() => {
    let live = true;
    const jobs = new Map(
      (JSON.parse(list) as [string, string][]).map(([source, key]) => [key, source]),
    );
    const run = async () => {
      for (const [key, source] of jobs) {
        if (done.current.has(key)) continue;
        const img = await loadSource(source).catch(() => undefined);
        if (!live) return;
        const p = img ? makePortrait(img, lookRef.current) : null;
        done.current.set(key, p);
        if (p) last.current.set(source, p);
        setTick((t) => t + 1);
        await new Promise((r) => setTimeout(r));
        if (!live) return;
      }
      for (const key of [...done.current.keys()]) if (!jobs.has(key)) done.current.delete(key);
      const used = new Set(jobs.values());
      for (const s of [...last.current.keys()]) if (!used.has(s)) last.current.delete(s);
    };
    void run();
    return () => {
      live = false;
    };
  }, [list]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick 在做好一張時讓結果重算
  return useMemo(() => {
    const portraits = new Map<string, Portrait>();
    const missing: string[] = [];
    let pending = 0;
    for (const w of wants) {
      const p = done.current.get(w.key);
      if (p === undefined) pending++;
      if (p === null) missing.push(w.entry);
      const use = p ?? last.current.get(w.source);
      if (use) portraits.set(w.entry, use);
    }
    return { portraits, pending, missing };
  }, [wants, tick]);
}

/** 縮圖用的小張（高 360 px） */
export function smallImage(img: DrawableImage): HTMLCanvasElement | OffscreenCanvas {
  const { width, height } = imageSize(img);
  const k = Math.min(1, 360 / height);
  const c = makeCanvas(Math.max(1, Math.round(width * k)), Math.max(1, Math.round(height * k)));
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
