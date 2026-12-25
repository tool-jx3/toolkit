/**
 * 選零件的縮圖。立體的事先拍好，一種零件一張大圖（thumbs/<種類>.webp，順序在 sheets.json），
 * 改了形狀要重拍：scripts/animal-booth-thumbs.mjs。臉、背景、貼紙是平面的，直接畫。
 */
import { useCallback } from 'react';
import { ThumbChoice } from '@/ui/ThumbChoice';
import order from './thumbs/sheets.json';

const FILES = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const ORDER = order as Record<string, string[]>;
const COLS = 8;
export const THUMB = 120;
const loaded = new Map<string, Promise<HTMLImageElement>>();
function sheetOf(kind: string): Promise<HTMLImageElement> | null {
  const src = FILES[`./thumbs/${kind}.webp`];
  if (!src) return null;
  let p = loaded.get(src);
  if (!p) {
    p = new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = no;
      i.src = src;
    });
    loaded.set(src, p);
  }
  return p;
}
const nothing = (c: CanvasRenderingContext2D) => {
  const m = THUMB / 2;
  c.strokeStyle = 'rgba(140,150,170,.7)';
  c.lineWidth = 5;
  c.beginPath();
  c.arc(m, m, 24, 0, Math.PI * 2);
  c.moveTo(m - 17, m + 17);
  c.lineTo(m + 17, m - 17);
  c.stroke();
};
export interface GridOption<V extends string> {
  value: V;
  label: string;
}
export function PartGrid<V extends string>({
  label,
  kind,
  value,
  options,
  onChange,
  draw: own,
}: {
  label: string;
  kind: string;
  value: V;
  options: readonly GridOption<V>[];
  onChange: (v: V) => void;
  /** 平面的東西自己畫（座標 0～THUMB）；要用 useCallback 或模組裡固定的函式 */
  draw?: (c: CanvasRenderingContext2D, v: V) => void;
}) {
  const draw = useCallback(
    (c: CanvasRenderingContext2D, v: V) => {
      if (v === 'none') {
        nothing(c);
        return;
      }
      if (own) {
        own(c, v);
        return;
      }
      const i = ORDER[kind]?.indexOf(v) ?? -1;
      const p = i >= 0 ? sheetOf(kind) : null;
      if (!p) {
        nothing(c);
        return;
      }
      void p
        .then((img) => {
          c.setTransform(1, 0, 0, 1, 0, 0);
          c.clearRect(0, 0, THUMB, THUMB);
          c.drawImage(
            img,
            (i % COLS) * THUMB,
            Math.floor(i / COLS) * THUMB,
            THUMB,
            THUMB,
            0,
            0,
            THUMB,
            THUMB,
          );
        })
        .catch(() => undefined);
    },
    [own, kind],
  );
  const grid = (
    <ThumbChoice
      aria-label={label}
      value={value}
      options={options}
      onValueChange={onChange}
      draw={draw}
      thumbWidth={THUMB}
      thumbHeight={THUMB}
      minItemWidth={72}
      animate={false}
    />
  );
  /* 很多的自己捲，下面的設定才找得到 */
  return options.length > 24 ? (
    <div className="-mx-1 max-h-[min(60dvh,30rem)] overflow-y-auto overscroll-contain px-1 py-1">
      {grid}
    </div>
  ) : (
    grid
  );
}
/** 清單 → 選項 */
export const optionsOf = <V extends string>(list: Record<V, { label: string }>): GridOption<V>[] =>
  (Object.keys(list) as V[]).map((value) => ({ value, label: list[value].label }));
export const named = <V extends string>(labels: Record<V, string>): GridOption<V>[] =>
  (Object.keys(labels) as V[]).map((value) => ({ value, label: labels[value] }));
