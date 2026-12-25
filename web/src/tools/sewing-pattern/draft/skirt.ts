/**
 * 裙子、褲子、披風。裙子前後各畫四分之一圈：x＝0 是前後中心、y＝0 是腰，往下是負的。
 */
import { chain, clamp, cubic, dist, type Line, lengthOf, lerp, type P2, solve } from '../geom';
import type { Core, Edge, PartId, Ref, Seam, Tuck, Zone } from '../pattern';
import { isToy } from '../sizes';
import type { Ctx } from './bodice';

export interface SkirtInfo {
  cores: Core[];
  seams: Seam[];
  /** 腰：縫好以後前後各半片多長 */
  waistF: number;
  waistB: number;
  /** 腰的邊（前中心 → 後中心） */
  waist: Ref[];
  long: number;
  /** 百褶：每一片幾褶、看得到的寬、一褶用多少布 */
  pleat?: { n: number; show: number; take: number };
  tiers?: { tall: number; from: number; to: number }[];
}
const box = (
  id: string,
  part: PartId,
  w: number,
  y0: number,
  y1: number,
  finish: number,
  o: { hem?: 'seam' | 'hem'; creases?: number[] } = {},
): Core => ({
  id,
  part,
  fold: true,
  creases: o.creases,
  edges: [
    {
      name: 'hem',
      kind: o.hem ?? 'hem',
      pts: [
        [0, y1],
        [w, y1],
      ],
    },
    {
      name: 'side',
      kind: 'seam',
      pts: [
        [w, y1],
        [w, y0],
      ],
    },
    {
      name: 'waist',
      kind: 'seam',
      pts: [
        [w, y0],
        [0, y0],
      ],
      zones: w - finish > 1e-6 ? [{ from: 0, to: w, finish }] : undefined,
    },
  ],
});
const arc = (r: number, a0: number, a1: number, n: number): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = lerp(a0, a1, i / n);
    return [r * Math.sin(a), -r * Math.cos(a)] as const;
  });
/** 折線畫的圓弧比真的短一點點：半徑放大到長度剛好 */
const radius = (len: number, angle: number, n: number) => len / (2 * n * Math.sin(angle / (2 * n)));
const N = 32;

export function draftSkirt(
  c: Ctx,
  b: { waistF: number; waistB: number },
  loose: boolean,
): SkirtInfo {
  const { m, d, who, s } = c;
  const toy = isToy(who);
  const kind = d.skirt === 'none' ? 'flare' : d.skirt;
  const L = Math.max(3 * s, (d.skirtLong / 100) * m.leg);
  const cores: Core[] = [];
  const seams: Seam[] = [];
  /** 鬆緊腰：布要過得了臀部，再縮成腰的大小 */
  const [wf, wb] = [b.waistF, b.waistB];
  const hips = (m.hip * 1.05 + 1 * s) / 4;
  const over = (w: number) => (loose ? Math.max(w, hips) : w);
  const side = (edge = 'side', suffix = ''): Seam => ({
    id: `skirtSide${suffix}`,
    a: [{ core: `skirtF${suffix}`, edge }],
    b: [{ core: `skirtB${suffix}`, edge }],
  });
  const info = (more: Partial<SkirtInfo> = {}): SkirtInfo => ({
    cores,
    seams,
    waistF: wf,
    waistB: wb,
    waist: [
      { core: 'skirtF', edge: 'waist', back: true },
      { core: 'skirtB', edge: 'waist' },
    ],
    long: L,
    ...more,
  });
  const pairs = [
    ['F', wf],
    ['B', wb],
  ] as const;

  if (kind === 'flare') {
    const A = (d.skirtFull / 100) * (Math.PI / 2);
    for (const [k, w] of pairs) {
      const W = over(w);
      const r = radius(W, A, N);
      const top = arc(r, A, 0, N);
      const low = arc(r + L, 0, A, N);
      cores.push({
        id: `skirt${k}`,
        part: 'skirt',
        fold: true,
        edges: [
          { name: 'hem', kind: 'hem', pts: low },
          { name: 'side', kind: 'seam', pts: [low.at(-1)!, top[0]!] },
          {
            name: 'waist',
            kind: 'seam',
            pts: top,
            zones: W - w > 1e-6 ? [{ from: 0, to: lengthOf(top), finish: w }] : undefined,
          },
        ],
      });
    }
    seams.push(side());
    return info();
  }
  if (kind === 'gather') {
    for (const [k, w] of pairs)
      cores.push(box(`skirt${k}`, 'skirt', Math.max((w * d.skirtFull) / 100, over(w)), 0, -L, w));
    seams.push(side());
    return info();
  }
  if (kind === 'tier') {
    const k0 = d.skirtFull / 100;
    /* 越下面越寬，太寬就少一層 */
    const n = Math.max(wf, wb) * k0 ** 3 > 100 || L < m.leg * 0.28 ? 2 : 3;
    const total = Array.from({ length: n }, (_, i) => 1 + i * 0.18).reduce((a, v) => a + v, 0);
    const tiers: { tall: number; from: number; to: number }[] = [];
    let y = 0;
    const width: Record<string, number> = { F: wf, B: wb };
    for (let i = 0; i < n; i++) {
      const tall = (L * (1 + i * 0.18)) / total;
      const tag = i ? `${i + 1}` : '';
      let [from, to] = [0, 0];
      for (const [k] of pairs) {
        const w = width[k]!;
        const wide = i ? w * k0 : Math.max(w * k0, over(w));
        cores.push(
          box(`skirt${k}${tag}`, 'skirt', wide, y, y - tall, w, {
            hem: i < n - 1 ? 'seam' : 'hem',
          }),
        );
        width[k] = wide;
        from += wide * 2;
        to += w * 2;
        if (i)
          seams.push({
            id: `tier${k}${tag}`,
            a: [{ core: `skirt${k}${i > 1 ? i : ''}`, edge: 'hem' }],
            b: [{ core: `skirt${k}${tag}`, edge: 'waist', back: true }],
          });
      }
      tiers.push({ tall, from, to });
      seams.push(side('side', tag));
      y -= tall;
    }
    return info({ tiers });
  }
  if (kind === 'pleat') {
    /* 刀褶：一褶用三倍的布，臀部的地方剛好貼身，腰再多捏一點 */
    const show0 = toy ? Math.max(0.7, 2.6 * s) : 3.4 * Math.sqrt(s);
    const n = Math.max(3, Math.round((wf + wb) / 2 / show0));
    const hip = Math.max((m.hip * (d.skirtFull / 100)) / 4, wf, wb);
    const take = (hip / n) * 3;
    for (const [k, w] of pairs) {
      const creases = Array.from({ length: n }, (_, i) => [
        i * take + take / 3,
        i * take + (take * 2) / 3,
      ]).flat();
      cores.push(box(`skirt${k}`, 'skirt', hip * 3, 0, -L, w, { creases }));
    }
    seams.push(side());
    return info({ pleat: { n, show: (wf + wb) / 2 / n, take } });
  }
  /* A 字裙：臀部合身，往下張開；多的腰圍打褶（鬆緊腰就直接縮） */
  const hq = hips;
  const drop = Math.min(m.hipDrop, L * 0.85);
  const slope = ((d.skirtFull - 100) / 100) * 0.62;
  const cut = (k: 'F' | 'B', w: number, up: number): Core => {
    const spare = Math.max(0, hq - w);
    const some = Math.min(spare * 0.55, 3.4 * s);
    const dart = loose || some < 0.4 * s ? 0 : some;
    const top = loose ? Math.max(w, hq) : w + dart;
    const at = (y: number) => {
      const t = clamp(-y / drop, 0, 1);
      return (
        Math.max(lerp(top, Math.max(hq, top), t * (2 - t)), top) +
        slope * Math.max(0, -y - drop * 0.35)
      );
    };
    const rise = slope * at(-L) * 0.5;
    const pts: P2[] = Array.from({ length: 27 }, (_, i) => {
      const y = lerp(-L + rise, 0, i / 26);
      return [at(y), y + up * clamp(1 + y / drop, 0, 1)] as const;
    });
    const end = pts[0]!;
    /* 腰線在身側抬高：長度算到剛好 */
    const line = (w1: number) =>
      cubic([w1, up], [w1 * 0.66, up * 0.35], [w1 * 0.33, 0], [0, 0], 24);
    const w1 = solve((v) => lengthOf(line(v)) - top, top * 0.8, top);
    pts[pts.length - 1] = [w1, up];
    const waist = line(w1);
    const len = lengthOf(waist);
    const x = w1 * 0.5;
    const from = len * 0.5 - dart / 2;
    const zones: Zone[] = loose
      ? len - w > 1e-6
        ? [{ from: 0, to: len, finish: w }]
        : []
      : dart
        ? [{ from, to: from + dart, finish: 0 }]
        : [];
    const tucks: Tuck[] = dart
      ? [{ x, w: dart, at: up * 0.5, top: up * 0.5, low: -drop * (k === 'F' ? 0.55 : 0.72) }]
      : [];
    return {
      id: `skirt${k}`,
      part: 'skirt',
      fold: true,
      tucks: tucks.length ? tucks : undefined,
      edges: [
        {
          name: 'hem',
          kind: 'hem',
          pts:
            rise > 0.01
              ? cubic([0, -L], [end[0] * 0.5, -L], [end[0] * 0.78, -L + rise * 0.5], end, 20)
              : [[0, -L], end],
        },
        { name: 'side', kind: 'seam', pts },
        { name: 'waist', kind: 'seam', pts: waist, zones: zones.length ? zones : undefined },
      ],
    };
  };
  const front = cut('F', wf, loose ? 0 : 0.9 * s);
  const tall = (v: Core) => lengthOf(v.edges[1]!.pts);
  /* 後片的腰寬不一樣，身側抬高多少調到和前片一樣長 */
  const lift = solve((v) => tall(cut('B', wb, v)) - tall(front), -2 * s, 5 * s);
  cores.push(front, cut('B', wb, wf === wb ? (loose ? 0 : 0.9 * s) : lift));
  seams.push(side());
  return info();
}

/** 腰頭：前中心 x＝0，往身側、後中心繞 */
export function waistBand(len: number, tall: number, a: Ref[]): { core: Core; seam: Seam } {
  return {
    core: {
      id: 'band',
      part: 'waist',
      fold: true,
      edges: [
        {
          name: 'low',
          kind: 'seam',
          pts: [
            [0, 0],
            [len, 0],
          ],
        },
        {
          name: 'end',
          kind: 'seam',
          pts: [
            [len, 0],
            [len, tall],
          ],
        },
        {
          name: 'top',
          kind: 'hem',
          pts: [
            [len, tall],
            [0, tall],
          ],
        },
      ],
    },
    seam: { id: 'band', a, b: [{ core: 'band', edge: 'low' }] },
  };
}

/* ---------- 褲子 ---------- */

export interface PantsInfo {
  cores: Core[];
  seams: Seam[];
  waist: Ref[];
  waistF: number;
  waistB: number;
  rise: number;
  /** 褲腳：布多長、縫好多長 */
  hemFrom: number;
  hemTo: number;
  hemY: number;
}
export function draftPants(c: Ctx): PantsInfo {
  const { m, d, who, s } = c;
  const toy = isToy(who);
  const loose = d.waist === 'elastic' || toy;
  const bloom = d.legs === 'bloomer';
  const ease = (d.legs === 'slim' ? 2 : d.legs === 'straight' ? 4 : 8) * s + (loose ? 2 * s : 0);
  const hq = Math.max((m.hip + ease) / 4, m.waist * 0.27);
  const rise = m.rise + (d.legs === 'slim' ? 0.6 : 1.8) * s;
  const L = Math.max((d.legLong / 100) * m.leg, rise + 5 * s);
  const W = (m.waist * 1.03 + 0.8 * s) / 4;
  const ext = { F: hq * 0.2, B: hq * 0.46 };
  const wideK = d.legWide / 100;
  const legAt = (y: number) => {
    /* 褲子裡面的腿：越往下越細 */
    const t = clamp((-y - rise) / (m.leg - rise), 0, 1);
    return lerp(m.hip * 0.6, Math.max(m.hand * 1.35, m.hip * 0.27), t ** 0.8);
  };
  /** 褲腳一圈 */
  const tight = legAt(-L) * 1.12 + 1.5 * s;
  const want =
    (d.legs === 'slim'
      ? tight
      : d.legs === 'straight'
        ? Math.max(tight * 1.2, m.hip * 0.48)
        : Math.max(tight * 1.5, m.hip * 0.66)) * wideK;
  const hemRound = Math.max(tight * 0.96, bloom ? m.hip * 0.62 * wideK : want);
  const spreadBy = bloom ? hq * 0.35 : 0;
  const drop = Math.min(m.hipDrop, rise * 0.85);
  const w = { F: W, B: W };
  const make = (k: 'F' | 'B', lower: number, up: number): Core => {
    const share = k === 'F' ? 0.47 : 0.53;
    const h = hemRound * share;
    const e = ext[k];
    const mid = (hq + spreadBy - e) / 2;
    const y0 = -rise - lower;
    /* 短褲的後片褲襠比較寬：褲腳往內靠，內側才不會比前片長 */
    const reach = (hq + spreadBy - ext.F) / 2 - (hemRound * 0.47) / 2 + ext.F + (L - rise) * 0.12;
    const x0 = Math.min(mid - h / 2, reach - e);
    const inner: P2 = [x0, -L];
    const outer: P2 = [x0 + h, -L];
    const dart = loose ? 0 : Math.max(0, Math.min((hq - w[k]) * 0.6, 3 * s));
    const top = loose ? hq + spreadBy : w[k] + dart;
    /* 後片的中心往外斜一點、抬高，蹲下來才不會往下掉 */
    const lean = k === 'B' ? 1.6 * s : 0.4 * s;
    const high = (k === 'B' ? 2.2 : 0) * s;
    const waistIn: P2 = [lean, high];
    const waistOut: P2 = [0, up];
    const wx = solve((x) => dist(waistIn, [x, waistOut[1]]) - top, lean, lean + top + 5 * s);
    const hipOut: P2 = [Math.max(hq + spreadBy, wx), -drop];
    const outside = chain(
      cubic(
        outer,
        [outer[0], lerp(-L, -drop, 0.35)],
        [hipOut[0], lerp(-L, -drop, 0.72)],
        hipOut,
        22,
      ),
      cubic(hipOut, [hipOut[0], -drop * 0.6], [wx, lerp(-drop, up, 0.72)], [wx, up], 12),
    );
    const point: P2 = [-e, y0];
    const curveFrom: P2 = [lean * 0.35, -rise * 0.52];
    const centre = chain(
      [waistIn, curveFrom],
      cubic(curveFrom, [0, -rise * 0.8], [-e * 0.35, y0], point, 18),
    );
    const inside = cubic(
      point,
      [lerp(-e, inner[0], 0.42), lerp(y0, -L, 0.24)],
      [inner[0], lerp(y0, -L, 0.62)],
      inner,
      24,
    );
    const waistLine: Line = [[wx, up], waistIn];
    const len = dist(waistLine[0]!, waistLine[1]!);
    const zones: Zone[] = loose
      ? [{ from: 0, to: len, finish: Math.min(len, w[k]) }]
      : dart > 0.05
        ? [{ from: len / 2 - dart / 2, to: len / 2 + dart / 2, finish: 0 }]
        : [];
    const edges: Edge[] = [
      {
        name: 'hem',
        kind: 'hem',
        pts: [inner, outer],
        zones: bloom ? [{ from: 0, to: h, finish: tight * share }] : undefined,
      },
      { name: 'out', kind: 'seam', pts: outside },
      { name: 'waist', kind: 'seam', pts: waistLine, zones: zones.length ? zones : undefined },
      { name: 'rise', kind: 'seam', pts: centre },
      { name: 'in', kind: 'seam', pts: inside },
    ];
    const tx = (wx + lean) / 2;
    return {
      id: `pants${k}`,
      part: 'pants',
      fold: false,
      edges,
      tucks:
        dart > 0.05
          ? [
              {
                x: tx,
                w: dart,
                at: (up + high) / 2,
                top: (up + high) / 2,
                low: -drop * (k === 'F' ? 0.5 : 0.7),
              },
            ]
          : undefined,
    };
  };
  const len = (core: Core, name: string) => lengthOf(core.edges.find((e) => e.name === name)!.pts);
  const front = make('F', 0, 0.4 * s);
  /* 後片的褲襠低一點，內側才和前片一樣長；身側用腰的高低調 */
  const lower = solve((v) => len(make('B', v, 0), 'in') - len(front, 'in'), -4 * s, 8 * s);
  const up = solve((v) => len(make('B', lower, v), 'out') - len(front, 'out'), -4 * s, 6 * s);
  const back = make('B', lower, up);
  const cores = [front, back];
  const seams: Seam[] = [
    { id: 'legOut', a: [{ core: 'pantsF', edge: 'out' }], b: [{ core: 'pantsB', edge: 'out' }] },
    { id: 'legIn', a: [{ core: 'pantsF', edge: 'in' }], b: [{ core: 'pantsB', edge: 'in' }] },
    {
      id: 'riseF',
      a: [{ core: 'pantsF', edge: 'rise' }],
      b: [{ core: 'pantsF', edge: 'rise' }],
      cross: true,
    },
    {
      id: 'riseB',
      a: [{ core: 'pantsB', edge: 'rise' }],
      b: [{ core: 'pantsB', edge: 'rise' }],
      cross: true,
    },
  ];
  return {
    cores,
    seams,
    waist: [
      { core: 'pantsF', edge: 'waist', back: true },
      { core: 'pantsB', edge: 'waist' },
    ],
    waistF: W,
    waistB: W,
    rise,
    hemFrom: hemRound,
    hemTo: bloom ? tight : hemRound,
    hemY: -L,
  };
}

/* ---------- 披風 ---------- */

export interface CapeInfo {
  cores: Core[];
  seams: Seam[];
  /** 領口（後中心 → 前中心）、半圈多長 */
  neck: Ref[];
  neckHalf: number;
  long: number;
  gores: number;
}
export function draftCape(c: Ctx, width: number): CapeInfo {
  const { m, d, s } = c;
  const L = Math.max(4 * s, (d.capeLong / 100) * (m.leg + m.back + m.neck * 0.07));
  const half = m.neck * 0.53 + 0.8 * s;
  const A = (d.capeFull / 100) * Math.PI;
  const r0 = half / A;
  /* 一片太寬就多拆幾片，布幅才放得下 */
  let n = 1;
  while (
    n < 6 &&
    (A / n > Math.PI / 2 + 1e-6 || (r0 + L) * Math.sin(Math.min(Math.PI / 2, A / n)) > width)
  )
    n++;
  const cores: Core[] = [];
  const seams: Seam[] = [];
  const neck: Ref[] = [];
  const a = A / n;
  const r = radius(half / n, a, N);
  for (let i = 0; i < n; i++) {
    const top = arc(r, a, 0, N);
    const low = arc(r + L, 0, a, N);
    const id = `cape${i || ''}`;
    cores.push({
      id,
      part: 'cape',
      fold: i === 0,
      edges: [
        { name: 'hem', kind: 'hem', pts: low },
        { name: 'side', kind: i === n - 1 ? 'hem' : 'seam', pts: [low.at(-1)!, top[0]!] },
        { name: 'neck', kind: 'seam', pts: top },
        ...(i ? [{ name: 'start', kind: 'seam', pts: [top.at(-1)!, low[0]!] } as Edge] : []),
      ],
    });
    if (i)
      seams.push({
        id: `gore${i}`,
        a: [{ core: i > 1 ? `cape${i - 1}` : 'cape', edge: 'side' }],
        b: [{ core: id, edge: 'start', back: true }],
      });
    neck.push({ core: id, edge: 'neck', back: true });
  }
  return { cores, seams, neck, neckHalf: half, long: L, gores: n };
}
