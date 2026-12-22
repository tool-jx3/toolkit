/** 白天、黃昏、晚上的光：環境光的顏色與方向，燈多亮。 */
import { unlit } from '../lamps';
import type { Doc, Time } from '../model';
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
    from: 'rgb(248,186,140)',
    mid: 'rgb(178,136,132)',
    to: 'rgb(110,98,126)',
    shadow: 0.4,
    dx: 1.5,
    dy: 0.7,
    lamp: 0.86,
  },
  night: {
    from: 'rgb(82,88,120)',
    mid: 'rgb(58,64,94)',
    to: 'rgb(36,41,66)',
    shadow: 0.34,
    dx: 0.5,
    dy: 1,
    lamp: 1,
  },
};

/**
 * 沒有燈的晚上：招牌自己不亮、也沒有上照的燈，靠巷口的路燈照過來（左上暖、右下是夜色），店名還讀得出來。
 * 有燈的招牌用原來的晚上，對比才夠。
 */
const ALLEY: Hour = {
  from: 'rgb(202,183,159)',
  mid: 'rgb(149,143,150)',
  to: 'rgb(100,105,130)',
  shadow: 0.42,
  dx: 1.2,
  dy: 1,
  lamp: 1,
};

export const hourOf = (d: Doc): Hour => (d.time === 'night' && unlit(d) ? ALLEY : HOURS[d.time]);

/** 把環境光塗滿 area */
export function fillAmbient(ctx: Ctx, area: Box, h: Hour): void {
  ctx.fillStyle = linear(ctx, area.x, area.y, area.x + area.w * 0.85, area.y + area.h, [
    [0, h.from],
    [0.5, h.mid],
    [1, h.to],
  ]);
  ctx.fillRect(area.x - 2, area.y - 2, area.w + 4, area.h + 4);
}

/** 天色（側掛招牌的背景；直接看到的顏色） */
export const SKY: Record<Time, readonly [string, string, string]> = {
  day: ['#8fb3c6', '#bccdca', '#dcd9c6'],
  dusk: ['#4b4a78', '#b8707a', '#f0a765'],
  night: ['#0b1022', '#141b36', '#2b3050'],
};
