/** 牆：底下的面，和蓋在噴漆上面的凹凸（磚縫、門的凹槽、裂縫會透過漆） */
import type { Shape } from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  line,
  linear,
  mix,
  paperGrain,
  path,
  type Random,
  radial,
  rect,
} from '@/core/vector/kit';
import type { WallId } from './model';

export interface WallArt {
  under: Shape[];
  over: Shape[];
}
function crack(r: Random, w: number, h: number, s: number): string {
  let [x, y] = [r.range(0, w), r.range(0, h)];
  let a = r.range(0, Math.PI * 2);
  let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
  for (let k = r.int(5, 12); k > 0; k--) {
    a += r.range(-0.7, 0.7);
    x += Math.cos(a) * s * 0.035;
    y += Math.sin(a) * s * 0.035;
    d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}
export function wallArt(
  id: WallId,
  w: number,
  h: number,
  color: string,
  wear: number,
  seed: number,
): WallArt {
  const r = createRandom(`wall-${id}-${seed}`);
  const s = Math.min(w, h);
  const under: Shape[] = [rect(0, 0, w, h, { fill: color })];
  const over: Shape[] = [];
  const stain = (n: number, dark = '#1d1712') => {
    for (let i = 0; i < n; i++) {
      const [x, y, rr] = [r.range(0, w), r.range(0, h), r.range(s * 0.1, s * 0.5)];
      const c = r.next() < 0.65 ? dark : '#ffffff';
      under.push(
        circle(x, y, rr, { fill: radial(x, y, rr, [0, alpha(c, 0.16)], [1, alpha(c, 0)]) }),
      );
    }
  };
  switch (id) {
    case 'brick': {
      const bh = 40;
      const bw = 96;
      under[0] = rect(0, 0, w, h, { fill: mix(color, '#c9bdb0', 0.42) });
      let joints = '';
      for (let y = 0, row = 0; y < h; y += bh, row++) {
        joints += `M0 ${y}H${w}`;
        for (let x = row % 2 ? -bw / 2 : 0; x < w; x += bw) {
          const t = r.next();
          under.push(
            rect(x + 2, y + 2, bw - 4, bh - 4, {
              radius: 2,
              fill: mix(color, t < 0.5 ? '#2a120c' : '#e0a98c', Math.abs(t - 0.5) * 0.5),
            }),
          );
          joints += `M${x} ${y}V${y + bh}`;
          if (r.next() < 0.5)
            over.push(
              rect(x + 2, y + 2, bw - 4, 3, { fill: '#ffffff', opacity: r.range(0.03, 0.12) }),
            );
        }
      }
      over.push(path(joints, { stroke: '#1b0f0a', width: 3.4, opacity: 0.34 }));
      stain(8);
      break;
    }
    case 'concrete': {
      stain(26);
      const pw = 420;
      for (let x = pw / 2; x < w; x += pw) {
        over.push(
          line(x, 0, x, h, { stroke: '#22201e', width: 3, opacity: 0.4 }),
          line(x + 3, 0, x + 3, h, { stroke: '#ffffff', width: 1.5, opacity: 0.22 }),
        );
        for (const y of [h * 0.2, h * 0.8])
          for (const dx of [70, pw - 70])
            over.push(
              circle(x + dx, y, 11, { fill: '#2b2927', opacity: 0.5 }),
              circle(x + dx, y + 2, 9, { fill: '#000000', opacity: 0.28 }),
            );
      }
      over.push(line(0, h * 0.5, w, h * 0.5, { stroke: '#22201e', width: 2.5, opacity: 0.35 }));
      break;
    }
    case 'shutter': {
      const step = 38;
      for (let y = 0; y < h; y += step)
        over.push(
          rect(0, y, w, step, {
            fill: linear(
              0,
              y,
              0,
              y + step,
              [0, '#ffffff42'],
              [0.28, '#ffffff10'],
              [0.62, '#00000014'],
              [0.9, '#0000005e'],
              [1, '#00000088'],
            ),
          }),
        );
      for (const x of [0, w - 26])
        over.push(
          rect(x, 0, 26, h, {
            fill: linear(x, 0, x + 26, 0, [0, '#30353a'], [0.5, '#6b7378'], [1, '#23272b']),
          }),
        );
      over.push(
        rect(w / 2 - 90, h - 54, 180, 26, {
          radius: 5,
          fill: '#2b3034',
          stroke: '#111315',
          width: 2,
        }),
        circle(w / 2, h - 41, 6, { fill: '#c9b26a' }),
      );
      stain(8, '#4a2a14');
      break;
    }
    case 'train': {
      under.push(
        rect(0, 0, w, h, {
          fill: linear(0, 0, 0, h, [0, '#ffffff55'], [0.3, '#ffffff00'], [1, '#00000040']),
        }),
        rect(0, h * 0.8, w, h * 0.07, { fill: '#2a63b5' }),
        rect(0, h * 0.89, w, h * 0.02, { fill: '#e2b13a' }),
      );
      /* 上排的窗與車門：噴漆會蓋過去一點 */
      const n = Math.max(2, Math.round(w / 400));
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * (w / n) - 130;
        over.push(
          rect(x, h * 0.05, 260, h * 0.17, {
            radius: 16,
            fill: linear(0, h * 0.05, 0, h * 0.22, [0, '#1a222b'], [1, '#3d4c5a']),
            stroke: '#5f676d',
            width: 7,
          }),
          path(`M${x + 30} ${h * 0.2}L${x + 110} ${h * 0.07}h36L${x + 66} ${h * 0.2}Z`, {
            fill: '#ffffff',
            opacity: 0.1,
          }),
        );
      }
      for (let y = h * 0.28; y < h * 0.8; y += h * 0.075)
        over.push(
          line(0, y, w, y, { stroke: '#000000', width: 2.5, opacity: 0.2 }),
          line(0, y + 3, w, y + 3, { stroke: '#ffffff', width: 2, opacity: 0.28 }),
        );
      for (let x = 60; x < w; x += 120)
        for (const y of [h * 0.255, h * 0.785])
          over.push(circle(x, y, 4, { fill: '#4a5157', opacity: 0.7 }));
      break;
    }
    case 'wood': {
      const n = Math.max(4, Math.round(w / 170));
      const bw = w / n;
      for (let i = 0; i < n; i++) {
        const x = i * bw;
        under.push(
          rect(x, 0, bw, h, {
            fill: mix(color, r.next() < 0.5 ? '#1d120a' : '#d0a77b', r.range(0.03, 0.22)),
          }),
        );
        for (let k = 0; k < 9; k++) {
          const px = x + r.range(8, bw - 8);
          const amp = r.range(-10, 10);
          over.push(
            path(
              `M${px.toFixed(1)} 0C${(px + amp).toFixed(1)} ${h * 0.3} ${(px - amp).toFixed(1)} ${h * 0.7} ${px.toFixed(1)} ${h}`,
              {
                stroke: '#1d1008',
                width: r.range(0.8, 2.4),
                opacity: r.range(0.12, 0.35),
              },
            ),
          );
        }
        over.push(
          rect(x - 2.5, 0, 5, h, { fill: '#0d0704', opacity: 0.8 }),
          circle(x + bw * 0.5, 30, 5, { fill: '#2b2521', opacity: 0.8 }),
          circle(x + bw * 0.5, h - 30, 5, { fill: '#2b2521', opacity: 0.8 }),
        );
      }
      break;
    }
    case 'tile': {
      const t = 74;
      let joints = '';
      for (let y = 0; y < h; y += t)
        for (let x = 0; x < w; x += t) {
          under.push(
            rect(x + 2, y + 2, t - 4, t - 4, {
              radius: 4,
              fill: mix(color, r.next() < 0.5 ? '#6d7a78' : '#ffffff', r.range(0, 0.13)),
            }),
          );
          over.push(
            path(`M${x + 8} ${y + t * 0.5}V${y + 8}H${x + t * 0.6}`, {
              stroke: '#ffffff',
              width: 3,
              opacity: 0.28,
              cap: 'round',
            }),
          );
        }
      for (let x = 0; x < w; x += t) joints += `M${x} 0V${h}`;
      for (let y = 0; y < h; y += t) joints += `M0 ${y}H${w}`;
      over.push(path(joints, { stroke: '#4d5552', width: 4, opacity: 0.55 }));
      break;
    }
    case 'plaster':
      stain(30, '#4a3010');
      for (let i = 0; i < 5; i++) {
        /* 灰泥掉了，露出底下的磚 */
        const [x, y] = [r.range(0, w), r.next() < 0.5 ? r.range(0, h * 0.2) : r.range(h * 0.8, h)];
        const pts = Array.from({ length: 14 }, (_, k) => {
          const a = (k / 14) * Math.PI * 2;
          const rr = s * r.range(0.05, 0.12);
          return `${(x + Math.cos(a) * rr * 1.5).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`;
        });
        const shape = `M${pts.join('L')}Z`;
        const bricks: Shape[] = [
          rect(x - s * 0.2, y - s * 0.14, s * 0.4, s * 0.28, { fill: '#6d5a4a' }),
        ];
        for (let by = -4; by < 4; by++)
          for (let bx = -3; bx < 3; bx++)
            bricks.push(
              rect(x + bx * 62 + (by % 2 ? 31 : 0), y + by * 26, 58, 22, {
                fill: mix('#8a4a3a', '#2a120c', r.range(0, 0.4)),
              }),
            );
        over.push(
          { type: 'group', clip: shape, items: bricks },
          path(shape, { stroke: '#00000055', width: 5 }),
        );
      }
      break;
  }
  const k = wear / 100;
  if (id !== 'shutter' && id !== 'train' && id !== 'wood')
    for (let i = 0; i < Math.round(k * 16); i++) {
      const d = crack(r, w, h, s);
      over.push(
        path(d, { stroke: '#120d0a', width: r.range(1.2, 3), opacity: 0.6 }),
        path(d, { stroke: '#ffffff', width: 0.9, opacity: 0.16 }),
      );
    }
  /* 從上面流下來的水漬 */
  for (let i = 0; i < Math.round(k * 22); i++) {
    const [x, bw, len] = [r.range(0, w), r.range(8, 60), h * r.range(0.2, 1)];
    over.push(
      rect(x, 0, bw, len, {
        fill: linear(0, 0, 0, len, [0, alpha('#1c140c', 0.22 * k + 0.05)], [1, '#1c140c00']),
      }),
    );
  }
  over.push(...paperGrain(w, h, seed, { amount: 1 + k }));
  /* 牆腳比較髒 */
  over.push(
    rect(0, h * 0.8, w, h * 0.2, {
      fill: linear(0, h * 0.8, 0, h, [0, '#0d090600'], [1, alpha('#0d0906', 0.35 + k * 0.2)]),
    }),
  );
  return { under, over };
}
export function lightShapes(
  light: 'day' | 'lamp' | 'night' | 'torch',
  w: number,
  h: number,
): Shape[] {
  const far = Math.hypot(w, h);
  switch (light) {
    case 'day':
      return [
        rect(0, 0, w, h, {
          fill: linear(0, 0, w, h, [0, '#fff6dd26'], [0.5, '#ffffff00'], [1, '#0a0a1a40']),
        }),
      ];
    case 'lamp':
      return [
        rect(0, 0, w, h, {
          fill: radial(
            w * 0.5,
            -h * 0.12,
            far * 0.95,
            [0, '#ffd48a55'],
            [0.3, '#2a1c2a30'],
            [0.65, '#0a0914b8'],
            [1, '#05050ce8'],
          ),
        }),
        path(`M${w * 0.42} 0L${w * 0.08} ${h}H${w * 0.92}L${w * 0.58} 0Z`, {
          fill: linear(0, 0, 0, h, [0, '#ffdf9a40'], [1, '#ffdf9a00']),
        }),
      ];
    case 'night':
      return [
        rect(0, 0, w, h, { fill: '#0b1230', opacity: 0.56 }),
        rect(0, 0, w, h, {
          fill: radial(w * 0.8, 0, far, [0, '#8fb0ff3a'], [0.5, '#00000000'], [1, '#00000080']),
        }),
      ];
    case 'torch':
      return [
        rect(0, 0, w, h, {
          fill: radial(
            w * 0.5,
            h * 0.5,
            far * 0.62,
            [0, '#fff2c82e'],
            [0.36, '#2a1a0a28'],
            [0.66, '#070508cc'],
            [1, '#040305f2'],
          ),
        }),
      ];
  }
}
