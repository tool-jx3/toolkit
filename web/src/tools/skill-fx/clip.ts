/** 特效 → 會動的圖（預覽與匯出共用）、縮圖、聲音 */
import type { PcmAudio } from '@/core/audio';
import { type Camera, checkPattern, FRONT, paintSpell, type Vec3, viewOf } from '@/core/spellfx';
import type { PictureClip } from '@/ui/PictureMotion';
import { aimFor, beatAt, castView, powerOf, rangeOf, shotActs, shotLength, spanOf } from './cast';
import { codeOf, type FxLayer, type FxSpell } from './catalog';
import { cameraAt, type SkillDoc, tinted } from './model';
import type { Marks } from './rules';
import { loadBank } from './sound/bank';
import { RATE } from './sound/clips';
import { mixSpell } from './sound/mix';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Pics = ReadonlyMap<string, ImageBitmap>;
const NO_FRAME = { width: 1, height: 1, items: [] };
/** 一次最多畫多大（像素）：匯出時先畫大再縮小，邊緣才順 */
const MAX_DRAWN = 6_000_000;

/** 自己寫的算式還有錯時先不畫那一層（正在打字，或檔案裡的內容壞了） */
const safeCode = (l: { motion: string; pattern: string; code: string }): string | null => {
  const code = codeOf(l);
  if (code === null || l.pattern !== 'own') return code;
  return checkPattern(code, l.motion === 'rock' ? 'rock' : 'surface') ? null : code;
};

export interface Paint {
  spell: FxSpell;
  pics?: Pics;
  only?: number | null;
  fade?: number;
  /** 匯出：畫大一點再縮小、煙的格子細一點 */
  fine?: boolean;
}
export function paintInto(
  ctx: Ctx,
  p: Paint,
  time: number,
  width: number,
  height: number,
  shot: (
    w: number,
    h: number,
  ) => Pick<Parameters<typeof paintSpell>[5], 'cast' | 'gain'> & {
    view: Parameters<typeof paintSpell>[2];
  },
): void {
  const scale = ctx.getTransform().a;
  let [w, h] = [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
  const k = p.fine ? Math.max(1, Math.min(2, Math.sqrt(MAX_DRAWN / (w * h)))) : 1;
  w = Math.round(w * k);
  h = Math.round(h * k);
  const used = p.spell.layers.filter((l) => l.pattern === 'pic' && l.image);
  const pics = used.map((l) => p.pics?.get(l.image!.id)).filter((b): b is ImageBitmap => !!b);
  const picOf = (l: { id: number }) => {
    const id = used.find((u) => u.id === l.id)?.image?.id;
    const bitmap = id ? p.pics?.get(id) : null;
    return bitmap ? pics.indexOf(bitmap) : -1;
  };
  const { view, ...rest } = shot(w, h);
  const canvas = paintSpell(p.spell, time, view, w, h, {
    ...rest,
    code: safeCode,
    pic: picOf,
    pics,
    only: p.only ?? null,
    fade: p.fade,
    fog: p.fine ? 64 : 40,
  });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, width, height);
}
export const isCast = (d: SkillDoc): d is SkillDoc & { marks: Marks } =>
  d.play === 'cast' && !!d.marks && !!rangeOf(d.spell, d.marks);
export function clipOf(
  d: SkillDoc,
  { pics, only = null, fine = false }: Pick<Paint, 'pics' | 'only' | 'fine'> = {},
): PictureClip {
  const spell = tinted(d.spell, d.hue);
  const base: Paint = { spell, pics, only, fade: d.fade, fine };
  const size = { width: d.width, height: d.height, frame: () => NO_FRAME };
  const range = isCast(d) ? rangeOf(d.spell, d.marks) : null;
  if (range && d.marks) {
    const { marks, cast } = d;
    const duration = shotLength(marks, cast) / d.speed;
    const aim: Vec3 = cast.aim ?? aimFor(range, cast.outcome);
    return {
      ...size,
      duration,
      loop: false,
      render: (ctx, t) => {
        const beat = beatAt(range, marks, cast, Math.min(t, duration) * d.speed);
        paintInto(ctx, base, beat.time, d.width, d.height, (w, h) => {
          const cam = cameraAt(d.camera, Math.min(1, t / duration));
          const c = castView(spell, range, cam, aim, beat, cast.outcome, w, h);
          return { view: c.view, cast: { from: c.from }, gain: beat.glow };
        });
      },
    };
  }
  const duration = spell.duration / d.speed;
  return {
    ...size,
    duration,
    loop: d.loop,
    render: (ctx, t) =>
      paintInto(ctx, base, t * d.speed, d.width, d.height, (w, h) => ({
        view: viewOf(cameraAt(d.camera, Math.min(1, t / duration)), spell, w, h),
      })),
  };
}
/** 首尾要接得起來時，繞圈要是整數圈、不能慢慢移動 */
export const seams = (d: SkillDoc) =>
  d.loop && !isCast(d) && (!!d.camera.to || !Number.isInteger(d.camera.spin));

export const THUMB = { width: 192, height: 108 };
export const THUMB_BACK = '#0b0e1c';
/** 縮圖：深色底 */
export function paintThumb(
  ctx: CanvasRenderingContext2D,
  spell: FxSpell,
  time: number,
  o: { cam?: Camera; only?: number; zoom?: number; pics?: Pics } = {},
): void {
  const { width: w, height: h } = ctx.canvas;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = THUMB_BACK;
  ctx.fillRect(0, 0, w, h);
  const cam = { ...(o.cam ?? FRONT), zoom: o.zoom ?? 1.25 };
  paintInto(ctx, { spell, only: o.only, pics: o.pics, fade: 0 }, time, w, h, (vw, vh) => ({
    view: viewOf(cam, spell, vw, vh),
  }));
}

/* ---------- 聲音 ---------- */
/** 整份變快變慢（聲音不變調，只是接得比較緊） */
function paced(d: SkillDoc): { spell: FxSpell; marks: Marks | null } {
  const k = 1 / d.speed;
  if (k === 1) return d;
  const layers = d.spell.layers.map(
    (l): FxLayer => ({ ...l, life: l.life * k, delay: l.delay * k, linger: l.linger * k }),
  );
  return {
    spell: { ...d.spell, duration: d.spell.duration * k, layers },
    marks: (d.marks?.map(([a, b]) => [a * k, b * k]) as Marks | undefined) ?? null,
  };
}
/** 會影響聲音的設定；一樣就不用重算 */
export const soundKey = (d: SkillDoc): string =>
  JSON.stringify([d.spell, d.marks, d.speed, d.mix, d.play, d.cast, d.camera.yaw]);
/** 整條時間軸的聲音 */
export async function wholeSound(d: SkillDoc, solo: number | null = null): Promise<PcmAudio> {
  const bank = await loadBank();
  const { spell, marks } = paced(d);
  return mixSpell(bank, spell, marks, d.mix, { yaw: d.camera.yaw, solo });
}
const at = (t: number) => Math.round(t * RATE);
/** 試放的聲音：把每一段剪下來接好，蓄力的那段一直重複 */
export function castSound(d: SkillDoc & { marks: Marks }, whole: PcmAudio): PcmAudio {
  const range = rangeOf(d.spell, d.marks)!;
  const { cast, speed } = d;
  const { volume } = powerOf(range, cast.hold);
  const size = at(shotLength(d.marks, cast) / speed);
  const soft = 480;
  let done = 0;
  const cuts = shotActs(cast).map((act) => {
    const [a, b] = spanOf(d.marks, act).map((t) => at(t / speed)) as [number, number];
    const from = done;
    done += act === 'charge' ? at(cast.hold / speed) : b - a;
    return { act, a, long: b - a, from, to: Math.min(size, done) };
  });
  const channels = whole.channels.map((src) => {
    const out = new Float32Array(size);
    for (const { act, a, long, from, to } of cuts)
      for (let i = from; i < to; i++) {
        const u = i - from;
        const k = Math.min(1, u / soft, (to - i) / soft);
        /* 蓄力越久越大聲，放出去之後照最後的力道 */
        const v = act === 'charge' ? powerOf(range, (u / RATE) * speed).volume : volume;
        out[i] = src[a + (u % long)]! * k * v;
      }
    return out;
  });
  return { sampleRate: whole.sampleRate, channels };
}
export async function soundOf(d: SkillDoc): Promise<PcmAudio> {
  const whole = await wholeSound(d);
  return isCast(d) ? castSound(d, whole) : whole;
}
