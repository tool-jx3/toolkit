/**
 * 臉：眼睛、嘴巴、腮紅畫在一張透明的方形圖上，再貼到身體正面，跟著身體一起變形。
 * `faceKit` 是自給自足的函式，匯出時用 `toString()` 放進玩家的 HTML；裡面不可以用到函式外面的東西（型別除外）。
 */
export const EYES = [
  'none',
  'dot',
  'shine',
  'tall',
  'sparkle',
  'smile',
  'sleepy',
  'half',
  'angry',
  'round',
  'cat',
  'button',
  'cross',
  'star',
  'heart',
  'spiral',
  'hollow',
  'one',
  'three',
] as const;
export type EyeKind = (typeof EYES)[number];
export const MOUTHS = [
  'none',
  'smile',
  'grin',
  'cat',
  'open',
  'small',
  'line',
  'wave',
  'frown',
  'fang',
  'teeth',
  'tongue',
  'drool',
  'ooh',
] as const;
export type MouthKind = (typeof MOUTHS)[number];
export const CHEEKS = ['none', 'soft', 'line', 'dot'] as const;
export type CheekKind = (typeof CHEEKS)[number];
/** 碰到、做動作時換的表情 */
export type Mood = 'normal' | 'blink' | 'ouch' | 'surprise' | 'happy' | 'dizzy' | 'angry';

export interface FaceLook {
  eyes: EyeKind;
  mouth: MouthKind;
  cheek: CheekKind;
  color: string;
  /** 眼睛的顏色（閃亮、貓眼、大眼球用） */
  iris: string;
  cheekColor: string;
  /** 0～100：兩眼的距離、大小、高低 */
  gap: number;
  size: number;
  height: number;
}
export type FacePaint = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export interface FaceKit {
  /** 畫在 0～side 的方形裡 */
  draw(ctx: FacePaint, side: number, look: FaceLook, mood: Mood): void;
}

export function faceKit(): FaceKit {
  const TAU = Math.PI * 2;
  const draw: FaceKit['draw'] = (ctx, side, look, mood) => {
    ctx.clearRect(0, 0, side, side);
    ctx.save();
    /* 座標換成 −1～1，y 往上 */
    ctx.translate(side / 2, side / 2);
    ctx.scale(side / 2, -side / 2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const ink = look.color;
    const dot = (x: number, y: number, a: number, b = a, turn = 0) => {
      ctx.beginPath();
      ctx.ellipse(x, y, a, b, turn, 0, TAU);
      ctx.fill();
    };
    const line = (w: number, ...p: [number, number][]) => {
      ctx.lineWidth = w;
      ctx.beginPath();
      p.forEach(([x, y], i) => {
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.stroke();
    };
    /** 弧：up 是往上彎（笑眼、嘴巴往下時用） */
    const bow = (x: number, y: number, half: number, deep: number, w: number) => {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x - half, y);
      ctx.quadraticCurveTo(x, y + deep * 2, x + half, y);
      ctx.stroke();
    };
    const pen = () => {
      ctx.fillStyle = ink;
      ctx.strokeStyle = ink;
    };
    const white = () => {
      ctx.fillStyle = '#ffffff';
    };
    const gap = 0.22 + (look.gap / 100) * 0.44;
    const EY = 0.14;
    pen();

    const starAt = (x: number, y: number, r: number, n = 5, deep = 0.45) => {
      ctx.beginPath();
      for (let i = 0; i < n * 2; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / n;
        const q = i % 2 ? r * deep : r;
        ctx.lineTo(x + q * Math.cos(a), y + q * Math.sin(a));
      }
      ctx.closePath();
      ctx.fill();
    };
    const heartAt = (x: number, y: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.bezierCurveTo(x - r * 1.7, y + r * 0.1, x - r * 0.9, y + r * 1.35, x, y + r * 0.4);
      ctx.bezierCurveTo(x + r * 0.9, y + r * 1.35, x + r * 1.7, y + r * 0.1, x, y - r);
      ctx.fill();
    };
    const ball = (x: number, y: number, r: number) => {
      white();
      dot(x, y, r);
      const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r * 0.64);
      g.addColorStop(0, look.iris);
      g.addColorStop(0.72, look.iris);
      g.addColorStop(1, ink);
      ctx.fillStyle = g;
      dot(x, y, r * 0.64);
      pen();
      dot(x, y, r * 0.32);
      white();
      dot(x - r * 0.24, y + r * 0.28, r * 0.17);
      dot(x + r * 0.2, y - r * 0.22, r * 0.08);
      ctx.strokeStyle = ink;
      ctx.lineWidth = r * 0.09;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.stroke();
      pen();
    };
    const eye = (x: number, y: number, s: number, side1: number, k: number) => {
      pen();
      switch (look.eyes) {
        case 'dot':
          dot(x, y, 0.075 * k, 0.085 * k);
          break;
        case 'shine':
          dot(x, y, 0.13 * k, 0.15 * k);
          white();
          dot(x - 0.04 * k, y + 0.055 * k, 0.045 * k);
          dot(x + 0.045 * k, y - 0.06 * k, 0.02 * k);
          break;
        case 'tall':
          dot(x, y, 0.075 * k, 0.17 * k);
          white();
          dot(x - 0.018 * k, y + 0.085 * k, 0.03 * k, 0.04 * k);
          break;
        case 'sparkle': {
          dot(x, y, 0.16 * k, 0.2 * k);
          const g = ctx.createLinearGradient(0, y + 0.14 * k, 0, y - 0.19 * k);
          g.addColorStop(0, ink);
          g.addColorStop(1, look.iris);
          ctx.fillStyle = g;
          dot(x, y - 0.015 * k, 0.13 * k, 0.165 * k);
          white();
          dot(x - 0.055 * k, y + 0.085 * k, 0.055 * k, 0.062 * k);
          dot(x + 0.06 * k, y - 0.075 * k, 0.028 * k);
          starAt(x + 0.055 * k, y + 0.055 * k, 0.045 * k, 4, 0.36);
          break;
        }
        case 'smile':
          bow(x, y - 0.03, 0.12 * k, 0.12 * k, 0.05 * k);
          break;
        case 'sleepy':
          bow(x, y, 0.12 * k, -0.045 * k, 0.045 * k);
          break;
        case 'half':
          ctx.save();
          ctx.beginPath();
          ctx.rect(x - 0.3 * k, y - 0.3 * k, 0.6 * k, 0.32 * k);
          ctx.clip();
          white();
          dot(x, y, 0.15 * k);
          pen();
          dot(x, y - 0.03 * k, 0.075 * k);
          ctx.restore();
          line(0.045 * k, [x - 0.17 * k, y + 0.02 * k], [x + 0.17 * k, y + 0.02 * k]);
          break;
        case 'angry':
          dot(x, y - 0.03 * k, 0.095 * k, 0.11 * k);
          white();
          dot(x - 0.03 * k, y + 0.005, 0.03 * k);
          pen();
          line(
            0.05 * k,
            [x + side1 * 0.15 * k, y + 0.19 * k],
            [x - side1 * 0.13 * k, y + 0.07 * k],
          );
          break;
        case 'round':
          white();
          dot(x, y, 0.17 * k);
          ctx.lineWidth = 0.028 * k;
          ctx.stroke();
          pen();
          dot(x - side1 * 0.03 * k, y, 0.075 * k);
          break;
        case 'cat':
          ctx.fillStyle = look.iris;
          dot(x, y, 0.16 * k, 0.15 * k);
          ctx.lineWidth = 0.035 * k;
          ctx.stroke();
          pen();
          dot(x, y, 0.035 * k, 0.12 * k);
          white();
          dot(x - 0.06 * k, y + 0.06 * k, 0.028 * k);
          break;
        case 'button':
          dot(x, y, 0.13 * k);
          ctx.fillStyle = look.iris;
          for (const a of [-1, 1])
            for (const b of [-1, 1]) dot(x + a * 0.038 * k, y + b * 0.038 * k, 0.021 * k);
          break;
        case 'cross':
          line(0.052 * k, [x - 0.1 * k, y - 0.1 * k], [x + 0.1 * k, y + 0.1 * k]);
          line(0.052 * k, [x - 0.1 * k, y + 0.1 * k], [x + 0.1 * k, y - 0.1 * k]);
          break;
        case 'star':
          ctx.fillStyle = look.iris;
          starAt(x, y, 0.19 * k);
          ctx.lineWidth = 0.028 * k;
          ctx.stroke();
          break;
        case 'heart':
          ctx.fillStyle = look.iris;
          heartAt(x, y, 0.15 * k);
          break;
        case 'spiral':
          spiral(x, y, 0.15 * k, side1);
          break;
        case 'hollow':
          dot(x, y, 0.15 * k, 0.2 * k, side1 * 0.18);
          ctx.fillStyle = look.iris;
          dot(x, y - 0.02 * k, 0.035 * k * s);
          break;
        default:
          break;
      }
    };
    const spiral = (x: number, y: number, r: number, dir: number) => {
      ctx.lineWidth = r * 0.24;
      ctx.beginPath();
      for (let i = 0; i <= 44; i++) {
        const a = (i / 44) * TAU * 2.1 * dir;
        const q = (i / 44) * r;
        ctx.lineTo(x + q * Math.cos(a), y + q * Math.sin(a));
      }
      ctx.stroke();
    };

    const single = look.eyes === 'one';
    const triple = look.eyes === 'three';
    /** 眼睛各在哪裡：x、y、左右、大小 */
    const places: [number, number, number, number][] =
      look.eyes === 'none'
        ? []
        : single
          ? [[0, 0.2, 1, 2.5]]
          : triple
            ? [
                [-gap, 0.08, -1, 1],
                [gap, 0.08, 1, 1],
                [0, 0.42, 1, 1.25],
              ]
            : [
                [-gap, EY, -1, 1],
                [gap, EY, 1, 1],
              ];
    for (const [x, y, dir, k] of places) {
      pen();
      const w = 0.05 * Math.sqrt(k);
      if (mood === 'blink') bow(x, y, 0.12 * k, -0.02, w);
      else if (mood === 'happy') bow(x, y - 0.03, 0.12 * k, 0.12 * k, w);
      else if (mood === 'ouch') {
        const q = 0.11 * k;
        /* ＞＜：尖的一邊朝中間；只有一隻眼睛時閉緊 */
        if (single) {
          bow(x, y, q, -0.05, w);
          line(w * 0.7, [x - q * 0.9, y + q * 0.7], [x - q * 0.35, y + q * 0.45]);
          line(w * 0.7, [x + q * 0.9, y + q * 0.7], [x + q * 0.35, y + q * 0.45]);
        } else
          line(w, [x + dir * q, y + q * 0.8], [x - dir * q * 0.9, y], [x + dir * q, y - q * 0.8]);
      } else if (mood === 'surprise') {
        white();
        dot(x, y, 0.17 * k);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 0.03 * k;
        ctx.stroke();
        pen();
        dot(x, y, 0.05 * k);
      } else if (mood === 'dizzy') spiral(x, y, 0.14 * k, dir);
      else if (single || triple) ball(x, y, 0.15 * k);
      else eye(x, y, 1, dir, 1);
      if (mood === 'angry') {
        pen();
        line(
          w,
          single ? [x - 0.2 * k, y + 0.2 * k] : [x + dir * 0.15 * k, y + 0.24 * k],
          single ? [x + 0.2 * k, y + 0.2 * k] : [x - dir * 0.12 * k, y + 0.13 * k],
        );
      }
    }

    /* ---------- 嘴巴 ---------- */
    const my = look.eyes === 'none' ? 0 : single ? -0.36 : -0.17;
    pen();
    const inside = (path: () => void, tongue: boolean) => {
      ctx.fillStyle = '#6b1f33';
      ctx.beginPath();
      path();
      ctx.closePath();
      ctx.fill();
      if (tongue) {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = '#ff8a9a';
        dot(0, my - 0.19, 0.12, 0.09);
        ctx.restore();
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.035;
      ctx.beginPath();
      path();
      ctx.closePath();
      ctx.stroke();
    };
    const half = (w: number, deep: number) => () => {
      ctx.moveTo(-w, my);
      ctx.quadraticCurveTo(0, my - 0.03, w, my);
      ctx.bezierCurveTo(w * 0.8, my - deep * 1.3, -w * 0.8, my - deep * 1.3, -w, my);
    };
    const mouth: MouthKind =
      look.mouth === 'none'
        ? 'none'
        : mood === 'ouch'
          ? 'wave'
          : mood === 'surprise'
            ? 'ooh'
            : mood === 'dizzy'
              ? 'wave'
              : mood === 'happy'
                ? 'open'
                : mood === 'angry'
                  ? 'frown'
                  : look.mouth;
    switch (mouth) {
      case 'smile':
        bow(0, my, 0.13, -0.06, 0.04);
        break;
      case 'grin':
        bow(0, my + 0.02, 0.27, -0.09, 0.042);
        line(0.04, [-0.29, my + 0.05], [-0.25, my - 0.01]);
        line(0.04, [0.29, my + 0.05], [0.25, my - 0.01]);
        break;
      case 'cat':
        bow(-0.075, my, 0.075, -0.05, 0.036);
        bow(0.075, my, 0.075, -0.05, 0.036);
        break;
      case 'open':
        inside(half(0.17, 0.2), true);
        break;
      case 'small':
        dot(0, my - 0.02, 0.035, 0.03);
        break;
      case 'line':
        line(0.04, [-0.1, my - 0.02], [0.1, my - 0.02]);
        break;
      case 'wave':
        ctx.lineWidth = 0.04;
        ctx.beginPath();
        for (let i = 0; i <= 30; i++)
          ctx.lineTo(-0.17 + (i / 30) * 0.34, my - 0.04 + 0.032 * Math.sin((i / 30) * TAU * 2));
        ctx.stroke();
        break;
      case 'frown':
        bow(0, my - 0.09, 0.13, 0.06, 0.04);
        break;
      case 'fang':
        bow(0, my, 0.16, -0.06, 0.04);
        white();
        ctx.beginPath();
        ctx.moveTo(0.05, my - 0.045);
        ctx.lineTo(0.125, my - 0.02);
        ctx.lineTo(0.095, my - 0.135);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 0.02;
        ctx.stroke();
        break;
      case 'teeth': {
        inside(half(0.32, 0.26), false);
        ctx.save();
        ctx.beginPath();
        half(0.31, 0.25)();
        ctx.clip();
        white();
        for (let i = -3; i <= 3; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 0.095 - 0.05, my + 0.02);
          ctx.lineTo(i * 0.095 + 0.05, my + 0.02);
          ctx.lineTo(i * 0.095, my - 0.1);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(i * 0.095, my - 0.3);
          ctx.lineTo(i * 0.095 + 0.1, my - 0.3);
          ctx.lineTo(i * 0.095 + 0.05, my - 0.14);
          ctx.fill();
        }
        ctx.restore();
        break;
      }
      case 'tongue':
        bow(0, my, 0.14, -0.05, 0.04);
        ctx.fillStyle = '#ff7d90';
        ctx.beginPath();
        ctx.moveTo(0.0, my - 0.05);
        ctx.lineTo(0.0, my - 0.12);
        ctx.quadraticCurveTo(0.06, my - 0.2, 0.12, my - 0.12);
        ctx.lineTo(0.12, my - 0.02);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 0.024;
        ctx.stroke();
        break;
      case 'drool':
        inside(half(0.13, 0.13), false);
        ctx.fillStyle = 'rgba(214,240,255,.95)';
        ctx.beginPath();
        ctx.moveTo(0.1, my - 0.02);
        ctx.bezierCurveTo(0.08, my - 0.18, 0.05, my - 0.28, 0.1, my - 0.29);
        ctx.bezierCurveTo(0.16, my - 0.28, 0.14, my - 0.15, 0.13, my - 0.02);
        ctx.fill();
        break;
      case 'ooh':
        ctx.fillStyle = '#6b1f33';
        dot(0, my - 0.05, 0.065, 0.085);
        ctx.lineWidth = 0.034;
        ctx.stroke();
        break;
      default:
        break;
    }

    /* ---------- 腮紅 ---------- */
    const cx = Math.max(gap, single ? 0.4 : 0) + 0.18;
    const cy = single ? -0.24 : -0.06;
    for (const dir of [-1, 1]) {
      if (look.cheek === 'soft') {
        ctx.save();
        ctx.translate(dir * cx, cy);
        ctx.scale(1, 0.62);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.15);
        g.addColorStop(0, look.cheekColor);
        g.addColorStop(0.45, `${look.cheekColor}c0`);
        g.addColorStop(1, `${look.cheekColor}00`);
        ctx.fillStyle = g;
        dot(0, 0, 0.15);
        ctx.restore();
      } else if (look.cheek === 'dot') {
        ctx.fillStyle = look.cheekColor;
        dot(dir * cx, cy, 0.09, 0.065);
      } else if (look.cheek === 'line') {
        ctx.strokeStyle = look.cheekColor;
        for (const i of [-1, 0, 1])
          line(
            0.026,
            [dir * cx + i * 0.055 - 0.02, cy - 0.04],
            [dir * cx + i * 0.055 + 0.02, cy + 0.04],
          );
      }
    }
    ctx.restore();
  };
  return { draw };
}
