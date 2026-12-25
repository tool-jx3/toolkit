/** 領子。後中心 x＝0，往前繞；下緣（接領口的邊）從後中心走到前中心，長度和領口一樣。 */
import {
  add,
  along,
  between,
  chain,
  cubic,
  type Line,
  lengthOf,
  lerp,
  type P2,
  parallel,
  reversed,
  slice,
  solve,
  turned,
} from '../geom';
import type { Core, Seam } from '../pattern';
import { edgeOf } from '../pattern';
import { isToy } from '../sizes';
import type { Block, Ctx } from './bodice';

export interface CollarInfo {
  cores: Core[];
  seams: Seam[];
  /** 領口一整圈多長 */
  round: number;
  tall: number;
  /** 抽皺以前多長（荷葉領） */
  from: number;
  /** 平的領子：領子上的點蓋在前片或後片的哪裡 */
  lay?: (u: number, v: number) => { back: boolean; at: P2 };
}
/** 微微往上彎的長條：下緣長度剛好是 len，前端抬高 up */
function bent(len: number, up: number): (t: number, h: number) => P2 {
  if (Math.abs(up) < 1e-6) return (t, h) => [t * len, h];
  /* 圓弧：長度 len、前端比後面高 up */
  const a = solve((k) => (len * (1 - Math.cos(k))) / k - up, 1e-4, 1.4);
  const r = len / a;
  return (t, h) => [Math.sin(a * t) * (r - h), r - Math.cos(a * t) * (r - h)];
}
const strip = (f: (t: number, h: number) => P2, h: number, n = 20): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n, h));

/**
 * 後片、前片的領口在肩線接成一條線，從後中心走到前中心。後中心在原點、往上是背後，領子在線的左手邊。
 * 肩膀外側重疊 lap 度，領子的外緣才會收一點、貼著身體。
 */
function joined(
  b: Block,
  lap: number,
  find: (id: string) => Core,
): { line: P2[]; snp: P2; lay: NonNullable<CollarInfo['lay']> } {
  const lines = b.neck.map((r) => {
    const core = find(r.core);
    const e = edgeOf(core, r.edge);
    /* 抽皺以前的領口：照位置縮回去 */
    const l = core.base ? e.pts.map(([x, y]) => core.base!(x, y)) : [...e.pts];
    return r.back ? reversed(l) : l;
  });
  const front = chain(...lines.slice(1));
  const top = front[0]!;
  const a = (20 * Math.PI) / 180;
  const axis: P2 = [Math.cos(a), -Math.sin(a)];
  /** 後片沿著肩線翻過去，和前片接在一起 */
  const flip = ([x, y]: P2): P2 => {
    const v: P2 = [x - top[0], y - top[1]];
    const k = v[0] * axis[0] + v[1] * axis[1];
    return [top[0] + 2 * k * axis[0] - v[0], top[1] + 2 * k * axis[1] - v[1]];
  };
  const over = lines[0]!.map(flip);
  const whole = chain(turned(over, top, -lap), front);
  const from = whole[0]!;
  const set = (l: Line) =>
    turned(l, from, 40 + lap).map(([x, y]) => [x - from[0], y - from[1]] as const);
  return {
    line: set(whole).map((p, i) => (i ? p : [0, 0])),
    snp: set([top])[0]!,
    lay: (u, v) => {
      const p = turned([[u + from[0], v + from[1]]], from, -40 - lap)[0]!;
      const back = (p[0] - top[0]) * axis[1] - (p[1] - top[1]) * axis[0] < 0;
      return { back, at: back ? flip(turned([p], top, lap)[0]!) : p };
    },
  };
}

export function draftCollar(c: Ctx, b: Block, find: (id: string) => Core): CollarInfo | null {
  const { m, d, who, s } = c;
  if (d.collar === 'none') return null;
  const toy = isToy(who);
  const H = b.neckBack + b.neckFront;
  const k = d.collarSize / 100;
  const seam = (core: string, edge = 'neck'): Seam => ({
    id: 'neck',
    a: b.neck,
    b: [{ core, edge }],
  });
  const box = (id: string, len: number, h: number, up: number, zones = false): Core => {
    const f = bent(len, up);
    return {
      id,
      part: 'collar',
      fold: true,
      edges: [
        {
          name: 'neck',
          kind: 'seam',
          pts: strip(f, 0),
          zones: zones ? [{ from: 0, to: len, finish: H }] : undefined,
        },
        { name: 'front', kind: 'hem', pts: [f(1, 0), f(1, h)] },
        { name: 'top', kind: 'hem', pts: reversed(strip(f, h)) },
      ],
    };
  };
  if (d.collar === 'stand') {
    const h = 3.4 * s * k * (toy ? 0.8 : 1);
    return {
      cores: [box('collar', H, h, d.open === 'back' ? 0 : 1.4 * s)],
      seams: [seam('collar')],
      round: H * 2,
      tall: h,
      from: H * 2,
    };
  }
  if (d.collar === 'bow') {
    const h = 2.4 * s * k;
    return {
      cores: [box('collar', H, h, 0)],
      seams: [seam('collar')],
      round: H * 2,
      tall: h,
      from: H * 2,
    };
  }
  if (d.collar === 'ruffle') {
    const h = 4.2 * s * k;
    return {
      cores: [box('collar', H * 1.9, h, 0, true)],
      seams: [seam('collar')],
      round: H * 2,
      tall: h,
      from: H * 3.8,
    };
  }
  if (d.collar === 'shirt') {
    const h = 2.8 * s * (toy ? 0.8 : 1);
    const up = 1.2 * s;
    const f = bent(H, up);
    const stand: Core = {
      id: 'collarStand',
      part: 'collar',
      fold: true,
      edges: [
        { name: 'neck', kind: 'seam', pts: strip(f, 0) },
        { name: 'front', kind: 'hem', pts: [f(1, 0), f(1, h)] },
        { name: 'top', kind: 'seam', pts: reversed(strip(f, h)) },
      ],
    };
    const top = lengthOf(stand.edges[2]!.pts);
    const fall = 4.1 * s * k;
    /* 領片往反方向彎：外緣比較長，翻下來才蓋得住領台 */
    const g = bent(top, 1.6 * s);
    const low = strip(g, 0).map(([x, y]) => [x, -y] as const);
    const end = low.at(-1)!;
    const point: P2 = [end[0] + fall * 0.42, end[1] + fall * 1.22];
    const collar: Core = {
      id: 'collar',
      part: 'collar',
      fold: true,
      edges: [
        { name: 'neck', kind: 'seam', pts: low },
        { name: 'front', kind: 'hem', pts: [end, point] },
        {
          name: 'top',
          kind: 'hem',
          pts: cubic(
            point,
            [lerp(point[0], 0, 0.4), lerp(point[1], fall, 0.75)],
            [end[0] * 0.3, fall],
            [0, fall],
            20,
          ),
        },
      ],
    };
    return {
      cores: [stand, collar],
      seams: [
        seam('collarStand'),
        {
          id: 'collarFall',
          a: [{ core: 'collarStand', edge: 'top', back: true }],
          b: [{ core: 'collar', edge: 'neck' }],
        },
      ],
      round: H * 2,
      tall: fall,
      from: H * 2,
    };
  }
  if (d.collar === 'hood') return hood(c, b, H, k);

  /* ---------- 平的領子：照前後片的領口描下來 ---------- */
  const { line, snp, lay } = joined(b, d.collar === 'sailor' ? 5 : 9, find);
  const end = line.at(-1)!;
  const w = 6 * s * k * (toy ? 0.85 : 1);
  const deep = 15 * s * k * (toy ? 0.8 : 1);
  let outer: P2[];
  if (d.collar === 'peter') {
    /* 前端收成圓角 */
    const off = parallel(line, w).map(([x, y]) => [Math.max(0, x), y] as const);
    const body = slice(off, 0, lengthOf(off) - w * 0.95);
    const { p, dir } = along(body, Infinity);
    const corner = between(end, off.at(-1)!, 0.72);
    outer = chain([[0, w]], body, cubic(p, add(p, dir, w * 0.62), corner, end, 18));
  } else {
    /* 水手領：背後一塊方的，前面收到 V 的尖端 */
    const half = Math.max(m.shoulder * 0.42 * (0.7 + 0.3 * k), snp[0] + 2.4 * s);
    const side: P2 = [half, snp[1] + (half - snp[0]) * 0.4];
    outer = chain(
      [[0, deep], [half, deep], side],
      cubic(
        side,
        [half, lerp(side[1], end[1], 0.4)],
        [lerp(end[0], half, 0.45), lerp(end[1], side[1], 0.4)],
        end,
        20,
      ),
    );
  }
  const core: Core = {
    id: 'collar',
    part: 'collar',
    fold: true,
    edges: [
      { name: 'neck', kind: 'seam', pts: line },
      { name: 'top', kind: 'hem', pts: reversed(outer) },
    ],
  };
  return {
    cores: [core],
    seams: [seam('collar')],
    round: H * 2,
    tall: d.collar === 'peter' ? w : deep,
    from: H * 2,
    lay,
  };
}

/** 帽子：左右兩片，從前面的中心繞過頭頂縫到後頸 */
function hood(c: Ctx, b: Block, H: number, k: number): CollarInfo {
  const { m, s } = c;
  const size = Math.max(m.head, m.neck * 1.35);
  const tall = size * 0.6 * lerp(0.85, 1.15, (k - 0.5) / 1.5);
  const wide = Math.max(size * 0.43 * lerp(0.9, 1.1, (k - 0.5) / 1.5), H + 0.5 * s);
  /* 下緣剛好等於領口：前端低、後面高 */
  const drop = 1.5 * s;
  const e = solve(
    (x) => lengthOf(cubic([0, 0], [x * 0.35, 0], [x * 0.7, -drop * 0.7], [x, -drop], 24)) - H,
    H * 0.6,
    H,
  );
  const neck = cubic([0, 0], [e * 0.35, 0], [e * 0.7, -drop * 0.7], [e, -drop], 24);
  const front = wide * 0.94;
  const top: P2 = [Math.max(front, e), tall];
  const back = cubic(
    [wide * 0.36, tall + 1 * s],
    [-wide * 0.2, tall + 1 * s],
    [-wide * 0.3, tall * 0.45],
    [0, 0],
    28,
  );
  const crown = cubic(
    top,
    [lerp(top[0], wide * 0.36, 0.4), tall + 0.8 * s],
    [wide * 0.55, tall + 1 * s],
    [wide * 0.36, tall + 1 * s],
    12,
  );
  const core: Core = {
    id: 'hood',
    part: 'collar',
    fold: false,
    edges: [
      { name: 'neck', kind: 'seam', pts: neck },
      {
        name: 'front',
        kind: 'hem',
        pts: cubic([e, -drop], [e + 0.6 * s, tall * 0.25], [top[0], tall * 0.5], top, 16),
      },
      { name: 'crown', kind: 'seam', pts: chain(crown, back) },
    ],
  };
  return {
    cores: [core],
    seams: [
      { id: 'neck', a: b.neck, b: [{ core: 'hood', edge: 'neck' }] },
      {
        id: 'hood',
        a: [{ core: 'hood', edge: 'crown' }],
        b: [{ core: 'hood', edge: 'crown' }],
        cross: true,
      },
    ],
    round: H * 2,
    tall,
    from: H * 2,
  };
}
