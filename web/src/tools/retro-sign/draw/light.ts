/** 白天、黃昏、晚上的光：環境光的顏色與方向，燈多亮。 */
import type { Time } from '../model';
import { type Box, type Ctx, linear } from './kit';

export interface Hour {
  /** 環境光（左上 → 右下） */
  from: string;
  mid: string;
  to: string;
  /** 影子的濃度與位移（離牆 1 單位時往哪裡移幾單位） */
  shadow: number;
  dx: number;
  dy: number;
  /** 燈的亮度（白天不開燈） */
  lamp: number;
}

export const HOURS: Record<Time, Hour> = {
  day: {
    from: 'rgb(255,253,247)',
    mid: 'rgb(246,243,236)',
    to: 'rgb(214,213,212)',
    shadow: 0.52,
    dx: 0.9,
    dy: 1.35,
    lamp: 0,
  },
  dusk: {
    from: 'rgb(236,170,126)',
    mid: 'rgb(150,116,122)',
    to: 'rgb(88,80,112)',
    shadow: 0.4,
    dx: 1.5,
    dy: 0.7,
    lamp: 0.86,
  },
  night: {
    from: 'rgb(58,64,92)',
    mid: 'rgb(42,47,72)',
    to: 'rgb(26,30,50)',
    shadow: 0.34,
    dx: 0.5,
    dy: 1,
    lamp: 1,
  },
};

/** 把環境光塗滿 area */
export function fillAmbient(ctx: Ctx, area: Box, time: Time): void {
  const h = HOURS[time];
  ctx.fillStyle = linear(
    ctx,
    area.x,
    area.y,
    area.x + area.w * 0.85,
    area.y + area.h,
    [
      [0, h.from],
      [0.5, h.mid],
      [1, h.to],
    ],
  );
  ctx.fillRect(area.x - 2, area.y - 2, area.w + 4, area.h + 4);
}

/** 天色（側掛招牌的背景；乘上環境光之後才是看到的顏色，所以晚上的先調亮） */
export const SKY: Record<Time, readonly [string, string, string]> = {
  day: ['#9dbccb', '#c6d3ce', '#e6e2cf'],
  dusk: ['#6d6a9c', '#e0a08c', '#ffd49a'],
  night: ['#4a5688', '#5f6c9c', '#8d8fae'],
};
