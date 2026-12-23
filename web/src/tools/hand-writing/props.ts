/** 紙與筆：都是向量圖，只畫一次存成圖 */
import type { Picture, Shape } from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  line,
  linear,
  mix,
  paperGrain,
  path,
  radial,
  rect,
} from '@/core/vector/kit';
import { paperSheet } from '@/core/vector/paper';
import type { NibId, PaperId } from './model';

export function paperPicture(
  paper: PaperId,
  w: number,
  h: number,
  color: string,
  seed: number,
  pitch: number,
  /** 筆記本第一條線的高度 */
  base = 0,
): Picture | null {
  if (paper === 'none') return null;
  const r = createRandom(`hand-${paper}-${seed}`);
  const s = Math.min(w, h);
  const pic = (items: Shape[]): Picture => ({ width: w, height: h, items });
  const dim = (a: number): Shape =>
    rect(0, 0, w, h, {
      fill: radial(
        w / 2,
        h / 2,
        Math.hypot(w, h) / 2,
        [0, '#00000000'],
        [0.55, '#00000000'],
        [1, alpha('#000000', a)],
      ),
    });
  switch (paper) {
    case 'letter':
      return pic(paperSheet(w, h, { color, wear: 14, seed, folds: true }, []));
    case 'old':
      return pic(paperSheet(w, h, { color, wear: 70, seed, folds: true }, []));
    case 'burnt':
      return pic(paperSheet(w, h, { color, wear: 60, seed, burnt: true }, []));
    case 'lined': {
      const ink = mix(color, '#3f78c9', 0.38);
      const rows = Math.ceil(h / pitch);
      return pic([
        rect(0, 0, w, h, { fill: color }),
        ...Array.from({ length: rows }, (_, i) =>
          line(0, (base % pitch) + i * pitch, w, (base % pitch) + i * pitch, {
            stroke: ink,
            width: 1.4,
          }),
        ),
        line(s * 0.09, 0, s * 0.09, h, { stroke: '#e2868e', width: 1.6 }),
        ...paperGrain(w, h, seed, { amount: 0.4 }),
      ]);
    }
    case 'grid': {
      const ink = mix(color, '#c4573f', 0.45);
      const cols = Math.max(1, Math.floor((w - 20) / pitch));
      const rows = Math.max(1, Math.floor((h - 20) / pitch));
      const [x, y] = [(w - cols * pitch) / 2, (h - rows * pitch) / 2];
      return pic([
        rect(0, 0, w, h, { fill: color }),
        ...Array.from({ length: cols + 1 }, (_, i) =>
          line(x + i * pitch, y, x + i * pitch, y + rows * pitch, { stroke: ink, width: 1.2 }),
        ),
        ...Array.from({ length: rows + 1 }, (_, i) =>
          line(x, y + i * pitch, x + cols * pitch, y + i * pitch, { stroke: ink, width: 1.2 }),
        ),
        rect(x - 5, y - 5, cols * pitch + 10, rows * pitch + 10, { stroke: ink, width: 2.4 }),
        ...paperGrain(w, h, seed, { amount: 0.5 }),
      ]);
    }
    case 'board': {
      const frame = Math.max(8, s * 0.035);
      return pic([
        rect(0, 0, w, h, { fill: '#8a6238' }),
        rect(0, 0, w, h, {
          fill: linear(0, 0, 0, h, [0, '#ffffff30'], [0.1, '#ffffff00'], [1, '#00000040']),
        }),
        rect(frame, frame, w - frame * 2, h - frame * 2, { fill: color }),
        /* 擦過的粉筆灰 */
        ...Array.from({ length: 16 }, () => {
          const [x, y] = [r.range(frame, w - frame), r.range(frame, h - frame)];
          const rr = r.range(s * 0.12, s * 0.4);
          return circle(x, y, rr, {
            fill: radial(x, y, rr, [0, '#ffffff14'], [1, '#ffffff00']),
          });
        }),
        ...paperGrain(w, h, seed, { amount: 0.5 }),
        rect(frame, frame, w - frame * 2, h - frame * 2, { stroke: '#00000055', width: 3 }),
      ]);
    }
    case 'wall': {
      const items: Shape[] = [rect(0, 0, w, h, { fill: color })];
      for (let i = 0; i < 26; i++) {
        const [x, y] = [r.range(0, w), r.range(0, h)];
        const rr = r.range(s * 0.08, s * 0.35);
        const dark = r.next() < 0.6;
        items.push(
          circle(x, y, rr, {
            fill: radial(
              x,
              y,
              rr,
              [0, dark ? '#2a241c2e' : '#ffffff20'],
              [1, dark ? '#2a241c00' : '#ffffff00'],
            ),
          }),
        );
      }
      /* 裂縫 */
      for (let i = 0; i < 4; i++) {
        let [x, y] = [r.range(0, w), i % 2 ? 0 : h];
        let a = i % 2 ? Math.PI / 2 : -Math.PI / 2;
        let d = `M${x.toFixed(1)} ${y}`;
        for (let k = 0; k < 9; k++) {
          a += r.range(-0.6, 0.6);
          x += Math.cos(a) * s * 0.05;
          y += Math.sin(a) * s * 0.05;
          d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        items.push(
          path(d, { stroke: '#1d1914', width: 1.8, opacity: 0.55 }),
          path(d, { stroke: '#ffffff', width: 0.8, opacity: 0.2 }),
        );
      }
      /* 水漬從上面流下來 */
      for (let i = 0; i < 7; i++) {
        const x = r.range(0, w);
        const bw = r.range(s * 0.02, s * 0.09);
        const len = h * r.range(0.3, 0.9);
        items.push(
          rect(x, 0, bw, len, { fill: linear(0, 0, 0, len, [0, '#241d1430'], [1, '#241d1400']) }),
        );
      }
      return pic([...items, ...paperGrain(w, h, seed, { amount: 1.6 }), dim(0.5)]);
    }
    case 'glass': {
      const lights = Array.from({ length: 15 }, () => {
        const [x, y] = [r.range(0, w), r.range(h * 0.35, h)];
        const rr = r.range(s * 0.05, s * 0.15);
        const c = r.pick(['#ffb15c', '#ff7e6b', '#ffe3a0', '#8fc7ff', '#ff9d3c']);
        return circle(x, y, rr, {
          fill: radial(x, y, rr, [0, `${c}99`], [0.7, `${c}66`], [1, `${c}00`]),
        });
      });
      return pic([
        rect(0, 0, w, h, {
          fill: linear(
            0,
            0,
            0,
            h,
            [0, mix(color, '#04070d', 0.82)],
            [1, mix(color, '#0a1220', 0.62)],
          ),
        }),
        ...lights,
      ]);
    }
    case 'night':
      return pic([
        rect(0, 0, w, h, { fill: color }),
        rect(0, 0, w, h, {
          fill: radial(w / 2, h * 0.45, Math.hypot(w, h) / 2, [0, '#ffffff16'], [1, '#00000060']),
        }),
        ...paperGrain(w, h, seed, { amount: 0.6 }),
      ]);
  }
}
/** 玻璃上的霧（字把它擦掉） */
export function fogPicture(w: number, h: number, seed: number): Picture {
  const r = createRandom(`fog-${seed}`);
  const s = Math.min(w, h);
  return {
    width: w,
    height: h,
    items: [
      rect(0, 0, w, h, { fill: linear(0, 0, 0, h, [0, '#c3d3dbd8'], [1, '#aebfc9c4']) }),
      ...Array.from({ length: 24 }, () => {
        const [x, y] = [r.range(0, w), r.range(0, h)];
        const rr = r.range(s * 0.1, s * 0.4);
        return circle(x, y, rr, { fill: radial(x, y, rr, [0, '#ffffff1e'], [1, '#ffffff00']) });
      }),
      ...Array.from({ length: Math.round((w * h) / 9000) }, () => {
        const [x, y] = [r.range(0, w), r.range(0, h)];
        const rr = r.range(0.8, 3.2);
        return circle(x, y, rr, { fill: '#ffffff38' });
      }),
    ],
  };
}

/** 筆：筆尖在左下角，往右上斜 */
export const NIB_BOX = 260;
/** 筆尖離左下角多遠（魔杖的光要放得下） */
export const NIB_TIP = 26;
export function nibPicture(nib: NibId, color: string): Picture | null {
  if (nib === 'none') return null;
  /* 先畫直的（筆尖朝下、在原點），再轉 38 度 */
  const up = (items: Shape[]): Picture => ({
    width: NIB_BOX,
    height: NIB_BOX,
    items: [{ type: 'group', rotate: 38, x: NIB_TIP, y: NIB_BOX - NIB_TIP, items }],
  });
  const body = (w: number, a: number, b: number, c: string): Shape =>
    rect(-w / 2, -b, w, b - a, {
      fill: linear(
        -w / 2,
        0,
        w / 2,
        0,
        [0, mix(c, '#ffffff', 0.35)],
        [0.35, c],
        [1, mix(c, '#000000', 0.45)],
      ),
      stroke: '#14101a',
      width: 1.6,
    });
  switch (nib) {
    case 'fountain':
      return up([
        path('M0 0C-3 -14 -8 -24 -7 -38L7 -38C8 -24 3 -14 0 0Z', {
          fill: linear(-8, 0, 8, 0, [0, '#fff3c4'], [0.5, '#dba93a'], [1, '#8d6418']),
          stroke: '#3b2a0c',
          width: 1.4,
        }),
        line(0, -3, 0, -24, { stroke: '#3b2a0c', width: 1.2 }),
        circle(0, -25, 1.9, { fill: '#3b2a0c' }),
        path('M-7 -38L-10 -66L10 -66L7 -38Z', { fill: '#1b1c26', stroke: '#0c0c12', width: 1.4 }),
        body(20, 66, 190, '#232a4a'),
        body(21.5, 118, 126, '#dba93a'),
      ]);
    case 'quill':
      return up([
        path('M0 0C-2 -12 -4 -22 -3 -40L3 -40C3 -22 1 -10 0 0Z', {
          fill: '#4a3a26',
          stroke: '#241a0e',
          width: 1,
        }),
        path(
          'M-2 -40C-30 -70 -34 -120 -14 -176C-8 -194 2 -208 14 -218C22 -186 30 -120 14 -78C10 -62 6 -50 2 -40Z',
          {
            fill: linear(-34, 0, 26, 0, [0, '#ffffff'], [0.5, '#ece6da'], [1, '#b9ae9b']),
            stroke: '#6c6250',
            width: 1.6,
          },
        ),
        path('M0 -40C0 -90 0 -150 12 -212', { stroke: '#8a7d66', width: 2.2 }),
        ...Array.from({ length: 11 }, (_, i) =>
          path(`M${1 + i * 0.6} ${-62 - i * 13}l-20 ${-11}`, {
            stroke: '#a79c87',
            width: 1,
            opacity: 0.8,
          }),
        ),
        ...Array.from({ length: 9 }, (_, i) =>
          path(`M${1 + i * 0.7} ${-66 - i * 14}l15 ${-14}`, {
            stroke: '#a79c87',
            width: 1,
            opacity: 0.8,
          }),
        ),
      ]);
    case 'brush':
      return up([
        path('M0 0C-6 -10 -11 -24 -9 -44L9 -44C11 -24 5 -12 0 0Z', {
          fill: linear(
            0,
            0,
            0,
            -44,
            [0, color],
            [0.55, mix(color, '#d9c9a8', 0.25)],
            [1, '#d9c9a8'],
          ),
          stroke: '#1c140e',
          width: 1.2,
        }),
        body(19, 43, 56, '#2a1a10'),
        body(15, 56, 205, '#a8763e'),
        body(16, 196, 206, '#2a1a10'),
      ]);
    case 'pencil':
      return up([
        path('M0 0L-8.500 -26L8.500 -26Z', { fill: '#e9c794', stroke: '#33240f', width: 1.3 }),
        path('M0 0L-2.600 -8L2.600 -8Z', { fill: '#2c2c30' }),
        body(17, 26, 186, '#e6a823'),
        body(17.5, 178, 192, '#b9bcc4'),
        body(17, 192, 208, '#e58a94'),
      ]);
    case 'chalk':
      return up([
        rect(-8, -74, 16, 74, {
          radius: 4,
          fill: linear(-8, 0, 8, 0, [0, '#ffffff'], [0.5, color], [1, mix(color, '#8f8c82', 0.5)]),
          stroke: '#6d6a62',
          width: 1.4,
        }),
      ]);
    case 'wand':
      return up([
        circle(0, -4, 20, {
          fill: radial(0, -4, 20, [0, '#ffffffee'], [0.35, `${color}99`], [1, `${color}00`]),
        }),
        path('M-2.500 0L2.500 0L5.500 -150L-5.500 -150Z', {
          fill: linear(-5, 0, 5, 0, [0, '#9c6b43'], [0.5, '#5f3a20'], [1, '#2e1a0d']),
          stroke: '#1e1008',
          width: 1.3,
        }),
        body(13, 146, 154, '#dba93a'),
        body(15, 154, 196, '#3c2415'),
        body(13, 194, 202, '#dba93a'),
      ]);
  }
}
