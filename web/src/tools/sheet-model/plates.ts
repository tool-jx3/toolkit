/** 把每個視圖裁成同樣的大小：一樣高、中心軸對齊、鞋底在同一條線（規格 3.1） */
import { useEffect, useMemo, useState } from 'react';
import { colorKeyMask, decontaminate, estimateBackground, loadImage } from '@/core/image';
import { type Canvas, canvasOf, penFor } from '@/tools/spin-viewer/pictures';
import { figures, type Grid2, measure } from './cutting';
import { assets, type Rect, type SheetDoc, type SheetView, uid, viewsOf } from './model';
import sampleUrl from './samples/sheet.webp?url';
import { emptyMask, type Frame, GRID, HIGH, type Mask, maskSize } from './space';

/** 裁好的圖每個身高幾 px */
export const PX = 640;
const MAX_SIDE = 4096;

export interface Sheet {
  /** 去背後的圖（可能縮小過） */
  canvas: Canvas;
  /** 原圖的 px × k ＝ canvas 的 px */
  k: number;
  /** 背景不是素色，去不掉 */
  busy: boolean;
}
export interface Plate {
  view: SheetView;
  canvas: Canvas;
  mask: Mask;
}

/** 半透明只留在緊貼背景的 2 px：離背景遠一點還半透明的，是顏色和背景接近的衣服，補回不透明 */
function solidInside(mask: Uint8Array | Uint8ClampedArray, w: number, h: number): void {
  const near = (x: number, y: number) => {
    for (let b = Math.max(0, y - 2); b <= Math.min(h - 1, y + 2); b++)
      for (let a = Math.max(0, x - 2); a <= Math.min(w - 1, x + 2); a++)
        if (mask[b * w + a] === 0) return true;
    return false;
  };
  const fill: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const m = mask[y * w + x]!;
      if (m > 0 && m < 255 && !near(x, y)) fill.push(y * w + x);
    }
  for (const i of fill) mask[i] = 255;
}
/**
 * 去掉素色的背景。白衣服配白底、中間只隔一條細線很常見，所以邊緣只留很窄的過渡，才不會從線的淡處漏進去。
 * 四邊本來就透明的不動；四邊不是同一個顏色時回傳 false。
 */
function clearBack(c: Canvas, tolerance: number): boolean {
  const { width: w, height: h } = c;
  const g = penFor(c, true);
  const d = g.getImageData(0, 0, w, h);
  let [clear, all] = [0, 0];
  for (let x = 0; x < w; x += 2)
    for (const y of [0, h - 1]) {
      all++;
      if (d.data[(y * w + x) * 4 + 3]! < 128) clear++;
    }
  for (let y = 0; y < h; y += 2)
    for (const x of [0, w - 1]) {
      all++;
      if (d.data[(y * w + x) * 4 + 3]! < 128) clear++;
    }
  if (clear > all * 0.02) return true;
  const bg = estimateBackground(d.data, w, h, 3);
  if (bg.ratio < 0.45) return false;
  const mask = colorKeyMask(d.data, w, h, {
    color: bg.color,
    tolerance,
    softness: 1 + tolerance * 0.5,
  });
  solidInside(mask, w, h);
  const clean = decontaminate(d.data, mask, bg.color, { width: w, height: h, edge: 1 });
  for (let i = 0; i < mask.length; i++)
    clean[i * 4 + 3] = Math.round((clean[i * 4 + 3]! * mask[i]!) / 255);
  g.putImageData(new ImageData(clean, w, h), 0, 0);
  return true;
}

const sheets = new Map<string, Promise<Sheet>>();
const sheetKey = (id: string | null, key: boolean, tolerance: number) =>
  `${id ?? 'sample'}|${key ? tolerance : 'off'}`;
export function sheetOf(id: string | null, key: boolean, tolerance: number): Promise<Sheet> {
  const name = sheetKey(id, key, tolerance);
  const hit = sheets.get(name);
  if (hit) return hit;
  const made = (async () => {
    const blob = id ? await assets.get(id) : await (await fetch(sampleUrl)).blob();
    if (!blob) throw new Error('找不到這張設定圖，請再放一次。');
    const img = await loadImage(blob);
    const k = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    const canvas = canvasOf(img.width * k, img.height * k);
    penFor(canvas, true).drawImage(img, 0, 0, canvas.width, canvas.height);
    img.close();
    return { canvas, k, busy: key && !clearBack(canvas, tolerance) };
  })();
  sheets.set(name, made);
  made.catch(() => sheets.delete(name));
  while (sheets.size > 8) sheets.delete(sheets.keys().next().value!);
  return made;
}

/** 縮小成一格一格，只留有沒有東西 */
function gridOf(s: Sheet, max = 1200): { m: Grid2; k: number } {
  const { canvas: c } = s;
  const k = Math.min(1, max / Math.max(c.width, c.height));
  const small = canvasOf(c.width * k, c.height * k);
  const g = penFor(small, true);
  g.drawImage(c, 0, 0, small.width, small.height);
  const { data } = g.getImageData(0, 0, small.width, small.height);
  const out = new Uint8Array(small.width * small.height);
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3]! > 90 ? 1 : 0;
  return { m: { w: small.width, h: small.height, data: out }, k: k * s.k };
}
const times = (r: Rect, k: number): Rect => ({ x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k });
const round = (v: number) => Math.round(v * 10) / 10;

/** 一張設定圖切成幾個視圖；yaws 照人數決定角度 */
export function cutSheet(
  s: Sheet,
  image: SheetView['image'],
  yaws: (n: number) => number[],
): SheetView[] {
  const { m, k } = gridOf(s);
  const people = figures(m);
  const list = yaws(people.length);
  return people.map((r, i) => {
    const yaw = list[i] ?? 0;
    const a = measure(m, r, yaw);
    /* 範圍留一點邊 */
    const pad = Math.max(2, r.h * 0.012);
    const wide = { x: r.x - pad, y: r.y - pad, w: r.w + 2 * pad, h: r.h + 2 * pad };
    const x = Math.max(0, wide.x);
    const y = Math.max(0, wide.y);
    const rect = times(
      { x, y, w: Math.min(m.w, wide.x + wide.w) - x, h: Math.min(m.h, wide.y + wide.h) - y },
      1 / k,
    );
    return {
      id: uid(),
      image,
      yaw,
      rect: { x: round(rect.x), y: round(rect.y), w: round(rect.w), h: round(rect.h) },
      cx: round(a.cx / k),
      top: round(a.top / k),
      foot: round(a.foot / k),
    };
  });
}
/** 範圍或角度改了：重新量中心軸、頭頂、鞋底 */
export function measureAgain(s: Sheet, v: SheetView): Pick<SheetView, 'cx' | 'top' | 'foot'> {
  const { m, k } = gridOf(s, 2000);
  const a = measure(m, times(v.rect, k), v.yaw);
  return { cx: round(a.cx / k), top: round(a.top / k), foot: round(a.foot / k) };
}

/** 這些視圖要多寬才裝得下（身高的比例） */
export function frameOf(views: readonly SheetView[]): Frame {
  let half = 0.25;
  for (const v of views) {
    const tall = Math.max(8, v.foot - v.top);
    half = Math.max(half, (v.cx - v.rect.x) / tall, (v.rect.x + v.rect.w - v.cx) / tall);
  }
  return { half: Math.ceil(Math.min(0.95, half + 0.04) * 20) / 20 };
}
export function plateOf(s: Sheet, view: SheetView, frame: Frame): Plate {
  const { w, h } = maskSize(frame);
  const canvas = canvasOf((w / GRID) * PX, (h / GRID) * PX);
  const g = penFor(canvas, true);
  const zoom = PX / Math.max(8, view.foot - view.top);
  const { rect: r } = view;
  g.save();
  g.translate(canvas.width / 2, HIGH * PX);
  g.scale(zoom, zoom);
  g.translate(-view.cx, -view.foot);
  g.beginPath();
  g.rect(r.x, r.y, r.w, r.h);
  g.clip();
  g.drawImage(s.canvas, 0, 0, s.canvas.width / s.k, s.canvas.height / s.k);
  g.restore();
  return { view, canvas, mask: maskOf(canvas, frame) };
}
const scratch = { c: null as Canvas | null };
/** 畫布（同一個範圍）→ 遮罩 */
export function maskOf(c: CanvasImageSource, frame: Frame, cut = 110): Mask {
  const m = emptyMask(frame);
  scratch.c ??= canvasOf(m.w, m.h);
  const s = scratch.c;
  if (s.width !== m.w || s.height !== m.h) {
    s.width = m.w;
    s.height = m.h;
  }
  const g = penFor(s, true);
  g.globalCompositeOperation = 'copy';
  g.drawImage(c, 0, 0, m.w, m.h);
  const { data } = g.getImageData(0, 0, m.w, m.h);
  for (let i = 0; i < m.data.length; i++) m.data[i] = data[i * 4 + 3]! > cut ? 1 : 0;
  return m;
}

export interface PlateSet {
  frame: Frame;
  list: readonly Plate[];
  /** 讀不到或去不了背 */
  error: string;
  busy: boolean;
  ready: boolean;
}
const plateCache = new Map<string, Plate>();
export function usePlates(d: SheetDoc): PlateSet {
  const { key, tolerance } = d;
  const views = viewsOf(d);
  const ids = [...new Set(views.map((v) => v.image?.id ?? null))];
  const want = ids.map((id) => sheetKey(id, key, tolerance)).join('\n');
  const [got, setGot] = useState<{ want: string; map: Map<string | null, Sheet>; error: string }>({
    want: '',
    map: new Map(),
    error: '',
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: want 就是 ids＋去背的設定
  useEffect(() => {
    let on = true;
    void Promise.allSettled(ids.map((id) => sheetOf(id, key, tolerance))).then((r) => {
      if (!on) return;
      const map = new Map<string | null, Sheet>();
      let error = '';
      r.forEach((v, i) => {
        if (v.status === 'fulfilled') map.set(ids[i]!, v.value);
        else error = v.reason instanceof Error ? v.reason.message : '讀不了設定圖。';
      });
      setGot({ want, map, error });
    });
    return () => {
      on = false;
    };
  }, [want]);
  return useMemo(() => {
    const ready = got.want === want;
    const frame = frameOf(views);
    const list = ready
      ? views.flatMap((v) => {
          const id = v.image?.id ?? null;
          const s = got.map.get(id);
          if (!s) return [];
          const name = JSON.stringify([sheetKey(id, key, tolerance), v, frame.half]);
          let p = plateCache.get(name);
          if (!p) {
            p = plateOf(s, v, frame);
            plateCache.set(name, p);
            while (plateCache.size > 48) plateCache.delete(plateCache.keys().next().value!);
          }
          return [p];
        })
      : [];
    return {
      frame,
      list,
      ready,
      error: got.error,
      busy: ready && [...got.map.values()].some((s) => s.busy),
    };
  }, [got, want, views, key, tolerance]);
}
