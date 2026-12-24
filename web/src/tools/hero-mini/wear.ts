/** 衣服、盔甲、帽子、背上的東西。都是把身體的形狀胖一圈，再加上花紋與邊。單位公分。 */
import { SIDES, signOf } from '@/core/doll/skeleton';
import {
  ball,
  box,
  chain,
  clip,
  drum,
  egg,
  type Frame,
  grown,
  type Hoop,
  minus,
  moved,
  type P3,
  plate,
  ring,
  type Shape,
  shell,
  spin,
  stick,
  toLocal,
  toWorld,
  tube,
  union,
} from '@/core/sdf';
import {
  belly,
  bust,
  type Form,
  footOf,
  foreArm,
  handOf,
  pelvis,
  shinOf,
  thighOf,
  toesOf,
  torso,
  upperArm,
} from './body';
import { headFrame } from './head';
import { dice, type Kit, type Tone } from './kit';
import type { Rig } from './rig';

export const TOPS = [
  'tunic',
  'shirt',
  'vest',
  'leather',
  'scale',
  'chain',
  'plate',
  'robe',
  'coat',
  'fur',
  'wrap',
  'bare',
] as const;
export type Top = (typeof TOPS)[number];
export const BOTTOMS = [
  'pants',
  'loose',
  'shorts',
  'skirt',
  'gown',
  'tabard',
  'tasset',
  'pelt',
] as const;
export type Bottom = (typeof BOTTOMS)[number];
export const SHOES = ['boots', 'tall', 'plate', 'shoes', 'furred', 'bare'] as const;
export type Shoes = (typeof SHOES)[number];
export const GLOVES = ['none', 'gloves', 'bracer', 'gauntlet', 'wraps'] as const;
export type Gloves = (typeof GLOVES)[number];
export const SHOULDERS = ['none', 'leather', 'plate', 'round', 'spiked', 'fur', 'cloth'] as const;
export type Shoulders = (typeof SHOULDERS)[number];
export const BELTS = ['none', 'belt', 'pouches', 'sash', 'rope', 'skulls'] as const;
export type Belt = (typeof BELTS)[number];
export const BACKS = [
  'none',
  'cape',
  'torn',
  'pack',
  'quiver',
  'blade',
  'feather',
  'bat',
  'scroll',
] as const;
export type Back = (typeof BACKS)[number];
export const HATS = [
  'none',
  'hood',
  'wizard',
  'brim',
  'tricorn',
  'cap',
  'great',
  'horned',
  'winged',
  'crown',
  'circlet',
  'bandana',
] as const;
export type Hat = (typeof HATS)[number];

/** 表面的花紋：fn 是往外凸多少 */
const relief = (
  s: Shape,
  fn: (x: number, y: number, z: number) => number,
  most: number,
): Shape => ({
  f: (x, y, z) => {
    const d = s.f(x, y, z);
    return d > most * 3 ? d - most : (d - fn(x, y, z)) * 0.8;
  },
  at: s.at,
  r: s.r + most,
});
/** 鎖甲：一格一格的小環 */
const links = (x: number, y: number, z: number) => {
  const a = Math.atan2(x, z) * 9;
  return (
    0.42 *
    Math.abs(Math.sin(y * 1.55) * Math.cos(a + (Math.floor((y * 1.55) / Math.PI) & 1) * 1.57))
  );
};
/** 鱗片：一排一排交錯 */
const scales = (x: number, y: number, z: number) => {
  const row = y / 3.4;
  const i = Math.floor(row);
  const a = Math.atan2(x, z) * 5.6 + (i & 1) * 0.5;
  const u = (a - Math.floor(a) - 0.5) * 2;
  const v = row - i;
  return v > Math.abs(u) ** 2.4 * 0.62 ? 0.95 * (1 - v) : 0;
};
/** 毛：亂亂的一束一束 */
const tufts = (x: number, y: number, z: number) => {
  const a = Math.atan2(x, z) * 6 + 0.7 * Math.sin(y * 0.33);
  const i = Math.floor(a);
  const h = Math.sin(i * 12.99) * 43.7;
  const v = y / 5.2 + (h - Math.floor(h));
  const w = v - Math.floor(v);
  const u = Math.abs(a - i - 0.5) * 2;
  return 1.3 * Math.max(0, w > u ** 2 * 0.5 ? 1 - w * 0.9 : 0.15);
};
/** 布的皺摺：往下的斜線 */
const creases = (x: number, y: number, z: number) =>
  0.45 * Math.max(0, Math.sin(y * 0.75 + x * 0.5 + Math.sin(z * 0.5) * 1.3));

const sides = SIDES;
const T = (r: Rig) => r.body.limb / 100;

/** 腿在每個高度佔多寬（骨盆座標、地面是 0） */
function legRoom(
  r: Rig,
  fr: Frame,
  with_: readonly ('thigh' | 'shin' | 'foot')[],
): (y: number) => [number, number, number, number] {
  const pts: { p: P3; r: number }[] = [];
  const add = (a: P3, b: P3, ra: number, rb: number) => {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push({
        p: [0, 1, 2].map((j) => (a[j] as number) * (1 - t) + (b[j] as number) * t) as unknown as P3,
        r: ra * (1 - t) + rb * t,
      });
    }
  };
  for (const s of sides) {
    const at = (j: 'thigh' | 'shin' | 'foot', p: P3) => toLocal(fr, r.at(`${j}${s}`, p));
    if (with_.includes('thigh'))
      add(at('thigh', [0, 0, 0]), at('shin', [0, 0, 0]), 8.6 * T(r), 6 * T(r));
    if (with_.includes('shin'))
      add(at('shin', [0, 0, 0]), at('foot', [0, 0, 0]), 6 * T(r), 4.6 * T(r));
    if (with_.includes('foot')) add(at('foot', [0, -4, -5]), at('foot', [0, -5, 10]), 4, 4);
  }
  return (y) => {
    const near = pts.filter((v) => Math.abs(v.p[1] - y) < 5 + v.r * 0.5);
    if (!near.length) return [0, 0, 0, 0];
    return [
      Math.min(...near.map((v) => v.p[0] - v.r)),
      Math.max(...near.map((v) => v.p[0] + v.r)),
      Math.min(...near.map((v) => v.p[2] - v.r)),
      Math.max(...near.map((v) => v.p[2] + v.r)),
    ];
  };
}
/** 裙子、袍子的下襬：從腰垂下來，把兩條腿都包進去 */
function skirtOf(
  r: Rig,
  {
    hem,
    flare,
    folds,
    deep,
    by = 1.6,
    lift = 0,
  }: { hem: number; flare: number; folds: number; deep: number; by?: number; lift?: number },
): Shape {
  const fr = r.ground;
  const waist = toLocal(fr, r.at('waist', [0, 2, 0]));
  const hip = toLocal(fr, r.at('hips', [0, 0, 0]));
  const k = r.body.hip / 100;
  const room = legRoom(r, fr, ['thigh', 'shin']);
  /* 褲子與大腿也要包進去 */
  by += 0.9;
  const side = Math.max(16.4 * k, 9 * (0.4 + 0.6 * k) + 8.8 * T(r)) + by;
  const top = waist[1] + lift;
  const low = Math.min(top - 14, hem);
  const n = 8;
  const hoops: Hoop[] = [
    [
      top,
      12.8 * (r.body.waist / 100) + by,
      waist[2] + 9 * k + by,
      waist[2] - 8.4 * k - by,
      waist[0],
    ],
    [Math.max(low + 6, hip[1]), side, hip[2] + 9.8 * k + by, hip[2] - 11.4 * k - by, hip[0]],
  ];
  let [w, f, b, x] = [16.4 * k + by, hip[2] + 9.8 * k + by, hip[2] - 11.4 * k - by, hip[0]];
  const start = Math.max(low + 6, hip[1]);
  for (let i = 1; i <= n; i++) {
    const y = start + ((low - start) * i) / n;
    const step = ((start - low) / n) * flare;
    const [x0, x1, z0, z1] = room(y);
    const left = Math.min(x - w - step, x0 - by);
    const right = Math.max(x + w + step, x1 + by);
    w = (right - left) / 2;
    x = (right + left) / 2;
    f = Math.max(f + step, z1 + by);
    b = Math.min(b - step * 1.15, z0 - by);
    hoops.push([y, w, f, b, x]);
  }
  return tube(hoops.reverse(), {
    end: 0.8,
    steep: 1.3,
    wave: (a, t) => {
      const v = 1 - t;
      return (
        deep * v * (0.62 * Math.sin(a * folds + 0.6) + 0.38 * Math.sin(a * (folds * 1.7 + 0.3) + 2))
      );
    },
  });
}

/** 上衣的下襬：蓋住褲子的上半。open：前面打開（外套） */
function hemOf(
  k: Kit,
  r: Rig,
  tone: Tone,
  low: number,
  o: {
    by?: number;
    open?: boolean;
    skin?: (s: Shape) => Shape;
    flare?: number;
    folds?: number;
  } = {},
): void {
  const y = toLocal(r.ground, r.at('hips'))[1] * low;
  const s = skirtOf(r, {
    hem: y,
    flare: o.flare ?? 0.12,
    folds: o.folds ?? 8,
    deep: o.open ? 1.8 : 0.9,
    by: o.by ?? 1.6,
  });
  const mid = toLocal(r.ground, r.at('hips'));
  const cut = o.open
    ? clip(shell(s, 3), (x, v, z) =>
        z > mid[2] ? 3.4 + Math.max(0, mid[1] + 6 - v) * 0.26 - Math.abs(x - mid[0]) : -1,
      )
    : s;
  k.put(r.ground, (o.skin ?? ((v: Shape) => v))(cut), tone, { g: 'hem' });
  /* 腿頂到布的地方也是布的顏色 */
  k.put(r.ground, grown(cut, 2.4), tone, { mode: 'paint' });
}

/** 上衣的軀幹：三節一起，邊緣融在一起 */
function shellTorso(
  k: Kit,
  r: Rig,
  form: Form,
  tone: Tone,
  by: number,
  { g = 'top', low = true, neck = 27.6, skin = (s: Shape) => s } = {},
): void {
  const open = moved(egg([0, 0, 0], [8.6 + by * 0.4, 9, 8]), [0, neck + 7.4, 2.6], spin(16, 0, 0));
  const chest =
    form === 'f'
      ? union([torso(r, by), bust(r, by)], 3)
      : union(
          [torso(r, by), ...[1, -1].map((s) => egg([7 * s, 18, 6.4], [7 + by, 5 + by, 4.6 + by]))],
          2,
        );
  k.put(r.frame('chest'), skin(minus(chest, open, 0.6)), tone, { g, k: 3 });
  k.put(r.frame('waist'), skin(belly(r, by)), tone, { g, k: 3 });
  if (low) k.put(r.frame('hips'), skin(pelvis(r, by)), tone, { g, k: 3 });
  /* 肩膀 */
  for (const s of sides)
    k.put(
      r.frame(`arm${s}`),
      stick([0, 0.4, 0], [-7 * signOf(s), 3.4, -1], 5 * T(r) + by * 0.8, 4.6 * T(r) + by),
      tone,
      { g, k: 3 },
    );
}
type Sleeve = 'none' | 'short' | 'long' | 'wide';
function sleeves(
  k: Kit,
  r: Rig,
  kind: Sleeve,
  tone: Tone,
  by: number,
  skin = (s: Shape) => s,
  cuff?: Tone,
): void {
  if (kind === 'none') return;
  const L = r.m.upper;
  const F = r.m.fore;
  const t = T(r);
  for (const s of sides) {
    const g = `sleeve${s}`;
    const up = upperArm(r, s, by);
    if (kind === 'short') {
      k.put(r.frame(`arm${s}`), skin(clip(grown(up, 0.5), (_x, y) => -y - L * 0.62)), tone, {
        g,
        k: 1,
      });
      continue;
    }
    k.put(r.frame(`arm${s}`), skin(up), tone, { g, k: 1.6 });
    if (kind === 'long') {
      k.put(r.frame(`fore${s}`), skin(clip(foreArm(r, by), (_x, y) => -y - F * 0.93)), tone, {
        g,
        k: 1.6,
      });
      if (cuff) k.put(r.frame(`fore${s}`), ring([0, -F * 0.9, 0], 3 * t + by, 0.9, 1.5), cuff);
      continue;
    }
    /* 寬袖子：袖口往地上垂 */
    const wrist = r.at(`fore${s}`, [0, -F * 0.86, 0]);
    const fr = r.frame(`fore${s}`);
    const down = toLocal({ ...fr, p: [0, 0, 0], s: 1 }, [0, -1, 0]);
    const drop = 11;
    const a: P3 = [0, -F * 0.1, 0];
    const b: P3 = [0, -F * 0.86, 0];
    const lowEnd: P3 = [b[0] + down[0] * drop, b[1] + down[1] * drop * 0.4, b[2] + down[2] * drop];
    void wrist;
    const cone = union(
      [stick(a, b, 4.4 * t + by, 5.4 * t + by), stick([0, -F * 0.45, 0], lowEnd, 4 * t, 3.4)],
      4,
    );
    k.put(
      fr,
      minus(
        cone,
        stick([0, -F * 0.8, 0], [lowEnd[0] * 0.8, lowEnd[1] - 7, lowEnd[2] * 0.8], 3 * t, 4.4),
        0.4,
      ),
      tone,
      { g, k: 1.6 },
    );
    if (cuff) k.put(fr, stick(b, lowEnd, 5.6 * t + by, 3.7), cuff, { mode: 'paint' });
  }
}

export function putTop(k: Kit, r: Rig, top: Top, form: Form, bottom: Bottom): void {
  /* 外面還有裙子、甲片：下襬收進去 */
  const skirted =
    bottom === 'skirt' || bottom === 'gown' || bottom === 'pelt' || bottom === 'tasset';
  const chest = r.frame('chest');
  const c = r.body.chest / 100;
  const d = 0.35 + 0.65 * c;
  const cloth = (s: Shape) => relief(s, creases, 0.45);
  switch (top) {
    case 'bare':
      if (form === 'f') putTop(k, r, 'tunic', form, bottom);
      return;
    case 'tunic':
      shellTorso(k, r, form, 'main', 1.1, { skin: cloth });
      sleeves(k, r, 'short', 'main', 1.2, cloth);
      if (!skirted) hemOf(k, r, 'main', 0.7);
      break;
    case 'shirt':
      shellTorso(k, r, form, 'main', 1.1, { skin: cloth, low: false });
      sleeves(k, r, 'long', 'main', 1.4, cloth, 'second');
      k.put(chest, ring([0, 30.6, -0.8], 6.4, 1.1, 1.2), 'second');
      break;
    case 'vest':
      shellTorso(k, r, form, 'light', 1, { skin: cloth, low: false });
      sleeves(k, r, 'long', 'light', 1.6, cloth);
      shellTorso(k, r, form, 'main', 1.9, { g: 'vest', neck: 21, low: false });
      for (let i = 0; i < 4; i++)
        k.put(
          chest,
          ball([0, 14 - i * 5, 12.4 * d + (form === 'f' && i < 1 ? 2.6 : 0)], 1),
          'trim',
        );
      break;
    case 'leather':
      shellTorso(k, r, form, 'light', 0.8, { g: 'under', skin: cloth });
      sleeves(k, r, 'long', 'light', 1.2, cloth);
      shellTorso(k, r, form, 'leather', 2, { neck: 25 });
      if (!skirted) hemOf(k, r, 'leather', 0.76, { by: 2.2, folds: 12 });
      for (const y of [4, 11, 18])
        for (const s of [1, -1])
          k.put(chest, box([10.4 * s * c, y, 8.6 * d], [2.4, 0.9, 5], 0.6), 'trim');
      for (const s of [1, -1])
        k.put(chest, stick([4 * s, 27, 8 * d], [9 * s * c, -2, 9.4 * d], 1.1), 'dark', {
          mode: 'paint',
        });
      break;
    case 'scale':
      shellTorso(k, r, form, 'light', 0.8, { g: 'under' });
      sleeves(k, r, 'long', 'light', 1, cloth);
      shellTorso(k, r, form, 'metal', 1.6, { skin: (s) => relief(s, scales, 0.95) });
      sleeves(k, r, 'short', 'metal', 1.7, (s) => relief(s, scales, 0.95));
      if (!skirted) hemOf(k, r, 'metal', 0.7, { by: 1.8, skin: (s) => relief(s, scales, 0.95) });
      break;
    case 'chain':
      shellTorso(k, r, form, 'metal', 1.4, { skin: (s) => relief(s, links, 0.42) });
      sleeves(k, r, 'long', 'metal', 1.5, (s) => relief(s, links, 0.42));
      if (!skirted) hemOf(k, r, 'metal', 0.62, { by: 1.8, skin: (s) => relief(s, links, 0.42) });
      k.put(chest, ring([0, 30.4, -0.8], 6.6, 1.2, 1.3), 'leather');
      break;
    case 'plate': {
      shellTorso(k, r, form, 'dark', 1, { g: 'under', skin: (s) => relief(s, links, 0.42) });
      sleeves(k, r, 'long', 'dark', 1.1, (s) => relief(s, links, 0.42));
      const open = egg([0, 35, 2], [9.4, 7.6, 8.6]);
      const front = union(
        [
          torso(r, 2),
          form === 'f'
            ? egg([0, 14.6, 7.4 * d], [13 * c, 7.6, 7.2])
            : egg([0, 15.5, 6.4 * d], [14.4 * c, 9.6, 7.6]),
        ],
        3,
      );
      k.put(
        chest,
        clip(minus(front, open, 0.6), (_x, y) => 1 - y),
        'metal',
        { g: 'plate', k: 0.6 },
      );
      k.put(chest, stick([0, 24, 11.6 * d], [0, 3, 12.6 * d], 1.1), 'metal', {
        g: 'plate',
        k: 1.6,
      });
      k.put(
        chest,
        minus(
          clip(grown(front, 0.8), (_x, y) => Math.abs(y - 1.4) - 1),
          torso(r, 0.4),
        ),
        'trim',
      );
      k.put(chest, clip(minus(grown(front, 0.7), open), grown(open, 1.5).f), 'trim');
      /* 肚子的層層甲片 */
      for (const [i, y] of [10, 5.6, 1.2].entries())
        k.put(
          r.frame('waist'),
          clip(belly(r, 2.4 + i * 0.35), (_x, v) => Math.abs(v - y) - 2.1),
          'metal',
        );
      for (const s of sides)
        k.put(
          r.frame(`fore${s}`),
          union(
            [
              ball([0, 0, -0.6], 5 * T(r) + 0.6),
              stick([0, 0, -2], [4 * signOf(s), 0, -5], 1.6, 0.6),
            ],
            1,
          ),
          'metal',
        );
      break;
    }
    case 'robe':
      shellTorso(k, r, form, 'main', 1.7, { skin: cloth, neck: 24 });
      sleeves(k, r, 'wide', 'main', 1.7, cloth, 'trim');
      k.put(
        chest,
        clip(torso(r, 0.9), (_x, y) => 18 - y),
        'light',
        { g: 'under' },
      );
      for (const s of [1, -1])
        k.put(
          chest,
          stick(
            [7.4 * s, 29.6, 3],
            [0.6 * s, 13 - (form === 'f' ? 2 : 0), 13.4 * d + (form === 'f' ? 1.2 : 0)],
            1.5,
            1.3,
          ),
          'trim',
          { g: 'lapel', k: 0.4 },
        );
      break;
    case 'coat':
      shellTorso(k, r, form, 'light', 0.9, { g: 'under' });
      k.put(chest, stick([0, 27, 6.4], [0, 14, 12 * d], 1.7, 2.4), 'second', { g: 'tie', k: 0.4 });
      shellTorso(k, r, form, 'main', 2, { neck: 19 });
      sleeves(k, r, 'long', 'main', 1.7, cloth, 'trim');
      hemOf(k, r, 'main', 0.36, { by: 3, open: true, flare: 0.2, folds: 7 });
      for (const s of [1, -1]) {
        k.put(
          chest,
          chain(
            [
              [6 * s, 31.4, -4],
              [7.8 * s, 29, 3],
              [4 * s, 15, 12.6 * d],
            ],
            [2.1, 1.9, 1.3],
          ),
          'main',
          { g: `collar${s}`, k: 0.6 },
        );
        for (const y of [9, 3]) k.put(chest, ball([3.6 * s, y, 12.4 * d], 1), 'trim');
      }
      break;
    case 'fur':
      shellTorso(k, r, form, 'leather', 1.4, { neck: 24 });
      if (!skirted) hemOf(k, r, 'leather', 0.74);
      k.put(
        chest,
        relief(
          clip(shell(torso(r, 3.6), 3.4), (x, y) => Math.max(17 - y - Math.abs(x) * 0.5, y - 32)),
          tufts,
          1.3,
        ),
        'light',
      );
      break;
    case 'wrap': {
      if (form === 'f')
        shellTorso(k, r, form, 'light', 0.8, {
          g: 'under',
          skin: (s) => relief(s, (_x, y) => 0.4 * Math.abs(Math.sin(y * 1.1)), 0.4),
          low: false,
        });
      const band = (x: number, y: number, z: number) =>
        Math.abs((x * 0.62 + (y - 15) * 0.78) * 1) - 7.5 + z * 0;
      const wide = form === 'f' ? union([torso(r, 1.6), bust(r, 1.6)], 3) : torso(r, 1.6);
      k.put(chest, relief(clip(wide, band), creases, 0.45), 'main');
      k.put(r.frame('waist'), belly(r, 1.2), 'main', { g: 'top', k: 2 });

      break;
    }
  }
}

export function putBottom(k: Kit, r: Rig, bottom: Bottom, top: Top): void {
  const g = 'pants';
  const cloth = (s: Shape) => relief(s, creases, 0.45);
  const legs = (tone: Tone, by: number, to: 'knee' | 'full', skin = cloth) => {
    k.put(r.frame('hips'), pelvis(r, Math.min(by, 1)), tone, { g, k: 3 });
    for (const s of sides) {
      const L = r.m.thigh;
      const t = thighOf(r, s, by);
      k.put(
        r.frame(`thigh${s}`),
        skin(to === 'knee' ? clip(grown(t, 0.5), (_x, y) => -y - L * 0.72) : t),
        tone,
        { g, k: 2.6 },
      );
      if (to === 'full')
        k.put(
          r.frame(`shin${s}`),
          skin(clip(shinOf(r, by), (_x, y) => -y - r.m.shin * 0.96)),
          tone,
          { g, k: 2.4 },
        );
    }
  };
  const knee = toLocal(r.ground, r.at('hips'))[1] * 0.52;
  switch (bottom) {
    case 'pants':
      legs('second', 0.9, 'full');
      break;
    case 'loose':
      legs('second', 2.6, 'full', (s) => relief(s, (x, y, z) => creases(x, y, z) * 1.9, 0.9));
      break;
    case 'shorts':
      legs('second', 1.2, 'knee');
      break;
    case 'skirt':
      legs('dark', 0.5, 'full');
      k.put(r.ground, skirtOf(r, { hem: knee, flare: 0.24, folds: 11, deep: 1.5 }), 'second', {
        g: 'skirt',
      });
      break;
    case 'gown':
      k.put(
        r.ground,
        skirtOf(r, { hem: 2.4, flare: 0.13, folds: 9, deep: 2.6, by: 2 }),
        top === 'robe' ? 'main' : 'second',
        { g: 'skirt' },
      );
      /* 往前站的那條腿會頂到布：把布順順地撐起來 */
      for (const s of sides)
        k.put(r.frame(`thigh${s}`), thighOf(r, s, 1.3), top === 'robe' ? 'main' : 'second', {
          g: 'skirt',
          k: 3,
        });
      break;
    case 'tabard': {
      legs('dark', 0.9, 'full');
      const s = skirtOf(r, { hem: knee * 0.62, flare: 0.1, folds: 6, deep: 1.1, by: 2 });
      const strip = shell(s, 2.8);
      const mid = toLocal(r.ground, r.at('hips'));
      const w = 9.4 * (r.body.hip / 100);
      for (const v of [1, -1]) {
        const cut = clip(strip, (x, _y, z) =>
          Math.max(Math.abs(x - mid[0]) - w, -v * (z - mid[2])),
        );
        k.put(r.ground, cut, 'main');
        k.put(
          r.ground,
          clip(grown(s, 1), (x, _y, z) =>
            Math.max(Math.abs(Math.abs(x - mid[0]) - w + 1) - 0.9, -v * (z - mid[2])),
          ),
          'trim',
          { mode: 'paint' },
        );
      }
      break;
    }
    case 'tasset': {
      legs('dark', 1, 'full', (s) => relief(s, links, 0.42));
      const h = r.frame('hips');
      const kk = r.body.hip / 100;
      k.put(
        h,
        clip(pelvis(r, 2.2), (_x, y) => Math.abs(y - 4) - 3.4),
        'metal',
      );
      for (const s of sides) {
        const v = signOf(s);
        const t = r.frame(`thigh${s}`);
        const kl = T(r);
        for (let i = 0; i < 3; i++)
          k.put(
            t,
            clip(grown(thighOf(r, s, 1.9 + i * 0.5), 0), (x, y, z) =>
              Math.max(Math.abs(y + 4.4 + i * 4.6) - 2.8, -(z * 0.8 + x * v * 0.9 + 1.5 * kl)),
            ),
            'metal',
          );
        /* 大腿、膝蓋、小腿 */
        k.put(
          t,
          clip(thighOf(r, s, 1.5), (_x, y) => Math.max(y + r.m.thigh * 0.45, -y - r.m.thigh * 0.9)),
          'metal',
        );
        k.put(
          r.frame(`shin${s}`),
          union(
            [
              egg([0, 0.4, 2.4], [6 * kl, 5.4 * kl, 5 * kl]),
              stick([0, 0.6, 5.4 * kl], [0, 1.4, 8.6 * kl], 1.7, 0.5),
            ],
            1,
          ),
          'metal',
        );
      }
      void kk;
      break;
    }
    case 'pelt': {
      legs('leather', 0.6, 'knee');
      const s = skirtOf(r, { hem: knee * 1.12, flare: 0.2, folds: 7, deep: 2.2, by: 2 });
      k.put(r.ground, relief(s, tufts, 1.3), 'light', { g: 'skirt' });
      break;
    }
  }
}

export function putShoes(k: Kit, r: Rig, shoes: Shoes): void {
  const L = r.m.shin;
  const t = T(r);
  for (const s of sides) {
    const foot = r.frame(`foot${s}`);
    const toe = r.frame(`toe${s}`);
    const shin = r.frame(`shin${s}`);
    const g = `shoe${s}`;
    const base = (tone: Tone, by: number) => {
      k.put(foot, footOf(r, by), tone, { g, k: 1.5 });
      k.put(toe, toesOf(r, by), tone, { g, k: 1.5 });
    };
    const leg = (tone: Tone, by: number, from: number) =>
      k.put(
        shin,
        clip(shinOf(r, by), (_x, y) => y + L * from),
        tone,
        { g, k: 1.4 },
      );
    const sole = (tone: Tone = 'dark') => {
      k.put(foot, box([0, -7, 3], [4.6, 1.2, 9.6], 0.9), tone, { g: `sole${s}`, k: 1 });
      k.put(toe, box([0, -1.2, 2.4], [4.9, 1.1, 5], 1), tone, { g: `sole${s}`, k: 1 });
    };
    switch (shoes) {
      case 'bare':
        break;
      case 'shoes':
        base('leather', 0.6);
        sole();
        break;
      case 'boots':
        base('leather', 0.9);
        leg('leather', 1.6, 0.5);
        k.put(shin, ring([0, -L * 0.5, -0.6], 5 * t + 0.6, 1.5, 1.3), 'leather', { g, k: 0.5 });
        sole();
        break;
      case 'tall':
        base('leather', 0.9);
        leg('leather', 1.6, 0.08);
        k.put(
          shin,
          clip(shinOf(r, 2.8), (_x, y) => Math.abs(y + L * 0.13) - 3),
          'leather',
          { g, k: 0.5 },
        );
        for (const y of [0.42, 0.62])
          k.put(
            shin,
            clip(shinOf(r, 2.4), (_x, v) => Math.abs(v + L * y) - 0.9),
            'trim',
          );
        sole();
        break;
      case 'furred':
        base('leather', 1);
        leg('leather', 1.4, 0.4);
        k.put(
          shin,
          relief(
            clip(shinOf(r, 2.6), (_x, y) => Math.max(y + L * 0.26, -y - L * 0.74)),
            tufts,
            1.3,
          ),
          'light',
        );
        sole();
        break;
      case 'plate':
        base('metal', 1.1);
        leg('metal', 1.7, 0.1);
        k.put(
          shin,
          stick([0, -L * 0.16, 5.4 * t + 1.4], [0, -L * 0.86, 3.8 * t + 1.6], 0.9),
          'metal',
          { g, k: 1.2 },
        );
        for (let i = 0; i < 3; i++)
          k.put(
            foot,
            clip(footOf(r, 1.7), (_x, y, z) =>
              Math.max(Math.abs(z - 2.4 - i * 3.6) - 1.1, -6.6 - y),
            ),
            'metal',
          );
        sole('metal');
        break;
    }
  }
}

export function putGloves(k: Kit, r: Rig, gloves: Gloves): void {
  if (gloves === 'none') return;
  const F = r.m.fore;
  const t = T(r);
  const size = r.body.hand / 100;
  for (const s of sides) {
    const fore = r.frame(`fore${s}`);
    const hand = r.frame(`hand${s}`, size);
    const tone: Tone = gloves === 'gauntlet' ? 'metal' : gloves === 'wraps' ? 'light' : 'leather';
    if (gloves !== 'bracer' && gloves !== 'wraps')
      k.put(hand, handOf(r, s, 0.35), tone, { g: `glove${s}`, k: 0.6 });
    const cuff = (by: number, from: number, to: number, rel = (x: Shape) => x) =>
      k.put(fore, rel(clip(foreArm(r, by), (_x, y) => Math.max(y + F * from, -y - F * to))), tone, {
        g: `cuff${s}`,
        k: 0.6,
      });
    if (gloves === 'gloves') {
      cuff(2, 0.62, 0.97);
      k.put(fore, ring([0, -F * 0.62, 0], 3.7 * t + 1.4, 0.9, 1.4), 'trim');
    } else if (gloves === 'wraps')
      cuff(1.4, 0.3, 0.97, (x) => relief(x, (_a, y) => 0.45 * Math.abs(Math.sin(y * 1.1)), 0.45));
    else {
      cuff(gloves === 'gauntlet' ? 2.2 : 1.9, 0.2, 0.94);
      for (const y of [0.24, 0.9])
        k.put(
          fore,
          clip(foreArm(r, 2.8), (_x, v) => Math.abs(v + F * y) - 0.9),
          'trim',
        );
      if (gloves === 'gauntlet')
        k.put(hand, box([2.4 * signOf(s), -4.6, 0], [1, 4.4, 4.2], 0.8), 'metal', {
          g: `back${s}`,
        });
    }
  }
}

export function putShoulders(k: Kit, r: Rig, kind: Shoulders, dark = false): void {
  if (kind === 'none') return;
  void dark;
  const t = T(r);
  for (const s of sides) {
    const v = signOf(s);
    const a = r.frame(`arm${s}`);
    /* 跟著手臂轉一半：從胸口看出去的方向 */
    const c = r.frame('chest');
    const base = toLocal(c, r.at(`arm${s}`));
    const at = (p: P3): P3 => [base[0] + p[0] * v, base[1] + p[1], base[2] + p[2]];
    const dome = (big: number, thick: number, low: number, lean = 26) =>
      moved(
        clip(shell(egg([0, 0, 0], [big, big * 0.92, big * 1.02]), thick), (_x, y) => low - y),
        at([1.6, 0.6, 0]),
        spin(0, 0, -lean * v),
      );
    switch (kind) {
      case 'leather':
        for (let i = 0; i < 3; i++)
          k.put(
            c,
            moved(
              clip(
                egg([0, 0, 0], [8 * t + 1.2 - i * 0.5, 7.6 * t + 1, 8.2 * t + 0.8 - i * 0.4]),
                (_x, y) => Math.max(-0.5 - y, y - 99),
              ),
              at([1.4 + i * 1.5, 0.4 - i * 3.2, 0]),
              spin(0, 0, -(24 + i * 9) * v),
            ),
            'leather',
          );
        k.put(c, ball(at([6.6 * t, 5.4 * t, 4]), 0.9), 'trim');
        break;
      case 'plate':
        for (let i = 2; i >= 0; i--) {
          const big = 9.2 * t + 1 - i * 0.7;
          k.put(
            c,
            moved(
              clip(egg([0, 0, 0], [big, big * 0.9, big]), (_x, y) => -1 - y),
              at([1.2 + i * 1.6, 0.4 - i * 3.6, 0]),
              spin(0, 0, -(22 + i * 8) * v),
            ),
            'metal',
          );
          k.put(
            c,
            moved(
              ring([0, -0.8, 0], big - 0.2, 0.8, 1.2),
              at([1.2 + i * 1.6, 0.4 - i * 3.6, 0]),
              spin(0, 0, -(22 + i * 8) * v),
            ),
            i ? 'metal' : 'trim',
          );
        }
        break;
      case 'round':
        k.put(c, dome(11.4 * t + 0.6, 30, -2.6), 'metal');
        k.put(
          c,
          moved(ring([0, -2.4, 0], 11 * t + 0.5, 1.2), at([1.6, 0.6, 0]), spin(0, 0, -26 * v)),
          'trim',
        );
        k.put(c, ball(at([7.2 * t, 8.6 * t, 0]), 1.8), 'trim', {});
        break;
      case 'spiked':
        k.put(c, dome(10 * t + 0.6, 30, -2), 'metal');
        for (const [x, y, z, l] of [
          [4, 9, 0, 9],
          [8.4, 6, 4.4, 7],
          [8.4, 6, -4.4, 7],
        ] as const) {
          const p = at([x * t, y * t - 1, z * t]);
          k.put(
            c,
            stick(p, [p[0] + (x * 0.6 + 1) * v * (l / 9), p[1] + l * 0.86, p[2] + z * 0.5], 2, 0.5),
            'light',
          );
        }
        break;
      case 'fur':
        k.put(
          c,
          relief(
            moved(
              egg([0, 0, 0], [10.6 * t, 6.8 * t, 9.4 * t]),
              at([-0.4, 2, 0]),
              spin(0, 0, -22 * v),
            ),
            tufts,
            1.3,
          ),
          'light',
          { g: 'mantle', k: 1.5 },
        );
        k.put(
          c,
          relief(egg([4 * v, base[1] + 3.4, base[2] - 2.6], [9, 4.6, 8]), tufts, 1.3),
          'light',
          { g: 'mantle', k: 1.5 },
        );
        break;
      case 'cloth':
        k.put(
          a,
          relief(
            egg([0.6 * v, -3.4, 0], [6.6 * t + 1.6, 8.4 * t, 6.8 * t + 1.6]),
            (_x, y, z) => 0.7 * Math.abs(Math.sin(Math.atan2(z, _x) * 4 + y * 0.2)),
            0.7,
          ),
          'second',
        );
        k.put(a, ring([0, -10.6 * t, 0], 5 * t + 0.6, 1.1, 1.3), 'trim');
        break;
    }
  }
}

export function putBelt(k: Kit, r: Rig, belt: Belt): void {
  if (belt === 'none') return;
  const h = r.frame('hips');
  const kk = r.body.hip / 100;
  const d = 0.35 + 0.65 * kk;
  const round = (by: number, tall: number, y = 5.6) =>
    clip(
      union([pelvis(r, by), moved(belly(r, by), [0, 8, 0])], 2),
      (_x, v) => Math.abs(v - y) - tall,
    );
  const pouch = (x: number, z: number, w = 3.2, tall = 4) => {
    const turn = (Math.atan2(x, z) * 180) / Math.PI;
    const p: P3 = [x * kk, 1.4, z * d];
    k.put(
      h,
      moved(
        union(
          [
            box([0, 0, 0], [w, tall, 2.6], 1.2),
            box([0, tall * 0.55, 0.8], [w + 0.4, tall * 0.5, 2.6], 1),
          ],
          0.3,
        ),
        p,
        spin(0, turn, 0),
      ),
      'leather',
    );
    k.put(h, moved(ball([0, 0.4, 3.6], 0.8), p, spin(0, turn, 0)), 'trim');
  };
  switch (belt) {
    case 'belt':
    case 'pouches':
    case 'skulls': {
      k.put(h, round(3.7, 1.9), 'leather');
      const front = 9.4 * d + 3.7;
      k.put(
        h,
        minus(
          box([0, 5.6, front], [3.4, 2.7, 1.2], 0.6),
          box([0, 5.6, front + 1.4], [1.9, 1.3, 1], 0.2),
        ),
        'trim',
      );
      if (belt === 'pouches') {
        pouch(16, 6);
        pouch(-15, 8, 2.6, 3.4);
        pouch(17, -5, 3.6, 4.6);
      }
      if (belt === 'skulls')
        for (const x of [-11, 11]) {
          const p: P3 = [x * kk, 1.6, 10.4 * d];
          k.put(
            h,
            union([ball(p, 2.9), box([p[0], p[1] - 2.7, p[2] + 0.5], [1.6, 1.2, 1.6], 0.5)], 0.6),
            'light',
            { g: `sk${x}` },
          );
          for (const s of [1, -1])
            k.put(h, ball([p[0] + s * 1.1, p[1] - 0.1, p[2] + 2.7], 0.85), 'dark', {
              g: `sk${x}`,
              mode: 'cut',
            });
        }
      break;
    }
    case 'sash':
      k.put(
        h,
        relief(round(3, 3.6), (x, y) => 0.55 * Math.abs(Math.sin(y * 1.2 + x * 0.12)), 0.55),
        'second',
      );
      k.put(h, ball([12 * kk, 4.6, 9 * d], 2.7), 'second', { g: 'knot', k: 0.6 });
      for (const [x, l] of [
        [13, 20],
        [15.4, 15],
      ] as const)
        k.put(
          h,
          chain(
            [
              [12 * kk, 4, 10 * d],
              [x * kk, -6, 11.4 * d],
              [(x + 1) * kk, -l, 11.6 * d],
            ],
            [1.4, 2.2, 2.6],
          ),
          'second',
          { g: 'knot', k: 0.3 },
        );
      break;
    case 'rope':
      for (const y of [4.4, 6.8])
        k.put(
          h,
          relief(
            round(2.6, 0.9, y),
            (x, v, z) => 0.4 * Math.sin(Math.atan2(x, z) * 26 + v * 2),
            0.4,
          ),
          'light',
        );
      for (const x of [-1.4, 1.4])
        k.put(
          h,
          chain(
            [
              [0, 5, 12.4 * d],
              [x, -4, 12.8 * d],
              [x * 1.8, -17, 13 * d],
            ],
            [1.3, 1.1, 1.5],
          ),
          'light',
          { g: 'tail', k: 0.2 },
        );
      break;
  }
}

/** 披風：從肩膀垂到腳後面，讓開身體與腿 */
function capeOf(r: Rig, hem: number, torn: boolean, seed: number): Shape {
  const fr = r.ground;
  const neck = toLocal(fr, r.at('chest', [0, 29, -2]));
  const mid = toLocal(fr, r.at('chest', [0, 14, 0]));
  const hip = toLocal(fr, r.at('hips'));
  const k = r.body.chest / 100;
  const sh = r.body.shoulder / 100;
  const room = legRoom(r, fr, ['thigh', 'shin', 'foot']);
  const rows: Hoop[] = [];
  const top = neck[1] + 1.4;
  let back = neck[2] - 10;
  let w = 12 * sh;
  let x = neck[0];
  const n = 11;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const y = top + (hem - top) * t;
    const [x0, x1, z0] = room(y);
    const lean = y > hip[1] ? (y - hip[1]) / Math.max(1, neck[1] - hip[1]) : 0;
    const bodyZ = y > hip[1] ? hip[2] * (1 - lean) + neck[2] * lean : hip[2];
    const need = y > hip[1] ? bodyZ - 12.4 * k - 2.4 : hip[2] - 13;
    back = Math.min(back - (t > 0.5 ? 1.7 : 0.7), need, z0 - 3);
    const want = i < 2 ? (12 + i * 7) * sh : 20.5 * sh + t * 9;
    w = Math.max(want, i > 5 ? (x1 - x0) / 2 + 1 : 0);
    x += ((i > 5 && x1 !== x0 ? (x0 + x1) / 2 : hip[0]) - x) * 0.25;
    rows.push([y, w, bodyZ + (i < 2 ? 7.6 : 9), back, x]);
  }
  const s = shell(
    tube(rows.reverse(), {
      end: 0.6,
      steep: 1.35,
      wave: (a, t) => (1 - t) ** 0.8 * (2.4 * Math.sin(a * 7 + 0.8) + 0.9 * Math.sin(a * 12 + 2)),
    }),
    3,
  );
  const rnd = dice(seed);
  const jag = Array.from({ length: 9 }, () => rnd());
  return clip(s, (px, y, z) => {
    const t = (top - y) / (top - hem);
    const front =
      z -
      (neck[2] + (t < 0.16 ? 6 - t * 24 : 2.2 - t * 5)) -
      (mid[2] - neck[2]) * Math.min(1, t * 2) * 0.6;
    if (!torn) return front;
    const u = ((px + 40) / 80) * 8;
    const i = Math.max(0, Math.min(7, Math.floor(u)));
    const f = Math.abs(u - i - 0.5) * 2;
    return Math.max(front, (hem + 4 + 26 * (jag[i] as number) * (1 - f) - y) * 0.45);
  });
}

export function putBack(k: Kit, r: Rig, back: Back, seed: number, bulky: boolean): void {
  if (back === 'none') return;
  const c = r.frame('chest');
  const kc = r.body.chest / 100;
  const z = -10.6 * (0.35 + 0.65 * kc) - (bulky ? 2.4 : 1);
  const strap = (tone: Tone = 'leather') => {
    for (const s of [1, -1])
      k.put(
        c,
        minus(
          clip(torso(r, 3), (x) => Math.abs(x - 9 * s * kc) - 1.5),
          torso(r, 0.4),
        ),
        tone,
      );
  };
  switch (back) {
    case 'cape':
    case 'torn': {
      const hem = Math.max(3, toLocal(r.ground, r.at('hips'))[1] * (back === 'torn' ? 0.1 : 0.07));
      k.put(r.ground, capeOf(r, hem, back === 'torn', seed), 'second', { g: 'cape' });
      for (const s of [1, -1]) k.put(c, egg([8 * s, 26.4, 8.4 * kc], [2, 2, 1.4]), 'trim');
      k.put(c, stick([-8, 26.4, 8.6 * kc], [8, 26.4, 8.6 * kc], 0.8), 'trim');
      break;
    }
    case 'pack':
      strap();
      k.put(c, box([0, 13, z - 5.4], [9.4, 11.4, 5.6], 2.6), 'leather', { g: 'pack' });
      k.put(c, box([0, 20.4, z - 5.8], [9.8, 5, 6.4], 2.4), 'leather', { g: 'flap' });
      k.put(c, stick([-12.6, 28.6, z - 4.6], [12.6, 28.6, z - 4.6], 4), 'second');
      for (const x of [-7, 7])
        k.put(c, minus(ring([0, 0, 0], 4.4, 0.9), ball([0, 0, 0], 1)), 'trim', { g: `ring${x}` });
      for (const x of [-4.6, 4.6]) k.put(c, box([x, 14.6, z - 12], [1, 4.6, 0.9], 0.4), 'trim');
      k.put(c, box([10, 6.4, z - 4.4], [2.6, 4, 3.6], 1.2), 'leather');
      break;
    case 'quiver': {
      strap();
      const f = (y: number, x = 0, zz = 0): P3 => [x, y, zz];
      const q = spin(0, 0, 24);
      const p: P3 = [2, 14, z - 4];
      k.put(c, moved(stick(f(-17), f(13), 3.8, 4.6), p, q), 'leather');
      k.put(c, moved(ring([0, 13.4, 0], 4.4, 1.1, 1.2), p, q), 'trim');
      for (const [x, zz, l] of [
        [-2, 1, 27],
        [1.8, 1.6, 29],
        [0, -2, 26],
      ] as const) {
        k.put(c, moved(stick(f(10, x * 0.6, zz * 0.6), f(l, x, zz), 1.5), p, q), 'wood');
        k.put(c, moved(egg(f(l - 1, x, zz), [2.1, 4.4, 1.6]), p, q), 'second');
      }
      break;
    }
    case 'blade': {
      strap();
      const p: P3 = [0, 15, z - 2.4];
      const q = spin(0, 0, -34);
      k.put(c, moved(box([0, -8, 0], [3.4, 27, 1.7], 1.2), p, q), 'leather');
      k.put(c, moved(box([0, 20, 0], [8.6, 1.5, 1.7], 0.9), p, q), 'trim');
      k.put(c, moved(stick([0, 20, 0], [0, 32, 0], 1.6), p, q), 'dark');
      k.put(c, moved(ball([0, 33.6, 0], 2.4), p, q), 'trim');
      break;
    }
    case 'scroll':
      strap();
      for (const [i, y] of [6, 14, 22].entries()) {
        k.put(c, stick([-11 + i, y, z - 2.2], [11 - i, y, z - 2.2], 3.3), 'light');
        for (const x of [-11, 11]) k.put(c, ball([x * 1.12, y, z - 2.2], 2.3), 'trim');
      }
      break;
    case 'feather':
      for (const s of [1, -1]) {
        const P = (x: number, y: number, zz: number): P3 => [x * s, y, z + zz];
        k.put(c, chain([P(3, 18, 5), P(14, 32, -9), P(29, 36, -15)], [3.2, 3, 2.2]), 'light', {
          g: `wing${s}`,
          k: 0.8,
        });
        for (let i = 0; i < 9; i++) {
          const t = i / 8;
          const a = P(5 + t * 24, 23 + 13 * Math.sin(t * 1.9), -2 - t * 13);
          const L = 30 + 16 * t;
          const ang = 0.12 + t * 1.05;
          const b: P3 = [
            a[0] + Math.sin(ang) * L * 0.62 * s,
            a[1] - Math.cos(ang) * L,
            a[2] - 5 - t * 3,
          ];
          k.put(c, union([stick(a, b, 2.9, 1.6)], 0), i % 2 ? 'light' : 'light', {
            g: `wing${s}`,
            k: 0.25,
          });
        }
        for (let i = 0; i < 6; i++) {
          const t = i / 5;
          const a = P(5 + t * 20, 24 + 12 * Math.sin(t * 1.9), -4 - t * 11);
          k.put(c, stick(a, [a[0] + 3.4 * s, a[1] - 14, a[2] - 2.4], 2.9, 1.7), 'light', {
            g: `wing2${s}`,
            k: 0.25,
          });
        }
      }
      break;
    case 'bat':
      for (const s of [1, -1]) {
        const P = (x: number, y: number, zz: number): P3 => [x * s, y, z + zz];
        const top = P(19, 41, -11);
        k.put(c, chain([P(3, 18, 5), P(10, 27, -5), top], [2.8, 2.3, 1.7]), 'dark', {
          g: `bone${s}`,
          k: 0.4,
        });
        const tips = [P(44, 27, -19), P(38, 7, -19), P(24, -5, -15), P(8, 2, -5)];
        for (const t of tips) k.put(c, stick(top, t, 1.6, 0.8), 'dark', { g: `bone${s}`, k: 0.3 });
        /* 翼膜：骨頭之間薄薄的三角形 */
        const all = [...tips];
        for (let i = 0; i < all.length - 1; i++)
          k.put(c, web(top, all[i] as P3, all[i + 1] as P3, 1.25), 'second', { g: `web${s}` });
      }
      break;
  }
}
/** 三角形的薄片，外緣往裡彎 */
function web(a: P3, b: P3, c: P3, t: number): Shape {
  const sub = (p: P3, q: P3): P3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  const dot = (p: P3, q: P3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const cross = (p: P3, q: P3): P3 => [
    p[1] * q[2] - p[2] * q[1],
    p[2] * q[0] - p[0] * q[2],
    p[0] * q[1] - p[1] * q[0],
  ];
  const len = (p: P3) => Math.sqrt(dot(p, p));
  const nor = (p: P3): P3 => {
    const l = len(p) || 1;
    return [p[0] / l, p[1] / l, p[2] / l];
  };
  const n = nor(cross(sub(b, a), sub(c, a)));
  const mid: P3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  const edge = (p: P3, q: P3) => {
    let m = nor(cross(sub(q, p), n));
    if (dot(m, sub(mid, p)) > 0) m = [-m[0], -m[1], -m[2]];
    return { m, p };
  };
  const e1 = edge(a, b);
  const e2 = edge(a, c);
  const bite: P3 = [
    (b[0] + c[0]) / 2 + ((b[0] + c[0]) / 2 - a[0]) * 0.42,
    (b[1] + c[1]) / 2 + ((b[1] + c[1]) / 2 - a[1]) * 0.42,
    (b[2] + c[2]) / 2 + ((b[2] + c[2]) / 2 - a[2]) * 0.42,
  ];
  const br = len(sub(bite, b)) * 0.99;
  return {
    f: (x, y, z) => {
      const p: P3 = [x, y, z];
      return Math.max(
        Math.abs(dot(sub(p, a), n)) - t,
        dot(sub(p, e1.p), e1.m),
        dot(sub(p, e2.p), e2.m),
        br - len(sub(p, bite)),
      );
    },
    at: mid,
    r: Math.max(len(sub(a, mid)), len(sub(b, mid)), len(sub(c, mid))) + t,
  };
}

/** 帽子、頭盔 */
export function putHat(k: Kit, r: Rig, hat: Hat): void {
  if (hat === 'none') return;
  const h = headFrame(r);
  const skull = (by: number) => egg([0, 13.4, -1.2], [8 + by, 9 + by, 9.9 + by]);
  const rim = (y: number, by: number, t: number, tilt = 0) =>
    moved(
      clip(moved(skull(by), [0, -y, 0]), (_x, v) => Math.abs(v) - t),
      [0, y, 0],
      spin(tilt, 0, 0),
    );
  switch (hat) {
    case 'hood': {
      const c = r.frame('chest');
      const outer = union(
        [
          egg([0, 12.6, -2], [10.6, 11.6, 12]),
          stick([0, 19, -8], [0, 17, -15], 5, 1.8),
          egg([0, 2, -2.4], [9.4, 8, 9.4]),
        ],
        3,
      );
      const face = egg([0, 8.6, 13.4], [7.4, 11, 11.4]);
      k.put(h, minus(outer, face, 0.8), 'second', { g: 'hood', k: 3 });
      k.put(c, relief(egg([0, 27.4, -0.6], [15.4, 6.2, 11.6]), creases, 0.45), 'second', {
        g: 'hood',
        k: 3,
      });
      k.put(
        h,
        clip(shell(grown(face, 1.7), 2), (x, y, z) => outer.f(x, y, z) - 0.7),
        'trim',
        { g: 'hem' },
      );
      break;
    }
    case 'wizard':
      k.put(
        h,
        relief(
          chain(
            [
              [0, 17.4, -1],
              [0, 26, -2],
              [1.4, 35, -5],
              [4.4, 41, -9.6],
            ],
            [9.6, 6.4, 3.4, 0.9],
          ),
          creases,
          0.45,
        ),
        'main',
        { g: 'hat', k: 1 },
      );
      k.put(
        h,
        moved(
          minus(egg([0, 0, 0], [20, 1.9, 20]), egg([0, -9.4, 0], [15, 8.4, 15]), 0.5),
          [0, 17, -1],
          spin(-7, 0, 0),
        ),
        'main',
        { g: 'hat', k: 2 },
      );
      k.put(
        h,
        clip(
          chain(
            [
              [0, 17.4, -1],
              [0, 26, -2],
            ],
            [10.4, 7.2],
          ),
          (_x, y) => Math.abs(y - 19.6) - 1.5,
        ),
        'trim',
      );
      break;
    case 'brim':
      k.put(h, egg([0, 18, -1.4], [8.9, 8, 10]), 'leather', { g: 'hat', k: 0.6 });
      k.put(h, box([0, 24.4, -1.4], [1, 1.4, 6.4], 0.9), 'leather', {
        g: 'hat',
        k: 2,
        mode: 'cut',
      });
      k.put(
        h,
        moved(
          {
            ...drum([0, -0.9, 0], 1.1, 17.6, 17.6, { round: 0.8 }),
            f: (x, y, z) =>
              drum([0, -0.9, 0], 1.1, 17.6, 17.6, { round: 0.8 }).f(x, y - (x * x) / 60 + 1, z) *
              0.7,
          },
          [0, 17, -0.6],
          spin(-6, 0, 0),
        ),
        'leather',
        { g: 'hat', k: 1 },
      );
      k.put(
        h,
        clip(egg([0, 18, -1.4], [9.7, 8.8, 10.8]), (_x, y) => Math.abs(y - 19.4) - 1.2),
        'trim',
      );
      break;
    case 'tricorn': {
      k.put(h, egg([0, 18.4, -1], [8.8, 6.8, 9.8]), 'dark', { g: 'hat', k: 1 });
      const tri = Array.from({ length: 3 }, (_, i) => {
        const a = ((i * 120 + 90) * Math.PI) / 180;
        return [Math.cos(a) * 20, Math.sin(a) * 20] as const;
      });
      const flat = moved(plate(tri, 1.2, { round: 3.4 }), [0, 17.4, -1], spin(90, 0, 0));
      k.put(h, flat, 'dark', { g: 'hat', k: 1 });
      for (let i = 0; i < 3; i++) {
        const a = tri[i] as readonly [number, number];
        const b = tri[(i + 1) % 3] as readonly [number, number];
        const P = (t: number, y: number): P3 => [
          (a[0] * (1 - t) + b[0] * t) * 0.8,
          y,
          -1 + (a[1] * (1 - t) + b[1] * t) * 0.8,
        ];
        k.put(h, chain([P(0.04, 18.4), P(0.5, 23.6), P(0.96, 18.4)], [1.4, 3, 1.4]), 'dark', {
          g: 'hat',
          k: 1.6,
        });
        k.put(h, chain([P(0.04, 19.8), P(0.5, 26.6), P(0.96, 19.8)], [0.9, 0.9, 0.9]), 'trim');
      }
      break;
    }
    case 'cap':
    case 'horned':
    case 'winged': {
      const dome = minus(skull(1.7), egg([0, 5.6, 8.6], [6.9, 9.6, 9.4]), 0.4);
      k.put(
        h,
        clip(dome, (_x, y, z) => (z < 2 ? 4.6 : 6.4) - y),
        'metal',
        { g: 'helm' },
      );
      k.put(
        h,
        clip(rim(15.4, 2.5, 1.1), (_x, _y, z) => -z - 99),
        'trim',
      );
      k.put(h, box([0, 11, 10.4], [1.2, 4.4, 1], 0.5), 'metal', { g: 'nose' });
      k.put(
        h,
        clip(skull(2.7), (x) => Math.abs(x) - 1.1),
        'trim',
        { mode: 'paint' },
      );
      if (hat === 'horned')
        for (const s of [1, -1]) {
          k.put(
            h,
            chain(
              [
                [8.6 * s, 16.4, -1],
                [14.6 * s, 18, -1],
                [18 * s, 23, 0],
                [18.6 * s, 30, 1.4],
              ],
              [2.8, 2.5, 1.9, 0.5],
            ),
            'light',
            { g: `horn${s}`, k: 0.5 },
          );
          k.put(h, ball([9.4 * s, 16.4, -1], 3.2), 'trim');
        }
      if (hat === 'winged')
        for (const s of [1, -1])
          for (let i = 0; i < 5; i++)
            k.put(
              h,
              stick(
                [9.4 * s, 13.4 + i * 1.5, -1 - i * 0.6],
                [(14.4 - i * 0.7) * s, 22 + i * 3.8, -11 + i * 1.4],
                1.7,
                0.9,
              ),
              'light',
              { g: `w${s}`, k: 0.25 },
            );
      break;
    }
    case 'great': {
      const helm = union(
        [drum([0, 0.6, 0], 19.4, 9.6, 9.9, { round: 1 }), egg([0, 18.6, -0.2], [9.7, 5.4, 9.8])],
        0.6,
      );
      k.put(h, moved(helm, [0, 0, -0.4]), 'metal', { g: 'helm', k: 0.4 });
      k.put(h, stick([0, 21, 9], [0, 1.6, 10.2], 1.2), 'metal', { g: 'helm', k: 1.2 });
      for (const s of [1, -1])
        k.put(h, box([4.4 * s, 11.6, 9.4], [3.2, 0.75, 4], 0.3), 'dark', {
          g: 'helm',
          mode: 'cut',
        });
      for (let i = 0; i < 4; i++)
        for (const s of [1, -1])
          k.put(
            h,
            ball([(2.6 + (i % 2) * 2) * s, 7.4 - Math.floor(i / 2) * 2.6, 10], 0.75),
            'dark',
            { g: 'helm', mode: 'cut' },
          );
      k.put(h, box([0, 11.6, 6], [6.4, 2, 1.4], 0.4), 'dark');
      k.put(
        h,
        moved(
          clip(
            minus(drum([0, 13, 0], 15.4, 10.7, 10.7), drum([0, 12, 0], 17, 8.6, 8.6)),
            (x, _y, z) => -z - Math.abs(x) * 0.2,
          ),
          [0, 0, -0.4],
        ),
        'trim',
      );
      break;
    }
    case 'crown': {
      const band = minus(rim(17, 1.9, 1.7), skull(0.4));
      k.put(h, band, 'trim', { g: 'crown' });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const [x, z] = [Math.sin(a) * 8.6, -1.2 + Math.cos(a) * 10.4];
        k.put(
          h,
          stick([x, 17.4, z], [x * 1.12, 23.6 + (i % 2 ? 0 : 2), z * 1.12], 1.6, 0.7),
          'trim',
          { g: 'crown', k: 0.8 },
        );
        if (i % 2 === 0)
          k.put(h, ball([x * 1.1, 17.4, z * 1.1 + (i === 0 ? 0.4 : 0)], 1.1), 'glow');
      }
      break;
    }
    case 'circlet':
      k.put(h, rim(15.6, 1.4, 0.8, 4), 'trim');
      k.put(h, egg([0, 15.4, 10.2], [1.2, 1.9, 1]), 'glow');
      break;
    case 'bandana':
      k.put(
        h,
        clip(relief(skull(1.3), creases, 0.45), (_x, y, z) => 14.6 - y + z * 0.12),
        'second',
        { g: 'ban' },
      );
      k.put(h, ball([0, 11.6, -11.4], 2.2), 'second');
      for (const s of [1, -1])
        k.put(
          h,
          chain(
            [
              [0, 11.6, -12],
              [2.4 * s, 8, -14.6],
              [4 * s, 2.6, -15.4],
            ],
            [1.2, 1.8, 0.8],
          ),
          'second',
          { g: 'ban2', k: 0.3 },
        );
      break;
  }
}

/** 尾巴 */
export const TAILS = ['none', 'devil', 'cat', 'dragon'] as const;
export type Tail = (typeof TAILS)[number];
export function putTail(k: Kit, r: Rig, tail: Tail): void {
  if (tail === 'none') return;
  const fr = r.ground;
  const [x, y, z] = toLocal(fr, r.at('hips', [0, -3, -10]));
  const P = (a: number, b: number, c: number): P3 => [x + a, Math.max(2.6, y * b), z + c];
  if (tail === 'dragon')
    k.put(
      fr,
      chain(
        [P(0, 1, 1), P(2, 0.72, -13), P(7, 0.4, -24), P(15, 0.14, -30), P(26, 0.05, -29)],
        [6.4, 5.4, 4.2, 3, 1.2],
      ),
      'skin',
      { g: 'tail', k: 1 },
    );
  else if (tail === 'cat')
    k.put(
      fr,
      chain(
        [P(0, 1, 1), P(3, 0.86, -9), P(8, 0.66, -17), P(15, 0.72, -21), P(18, 0.96, -21)],
        [1.9, 2, 2.1, 2.1, 1.5],
      ),
      'hair',
      { g: 'tail', k: 0.5 },
    );
  else {
    k.put(
      fr,
      chain(
        [P(0, 1, 1), P(4, 0.78, -9), P(12, 0.5, -16), P(20, 0.5, -15), P(25, 0.72, -14)],
        [2.2, 1.8, 1.6, 1.5, 1.3],
      ),
      'skin',
      { g: 'tail', k: 0.5 },
    );
    const e = P(25, 0.72, -14);
    k.put(
      fr,
      moved(
        plate(
          [
            [0, 9],
            [-4.4, 1],
            [0, 2.4],
            [4.4, 1],
          ],
          1.3,
          { round: 0.4 },
        ),
        e,
        spin(0, 0, -14),
      ),
      'skin',
      { g: 'tail', k: 0.5 },
    );
  }
}
export const worldOf = (fr: Frame, p: P3): P3 => toWorld(fr, p);
