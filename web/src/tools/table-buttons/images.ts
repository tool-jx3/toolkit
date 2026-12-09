/**
 * 按鈕圖的準備與輸出：字型載好後重畫、底圖從資產庫讀回、畫成 PNG（規格 3.5、3.6）。
 */
import { useEffect, useMemo } from 'react';
import { create } from 'zustand';
import { loadAssetBitmaps, useAssetBitmaps } from '@/core/assets';
import { ensureFont, findGoogleFont } from '@/core/fonts';
import { canvasToBlob } from '@/core/image';
import { buttonLabel, type RollTable } from './model';
import { type RenderEnv, renderButtonCanvas, subLine } from './render';
import { assets } from './store';
import { S } from './strings';

/** 底圖的長邊上限（放進來時縮小） */
export const BASE_IMAGE_MAX_SIDE = 2048;

/** 字型載好一次就 +1（畫按鈕的元件訂閱它來重畫） */
export const useFontTick = create<{ tick: number }>(() => ({ tick: 0 }));

/** 表用到的網頁字型與上傳字型（連同要畫的字） */
function fontRequests(
  tables: readonly RollTable[],
): { family: string; weight: number; text: string }[] {
  const out = new Map<string, { family: string; weight: number; text: string }>();
  for (const t of tables) {
    const f = t.style.font;
    if (f.source === 'local' || !f.family.trim()) continue;
    const key = `${f.family}|${f.weight}`;
    const text = `${buttonLabel(t, S.fallbackLabel)}${subLine(t)}`;
    const prev = out.get(key);
    out.set(key, { family: f.family, weight: f.weight, text: (prev?.text ?? '') + text });
  }
  return [...out.values()];
}

export async function ensureTableFonts(
  tables: readonly RollTable[],
  timeoutMs = 6000,
): Promise<void> {
  await Promise.all(
    fontRequests(tables).map((r) =>
      ensureFont(findGoogleFont(r.family)?.family ?? r.family, r.weight, r.text || '永', {
        timeoutMs,
      }),
    ),
  );
}

/** 表的字型或文字變了就載入一次，載完重畫 */
export function useTableFonts(tables: readonly RollTable[]): void {
  const key = JSON.stringify(fontRequests(tables));
  // biome-ignore lint/correctness/useExhaustiveDependencies: key 已涵蓋用到的字型與文字
  useEffect(() => {
    let alive = true;
    ensureTableFonts(tables).finally(() => {
      if (alive) useFontTick.setState((s) => ({ tick: s.tick + 1 }));
    });
    return () => {
      alive = false;
    };
  }, [key]);
}

/** 這些表的底圖（讀好的在 bitmaps 裡；讀不到的在 missing） */
export function useBaseImages(tables: readonly RollTable[]) {
  const ids = useMemo(
    () => tables.map((t) => t.style.image?.id).filter((x): x is string => !!x),
    [tables],
  );
  return useAssetBitmaps(assets, ids);
}

export function envFor(t: RollTable, bitmaps: ReadonlyMap<string, ImageBitmap>): RenderEnv {
  return {
    image: t.style.image ? (bitmaps.get(t.style.image.id) ?? null) : null,
    fallbackLabel: S.fallbackLabel,
  };
}

/** 畫成 PNG（先等字型與底圖） */
export async function renderTablePng(t: RollTable, cellPx: number): Promise<Blob> {
  await ensureTableFonts([t]);
  const bitmaps = t.style.image ? await loadAssetBitmaps(assets, [t.style.image.id]) : new Map();
  const { canvas } = renderButtonCanvas(t, cellPx, envFor(t, bitmaps));
  return canvasToBlob(canvas, 'image/png');
}
