/** 內建貼紙：都用畫的，外面加一圈白邊。每張畫在 -50～50 的方框裡。 */
import { type Ctx, flower, heart, star, tint } from './backdrop';

const { PI } = Math;
const INK = '#4a3238';
type Draw = (c: Ctx, a: string) => void;
interface Def {
  label: string;
  c: string;
  draw: Draw;
  /** 不要白邊（光點、膠帶） */
  bare?: boolean;
}
const S = (label: string, c: string, draw: Draw, bare = false): Def => ({ label, c, draw, bare });
const blob = (c: Ctx, x: number, y: number, rx: number, ry = rx, turn = 0, color?: string) => {
  if (color) c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, (turn * PI) / 180, 0, PI * 2);
  c.fill();
};
const poly = (c: Ctx, pts: readonly (readonly [number, number])[], color?: string) => {
  if (color) c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of pts) c.lineTo(x, y);
  c.closePath();
  c.fill();
};
const line = (c: Ctx, w: number, color: string, draw: () => void) => {
  c.lineWidth = w;
  c.strokeStyle = color;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  draw();
  c.stroke();
};
const shine = (c: Ctx, x: number, y: number, r: number, turn = -35) =>
  blob(c, x, y, r * 1.5, r * 0.8, turn, 'rgba(255,255,255,.75)');
/** 小臉：眼睛、嘴、腮紅 */
function face(c: Ctx, x: number, y: number, k = 1, ink = INK): void {
  for (const s of [-1, 1]) {
    blob(c, x + s * 11 * k, y, 3 * k, 3.7 * k, 0, ink);
    blob(c, x + s * 11 * k - 1 * k, y - 1.4 * k, 1.1 * k, 1.1 * k, 0, '#fff');
    blob(c, x + s * 18 * k, y + 6 * k, 4 * k, 2.6 * k, 0, 'rgba(255,120,130,.55)');
  }
  line(c, 2.1 * k, ink, () => {
    c.moveTo(x - 5 * k, y + 4 * k);
    c.quadraticCurveTo(x - 2.5 * k, y + 8 * k, x, y + 4.4 * k);
    c.quadraticCurveTo(x + 2.5 * k, y + 8 * k, x + 5 * k, y + 4 * k);
  });
}
const cloud = (c: Ctx, y = 0, k = 1) => {
  for (const [x, dy, r] of [
    [-24, 6, 15],
    [-8, -7, 19],
    [13, -3, 17],
    [27, 8, 13],
  ] as const)
    blob(c, x * k, y + dy * k, r * k);
  c.beginPath();
  c.roundRect(-38 * k, y + 2 * k, 77 * k, 19 * k, 9 * k);
  c.fill();
};
const bow = (c: Ctx, a: string, k = 1) => {
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s * k, k);
    c.fillStyle = tint(a, -0.1);
    c.beginPath();
    c.moveTo(3, 4);
    c.quadraticCurveTo(14, 20, 24, 36);
    c.quadraticCurveTo(16, 36, 12, 32);
    c.quadraticCurveTo(8, 38, 2, 38);
    c.closePath();
    c.fill();
    c.fillStyle = a;
    c.beginPath();
    c.moveTo(2, 0);
    c.bezierCurveTo(14, -30, 46, -32, 44, -8);
    c.bezierCurveTo(46, 18, 16, 20, 2, 4);
    c.closePath();
    c.fill();
    line(c, 2.6, tint(a, -0.22), () => {
      c.moveTo(10, -3);
      c.quadraticCurveTo(20, -10, 28, -11);
      c.moveTo(10, 3);
      c.quadraticCurveTo(20, 6, 27, 6);
    });
    c.restore();
  }
  blob(c, 0, 0, 9 * k, 10 * k, 0, tint(a, 0.12));
};
const berry = (c: Ctx, x: number, y: number, r: number, a: string) => {
  blob(c, x, y, r, r, 0, a);
  shine(c, x - r * 0.35, y - r * 0.4, r * 0.18);
};
/** 動物頭：耳朵由外面畫 */
const animal = (c: Ctx, a: string, ears: () => void) => {
  ears();
  blob(c, 0, 8, 40, 33, 0, a);
  face(c, 0, 9, 1.25);
};
const ray = (c: Ctx, n: number, r0: number, r1: number, w: number, color: string) => {
  for (let i = 0; i < n; i++) {
    const t = (i / n) * PI * 2;
    line(c, w, color, () => {
      c.moveTo(Math.sin(t) * r0, Math.cos(t) * r0);
      c.lineTo(Math.sin(t) * r1, Math.cos(t) * r1);
    });
  }
};

export const STICKER_LIST = {
  heart: S('愛心', '#ff6f91', (c, a) => {
    c.fillStyle = a;
    heart(c, 0, -2, 38);
    c.fill();
    shine(c, -20, -20, 6);
  }),
  hearts: S('兩顆愛心', '#ff8fab', (c, a) => {
    c.save();
    c.rotate(-0.25);
    c.fillStyle = a;
    heart(c, -12, 6, 27);
    c.fill();
    shine(c, -26, -7, 4.4);
    c.rotate(0.55);
    c.fillStyle = tint(a, 0.35);
    heart(c, 22, -26, 17);
    c.fill();
    c.restore();
  }),
  heartface: S('笑臉愛心', '#ff9db5', (c, a) => {
    c.fillStyle = a;
    heart(c, 0, -2, 38);
    c.fill();
    face(c, 0, -8, 1.2);
  }),
  star: S('星星', '#ffcf4a', (c, a) => {
    c.fillStyle = c.strokeStyle = a;
    c.lineWidth = 12;
    c.lineJoin = 'round';
    star(c, 0, 3, 36, 5, 0.55);
    c.fill();
    c.stroke();
    face(c, 0, 0, 1.05);
  }),
  sparkle: S('亮晶晶', '#ffe28a', (c, a) => {
    c.fillStyle = a;
    for (const [x, y, r] of [
      [-8, 4, 34],
      [27, -25, 17],
      [27, 27, 12],
    ] as const) {
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        const t = (i * PI) / 2;
        const [sx, sy] = [Math.sin(t), -Math.cos(t)];
        const n = ((i + 1) * PI) / 2;
        if (!i) c.moveTo(x + sx * r, y + sy * r);
        c.quadraticCurveTo(x, y, x + Math.sin(n) * r, y - Math.cos(n) * r);
      }
      c.fill();
    }
  }),
  twinkle: S(
    '閃光',
    '#ffffff',
    (c, a) => {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 34);
      g.addColorStop(0, a);
      g.addColorStop(0.3, `${a}66`);
      g.addColorStop(1, `${a}00`);
      c.fillStyle = g;
      c.fillRect(-50, -50, 100, 100);
      c.fillStyle = a;
      star(c, 0, 0, 48, 4, 0.07);
      c.fill();
    },
    true,
  ),
  bow: S('蝴蝶結', '#ff9cb8', (c, a) => bow(c, a)),
  ribbon: S('緞帶', '#e46a86', (c, a) => {
    poly(
      c,
      [
        [-48, 4],
        [-26, 0],
        [-26, 24],
        [-48, 26],
        [-39, 15],
      ],
      tint(a, -0.22),
    );
    poly(
      c,
      [
        [48, 4],
        [26, 0],
        [26, 24],
        [48, 26],
        [39, 15],
      ],
      tint(a, -0.22),
    );
    c.fillStyle = a;
    c.beginPath();
    c.moveTo(-34, -13);
    c.quadraticCurveTo(0, -23, 34, -13);
    c.lineTo(34, 13);
    c.quadraticCurveTo(0, 3, -34, 13);
    c.closePath();
    c.fill();
    c.fillStyle = '#fff';
    heart(c, 0, -5, 8);
    c.fill();
  }),
  crown: S('皇冠', '#ffcc4d', (c, a) => {
    poly(
      c,
      [
        [-36, 26],
        [-42, -16],
        [-19, 2],
        [0, -30],
        [19, 2],
        [42, -16],
        [36, 26],
      ],
      a,
    );
    c.fillStyle = tint(a, -0.16);
    c.beginPath();
    c.roundRect(-37, 18, 74, 13, 5);
    c.fill();
    for (const [x, y, k] of [
      [-42, -18, '#ff8fb0'],
      [0, -33, '#7cc6f2'],
      [42, -18, '#ff8fb0'],
    ] as const)
      blob(c, x, y, 6, 6, 0, k);
    for (const [x, k] of [
      [-20, '#7cc6f2'],
      [0, '#ff7f9f'],
      [20, '#7cc6f2'],
    ] as const)
      blob(c, x, 24.5, 4, 4, 0, k);
  }),
  flower: S('小花', '#ff9fbe', (c, a) => {
    flower(c, 0, 0, 42, a, '#ffd860');
    face(c, 0, -1, 0.72);
  }),
  daisy: S('雛菊', '#ffffff', (c, a) => {
    for (let i = 0; i < 10; i++) {
      const t = (i / 10) * PI * 2;
      blob(c, Math.sin(t) * 27, Math.cos(t) * 27, 8.5, 16, (-t * 180) / PI, a);
      line(c, 1.4, 'rgba(120,100,130,.28)', () => {
        c.moveTo(Math.sin(t) * 18, Math.cos(t) * 18);
        c.lineTo(Math.sin(t) * 30, Math.cos(t) * 30);
      });
    }
    blob(c, 0, 0, 14.5, 14.5, 0, '#ffd048');
    blob(c, -4, -4, 5, 4, -30, '#ffe594');
  }),
  tulip: S('鬱金香', '#ff7f8f', (c, a) => {
    line(c, 5, '#7bb765', () => {
      c.moveTo(0, 2);
      c.lineTo(0, 46);
    });
    blob(c, -14, 28, 6, 17, 28 + 100, '#8cc872');
    blob(c, 14, 30, 6, 16, 52, '#7bb765');
    c.fillStyle = tint(a, -0.14);
    c.beginPath();
    c.moveTo(0, -46);
    c.bezierCurveTo(16, -30, 16, -4, 0, 8);
    c.bezierCurveTo(-16, -4, -16, -30, 0, -46);
    c.fill();
    for (const s of [-1, 1]) {
      c.fillStyle = s < 0 ? a : tint(a, 0.12);
      c.beginPath();
      c.moveTo(s * 24, -40);
      c.bezierCurveTo(s * 32, -8, s * 18, 12, 0, 12);
      c.bezierCurveTo(-s * 4, -10, s * 8, -28, s * 24, -40);
      c.fill();
    }
  }),
  clover: S('四葉草', '#7cc47a', (c, a) => {
    line(c, 5, tint(a, -0.2), () => {
      c.moveTo(2, 6);
      c.quadraticCurveTo(8, 30, 22, 42);
    });
    for (let i = 0; i < 4; i++) {
      c.save();
      c.rotate((i * PI) / 2 + PI / 4);
      c.fillStyle = i % 2 ? tint(a, 0.12) : a;
      heart(c, 0, -21, 20);
      c.fill();
      c.restore();
    }
  }),
  sakura: S('櫻花', '#ffc4d6', (c, a) => {
    for (let i = 0; i < 5; i++) {
      c.save();
      c.rotate((i / 5) * PI * 2);
      c.fillStyle = a;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-24, -14, -18, -40, -7, -44);
      c.lineTo(0, -36);
      c.lineTo(7, -44);
      c.bezierCurveTo(18, -40, 24, -14, 0, 0);
      c.fill();
      c.restore();
    }
    ray(c, 10, 5, 17, 2, '#f0709a');
    for (let i = 0; i < 10; i++)
      blob(
        c,
        Math.sin((i / 10) * PI * 2) * 18,
        Math.cos((i / 10) * PI * 2) * 18,
        2.4,
        2.4,
        0,
        '#f0709a',
      );
  }),
  cherry: S('櫻桃', '#e8485e', (c, a) => {
    line(c, 4.5, '#7aa25c', () => {
      c.moveTo(-19, 14);
      c.quadraticCurveTo(-10, -22, 12, -40);
      c.quadraticCurveTo(14, -10, 22, 10);
    });
    blob(c, 26, -34, 16, 8, 18, '#8cc26c');
    berry(c, -19, 25, 19, a);
    berry(c, 22, 22, 18, tint(a, 0.08));
  }),
  strawberry: S('草莓', '#f2566a', (c, a) => {
    c.fillStyle = a;
    c.beginPath();
    c.moveTo(0, 44);
    c.bezierCurveTo(-30, 30, -48, -4, -34, -18);
    c.bezierCurveTo(-22, -30, 22, -30, 34, -18);
    c.bezierCurveTo(48, -4, 30, 30, 0, 44);
    c.fill();
    for (const [x, y] of [
      [-24, -6],
      [24, -6],
      [-17, 20],
      [17, 20],
      [0, 31],
    ] as const)
      blob(c, x, y, 2, 3.2, 0, '#ffe08a');
    for (let i = 0; i < 5; i++)
      blob(
        c,
        Math.sin(-1.2 + i * 0.6) * 18,
        -24 - Math.cos(-1.2 + i * 0.6) * 6,
        5,
        12,
        -60 + i * 30,
        '#79b95c',
      );
    face(c, 0, 4, 0.9);
  }),
  lemon: S('檸檬', '#ffd94f', (c, a) => {
    blob(c, 0, 0, 40, 30, -20, a);
    blob(c, 38, -14, 8, 6, -20, a);
    blob(c, -38, 14, 6, 5, -20, a);
    shine(c, -16, -14, 6, -30);
    face(c, 0, 0, 1);
  }),
  cake: S('蛋糕', '#ffb7c8', (c, a) => {
    c.fillStyle = '#fff3dd';
    c.beginPath();
    c.roundRect(-36, 0, 72, 38, 8);
    c.fill();
    c.fillStyle = a;
    c.beginPath();
    c.moveTo(-38, 10);
    c.lineTo(-38, -6);
    c.quadraticCurveTo(0, -22, 38, -6);
    c.lineTo(38, 10);
    for (let i = 3; i >= 0; i--) c.arc(-38 + 19 * i + 9.5, 10, 9.5, 0, PI);
    c.fill();
    face(c, 0, 25, 0.8);
    berry(c, 0, -26, 11, '#ef4d63');
    blob(c, -5, -38, 6, 3, -30, '#79b95c');
    blob(c, 5, -38, 6, 3, 30, '#79b95c');
  }),
  donut: S('甜甜圈', '#ff9ebd', (c, a) => {
    c.fillStyle = '#e9b878';
    c.beginPath();
    c.arc(0, 0, 42, 0, PI * 2);
    c.arc(0, 0, 13, 0, PI * 2, true);
    c.fill();
    c.fillStyle = a;
    c.beginPath();
    for (let i = 0; i <= 72; i++) {
      const t = (i / 72) * PI * 2;
      const r = 36 + Math.sin(t * 9) * 2.4;
      c.lineTo(Math.sin(t) * r, Math.cos(t) * r);
    }
    c.closePath();
    c.moveTo(15, 0);
    c.arc(0, 0, 15.5, 0, PI * 2, true);
    c.fill();
    const k = ['#fff', '#ffe07a', '#8fd8f0', '#b8a2f0'];
    for (let i = 0; i < 16; i++) {
      const t = i * 2.4;
      const r = 21 + ((i * 7) % 11);
      line(c, 3.4, k[i % 4] as string, () => {
        c.moveTo(Math.sin(t) * r, Math.cos(t) * r);
        c.lineTo(Math.sin(t) * r + Math.cos(i * 5) * 5, Math.cos(t) * r + Math.sin(i * 5) * 5);
      });
    }
  }),
  candy: S('糖果', '#8ec9f5', (c, a) => {
    c.save();
    c.rotate(-0.4);
    for (const s of [-1, 1])
      poly(
        c,
        [
          [s * 22, 0],
          [s * 47, -18],
          [s * 42, 0],
          [s * 47, 18],
        ],
        tint(a, -0.14),
      );
    blob(c, 0, 0, 27, 25, 0, a);
    c.save();
    c.beginPath();
    c.ellipse(0, 0, 27, 25, 0, 0, PI * 2);
    c.clip();
    for (const x of [-20, 0, 20])
      line(c, 7, 'rgba(255,255,255,.8)', () => {
        c.moveTo(x - 9, -30);
        c.quadraticCurveTo(x + 7, 0, x - 5, 30);
      });
    c.restore();
    c.restore();
  }),
  icecream: S('冰淇淋', '#a8e0cf', (c, a) => {
    poly(
      c,
      [
        [-20, 4],
        [20, 4],
        [0, 47],
      ],
      '#e6b071',
    );
    line(c, 2, '#c98d4c', () => {
      c.moveTo(-12, 20);
      c.lineTo(8, 6);
      c.moveTo(-5, 34);
      c.lineTo(16, 12);
      c.moveTo(-14, 8);
      c.lineTo(6, 32);
    });
    blob(c, -13, -2, 18, 16, 0, '#ffc0d0');
    blob(c, 13, -2, 18, 16, 0, '#fff0bd');
    blob(c, 0, -20, 21, 20, 0, a);
    face(c, 0, -18, 0.75);
    berry(c, 3, -42, 6, '#ef4d63');
  }),
  cat: S('貓咪', '#fff6ee', (c, a) =>
    animal(c, a, () => {
      for (const s of [-1, 1]) {
        poly(
          c,
          [
            [s * 38, 4],
            [s * 37, -36],
            [s * 9, -20],
          ],
          a,
        );
        poly(
          c,
          [
            [s * 32, -8],
            [s * 32, -26],
            [s * 18, -18],
          ],
          '#ffb9c2',
        );
      }
    }),
  ),
  rabbit: S('兔子', '#ffe3ea', (c, a) =>
    animal(c, a, () => {
      for (const s of [-1, 1]) {
        blob(c, s * 16, -28, 9, 23, s * 8, a);
        blob(c, s * 16, -27, 4.5, 16, s * 8, '#ff9fb4');
      }
    }),
  ),
  bear: S('小熊', '#d29d6c', (c, a) =>
    animal(c, a, () => {
      for (const s of [-1, 1]) {
        blob(c, s * 29, -21, 14, 14, 0, a);
        blob(c, s * 29, -20, 7.5, 7.5, 0, '#f3d3b0');
      }
    }),
  ),
  paw: S('腳印', '#e79a8c', (c, a) => {
    c.fillStyle = a;
    c.beginPath();
    c.moveTo(0, -4);
    c.bezierCurveTo(20, -4, 34, 20, 24, 33);
    c.bezierCurveTo(15, 42, 8, 32, 0, 32);
    c.bezierCurveTo(-8, 32, -15, 42, -24, 33);
    c.bezierCurveTo(-34, 20, -20, -4, 0, -4);
    c.fill();
    for (const [x, y, t] of [
      [-34, -4, -24],
      [-14, -27, -8],
      [14, -27, 8],
      [34, -4, 24],
    ] as const)
      blob(c, x, y, 9.5, 13, t, a);
  }),
  cloud: S('雲', '#ffffff', (c, a) => {
    c.fillStyle = a;
    cloud(c, -2, 1.12);
    face(c, 0, 6, 1);
  }),
  rainbow: S('彩虹', '#ff9aa8', (c, a) => {
    for (const [i, k] of [a, '#ffc98a', '#fff0a0', '#a5e0b4', '#a0cdf5', '#c6aef0'].entries())
      line(c, 6.4, k, () => c.arc(0, 20, 41 - i * 6, PI, 0));
    for (const s of [-1, 1]) {
      c.save();
      c.translate(s * 27, 22);
      c.fillStyle = '#fff';
      cloud(c, 0, 0.48);
      c.restore();
    }
  }),
  sun: S('太陽', '#ffc24a', (c, a) => {
    ray(c, 12, 32, 44, 7, a);
    blob(c, 0, 0, 28, 28, 0, tint(a, 0.18));
    face(c, 0, -2, 1);
  }),
  moon: S('月亮', '#ffdc7a', (c, a) => {
    c.fillStyle = a;
    c.beginPath();
    c.arc(0, 0, 40, PI * 0.28, PI * 1.62);
    c.bezierCurveTo(-22, -20, -14, 26, 25, 31);
    c.fill();
    c.fillStyle = '#fff3c4';
    star(c, 21, -12, 12);
    c.fill();
    blob(c, -22, 0, 2.6, 3.2, 0, INK);
    blob(c, -20, 12, 5, 3, 20, 'rgba(255,120,130,.5)');
  }),
  bolt: S('閃電', '#ffd23f', (c, a) =>
    poly(
      c,
      [
        [10, -46],
        [-28, 8],
        [-4, 8],
        [-12, 46],
        [28, -12],
        [3, -12],
      ],
      a,
    ),
  ),
  note: S('音符', '#8a76e0', (c, a) => {
    line(c, 6.5, a, () => {
      c.moveTo(-17, 26);
      c.lineTo(-17, -28);
      c.lineTo(27, -38);
      c.lineTo(27, 16);
    });
    line(c, 9, a, () => {
      c.moveTo(-15, -16);
      c.lineTo(25, -25);
    });
    blob(c, -26, 28, 13, 10, -18, a);
    blob(c, 18, 18, 13, 10, -18, a);
  }),
  butterfly: S('蝴蝶', '#9db8f7', (c, a) => {
    for (const s of [-1, 1]) {
      blob(c, s * 23, -13, 22, 18, s * -32, a);
      blob(c, s * 17, 18, 15, 13, s * 38, tint(a, 0.25));
      blob(c, s * 25, -15, 9, 7, s * -32, 'rgba(255,255,255,.7)');
      line(c, 2.4, INK, () => {
        c.moveTo(0, -20);
        c.quadraticCurveTo(s * 4, -36, s * 13, -40);
      });
    }
    blob(c, 0, 0, 4.4, 22, 0, INK);
  }),
  wings: S('翅膀', '#ffffff', (c, a) => {
    for (const s of [-1, 1])
      for (const [i, [x, y, r, t]] of (
        [
          [34, -14, 22, -38],
          [31, 0, 18, -18],
          [26, 12, 14, 4],
        ] as const
      ).entries()) {
        blob(c, s * x * 0.86, y, r, 8.6, s * t, i % 2 ? tint(a, -0.06) : a);
        line(c, 1.3, 'rgba(120,120,170,.35)', () => {
          c.ellipse(s * x * 0.86, y, r, 8.6, (s * t * PI) / 180, 0.2, PI - 0.2);
        });
      }
  }),
  halo: S('光環', '#ffd95c', (c, a) => {
    line(c, 9, a, () => c.ellipse(0, 0, 38, 14, 0, 0, PI * 2));
    line(c, 2.6, '#fff7d0', () => c.ellipse(0, -2, 38, 13, 0, PI * 1.1, PI * 1.6));
  }),
  catears: S('貓耳', '#4d4452', (c, a) => {
    for (const s of [-1, 1]) {
      poly(
        c,
        [
          [s * 46, 25],
          [s * 38, -27],
          [s * 8, 6],
        ],
        a,
      );
      poly(
        c,
        [
          [s * 38, 12],
          [s * 34, -12],
          [s * 20, 3],
        ],
        '#ffb0c0',
      );
    }
  }),
  blush: S(
    '腮紅',
    '#ff8aa0',
    (c, a) => {
      for (const s of [-1, 1]) {
        blob(c, s * 30, 0, 16, 10, 0, `${a}99`);
        line(c, 2.6, tint(a, -0.18), () => {
          for (const k of [-6, 0, 6]) {
            c.moveTo(s * 30 + k + 2, -5);
            c.lineTo(s * 30 + k - 2, 5);
          }
        });
      }
    },
    true,
  ),
  anger: S('生氣', '#ea4f5a', (c, a) => {
    for (let i = 0; i < 4; i++) {
      c.save();
      c.rotate((i * PI) / 2);
      line(c, 10, a, () => {
        c.moveTo(9, -36);
        c.quadraticCurveTo(10, -10, 36, -9);
      });
      c.restore();
    }
  }),
  drop: S('汗', '#7cc8f5', (c, a) => {
    c.fillStyle = a;
    c.beginPath();
    c.moveTo(4, -42);
    c.bezierCurveTo(32, -2, 32, 40, 0, 40);
    c.bezierCurveTo(-32, 40, -28, 2, 4, -42);
    c.fill();
    shine(c, -10, 14, 6, 70);
  }),
  bang: S('驚嘆號', '#ff6b5e', (c, a) => {
    c.save();
    c.rotate(0.16);
    c.fillStyle = a;
    c.beginPath();
    c.moveTo(-13, -40);
    c.quadraticCurveTo(0, -48, 13, -40);
    c.lineTo(6, 12);
    c.quadraticCurveTo(0, 18, -6, 12);
    c.closePath();
    c.fill();
    blob(c, 0, 33, 9.5);
    c.restore();
  }),
  ask: S('問號', '#6f8df0', (c, a) => {
    line(c, 14, a, () => {
      c.moveTo(-19, -19);
      c.bezierCurveTo(-18, -44, 24, -44, 20, -16);
      c.quadraticCurveTo(17, -2, 1, 2);
      c.lineTo(1, 12);
    });
    blob(c, 1, 35, 8.5, 8.5, 0, a);
  }),
  zzz: S('睡著', '#8f8bd8', (c, a) => {
    for (const [x, y, r] of [
      [-22, 22, 14],
      [4, -2, 11],
      [24, -24, 8],
    ] as const)
      line(c, r * 0.5, a, () => {
        c.moveTo(x - r, y - r);
        c.lineTo(x + r, y - r);
        c.lineTo(x - r, y + r);
        c.lineTo(x + r, y + r);
      });
  }),
  camera: S('相機', '#ffb3c6', (c, a) => {
    c.fillStyle = tint(a, -0.12);
    c.beginPath();
    c.roundRect(-16, -32, 32, 18, 6);
    c.fill();
    c.fillStyle = a;
    c.beginPath();
    c.roundRect(-42, -22, 84, 55, 13);
    c.fill();
    blob(c, 0, 6, 20, 20, 0, '#fff');
    blob(c, 0, 6, 15, 15, 0, '#5b5470');
    blob(c, -5, 1, 5, 4, -30, 'rgba(255,255,255,.8)');
    blob(c, 30, -11, 4.5, 4.5, 0, '#ffe58a');
  }),
  d20: S('二十面骰', '#8a6fd8', (c, a) => {
    const p = Array.from(
      { length: 6 },
      (_, i) => [Math.sin((i / 6) * PI * 2) * 44, -Math.cos((i / 6) * PI * 2) * 44] as const,
    );
    poly(c, p, a);
    const t = [
      [0, -26],
      [-24, 16],
      [24, 16],
    ] as const;
    poly(c, t, tint(a, 0.22));
    line(c, 2.6, tint(a, 0.6), () => {
      const [u, l, r] = t;
      for (const [q, w] of [
        [u, p[0]],
        [u, p[1]],
        [u, p[5]],
        [l, p[5]],
        [l, p[4]],
        [l, p[3]],
        [r, p[1]],
        [r, p[2]],
        [r, p[3]],
        [u, l],
        [l, r],
        [r, u],
      ] as const) {
        if (!w) continue;
        c.moveTo(q[0], q[1]);
        c.lineTo(w[0], w[1]);
      }
    });
    c.fillStyle = '#fff';
    c.font = "900 20px 'Noto Sans TC', sans-serif";
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('20', 0, 5);
  }),
  sword: S('劍', '#9fc4e8', (c, a) => {
    c.save();
    c.rotate(PI / 4);
    poly(
      c,
      [
        [-7, 14],
        [-7, -36],
        [0, -48],
        [7, -36],
        [7, 14],
      ],
      a,
    );
    poly(
      c,
      [
        [0, 14],
        [0, -48],
        [7, -36],
        [7, 14],
      ],
      tint(a, 0.4),
    );
    c.fillStyle = '#e8b54a';
    c.beginPath();
    c.roundRect(-20, 12, 40, 8, 4);
    c.fill();
    c.fillStyle = '#8a5a48';
    c.fillRect(-4, 20, 8, 18);
    blob(c, 0, 41, 6.5, 6.5, 0, '#e8b54a');
    c.restore();
  }),
  ghost: S('幽靈', '#ffffff', (c, a) => {
    c.fillStyle = a;
    c.beginPath();
    c.moveTo(-32, 38);
    c.lineTo(-32, -6);
    c.bezierCurveTo(-32, -52, 32, -52, 32, -6);
    c.lineTo(32, 38);
    for (let i = 2; i >= 0; i--) c.quadraticCurveTo(-32 + (i + 0.5) * 21.3, 22, -32 + i * 21.3, 38);
    c.fill();
    face(c, 0, -8, 1.15);
  }),
  tape: S(
    '紙膠帶',
    '#ffd0dc',
    (c, a) => {
      c.fillStyle = `${a}d9`;
      c.beginPath();
      c.moveTo(-48, -12);
      for (let i = 0; i <= 6; i++) c.lineTo(48 + (i % 2 ? -3 : 0), -12 + i * 4);
      for (let i = 6; i >= 0; i--) c.lineTo(-48 + (i % 2 ? 3 : 0), -12 + i * 4);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.65)';
      for (let i = 0; i < 9; i++)
        for (const j of [0, 1]) {
          c.beginPath();
          c.arc(-41 + i * 10.4 + j * 5, -5 + j * 10, 2.3, 0, PI * 2);
          c.fill();
        }
    },
    true,
  ),
} as const satisfies Record<string, Def>;
export type StickerId = keyof typeof STICKER_LIST;
export const STICKERS = Object.keys(STICKER_LIST) as StickerId[];

const made = new Map<string, HTMLCanvasElement>();
/** 做好一張貼紙（含白邊）的圖；邊長 = 128 個單位 */
const SPAN = 128;
function art(id: StickerId, color: string, side: number): HTMLCanvasElement {
  const key = `${id}|${color}|${side}`;
  const hit = made.get(key);
  if (hit) return hit;
  const def = STICKER_LIST[id] as Def;
  const page = () => {
    const c = document.createElement('canvas');
    c.width = c.height = side;
    const x = c.getContext('2d') as CanvasRenderingContext2D;
    x.setTransform(side / SPAN, 0, 0, side / SPAN, side / 2, side / 2);
    return [c, x] as const;
  };
  const [pic, p] = page();
  def.draw(p, color);
  let out = pic;
  if (!def.bare) {
    const [white, w] = page();
    w.setTransform(1, 0, 0, 1, 0, 0);
    const r = (5.4 * side) / SPAN;
    for (let i = 0; i < 28; i++)
      w.drawImage(pic, Math.sin((i / 28) * PI * 2) * r, Math.cos((i / 28) * PI * 2) * r);
    w.globalCompositeOperation = 'source-in';
    w.fillStyle = '#fff';
    w.fillRect(0, 0, side, side);
    const [all, a] = page();
    a.setTransform(1, 0, 0, 1, 0, 0);
    a.shadowColor = 'rgba(70,40,60,.28)';
    a.shadowBlur = side * 0.022;
    a.shadowOffsetY = side * 0.008;
    a.drawImage(white, 0, 0);
    a.shadowColor = 'transparent';
    a.drawImage(pic, 0, 0);
    out = all;
  }
  if (made.size > 160) made.delete(made.keys().next().value as string);
  made.set(key, out);
  return out;
}
/** 畫在原點，size＝寬；px＝現在一個單位大約幾個像素（決定要做多細） */
export function drawSticker(c: Ctx, id: StickerId, color: string, size: number, px = 1): void {
  const k = (size / 100) * SPAN;
  const need = k * Math.max(px, Math.hypot(c.getTransform().a, c.getTransform().b));
  const side = need > 700 ? 1024 : need > 340 ? 640 : need > 150 ? 320 : 160;
  c.imageSmoothingQuality = 'high';
  c.drawImage(art(id, color, side), -k / 2, -k / 2, k, k);
}
