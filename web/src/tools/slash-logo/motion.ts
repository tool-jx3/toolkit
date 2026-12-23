/** 登場動畫：每個字的兩份（字色、彩色）從兩邊滑進來、被一刀切出顏色，或斜斜地擦出來；最後停在完成的樣子 */
import type { Shape } from '@/core/vector';
import type { PictureClip } from '@/ui/PictureMotion';
import { EM, type Logo, logoPicture, type Pose } from './build';
import type { LogoDoc } from './model';

const ease = (t: number): number => 1 - (1 - Math.min(1, Math.max(0, t))) ** 4;
const span = (t: number, from: number, to: number): number =>
  Math.min(1, Math.max(0, (t - from) / Math.max(0.001, to - from)));

/** q：登場的進度 0～1 */
export function poseAt(d: LogoDoc, logo: Logo, q: number): Pose {
  if (q >= 1) return {};
  const n = Math.max(1, logo.pieces.length);
  const tan = Math.tan((d.skew || 10) * (Math.PI / 180));
  const rest = { opacity: ease(span(q, 0.6, 0.95)), dx: (1 - ease(span(q, 0.6, 1))) * -EM * 0.2 };
  const b = logo.title;
  if (d.motion === 'wipe') {
    const lean = (b.y1 - b.y0) * (tan + 0.5);
    const [from, to] = [b.x0 - lean - EM * 0.2, logo.width + lean];
    const x = from + (to - from) * (1 - (1 - span(q, 0, 0.9)) ** 2);
    const clip = `M${-EM} ${-EM}H${x + lean}L${x - lean} ${logo.height + EM}H${-EM}Z`;
    return {
      piece: () => ({ ink: [0, 0, 1], color: [0, 0, 1], clip }),
      sub: rest,
      decor: rest,
    };
  }
  if (d.motion === 'slash') {
    const cut = span(q, 0.42, 0.66);
    const head = b.x0 - EM * 0.4 + (b.x1 - b.x0 + EM * 0.8) * cut;
    const over: Shape[] = [];
    if (cut > 0 && cut < 1) {
      const y = b.y1 - (b.y1 - b.y0) * (0.2 + 0.6 * cut);
      const long = (b.x1 - b.x0) * 0.5;
      const fat = EM * 0.09 * Math.sin(cut * Math.PI);
      const drop = ((b.y1 - b.y0) * 0.6 * long) / (b.x1 - b.x0 + EM * 0.8);
      over.push({
        type: 'path',
        d: `M${head - long} ${y + drop}L${head} ${y - fat}L${head + EM * 0.12} ${y - drop * 0.1}L${head} ${y + fat}Z`,
        fill: '#ffffff',
        stroke: d.colors[d.colors.length - 1],
        width: EM * 0.02,
      });
    }
    return {
      piece: (p, i) => {
        const a = ease(span(q, (i / n) * 0.14, 0.24 + (i / n) * 0.14));
        const mid = (p.box.x0 + p.box.x1) / 2;
        const done = head > mid;
        /* 被切到的那一下往外彈開，再合回去 */
        const since = span(q, 0.42 + 0.24 * ((mid - b.x0) / Math.max(1, b.x1 - b.x0)), 1);
        const kick = done ? (1 - ease(since * 1.4)) * EM * 0.09 : 0;
        const slide = (1 - a) * EM * -0.5;
        return {
          ink: [slide - kick, kick * 0.4, a],
          color: [slide + kick, -kick * 0.4, a],
          plain: !done,
        };
      },
      sub: rest,
      decor: rest,
      over,
    };
  }
  return {
    piece: (_, i) => {
      const from = (i / n) * 0.42;
      const a = ease(span(q, from, from + 0.4));
      const c = ease(span(q, from + 0.12, from + 0.56));
      const far = EM * 0.75;
      return {
        ink: [(1 - a) * -far * tan, (1 - a) * far, a],
        color: [(1 - c) * far * tan, (1 - c) * -far, c],
      };
    },
    sub: rest,
    decor: rest,
  };
}
export function logoClip(d: LogoDoc, logo: Logo): PictureClip {
  const enter = d.enter / 10;
  return {
    width: logo.width,
    height: logo.height,
    duration: enter + d.hold / 10,
    loop: false,
    frame: (t) => logoPicture(d, logo, poseAt(d, logo, t / enter)),
  };
}
