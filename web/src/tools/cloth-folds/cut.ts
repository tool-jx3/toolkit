/**
 * 衣服的紙型與縫法（規格 3.3）：量人偶的身體 → 畫紙型 → 放到身體前後 → 縫起來。全部是本站自己定的版。
 * 單位公分，座標是人偶自己的（y 朝上、面向 +z、自己的左手在 +x）。純計算。
 */
import {
  arc,
  type Cloth,
  curve,
  cutFlat,
  type Gather,
  type P2,
  type P3,
  type Pin,
  partsFor,
  Sewing,
  type Side,
} from '@/core/cloth';
import { standing } from '@/core/doll/figures';
import type { Placement } from '@/core/doll/skeleton';
import { JOINTS, type Joint, limbOf } from '@/core/doll/skeleton';
import { dressing, Fitting, type Rig } from './rig';

export interface Made {
  cloth: Cloth;
  /** 布碰布時隔多開（1＝照格子） */
  gap?: number;
  /** 每個點第幾層（疊在同一件的上面時多一點） */
  layer: Float32Array;
  pins: Pin[];
}
export interface Tailor {
  rig: Rig;
  place: Placement;
  /** 全身、只有軀幹 */
  body: Fitting;
  torso: Fitting;
  /** 袖子往下斜幾度（＝穿衣服的姿勢） */
  down: number;
  step: number;
  /** 鬆緊（1＝照版） */
  loose: number;
}
export function tailorOf(
  rig: Rig,
  hands: Parameters<typeof dressing>[0],
  down: number,
  step: number,
  loose: number,
): Tailor {
  const { place } = standing(dressing(hands, down));
  const arms = new Set(['arm', 'fore', 'hand']);
  return {
    rig,
    place,
    body: new Fitting(rig, place),
    torso: new Fitting(rig, place, (j) => arms.has(limbOf(j))),
    down,
    step,
    loose,
  };
}

/* ---------- 量身 ---------- */

/** 這個高度的軀幹：每個方向離中心多遠（36 個方向）、一圈多長 */
export function girth(t: Tailor, y: number, z = 0): { r: number[]; round: number } {
  const n = 36;
  const r = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return t.torso.reach(0, y, z, Math.sin(a), Math.cos(a), 0.3, 45);
  });
  let round = 0;
  for (let i = 0; i < n; i++) {
    const [p, q] = [r[i]!, r[(i + 1) % n]!];
    round += Math.sqrt(p * p + q * q - 2 * p * q * Math.cos((Math.PI * 2) / n));
  }
  return { r, round };
}
const radius = (g: { r: number[] }, a: number): number => {
  const n = g.r.length;
  const f = ((((a / (Math.PI * 2)) % 1) + 1) % 1) * n;
  const i = Math.floor(f) % n;
  return g.r[i]! + (g.r[(i + 1) % n]! - g.r[i]!) * (f - Math.floor(f));
};

/* ---------- 共用 ---------- */

const mirror = (sides: readonly Side[]): Side[] =>
  [...sides].reverse().map((s) => ({
    ...s,
    points: [...s.points].reverse().map(([x, y]) => [-x, y] as const),
  }));
const line = (...p: P2[]): P2[] => p;
/** 往前（或往後）推到身體外面 */
function depth(t: Tailor, x: number, y: number, dir: 1 | -1, pad: number): number {
  const d = t.body.reach(x, y, 0, 0, dir, pad, 26);
  return d * dir;
}
const pinTo = (t: Tailor, bone: Joint, i: number, p: P3, hold = 1): Pin => {
  const b = t.place[bone];
  const v = b.p.clone().set(p[0], p[1], p[2]).sub(b.p).applyQuaternion(b.q.clone().invert());
  return { i, bone: JOINTS.indexOf(bone), at: [v.x, v.y, v.z], hold };
};
type Extra = number | ((u: number, v: number) => number);
const layersOf = (cloth: Cloth, list: readonly Extra[], base: number): Float32Array => {
  const out = new Float32Array(cloth.rest.length / 3).fill(base);
  /* 沒寫的是 base */
  cloth.tris.forEach((i, k) => {
    const e = list[cloth.part[Math.floor(k / 3)]!] ?? 0;
    const more = typeof e === 'number' ? e : e(cloth.uv[k * 2]!, cloth.uv[k * 2 + 1]!);
    out[i] = Math.max(out[i]!, base + more);
  });
  return out;
};

/* ---------- 上身：前後兩片，袖子連在一起裁 ---------- */

export interface TopCut {
  /** 胸圍的鬆份（1＝貼身） */
  chest: number;
  /** 長度：0＝腰、1＝腳踝 */
  long: number;
  /** 下襬每一邊多寬出多少 */
  flare: number;
  /** 袖長：0＝沒有、1＝手腕 */
  sleeve: number;
  /** 袖口平放時多寬（公分） */
  cuff: number;
  /** 腋下離肩膀多深 */
  armhole: number;
  /** 領口：半寬、前面多深、後面多深 */
  neck: readonly [number, number, number];
  open?: 'shut' | 'open' | 'wrap';
  /** 腰帶：綁到腰圍的幾倍；0＝沒有 */
  belt?: number;
  /** 束口：袖口、下襬縮成幾倍 */
  cuffTight?: number;
  hemTight?: number;
  collar?: 'stand' | 'fold' | 'hood' | 'roll';
  /** 接一片裙子：裙襬是腰的幾倍、多長（0～1，到腳踝） */
  skirt?: { full: number; long: number };
  /** 滾邊（配色）多寬 */
  trim?: number;
}

export function sewTop(t: Tailor, c: TopCut, layer: number): Made {
  const { place, step } = t;
  const arm = place.armL.p;
  const wrist = place.handL.p;
  const floor = place.footL.p.y;
  const waistY = place.waist.p.y + 4;
  const a = (t.down * Math.PI) / 180;
  const d: P2 = [Math.cos(a), -Math.sin(a)];
  const up: P2 = [Math.sin(a), Math.cos(a)];
  const limb = t.rig.body.limb / 100;
  /** 穿在外面的要大一點，袖子、腋下、肩線都離裡面那件遠一些 */
  const grow = layer * 0.7;
  const thick = 4.9 * (0.3 + 0.7 * limb) + grow;
  const loose = t.loose;
  const chest = girth(t, place.chest.p.y + 14);
  const hw = (chest.round / 4) * c.chest * loose + grow;
  const top = (x: number) => {
    /* 從身體裡面往上找到肩線；往下找會先碰到下巴 */
    for (let y = arm.y - 5; y < arm.y + 22; y += 0.3) if (t.torso.distance(x, y, 0) > 0.8) return y;
    return arm.y + 5;
  };
  const [nw0, front, back] = c.neck;
  const nw = nw0 * (0.5 + 0.5 * (chest.round / 88));
  const N: P2 = [nw, top(nw) + 0.6];
  const S: P2 = [arm.x + up[0] * (thick + 1), arm.y + up[1] * (thick + 1.1)];
  const len = Math.hypot(wrist.x - arm.x, wrist.y - arm.y) * c.sleeve;
  const W: P2 = [S[0] + d[0] * len, S[1] + d[1] * len];
  const cuff = c.cuff * loose * (0.4 + 0.6 * limb);
  const C: P2 = [W[0] - up[0] * cuff, W[1] - up[1] * cuff];
  const hemY = waistY + (floor + 3 - waistY) * c.long;
  const armY = arm.y - thick - c.armhole;
  const U: P2 = [hw, armY];
  const H: P2 = [hw + c.flare, hemY];
  const beltY = waistY;
  const waist = girth(t, waistY);

  /* 右半（x > 0），從下襬往上繞；邊的名字左右一樣，前後才縫得起來 */
  const side: Side = {
    name: 'side',
    points: c.belt && c.long > 0.15 ? line(H, [hw + c.flare * 0.1, beltY], U) : line(H, U),
  };
  const outer: Side[] =
    c.sleeve > 0
      ? [
          { name: 'under', points: curve(U, [U[0] + 2.5, U[1] + 3.5], C) },
          { name: 'cuff', points: line(C, W) },
          { name: 'top', points: line(W, S, N) },
        ]
      : [
          { name: 'hole', points: curve(U, [S[0] - 4.5, U[1] + 3], [S[0] - 1.6, S[1] - 0.4]) },
          { name: 'top', points: line([S[0] - 1.6, S[1] - 0.4], N) },
        ];
  if (c.sleeve > 0) {
    /* 袖子短的時候，腋下到袖口是直的 */
    const flat = Math.hypot(C[0] - U[0], C[1] - U[1]);
    const [fall, deep] = [len * 0.4, thick * 2 + 9];
    const beside = (x: number, y: number): P2 => [
      S[0] + d[0] * x - up[0] * y,
      S[1] + d[1] * x - up[1] * y,
    ];
    outer[0]!.points =
      /* 寬袖：腋下先窄窄的，過了上臂才垂下一大片（和服的袂） */
      cuff > deep + 8 && len > 30
        ? line(U, beside(fall, deep), beside(fall + 2, cuff - 3), beside(fall + 5, cuff), C)
        : flat < 14
          ? line(U, C)
          : curve(U, [U[0] + d[0] * 5 + 1, U[1] + 2.5 + d[1] * 5], C);
  }
  const count = (s: Side): Side => ({ ...s, parts: s.parts ?? partsFor(s.points, step) });
  const shared = [side, ...outer].map(count);
  const tag = (list: readonly Side[], k: string): Side[] =>
    list.map((s) => ({ ...s, name: `${s.name}${k}` }));
  const whole = (deep: number): Side[] => [
    { name: 'hem', points: line([-H[0], H[1]], H) },
    ...tag(shared, 'L'),
    { name: 'neck', points: curve(N, [0, N[1] - deep * 2.05], [-N[0], N[1]], 24) },
    ...tag(mirror(shared), 'R'),
  ];

  /* 顏色與束口 */
  const along = (u: number, v: number) => (Math.abs(u) - S[0]) * d[0] + (v - S[1]) * d[1];
  const trim = c.trim ?? 0;
  /** 身體這一塊（不是垂下來的寬袖） */
  const trunk = (u: number) => Math.abs(u) < hw + c.flare * 0.1 + 0.5;
  const vee = (v: number) => {
    /* 斜襟的領邊線：從頸側到腰 */
    const k = Math.min(1, Math.max(0, (N[1] - v) / (N[1] - (beltY + 6))));
    return N[0] + (-9 - N[0]) * k;
  };
  const tone = (opening: 0 | 1 | -1) => (u: number, v: number) => {
    if (c.belt && Math.abs(v - beltY) < 3.2 && trunk(u)) return 2;
    if (!trim) return 0;
    const skirt = hw + (c.flare * (armY - v)) / (armY - hemY) + 0.5;
    if (c.sleeve > 0.3 && along(u, v) > len - trim && Math.abs(u) > (v < armY ? skirt : hw))
      return 1;
    if (v < hemY + trim && trunk(u - Math.sign(u) * c.flare)) return 1;
    if (opening && c.open === 'wrap' && u * opening < vee(v) + trim) return 1;
    if (opening && c.open === 'open' && u * opening < trim + 1) return 1;
    return 0;
  };
  const gather: Gather = (u, v, dx, dy) => {
    let k = 1;
    const flat = Math.abs(dx);
    if (c.belt && Math.abs(v - beltY) < step * 1.6 && trunk(u))
      k += (Math.min(1, (waist.round * c.belt) / (hw * 4)) - 1) * flat;
    if (c.hemTight && v < hemY + 5) k += (c.hemTight - 1) * flat;
    if (c.cuffTight && c.sleeve > 0.2 && along(u, v) > len - 4.5 && Math.abs(u) > S[0]) {
      const s = Math.sign(u) || 1;
      k += (c.cuffTight - 1) * Math.abs(dx * s * up[0] + dy * up[1]);
    }
    /* 斜襟的領邊拉緊一點，才會貼著胸口 */
    if (c.open === 'wrap' && v > beltY && Math.abs(Math.abs(u) - Math.abs(vee(v))) < step * 1.2)
      k *= 1 - 0.08 * Math.abs(dy);
    /* 領口縮一點點，才會貼著脖子 */
    if (v > N[1] - 3 && Math.abs(u) < N[0] + 3) k *= 0.96;
    return k;
  };
  const pad = 1 + layer * 0.7;
  const seams = shared.filter((e) => e.name !== 'cuff' && e.name !== 'hole').map((e) => e.points);
  const fromSeam = (x: number, y: number) => {
    let best = Infinity;
    for (const pts of seams)
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1]!, pts[i]!];
        const [bx, by] = [b[0] - a[0], b[1] - a[1]];
        const len = bx * bx + by * by;
        const k = len ? Math.min(1, Math.max(0, ((x - a[0]) * bx + (y - a[1]) * by) / len)) : 0;
        best = Math.min(best, Math.hypot(a[0] + bx * k - x, a[1] + by * k - y));
      }
    return best;
  };
  const put =
    (dir: 1 | -1, extra = 0) =>
    (u: number, v: number): P3 => {
      let z = depth(t, u, v, dir, pad);
      /* 兩腿中間沒有身體：布平平地跨過去，不要陷進去 */
      const leg = Math.abs(place.shinL.p.x);
      if (v < place.hips.p.y && Math.abs(u) < leg)
        z = dir * Math.max(Math.abs(z), Math.abs(depth(t, leg, v, dir, pad)));
      /* 身體外面（袖子下面、身側）也要鼓起來一點，外面那件才包得住裡面那件 */
      const round = Math.min(1, fromSeam(Math.abs(u), v) / 4) * (0.6 + layer * 1.7);
      return [u, v, dir * Math.max(Math.abs(z) + (Math.abs(z) > 0.6 ? extra : 0), round)];
    };

  const sew = new Sewing();
  const backPiece = sew.add(cutFlat(whole(back), step, tone(0)), {
    place: put(-1),
    face: -1,
    tone: tone(0),
    gather,
  });
  const joined = shared.map((s) => s.name).filter((v) => v !== 'cuff' && v !== 'hole');
  /** 領口一圈：從前面中間往自己的左邊、後面、右邊繞回來 */
  let ring: number[] = [];
  let hem: number[] = [];
  const parts: Extra[] = [0];
  if (!c.open || c.open === 'shut') {
    const f = sew.add(cutFlat(whole(front), step, tone(0)), {
      place: put(1),
      face: 1,
      tone: tone(0),
      gather,
    });
    for (const k of ['L', 'R'])
      for (const n of joined) sew.sew(sew.side(f, n + k), sew.side(backPiece, n + k));
    const fn = sew.side(f, 'neck');
    const bn = sew.side(backPiece, 'neck');
    const mid = Math.floor(fn.length / 2);
    ring = [...fn.slice(0, mid + 1).reverse(), ...bn.slice(1, -1), ...fn.slice(mid).reverse()];
    hem = [...sew.side(f, 'hem'), ...[...sew.side(backPiece, 'hem')].reverse().slice(1)];
    parts.push(0);
  } else {
    const over = c.open === 'wrap' ? 9 * Math.min(1.3, hw / 24) : 0;
    const inner = c.open === 'wrap' ? -over : 0.8;
    const low: P2 = [c.open === 'wrap' ? -over - c.flare * 0.4 : 0.8, hemY];
    const edge: P2[] =
      c.open === 'wrap'
        ? [N, [inner, beltY + 5], low]
        : [...curve(N, [inner + 0.6, N[1] - front * 0.55], [inner, N[1] - front]), low];
    const half: Side[] = [
      { name: 'hem', points: line(low, H) },
      ...shared,
      { name: 'edge', points: edge },
    ];
    const l = sew.add(cutFlat(half, step, tone(1)), {
      place: put(1, c.open === 'wrap' ? 1.6 : 0),
      face: 1,
      tone: tone(1),
      gather,
    });
    const flip = mirror(half);
    const r = sew.add(cutFlat(flip, step, tone(-1)), {
      place: put(1),
      face: 1,
      tone: tone(-1),
      gather,
    });
    for (const n of joined) {
      sew.sew(sew.side(l, n), sew.side(backPiece, `${n}L`));
      sew.sew(sew.side(r, n), sew.side(backPiece, `${n}R`));
    }
    /* 疊在上面的只有前襟那一段；靠側邊的地方和後片同一層 */
    parts.push(
      c.open === 'wrap' ? (u) => 0.7 * Math.min(1, Math.max(0, (over + 9 - u) / 7)) : 0,
      0,
    );
    ring = sew.side(backPiece, 'neck');
  }

  /* 接裙子 */
  if (c.skirt && hem.length) {
    const drop = (hemY - floor - 3) * c.skirt.long;
    const width = hw * 4 + c.flare * 4;
    addSkirt(t, sew, {
      top: hem,
      y: hemY,
      round: width,
      full: c.skirt.full,
      drop,
      pad,
      trim,
    });
    parts.push(0);
  }
  if (c.collar && ring.length) {
    addCollar(t, sew, ring, c.collar, N, c.open === 'open' || c.open === 'wrap');
    parts.push(0.2, 0.2);
  }
  const cloth = sew.finish();
  const pins: Pin[] = [];
  const tied = c.belt ?? (c.skirt && c.long === 0 ? 1 : 0);
  if (tied) {
    /* 腰帶、洋裝接裙子的地方：腰上那一圈貼著腰，斜襟才不會散開、坐下時裙子不會被扯掉 */
    const seen = new Set<number>();
    cloth.tris.forEach((i, k) => {
      const v = cloth.uv[k * 2 + 1]!;
      const piece = cloth.part[Math.floor(k / 3)]!;
      if (piece > 2 || seen.has(i) || !trunk(cloth.uv[k * 2]!) || Math.abs(v - beltY) > step * 0.55)
        return;
      seen.add(i);
      const x = (cloth.uv[k * 2]! / hw) * (Math.PI / 2);
      const a = Math.atan2(Math.sin(x), (piece === 0 ? -1 : 1) * Math.cos(x));
      const extra = parts[piece] ?? 0;
      const more = typeof extra === 'number' ? extra : extra(cloth.uv[k * 2]!, v);
      const r = (radius(waist, a) + 0.4) * Math.max(1, tied) + (layer + more) * 0.6;
      pins.push(pinTo(t, 'waist', i, [Math.sin(a) * r, v, Math.cos(a) * r], 0.5));
    });
  }
  return { cloth, layer: layersOf(cloth, parts, layer), pins };
}

/** 領子：站著、翻下來、帽子、高領（反摺） */
function addCollar(
  t: Tailor,
  sew: Sewing,
  ring: readonly number[],
  kind: NonNullable<TopCut['collar']>,
  N: P2,
  opened: boolean,
): void {
  const { step } = t;
  const pos = (i: number): P3 => sew.at(ring[i]!);
  let round = 0;
  const far = [0];
  for (let i = 1; i < ring.length; i++) {
    const [a, b] = [pos(i - 1), pos(i)];
    round += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    far.push(round);
  }
  const at = (u: number): P3 => {
    let i = 1;
    while (i < ring.length - 1 && far[i]! < u) i++;
    const k = Math.min(1, Math.max(0, (u - far[i - 1]!) / (far[i]! - far[i - 1]! || 1)));
    const [a, b] = [pos(i - 1), pos(i)];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  };
  const parts = ring.length - 1;
  if (kind === 'hood') {
    /* 左右兩片，後面與頭頂縫起來 */
    const half = Math.floor(ring.length / 2);
    const head = t.place.head.p;
    const k = t.rig.body.head / 100;
    const tall = head.y + 25 * k - N[1];
    const deep = 12.5 * k;
    const base = far[half]!;
    const crown = [
      ...curve([base, 0], [base + 4, tall * 0.35], [base * 0.5 + deep, tall * 0.62], 10),
      ...curve(
        [base * 0.5 + deep, tall * 0.62],
        [base * 0.5 + deep, tall],
        [base * 0.5 + 1, tall],
        10,
      ).slice(1),
      [1.5, tall * 0.96] as const,
    ];
    const shape: Side[] = [
      { name: 'neck', points: line([0, 0], [base, 0]), parts: half },
      { name: 'crown', points: crown, parts: partsFor(crown, step) },
      { name: 'face', points: line([1.5, tall * 0.96], [0, 0]) },
    ];
    const flat = cutFlat(shape, step);
    const made = [1, -1].map((s) =>
      sew.add(flat, {
        face: s > 0 ? 1 : -1,
        place: (u, v) => {
          const p = at(s > 0 ? u : round - u);
          const f = Math.min(1, v / (tall * 0.4));
          const z = 8 * k + head.z - (u / (base * 0.5 + deep)) * (deep * 2 - 2);
          const zz = p[2] + (z - p[2]) * f;
          const y = N[1] + v;
          const x = t.body.reach(0, y, zz, s, 0, 1.6, 24);
          return [s * Math.max(x, 0.2), p[1] + (y - p[1]) * f, zz];
        },
      }),
    ) as [number, number];
    sew.sew(sew.side(made[0], 'neck'), ring.slice(0, half + 1));
    sew.sew(sew.side(made[1], 'neck'), [...ring].reverse().slice(0, half + 1));
    sew.sew(sew.side(made[0], 'crown'), sew.side(made[1], 'crown'));
    return;
  }
  const [stand, fall] = { stand: [4.2, 0], fold: [3.2, 6.2], roll: [9, 8] }[kind] as [
    number,
    number,
  ];
  const tall = stand + fall;
  const points = kind === 'fold' && !opened ? 3 : 0;
  const strip: Side[] = [
    { name: 'neck', points: line([0, 0], [round, 0]), parts },
    { name: 'end', points: line([round, 0], [round + points, tall]) },
    { name: 'rim', points: line([round + points, tall], [-points, tall]) },
    { name: 'start', points: line([-points, tall], [0, 0]) },
  ];
  const id = sew.add(cutFlat(strip, Math.min(step, tall / 4)), {
    tone: kind === 'roll' ? 0 : 1,
    /* 沿著領口往自己的左邊走，外面是朝外 */
    face: 1,
    place: (u, v) => {
      const p = at(Math.min(round, Math.max(0, u)));
      const l = Math.hypot(p[0], p[2]) || 1;
      const out = v <= stand ? 0.25 * v : 0.25 * stand + 1.1 + (v - stand) * 0.55;
      const y = v <= stand ? v : stand - (v - stand) * 0.85;
      return [p[0] * (1 + out / l), p[1] + y, p[2] * (1 + out / l)];
    },
    gather: (_u, v, dx) => 1 - 0.06 * Math.abs(dx) * Math.max(0, 1 - Math.abs(v - stand) / 3),
  });
  sew.sew(sew.side(id, 'neck'), ring);
  if (kind === 'roll') sew.sew(sew.side(id, 'start'), sew.side(id, 'end'), true);
}

/* ---------- 裙子 ---------- */

interface SkirtSpec {
  /** 接在哪一圈點上（從自己的右側往前、左、後繞）；沒有就釘在腰上 */
  top: readonly number[] | null;
  y: number;
  /** 腰的長度（布） */
  round: number;
  /** 下襬是腰的幾倍 */
  full: number;
  drop: number;
  pad: number;
  trim?: number;
}
/** 扇形的裙片，捲成圓錐放在身體外面。回傳片的編號 */
function addSkirt(t: Tailor, sew: Sewing, s: SkirtSpec): number {
  const { step } = t;
  /* 布的寬度：扇形最多張到 330 度，再多就在腰上抽細褶 */
  const most = (330 * Math.PI) / 180;
  const fan = Math.min(most, ((s.full - 1) * s.round) / s.drop);
  const gather = fan < 0.12 ? s.full : Math.max(1, (s.round * s.full) / (s.round + fan * s.drop));
  const width = s.round * gather;
  const straight = fan < 0.12;
  const parts = s.top ? s.top.length - 1 : partsFor(line([0, 0], [width, 0]), step);
  const r0 = straight ? 0 : width / fan;
  const deg = (fan * 180) / Math.PI;
  const sides: Side[] = straight
    ? [
        { name: 'hem', points: line([0, -s.drop], [width, -s.drop]) },
        { name: 'end', points: line([width, -s.drop], [width, 0]) },
        { name: 'waist', points: line([width, 0], [0, 0]), parts },
        { name: 'start', points: line([0, 0], [0, -s.drop]) },
      ]
    : [
        { name: 'hem', points: arc(0, 0, r0 + s.drop, 270 - deg / 2, 270 + deg / 2, 90) },
        {
          name: 'end',
          points: line(polar(r0 + s.drop, 270 + deg / 2), polar(r0, 270 + deg / 2)),
        },
        { name: 'waist', points: arc(0, 0, r0, 270 + deg / 2, 270 - deg / 2, 60), parts },
        {
          name: 'start',
          points: line(polar(r0, 270 - deg / 2), polar(r0 + s.drop, 270 - deg / 2)),
        },
      ];
  const g = girth(t, s.y);
  /* 圓錐張開多少：照布的寬度，最多接近平的 */
  const lean = Math.min(
    1.25,
    Math.asin(Math.min(0.94, Math.max(0.16, fan / (Math.PI * 2)))) + 0.05,
  );
  const waves = Math.max(5, Math.round(s.full * 4));
  const tone = (u: number, v: number) => {
    const down = straight ? -v : Math.hypot(u, v) - r0;
    return s.trim && down > s.drop - s.trim ? 1 : 0;
  };
  const id = sew.add(cutFlat(sides, step, tone), {
    face: 1,
    tone,
    place: (u, v) => {
      const k = straight ? u / width : (Math.atan2(v, u) / Math.PI + 0.5) / (deg / 180) + 0.5;
      const down = straight ? -v : Math.hypot(u, v) - r0;
      /* 從自己的右側（−x）往前繞；k 往 +x 走 */
      const a = -Math.PI / 2 + k * Math.PI * 2;
      const y = s.y - down * Math.cos(lean);
      const free = Math.min(1, down / 14);
      const clear = t.torso.reach(0, y, 0, Math.sin(a), Math.cos(a), s.pad, 45);
      const r =
        Math.max(radius(g, a) + 0.7 + down * Math.sin(lean), clear) +
        free * Math.min(4, gather * 1.2) * Math.sin(a * waves);
      return [Math.sin(a) * r, y, Math.cos(a) * r];
    },
  });
  sew.sew(sew.side(id, 'start'), sew.side(id, 'end'), true);
  if (s.top) sew.sew(sew.side(id, 'waist'), s.top, true);
  return id;
}
const polar = (r: number, deg: number): P2 => [
  Math.cos((deg * Math.PI) / 180) * r,
  Math.sin((deg * Math.PI) / 180) * r,
];

export interface SkirtCut {
  long: number;
  /** 下襬是腰的幾倍 */
  full: number;
  /** 百褶：幾摺；0＝沒有 */
  pleats?: number;
  trim?: number;
}
export function sewSkirt(t: Tailor, c: SkirtCut, layer: number): Made {
  const y = t.place.hips.p.y + 9;
  const drop = (y - t.place.footL.p.y - 2) * c.long;
  const g = girth(t, y);
  const round = g.round * 1.02;
  const pad = 0.8 + layer * 0.7;
  const sew = new Sewing();
  if (c.pleats) {
    /* 刀褶：布是腰圍的三倍，每一摺往前、往回、再往前 */
    const hipRound = girth(t, t.place.hips.p.y).round * 1.06 * Math.max(1, t.loose);
    const p = hipRound / c.pleats;
    const width = p * 3 * c.pleats;
    const creases = Array.from({ length: c.pleats }, (_, i) => [
      p * (3 * i + 1),
      p * (3 * i + 2),
    ]).flat();
    const sides: Side[] = [
      { name: 'hem', points: line([0, -drop], [width, -drop]) },
      { name: 'end', points: line([width, -drop], [width, 0]) },
      { name: 'waist', points: line([width, 0], [0, 0]) },
      { name: 'start', points: line([0, 0], [0, -drop]) },
    ];
    const wide = (u: number): [number, number] => {
      const n = Math.floor(u / (p * 3));
      const f = u / p - n * 3;
      return f < 1 ? [n + f, 0] : f < 2 ? [n + 2 - f, -0.55 * (f - 1)] : [n + f - 2, -0.55];
    };
    const hips = girth(t, t.place.hips.p.y);
    const where = (u: number, v: number): P3 => {
      const [k, inner] = wide(u);
      const a = -Math.PI / 2 + (k / c.pleats!) * Math.PI * 2;
      const down = Math.min(1, -v / 9);
      const r = radius(g, a) + (radius(hips, a) - radius(g, a)) * down + 1.8 - v * 0.05;
      return [Math.sin(a) * (r + inner), y + v, Math.cos(a) * (r + inner)];
    };
    const tone = (_u: number, v: number) => (c.trim && -v > drop - c.trim ? 1 : 0);
    const id = sew.add(cutFlat(sides, p / Math.max(2, Math.ceil(p / t.step - 0.2)), tone), {
      place: where,
      face: 1,
      creases,
      tone,
    });
    sew.sew(sew.side(id, 'start'), sew.side(id, 'end'), true);
    const cloth = sew.finish();
    return {
      cloth,
      gap: 0.3,
      layer: layersOf(cloth, [0], layer),
      pins: waistPins(t, cloth, cloth.sides[0]!.waist!),
    };
  }
  addSkirt(t, sew, { top: null, y, round, full: c.full, drop, pad, trim: c.trim });
  const cloth = sew.finish();
  return {
    cloth,
    layer: layersOf(cloth, [0], layer),
    pins: waistPins(t, cloth, cloth.sides[0]!.waist!),
  };
}
/** 腰上一圈照現在的位置釘在骨盆上 */
function waistPins(t: Tailor, cloth: Cloth, list: readonly number[]): Pin[] {
  return [...new Set(list)].map((i) =>
    pinTo(t, 'hips', i, [cloth.rest[i * 3]!, cloth.rest[i * 3 + 1]!, cloth.rest[i * 3 + 2]!]),
  );
}

/* ---------- 褲子：左右前後四片 ---------- */

export interface PantsCut {
  long: number;
  /** 大腿、褲口的鬆份（1＝貼腿） */
  thigh: number;
  /** 褲口平放多寬 */
  hem: number;
  hemTight?: number;
  trim?: number;
}
export function sewPants(t: Tailor, c: PantsCut, layer: number): Made {
  const { place, step } = t;
  const limb = t.rig.body.limb / 100;
  const y = place.hips.p.y + 8.5;
  const g = girth(t, y);
  const hip = girth(t, place.hips.p.y - 2).round;
  const T = place.thighL.p;
  const F = place.footL.p;
  const len = Math.hypot(T.x - F.x, T.y - F.y);
  const d: P2 = [(F.x - T.x) / len, (F.y - T.y) / len];
  const out: P2 = [-d[1], d[0]];
  const reach = len * c.long + (c.long > 0.95 ? 3 : 0);
  const K: P2 = [T.x + d[0] * reach, T.y + d[1] * reach];
  const thigh = 26.5 * limb * c.thigh * t.loose;
  const hem = c.hem * t.loose * (0.4 + 0.6 * limb);
  const ww = g.round / 4;
  const hw = (hip / 4) * 1.04 * Math.max(1, 0.75 + 0.25 * c.thigh * t.loose);
  const crotch = place.hips.p.y - 12.5 - 2 * (c.thigh - 1);
  const need = Math.max(0, thigh - hw);
  const half = (ext: number, drop: number): Side[] => {
    const inner: P2 = [K[0] - out[0] * hem * 0.5, K[1] - out[1] * hem * 0.5];
    const outer: P2 = [K[0] + out[0] * hem * 0.5, K[1] + out[1] * hem * 0.5];
    const wide: P2 = [hw + need * 0.35, crotch + 4];
    return [
      { name: 'hem', points: line(inner, outer) },
      {
        name: 'out',
        points: line(outer, wide, [hw, y - 11], [ww, y]),
        parts: partsFor(line(outer, wide, [ww, y]), step),
      },
      { name: 'waist', points: line([ww, y], [0, y + drop]) },
      {
        name: 'centre',
        points: [
          ...line([0, y + drop], [0, crotch + 8]),
          ...curve([0, crotch + 8], [0, crotch], [-ext, crotch], 8).slice(1),
        ],
      },
      {
        name: 'in',
        points: line([-ext, crotch], inner),
        parts: partsFor(line([0, crotch], inner), step),
      },
    ];
  };
  const pad = 0.8 + layer * 0.7;
  const extF = 3.5 + need * 0.25;
  const extB = 7 + need * 0.4;
  const put =
    (dir: 1 | -1, sign: 1 | -1, ext: number) =>
    (u: number, v: number): P3 => {
      const s = u * sign;
      if (s >= 0.4 || v > crotch + 8) return [u, v, depth(t, u, v, dir, pad)];
      const z = depth(t, 0.4 * sign, v, dir, pad);
      return [0.4 * sign, v, z * Math.max(0, 1 - (0.4 - s) / ext)];
    };
  const sew = new Sewing();
  const hemLine = (u: number, v: number) => (Math.abs(u) - T.x) * d[0] + (v - T.y) * d[1];
  const gather: Gather | undefined = c.hemTight
    ? (u, v, dx, dy) =>
        hemLine(u, v) > reach - 4.5
          ? 1 + (c.hemTight! - 1) * Math.abs(dx * (Math.sign(u) || 1) * out[0] + dy * out[1])
          : 1
    : undefined;
  const tone = (u: number, v: number) => (c.trim && hemLine(u, v) > reach - c.trim ? 1 : 0);
  const make = (ext: number, dir: 1 | -1) => {
    const l = half(ext, dir > 0 ? 0 : 1.5);
    const face = dir;
    return [
      sew.add(cutFlat(l, step, tone), { place: put(dir, 1, ext), face, gather, tone }),
      sew.add(cutFlat(mirror(l), step, tone), { place: put(dir, -1, ext), face, gather, tone }),
    ] as const;
  };
  const f = make(extF, 1);
  const b = make(extB, -1);
  for (const [p, q] of [f, b]) sew.sew(sew.side(p, 'centre'), sew.side(q, 'centre'), true);
  for (const k of [0, 1] as const)
    for (const n of ['out', 'in']) sew.sew(sew.side(f[k], n), sew.side(b[k], n));
  const cloth = sew.finish();
  const list = cloth.sides.flatMap((s) => s.waist!);
  return {
    cloth,
    layer: layersOf(cloth, [], layer),
    pins: [...new Set(list)].map((i) => {
      const [x, , z] = [cloth.rest[i * 3]!, 0, cloth.rest[i * 3 + 2]!];
      /* 照繞一圈的位置排，前後兩片才不會擠在同一邊 */
      const dir = z >= 0 ? 1 : -1;
      const a = Math.atan2(
        Math.sin((x / ww) * (Math.PI / 2)),
        dir * Math.cos((x / ww) * (Math.PI / 2)),
      );
      const r = radius(g, a) + 0.7 + layer * 0.45;
      return pinTo(t, 'hips', i, [Math.sin(a) * r, cloth.rest[i * 3 + 1]!, Math.cos(a) * r]);
    }),
  };
}

/* ---------- 披風 ---------- */

export interface CapeCut {
  long: number;
  /** 布張開幾度 */
  fan: number;
  /** 圍住脖子幾度：前面留多少開口 */
  round: number;
  hood?: boolean;
  trim?: number;
}
export function sewCape(t: Tailor, c: CapeCut, layer: number): Made {
  const { place, step } = t;
  const y = place.neck.p.y + 1.5;
  const drop = (y - place.footL.p.y - 2) * c.long;
  const nz = place.neck.p.z;
  const neck = 8.6;
  const span = (c.round * Math.PI) / 180;
  const fan = Math.min(330, c.fan) * (Math.PI / 180);
  const r0 = (neck * span * 1.12) / fan;
  const deg = (fan * 180) / Math.PI;
  const sides: Side[] = [
    { name: 'hem', points: arc(0, 0, r0 + drop, 270 - deg / 2, 270 + deg / 2, 90) },
    { name: 'end', points: line(polar(r0 + drop, 270 + deg / 2), polar(r0, 270 + deg / 2)) },
    { name: 'waist', points: arc(0, 0, r0, 270 + deg / 2, 270 - deg / 2, 60) },
    { name: 'start', points: line(polar(r0, 270 - deg / 2), polar(r0 + drop, 270 - deg / 2)) },
  ];
  const sew = new Sewing();
  /* 先離裡面的衣服遠一點，才不會一開始就穿過去 */
  const pad = 1.4 + layer * 1.8;
  const tone = (u: number, v: number) => {
    if (!c.trim) return 0;
    const r = Math.hypot(u, v) - r0;
    const k = Math.abs(Math.atan2(v, u) + Math.PI / 2);
    return r > drop - c.trim || (fan / 2 - k) * (r + r0) < c.trim ? 1 : 0;
  };
  const id = sew.add(cutFlat(sides, step, tone), {
    face: 1,
    tone,
    place: (u, v) => {
      const k = (Math.atan2(v, u) + Math.PI / 2) / fan;
      const down = Math.hypot(u, v) - r0;
      /* 後面是中間；從外面看，布的左邊在自己的左邊 */
      const a = Math.PI - k * span;
      /* 先平平地蓋過肩膀，再往下 */
      const flat = Math.min(down, 14);
      const rest = down - flat;
      const lean = 0.62;
      const yy = y + 0.6 - flat * 0.18 - rest * Math.cos(lean);
      const want = neck + flat * 0.96 + rest * Math.sin(lean);
      const clear = t.body.reach(0, yy, nz, Math.sin(a), Math.cos(a), pad, 60);
      const r = down < 3 ? want : Math.max(want, Math.min(clear, want + 22));
      return [Math.sin(a) * r, yy, nz + Math.cos(a) * r];
    },
  });
  const ring = [...sew.side(id, 'waist')];
  if (c.hood) addCollar(t, sew, ring, 'hood', [neck, y + 0.6], true);
  const cloth = sew.finish();
  return {
    cloth,
    layer: layersOf(cloth, [0, 0.3, 0.3], layer),
    pins: [...new Set(cloth.sides[0]!.waist!)].map((i) =>
      pinTo(t, 'chest', i, [cloth.rest[i * 3]!, cloth.rest[i * 3 + 1]!, cloth.rest[i * 3 + 2]!]),
    ),
  };
}

/* ---------- 圍巾、飄帶 ---------- */

export interface ScarfCut {
  /** 兩端垂下來多長（公分） */
  tails: readonly [number, number];
  wide: number;
  /** 兩端從哪裡垂下來：前面或後面 */
  to: 'front' | 'back';
}
/** 繞脖子一圈，兩端垂下來 */
export function sewScarf(t: Tailor, c: ScarfCut, layer: number): Made {
  const { place, step } = t;
  const y = place.neck.p.y + 3;
  const nz = place.neck.p.z + 0.5;
  const r = 7.6 + layer * 0.5;
  const loop = Math.PI * 2 * r;
  const [a, b] = c.tails;
  const half = c.wide / 2;
  const sides: Side[] = [
    { name: 'low', points: line([-a, -half], [loop + b, -half]) },
    { name: 'end', points: line([loop + b, -half], [loop + b, half]) },
    { name: 'high', points: line([loop + b, half], [-a, half]) },
    { name: 'start', points: line([-a, half], [-a, -half]) },
  ];
  const dir = c.to === 'front' ? 1 : -1;
  const sew = new Sewing();
  sew.add(cutFlat(sides, Math.min(step, c.wide / 5)), {
    face: 1,
    place: (u, v) => {
      const k = Math.min(1, Math.max(0, u / loop));
      const turn = (dir > 0 ? 0 : Math.PI) + (k - 0.5) * 2 * Math.PI * 1.06 + Math.PI;
      const over = u < 0 ? -u : u > loop ? u - loop : 0;
      /* 後繞的那一圈稍微外面一點，兩端才不會卡在一起 */
      const rr = r + k * 1.6 + (v + half) * 0.12;
      const x = Math.sin(turn) * rr;
      const z = nz + Math.cos(turn) * rr;
      if (!over) return [x, y + v * 0.9, z];
      /* 尾巴：直直往外伸出去，再自己掉下來 */
      const side = u < 0 ? -1 : 1;
      return [
        x + side * dir * (2 + over * 0.12),
        y + v * 0.9 - over * 0.45,
        z + dir * (1.5 + over * 0.85),
      ];
    },
  });
  const cloth = sew.finish();
  const pins: Pin[] = [];
  const seen = new Set<number>();
  cloth.tris.forEach((i, k) => {
    const u = cloth.uv[k * 2]!;
    if (seen.has(i) || u < loop * 0.12 || u > loop * 0.88) return;
    seen.add(i);
    if (Math.abs(cloth.uv[k * 2 + 1]!) > c.wide * 0.18) return;
    pins.push(
      pinTo(
        t,
        'neck',
        i,
        [cloth.rest[i * 3]!, cloth.rest[i * 3 + 1]!, cloth.rest[i * 3 + 2]!],
        0.12,
      ),
    );
  });
  return { cloth, layer: layersOf(cloth, [0], layer), pins };
}
