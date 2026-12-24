/**
 * 預覽：設定改了就重畫。先用小的倍率畫一張草圖（拖拉桿時跟得上），停下來再畫正式的；
 * 只改時間、燈的時候材質不用重畫，直接畫正式的。一層一層畫，中間讓頁面處理輸入，舊的那一次丟掉。
 */
import { useEffect, useRef } from 'react';
import { findGoogleFont } from '@/core/fonts';
import type { ToastOptions } from '@/ui';
import { type Canvas, finish, type Work } from './draw/kit';
import { tooDense } from './draw/neon';
import { flickerPlan, levelAt, STILL_LEVEL } from './flicker';
import { type FontReport, PEN_FONT, prepareLetters, TUBE_FONT } from './fonts';
import { flickers, liveLamps } from './lamps';
import type { Doc, FontRef } from './model';
import { type Levels, Painter, paintFrame, paintSteps, planScene, type Scene } from './scene';
import { docNow, type FontNote, useDoc, useSession } from './store';
import { boldOf, canWrite, evenPen, typedRows } from './text';

let toaster: ((o: ToastOptions) => void) | null = null;
export const setToaster = (t: ((o: ToastOptions) => void) | null): void => {
  toaster = t;
};
export const notify = (o: ToastOptions): void => toaster?.(o);

/** 觸控的裝置：預覽畫小一點（畫得動） */
const coarse =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(pointer: coarse)').matches;

const FULL = coarse ? 0.7 : 1;
const DRAFT = 0.36;
/** 停多久才畫正式的（ms） */
const PAUSE = 170;

/* ---------- 字型 ---------- */

const fontCache = new Map<string, Promise<FontReport>>();

/** 同一個字型、同樣的字只載一次；載不到的不記（下次再試） */
function letters(ref: FontRef, text: string, thin = false): Promise<FontReport> {
  const chars = [...new Set(Array.from(text))].sort().join('');
  const key = JSON.stringify([ref, chars, thin]);
  let p = fontCache.get(key);
  if (!p) {
    p = prepareLetters(ref, chars, thin).then((r) => {
      if (!r.loaded) fontCache.delete(key);
      return r;
    });
    fontCache.set(key, p);
    if (fontCache.size > 80) fontCache.delete(fontCache.keys().next().value as string);
  }
  return p;
}

export async function lettersOf(d: Doc): Promise<{ name: FontReport; small: FontReport }> {
  const look = d.looks[d.kind];
  const thin = look.lettering !== 'font';
  const [first, small] = await Promise.all([
    letters(look.font, d.name, thin),
    letters(d.smallFont, d.sub + d.notes),
  ]);
  const wide = look.wide / 100;
  if (thin) {
    /* 平頭粗線：太粗的字型削不出中心線，整個店名改照細的字型寫 */
    let name = first;
    if (first.loaded && !canWrite(typedRows(d.name), first.letters)) {
      const other = await letters(PEN_FONT, d.name, true);
      const redrawn = findGoogleFont(PEN_FONT.family)?.label ?? PEN_FONT.family;
      if (other.loaded) name = { ...other, redrawn };
    }
    const bold = evenPen(typedRows(d.name), name.letters, boldOf(look.bold));
    const pen = { hollow: look.lettering === 'inline', bold };
    return { name: { ...name, letters: { ...name.letters, pen, wide } }, small };
  }
  const name = wide === 1 ? first : { ...first, letters: { ...first.letters, wide } };
  if (d.kind !== 'neon' || !name.loaded || name.letters.face.family === TUBE_FONT.family)
    return { name, small };
  /* 霓虹：筆畫又粗又密的字彎不成管子，整個店名改照細的字型彎 */
  const rows = typedRows(d.name);
  if (!rows.length || !tooDense(rows, name.letters)) return { name, small };
  const tube = await letters(TUBE_FONT, d.name);
  const bent = findGoogleFont(TUBE_FONT.family)?.label ?? TUBE_FONT.family;
  return {
    name: tube.loaded ? { ...tube, letters: { ...tube.letters, wide }, bent } : name,
    small,
  };
}

const noteOf = (ref: FontRef, r: FontReport): FontNote | null =>
  r.loaded && !r.swapped.length && !r.lost.length && !r.bent && !r.redrawn && !r.absent
    ? null
    : {
        family: ref.family,
        swapped: r.swapped,
        lost: r.lost.join(''),
        absent: !!r.absent,
        failed: !r.loaded,
        bent: r.bent ?? '',
        redrawn: r.redrawn ?? '',
      };

/* ---------- 亮度 ---------- */

/** 靜止的圖：忽明忽暗的燈半亮 */
export const stillLevels: Levels = (id) => (id === 0 ? 1 : STILL_LEVEL);

/** 動圖裡 t 秒的亮度 */
export function motionLevels(d: Doc): (t: number) => Levels {
  const plan = flickerPlan(flickerIds(d), d.motion.seconds, d.seed, d.motion.calm);
  return (t) => (id) => (id === 0 ? 1 : levelAt(plan, id, t % d.motion.seconds));
}

/** 同樣的亮度共用同一張圖：只有燈的亮度會變，種類不多 */
export class FrameBook {
  private readonly frames = new Map<string, Canvas>();
  constructor(
    private readonly scene: Scene,
    private readonly ids: readonly number[],
    private readonly most = 14,
  ) {}

  at(levels: Levels): Canvas {
    return finish(this.steps(levels));
  }

  /** 同 at，一層一層讓出 */
  *steps(levels: Levels): Work<Canvas> {
    const key = this.ids.map(levels).join();
    let c = this.frames.get(key);
    if (!c) {
      c = yield* paintSteps(this.scene, levels);
      this.frames.set(key, c);
      if (this.frames.size > this.most)
        this.frames.delete(this.frames.keys().next().value as string);
    }
    return c;
  }
}

/** 忽明忽暗的燈各自的組別（只算畫面上真的有的燈） */
export const flickerIds = (d: Doc): number[] =>
  Object.entries(liveLamps(d))
    .filter(([, state]) => state === 'flicker')
    .map(([k]) => Number(k) + 1);

/* ---------- 重畫 ---------- */

const breathe = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

/** 連續做多久就停下來讓頁面處理一次輸入（ms） */
const SLICE = 40;

/** 分段做：stop() 變成 true 時丟掉剩下的，回傳 null */
export async function run<T>(work: Work<T>, stop: () => boolean): Promise<T | null> {
  let from = performance.now();
  for (;;) {
    const r = work.next();
    if (r.done) return r.value;
    if (performance.now() - from < SLICE) continue;
    await breathe();
    if (stop()) return null;
    from = performance.now();
  }
}

const drafter = new Painter();
const finisher = new Painter();
let shown: Scene | null = null;
export const sceneNow = (): Scene | null => shown;

/** 影響畫面的設定（一輪幾秒、減少閃爍只影響動圖） */
const lookKey = (d: Doc): string => JSON.stringify({ ...d, motion: null });

export function show(canvas: HTMLCanvasElement, frame: Canvas): void {
  if (canvas.width !== frame.width || canvas.height !== frame.height) {
    canvas.width = frame.width;
    canvas.height = frame.height;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(frame, 0, 0);
}

/** 放在預覽裡用：畫到 canvas，並播放閃爍 */
export function useSignPreview(canvas: { current: HTMLCanvasElement | null }): void {
  const doc = useDoc((s) => s.data);
  const ready = useSession((s) => s.ready);
  const playing = useSession((s) => s.playing);
  const turn = useRef(0);
  const key = lookKey(doc);

  // biome-ignore lint/correctness/useExhaustiveDependencies: key 包含所有會影響畫面的設定
  useEffect(() => {
    const id = ++turn.current;
    const alive = () => id === turn.current && !!canvas.current;
    const gone = () => !alive();
    useSession.setState({ ready: false });
    const work = async () => {
      const d = docNow();
      const { name, small } = await lettersOf(d);
      if (!alive()) return;
      const plan = planScene(d, name.letters, small.letters);
      useSession.setState({
        size: { w: plan.width, h: plan.height },
        notes: {
          name: noteOf(d.looks[d.kind].font, name),
          small: noteOf(d.smallFont, small),
        },
      });
      if (!finisher.warm(plan, FULL)) {
        const draft = await run(drafter.steps(plan, DRAFT), gone);
        if (!draft || !canvas.current) return;
        show(canvas.current, paintFrame(draft, stillLevels));
        await new Promise((r) => setTimeout(r, PAUSE));
        if (!alive()) return;
      }
      const t0 = performance.now();
      const scene = await run(finisher.steps(plan, FULL), gone);
      if (!scene) return;
      const t1 = performance.now();
      const frame = await run(paintSteps(scene, stillLevels), gone);
      if (!frame || !canvas.current) return;
      show(canvas.current, frame);
      shown = scene;
      useSession.setState({
        ready: true,
        failed: false,
        took: { build: Math.round(t1 - t0), frame: Math.round(performance.now() - t1) },
      });
    };
    work().catch((e) => {
      console.error(e);
      if (alive()) useSession.setState({ failed: true });
    });
    return () => {
      turn.current++;
    };
  }, [key, canvas]);

  /* 不能播放時（改成白天、燈都改好了）停下來 */
  const can = flickers(doc);
  useEffect(() => {
    if (playing && !can) useSession.setState({ playing: false });
  }, [playing, can]);

  const { seconds, calm } = doc.motion;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 節奏只跟著這幾項
  useEffect(() => {
    if (!playing || !ready || !shown) return;
    const scene = shown;
    const d = docNow();
    const book = new FrameBook(scene, flickerIds(d));
    const levels = motionLevels(d);
    const start = performance.now();
    let raf = 0;
    let last: Canvas | null = null;
    const tick = () => {
      const frame = book.at(levels(((performance.now() - start) / 1000) % seconds));
      if (frame !== last && canvas.current) {
        show(canvas.current, frame);
        last = frame;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (canvas.current && shown === scene) show(canvas.current, book.at(stillLevels));
    };
  }, [playing, ready, seconds, calm, canvas]);
}
