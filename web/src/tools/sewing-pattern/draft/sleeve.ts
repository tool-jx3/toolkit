/**
 * 袖子與袖口。x＝0 是肩線對到的地方，穿的人左手的袖子從外面看：前面在 x ＜ 0、後面在 x ＞ 0。
 * 先畫合手臂的袖子，袖山長度算到和袖襱一樣（多出來的是縮份），再把中間撐開做泡泡、蓬袖口。
 */
import {
  chain,
  clamp,
  cubic,
  dist,
  type Line,
  lengthOf,
  lerp,
  type P2,
  reversed,
  solve,
} from '../geom';
import type { Core, Edge, Seam, Zone } from '../pattern';
import { isToy } from '../sizes';
import type { Block, Ctx } from './bodice';

export interface SleeveInfo {
  cores: Core[];
  seams: Seam[];
  /** 袖山縮多少（公分）、抽皺前後多長 */
  capEase: number;
  capFrom: number;
  capTo: number;
  /** 袖口：縫好以後一圈多長、布多長 */
  hemTo: number;
  hemFrom: number;
  /** 袖口布多高、要不要開衩 */
  cuffTall: number;
  vent: boolean;
  /** 手臂粗的地方這件袖子一圈多寬 */
  biceps: number;
  capHeight: number;
  /** 沒有褶子的袖口：鬆緊帶剪多長 */
  elastic: number;
}

export function draftSleeve(c: Ctx, b: Block): SleeveInfo | null {
  const { m, d, who, s } = c;
  if (d.sleeve === 'none') return null;
  const toy = isToy(who);
  const capPuff = d.sleeve === 'puff' || d.sleeve === 'lantern';
  const hemPuff =
    d.sleeve === 'bishop' || d.sleeve === 'lantern' || (d.sleeve === 'puff' && d.sleeveLong < 45);
  const bell = d.sleeve === 'bell';
  const hole = b.armF + b.armB;

  /* ---------- 袖山 ---------- */
  const ease = capPuff ? 0 : hole * (toy ? 0.01 : d.fit === 'loose' ? 0.015 : 0.035);
  const want = m.upper * (d.fit === 'slim' ? 1.1 : d.fit === 'regular' ? 1.16 : 1.28) + 1.5 * s;
  const wide = Math.min(want, (hole + ease) / 1.07);
  /** 前後照袖襱的長度分；中心往前一點點 */
  const wb = wide * (b.armB / hole) * 0.5 + wide * 0.25;
  const wf = wide - wb;
  const cap = (h: number, w: number): P2[] =>
    chain(
      cubic([w, -h], [w * 0.72, -h], [w * 0.68, -h * 0.72], [w * 0.52, -h * 0.4], 18),
      cubic([w * 0.52, -h * 0.4], [w * 0.38, -h * 0.12], [w * 0.2, 0], [0, 0], 18),
    );
  const halfH = (w: number, len: number) => solve((h) => lengthOf(cap(h, w)) - len, 0, len * 1.2);
  const toB = b.armB * (1 + ease / hole);
  const toF = b.armF * (1 + ease / hole);
  const height = (halfH(wb, toB) + halfH(wf, toF)) / 2;
  /* 兩邊要一樣高：高度固定以後再各自調寬度，長度才會準 */
  const width = (len: number) => solve((w) => lengthOf(cap(height, w)) - len, len * 0.2, len);
  const [xb, xf] = [width(toB), width(toF)];

  /* ---------- 往下 ---------- */
  const band = d.cuff === 'band' && !bell;
  const frill = d.cuff === 'ruffle' && !bell;
  const cuffTall = band ? (d.sleeveLong > 70 ? 5 : 2.6) * s : frill ? 4.5 * s : 0;
  const reach = m.arm * (d.sleeveLong / 100);
  const long = Math.max(reach - (band || frill ? cuffTall : 0), height + 2.2 * s);
  /** 手臂那個高度多粗 */
  const at = clamp((long + cuffTall) / m.arm, 0, 1.05);
  const armAt = lerp(m.upper, m.wrist, clamp((at - 0.25) / 0.75, 0, 1));
  const vent = band && !toy && d.sleeveLong > 70;
  /** 袖口縫好以後一圈：不能開的要讓手（和上面的手臂）穿得過去 */
  const through = at > 0.75 ? Math.max(armAt * 1.12, m.hand * 1.06) : armAt * 1.1 + 0.6 * s;
  const cuffTo = vent ? m.wrist * 1.1 + 1.5 * s : band || frill ? through : 0;
  const elastic = d.cuff === 'elastic' && !bell ? armAt * 1.02 : 0;
  const natural = Math.min(
    lerp(
      xb + xf,
      Math.max(through * (d.fit === 'loose' ? 1.22 : 1.1), cuffTo),
      clamp((long - height) / (m.arm - height), 0, 1),
    ),
    xb + xf,
  );
  const base = Math.max(natural, cuffTo * 1.02);
  const inner = 0.56;
  const moreTop = capPuff ? (d.capFull / 100 - 1) * wide * 0.9 : 0;
  const moreHem = bell
    ? (d.cuffFull / 100 - 0.6) * base * 0.9
    : hemPuff
      ? Math.max(0, (d.cuffFull / 100) * Math.max(cuffTo, elastic, base * 0.75) - base)
      : 0;
  const lift = capPuff ? Math.min(moreTop * 0.32, height * 0.55) : 0;
  /** 蓬袖口：中間多留一點長度，布才會垂下來鼓起來 */
  const droop = hemPuff ? Math.min(moreHem * 0.16, 4.5 * s) : bell ? moreHem * 0.12 : 0;
  const kb = base / (xb + xf);
  const lower = (y: number) => clamp((-height - y) / (long - height), 0, 1);
  const map = (x: number, y: number): P2 => {
    const side = x < 0 ? -1 : 1;
    const w = side > 0 ? xb : xf;
    const t = lower(y);
    const k = clamp(Math.abs(x) / (w * inner), 0, 1);
    const more = lerp(moreTop, moreHem, t) / 2;
    const bump = 1 - k * k;
    const up = y > -height ? lift * clamp((y + height) / height, 0, 1) : 0;
    return [x * lerp(1, kb, t) + side * more * k, y + up * bump - (t > 0 ? droop * t * bump : 0)];
  };
  const plainCapB = cap(height, xb);
  const plainCapF = cap(height, xf).map(([x, y]) => [-x, y] as const);
  const fine = (l: Line): P2[] => {
    const out: P2[] = [l[0]!];
    for (let i = 1; i < l.length; i++) {
      const n = Math.max(1, Math.ceil(dist(l[i - 1]!, l[i]!) / (1.1 * s)));
      for (let k = 1; k <= n; k++)
        out.push([lerp(l[i - 1]![0], l[i]![0], k / n), lerp(l[i - 1]![1], l[i]![1], k / n)]);
    }
    return out;
  };
  const apply = (l: Line): P2[] => l.map(([x, y]) => map(x, y));
  /** 袖山的縮份或抽皺：下面四成不縮 */
  const zoneOf = (l: Line, to: number): Zone[] => {
    const len = lengthOf(l);
    let from = 0;
    let gone = 0;
    const w = Math.abs(l[0]![0]);
    for (let i = 1; i < l.length; i++) {
      gone += dist(l[i - 1]!, l[i]!);
      /* 撐開從 inner 開始，那裡以下和原來一樣 */
      if (Math.abs(l[i]![0]) / w > 0.62 && gone < len * 0.45) from = gone;
    }
    return len - to > 1e-6 ? [{ from, to: len, finish: to - from }] : [];
  };
  const capB = apply(plainCapB);
  const capF = apply(plainCapF);
  const bottom = fine([
    [-xf, -long],
    [0, -long],
    [xb, -long],
  ]);
  const hemPts = apply(bottom);
  const sideB = apply(
    fine([
      [xb, -long],
      [xb, -height],
    ]),
  );
  const sideF = apply(
    fine([
      [-xf, -height],
      [-xf, -long],
    ]),
  );
  /* 前後的袖下線要一樣長、一樣斜：往內收的量平均分 */
  const shift = (sideB[0]![0] - sideB.at(-1)![0] - (sideF[0]![0] - sideF.at(-1)![0])) / 2;
  const slideAt = (y: number) => -shift * lower(Math.min(y, -height));
  const slid = (l: Line): P2[] => l.map(([x, y]) => [x + slideAt(y), y] as const);
  /* 下襬中間往下鼓的部分 y 超過 long，也照最下面的移 */
  const hem = slid(hemPts);
  const hemFrom = lengthOf(hem);
  const hemTo = cuffTo || elastic || hemFrom;
  const zones: Zone[] = hemFrom - hemTo > 1e-6 ? [{ from: 0, to: hemFrom, finish: hemTo }] : [];
  const capEdges = (l: P2[], to: number): Zone[] => zoneOf(l, to);
  const zb = capEdges(capB, b.armB);
  const zfRev = capEdges(capF, b.armF);
  const lenF = lengthOf(capF);
  const zf = zfRev.map((z) => ({ from: lenF - z.to, to: lenF - z.from, finish: z.finish }));
  const edges: Edge[] = [
    {
      name: 'hem',
      kind: band || frill ? 'seam' : 'hem',
      pts: hem,
      zones: zones.length ? zones : undefined,
    },
    { name: 'sideB', kind: 'seam', pts: slid(sideB) },
    { name: 'capB', kind: 'seam', pts: capB, zones: zb },
    { name: 'capF', kind: 'seam', pts: reversed(capF), zones: zf },
    { name: 'sideF', kind: 'seam', pts: slid(sideF) },
  ];
  const cores: Core[] = [
    {
      id: 'sleeve',
      part: 'sleeve',
      fold: false,
      edges,
      /* 立體預覽只要知道大概在手臂的哪一邊、多高 */
      base: (u, v) => {
        const t = lower(v);
        const more = lerp(moreTop, moreHem, t) / 2;
        const x = u - slideAt(v);
        const side = x < 0 ? -1 : 1;
        const w = side > 0 ? xb : xf;
        const kk = lerp(1, kb, t);
        const edge = w * inner;
        const y = Math.max(
          v > -height
            ? v -
                lift *
                  (1 - clamp(Math.abs(x) / (edge + more), 0, 1) ** 2) *
                  clamp((v + height) / height, 0, 1)
            : v,
          -long,
        );
        const ax = Math.abs(x);
        return ax < edge * kk + more
          ? [(side * ax * edge) / (edge * kk + more), y]
          : [side * (edge + (ax - edge * kk - more) / kk), y];
      },
    },
  ];
  const seams: Seam[] = [
    { id: 'armB', a: b.armBack, b: [{ core: 'sleeve', edge: 'capB' }] },
    { id: 'armF', a: b.armFront, b: [{ core: 'sleeve', edge: 'capF', back: true }] },
    {
      id: 'under',
      a: [{ core: 'sleeve', edge: 'sideB' }],
      b: [{ core: 'sleeve', edge: 'sideF', back: true }],
    },
  ];
  if (band || frill) {
    const from = frill ? cuffTo * 1.9 : cuffTo;
    const h = cuffTall;
    cores.push({
      id: 'cuff',
      part: 'cuff',
      fold: false,
      edges: [
        {
          name: 'hem',
          kind: 'hem',
          pts: [
            [-from / 2, -h],
            [from / 2, -h],
          ],
        },
        {
          name: 'sideB',
          kind: 'seam',
          pts: [
            [from / 2, -h],
            [from / 2, 0],
          ],
        },
        {
          name: 'top',
          kind: 'seam',
          pts: [
            [from / 2, 0],
            [-from / 2, 0],
          ],
          zones: frill ? [{ from: 0, to: from, finish: cuffTo }] : undefined,
        },
        {
          name: 'sideF',
          kind: 'seam',
          pts: [
            [-from / 2, 0],
            [-from / 2, -h],
          ],
        },
      ],
    });
    seams.push(
      {
        id: 'cuff',
        a: [{ core: 'sleeve', edge: 'hem' }],
        b: [{ core: 'cuff', edge: 'top', back: true }],
      },
      {
        id: 'cuffSide',
        a: [{ core: 'cuff', edge: 'sideB' }],
        b: [{ core: 'cuff', edge: 'sideF', back: true }],
      },
    );
  }
  return {
    cores,
    seams,
    capEase: capPuff ? 0 : ease,
    capFrom: lengthOf(capB) + lenF,
    capTo: hole,
    hemTo,
    hemFrom,
    cuffTall,
    vent,
    biceps: xb + xf,
    capHeight: height,
    elastic,
  };
}
