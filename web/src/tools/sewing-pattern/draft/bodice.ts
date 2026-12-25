/**
 * 衣身：前後兩片，四分之一圈一片。座標：頸側（肩膀最高的地方）y＝0，前後中心 x＝0。
 * 順序：量尺寸 → 基本的輪廓 → 打褶、抽皺、肩襠 → 裙子接在腰上。
 */
import type { Design } from '../design';
import {
  add,
  along,
  chain,
  clamp,
  crossAt,
  cubic,
  dist,
  type Line,
  lengthOf,
  type P2,
  slice,
  toCentre,
} from '../geom';
import type { Core, Edge, Ref, Seam, Tuck, Zone } from '../pattern';
import type { Measures, Who } from '../sizes';

const TAN = Math.tan((20 * Math.PI) / 180);
export interface Block {
  cores: Core[];
  seams: Seam[];
  /** 領口：後中心 → 頸側 → 前中心 */
  neck: Ref[];
  neckFront: number;
  neckBack: number;
  /** 袖襱（從腋下往肩膀）：每一段是哪一片的哪一條邊 */
  armFront: Ref[];
  armBack: Ref[];
  armF: number;
  armB: number;
  /** 腰的高度、下襬的高度 */
  waistY: number;
  hemY: number;
  /** 前後各半片縫好以後腰有多長 */
  waistF: number;
  waistB: number;
  /** 前中心的長度（釦子排在上面） */
  centre: { top: number; low: number };
  backTop: number;
  armholeY: number;
  tip: P2;
  chestLine: number;
}
export interface Ctx {
  m: Measures;
  d: Design;
  who: Who;
  /** 寫死的公分數乘上它 */
  s: number;
}

/** 衣長那麼低的地方身體有多寬：從腋下往下，照腰、臀的寬度順下來 */
function sideLine(knots: readonly P2[], slope: number, waistY: number): (y: number) => number {
  /* 單調的三次曲線：不會多凸出來 */
  const n = knots.length;
  const h = knots.map((p, i) => (i < n - 1 ? knots[i + 1]![1] - p[1] : 0));
  const g = knots.map((p, i) => (i < n - 1 ? (knots[i + 1]![0] - p[0]) / h[i]! : 0));
  const m = knots.map((_, i) => {
    if (i === 0) return g[0]! * 0.4;
    if (i === n - 1) return 0;
    const [a, b] = [g[i - 1]!, g[i]!];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (y) => {
    const flare = slope * Math.max(0, waistY - y);
    const last = knots[n - 1]!;
    if (y <= last[1]) return last[0] + flare;
    for (let i = 0; i < n - 1; i++) {
      const [p, q] = [knots[i]!, knots[i + 1]!];
      if (y < q[1]) continue;
      const t = (y - p[1]) / h[i]!;
      const [t2, t3] = [t * t, t * t * t];
      return (
        p[0] * (2 * t3 - 3 * t2 + 1) +
        m[i]! * h[i]! * (t3 - 2 * t2 + t) +
        q[0] * (3 * t2 - 2 * t3) +
        m[i + 1]! * h[i]! * (t3 - t2) +
        flare
      );
    }
    return knots[0]![0] + flare;
  };
}

/** 直的長條撐開：x 在 [from, to] 之間平均加寬 more */
export interface Spread {
  from: number;
  to: number;
  more: number;
}
export const spreadX = (s: Spread | null, x: number): number =>
  s ? x + s.more * clamp((x - s.from) / (s.to - s.from), 0, 1) : x;
const unspreadX = (s: Spread, x: number): number =>
  x <= s.from
    ? x
    : x >= s.to + s.more
      ? x - s.more
      : s.from + ((x - s.from) * (s.to - s.from)) / (s.to - s.from + s.more);
/** 撐開以前先把長的線段切細，切點落在頭尾 */
function dense(l: Line, step: number, at: readonly number[] = []): P2[] {
  const out: P2[] = [l[0]!];
  for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1]!, l[i]!];
    const stops = at
      .filter((x) => (a[0] - x) * (b[0] - x) < -1e-12)
      .map((x) => (x - a[0]) / (b[0] - a[0]));
    const n = Math.max(1, Math.ceil(dist(a, b) / step));
    for (let k = 1; k < n; k++) stops.push(k / n);
    for (const t of stops.sort((p, q) => p - q))
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    out.push(b);
  }
  return out;
}

export function draftBodice(c: Ctx): Block {
  const { m, d, who, s } = c;
  const dress = d.skirt !== 'none';

  /* ---------- 尺寸 ---------- */
  const N = m.neck * 0.2;
  const half =
    m.shoulder / 2 +
    (d.sleeve === 'none' ? -0.6 * s : d.fit === 'loose' ? 1.4 * s : 0) -
    (d.capFull > 100 && (d.sleeve === 'puff' || d.sleeve === 'lantern') ? 0.8 * s : 0);
  const room = m.bust * (d.ease / 100);
  const waistY = -N * 0.32 - m.back;
  const wide = (d.neckWide / 100) * (half - N) * 0.62;
  const nx = N + wide;
  const top: P2 = [nx, -wide * TAN];
  const tip: P2 = [half, -(half - N) * TAN];
  const depth0 = m.armDepth + (d.fit === 'slim' ? 1.4 : d.fit === 'regular' ? 2.2 : 3.4) * s;
  /* 袖子要套得進手臂：袖襱太短就再挖深一點 */
  const need = d.sleeve === 'none' ? 0 : (m.upper * 1.14 + 1.5 * s) * 1.17;
  const q = Math.max((m.bust + room) / 4, half + 1.2 * s);
  const cwF = half * 0.875 + Math.max(0, q - m.bust / 4) * 0.3;
  const cwB = half * 0.935 + Math.max(0, q - m.bust / 4) * 0.3;
  const armhole = (depth: number, cw: number): P2[] => {
    const U: P2 = [q, -depth];
    const mid: P2 = [Math.min(cw, half - 0.2 * s), tip[1] - (depth + tip[1]) * 0.52];
    const h1 = tip[1] - mid[1];
    const h2 = mid[1] + depth;
    return chain(
      cubic(U, [q - (q - mid[0]) * 0.62, -depth], [mid[0], mid[1] - h2 * 0.55], mid, 20),
      cubic(
        mid,
        [mid[0], mid[1] + h1 * 0.4],
        [
          tip[0] - Math.sin((20 * Math.PI) / 180) * h1 * 0.34,
          tip[1] - Math.cos((20 * Math.PI) / 180) * h1 * 0.34,
        ],
        tip,
        16,
      ),
    );
  };
  let depth = depth0;
  for (let i = 0; i < 60; i++) {
    if (lengthOf(armhole(depth, cwF)) + lengthOf(armhole(depth, cwB)) >= need) break;
    depth *= 1.02;
  }
  depth = Math.min(depth, -waistY * 0.86);
  const armY = -depth;
  const holeF = armhole(depth, cwF);
  const holeB = armhole(depth, cwB);

  /* ---------- 領口 ---------- */
  const deepest = -armY * 0.92 + 1 * s;
  const usual = d.neck === 'v' ? N * 1.9 : N + 0.4 * s;
  const fd = usual + (d.neckDeep / 100) * Math.max(0, deepest - usual) + wide * 0.25;
  const bd = N * 0.32 + wide * 0.3;
  const perp: P2 = [-Math.sin((20 * Math.PI) / 180), -Math.cos((20 * Math.PI) / 180)];
  const round = (deep: number): P2[] => {
    const drop = deep + top[1];
    return cubic(top, add(top, perp, drop * 0.5), [nx * 0.52, -deep], [0, -deep], 24);
  };
  const neckF =
    d.neck === 'round'
      ? round(fd)
      : d.neck === 'v'
        ? cubic(
            top,
            [nx * 0.7, top[1] - (fd + top[1]) * 0.36],
            [nx * 0.3, -fd + (fd + top[1]) * 0.28],
            [0, -fd],
            20,
          )
        : [top, [nx * 0.94, -fd] as const, [0, -fd] as const];
  const neckB = round(bd);
  const shoulder: P2[] = [tip, top];

  /* ---------- 身側 ---------- */
  const slim = d.fit === 'slim';
  const plain = d.chest === 'plain';
  /** 腰縫好以後要多大 */
  const waistNeed = (m.waist * (dress && slim ? 1.05 : 1.08) + 0.8 * s) / 4;
  let qw = q - (slim ? 1.6 : d.fit === 'regular' ? 1.1 : 0) * s;
  qw = Math.max(qw, waistNeed);
  if (slim) qw = Math.min(qw, Math.max(waistNeed + 4.4 * s, waistNeed));
  const qh = Math.max(qw, q - 0.4 * s, (m.hip * 1.05) / 4);
  const hipY = waistY - m.hipDrop;
  const low = dress ? waistY : Math.min(waistY - (d.long / 100) * m.leg, armY - 3 * s);
  /* 下襬在腰附近的衣服沒有地方張開 */
  const slope = dress ? 0 : (d.flare / 100) * 0.55 * clamp((waistY - low) / (12 * s), 0, 1);
  const X = sideLine(
    [
      [q, armY],
      [qw, waistY],
      [qh, hipY],
    ],
    slope,
    waistY,
  );
  /* 下襬在身側要往上一點，和身側垂直，前後縫起來才順 */
  const rise = Math.min(slope * X(low) * 0.5, (waistY - low) * 0.4);
  const sideFrom = (y0: number): P2[] => {
    const n = 26;
    return Array.from({ length: n + 1 }, (_, i) => {
      const y = y0 + ((armY - y0) * i) / n;
      return [X(y), y] as const;
    });
  };
  const sidePts = sideFrom(low + rise);
  const hemEnd = sidePts[0]!;
  const hem =
    rise > 0.01
      ? cubic([0, low], [hemEnd[0] * 0.5, low], [hemEnd[0] * 0.78, low + rise * 0.55], hemEnd, 20)
      : dense([[0, low], hemEnd], 2 * s);

  /* ---------- 收腰的褶 ---------- */
  const spare = slim && plain && low < waistY + 4 * s ? Math.max(0, qw - waistNeed) : 0;
  const tuck = (k: number, x: number, up: number, down: number): Tuck | null => {
    const w = spare * k;
    if (w < 0.25 * s) return null;
    return { x, w, at: waistY, top: up, low: Math.max(low, down) };
  };
  const cup = m.bust - m.waist;
  /** 胸褶：胸部比腰大很多的人才要 */
  const bustDart =
    slim && plain && (who === 'woman' || (who === 'doll' && cup / m.bust > 0.2))
      ? clamp(cup * 0.13, 0, 3 * s)
      : 0;
  const apex: P2 = [q * 0.4, armY - 3.2 * s];
  const tuckF = tuck(0.94, q * 0.42, apex[1] - 1.5 * s, waistY - 9 * s);
  const tuckB = tuck(1.06, q * 0.44, armY + 1.5 * s, waistY - 12 * s);

  /* ---------- 抽皺、肩襠 ---------- */
  const full = d.chestFull / 100;
  const tab = d.open === 'front' ? 1.9 * s : 0.4 * s;
  const cores: Core[] = [];
  const seams: Seam[] = [];
  const spreadOf = (from: number, to: number): Spread => ({
    from,
    to,
    more: (full - 1) * (to - from),
  });

  const make = (
    id: 'front' | 'back',
    neck: P2[],
    hole: P2[],
    tk: Tuck | null,
    dartW: number,
  ): { waist: number; spread: Spread | null } => {
    const F = id === 'front';
    let side = sidePts;
    let hemLine = hem;
    let sides: Edge[] = [{ name: 'side', kind: 'seam', pts: side }];
    let t = tk;
    if (dartW) {
      /* 身側加一個橫的褶：下面整塊往下移 */
      const at = lengthOf(side) - 5.5 * s;
      const up = slice(side, at, Infinity);
      const down = slice(side, 0, at).map(([x, y]) => [x, y - dartW] as const);
      const tipAt: P2 = [apex[0] + 3 * s, up[0]![1] - dartW / 2];
      side = down;
      hemLine = hem.map(([x, y]) => [x, y - dartW] as const);
      sides = [
        { name: 'side0', kind: 'seam', pts: down },
        { name: 'dartA', kind: 'seam', pts: [down.at(-1)!, tipAt] },
        { name: 'dartB', kind: 'seam', pts: [tipAt, up[0]!] },
        { name: 'side1', kind: 'seam', pts: up },
      ];
      if (t) t = { ...t, at: t.at - dartW, low: t.low - dartW };
      seams.push({
        id: 'bustDart',
        a: [{ core: id, edge: 'dartA' }],
        b: [{ core: id, edge: 'dartB', back: true }],
      });
    }
    /* 褶子在下襬那條邊上張開多少 */
    const zones: Zone[] = [];
    const lowY = dartW ? low - dartW : low;
    if (t && t.low <= lowY + 1e-6) {
      const w = dress
        ? t.w
        : t.w * clamp((lowY - (t.at - (F ? 9 : 12) * s)) / ((F ? 9 : 12) * s), 0, 1);
      if (w > 0.05 * s) zones.push({ from: t.x - w / 2, to: t.x + w / 2, finish: 0 });
      t = { ...t, low: lowY };
    }
    let edges: Edge[] = [
      {
        name: 'hem',
        kind: dress ? 'seam' : 'hem',
        pts: hemLine,
        zones: zones.length ? zones : undefined,
      },
      ...sides,
      { name: 'arm', kind: 'seam', pts: hole },
      { name: 'shoulder', kind: 'seam', pts: shoulder },
      { name: 'neck', kind: 'seam', pts: neck },
    ];
    let spread: Spread | null = null;
    let waist = lengthOf(hemLine) - zones.reduce((v, z) => v + z.to - z.from, 0);
    const widen = (sp: Spread, list: Edge[], topEdge: string): Edge[] =>
      list.map((e) => {
        const pts = dense(e.pts, 1.2 * s, [sp.from, sp.to]);
        const out = pts.map(([x, y]) => [spreadX(sp, x), y] as const);
        const zone = (): Zone[] => {
          /* 撐開的那一段縮回原來的長度 */
          const span = (l: Line, lo: number, hi: number): [number, number] => {
            let gone = 0;
            let [a, b] = [Infinity, -Infinity];
            for (let i = 0; i < l.length; i++) {
              if (i) gone += dist(l[i - 1]!, l[i]!);
              if (l[i]![0] >= lo - 1e-9 && l[i]![0] <= hi + 1e-9)
                [a, b] = [Math.min(a, gone), Math.max(b, gone)];
            }
            return [a, b];
          };
          const was = span(pts, sp.from, sp.to);
          const now = span(out, sp.from, sp.to + sp.more);
          return now[1] > now[0] ? [{ from: now[0], to: now[1], finish: was[1] - was[0] }] : [];
        };
        return e.name === topEdge || (dress && e.name === 'hem')
          ? { ...e, pts: out, zones: zone() }
          : { ...e, pts: out };
      });
    if (d.chest === 'gather') {
      spread = spreadOf(F ? tab + 0.3 * s : 0, nx * 0.9);
      edges = widen(spread, edges, 'neck');
    }
    if (d.chest === 'yoke') {
      /* 肩襠：前面照肩線往下 3.5，後面在肩胛骨的高度切開 */
      const p: P2 = F
        ? [top[0], top[1] - 3.6 * s]
        : [0, -bd - Math.min(8.5 * s, (depth - bd) * 0.42)];
      const dir: P2 = F ? [1, -TAN] : [1, 0];
      const at = crossAt(hole, p, dir);
      const neckAt = F ? crossAt(neck, p, dir) : null;
      if (at !== null && (!F || neckAt !== null)) {
        const holeLow = slice(hole, 0, at);
        const holeUp = slice(hole, at, Infinity);
        const nk = neckAt ?? 0;
        const inner: P2 = F ? along(neck, nk).p : [0, p[1]];
        const outer = holeLow.at(-1)!;
        const yoke: Edge[] = [
          { name: 'cut', kind: 'seam', pts: [inner, outer] },
          { name: 'arm', kind: 'seam', pts: holeUp },
          { name: 'shoulder', kind: 'seam', pts: shoulder },
          { name: 'neck', kind: 'seam', pts: F ? slice(neck, 0, nk) : neck },
        ];
        cores.push({ id: `${id}Yoke`, part: 'chest', fold: !F, edges: yoke });
        edges = [
          ...edges.filter((e) => e.name === 'hem' || e.name.startsWith('side')),
          { name: 'arm', kind: 'seam', pts: holeLow },
          { name: 'cut', kind: 'seam', pts: [outer, inner] },
          ...(F ? [{ name: 'neck', kind: 'seam', pts: slice(neck, nk, Infinity) } as Edge] : []),
        ];
        const cw = Math.min(...holeLow.map((v) => v[0]));
        spread = spreadOf(
          F ? Math.max(inner[0] + 0.3 * s, tab) : d.open === 'back' ? tab : 0,
          cw - 0.3 * s,
        );
        edges = widen(spread, edges, 'cut');
        seams.push({
          id: F ? 'yokeFront' : 'yokeBack',
          a: [{ core: id, edge: 'cut' }],
          b: [{ core: `${id}Yoke`, edge: 'cut', back: true }],
        });
      }
    }
    if (spread) {
      const e = edges.find((v) => v.name === 'hem')!;
      waist = lengthOf(e.pts) - (e.zones ?? []).reduce((v, z) => v + z.to - z.from - z.finish, 0);
    }
    const sp = spread;
    cores.push({
      id,
      part: 'body',
      fold: true,
      edges,
      base: sp ? (u, v) => [unspreadX(sp, u), v] : undefined,
      tucks: t ? [t] : undefined,
    });
    return { waist, spread };
  };
  const f = make('front', neckF, holeF, tuckF, bustDart);
  const b = make('back', neckB, holeB, tuckB, 0);

  const yoke = d.chest === 'yoke';
  const frontSides: Ref[] = bustDart
    ? [
        { core: 'front', edge: 'side0' },
        { core: 'front', edge: 'side1' },
      ]
    : [{ core: 'front', edge: 'side' }];
  seams.push(
    { id: 'side', a: frontSides, b: [{ core: 'back', edge: 'side' }] },
    {
      id: 'shoulder',
      a: [{ core: yoke ? 'frontYoke' : 'front', edge: 'shoulder' }],
      b: [{ core: yoke ? 'backYoke' : 'back', edge: 'shoulder' }],
    },
  );
  const neck: Ref[] = yoke
    ? [
        { core: 'backYoke', edge: 'neck', back: true },
        { core: 'frontYoke', edge: 'neck' },
        { core: 'front', edge: 'neck' },
      ]
    : [
        { core: 'back', edge: 'neck', back: true },
        { core: 'front', edge: 'neck' },
      ];
  const arm = (k: 'front' | 'back'): Ref[] =>
    yoke
      ? [
          { core: k, edge: 'arm' },
          { core: `${k}Yoke`, edge: 'arm' },
        ]
      : [{ core: k, edge: 'arm' }];
  return {
    cores,
    seams,
    neck,
    neckFront: lengthOf(neckF),
    neckBack: lengthOf(neckB),
    armFront: arm('front'),
    armBack: arm('back'),
    armF: lengthOf(holeF),
    armB: lengthOf(holeB),
    waistY,
    hemY: low,
    waistF: f.waist,
    waistB: b.waist,
    centre: { top: -fd, low: bustDart ? low - bustDart : low },
    backTop: -bd,
    armholeY: armY,
    tip,
    chestLine: apex[1],
  };
}

/** 領口往裡面推 w 公分：貼邊的外緣（從肩線走到中心） */
export function facingEdge(neck: Line, w: number): P2[] {
  /* neck 從頸側走到中心，衣服在左手邊 */
  const n = neck.length;
  const out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const p = neck[i]!;
    const a = neck[Math.max(0, i - 1)]!;
    const b = neck[Math.min(n - 1, i + 1)]!;
    const k = dist(a, b) || 1;
    const dir: P2 = [(b[0] - a[0]) / k, (b[1] - a[1]) / k];
    out.push([p[0] - dir[1] * w, p[1] + dir[0] * w]);
  }
  return toCentre(out);
}
