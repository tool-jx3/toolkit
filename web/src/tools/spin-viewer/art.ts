/** 準備好每一個角度的圖（規格 3.5）：立體在背景一張一張做，影片與圖直接裁切；檢視器、動圖、匯出共用 */
import { useEffect, useRef, useState } from 'react';
import { type AssetImageRef, loadAssetBitmaps } from '@/core/assets';
import {
  paintSpin,
  type SpinBox,
  type SpinLook,
  type SpinRange,
  spinRules,
} from '@/core/spin/rules';
import { paintShown, paintStage, type SpinStage } from '@/core/spin/stage';
import { PICTURE_FONT } from '@/core/vector';
import { titleFrame } from '@/core/vector/stage';
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import type { PictureClip } from '@/ui/PictureMotion';
import { layOut } from './display';
import { assets, framePlan, type Rect, SIDES, type SpinDoc, solidPlan } from './model';
import {
  boundsOf,
  type Canvas,
  canvasOf,
  castPicture,
  penFor,
  planeOf,
  prepared,
  trimmed,
} from './pictures';
import type { Skin } from './skin';
import { buildSolid, type Plane, renderSolid, type SolidInput, type SolidLook } from './solid';
import type { SolidWorkerApi } from './solid.worker';

export interface SpinArt extends SpinRange {
  width: number;
  height: number;
  box: SpinBox;
  /** 腳下影子的半徑；0＝這種素材不畫 */
  foot: number;
  frames: (Canvas | null)[];
  /** 正面是第幾張；表情照它的大小放。-1＝背景還在，沒辦法對齊 */
  home: number;
  /** 表情（和 doc.faces 同樣順序） */
  faces: (Canvas | null)[];
  /** 檢查用：去背、裁切後的正面、側面、背面 */
  parts: { label: string; canvas: Canvas }[];
}

/** 先做正面，再從粗到細補滿，做到一半也轉得動 */
export function fillOrder(n: number, start = 0): number[] {
  const seen = new Set<number>([start]);
  for (let step = Math.max(1, n >> 1); ; step >>= 1) {
    for (let k = 0; k < n; k += Math.max(1, step)) seen.add((start + k) % n);
    if (step <= 1) break;
  }
  return [...seen];
}
/** 角色在畫面裡的位置：上下留一點，畫面至少半個高 */
export function stageOf(w: number, h: number, H: number): { width: number; box: SpinBox } {
  const k = (H * 0.92) / h;
  const bw = w * k;
  const width = 2 * Math.ceil(Math.max(bw + H * 0.08, H * 0.5) / 2);
  return { width, box: { x: (width - bw) / 2, y: H * 0.035, w: bw, h: h * k } };
}

function spawn(): WorkerHandle<SolidWorkerApi> | null {
  if (!canUseWorker()) return null;
  try {
    return wrapWorker<SolidWorkerApi>(
      new Worker(new URL('./solid.worker.ts', import.meta.url), {
        type: 'module',
        name: '旋轉立繪',
      }),
    );
  } catch {
    return null;
  }
}
/** 不能用 Worker 時在這裡做，中間讓畫面喘口氣 */
function here(): Pick<SolidMaker, 'build' | 'frame'> {
  let solid: ReturnType<typeof buildSolid> | null = null;
  return {
    async build(input, look) {
      solid = buildSolid(input, look);
      return { reach: solid.reach };
    },
    async frame(yaw) {
      await new Promise((r) => setTimeout(r));
      return renderSolid(solid!, yaw);
    },
  };
}
interface SolidMaker {
  build(input: SolidInput, look: SolidLook): Promise<{ reach: number }>;
  frame(yaw: number): Promise<Plane>;
  close(): void;
}
function maker(): SolidMaker {
  const w = spawn();
  if (!w) return { ...here(), close() {} };
  return {
    build: (input, look) => w.api.build(input, look),
    frame: (yaw) => w.api.frame(yaw) as Promise<Plane>,
    close: () => w.terminate(),
  };
}

export class SpinError extends Error {}
const bitmapsFor = async (refs: readonly (AssetImageRef | null)[]) => {
  const ids = refs.flatMap((r) => r?.id ?? []);
  const map = await loadAssetBitmaps(assets, ids);
  if (ids.some((id) => !map.get(id))) throw new SpinError('有圖不在這個瀏覽器裡了，請再放一次。');
  return map;
};
/** 臉部差分：和正面一樣高、同一個位置 */
async function facesOf(d: SpinDoc, front: Canvas | null, box: SpinBox): Promise<(Canvas | null)[]> {
  if (!d.faces.some((f) => f.image)) return d.faces.map(() => null);
  const map = await bitmapsFor(d.faces.map((f) => f.image));
  const at = front ? boundsOf(front) : null;
  return d.faces.map((f) => {
    const img = f.image && map.get(f.image.id);
    if (!img) return null;
    const out = canvasOf(box.w, box.h);
    const { canvas } = prepared(img, d.key, d.tolerance);
    const cut = boundsOf(canvas);
    if (!cut) return null;
    const to: Rect = at
      ? {
          x: (at.x * box.w) / front!.width,
          y: (at.y * box.h) / front!.height,
          w: (at.w * box.w) / front!.width,
          h: (at.h * box.h) / front!.height,
        }
      : { x: 0, y: 0, w: box.w, h: box.h };
    const k = to.h / cut.h;
    penFor(out).drawImage(
      canvas,
      cut.x,
      cut.y,
      cut.w,
      cut.h,
      to.x + (to.w - cut.w * k) / 2,
      to.y,
      cut.w * k,
      to.h,
    );
    return out;
  });
}

export type Report = (art: SpinArt, done: number) => void;
/** 立體：1～3 張立繪，或內建的人物 */
async function solidArt(
  d: SpinDoc,
  make: SolidMaker,
  report: Report,
  alive: () => boolean,
): Promise<void> {
  const H = Number(d.height);
  const h = Math.round(H * 0.92);
  const own = !!d.solid.front;
  const parts: Partial<Record<(typeof SIDES)[number], Canvas>> = {};
  if (own) {
    const map = await bitmapsFor(SIDES.map((k) => d.solid[k]));
    if (!alive()) return;
    for (const k of SIDES) {
      const img = d.solid[k] && map.get(d.solid[k].id);
      if (!img) continue;
      const { canvas, state } = prepared(img, d.key, d.tolerance);
      if (state === 'busy' || state === 'off') {
        const g = penFor(canvas, true).getImageData(0, 0, 1, 1).data;
        if (g[3]! > 200)
          throw new SpinError(
            state === 'off'
              ? '立繪還有背景。請打開「去掉素色的背景」，或放去背的圖。'
              : '背景不是單一顏色，去不掉。請放去背的圖，或先用站上的去背工具。',
          );
      }
      const cut = trimmed(canvas, h, k === 'side' && d.solid.faces === 'left');
      if (!cut) throw new SpinError('去掉背景之後什麼都沒有，請把「去掉多少」調小。');
      parts[k] = cut;
    }
  } else for (const k of SIDES) parts[k] = castPicture(d.who, k, h);
  if (!alive()) return;
  const front = parts.front!;
  const { reach } = await make.build(
    {
      front: planeOf(front),
      side: parts.side ? planeOf(parts.side) : null,
      back: parts.back ? planeOf(parts.back) : null,
    },
    {
      thick: d.solid.thick / 100,
      axis: d.solid.axis / 100,
      rear: d.solid.rear,
      shade: d.solid.shade / 100,
    },
  );
  if (!alive()) return;
  const plan = solidPlan(d);
  const { width, box } = stageOf(reach * 2, h, H);
  const frames: (Canvas | null)[] = plan.picks.map(() => null);
  const home = plan.picks.indexOf(0);
  const art: SpinArt = {
    ...plan,
    count: frames.length,
    width,
    height: H,
    box,
    foot: Math.min(front.width * 0.42, H * 0.17),
    frames,
    home,
    faces: [],
    parts: SIDES.flatMap((k) =>
      parts[k]
        ? [{ label: { front: '正面', side: '側面', back: '背面' }[k], canvas: parts[k]! }]
        : [],
    ),
  };
  let done = 0;
  for (const i of fillOrder(frames.length, home)) {
    const p = await make.frame(plan.picks[i]!);
    if (!alive()) return;
    const c = canvasOf(p.width, p.height);
    penFor(c).putImageData(
      new ImageData(p.data as Uint8ClampedArray<ArrayBuffer>, p.width, p.height),
      0,
      0,
    );
    frames[i] = c;
    report(art, ++done / frames.length);
  }
}
/** 影片與一疊圖 */
async function frameArt(d: SpinDoc, report: Report, alive: () => boolean): Promise<void> {
  const { list, crop, solidBack } = d.frames;
  const plan = framePlan(d);
  const H = Number(d.height);
  const one = list[0]!;
  const src = !solidBack && crop ? crop : { x: 0, y: 0, w: one.width, h: one.height };
  const stage = solidBack
    ? (() => {
        const width = 2 * Math.round((H * src.w) / src.h / 2);
        return { width, box: { x: 0, y: 0, w: width, h: H } };
      })()
    : stageOf(src.w, src.h, H);
  const frames: (Canvas | null)[] = plan.picks.map(() => null);
  const home = Math.max(0, plan.picks.indexOf(d.frames.first));
  const art: SpinArt = {
    ...plan,
    count: frames.length,
    ...stage,
    height: H,
    foot: solidBack ? 0 : Math.min(stage.box.w * 0.34, H * 0.17),
    frames,
    home: solidBack ? -1 : home,
    faces: [],
    parts: [],
  };
  let done = 0;
  for (const i of fillOrder(frames.length, home)) {
    const ref = list[plan.picks[i]!]!;
    const map = await bitmapsFor([ref]);
    if (!alive()) return;
    const k = Math.min(1, stage.box.h / src.h);
    const c = canvasOf(src.w * k, src.h * k);
    penFor(c).drawImage(map.get(ref.id)!, src.x, src.y, src.w, src.h, 0, 0, c.width, c.height);
    assets.releaseBitmap(ref.id);
    frames[i] = c;
    report(art, ++done / frames.length);
  }
}
export const usesFrames = (d: SpinDoc): boolean =>
  d.source === 'frames' && d.frames.list.length > 1;

/** 影響每一張圖的設定；其他的（速度、底色）改了不用重做 */
const artKey = (d: SpinDoc): string =>
  JSON.stringify([
    usesFrames(d) ? d.frames : [d.solid.front ? d.solid : [d.who, d.solid.axis, d.solid.shade]],
    d.key,
    d.tolerance,
    d.count,
    d.height,
    d.range,
    d.range === 'swing' ? d.swing : 0,
  ]);

/** 影響表情的設定：改了不用重做每個角度 */
const faceKey = (d: SpinDoc): string =>
  JSON.stringify([d.faces.map((f) => f.image?.id), d.key, d.tolerance]);

export interface ArtState {
  /** 正在看的：做到一半也給 */
  live: SpinArt | null;
  /** 做好的：動圖與匯出用 */
  ready: SpinArt | null;
  /** 0～1；做好了是 1 */
  progress: number;
  error: string;
}
export function useSpinArt(d: SpinDoc): ArtState & { whenReady: () => Promise<SpinArt> } {
  const key = artKey(d);
  const doc = useRef(d);
  doc.current = d;
  const [state, setState] = useState<ArtState>({ live: null, ready: null, progress: 0, error: '' });
  const now = useRef(state);
  const waiting = useRef<{ ok: (a: SpinArt) => void; no: (e: Error) => void }[]>([]);
  const fresh = useRef(true);
  const put = useRef((next: Partial<ArtState>) => {
    now.current = { ...now.current, ...next };
    setState(now.current);
  }).current;
  const [faceError, setFaceError] = useState('');
  /** 最近一次放表情的工作：做完給錯誤的說明，沒事是空字串 */
  const faces = useRef<Promise<string>>(Promise.resolve(''));
  const dress = useRef((art: SpinArt) => {
    const mine = facesOf(doc.current, art.frames[art.home] ?? null, art.box).then(
      (list) => {
        if (faces.current !== mine) return '';
        art.faces = list;
        put({});
        return '';
      },
      (e) => (e instanceof Error ? e.message : '表情的圖讀不了，請換一張試試。'),
    );
    faces.current = mine;
    void mine.then((error) => {
      if (faces.current === mine) setFaceError(error);
    });
  }).current;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只跟著會影響圖的設定
  useEffect(() => {
    let alive = true;
    let make: SolidMaker | null = null;
    put({ progress: 0, error: '' });
    let last = 0;
    const report: Report = (art, done) => {
      const t = performance.now();
      const first = now.current.live !== art;
      if (done >= 1) {
        put({ live: art, ready: art, progress: 1 });
        for (const w of waiting.current.splice(0)) w.ok(art);
      } else if (first || t - last > 200) {
        last = t;
        put({ live: art, progress: done });
      }
      if (first) dress(art);
    };
    /* 拖滑桿時不要每動一下就重做 */
    const timer = setTimeout(
      async () => {
        const cur = doc.current;
        try {
          if (usesFrames(cur)) await frameArt(cur, report, () => alive);
          else {
            make = maker();
            await solidArt(cur, make, report, () => alive);
          }
        } catch (e) {
          if (!alive) return;
          const error = e instanceof Error ? e.message : '圖做不出來，請換一張試試。';
          put({ error, progress: 1 });
          for (const w of waiting.current.splice(0)) w.no(new Error(error));
        } finally {
          make?.close();
        }
      },
      fresh.current ? 0 : 260,
    );
    fresh.current = false;
    return () => {
      alive = false;
      clearTimeout(timer);
      make?.close();
    };
  }, [key]);
  const worn = faceKey(d);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只跟著會影響表情的設定
  useEffect(() => {
    if (now.current.live) dress(now.current.live);
  }, [worn]);
  const whenReady = useRef(async () => {
    const art = await new Promise<SpinArt>((ok, no) => {
      const s = now.current;
      if (s.error) no(new Error(s.error));
      else if (s.progress >= 1 && s.ready) ok(s.ready);
      else waiting.current.push({ ok, no });
    });
    const error = await faces.current;
    if (error) throw new Error(error);
    return art;
  }).current;
  return { ...state, error: state.error || faceError, whenReady };
}

/* ---------- 畫 ---------- */
/** 還沒做好的那一張用最近的 */
export function nearest<T>(list: readonly (T | null)[], i: number, loop: boolean): T | null {
  const n = list.length;
  for (let k = 0; k < n; k++)
    for (const j of [i - k, i + k]) {
      const at = loop ? ((j % n) + n) % n : j;
      const v = list[at];
      if (v) return v;
    }
  return null;
}
export const lookOf = (d: SpinDoc, art: SpinArt): SpinLook => ({
  back: d.backOn ? d.back : '',
  shadow: d.shadow ? art.foot : 0,
});
/** 一格要的東西：角色的圖＋展示盒與佈景＋取景 */
export interface Shown extends SpinArt {
  look: SpinLook;
  stage: SpinStage | null;
  skin: Skin;
  shot: SpinDoc['shot'];
}
/** 有沒有展示盒；背景去不掉的影片整張放滿，沒有角色的輪廓，放不進去 */
export const onStage = (d: SpinDoc): boolean =>
  d.display.cover !== 'off' && !(usesFrames(d) && d.frames.solidBack);
/** 照設定排好：有展示盒時角色縮小、畫面加寬 */
export function layoutOf(d: SpinDoc, art: SpinArt) {
  if (!onStage(d)) return null;
  const at = layOut(d.display, art.box.w, art.box.h, art.height, d.backOn ? d.back : null);
  at.stage.shadow = !d.shadow ? 0 : d.display.base === 'clear' ? 0.5 : 1;
  return at;
}
export function shownOf(d: SpinDoc, art: SpinArt, skin: Skin): Shown {
  const at = layoutOf(d, art);
  const look = lookOf(d, art);
  return at
    ? { ...art, ...at, look: { ...look, shadow: 0 }, skin, shot: d.shot }
    : { ...art, look, stage: null, skin, shot: d.shot };
}
const how = { spin: paintSpin, stage: paintStage };
const room: { c: HTMLCanvasElement | null } = { c: null };
export function drawAt(
  g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  v: Shown,
  angle: number,
  fade: boolean,
  back = v.look.back,
): void {
  const rules = spinRules(v);
  const { a, b, t } = rules.at(angle, fade);
  const { z, x, y } = rules.view(v.shot, v.width, v.height, v.box);
  const [one, two] = [nearest(v.frames, a, v.loop), nearest(v.frames, b, v.loop)];
  g.save();
  g.beginPath();
  g.rect(0, 0, v.width, v.height);
  g.clip();
  g.transform(z, 0, 0, z, x, y);
  if (v.stage)
    paintShown(g, v.width, v.height, v.box, one, two, t, v.stage, v.skin, angle, how, room);
  else paintSpin(g, v.width, v.height, v.box, one, two, t, { ...v.look, back: '' });
  g.restore();
  if (!back) return;
  g.save();
  g.globalCompositeOperation = 'destination-over';
  g.fillStyle = back;
  g.fillRect(0, 0, v.width, v.height);
  g.restore();
}
/** 某一個角度停住的圖 */
export function stillAt(v: Shown, angle: number, back?: string): Canvas {
  const c = canvasOf(v.width, v.height);
  drawAt(penFor(c), v, angle, false, back);
  return c;
}
/** 會動的：轉一圈，或左右擺一次 */
export function spinClip(
  d: Pick<SpinDoc, 'clipSeconds' | 'fade'>,
  v: Shown,
  words: readonly string[] = [],
): PictureClip {
  const rules = spinRules(v);
  const { width, height } = v;
  return {
    width,
    height,
    duration: d.clipSeconds,
    loop: true,
    /* 名牌的字給「圖上的字型」看，不會真的畫 */
    frame: () => titleFrame(width, height, PICTURE_FONT, words),
    render(ctx, t) {
      drawAt(ctx, v, rules.auto(t / d.clipSeconds), d.fade);
    },
  };
}
