/** 八種建築的外觀（正面，1200×800；全部自己畫） */
import type { Shape } from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  linear,
  mix,
  num,
  type Pt,
  path,
  polygon,
  type Random,
  radial,
  rect,
  smooth,
} from '@/core/vector/kit';

export const BUILDINGS = [
  'walkup',
  'tower',
  'townhouse',
  'shophouse',
  'rooftop',
  'bungalow',
  'cabin',
  'mansion',
] as const;
export type Building = (typeof BUILDINGS)[number];
export const BUILDING_LABEL: Record<Building, string> = {
  walkup: '老公寓',
  tower: '電梯大樓',
  townhouse: '透天厝',
  shophouse: '老街屋',
  rooftop: '頂樓加蓋',
  bungalow: '平房',
  cabin: '山中小屋',
  mansion: '洋館',
};
export const LIGHTS = ['day', 'dusk', 'night', 'rain'] as const;
export type Light = (typeof LIGHTS)[number];
export interface BuildingSpec {
  building: Building;
  light: Light;
  wall: string;
  seed: number;
  /** 某一扇窗裡站著一個人 */
  figure: boolean;
}
export const W = 1200;
export const H = 800;
const GROUND = 690;

const SKY: Record<Light, readonly [string, string]> = {
  day: ['#7fb6de', '#e4f1f6'],
  dusk: ['#5b5a8c', '#f3b283'],
  night: ['#0d1428', '#2b3a5a'],
  rain: ['#7b858d', '#b9c1c4'],
};
/** 建築上面疊一層光 */
const TINT: Record<Light, readonly [string, number]> = {
  day: ['#ffffff', 0],
  dusk: ['#5a3a5e', 0.3],
  night: ['#0a1024', 0.62],
  rain: ['#4c565e', 0.28],
};
interface Kit {
  r: Random;
  light: Light;
  wall: string;
  out: Shape[];
  /** 亮著的窗，畫在光的上面 */
  glow: Shape[];
  /** 全部的窗（挑一扇站人） */
  panes: { x: number; y: number; w: number; h: number }[];
}
const dark = (c: string, t: number) => mix(c, '#1b1a22', t);
const pale = (c: string, t: number) => mix(c, '#ffffff', t);

function win(
  k: Kit,
  x: number,
  y: number,
  w: number,
  h: number,
  o: { frame?: string; bars?: 'cross' | 'slide' | 'none'; lit?: boolean } = {},
) {
  const frame = o.frame ?? '#f2f0ea';
  const lit = o.lit ?? k.r.next() < 0.35;
  k.panes.push({ x, y, w, h });
  const glass = linear(x, y, x + w, y + h, [0, '#a9c8d6'], [0.5, '#6c8fa3'], [1, '#8fb0bf']);
  k.out.push(
    rect(x - 5, y - 5, w + 10, h + 10, { fill: frame }),
    rect(x, y, w, h, { fill: glass }),
    path(
      `M${num(x + w * 0.1)} ${num(y + h)}L${num(x + w * 0.45)} ${y}h${num(w * 0.16)}L${num(x + w * 0.26)} ${num(y + h)}Z`,
      { fill: '#ffffff', opacity: 0.22 },
    ),
  );
  const bars =
    o.bars === 'none'
      ? ''
      : o.bars === 'cross'
        ? `M${num(x + w / 2)} ${y}v${num(h)}M${x} ${num(y + h * 0.42)}h${num(w)}`
        : `M${num(x + w / 2)} ${y}v${num(h)}`;
  if (bars) k.out.push(path(bars, { stroke: frame, width: 4 }));
  if (lit && (k.light === 'night' || k.light === 'dusk')) {
    k.glow.push(
      rect(x, y, w, h, { fill: '#ffd98a' }),
      rect(x, y, w * 0.24, h, { fill: '#e8a95b', opacity: 0.8 }),
      rect(x + w * 0.76, y, w * 0.24, h, { fill: '#e8a95b', opacity: 0.8 }),
    );
    if (bars) k.glow.push(path(bars, { stroke: '#8a6a3c', width: 4 }));
  }
}
/** 鐵窗 */
function grille(k: Kit, x: number, y: number, w: number, h: number) {
  let d = '';
  for (let i = 0; i <= 7; i++) d += `M${num(x + (w * i) / 7)} ${y}v${h}`;
  k.out.push(
    path(`${d}M${x} ${y}h${w}M${x} ${y + h}h${w}M${x} ${y + h / 2}h${w}`, {
      stroke: '#e7e9e8',
      width: 3,
    }),
  );
}
function aircon(k: Kit, x: number, y: number) {
  k.out.push(
    rect(x, y, 46, 32, { fill: '#e8e6df', stroke: '#9b978c', width: 2, radius: 3 }),
    circle(x + 17, y + 16, 11, { fill: '#c8c5bb', stroke: '#8c887d', width: 2 }),
    path(`M${x + 34} ${y + 6}v20M${x + 39} ${y + 6}v20`, { stroke: '#9b978c', width: 2 }),
  );
}
function doorway(k: Kit, x: number, y: number, w: number, h: number, c: string) {
  k.out.push(
    rect(x - 7, y - 7, w + 14, h + 7, { fill: '#d8d3c7' }),
    rect(x, y, w, h, { fill: c }),
    rect(x + w * 0.14, y + h * 0.1, w * 0.72, h * 0.34, { fill: dark(c, 0.25) }),
    rect(x + w * 0.14, y + h * 0.54, w * 0.72, h * 0.34, { fill: dark(c, 0.25) }),
    circle(x + w * 0.88, y + h * 0.52, 4, { fill: '#e2c46f' }),
  );
}
function bush(k: Kit, x: number, y: number, s: number) {
  const pts: Pt[] = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const q = s * k.r.range(0.82, 1.12);
    return [x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q * 0.75] as const;
  });
  k.out.push(
    path(smooth(pts, true), { fill: '#4d7350' }),
    path(
      smooth(
        pts.map(([a, b]) => [x + (a - x) * 0.7 - s * 0.14, y + (b - y) * 0.6 - s * 0.16] as const),
        true,
      ),
      { fill: '#6d9465', opacity: 0.8 },
    ),
  );
}
function tree(k: Kit, x: number, h: number) {
  k.out.push(
    path(`M${x - 9} ${GROUND + 8}L${x - 5} ${GROUND - h}h10L${x + 9} ${GROUND + 8}Z`, {
      fill: '#5d4632',
    }),
  );
  for (const [dx, dy, s] of [
    [0, 0, 62],
    [-42, 34, 48],
    [44, 30, 50],
  ] as const)
    bush(k, x + dx, GROUND - h + dy, s);
}
function bricks(x: number, y: number, w: number, h: number, bw: number, bh: number): string {
  let d = '';
  for (let j = 0; j * bh < h; j++) {
    d += `M${x} ${num(y + j * bh)}h${num(w)}`;
    for (let i = j % 2 ? 0.5 : 0; i * bw < w; i++)
      if (i) d += `M${num(x + i * bw)} ${num(y + j * bh)}v${num(Math.min(bh, h - j * bh))}`;
  }
  return d;
}
function pot(k: Kit, x: number, y: number) {
  k.out.push(path(`M${x - 13} ${y - 22}h26l-4 22h-18Z`, { fill: '#b26a45' }));
  bush(k, x, y - 34, 15);
}
/** 晾著的衣服 */
function laundry(k: Kit, x: number, y: number, w: number) {
  k.out.push(path(`M${x} ${y}h${w}`, { stroke: '#77736b', width: 2 }));
  const colors = ['#d9e4ea', '#c96f5b', '#5e7fa0', '#efe0a8', '#8fa98a'];
  for (let i = 0; i < w / 34; i++) {
    const cx = x + 10 + i * 34;
    k.out.push(path(`M${cx} ${y}h20l5 9-6 3v24h-18v-24l-6-3Z`, { fill: colors[k.r.int(0, 4)]! }));
  }
}

const DRAW: Record<Building, (k: Kit) => void> = {
  walkup(k) {
    const [x, y, w] = [250, 150, 700];
    k.out.push(
      rect(x, y, w, GROUND - y, { fill: k.wall }),
      path(bricks(x, y, w, GROUND - y, 24, 15), {
        stroke: dark(k.wall, 0.3),
        width: 1,
        opacity: 0.35,
      }),
      rect(x - 14, y - 22, w + 28, 26, { fill: dark(k.wall, 0.3) }),
      /* 水塔 */
      rect(330, 70, 70, 60, { fill: '#c3cbd0', radius: 8 }),
      path('M334 130v-6M396 130v-6M330 86h70M330 104h70', { stroke: '#8a949a', width: 3 }),
      rect(760, 84, 110, 46, { fill: dark(k.wall, 0.15) }),
      /* 樓梯間 */
      rect(560, y, 80, GROUND - y, { fill: dark(k.wall, 0.14) }),
    );
    for (let f = 0; f < 4; f++) {
      const fy = y + 30 + f * 130;
      win(k, 578, fy + 14, 44, 44, { bars: 'cross' });
      if (f === 3) continue;
      for (const bx of [280, 680]) {
        win(k, bx + 14, fy, 212, 70);
        if (k.r.next() < 0.7) grille(k, bx + 4, fy - 8, 232, 86);
        else if (k.r.next() < 0.6) laundry(k, bx + 14, fy + 6, 200);
        k.out.push(rect(bx, fy + 78, 240, 14, { fill: pale(k.wall, 0.3) }));
        if (k.r.next() < 0.6) aircon(k, bx + 180, fy + 60);
      }
    }
    /* 一樓：鐵捲門 */
    for (const bx of [280, 680]) {
      k.out.push(rect(bx, 560, 240, 130, { fill: '#a9b0b3' }));
      let d = '';
      for (let i = 1; i < 11; i++) d += `M${bx} ${560 + i * 12}h240`;
      k.out.push(
        path(d, { stroke: '#7d8588', width: 2 }),
        rect(bx, 540, 240, 22, { fill: '#7d8588' }),
      );
    }
    doorway(k, 572, 590, 56, 100, '#7b3b33');
    pot(k, 540, 690);
    pot(k, 662, 690);
  },
  tower(k) {
    const [x, y, w] = [390, 40, 420];
    k.out.push(
      rect(x, y, w, GROUND - y, { fill: k.wall }),
      rect(x + w - 90, y, 90, GROUND - y, { fill: dark(k.wall, 0.12) }),
      rect(x - 8, y - 14, w + 16, 16, { fill: dark(k.wall, 0.35) }),
      rect(560, 6, 90, 24, { fill: dark(k.wall, 0.25) }),
    );
    for (let f = 0; f < 11; f++) {
      const fy = y + 18 + f * 51;
      for (let c = 0; c < 3; c++) {
        win(k, x + 24 + c * 104, fy, 78, 30);
        k.out.push(
          rect(x + 16 + c * 104, fy + 22, 94, 16, { fill: '#cfdde3', opacity: 0.85 }),
          path(`M${x + 16 + c * 104} ${fy + 22}h94`, { stroke: '#8f9a9f', width: 3 }),
        );
      }
      win(k, x + 356, fy, 34, 26, { bars: 'none' });
    }
    k.out.push(
      rect(x - 30, 610, w + 60, 80, { fill: '#584f49' }),
      rect(x - 44, 598, w + 88, 16, { fill: '#8a7d70' }),
      rect(545, 622, 110, 68, { fill: '#9fc0cc' }),
      path('M600 622v68', { stroke: '#e7ddcc', width: 4 }),
    );
    for (const lx of [440, 500, 690, 750]) k.glow.push(circle(lx, 640, 7, { fill: '#ffe2a4' }));
    tree(k, 300, 150);
    tree(k, 910, 170);
  },
  townhouse(k) {
    for (let i = 0; i < 3; i++) {
      const x = 240 + i * 240;
      const c = i === 1 ? k.wall : mix(k.wall, i ? '#c8b7a0' : '#a7b2ba', 0.5);
      k.out.push(
        rect(x, 190, 240, GROUND - 190, { fill: c }),
        path(`M${x} 190v500M${x + 240} 190v500`, { stroke: dark(c, 0.3), width: 3 }),
        rect(x + 20, 150, 200, 44, { fill: dark(c, 0.08) }),
        path(`M${x + 20} 150h200`, { stroke: dark(c, 0.4), width: 8 }),
        rect(x - 2, 186, 244, 10, { fill: dark(c, 0.35) }),
      );
      for (let f = 0; f < 2; f++) {
        const fy = 220 + f * 160;
        win(k, x + 36, fy, 168, 78);
        k.out.push(
          rect(x + 16, fy + 88, 208, 44, { fill: '#e6e2d7' }),
          path(
            Array.from({ length: 12 }, (_, n) => `M${x + 24 + n * 17.5} ${fy + 90}v40`).join(''),
            { stroke: '#a8a294', width: 4 },
          ),
          path(`M${x + 12} ${fy + 88}h216`, { stroke: '#7e786b', width: 6 }),
        );
        if (k.r.next() < 0.5) pot(k, x + 50 + k.r.int(0, 130), fy + 88);
      }
      k.out.push(rect(x + 14, 540, 212, 150, { fill: '#d9d4c8' }));
      doorway(k, x + 26, 566, 66, 124, ['#8a4a2f', '#3f5b52', '#5a3a2a'][i]!);
      win(k, x + 116, 580, 94, 62, { bars: 'slide' });
      k.out.push(rect(x + 6, 528, 228, 14, { fill: dark(c, 0.3) }));
    }
  },
  shophouse(k) {
    const [x, w] = [330, 540];
    k.out.push(
      rect(x, 210, w, GROUND - 210, { fill: k.wall }),
      path(bricks(x, 210, w, 250, 34, 16), { stroke: dark(k.wall, 0.4), width: 1.2, opacity: 0.5 }),
      /* 女兒牆 */
      path(`M${x - 12} 214V150h120q20 0 30-26 60-60 132-60t132 60q10 26 30 26h120v64Z`, {
        fill: pale(k.wall, 0.4),
        stroke: dark(k.wall, 0.4),
        width: 4,
      }),
      circle(600, 148, 36, { fill: pale(k.wall, 0.65), stroke: dark(k.wall, 0.4), width: 5 }),
      path(
        smooth(
          [
            [600, 124],
            [612, 144],
            [600, 172],
            [588, 144],
          ],
          true,
        ),
        { fill: '#a33f34' },
      ),
      path('M576 148h48', { stroke: '#a33f34', width: 5 }),
      rect(x - 16, 206, w + 32, 16, { fill: dark(k.wall, 0.35) }),
      rect(x - 16, 456, w + 32, 18, { fill: dark(k.wall, 0.35) }),
    );
    for (let i = 0; i < 3; i++) {
      const wx = x + 40 + i * 170;
      k.out.push(path(`M${wx - 14} 270q74-54 148 0v0h-148Z`, { fill: pale(k.wall, 0.5) }));
      win(k, wx, 274, 120, 140, { frame: '#5a4231', bars: 'cross' });
      k.out.push(rect(wx - 16, 420, 152, 14, { fill: pale(k.wall, 0.5) }));
    }
    /* 騎樓 */
    k.out.push(rect(x, 474, w, 216, { fill: '#3b332d' }));
    doorway(k, 550, 540, 100, 150, '#6b3a26');
    win(k, 390, 550, 120, 90, { frame: '#5a4231', bars: 'cross' });
    win(k, 690, 550, 120, 90, { frame: '#5a4231', bars: 'cross' });
    for (const px of [x, x + 170, x + 340, x + w - 30])
      k.out.push(
        rect(px, 474, 30, 216, { fill: pale(k.wall, 0.15) }),
        rect(px - 6, 474, 42, 14, { fill: pale(k.wall, 0.45) }),
        rect(px - 6, 672, 42, 18, { fill: dark(k.wall, 0.2) }),
      );
    k.out.push(rect(500, 486, 200, 36, { fill: '#59321f', stroke: '#c9a45c', width: 4 }));
    for (const lx of [470, 730]) {
      k.out.push(path(`M${lx} 474v20`, { stroke: '#241d18', width: 3 }));
      (k.light === 'night' || k.light === 'dusk' ? k.glow : k.out).push(
        path(
          smooth(
            [
              [lx, 492],
              [lx + 20, 512],
              [lx, 536],
              [lx - 20, 512],
            ],
            true,
          ),
          { fill: '#d2523b' },
        ),
      );
    }
  },
  rooftop(k) {
    k.out.push(
      rect(180, 430, 840, 260, { fill: k.wall }),
      path(bricks(180, 430, 840, 260, 30, 18), {
        stroke: dark(k.wall, 0.3),
        width: 1,
        opacity: 0.35,
      }),
      rect(160, 404, 880, 30, { fill: dark(k.wall, 0.3) }),
    );
    for (let i = 0; i < 5; i++) {
      win(k, 220 + i * 160, 490, 116, 74);
      if (k.r.next() < 0.6) grille(k, 212 + i * 160, 482, 132, 90);
      if (k.r.next() < 0.5) aircon(k, 290 + i * 160, 588);
    }
    /* 鐵皮屋 */
    k.out.push(
      rect(400, 230, 400, 176, { fill: '#8fb0a5' }),
      path(Array.from({ length: 26 }, (_, i) => `M${408 + i * 15.6} 236v168`).join(''), {
        stroke: '#6d8d83',
        width: 3,
      }),
      path('M366 236L420 184H790L834 236Z', { fill: '#b5533f' }),
      path(
        Array.from(
          { length: 24 },
          (_, i) => `M${426 + i * 15.6} 188l${num((i - 11) * 1.9)} 46`,
        ).join(''),
        { stroke: '#8d3e2f', width: 3 },
      ),
    );
    doorway(k, 440, 286, 62, 120, '#4d6b74');
    win(k, 550, 290, 190, 66);
    /* 屋頂的雜物 */
    k.out.push(
      rect(230, 286, 90, 80, { fill: '#c3cbd0', radius: 10 }),
      path('M236 366v40M314 366v40M230 306h90M230 330h90', { stroke: '#8a949a', width: 4 }),
      path('M900 404V250M868 270h64M876 290h48M884 310h32', { stroke: '#6c6a66', width: 4 }),
      path('M180 404v-34h170M850 404v-34h190', { stroke: '#8d8a83', width: 5 }),
    );
    laundry(k, 826, 340, 150);
    pot(k, 370, 404);
    pot(k, 530, 404);
  },
  bungalow(k) {
    k.out.push(
      rect(230, 420, 740, 270, { fill: k.wall }),
      rect(230, 610, 740, 80, { fill: '#8d6a52' }),
      path('M170 430L330 270H870L1030 430Z', { fill: '#4b5157' }),
      path(
        Array.from(
          { length: 7 },
          (_, j) => `M${num(190 + j * 22)} ${num(410 - j * 22)}H${num(1010 - j * 22)}`,
        ).join(''),
        { stroke: '#33383d', width: 5 },
      ),
      path('M320 270h560', { stroke: '#2b2f33', width: 16, cap: 'round' }),
      rect(160, 424, 880, 14, { fill: '#33383d' }),
    );
    /* 木格子拉門 */
    k.out.push(rect(520, 470, 160, 220, { fill: '#6b4a32' }));
    for (const dx of [528, 604]) {
      win(k, dx, 480, 68, 150, { frame: '#6b4a32', bars: 'none' });
      k.out.push(
        path(Array.from({ length: 4 }, (_, i) => `M${dx + 14 + i * 14} 480v150`).join(''), {
          stroke: '#6b4a32',
          width: 4,
        }),
        path(`M${dx} 530h68M${dx} 580h68`, { stroke: '#6b4a32', width: 4 }),
      );
    }
    k.out.push(path('M490 470L520 440H680L710 470Z', { fill: '#3c4247' }));
    win(k, 280, 480, 190, 100, { frame: '#6b4a32', bars: 'cross' });
    win(k, 730, 480, 190, 100, { frame: '#6b4a32', bars: 'cross' });
    bush(k, 300, 680, 40);
    bush(k, 390, 686, 34);
    bush(k, 850, 682, 42);
    tree(k, 110, 260);
    k.out.push(
      rect(980, 560, 200, 130, { fill: '#a5a096' }),
      path(bricks(980, 560, 200, 130, 50, 26), { stroke: '#7e796f', width: 2 }),
      rect(972, 548, 216, 14, { fill: '#7e796f' }),
    );
  },
  cabin(k) {
    /* 後面的樹 */
    for (let i = 0; i < 13; i++) {
      const tx = 20 + i * 98 + k.r.signed() * 20;
      const th = k.r.range(260, 430);
      const d = Array.from({ length: 4 }, (_, j) => {
        const ty = GROUND - th + (j * th) / 5;
        const s = 34 + j * 20;
        return `M${num(tx)} ${num(ty)}L${num(tx + s)} ${num(ty + th / 2.4)}H${num(tx - s)}Z`;
      }).join('');
      k.out.push(path(d, { fill: mix('#2f4a3b', '#5b7a63', k.r.next() * 0.6) }));
    }
    k.out.push(
      polygonShape(
        [
          [320, 690],
          [320, 440],
          [600, 210],
          [880, 440],
          [880, 690],
        ],
        k.wall,
      ),
      path(Array.from({ length: 11 }, (_, i) => `M320 ${450 + i * 22}h560`).join(''), {
        stroke: dark(k.wall, 0.35),
        width: 4,
      }),
      path('M270 480L600 200L930 480', { stroke: dark(k.wall, 0.6), width: 34, join: 'miter' }),
      rect(760, 230, 56, 120, { fill: '#8b7b70' }),
      path(bricks(760, 230, 56, 120, 20, 14), { stroke: '#64574e', width: 1.5 }),
      rect(752, 220, 72, 14, { fill: '#64574e' }),
      path('M788 214C780 180 812 172 800 140C792 116 826 104 818 80', {
        stroke: '#e9ecee',
        width: 16,
        opacity: 0.4,
        cap: 'round',
      }),
    );
    win(k, 552, 330, 96, 80, { frame: '#4a3425', bars: 'cross' });
    win(k, 380, 510, 110, 90, { frame: '#4a3425', bars: 'cross' });
    win(k, 710, 510, 110, 90, { frame: '#4a3425', bars: 'cross' });
    doorway(k, 558, 530, 84, 160, '#5c3b26');
    k.out.push(
      rect(300, 672, 600, 22, { fill: '#6b5140' }),
      path('M520 694h160l18 22H502Z', { fill: '#7d6250' }),
    );
    /* 柴堆 */
    for (let i = 0; i < 9; i++)
      k.out.push(
        circle(928 + (i % 5) * 26 + (i > 4 ? 13 : 0), 678 - (i > 4 ? 24 : 0), 13, {
          fill: '#c49a6c',
          stroke: '#6b4a32',
          width: 3,
        }),
      );
  },
  mansion(k) {
    const roof = '#3d4456';
    k.out.push(
      rect(230, 330, 740, 360, { fill: k.wall }),
      path('M200 336L280 220H920L1000 336Z', { fill: roof }),
      path(
        Array.from(
          { length: 6 },
          (_, j) => `M${200 + j * 13} ${330 - j * 19}H${1000 - j * 13}`,
        ).join(''),
        { stroke: dark(roof, 0.4), width: 3 },
      ),
      /* 塔 */
      rect(230, 220, 150, 470, { fill: pale(k.wall, 0.12) }),
      path('M210 226L305 60L400 226Z', { fill: roof }),
      path('M305 60V28', { stroke: '#2b2f3a', width: 5 }),
      circle(305, 26, 6, { fill: '#c9a45c' }),
      /* 中央山牆 */
      rect(510, 280, 180, 410, { fill: pale(k.wall, 0.12) }),
      path('M490 286L600 170L710 286Z', { fill: roof }),
      circle(600, 244, 22, { fill: '#8fb0bf', stroke: '#efe9dc', width: 6 }),
      rect(230, 500, 740, 12, { fill: pale(k.wall, 0.45) }),
      rect(840, 150, 44, 90, { fill: '#85564a' }),
      rect(832, 142, 60, 12, { fill: '#5d3a31' }),
    );
    const arch = (x: number, y: number, w: number, h: number) => {
      k.out.push(
        path(`M${x - 9} ${y + 6}q${w / 2 + 9} -44 ${w + 18} 0Z`, { fill: pale(k.wall, 0.55) }),
      );
      win(k, x, y, w, h, { bars: 'cross' });
      k.out.push(rect(x - 10, y + h + 5, w + 20, 9, { fill: pale(k.wall, 0.55) }));
    };
    arch(272, 270, 66, 100);
    arch(272, 420, 66, 60);
    arch(272, 546, 66, 100);
    arch(422, 370, 56, 96);
    arch(422, 546, 56, 100);
    for (const wx of [564, 742, 850]) arch(wx, 370, 72, 96);
    for (const wx of [742, 850]) arch(wx, 546, 72, 100);
    doorway(k, 558, 560, 84, 130, '#53312a');
    k.out.push(
      path('M530 556q70-60 140 0Z', { fill: roof }),
      rect(534, 552, 12, 138, { fill: '#efe9dc' }),
      rect(654, 552, 12, 138, { fill: '#efe9dc' }),
      rect(520, 684, 160, 10, { fill: '#c9c2b2' }),
      /* 鐵欄杆 */
      path(
        `${Array.from({ length: 50 }, (_, i) => {
          const fx = i * 25 + 6;
          return fx > 480 && fx < 720 ? '' : `M${fx} 760v-76l5-10 5 10v76`;
        }).join('')}M0 700h480M0 748h480M720 700h480M720 748h480`,
        { stroke: '#24262c', width: 4 },
      ),
    );
    bush(k, 420, 684, 34);
    bush(k, 780, 684, 40);
    bush(k, 890, 688, 34);
  },
};
const polygonShape = (pts: readonly Pt[], fill: string): Shape => path(polygon(pts), { fill });

export function buildingShapes(s: BuildingSpec): Shape[] {
  const k: Kit = {
    r: createRandom(`house-${s.building}-${s.seed}`),
    light: s.light,
    wall: s.wall,
    out: [],
    glow: [],
    panes: [],
  };
  const sky = SKY[s.light];
  const out: Shape[] = [
    rect(0, 0, W, H, { fill: linear(0, 0, 0, GROUND, [0, sky[0]], [1, sky[1]]) }),
  ];
  const r = createRandom(`sky-${s.seed}`);
  if (s.light === 'night') {
    let d = '';
    for (let i = 0; i < 60; i++) d += `M${num(r.range(0, W))} ${num(r.range(0, 420))}h2v2h-2z`;
    out.push(
      path(d, { fill: '#ffffff', opacity: 0.7 }),
      circle(1040, 120, 36, { fill: '#f6edcf' }),
    );
  } else
    for (let i = 0; i < (s.light === 'rain' ? 6 : 3); i++) {
      const [cx, cy, cw] = [r.range(0, W), r.range(50, 240), r.range(90, 190)];
      out.push(
        path(
          smooth(
            [
              [cx - cw, cy],
              [cx - cw * 0.5, cy - 30],
              [cx, cy - 48],
              [cx + cw * 0.5, cy - 26],
              [cx + cw, cy],
              [cx, cy + 14],
            ],
            true,
          ),
          {
            fill: s.light === 'rain' ? '#8d979d' : '#ffffff',
            opacity: s.light === 'dusk' ? 0.35 : 0.7,
          },
        ),
      );
    }
  /* 遠處的房子 */
  let far = `M0 ${GROUND}`;
  for (let x = 0; x < W; ) {
    const [w, h] = [r.range(50, 120), r.range(60, 210)];
    far += `V${num(GROUND - h)}h${num(w)}`;
    x += w;
  }
  if (s.building !== 'cabin')
    out.push(path(`${far}V${GROUND}Z`, { fill: mix(sky[1], '#46505e', 0.35), opacity: 0.8 }));
  const wild = s.building === 'cabin' || s.building === 'mansion';
  k.out.push();
  const ground: Shape[] = [
    rect(0, GROUND - 4, W, H - GROUND + 4, { fill: wild ? '#7c8a62' : '#8b8a86' }),
    ...(wild
      ? [path('M560 690L470 800H730L640 690Z', { fill: '#b5a98e' })]
      : [
          rect(0, GROUND - 4, W, 26, { fill: '#b9b5ab' }),
          path('M0 712H1200', { stroke: '#77746c', width: 3 }),
          path('M20 764H1200', { stroke: '#e8e3d4', width: 6, dash: [60, 44] }),
        ]),
  ];
  DRAW[s.building](k);
  out.push(...ground, ...k.out);
  const [tint, a] = TINT[s.light];
  if (a) out.push(rect(0, 0, W, H, { fill: tint, opacity: a * 0.82 }));
  out.push(...k.glow);
  if (k.glow.length && s.light === 'night')
    out.push(
      rect(0, 0, W, H, {
        fill: radial(600, 520, 620, [0, alpha('#ffcf7a', 0.12)], [1, alpha('#ffcf7a', 0)]),
      }),
    );
  if (s.figure && k.panes.length) {
    const big = k.panes.filter((p) => p.h >= 60 && p.w >= 50);
    const p = (big.length ? big : k.panes)[r.int(0, (big.length ? big : k.panes).length - 1)]!;
    const [cx, base] = [p.x + p.w * 0.68, p.y + p.h];
    const u = Math.min(p.h, 110) / 100;
    out.push({
      type: 'group',
      clip: `M${p.x} ${p.y}h${p.w}v${p.h}h${-p.w}Z`,
      items: [
        rect(p.x, p.y, p.w, p.h, {
          fill: s.light === 'day' || s.light === 'rain' ? '#46525a' : '#b98b4a',
          opacity: 0.8,
        }),
        circle(cx, base - 62 * u, 13 * u, { fill: '#0d0c10' }),
        path(
          `M${num(cx - 23 * u)} ${num(base)}C${num(cx - 24 * u)} ${num(base - 40 * u)} ${num(cx - 12 * u)} ${num(base - 50 * u)} ${num(cx)} ${num(base - 50 * u)}S${num(cx + 24 * u)} ${num(base - 40 * u)} ${num(cx + 23 * u)} ${num(base)}Z`,
          { fill: '#0d0c10' },
        ),
      ],
    });
  }
  if (s.light === 'rain') {
    let d = '';
    for (let i = 0; i < 260; i++) d += `M${num(r.range(0, W))} ${num(r.range(0, H))}l-7 26`;
    out.push(path(d, { stroke: '#e6edf0', width: 1.6, opacity: 0.5 }));
  }
  return out;
}
