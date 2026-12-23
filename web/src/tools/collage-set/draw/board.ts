/** 一張版面：照層次疊元素。不會動的先合成一張，會動的每一格再畫 */
import type { DrawableImage } from '@/core/image';
import type { PictureClip } from '@/ui/PictureMotion';
import {
  BOARD_SIZE,
  type BoardId,
  type Colors,
  type El,
  LAYERS,
  type LayerId,
  type SetDoc,
} from '../model';
import { type Ctx, type Layer, layer } from './base';
import { content, drawEl, type Env, isLive, isMoving, placeEl, sprite } from './paint';

export type ViewId = 'all' | LayerId | 'back';
/** 一個元素登場要多久（秒） */
const ENTER = 0.5;
const LEAVE = 0.35;

export const shownEls = (d: SetDoc, b: BoardId, view: ViewId): El[] =>
  LAYERS.filter((l) => {
    if (d.bare && l === 'base') return false;
    if (view === 'all') return true;
    return view === 'back' ? l !== 'front' : l === view;
  }).flatMap((l) => d.boards[b].els.filter((e) => e.layer === l && !e.hide));

/** 黑白反轉：底色和主色對調 */
const swap = ([p, i, ...rest]: Colors): Colors => [i, p, ...rest] as Colors;

/**
 * 合成好的一段留著給下一份文件用：編輯一個元素時，其他段的元素（同一個物件）與共用的內容都沒變，就不用重畫。
 */
interface Kept {
  refs: readonly unknown[];
  canvas: Layer;
}
const kept: Kept[] = [];
const KEEP = 14;
function keep(refs: readonly unknown[], make: () => Layer): Layer {
  const i = kept.findIndex(
    (q) => q.refs.length === refs.length && q.refs.every((v, j) => v === refs[j]),
  );
  const hit = i < 0 ? { refs, canvas: make() } : kept.splice(i, 1)[0]!;
  kept.push(hit);
  if (kept.length > KEEP) kept.shift();
  return hit.canvas;
}

interface Scene {
  render: (ctx: Ctx, t: number, seconds: number) => void;
}
function scene(
  env: Env,
  els: readonly El[],
  W: number,
  H: number,
  paper: string | null,
  once: boolean,
  focus?: string,
): Scene {
  /** 連續不會動的一段 */
  const runs: ({ still: El[]; first: boolean } | { live: El })[] = [];
  for (const e of els) {
    const last = runs[runs.length - 1];
    const free =
      isMoving(e) ||
      e.id === focus ||
      (once && e.enter !== 'none') ||
      (e.blend !== 'normal' && !(paper && runs.length < 2 && last && 'still' in last));
    if (free) runs.push({ live: e });
    else if (last && 'still' in last) last.still.push(e);
    else runs.push({ still: [e], first: !runs.length });
  }
  if (paper && !(runs[0] && 'still' in runs[0])) runs.unshift({ still: [], first: true });
  let scale = 0;
  let flat: (Layer | null)[] = [];
  let sprites = new Map<El, { canvas: Layer; pad: number }>();
  return {
    render(ctx, t, seconds) {
      const m = ctx.getTransform();
      const k = Math.max(0.05, Math.hypot(m.a, m.b));
      if (k !== scale) {
        scale = k;
        flat = [];
        sprites = new Map();
      }
      const now = t / seconds;
      runs.forEach((r, i) => {
        if ('still' in r) {
          let c = flat[i];
          if (!c) {
            const d = env.d;
            const refs = [
              ...r.still,
              W,
              k,
              r.first && paper,
              env.colors.join(),
              env.bitmaps,
              env.stamp,
              d.fonts,
              d.words,
              d.pics,
              d.cast,
              d.verdicts,
              d.who,
              d.verdict,
            ];
            c = keep(refs, () => {
              const made = layer(W, H, k);
              if (r.first && paper) {
                made.ctx.fillStyle = paper;
                made.ctx.fillRect(0, 0, W, H);
              }
              for (const e of r.still) drawEl(made.ctx, env, e, 0, 1, k);
              return made.canvas;
            });
            flat[i] = c;
          }
          ctx.drawImage(c as CanvasImageSource, 0, 0, W, H);
          return;
        }
        const e = r.live;
        const p =
          once && e.enter !== 'none'
            ? Math.min(1, Math.max(0, (t - (e.delay / 100) * seconds) / ENTER))
            : 1;
        /* 內容每一格都不同：直接畫 */
        const typing = p < 1 && (e.kind === 'title' || e.kind === 'text');
        if ((isLive(e) || typing) && e.fade === 'none' && !e.shadow) {
          placeEl(ctx, e, now, p, k, (c) => content(c, env, e, now, p, k));
          return;
        }
        placeEl(ctx, e, now, p, k, (c) => {
          let s = isLive(e) || typing ? undefined : sprites.get(e);
          if (!s) {
            s = sprite(env, e, now, p, k);
            if (!isLive(e) && !typing) sprites.set(e, s);
          }
          c.imageSmoothingQuality = 'high';
          c.drawImage(
            s.canvas as CanvasImageSource,
            -s.pad,
            -s.pad,
            e.w + s.pad * 2,
            e.h + s.pad * 2,
          );
        });
      });
    },
  };
}
/** 現在這一刻要不要反轉（v＝一輪的進度） */
export function flipped(d: SetDoc, v: number): boolean {
  switch (d.flicker) {
    case 'always':
      return true;
    case 'half':
      return v >= 0.5;
    case 'flash':
      return (v >= 0.6 && v < 0.63) || (v >= 0.66 && v < 0.72) || (v >= 0.75 && v < 0.77);
    default:
      return false;
  }
}
export function boardClip(
  d: SetDoc,
  bitmaps: ReadonlyMap<string, DrawableImage>,
  o: {
    board?: BoardId;
    view?: ViewId;
    els?: readonly El[];
    still?: boolean;
    paper?: boolean;
    stamp?: string;
    focus?: string;
  } = {},
): PictureClip {
  const board = o.board ?? d.board;
  const view = o.view ?? 'all';
  const [width, height] = BOARD_SIZE[board];
  const els = o.els ?? shownEls(d, board, view);
  const once = board === 'cutin';
  const filled =
    o.paper ?? (!d.bare && !once && (view === 'all' || view === 'base' || view === 'back'));
  const seconds = d.boards[board].seconds;
  const make = (colors: Colors) =>
    scene(
      { d, colors, bitmaps, stamp: o.stamp ?? '' },
      els,
      width,
      height,
      filled ? colors[0] : null,
      once && !o.still,
      o.focus,
    );
  let day: Scene | null = null;
  let night: Scene | null = null;
  return {
    width,
    height,
    duration: seconds,
    loop: !once,
    frame: () => ({ width, height, items: [] }),
    render(ctx, t) {
      const c = ctx as Ctx;
      const at = o.still ? 0 : t;
      const out = once && !o.still ? Math.min(1, Math.max(0, (seconds - at) / LEAVE)) : 1;
      if (out <= 0) return;
      c.save();
      c.globalAlpha *= out;
      if (flipped(d, at / seconds) && (!o.still || d.flicker === 'always')) {
        night ??= make(swap(d.colors));
        night.render(c, at, seconds);
      } else {
        day ??= make(d.colors);
        day.render(c, at, seconds);
      }
      c.restore();
    },
  };
}
