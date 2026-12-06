/**
 * 「碎裂與燃燒」類（2026-12-05）：紙張燃燒、玻璃裂開、玻璃粉碎、牆面龜裂、牆面崩塌。
 * 和到達先後圖、剪影不同，這幾種每一格直接畫出 RGBA（裂痕、火線、碎片、煙有各自的顏色），
 * 畫法在 burn.ts、breakage.ts（裂痕與碎片的形狀在 cracks.ts），這裡只是共同的入口。
 */
import type { Direction8 } from '@/core/transition';
import { BreakScene, type BreakShape } from './breakage';
import { BurnScene, type BurnSpread } from './burn';
import type { PixelSource, Rgb } from './fxlayer';
import type { Mode } from './settings';

export type FxShape = 'burn' | BreakShape;
export const FX_SHAPES: readonly FxShape[] = [
  'burn',
  'glassCrack',
  'glass',
  'wallCrack',
  'wallBreak',
];
export const isFxShape = (shape: string): shape is FxShape =>
  (FX_SHAPES as readonly string[]).includes(shape);

/** 會用到使用者選的圖的形狀（紙張燃燒：代替顏色；玻璃粉碎：碎掉的那一片） */
export const IMAGE_SHAPES: readonly FxShape[] = ['burn', 'glass'];

/**
 * 每種形狀可以用的轉場方式（沒列的四種都可以）。只有一種時介面上不顯示轉場方式：
 * 玻璃裂開、牆面龜裂停在裂開的樣子（只有「蓋上」）；牆面崩塌只有「揭開」（要牆出現就勾倒著播放）；
 * 玻璃粉碎有蓋上（玻璃碎掉、露出顏色）與揭開（顏色碎掉、露出畫面）。
 */
export const FX_MODES: Partial<Record<FxShape, readonly Mode[]>> = {
  glassCrack: ['cover'],
  glass: ['cover', 'reveal'],
  wallCrack: ['cover'],
  wallBreak: ['reveal'],
};

export interface FxParams {
  option: string;
  direction: Direction8;
  center: readonly [number, number];
  count: number;
  /** 0～100：火星與灰（紙張燃燒）、震動（玻璃、牆） */
  strength: number;
  seed: number;
  reverse: boolean;
  softness: number;
  glow: Rgb | null;
  /** 裂痕的顏色（玻璃粉碎） */
  line: Rgb;
  /** 動作時間（秒） */
  duration: number;
  /** 玻璃粉碎：揭開 */
  reveal: boolean;
}

/** 一格：level＝進度（玻璃、牆）；lead／trail＝紙張燃燒的兩條前緣；color＝這一格的顏色（雙色閃換） */
export interface FxFrame {
  level: number;
  lead: number;
  trail: number;
  color: Rgb;
}

export interface FxScene {
  readonly width: number;
  readonly height: number;
  paint(frame: FxFrame, out: Uint8ClampedArray): void;
}

export function buildFxScene(
  shape: FxShape,
  width: number,
  height: number,
  p: FxParams,
  image: PixelSource | null = null,
): FxScene {
  const W = Math.max(1, Math.round(width));
  const H = Math.max(1, Math.round(height));
  if (shape === 'burn') {
    const scene = new BurnScene(
      W,
      H,
      {
        spread: (['direction', 'center', 'spots'].includes(p.option)
          ? p.option
          : 'direction') as BurnSpread,
        direction: p.direction,
        center: p.center,
        seed: p.seed,
        reverse: p.reverse,
        softness: p.softness,
        sparks: p.strength,
        glow: p.glow,
        duration: p.duration,
      },
      image,
    );
    return {
      width: W,
      height: H,
      paint: (f, out) => scene.paint({ lead: f.lead, trail: f.trail, color: f.color }, out),
    };
  }
  const scene = new BreakScene(
    shape,
    W,
    H,
    {
      option: p.option,
      center: p.center,
      count: p.count,
      shake: p.strength,
      seed: p.seed,
      reverse: p.reverse,
      softness: p.softness,
      reveal: p.reveal,
      line: p.line,
      glow: p.glow,
    },
    shape === 'glass' ? image : null,
  );
  return {
    width: W,
    height: H,
    paint: (f, out) => scene.paint({ level: f.level, color: f.color }, out),
  };
}
