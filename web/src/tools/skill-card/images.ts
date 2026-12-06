/**
 * 畫卡片時用的圖：IconRef（asset:、mine:、pack:）→ 解碼好的圖。
 * 預覽時同步取（還沒讀好的先不畫、讀好後通知重畫）；匯出前用 ensure 等全部讀好。
 */
import { create } from 'zustand';
import type { AssetStore } from '@/core/assets';
import type { IconRef } from './model';
import type { PackManifest } from './pack';

export interface RefImages {
  /** 解碼好的圖（還沒讀好、沒有時 null；還沒讀的會開始讀） */
  get(ref: IconRef): ImageBitmap | null;
  /** 等這些圖都讀好（讀不到的略過） */
  ensure(refs: Iterable<IconRef>): Promise<void>;
  /** 讀不到的記錄清掉（換了素材包、讀了專案檔之後） */
  reset(): void;
}

/** 圖讀好的計數（放進重畫的依賴） */
export const useImageTick = create<{ tick: number }>(() => ({ tick: 0 }));

export function createRefImages(
  assets: AssetStore,
  packAssets: AssetStore,
  getPack: () => PackManifest | null,
): RefImages {
  const pending = new Set<string>();
  const failed = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  const bump = () => {
    if (timer !== null) return;
    /* 一批圖讀好時只重畫一次 */
    timer = setTimeout(() => {
      timer = null;
      useImageTick.setState((s) => ({ tick: s.tick + 1 }));
    }, 30);
  };
  const target = (ref: IconRef): { store: AssetStore; id: string; key: string } | null => {
    if (ref.startsWith('asset:') || ref.startsWith('mine:')) {
      const id = ref.slice(ref.indexOf(':') + 1);
      return { store: assets, id, key: `a:${id}` };
    }
    if (ref.startsWith('pack:')) {
      const f = getPack()?.files[ref.slice(5)];
      return f ? { store: packAssets, id: f.id, key: `p:${f.id}` } : null;
    }
    return null;
  };
  const load = (t: { store: AssetStore; id: string; key: string }) => {
    if (pending.has(t.key) || failed.has(t.key)) return Promise.resolve();
    pending.add(t.key);
    return t.store
      .bitmap(t.id)
      .catch(() => undefined)
      .then((b) => {
        pending.delete(t.key);
        if (b) bump();
        else failed.add(t.key);
      });
  };
  return {
    get(ref) {
      const t = target(ref);
      if (!t) return null;
      const hit = t.store.peekBitmap(t.id);
      if (hit) return hit;
      void load(t);
      return null;
    },
    async ensure(refs) {
      const jobs: Promise<unknown>[] = [];
      for (const ref of new Set(refs)) {
        const t = target(ref);
        if (!t || t.store.peekBitmap(t.id)) continue;
        jobs.push(t.store.bitmap(t.id).catch(() => undefined));
      }
      await Promise.all(jobs);
    },
    reset() {
      failed.clear();
      bump();
    },
  };
}
