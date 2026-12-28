/**
 * 美容院：自己把頭髮綁起來、整頭染。都是在髮型（strands.ts）、自己改過的地方都算完之後才做，所以換髮型、換長度之後還在。
 *
 * - 綁：抓了哪幾縷、綁在頭的哪個方向、怎麼處理綁起來的那一把。長度照那幾縷原本多長算。
 * - 染：整頭照位置決定哪幾縷換顏色；一縷一縷染過的（EDITS）不動。
 */

import { crafter, type HairScene } from './craft';
import type { TrinketKind } from './gear';
import { add, along, dot, type Lock, len, pathLength, resample, sub, unit, type V3 } from './hair';
import type { HeadModel } from './head';
import { type HairStyle, hairline } from './strands';

export const TIE_KINDS = ['tail', 'flip', 'braid', 'fish', 'rope', 'bun'] as const;
export type TieKind = (typeof TIE_KINDS)[number];
export interface Tie {
  id: string;
  kind: TieKind;
  /** 綁在頭的哪個方向（從頭的中心看出去） */
  at: V3;
  /** 抓了哪幾縷 */
  locks: string[];
  /** 0＝很鬆、100＝很緊 */
  tight: number;
  /** 百分比 */
  length: number;
  size: number;
  /** 髮圈；color 空的＝和其他髮圈一樣 */
  ring: boolean;
  color: string;
  /** 左右一起綁的另一邊 */
  pair: string;
}
export const MAX_TIES = 10;
export const TIE_LIMITS = { tight: [0, 100], length: [30, 220], size: [50, 180] } as const;
export const plainTie = (): Omit<Tie, 'id' | 'at' | 'locks'> => ({
  kind: 'tail',
  tight: 50,
  length: 100,
  size: 100,
  ring: true,
  color: '',
  pair: '',
});

export const DYES = ['none', 'inner', 'streak', 'face', 'root', 'half'] as const;
export type DyeKind = (typeof DYES)[number];
export interface Dye {
  kind: DyeKind;
  color: string;
  /** 挑染：染幾成；髮根：染多長（%） */
  amount: number;
}
export const plainDye = (): Dye => ({ kind: 'none', color: '#7fc4e8', amount: 30 });

/** 別在頭髮上的髮飾：跟著那一縷；那一縷不見了就留在原本的位置 */
export interface Trinket {
  id: string;
  kind: TrinketKind;
  lock: string;
  /** 沿著那一縷的哪裡（0～1） */
  t: number;
  at: V3;
  out: V3;
  /** 轉幾度 */
  turn: number;
  size: number;
  a: string;
  b: string;
  /** 左右一起別的另一個 */
  pair: string;
}
export const MAX_TRINKETS = 24;
/** 沒有用過的編號 */
export const freshId = (letter: string, used: readonly { id: string }[]): string => {
  let n = 0;
  while (used.some((v) => v.id === `${letter}${n}`)) n++;
  return `${letter}${n}`;
};

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const isBand = (l: Pick<Lock, 'color'>): boolean => !!l.color?.startsWith('band');
/** 可以抓起來綁的 */
export const canTie = (l: Lock): boolean => !isBand(l) && !/^(beard|ahoge)/.test(l.id);
/** 左右相反的方向 */
export const across = ([x, y, z]: V3): V3 => [-x || 0, y, z];

/** 一縷離開頭皮的地方：梳上去時從這裡開始 */
export function edgeOf(l: Lock, head: HeadModel, high = false): { p: V3; t: number } {
  const pts = resample(l.path, 13);
  const c = head.center;
  let last = 1;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i] as V3;
    const d: V3 = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
    if (len(d) > head.reach(...d) + 4 || p[1] < hairline(p[0], p[2], high) - 0.2) break;
    last = i;
  }
  return { p: pts[last] as V3, t: last / 12 };
}

/** 綁起來：抓走的換成梳過去的和綁好的那一把 */
export function tied(
  list: Lock[],
  ties: readonly Tie[],
  hair: HairStyle,
  scene: HairScene,
): Lock[] {
  let now = list;
  for (const tie of ties) now = tieOne(now, tie, hair, scene);
  return now;
}
/** 梳過去的一股從哪裡開始 */
interface Start {
  p: V3;
  /** 顏色照哪一縷 */
  l: Lock;
  width: number;
  root: number;
  lean?: number;
}
/** 太陽穴到耳朵上面：方位（弧度）、多高 */
const TEMPLE = [
  [0.94, 12],
  [0.86, 13.7],
  [0.74, 15.4],
  [0.55, 17.2],
] as const;
const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
function tieOne(list: Lock[], tie: Tie, hair: HairStyle, scene: HairScene): Lock[] {
  const want = new Set(tie.locks);
  const mine = list.filter((l) => want.has(l.id) && canTie(l));
  if (!mine.length) return list;
  const rest = list.filter((l) => !want.has(l.id) || !canTie(l));
  const { head } = scene;
  const k = crafter(hair, scene);
  const { C, out, on, comb } = k;
  const dir = unit(tie.at);
  /** 沒有抓的頭髮在每個方向多厚：梳過去的要蓋在它們外面 */
  const below = rest.flatMap((l) =>
    /* 瀏海蓋在最外面：從它底下過去，不用繞 */
    canTie(l) && !l.id.startsWith('front')
      ? resample(l.path, 13).map((p) => {
          const d = sub(p, C);
          return { u: unit(d), h: len(d) - head.reach(...d) + l.thick * 0.45 };
        })
      : [],
  );
  const bulge = (d: V3, near = 0.972): number => {
    let h = 0;
    for (const b of below) if (b.h > h && b.h < 7 && dot(b.u, d) > near) h = b.h;
    return h;
  };
  const under = bulge(dir, 0.95);
  const lift = clamp(under + 0.4, 0.9, 5);
  const T = on(add(C, dir), lift);
  const a0 = unit(k.cross(dir, Math.abs(dir[1]) > 0.96 ? [0, 0, 1] : [0, 1, 0.01]));
  const up = k.cross(a0, dir);
  const loose = 1 - tie.tight / 100;
  /* 反穿：頭髮從綁的地方上面的洞穿下去 */
  const flip = tie.kind === 'flip';
  const hole = on(add(T, up, flip ? 2.9 : 0), lift);

  /* ---------- 梳過去 ---------- */
  const id = `tie:${tie.id}`;
  let mass = 0;
  let long = 0;
  const from: Start[] = [];
  const roots = mine.map((l) => {
    const { p, t } = edgeOf(l, head, hair.back === 'under');
    const heavy = l.width * l.thick;
    mass += heavy;
    long += heavy * Math.max(5, pathLength(l.path) * (1 - t) + 6 - len(sub(p, T)) * 0.39);
    const at = unit(sub(p, C));
    return { l, t, az: Math.atan2(at[0], at[2]), covered: bulge(at, 0.93) > 0.4 };
  });
  /* 大半都有別的頭髮在底下（公主頭、只抓一小束）才算蓋在外面；只有邊上碰到的不算 */
  const above = roots.filter((r) => r.covered).length > roots.length * 0.6;
  const bare = above ? [] : roots;
  const over = above ? roots : [];
  /* 露出頭皮的那一圈：照方位排整齊，從髮際線梳起；每一股約 17 度 */
  const nearest = (az: number) => {
    let best = bare[0] as (typeof roots)[number];
    let min = 9;
    for (const r of bare) {
      const d = Math.abs(turn(r.az - az));
      if (d < min) [best, min] = [r, d];
    }
    return { r: best, d: min };
  };
  const RAYS = 21;
  for (let i = 0; bare.length && i < RAYS; i++) {
    const az = ((i + 0.5) / RAYS) * Math.PI * 2 - Math.PI;
    const { r, d } = nearest(az);
    if (d > clamp(r.l.width / 14, 0.2, 0.36)) continue;
    const [x, z] = [Math.sin(az), Math.cos(az)];
    const low = 14 - 10.5 * Math.min(1, Math.abs(az) / 2.1) ** 1.4;
    from.push({ p: on([x * 9, low, z * 9], 0.12), l: r.l, width: 3.9, root: 0.6, lean: x });
  }
  /* 底下還有頭髮垂著的：從頭頂撥過去，蓋在它們外面 */
  over.forEach(({ l, t }) => {
    from.push({ p: on(along(resample(l.path, 13), t * 0.3), 0.3), l, width: 3.4, root: 0.25 });
  });
  for (const s of [1, -1]) {
    const mineSide = roots.filter((r) => Math.sign(r.az) === s);
    /* 太陽穴到耳朵上面那一排也往後收，從瀏海底下開始；只抓一小束的不要 */
    if (mineSide.filter((r) => /^(side|top)/.test(r.l.id)).length > 1 && mineSide.length > 3)
      for (const [i, [az, y]] of TEMPLE.entries())
        from.push({
          p: on([Math.sin(az) * 9 * s, y, Math.cos(az) * 9], 0.3),
          l: (mineSide[i % mineSide.length] as (typeof roots)[number]).l,
          width: 3,
          root: 0.3,
        });
  }
  /* 後面的頭髮從髮旋長出來：髮旋到綁的地方之間也要蓋到 */
  const rear = roots.filter((r) => r.l.id.startsWith('back') || r.l.id.startsWith('tie:'));
  if (rear.length > 3 && len(sub(k.whorl, T)) > 5) {
    const xs = rear.map((r) => Math.sin(r.az));
    const [x0, x1] = [Math.max(-1, Math.min(...xs)), Math.min(1, Math.max(...xs))];
    /* 綁在旁邊：從中間的分線一路往下排；綁在後面：從頭頂左到右排 */
    const aside = Math.abs(dir[0]) > 0.4;
    for (let i = 0; i < 7; i++) {
      const x = lerp(x0, x1, i / 6) * 6.4;
      const th = -0.3 + i * 0.36;
      from.push({
        p: aside
          ? on(add(C, [Math.sign(dir[0]) * 0.02, Math.cos(th), -Math.sin(th)]), 0.2)
          : on([x, 21, 2.2 - Math.abs(x) * 0.12], 0.45),
        l: (rear[i % rear.length] as (typeof rear)[number]).l,
        width: 3.6,
        root: 0.5,
      });
    }
  }
  from.forEach(({ p, l, width, root, lean }, i) => {
    const s = Math.sign(dot(sub(p, T), a0)) || (i % 2 ? 1 : -1);
    /* 正中間的直直往下進洞，旁邊的繞過去 */
    const wide = Math.min(1, Math.abs(dot(sub(p, T), a0)) / 3.5);
    const goal = flip ? add(add(add(hole, a0, s * 1.9 * wide), dir, 0.7), up, 1 - wide) : T;
    const path = comb(p, goal, flip ? lift + 0.6 : lift, 1 + loose * 0.7, lean).map((q, n): V3 => {
      const d = sub(q, C);
      const need = head.reach(...d) + Math.min(bulge(unit(d)), above ? 7 : 0.4) + 0.35;
      return n && len(d) < need ? add(C, unit(d), need) : q;
    });
    /* 從兩邊繞進洞裡 */
    if (flip)
      path.push(
        add(add(add(hole, a0, s * 0.8 * wide), dir, 1.2), up, 0.35),
        add(add(hole, a0, s * 0.15), dir, -0.4),
      );
    k.put(`${id}u${i}`, path, width, {
      root,
      belly: 0.4,
      tip: 0.35,
      sway: 0,
      thick: 1.5,
      ...(l.color ? { color: l.color } : {}),
      ...(l.under ? { under: l.under } : {}),
    });
  });

  const dyed = mine.map((l) => l.color).filter((c) => c !== undefined);
  /* 染過的幾縷也編進去：每三股照原本的比例輪流 */
  const share = dyed.length / mine.length;
  const color = (i: number): string | undefined =>
    share > 0 && (share > 0.95 || (i * 0.382) % 1 < share) ? dyed[i % dyed.length] : undefined;
  if (flip)
    for (const s of [1, -1]) {
      /* 兩邊各扭一股收進洞裡 */
      const arc = [8.2, 6.4, 4.6, 3, 1.7].map((x, i) =>
        on(add(add(T, a0, s * x), up, 4.6 - i * 0.35), lift + 1.1),
      );
      k.twist(
        `${id}r${s > 0 ? 'l' : 'r'}`,
        [...arc, add(add(hole, a0, s * 0.5), dir, 0.9), add(hole, dir, -0.5)],
        1.25,
        2.2,
        { taper: 0.1, sway: 0, color },
      );
    }

  /* ---------- 綁好的那一把 ---------- */
  const length = clamp((long / mass) * (tie.length / 100), 3, 110);
  const bulk = clamp(Math.sqrt(mass / 60), 0.45, 1.7) * (tie.size / 100);
  const base = flip ? on(add(T, up, 0.5), lift - 0.5) : T;
  const start = add(base, dir, 1.1);
  const down: V3 = [0, -1, 0];
  const ring = (at: V3, r: number, name = id, along?: V3) => {
    if (tie.ring) k.band(name, at, r, tie.color, along);
  };
  switch (tie.kind) {
    case 'tail':
    case 'flip':
      k.tail(id, base, length, clamp(Math.round(4 + bulk * 3), 4, 9), 3.9 * bulk ** 0.7, 1, {
        spread: (flip ? 0.75 : 1) * lerp(1.35, 0.7, tie.tight / 100),
        ring: tie.ring && !flip,
        tint: tie.color,
        color,
      });
      if (flip) ring(add(T, up, -0.4), 1.0 * bulk ** 0.5);
      break;
    case 'braid':
    case 'fish': {
      const r = clamp(1.4 * bulk ** 0.75 * lerp(1.22, 0.8, tie.tight / 100), 0.6, 3.6);
      ring(T, 1.1);
      const spine = k.braid(id, start, unit(add(dir, down, 0.9)), length * 0.8, r, {
        loose,
        fish: tie.kind === 'fish',
        pull: tie.kind === 'fish' ? 0.35 : 0.6,
        color,
      });
      const [e, d] = [spine.at(-1) as V3, spine.at(-2) as V3];
      ring(e, r * 0.62, `${id}e`, sub(e, d));
      break;
    }
    case 'rope': {
      const r = clamp(1.8 * bulk ** 0.7 * lerp(1.2, 0.85, tie.tight / 100), 0.6, 3.4);
      ring(T, 1.1);
      const line = [
        start,
        ...k.hang(start, unit(add(dir, down, 0.9)), length * 0.85, { gap: r + 0.6, pull: 0.6 }),
      ];
      k.twist(id, line, r, (length / (r * 5.2)) * lerp(0.7, 1.5, tie.tight / 100), { color });
      const at = resample(line, 9);
      ring(at[7] as V3, r * 0.5, `${id}e`, sub(at[8] as V3, at[6] as V3));
      break;
    }
    case 'bun': {
      const r = clamp(
        (2.1 + length * 0.028) * bulk ** 0.6 * lerp(1.15, 0.9, tie.tight / 100),
        1.4,
        6.5,
      );
      k.bun(id, T, r, color);
      /* 鬆的丸子掉幾根出來 */
      const wisps = Math.round(loose * 5);
      for (let i = 0; i < wisps; i++) {
        const an = (i / Math.max(1, wisps)) * Math.PI * 2 + 0.6;
        const o = add([0, 0, 0], a0, Math.cos(an));
        const q = add(add(T, dir, r * 0.8), add(o, up, Math.sin(an)), r * 0.7);
        k.put(
          `${id}w${i}`,
          [
            q,
            ...k.hang(q, unit(add(add(o, up, Math.sin(an)), dir, 0.5)), 3.4 + (i % 3), {
              pull: 0.35,
            }),
          ],
          0.8,
          { tip: 1 },
        );
      }
      if (tie.ring && tie.color) k.band(id, add(T, dir, -0.2), r * 0.66, tie.color);
      break;
    }
  }
  return [...rest, ...out];
}

/* ---------- 一次抓一大片 ---------- */
export const GRABS = ['all', 'rear', 'top', 'left', 'right'] as const;
export type GrabKind = (typeof GRABS)[number];
export function grabbed(list: readonly Lock[], kind: GrabKind, head: HeadModel): string[] {
  const c = head.center;
  return list
    .filter((l) => {
      if (!canTie(l)) return false;
      if (kind === 'all') return true;
      const front = l.id.startsWith('front');
      if (kind === 'rear') return !front;
      const { p } = edgeOf(l, head);
      if (kind === 'left') return !front && p[0] > 0;
      if (kind === 'right') return !front && p[0] <= 0;
      /* 上半部：耳朵以上往後梳得到的，後面的隔一縷抓一縷，剩下的還是垂著 */
      if (front) return Math.abs(p[0]) > 5.4;
      if (l.id.startsWith('back')) return (hash(l.id) & 1) === 0 && p[2] < c[2] - 2;
      return true;
    })
    .map((l) => l.id);
}
/** 抓了這幾縷，綁在哪裡最順：全部的中間，往後一點 */
export function restOf(list: readonly Lock[], ids: readonly string[], head: HeadModel): V3 {
  const want = new Set(ids);
  const c = head.center;
  let sum: V3 = [0, 0, 0];
  for (const l of list)
    if (want.has(l.id)) {
      const { p } = edgeOf(l, head);
      sum = add(sum, unit([p[0] - c[0], p[1] - c[1], p[2] - c[2]]));
    }
  const m = unit(sum);
  const x = Math.abs(m[0]) < 0.25 ? 0 : clamp(m[0] * 1.2, -0.95, 0.95);
  return unit([x, clamp(m[1], -0.15, 0.6), Math.min(m[2], x ? -0.35 : -0.9)]).map(
    (v) => Math.round(v * 1000) / 1000,
  ) as V3;
}

/* ---------- 整頭染 ---------- */
const hash = (id: string): number => {
  let n = 7;
  for (const c of id) n = (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0;
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  return (n ^ (n >>> 13)) >>> 0;
};
/** 在綁之前染：編起來之後，染過的那幾股會跟著繞進去 */
export function colored(
  list: Lock[],
  dye: Dye,
  head: HeadModel,
  ties: readonly Tie[] = [],
): Lock[] {
  if (dye.kind === 'none' || dye.kind === 'root') return list;
  const up = new Set(ties.flatMap((t) => t.locks));
  return list.map((l) => {
    if (l.color || !canTie(l)) return l;
    const end = l.path.at(-1) as V3;
    const { p } = edgeOf(l, head);
    switch (dye.kind) {
      case 'inner': {
        /* 平常只看得到朝裡面那一面；上半部綁起來之後，留在下面的整縷都是裡面那一層 */
        const bare = up.size > 0 && l.id.startsWith('back') && !up.has(l.id);
        return bare ? { ...l, color: dye.color } : { ...l, under: dye.color };
      }
      case 'streak':
        return hash(l.id) % 100 < dye.amount ? { ...l, color: dye.color } : l;
      case 'face':
        return l.id.startsWith('side') || (l.id.startsWith('front') && Math.abs(end[0]) > 6.2)
          ? { ...l, color: dye.color }
          : l;
      case 'half':
        return (Math.abs(end[0]) > 0.4 ? end[0] : p[0]) > 0 ? { ...l, color: dye.color } : l;
      default:
        return l;
    }
  });
}

/* ---------- 現成的綁法 ---------- */
type Knot = Pick<Tie, 'kind' | 'at'> & { grab: GrabKind; tight?: number; size?: number };
export const LOOKS: readonly { id: string; name: string; ties: readonly Knot[] }[] = [
  { id: 'halfflip', name: '公主頭反穿', ties: [{ grab: 'top', kind: 'flip', at: [0, 0.25, -1] }] },
  {
    id: 'halfbraid',
    name: '公主頭加辮子',
    ties: [{ grab: 'top', kind: 'braid', at: [0, 0.25, -1], tight: 60 }],
  },
  { id: 'lowflip', name: '低馬尾反穿', ties: [{ grab: 'rear', kind: 'flip', at: [0, -0.1, -1] }] },
  {
    id: 'loose',
    name: '鬆鬆的雙辮',
    ties: [
      { grab: 'left', kind: 'braid', at: [0.8, -0.2, -0.55], tight: 10 },
      { grab: 'right', kind: 'braid', at: [-0.8, -0.2, -0.55], tight: 10 },
    ],
  },
  {
    id: 'fish',
    name: '側邊魚骨辮',
    ties: [{ grab: 'rear', kind: 'fish', at: [0.78, -0.25, -0.55], tight: 40 }],
  },
  {
    id: 'rope',
    name: '扭繩馬尾',
    ties: [{ grab: 'rear', kind: 'rope', at: [0, 0.35, -1], tight: 60 }],
  },
  {
    id: 'buns',
    name: '低雙丸子',
    ties: [
      { grab: 'left', kind: 'bun', at: [0.68, -0.12, -0.72], tight: 30 },
      { grab: 'right', kind: 'bun', at: [-0.68, -0.12, -0.72], tight: 30 },
    ],
  },
];
/** 照現成的綁法抓、綁；list＝還沒綁的頭髮 */
export function knotted(look: string, list: readonly Lock[], head: HeadModel): Tie[] {
  const want = LOOKS.find((l) => l.id === look)?.ties ?? [];
  return want.flatMap(({ grab, at, ...v }, i) => {
    const locks = grabbed(list, grab, head);
    const pair = want.length === 2 ? `t${1 - i}` : '';
    return locks.length
      ? [{ ...plainTie(), ...v, id: `t${i}`, at: [...at] as V3, locks, pair }]
      : [];
  });
}
/** 綁得起來的長度；短髮要先留長 */
export const LONG_BACKS: readonly HairStyle['back'][] = [
  'layer',
  'long',
  'hime',
  'wolf',
  'curly',
  'flip',
];
