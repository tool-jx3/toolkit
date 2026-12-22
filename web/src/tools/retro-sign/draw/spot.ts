/** 上照的燈：招牌上面伸出來的琺瑯燈罩（一盞或好幾盞），光往下照在招牌與牆上。 */
import type { Beam } from './job';
import { type Box, type Ctx, linear, radial, shadowOf, sheet } from './kit';
import type { Hour } from './light';
import { drawBolt } from './metal';

/** 燈具比招牌高多少（單位） */
export const SPOT_RISE = 196;
/** 燈罩離牆多遠 */
export const OUT = 52;
/** 牆上的圓座 */
const PLATE = 23;
const WARM = [255, 214, 152] as const;

interface Spot {
  /** box 是要照的招牌 */
  box: Box;
  area: Box;
  k: number;
  /** 燈具固定的高度（側掛：立在鐵臂上）；null＝鎖在招牌上面的牆 */
  base: number | null;
  hour: Hour;
  /** 從旁邊看時，離牆 1 單位往旁邊移多少 */
  lean: number;
}

/** 燈罩的碗 */
function bowl(ctx: Ctx, x: number, y: number): void {
  ctx.moveTo(x - 15, y - 13);
  ctx.quadraticCurveTo(x - 34, y - 4, x - 64, y + 30);
  ctx.quadraticCurveTo(x, y + 47, x + 64, y + 30);
  ctx.quadraticCurveTo(x + 34, y - 4, x + 15, y - 13);
  ctx.closePath();
}

/** 鐵管：暗的邊、管身、左上的反光 */
function pipe(ctx: Ctx, trace: () => void, width: number): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [w, color, off] of [
    [width, '#161918', 0],
    [width * 0.76, '#454b48', 0],
    [width * 0.24, 'rgba(226,232,224,.6)', -width * 0.17],
  ] as const) {
    ctx.save();
    ctx.translate(off, off * 0.5);
    ctx.beginPath();
    trace();
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.restore();
  }
}

export function spotLamps({ box, area, k, base, hour, lean }: Spot): Beam {
  const on = hour.lamp > 0;
  const count = Math.max(1, Math.round(box.w / 620));
  const xs = Array.from({ length: count }, (_, i) => box.x + (box.w * (i + 0.5)) / count);
  const y = box.y - 84;
  const foot = base ?? y - 58;
  const top = foot - 40;
  /* 燈罩在牆的前面：從旁邊看時和圓座錯開 */
  const away = base === null ? OUT * lean : 0;
  const lamp = sheet(
    {
      x: box.x - Math.max(0, -away),
      y: box.y - SPOT_RISE,
      w: box.w + Math.abs(away),
      h: SPOT_RISE,
    },
    k,
    false,
  );
  const { ctx } = lamp;
  for (const wall of xs) {
    const x = wall + away;
    if (base === null) {
      /* 圓座鎖在牆上；管子從正中間往外、往上彎，繞過來往下接燈罩（正面看是一小段直管與上面的彎頭） */
      ctx.beginPath();
      ctx.arc(wall, foot, PLATE, 0, Math.PI * 2);
      ctx.fillStyle = radial(ctx, wall - 8, foot - 9, PLATE * 1.7, [
        [0, '#8b928d'],
        [0.5, '#4b514e'],
        [1, '#232625'],
      ]);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#1a1c1b';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(wall, foot, PLATE * 0.6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(12,14,13,.55)';
      ctx.stroke();
      for (const side of [-1, 1])
        drawBolt(lamp, { x: wall + side * PLATE * 0.76, y: foot, r: 3.6 }, 'screw', 0.2, 1);
      pipe(
        ctx,
        () => {
          ctx.moveTo(wall, foot);
          ctx.quadraticCurveTo(wall + away * 0.3, top - 6, wall + away * 0.62, top);
          ctx.quadraticCurveTo(x, top + 4, x, foot - 6);
          ctx.lineTo(x, y - 22);
        },
        14,
      );
      /* 彎頭朝著看的人，比較亮；接燈罩的套環 */
      ctx.fillStyle = radial(ctx, x - 2 - away * 0.3, top + 1, 11, [
        [0, 'rgba(238,242,236,.75)'],
        [1, 'rgba(238,242,236,0)'],
      ]);
      ctx.fillRect(x - 14 - away * 0.3, top - 11, 24, 24);
    } else
      pipe(
        ctx,
        () => {
          ctx.moveTo(x + 66, foot);
          ctx.lineTo(x + 66, y - 26);
          ctx.quadraticCurveTo(x + 60, y - 58, x, y - 40);
          ctx.lineTo(x, y - 20);
        },
        10,
      );
    /* 燈罩：上面一截管頭，下面張開的碗 */
    ctx.fillStyle = linear(ctx, x - 13, 0, x + 13, 0, [
      [0, '#1b2923'],
      [0.35, '#4d7362'],
      [1, '#14201a'],
    ]);
    ctx.fillRect(x - 13, y - 32, 26, 22);
    ctx.beginPath();
    bowl(ctx, x, y);
    ctx.fillStyle = linear(ctx, x - 64, 0, x + 64, 0, [
      [0, '#1c3a2e'],
      [0.28, '#5a8a74'],
      [0.42, '#35614c'],
      [1, '#142a21'],
    ]);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y + 31, 64, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = on ? '#fff3d6' : '#cfc8b4';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = on ? '#ffe2a6' : '#8d8878';
    ctx.stroke();
    if (on) {
      ctx.fillStyle = radial(ctx, x, y + 33, 30, [
        [0, 'rgba(255,255,255,1)'],
        [1, 'rgba(255,244,214,0)'],
      ]);
      ctx.fillRect(x - 34, y + 12, 68, 44);
    }
  }
  /* 光：燈下最亮，往下、往兩旁散開 */
  const light = sheet(area, Math.min(k, 0.16));
  const img = light.ctx.createImageData(light.w, light.h);
  const deep = Math.max(420, box.h * 1.15);
  for (let row = 0; row < light.h; row++)
    for (let i = 0; i < light.w; i++) {
      const px = (light.px + i + 0.5) / light.k;
      const py = (light.py + row + 0.5) / light.k;
      const dy = py - (y + 26);
      let v = 0;
      for (const x of xs) {
        const spread = 120 + Math.max(0, dy) * 0.82;
        const side = (px - x) / spread;
        const cone = Math.exp(-side * side * 1.15);
        const fall = dy < 0 ? Math.exp(-((dy / 26) ** 2)) * 0.5 : 1 / (1 + (dy / deep) ** 2 * 1.5);
        v += cone * fall * (dy < 0 ? 1 : Math.min(1, 0.5 + dy / 80));
      }
      const a = 1 - Math.exp(-v * 1.5);
      const p = (row * light.w + i) * 4;
      img.data[p] = WARM[0];
      img.data[p + 1] = WARM[1];
      img.data[p + 2] = WARM[2];
      img.data[p + 3] = a * 255;
    }
  light.ctx.putImageData(img, 0, 0);
  return { lamp, light, cast: base === null ? castOf(xs, y, foot, top, k, hour) : null };
}

/** 燈具落在牆與招牌上的影子：圓座貼著牆，管子越往外、影子離得越遠 */
function castOf(xs: readonly number[], y: number, foot: number, top: number, k: number, h: Hour) {
  const dx = OUT * h.dx * 0.8;
  const dy = OUT * h.dy * 0.8;
  const s = sheet(
    {
      x: xs[0] - 90,
      y: top - 20,
      w: xs[xs.length - 1] - xs[0] + 200 + dx,
      h: y + 60 + dy - top,
    },
    Math.min(k, 0.6),
  );
  const { ctx } = s;
  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  for (const x of xs) {
    ctx.beginPath();
    ctx.arc(x + 4 * h.dx, foot + 4 * h.dy, PLATE, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, foot);
    ctx.quadraticCurveTo(x + dx * 0.3, top - 6 + dy * 0.3, x + dx * 0.8, top + dy * 0.8);
    ctx.quadraticCurveTo(x + dx, top + 6 + dy, x + dx, foot + dy);
    ctx.lineTo(x + dx, y - 20 + dy);
    ctx.stroke();
    ctx.beginPath();
    bowl(ctx, x + dx, y + dy);
    ctx.fill();
  }
  return shadowOf(s, 7, 0, 0, h.shadow);
}
