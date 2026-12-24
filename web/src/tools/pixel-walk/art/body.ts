/** 身體：腿、褲裙、上衣、袖子 */
import type { BottomId, Colors, Look, TopId } from '../parts';
import {
  and,
  below,
  blend,
  chain,
  ell,
  from,
  limb,
  line,
  type Mask,
  or,
  poly,
  ramp,
  rect,
  type Sprite,
  sub,
} from './pen';
import type { Joints, P2, Pose } from './rig';

/* ---------- 腿 ---------- */

export function legs(s: Sprite, look: Look, c: Colors, j: Joints, side: 'near' | 'far'): void {
  const l = side === 'near' ? j.nearLeg : j.farLeg;
  const far = side === 'far';
  const dim = (h: string) => (far ? ramp(h).shade : h);
  const { hip, knee, ankle } = l;
  const thigh = limb(hip[0], hip[1], knee[0], knee[1], 2.1, 1.9);
  const shin = limb(knee[0], knee[1], ankle[0], ankle[1], 1.9, 1.7);
  const all = or(thigh, shin);
  const style = look.legs;
  const pants = look.bottom === 'pants' && !HEM[look.top]?.bare;
  const baggy = look.bottom === 'baggy' && !HEM[look.top]?.bare;
  s.part(all, dim(c.skin), { shade: 1 });
  /* 襪子、靴子蓋到哪裡：從腳踝沿著小腿往上幾點（腳很短，鞋子上面看得到的只有三點左右） */
  const long = Math.max(0.1, Math.hypot(knee[0] - ankle[0], knee[1] - ankle[1]));
  const up = (x: number, y: number) =>
    ((x - ankle[0]) * (knee[0] - ankle[0]) + (y - ankle[1]) * (knee[1] - ankle[1])) / long;
  const reach = (k0: number, k1: number): Mask =>
    and(
      all,
      from((x, y) => up(x, y) >= k0 && up(x, y) < k1),
    );
  const sock = { socks: 2.5, knee: 3.5, thigh: 99, tights: 99 }[style as string];
  if (sock) {
    s.part(reach(-9, sock), dim(c.legs), { shade: 1, bare: sock < 9 });
    if (style === 'thigh') s.tint(reach(3.5, 4.5), dim(c.accent));
  }
  if (pants || baggy) {
    const wide = baggy ? 0.9 : 0.2;
    const m = or(
      limb(hip[0], hip[1], knee[0], knee[1], 2.3 + wide * 0.4, 2 + wide),
      limb(knee[0], knee[1], ankle[0], ankle[1] - (baggy ? 0.6 : 0), 2 + wide, 1.8 + wide * 0.8),
    );
    s.part(m, dim(c.bottom), { shade: 1 });
  }
  /* 鞋 */
  const [ax, ay] = [ankle[0], ankle[1]];
  const sole = Math.round(ay) + 3;
  const x = Math.round(ax);
  if (style === 'sandals') {
    s.part(or(rect(x - 2, sole - 1, 6, 1)), dim(c.shoes), { shade: 0 });
    s.paint(rect(x - 1, sole - 3, 4, 2), dim(c.legs)).dot(x + 1, sole - 3, dim(c.accent));
    return;
  }
  const shoe = or(rect(x - 2, sole - 3, 4, 3), rect(x - 1, sole - 2, 5, 2));
  if (style === 'boots' || style === 'longBoots' || style === 'greaves') {
    const metal = style === 'greaves';
    const m = or(reach(-9, style === 'boots' ? 2.5 : 99), shoe);
    s.part(m, dim(metal ? c.item : c.shoes), { shade: 1, light: metal ? 1 : 0 });
    if (!far && !metal) s.dot(x - 1, sole - 4, ramp(c.shoes).light);
    if (metal) s.part(ell(knee[0] + 0.4, knee[1], 1.6), dim(c.item), { light: 1 });
  } else s.part(shoe, dim(c.shoes), { shade: 0 });
  const r = ramp(dim(c.shoes));
  if (style !== 'greaves') {
    s.paint(rect(x - 2, sole - 1, 6, 1), r.shade);
    if (!far) s.dot(x + 1, sole - 3, r.light);
  }
}

/* ---------- 裙襬 ---------- */

interface Hem {
  color: 'main' | 'bottom' | 'sub';
  /** 腰的位置與裙襬長到哪裡（站直時的 y） */
  y0: number;
  y1: number;
  flare: number;
  /** 幾格一條褶子（0＝沒有） */
  pleat: number;
  /** 下襬一條邊的顏色 */
  trim?: keyof Colors;
  /** 前面打開（大衣、開衩），看得到裡面的腿 */
  open?: boolean;
  /** 不用再畫褲裙 */
  bare?: boolean;
  /** 腰上沒有線（和上衣同一塊布） */
  plain?: boolean;
  /** 白色荷葉邊 */
  frill?: boolean;
}
export const HEM: Partial<Record<TopId, Hem>> = {
  dress: { color: 'main', y0: 42, y1: 52, flare: 4, pleat: 4, trim: 'sub', bare: true },
  maid: { color: 'main', y0: 42, y1: 52, flare: 4, pleat: 4, bare: true, frill: true },
  idol: {
    color: 'main',
    y0: 42,
    y1: 50,
    flare: 5,
    pleat: 3,
    trim: 'accent',
    bare: true,
    frill: true,
  },
  gothic: {
    color: 'main',
    y0: 42,
    y1: 53,
    flare: 5,
    pleat: 3,
    trim: 'accent',
    bare: true,
    frill: true,
  },
  qipao: {
    color: 'main',
    y0: 43,
    y1: 54,
    flare: 0.5,
    pleat: 0,
    trim: 'accent',
    bare: true,
    plain: true,
  },
  trench: { color: 'main', y0: 42, y1: 53, flare: 2.4, pleat: 0, open: true },
  lab: { color: 'main', y0: 42, y1: 53, flare: 2, pleat: 0, open: true, plain: true },
  robe: { color: 'main', y0: 42, y1: 57, flare: 3.4, pleat: 5, trim: 'accent', bare: true },
  cassock: { color: 'main', y0: 42, y1: 57, flare: 2, pleat: 0, bare: true, plain: true },
  kimono: { color: 'main', y0: 43, y1: 56, flare: 0.8, pleat: 0, trim: 'sub', bare: true },
  leather: { color: 'main', y0: 43, y1: 48, flare: 1.6, pleat: 3 },
  tee: { color: 'main', y0: 44, y1: 47, flare: 0.2, pleat: 0, plain: true },
  hoodie: { color: 'main', y0: 44, y1: 48, flare: 0.8, pleat: 0, plain: true },
  sweater: { color: 'main', y0: 44, y1: 47, flare: 0.4, pleat: 0, plain: true },
  blazer: { color: 'main', y0: 43, y1: 48, flare: 1, pleat: 0, open: true, plain: true },
  suit: { color: 'main', y0: 43, y1: 48, flare: 0.8, pleat: 0, open: true, plain: true },
};
const SKIRTS: Partial<Record<BottomId, Hem>> = {
  shorts: { color: 'bottom', y0: 44, y1: 50, flare: 0.6, pleat: 0 },
  pants: { color: 'bottom', y0: 44, y1: 47, flare: 0, pleat: 0 },
  baggy: { color: 'bottom', y0: 44, y1: 48, flare: 0.4, pleat: 0 },
  pleated: { color: 'bottom', y0: 43, y1: 50, flare: 3, pleat: 3 },
  skirt: { color: 'bottom', y0: 43, y1: 50, flare: 2, pleat: 0, trim: 'accent' },
  puffy: { color: 'bottom', y0: 42, y1: 51, flare: 5, pleat: 4, frill: true },
  longSkirt: { color: 'bottom', y0: 43, y1: 56, flare: 3, pleat: 5 },
  hakama: { color: 'bottom', y0: 41, y1: 56, flare: 3, pleat: 3 },
};

function hem(s: Sprite, h: Hem, c: Colors, j: Joints, pose: Pose): void {
  const color = c[h.color];
  const r = ramp(color);
  const [bx, by] = j.body;
  const y0 = h.y0 + by;
  if (pose.sit) {
    /* 坐著：蓋在大腿上 */
    const long = Math.min(12, (h.y1 - h.y0) * 0.9);
    const m = poly(
      27 + bx,
      y0,
      38 + bx,
      y0,
      36 + bx + long * 0.6,
      50.4,
      34 + bx + long,
      56.6,
      25 + bx - h.flare * 0.7,
      58,
      25.6 + bx,
      52,
    );
    s.part(m, color, { shade: 1, light: 1 });
    if (h.frill || h.trim) s.tint(and(m, below(m, 57)), h.frill ? '#ffffff' : c[h.trim!]);
    return;
  }
  const y1 = Math.min(58.4, h.y1 + by * (h.y1 > 54 ? 0.4 : 1));
  const t = Math.min(1, (y1 - 47) / 9);
  const at = (leg: Joints['nearLeg']) =>
    t < 0.5
      ? leg.hip[0] + (leg.knee[0] - leg.hip[0]) * t * 2
      : leg.knee[0] + (leg.ankle[0] - leg.knee[0]) * (t - 0.5) * 2;
  const reachK = h.y1 <= 48 ? 0.4 : 1;
  const xs = [at(j.nearLeg), at(j.farLeg)];
  const wind = pose.sway * (h.flare > 1.5 ? 0.7 : 0.25);
  const left =
    Math.min(27.4 + bx, bx + 27.4 + (Math.min(...xs) - 2.6 - 27.4 - bx) * reachK) - h.flare - wind;
  const right =
    Math.max(37 + bx, bx + 37 + (Math.max(...xs) + 2.4 - 37 - bx) * reachK) +
    h.flare * 0.8 -
    wind * 0.4;
  const mid = (y0 + y1) / 2;
  const m = poly(
    28 + bx,
    y0,
    37 + bx,
    y0,
    (37 + bx) * 0.36 + right * 0.64,
    mid,
    right,
    y1 - 0.4,
    right - 1.4,
    y1 + 0.5,
    left + 1.4,
    y1 + 0.5,
    left,
    y1 - 0.4,
    (28 + bx) * 0.36 + left * 0.64,
    mid,
  );
  let shape = m;
  if (h.open) {
    const cx = 35.4 + bx;
    shape = sub(m, poly(cx, y0 + 1, right - 1.6, y1 + 2, right - 5.4, y1 + 2));
  }
  s.part(shape, color, { shade: 1, light: h.flare > 1.5 ? 1 : 0 });
  /* 和上衣同一塊布：腰上不要有線 */
  if (h.plain) s.tint(rect(Math.round(28 + bx), Math.round(y0) - 1, 9, 2), color);
  if (h.pleat) {
    const n = Math.max(2, Math.round((right - left) / h.pleat));
    for (let i = 1; i < n; i++) {
      const x1 = left + ((right - left) * i) / n;
      const x0 = 28 + bx + (9 * i) / n;
      s.tint(line(x0 + (x1 - x0) * 0.3, y0 + (y1 - y0) * 0.3, x1, y1), i % 2 ? r.shade : r.deep);
    }
  }
  const low = Math.floor(y1 + 0.5);
  if (h.trim) s.tint(and(shape, rect(-20, low - 1, 100, 1)), c[h.trim]);
  if (h.frill)
    for (let x = Math.ceil(left); x <= right; x++) {
      s.dot(x, low, '#ffffff');
      if ((x & 1) === 0) s.dot(x, low + 1, '#e4e2f0');
    }
}
export function lower(s: Sprite, look: Look, c: Colors, j: Joints, pose: Pose): void {
  const top = HEM[look.top];
  if (top?.bare) return;
  const h = SKIRTS[look.bottom];
  if (h) hem(s, h, c, j, pose);
  if (look.bottom === 'hakama')
    s.tint(rect(27 + j.body[0], 41 + j.body[1], 12, 2), ramp(c.bottom).light);
}
export function coat(s: Sprite, look: Look, c: Colors, j: Joints, pose: Pose): void {
  const h = HEM[look.top];
  if (h) hem(s, h, c, j, pose);
}

/* ---------- 上衣 ---------- */

const TORSO = poly(
  28.4,
  33,
  37.4,
  33,
  39.4,
  36,
  38.4,
  41,
  37.6,
  43,
  38.2,
  47.4,
  27.2,
  47.4,
  27.8,
  43,
  27,
  40,
  26.6,
  36,
);
const at = (m: Mask, [x, y]: P2): Mask => {
  const [dx, dy] = [Math.round(x), Math.round(y)];
  return dx || dy
    ? from((a, b) => !!m[(b - dy + 24) * 112 + a - dx + 24], [20 + dx, 28 + dy, 46 + dx, 52 + dy])
    : m;
};
export function torso(s: Sprite, look: Look, c: Colors, j: Joints): void {
  const b = j.body;
  const [bx, by] = [Math.round(b[0]), Math.round(b[1])];
  const T = at(TORSO, b);
  const put = (x: number, y: number, color: string) => s.dot(x + bx, y + by, color);
  const pic = (x: number, y: number, rows: readonly string[], k: Record<string, string>) =>
    s.sprite(x + bx, y + by, rows, k);
  const tint = (m: Mask, color: string) => s.tint(at(m, b), color);
  const M = ramp(c.main);
  const S = ramp(c.sub);
  const A = ramp(c.accent);
  const skin = ramp(c.skin);
  /* 脖子 */
  s.part(rect(32 + bx, 30 + by, 4, 4), c.skin, { shade: 0 });
  s.paint(rect(32 + bx, 31 + by, 4, 2), skin.shade);
  const body = (color = c.main) => s.part(T, color, { shade: 1, light: 1 });
  const belt = (y: number, color: string, buckle?: string) => {
    s.tint(and(T, rect(20 + bx, y + by, 26, 2)), color);
    if (buckle) pic(34, y, ['bb', 'bb'], { b: buckle });
  };
  /** 領口露出皮膚 */
  const vneck = () => pic(33, 33, ['sss', '.s.'], { s: c.skin });
  const lapels = (inner: string, tie?: string) => {
    tint(poly(32.6, 32, 38, 32, 35.4, 42), inner);
    s.tint(at(line(32, 33, 35, 41), b), M.line);
    s.tint(at(line(38, 33, 36, 41), b), M.deep);
    if (tie) pic(34, 33, ['tt', 'tt', '.t', '.t', '.t', '.t', '.t'], { t: tie });
  };
  const buttons = (x: number, ys: readonly number[], color: string) => {
    for (const y of ys) put(x, y, color);
  };
  switch (look.top) {
    case 'tee':
      body();
      vneck();
      tint(rect(20, 41, 30, 1), c.sub);
      tint(rect(20, 43, 30, 1), c.sub);
      break;
    case 'tank':
      body();
      pic(31, 33, ['sssss', '.sss.', '..s..'], { s: c.skin });
      tint(rect(26, 33, 2, 4), c.skin);
      tint(rect(20, 45, 30, 1), M.shade);
      break;
    case 'shirt':
      body(c.sub);
      s.tint(at(line(35, 35, 35, 47), b), S.shade);
      pic(
        32,
        32,
        ['ww.ww', '.wtw.', '.ttt.', '..t..', '..t..', '..t..', '.tt..', '.ttt.', '..t..'],
        {
          w: S.light,
          t: c.accent,
        },
      );
      s.dot(35 + bx, 38 + by, A.shade);
      break;
    case 'sweater':
      body();
      pic(31, 32, ['ccccc', '.ccc.'], { c: M.light });
      for (const y of [37, 40, 43])
        for (let x = 27; x < 39; x += 2) s.tint(at(rect(x, y, 1, 1), b), M.shade);
      tint(rect(20, 46, 30, 1), M.shade);
      break;
    case 'hoodie':
      body();
      pic(29, 31, ['hhhhhhhh', 'hdddddhh', '.hddddh.'], { h: M.light, d: M.deep });
      pic(33, 34, ['w..w', 'w..w', 'w..w'], { w: c.sub });
      pic(31, 42, ['.kkkkkk', 'k.....k', 'k.....k'], { k: M.deep });
      break;
    case 'vest':
      body(c.sub);
      tint(poly(26, 33, 32.4, 33, 34.6, 39, 34.6, 48, 26, 48), c.main);
      tint(poly(38, 33, 40, 33, 40, 48, 35.6, 48, 35.6, 39), c.main);
      s.tint(at(line(32, 33, 35, 39, 35, 47), b), M.line);
      pic(33, 33, ['a.a', '.a.', 'a.a'], { a: c.accent });
      buttons(34, [41, 44], A.light);
      break;
    case 'sailor':
      body(c.main);
      tint(poly(26, 32, 40, 32, 40, 37, 35.4, 38, 27, 38), c.sub);
      pic(33, 32, ['sss', '.s.'], { s: c.skin });
      s.tint(at(line(27, 37, 33, 37), b), '#ffffff');
      s.tint(at(line(37, 36, 39, 36), b), '#ffffff');
      pic(32, 36, ['aa.aa', 'aaaaa', '.a.a.', '.a.a.'], { a: c.accent });
      put(34, 37, A.shade);
      break;
    case 'blazer':
      body();
      lapels(c.sub, c.accent);
      buttons(34, [43, 45], '#f0cf6a');
      break;
    case 'suit':
      body();
      lapels(c.sub, c.accent);
      buttons(34, [43], M.light);
      pic(29, 37, ['ww'], { w: '#ffffff' });
      break;
    case 'gakuran':
      body();
      tint(rect(31, 32, 7, 2), M.shade);
      s.tint(at(line(35, 33, 35, 47), b), M.deep);
      buttons(34, [35, 38, 41, 44], '#f0cf6a');
      pic(32, 32, ['a'], { a: c.accent });
      break;
    case 'jacket':
      body(c.sub);
      tint(poly(26, 33, 32, 33, 33.4, 48, 26, 48), c.main);
      tint(poly(38, 33, 40, 33, 40, 48, 37, 48), c.main);
      s.tint(at(line(32, 33, 33, 47), b), M.line);
      s.tint(at(line(38, 33, 37, 47), b), M.line);
      pic(30, 33, ['ll', '.l'], { l: M.light });
      put(30, 38, '#d5d9e2');
      put(30, 40, '#d5d9e2');
      break;
    case 'trench':
      body();
      lapels(c.sub, c.accent);
      belt(42, M.deep, '#f0cf6a');
      buttons(31, [37, 40], M.line);
      break;
    case 'lab':
      body();
      tint(poly(32.4, 32, 38.4, 32, 37, 48, 34, 48), c.sub);
      s.tint(at(line(32, 33, 34, 47), b), M.deep);
      s.tint(at(line(38, 33, 37, 47), b), M.deep);
      pic(34, 33, ['tt', '.t', '.t', '.t', '.t'], { t: c.accent });
      pic(29, 38, ['bb', 'mm', 'mm'], { b: '#4a6fd0', m: M.shade });
      break;
    case 'dress':
      body();
      pic(31, 32, ['wwwwww', '.wssw.', '..ww..'], { w: c.sub, s: c.skin });
      pic(33, 35, ['a.a', '.a.'], { a: c.accent });
      belt(42, c.accent);
      break;
    case 'maid':
      body();
      tint(poly(31, 36, 38, 36, 38.4, 48, 30.6, 48), '#ffffff');
      pic(31, 32, ['wwwwww', '.waaw.', '..aa..'], { w: '#ffffff', a: c.accent });
      tint(rect(27, 34, 2, 6), '#ffffff');
      belt(42, '#e6e4f2');
      break;
    case 'idol':
      body();
      tint(poly(32.6, 33, 38, 33, 36.6, 42, 33.6, 42), c.sub);
      pic(33, 33, ['s.s', '...'], { s: c.skin });
      pic(32, 34, ['aa.aa', '.aaa.', 'aa.aa'], { a: c.accent });
      buttons(35, [38, 40], '#f0cf6a');
      belt(42, c.accent, '#f0cf6a');
      break;
    case 'gothic':
      body();
      pic(31, 32, ['wwwwww', '.wwww.', 'w.aa.w', '..aa..'], { w: '#ffffff', a: c.accent });
      for (const y of [37, 39, 41]) pic(33, y, ['a.a'], { a: c.sub });
      belt(42, c.accent);
      break;
    case 'qipao':
      body();
      tint(rect(32, 32, 5, 1), c.accent);
      s.tint(at(line(35, 33, 37, 35, 39, 36), b), c.accent);
      pic(29, 39, ['.g.', 'ggg', '.g.'], { g: A.light });
      put(36, 41, A.light);
      break;
    case 'kimono':
    case 'miko': {
      body(c.main);
      const w = look.top === 'miko' ? c.accent : c.sub;
      pic(33, 32, ['sss', '.s.'], { s: c.skin });
      s.tint(at(or(line(32, 32, 36, 38), line(31, 32, 35, 38)), b), w);
      s.tint(at(line(37, 32, 34, 36), b), w);
      if (look.top === 'kimono') {
        belt(40, c.accent);
        tint(rect(20, 42, 30, 2), c.accent);
        s.tint(at(rect(20, 41, 30, 1), b), A.light);
        tint(rect(20, 44, 30, 1), A.shade);
      }
      break;
    }
    case 'leather':
      body();
      vneck();
      s.tint(at(line(35, 35, 35, 41), b), M.line);
      for (const y of [36, 38, 40]) pic(34, y, ['c.c'], { c: M.light });
      s.tint(at(line(27, 35, 37, 42), b), A.shade);
      belt(42, c.accent, '#f0cf6a');
      break;
    case 'armor': {
      const K = ramp(c.main);
      body();
      s.tint(at(line(35, 34, 35, 42), b), K.shade);
      tint(ell(31, 37, 2.6, 2), K.light);
      tint(rect(20, 32, 30, 1), c.sub);
      belt(42, c.sub, c.accent);
      pic(34, 36, ['a', 'a'], { a: c.accent });
      tint(rect(20, 45, 30, 1), K.deep);
      break;
    }
    case 'robe':
      body();
      s.tint(at(line(32, 33, 35, 39, 35, 47), b), c.sub);
      s.tint(at(line(38, 33, 36, 38), b), c.sub);
      vneck();
      belt(42, c.accent);
      put(35, 43, A.light);
      break;
    case 'cassock':
      body();
      pic(32, 32, ['mwwm'], { m: M.shade, w: '#ffffff' });
      buttons(35, [35, 37, 39, 41, 45, 47], M.light);
      s.tint(at(or(line(31, 33, 34, 38), line(38, 33, 35, 38)), b), '#d9b75a');
      pic(33, 38, ['.g.', 'ggg', '.g.', '.g.'], { g: '#f0cf6a' });
      belt(43, c.accent);
      break;
  }
}

/* ---------- 手臂 ---------- */

interface Sleeve {
  color: 'main' | 'sub' | 'skin';
  /** 0＝沒有、1＝短袖、2＝長袖 */
  len: 0 | 1 | 2;
  /** 袖口比上臂寬多少 */
  wide?: number;
  cuff?: keyof Colors | 'white';
  puff?: boolean;
  pad?: boolean;
}
const SLEEVES: Record<TopId, Sleeve> = {
  tee: { color: 'main', len: 1 },
  tank: { color: 'skin', len: 0 },
  shirt: { color: 'sub', len: 2 },
  sweater: { color: 'main', len: 2, wide: 0.4 },
  hoodie: { color: 'main', len: 2, wide: 0.5 },
  vest: { color: 'sub', len: 2 },
  sailor: { color: 'main', len: 1, wide: 0.5, cuff: 'sub' },
  blazer: { color: 'main', len: 2, cuff: 'sub' },
  gakuran: { color: 'main', len: 2 },
  suit: { color: 'main', len: 2, cuff: 'white' },
  jacket: { color: 'main', len: 2, wide: 0.3 },
  trench: { color: 'main', len: 2, wide: 0.6 },
  lab: { color: 'main', len: 2, wide: 0.6 },
  dress: { color: 'main', len: 1, puff: true, cuff: 'sub' },
  maid: { color: 'main', len: 1, puff: true, cuff: 'white' },
  idol: { color: 'main', len: 1, puff: true, cuff: 'accent' },
  gothic: { color: 'main', len: 2, wide: 1.4, cuff: 'white' },
  qipao: { color: 'main', len: 1, cuff: 'accent' },
  kimono: { color: 'main', len: 2, wide: 2.4, cuff: 'sub' },
  miko: { color: 'main', len: 2, wide: 2.6, cuff: 'accent' },
  leather: { color: 'sub', len: 2 },
  armor: { color: 'main', len: 2, pad: true },
  robe: { color: 'main', len: 2, wide: 2, cuff: 'accent' },
  cassock: { color: 'main', len: 2, cuff: 'white' },
};
export function arm(s: Sprite, look: Look, c: Colors, j: Joints, side: 'near' | 'far'): void {
  const { shoulder, elbow, hand } = j[side];
  const dim = (h: string) => (side === 'far' ? ramp(h).shade : h);
  const v = SLEEVES[look.top];
  s.part(
    chain([shoulder[0], shoulder[1], 1.8], [elbow[0], elbow[1], 1.6], [hand[0], hand[1], 1.5]),
    dim(c.skin),
  );
  if (!v.len) return;
  const color = dim(c[v.color]);
  const w = v.wide ?? 0;
  if (v.len === 1) {
    const e: P2 = [
      shoulder[0] + (elbow[0] - shoulder[0]) * 0.7,
      shoulder[1] + (elbow[1] - shoulder[1]) * 0.7,
    ];
    const m = v.puff
      ? ell(
          shoulder[0] + (e[0] - shoulder[0]) * 0.5,
          shoulder[1] + (e[1] - shoulder[1]) * 0.5,
          3,
          2.9,
        )
      : limb(shoulder[0], shoulder[1], e[0], e[1], 2.1, 2.1 + w);
    s.part(m, color, { light: side === 'near' ? 1 : 0 });
    if (v.cuff)
      s.tint(
        limb(elbow[0] - 1, elbow[1], elbow[0] + 1, elbow[1], 0.8),
        dim(v.cuff === 'white' ? '#ffffff' : c[v.cuff]),
      );
    return;
  }
  const k = w > 1 ? 0.86 : 0.72;
  const e: P2 = [elbow[0] + (hand[0] - elbow[0]) * k, elbow[1] + (hand[1] - elbow[1]) * k];
  const m = or(
    limb(shoulder[0], shoulder[1], elbow[0], elbow[1], 2.1, 1.9 + w * 0.5),
    limb(elbow[0], elbow[1], e[0], e[1], 1.9 + w * 0.5, 1.8 + w),
    w > 1.5
      ? limb(e[0] - 0.6, e[1], e[0] - 1.6, e[1] + 2.6, 1.8 + w * 0.5, 1.2)
      : ell(e[0], e[1], 1),
  );
  s.part(m, color, { shade: 1, light: side === 'near' ? 1 : 0 });
  if (v.cuff) {
    const cuff = dim(v.cuff === 'white' ? '#ffffff' : c[v.cuff]);
    const far = and(
      m,
      from(
        (x, y) =>
          (x - e[0]) * (e[0] - elbow[0]) + (y - e[1]) * (e[1] - elbow[1]) > (w > 1 ? 1.4 : 0) * 1,
        [e[0] - 6, e[1] - 6, e[0] + 6, e[1] + 6],
      ),
    );
    s.paint(far, cuff);
  }
  if (v.pad) {
    s.part(ell(shoulder[0] - 0.4, shoulder[1] - 0.6, 3, 2.6), color, { light: 1 });
    s.part(limb(elbow[0], elbow[1], e[0], e[1], 1.9), dim(blend(c.main, c.item, 0.4)), {
      light: 1,
    });
  }
}
/** 手（握著東西時畫在東西前面） */
export function hand(s: Sprite, c: Colors, j: Joints, side: 'near' | 'far', glove?: string): void {
  const [x, y] = j[side].hand;
  const color = glove ?? c.skin;
  s.part(ell(x, y, 1.5), side === 'far' ? ramp(color).shade : color, { shade: 0 });
}
