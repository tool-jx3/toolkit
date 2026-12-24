/** 每個表情的五張圖、一段動畫：編輯器、影片、匯出的網頁共用 */
import type { PcmAudio } from '@/core/audio';
import { makeCanvas } from '@/core/image';
import { drawPicture, type Picture, type Shape } from '@/core/vector';
import type { PictureClip } from '@/ui/PictureMotion';
import { type TalkPose, talkRules } from './core';
import {
  type DrawnMouth,
  type Face,
  hasPicture,
  lookOf,
  motionOf,
  PICS,
  type PicKey,
  STAGE_SIZE,
  type TalkDoc,
} from './model';
import { type Gape, mouthShapes } from './mouth';
import { paintTalk } from './player';
import { samplePics } from './sample';

export type Pic = ImageBitmap | HTMLCanvasElement;
export type Bitmaps = ReadonlyMap<string, ImageBitmap>;

/** 蓋住原本嘴巴的膚色、畫上去的嘴（座標是圖的 px） */
export function mouthOn(m: DrawnMouth, gape: Gape, width: number, height: number): Shape[] {
  if (!m.on || (gape === 0 && !m.shut)) return [];
  const at = { x: (width * m.x) / 100, y: (height * m.y) / 100, rotate: m.turn };
  const k = (width * m.size) / 100 / 90;
  const r = 0.5 * m.patch;
  return [
    ...(m.patch
      ? [
          {
            type: 'group' as const,
            ...at,
            scale: k,
            stretch: 0.62,
            items: [
              {
                type: 'circle' as const,
                x: 0,
                y: 0,
                r,
                fill: {
                  kind: 'radial' as const,
                  x: 0,
                  y: 0,
                  r,
                  stops: [
                    [0, m.skin],
                    [0.72, m.skin],
                    [1, `${m.skin}00`],
                  ] as [number, string][],
                },
              },
            ],
          },
        ]
      : []),
    { type: 'group', ...at, scale: k, items: mouthShapes(m.kind, gape, m) },
  ];
}
const drawn = (pic: Pic, m: DrawnMouth, gape: Gape): HTMLCanvasElement => {
  const c = makeCanvas(pic.width, pic.height) as HTMLCanvasElement;
  drawPicture(c.getContext('2d')!, {
    width: pic.width,
    height: pic.height,
    items: [
      { type: 'image', source: pic, x: 0, y: 0, w: pic.width, h: pic.height },
      ...mouthOn(m, gape, pic.width, pic.height),
    ],
  });
  return c;
};
/** 五張圖；沒有的是 null（播放時用最接近的那一張） */
export function facePics(who: number, f: Face, bitmaps: Bitmaps): (Pic | null)[] {
  if (!hasPicture(f)) return samplePics(who, f.sample);
  const at = (k: PicKey): Pic | null => {
    const id = f.pics[k]?.id;
    return (id && bitmaps.get(id)) || null;
  };
  const list = PICS.map(at);
  const base = list[0] ?? list[2] ?? null;
  if (!f.mouth.on || !base) return list;
  /* 有放圖的格子用放的圖，沒有的才畫 */
  return [
    f.mouth.shut ? drawn(base, f.mouth, 0) : base,
    list[1] ?? drawn(base, f.mouth, 1),
    f.pics.closed && list[2] ? list[2] : drawn(base, f.mouth, 2),
    list[3] ?? null,
    list[4] ?? (list[3] ? drawn(list[3], f.mouth, 2) : null),
  ];
}
/** 有沒有半開的圖（全部的表情都沒有就不用半開） */
export const hasHalf = (all: readonly (Pic | null)[][]): boolean => all.some((p) => !!p[1]);

/* ---------- 一段動畫 ---------- */
/** 每 1／60 秒的振幅 */
export function envelope(pcm: PcmAudio, from: number, seconds: number): Float32Array {
  const n = Math.max(1, Math.round(seconds * 60));
  const out = new Float32Array(n);
  const size = pcm.sampleRate / 60;
  for (let i = 0; i < n; i++) {
    const a = Math.floor((from + i / 60) * pcm.sampleRate);
    let sum = 0;
    let count = 0;
    /* 前後多看一點，低音才不會忽大忽小 */
    for (let j = Math.max(0, Math.floor(a - size)); j < a + size * 2; j++)
      for (const ch of pcm.channels) {
        const v = ch[j];
        if (v === undefined) continue;
        sum += v * v;
        count++;
      }
    out[i] = count ? Math.sqrt(sum / count) : 0;
  }
  return out;
}
/** 沒有放聲音時的示範：說兩句、停一下，最後一個字比較大聲（頭尾安靜，接得起來） */
export const DEMO_SECONDS = 4;
export function demoVoice(): Float32Array {
  const out = new Float32Array(DEMO_SECONDS * 60);
  const words: [from: number, to: number, amp: number][] = [
    [0.4, 0.58, 0.12],
    [0.64, 0.8, 0.07],
    [0.86, 1.08, 0.14],
    [1.12, 1.4, 0.1],
    [1.95, 2.12, 0.1],
    [2.18, 2.36, 0.13],
    [2.44, 2.86, 0.42],
  ];
  for (const [from, to, amp] of words)
    for (let i = Math.round(from * 60); i < to * 60; i++)
      out[i] = amp * Math.sqrt(Math.max(0, Math.sin(((i / 60 - from) / (to - from)) * Math.PI)));
  return out;
}
export interface Take {
  /** 每 1／60 秒的振幅 */
  amps: Float32Array;
  seconds: number;
  /** 放聲音檔時前後接不起來 */
  loop: boolean;
}
export const demoTake = (): Take => ({ amps: demoVoice(), seconds: DEMO_SECONDS, loop: true });

/** 照聲音先算好每一格的姿勢，畫哪一格都一樣快 */
export function talkClip(
  d: TalkDoc,
  all: readonly (Pic | null)[][],
  faceIndex: number,
  take: Take,
  back?: string,
): PictureClip {
  const [width, height] = STAGE_SIZE[d.stage];
  const rules = talkRules(motionOf(d, hasHalf(all)));
  const s = rules.start(7);
  const poses: TalkPose[] = [];
  for (const amp of take.amps) {
    rules.step(s, amp, 1 / 60);
    poses.push(rules.pose(s));
  }
  const look = lookOf(d);
  const loud = d.faces.findIndex((f) => f.id === d.loudFace);
  const empty: Picture = { width, height, items: [] };
  return {
    width,
    height,
    duration: take.seconds,
    loop: take.loop,
    frame: () => empty,
    render(ctx, t) {
      const p = poses[Math.max(0, Math.min(poses.length - 1, Math.floor(t * 60 + 1e-6)))]!;
      if (!back) {
        paintTalk(ctx, width, height, all[p.loud && loud >= 0 ? loud : faceIndex] ?? [], p, look);
        return;
      }
      /* 變暗只蓋在角色上，所以先畫在透明的一層 */
      const k = Math.hypot(ctx.getTransform().a, ctx.getTransform().b);
      const c = makeCanvas(Math.round(width * k), Math.round(height * k)) as HTMLCanvasElement;
      const g = c.getContext('2d')!;
      g.scale(k, k);
      paintTalk(g, width, height, all[p.loud && loud >= 0 ? loud : faceIndex] ?? [], p, look);
      ctx.fillStyle = back;
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(c, 0, 0, width, height);
    },
  };
}
