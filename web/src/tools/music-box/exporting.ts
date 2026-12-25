/** 輸出：整首的影片、循環動圖、圖片、給玩家的網頁、分享連結。 */
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { encodeShareHash, readShareHash, shareTooLong, shareUrl } from '@/core/share';
import { asRecord } from '@/core/storage';
import type { PictureClip } from '@/ui/PictureMotion';
import { pinsOf } from './build';
import { type SparkKit, sparkKit } from './fx';
import {
  type AspectId,
  aspectOf,
  leadOf,
  type MusicBoxDoc,
  normalize,
  planSet,
  WIND_SECONDS,
} from './model';
import { HIGH, LOW, TICKS } from './music';
import { planOf } from './offline';
import { planKit } from './plan';
import { mountBox, type PlayerConfig, type PlayerLibs, playerCss } from './player';
import { momentAt, paintMoment } from './scene';
import { MOOD } from './skies';
import { type BoxKit, boxKit } from './sound';
import { BoxStage, type Extras, type Pose } from './stage';
import { S } from './strings';

export const LID_FONT = 'LXGW WenKai TC';

/** 圖片與影片的原始大小（1 倍） */
export function sizeOf(a: AspectId): { width: number; height: number } {
  const k = aspectOf(a);
  const [w, h] = k >= 1 ? [Math.min(1280, 960 * k), 0] : [Math.max(720, 960 * k), 0];
  const width = 2 * Math.round(w / 2);
  return { width, height: h || 2 * Math.round(width / k / 2) };
}

/** 匯出用的畫面：和預覽分開，用完就收 */
export async function withStage<T>(
  d: MusicBoxDoc,
  ex: Extras,
  run: (stage: BoxStage) => Promise<T>,
): Promise<T> {
  const stage = new BoxStage();
  try {
    stage.update(d, ex);
    return await run(stage);
  } finally {
    stage.dispose();
  }
}
/** 一段動畫：照畫布實際的倍率畫，放大也清楚 */
export function clipOf(d: MusicBoxDoc, stage: BoxStage): PictureClip {
  const { width, height } = sizeOf(d.aspect);
  const plan = planOf(d);
  const loop = d.end === 'loop';
  return {
    width,
    height,
    duration: plan.total,
    loop,
    heavy: true,
    frame: () => ({ width, height, items: [] }),
    render(ctx, t) {
      const g = ctx as CanvasRenderingContext2D;
      const k = g.getTransform().a;
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      paintMoment(
        g,
        stage,
        d,
        Math.round(width * k),
        Math.round(height * k),
        momentAt(d, plan, t),
        {
          t,
          span: loop ? plan.total : 0,
        },
      );
      g.restore();
    },
  };
}
/** 循環動圖：只取幾小節，頭尾接得起來 */
export function loopDoc(d: MusicBoxDoc, fromBar: number, bars: number): MusicBoxDoc {
  const all = Math.ceil(d.beats / d.bar);
  const from = Math.min(Math.max(0, fromBar), Math.max(0, all - 1)) * d.bar;
  const beats = Math.min(bars * d.bar, d.beats - from);
  return {
    ...d,
    beats,
    end: 'loop',
    notes: d.notes
      .filter((n) => n.t >= from * TICKS && n.t < (from + beats) * TICKS)
      .map((n) => ({ t: n.t - from * TICKS, p: n.p })),
  };
}

/* ---------- 給玩家的網頁 ---------- */

export const libs: PlayerLibs = { box: boxKit, plan: planKit, fx: sparkKit };
/** 滾筒的針四分之一圈就重複一次，轉四分之一圈就接得起來 */
const SECTORS = 4;
const FRAMES = 60;
const LIDS = 12;

export async function bakePlayer(
  d: MusicBoxDoc,
  ex: Extras,
  onProgress: (ratio: number) => void = () => undefined,
  signal?: AbortSignal,
): Promise<PlayerConfig> {
  const k = aspectOf(d.aspect);
  const w = 2 * Math.round((k >= 1 ? Math.min(1120, 840 * k) : Math.max(640, 840 * k)) / 2);
  const h = 2 * Math.round(w / k / 2);
  /* 前四分之一首的針，重複排四次 */
  const some = pinsOf(d.notes, d.beats, d.comb).filter((p) => p.turn < 1 / SECTORS);
  const pins = Array.from({ length: SECTORS }, (_, i) =>
    some.map((p) => ({ x: p.x, turn: p.turn + i / SECTORS })),
  ).flat();
  const stage = new BoxStage();
  try {
    stage.update(d, ex, pins);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    if (!g) throw new Error('這個瀏覽器沒辦法建立畫布。');
    const none = new Map<number, number>();
    const spinAt = (f: number): NonNullable<Pose['spin']> => ({
      drum: (f * Math.PI * 2) / SECTORS,
      fan: f * Math.PI * 2.5,
      spring: f * Math.PI * 0.5,
      figure: f * Math.PI * 2,
      /* 手搖把要轉整圈才接得起來；鑰匙兩邊對稱，半圈就好 */
      handle: d.handle === 'crank' ? f * Math.PI * 2 : -f * Math.PI,
    });
    const shot = (pose: Omit<Pose, 'ages' | 'beat'>, cut?: PlayerConfig['cut']): string => {
      g.clearRect(0, 0, w, h);
      if (d.back === 'clear') {
        /* 網頁沒有透明的後面：鋪深色 */
        g.fillStyle = '#14151d';
        g.fillRect(0, 0, w, h);
      }
      stage.paint(g, w, h, { beat: 0, ages: none, ...pose });
      if (!cut) return url(canvas, 0.86);
      const c = document.createElement('canvas');
      c.width = cut.w;
      c.height = cut.h;
      c.getContext('2d')!.drawImage(canvas, -cut.x, -cut.y);
      return url(c, 0.8);
    };
    const total = LIDS + FRAMES + 9;
    let done = 0;
    const rest = async () => {
      done++;
      onProgress(done / total);
      await new Promise((r) => setTimeout(r));
      if (signal?.aborted) throw new DOMException('已取消', 'AbortError');
    };
    const wound = d.wind && d.play.mode === 'auto' && d.end !== 'loop';
    const lids: string[] = [];
    for (let i = 0; i < LIDS; i++) {
      const f = i / (LIDS - 1);
      lids.push(shot({ lid: f, key: wound ? (f - 1) * Math.PI * 2 : 0, spin: spinAt(0) }));
      await rest();
    }
    /* 哪裡會動：小小地畫幾格，和第一格比 */
    const small = { w: Math.round(w / 4), h: Math.round(h / 4) };
    const look = (f: number) => {
      g.clearRect(0, 0, w, h);
      stage.paint(g, small.w, small.h, {
        beat: 0,
        lid: 1,
        key: 0,
        ages: none,
        spin: spinAt(f),
      });
      return g.getImageData(0, 0, small.w, small.h).data;
    };
    const base = look(0);
    let [x0, y0, x1, y1] = [small.w, small.h, 0, 0];
    await rest();
    for (let i = 1; i < 9; i++) {
      const now = look(i / 9 + 0.013);
      for (let y = 0; y < small.h; y++)
        for (let x = 0; x < small.w; x++) {
          const j = (y * small.w + x) * 4;
          const far =
            Math.abs(now[j]! - base[j]!) +
            Math.abs(now[j + 1]! - base[j + 1]!) +
            Math.abs(now[j + 2]! - base[j + 2]!);
          if (far > 14) {
            x0 = Math.min(x0, x);
            x1 = Math.max(x1, x);
            y0 = Math.min(y0, y);
            y1 = Math.max(y1, y);
          }
        }
      if (i < 9) await rest();
    }
    const cut =
      x1 >= x0
        ? {
            x: Math.max(0, x0 * 4 - 12),
            y: Math.max(0, y0 * 4 - 12),
            w: 0,
            h: 0,
          }
        : { x: 0, y: 0, w: 8, h: 8 };
    if (x1 >= x0) {
      cut.w = Math.min(w, x1 * 4 + 16) - cut.x;
      cut.h = Math.min(h, y1 * 4 + 16) - cut.y;
    }
    const cycle: string[] = [];
    for (let i = 0; i < FRAMES; i++) {
      cycle.push(shot({ lid: 1, key: 0, spin: spinAt(i / FRAMES) }, cut));
      await rest();
    }
    const round = (v: number) => Math.round(v * 1e4) / 1e4;
    const set = planSet(d);
    return {
      title: d.title.trim(),
      intro: d.play.intro.trim(),
      done: d.play.done.trim(),
      mode: d.play.mode,
      w,
      h,
      lids,
      cut,
      cycle,
      per: 8,
      tips: [...stage.tips(w, h)].map(([p, v]) => [
        p,
        round(v[0]),
        round(v[1]),
        round(v[2]),
        round(v[3]),
      ]),
      notes: d.notes.flatMap((n) => [n.t, n.p]),
      beats: d.beats,
      bar: d.bar,
      bpm: d.bpm,
      end: d.end,
      laps: d.laps,
      stopAt: d.stopAt,
      wind: d.wind,
      lead: d.end === 'loop' ? (d.wind ? WIND_SECONDS : 1.2) : leadOf(d),
      tail: set.tail,
      sound: d.sound,
      star: d.star,
      starColor: d.starColor,
      air: MOOD[d.back].air,
      range: [LOW, HIGH],
      labels: { ...S.player },
    };
  } finally {
    stage.dispose();
  }
}
/** WebP 不能存時瀏覽器會給 PNG，太大；改用 JPEG */
let webp: boolean | null = null;
function url(c: HTMLCanvasElement, quality: number): string {
  webp ??= document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp');
  return c.toDataURL(webp ? 'image/webp' : 'image/jpeg', quality);
}
export async function buildHtml(d: MusicBoxDoc, ex: Extras): Promise<InteractiveHtml> {
  return mountedHtml({
    name: S.name,
    prefix: 'mb',
    title: d.title.trim() || S.name,
    page: 'html,body{margin:0;height:100%;background:#0c0d14}',
    css: playerCss,
    mount: mountBox,
    config: await bakePlayer(d, ex),
    libs: libs as never,
  });
}
export const htmlFileName = (d: MusicBoxDoc): string => interactiveFileName(S.name, d.title);
export const mountInPage = (root: HTMLElement, config: PlayerConfig) =>
  mountBox(root, config, {
    box: boxKit as () => BoxKit,
    plan: planKit,
    fx: sparkKit as () => SparkKit,
  });
export { playerCss };

/* ---------- 分享連結：曲子與樣子放在網址的 # 後面 ---------- */

export const SHARE_MAX = 8000;
const SHARE = { version: 1 } as const;
/** 連結帶不走自己的圖 */
export function shareOf(d: MusicBoxDoc): { url: string; tooLong: boolean; images: boolean } {
  const images = (d.lid === 'own' && !!d.lidImage) || (d.figure === 'own' && !!d.figureImage);
  const { strip: _strip, print: _print, notes, lidImage: _l, figureImage: _f, ...rest } = d;
  const data = {
    ...rest,
    lid: d.lid === 'own' ? 'velvet' : d.lid,
    figure: d.figure === 'own' ? 'none' : d.figure,
    notes: notes.flatMap((n) => [n.t, n.p]),
  };
  return {
    url: shareUrl(data, SHARE),
    tooLong: shareTooLong(encodeShareHash(data, SHARE), SHARE_MAX),
    images,
  };
}
export function readShared(hash: string): MusicBoxDoc | 'none' | 'broken' {
  if (!/^#s=/.test(hash)) return 'none';
  const raw = readShareHash(hash, { ...SHARE, maxLength: SHARE_MAX + 200, maxBytes: 64 * 1024 });
  if (raw === null) return 'broken';
  const d = normalize({ ...asRecord(raw), lidImage: null, figureImage: null });
  return d.notes.length ? d : 'broken';
}
