/**
 * 一件衣服的全部紙型：先畫 core（立體預覽、檢查長度用），再變成要剪的紙型、材料與提醒。
 * 改版型要照順序看：bodice → sleeve → collar → skirt → pieces。
 */
import { type Design, EASE } from '../design';
import { boundsOf, type P2 } from '../geom';
import { type Core, edgeOf, type Piece, type Ref, type Seam } from '../pattern';
import { isToy, type Measures, scaleOf, type Who } from '../sizes';
import { PIECES } from '../strings';
import { type Block, type Ctx, draftBodice } from './bodice';
import { type CollarInfo, draftCollar } from './collar';
import { buttons, type Centre, doubled, extended, facings, type Lap, pieceOf } from './pieces';
import {
  type CapeInfo,
  draftCape,
  draftPants,
  draftSkirt,
  type PantsInfo,
  type SkirtInfo,
  waistBand,
} from './skirt';
import { draftSleeve, type SleeveInfo } from './sleeve';

/** 縮起來的地方：38 公分縮成 20 公分 */
export interface Gathered {
  id: 'chest' | 'collar' | 'cap' | 'cuff' | 'cuffFrill' | 'skirt' | 'tier' | 'waist' | 'leg';
  part: Piece['part'];
  from: number;
  to: number;
  /** 百褶、褶子不是抽皺 */
  pleat?: boolean;
}
/** 除了布以外要準備的東西 */
export interface Need {
  id:
    | 'button'
    | 'zip'
    | 'velcro'
    | 'elastic'
    | 'legElastic'
    | 'cuffElastic'
    | 'bias'
    | 'armBias'
    | 'hook'
    | 'ribbon'
    | 'interfacing';
  n?: number;
  /** 公分 */
  len?: number;
}
export type NoteId = 'head' | 'waistPull' | 'armTight';
export interface Note {
  id: NoteId;
  a: number;
  b: number;
}
export interface Draft {
  who: Who;
  d: Design;
  m: Measures;
  s: number;
  toy: boolean;
  cores: Core[];
  seams: Seam[];
  pieces: Piece[];
  gathered: Gathered[];
  needs: Need[];
  notes: Note[];
  /** 哪裡打開 */
  opening: { side: 'F' | 'B' | null; mode: Centre | 'slit'; len: number };
  block: Block | null;
  sleeve: SleeveInfo | null;
  collar: CollarInfo | null;
  skirt: SkirtInfo | null;
  pants: PantsInfo | null;
  cape: CapeInfo | null;
  /** 釦子排在前中心的哪裡（立體預覽畫釦子） */
  buttonsAt: { core: string; at: P2 }[];
}

/** 摺雙展開以後最寬可以多寬：布幅 110 公分的布扣掉邊 */
const FOLD_MAX = 105;

export function draftOf(d: Design, who: Who, m: Measures): Draft {
  const toy = isToy(who);
  const s = scaleOf(m);
  const c: Ctx = { d, m, who, s };
  const cores: Core[] = [];
  const seams: Seam[] = [];
  const pieces: Piece[] = [];
  const gathered: Gathered[] = [];
  const needs: Need[] = [];
  const notes: Note[] = [];
  const buttonsAt: { core: string; at: P2 }[] = [];
  const find = (id: string): Core => {
    const v = cores.find((k) => k.id === id);
    if (!v) throw new Error(`沒有這一片：${id}`);
    return v;
  };
  const put = (...list: { cores: Core[]; seams: Seam[] }[]) => {
    for (const v of list) {
      cores.push(...v.cores);
      seams.push(...v.seams);
    }
  };
  const name = (id: string): string => (PIECES as Record<string, string>)[id] ?? PIECES.gore;
  const out: Draft = {
    who,
    d,
    m,
    s,
    toy,
    cores,
    seams,
    pieces,
    gathered,
    needs,
    notes,
    buttonsAt,
    opening: { side: null, mode: 'fold', len: 0 },
    block: null,
    sleeve: null,
    collar: null,
    skirt: null,
    pants: null,
    cape: null,
  };
  const widthOf = (core: Core) => boundsOf(core.edges.map((e) => e.pts)).x1;
  /** 摺雙太寬就改成中間縫起來 */
  const closed = (core: Core): Centre => (widthOf(core) * 2 > FOLD_MAX ? 'seam' : 'fold');

  /* ---------- 披風 ---------- */
  if (d.kind === 'cape') {
    const cape = draftCape(c, FOLD_MAX);
    put(cape);
    out.cape = cape;
    for (const [i, core] of cape.cores.entries())
      pieces.push(
        pieceOf(core, closed(core), {
          name: i ? `${name('gore')}${cape.gores > 2 ? ` ${i}` : ''}` : name('cape'),
        }),
      );
    if (d.capeNeck !== 'none') {
      const fake = {
        neck: cape.neck,
        neckFront: cape.neckHalf * 0.6,
        neckBack: cape.neckHalf * 0.4,
      } as Block;
      const collar = draftCollar(
        { ...c, d: { ...d, collar: d.capeNeck, open: 'zip' } },
        fake,
        find,
      )!;
      put(collar);
      out.collar = collar;
      collarPieces(collar, false, 0);
    } else needs.push({ id: 'bias', len: cape.neckHalf * 2 + 4 * s });
    needs.push({ id: 'ribbon', len: toy ? 40 * s : 100 });
    return done();
  }

  /* ---------- 褲子 ---------- */
  if (d.kind === 'pants') {
    const pants = draftPants(c);
    put(pants);
    out.pants = pants;
    const elastic = d.waist === 'elastic' || toy;
    for (const core of pants.cores)
      pieces.push(
        pieceOf(core, 'fold', {
          name: name(core.id),
          allow: elastic ? { waist: casing() } : undefined,
        }),
      );
    waistOf(pants.waist, pants.waistF + pants.waistB, elastic);
    if (elastic) {
      const cloth = pants.cores.reduce((v, k) => v + 2 * lenOf(k, 'waist'), 0);
      gathered.push({ id: 'waist', part: 'waist', from: cloth, to: m.waist * 0.96 });
    }
    if (pants.hemFrom > pants.hemTo + 0.01) {
      gathered.push({ id: 'leg', part: 'pants', from: pants.hemFrom, to: pants.hemTo });
      needs.push({ id: 'legElastic', n: 2, len: pants.hemTo + 2 * s });
    }
    return done();
  }

  /* ---------- 只有裙子 ---------- */
  if (d.kind === 'skirt') {
    const elastic = d.waist === 'elastic' || toy;
    const w = (m.waist * 1.02 + 0.8 * s) / 4;
    const skirt = draftSkirt(c, { waistF: w, waistB: w }, elastic);
    put(skirt);
    out.skirt = skirt;
    out.opening = elastic
      ? { side: null, mode: 'fold', len: 0 }
      : { side: 'B', mode: 'zip', len: zipLen() };
    skirtPieces(skirt, elastic ? null : 'B', 'zip', { ext: 0, face: 0 }, elastic);
    waistOf(skirt.waist, w * 2, elastic);
    return done();
  }

  /* ---------- 上衣、洋裝 ---------- */
  const block = draftBodice(c);
  out.block = block;
  put(block);
  const dress = d.skirt !== 'none';
  const side = d.open === 'back' ? 'B' : d.open === 'front' || d.open === 'zip' ? 'F' : null;
  const mode: Centre =
    side === null ? 'fold' : d.open === 'front' || (d.open === 'back' && toy) ? 'lap' : 'zip';
  const lap: Lap = {
    ext: (toy ? 1.9 : 1.6) * s,
    face: (d.chest === 'plain' ? (toy ? 3 : 4) : 1.9) * s,
  };
  const topY = side === 'B' ? block.backTop : block.centre.top;
  const lowY = side === 'B' ? block.hemY : block.centre.low;
  const skirtOpen = dress ? (mode === 'lap' ? (d.skirtLong / 100) * m.leg : m.hipDrop) : 0;
  out.opening = {
    side,
    mode: d.open === 'slit' ? 'slit' : mode,
    len:
      d.open === 'slit'
        ? Math.max(0, m.head * 0.62 - block.neckFront) + 4 * s
        : topY - lowY + skirtOpen,
  };
  for (const core of block.cores) {
    const F = core.id.startsWith('front');
    const yoke = core.id.endsWith('Yoke');
    const here: Centre = core.fold && side === (F ? 'F' : 'B') ? mode : 'fold';
    const dots: Piece['dots'] =
      here === 'lap' && !toy && !yoke ? buttonsOn(core.id, topY, lowY, !dress) : [];
    pieces.push(
      pieceOf(core, here, { name: name(core.id) }, lap, {
        count: yoke ? 2 : 1,
        dots,
        marks:
          d.open === 'slit' && core.id === 'front'
            ? [
                {
                  kind: 'slit',
                  pts: [
                    [0, block.centre.top],
                    [0, block.centre.top - out.opening.len],
                  ],
                  note: '剪開',
                },
              ]
            : [],
      }),
    );
  }
  if (d.chest !== 'plain') {
    const edge = (id: string, e: string) => edgeOf(find(id), e);
    const sum = (list: [string, string][], done: boolean) =>
      list.reduce((v, [id, e]) => {
        const x = edge(id, e);
        const all = lenOf(find(id), e);
        return (
          v +
          2 * (done ? all - (x.zones ?? []).reduce((q, z) => q + z.to - z.from - z.finish, 0) : all)
        );
      }, 0);
    const list: [string, string][] =
      d.chest === 'gather'
        ? [
            ['back', 'neck'],
            ['front', 'neck'],
          ]
        : [
            ['front', 'cut'],
            ['back', 'cut'],
          ];
    gathered.push({ id: 'chest', part: 'chest', from: sum(list, false), to: sum(list, true) });
  }
  if (d.open === 'slit') {
    const len = out.opening.len;
    const w = 3 * s;
    pieces.push({
      id: 'slitFacing',
      part: 'open',
      name: PIECES.slitFacing,
      cloth: 'main',
      stiff: true,
      count: 1,
      pair: false,
      edges: [
        {
          name: 'low',
          kind: 'hem',
          pts: [
            [0, 0],
            [w, 0],
          ],
        },
        {
          name: 'end',
          kind: 'hem',
          pts: [
            [w, 0],
            [w, len + w],
          ],
        },
        {
          name: 'top',
          kind: 'seam',
          pts: [
            [w, len + w],
            [0, len + w],
          ],
        },
        {
          name: 'centre',
          kind: 'fold',
          pts: [
            [0, len + w],
            [0, 0],
          ],
        },
      ],
      marks: [
        {
          kind: 'slit',
          pts: [
            [0, len + w],
            [0, w],
          ],
          note: '縫好再剪開',
        },
      ],
      dots: [],
      notches: [],
      from: {},
    });
  }

  const sleeve = draftSleeve(c, block);
  if (sleeve) {
    put(sleeve);
    out.sleeve = sleeve;
    const vent = sleeve.vent ? Math.min(9 * s, (sleeve.hemFrom ?? 0) * 0.4) : 0;
    const core = find('sleeve');
    const hem = edgeOf(core, 'hem').pts;
    /* 開衩在後面那一半的中間 */
    const at = hem[Math.round(hem.length * 0.76)]!;
    pieces.push(
      pieceOf(
        core,
        'fold',
        {
          name: PIECES.sleeve,
          allow: d.cuff === 'elastic' && d.sleeve !== 'bell' ? { hem: casing() } : undefined,
        },
        undefined,
        {
          marks: vent ? [{ kind: 'slit', pts: [at, [at[0], at[1] + vent]], note: '開衩' }] : [],
        },
      ),
    );
    if (d.sleeve === 'puff' || d.sleeve === 'lantern')
      gathered.push({ id: 'cap', part: 'sleeve', from: sleeve.capFrom, to: sleeve.capTo });
    if (sleeve.hemFrom > sleeve.hemTo * 1.04)
      gathered.push({ id: 'cuff', part: 'cuff', from: sleeve.hemFrom, to: sleeve.hemTo });
    if (sleeve.elastic) needs.push({ id: 'cuffElastic', n: 2, len: sleeve.elastic + 2 * s });
    if (sleeve.cuffTall && d.cuff === 'ruffle') {
      const w = sleeve.hemTo * 1.9;
      gathered.push({ id: 'cuffFrill', part: 'cuff', from: w, to: sleeve.hemTo });
      pieces.push(
        doubled(
          { id: 'cuff', part: 'cuff', name: PIECES.cuffFrill },
          w,
          sleeve.cuffTall,
          { top: 'cuff.hem', low: 'cuff.top' },
          { count: 2, one: true },
        ),
      );
    } else if (sleeve.cuffTall) {
      const ext = sleeve.vent ? 2 * s : 0;
      const h = sleeve.cuffTall;
      pieces.push(
        doubled(
          { id: 'cuff', part: 'cuff', name: PIECES.cuff, stiff: !toy },
          sleeve.hemTo,
          h,
          { low: 'cuff.top' },
          {
            count: 2,
            ext,
            dots: ext
              ? [
                  { kind: 'button', at: [sleeve.hemTo + ext / 2, h * 1.5] },
                  { kind: 'button', at: [1.2 * s, h * 1.5] },
                ]
              : [],
          },
        ),
      );
      if (ext) needs.push({ id: 'button', n: 2 });
    }
    if (sleeve.biceps < m.upper * 1.04)
      notes.push({ id: 'armTight', a: sleeve.biceps, b: m.upper });
  } else needs.push({ id: 'armBias', n: 2, len: block.armF + block.armB + 3 * s });

  const collar = draftCollar(c, block, find);
  if (collar) {
    put(collar);
    out.collar = collar;
    collarPieces(collar, side === 'B', mode === 'lap' && side === 'F' ? lap.ext : 0);
    if (['peter', 'sailor', 'ruffle', 'hood'].includes(d.collar))
      needs.push({ id: 'bias', len: collar.round + 3 * s });
  } else
    pieces.push(
      ...facings(
        c,
        block,
        find,
        side === 'F' ? mode : 'fold',
        side === 'B' ? mode : 'fold',
        lap.face,
      ),
    );

  if (dress) {
    const skirt = draftSkirt(c, block, false);
    put(skirt);
    out.skirt = skirt;
    seams.push({
      id: 'waist',
      a: [
        { core: 'front', edge: 'hem' },
        { core: 'back', edge: 'hem', back: true },
      ],
      b: skirt.waist,
    });
    skirtPieces(skirt, side, mode, lap, false);
  }

  if (mode === 'zip') needs.push({ id: 'zip', len: Math.max(1, Math.floor(out.opening.len)) });
  if (mode === 'lap' && toy) needs.push({ id: 'velcro', len: out.opening.len * 0.9 });
  if (d.open === 'slit') needs.push({ id: 'ribbon', len: toy ? 40 * s : 70 });
  const n = pieces.reduce(
    (v, p) => v + (p.part === 'cuff' ? 0 : p.dots.filter((k) => k.kind === 'button').length),
    0,
  );
  if (n) needs.push({ id: 'button', n });
  const round = (block.neckFront + block.neckBack) * 2;
  if (d.open === 'pull' && round < m.head * 1.02) notes.push({ id: 'head', a: round, b: m.head });
  if (d.open === 'pull' || d.open === 'slit') {
    const waist = (block.waistF + block.waistB) * 2;
    const pass = toy ? m.bust * 1.04 : Math.max(m.bust * 1.03, m.shoulder * 2.15);
    if (dress && waist < pass) notes.push({ id: 'waistPull', a: waist, b: pass });
  }
  return done();

  /* ---------- 共用 ---------- */

  function done(): Draft {
    if (pieces.some((p) => p.stiff)) needs.push({ id: 'interfacing' });
    return out;
  }
  function lenOf(core: Core, edge: string): number {
    const l = edgeOf(core, edge).pts;
    let v = 0;
    for (let i = 1; i < l.length; i++)
      v += Math.hypot(l[i]![0] - l[i - 1]![0], l[i]![1] - l[i - 1]![1]);
    return v;
  }
  /** 穿鬆緊帶的摺份：往內摺兩次 */
  function casing(): number {
    return toy ? 1.2 : 3.5;
  }
  function zipLen(): number {
    return Math.max(2 * s, m.hipDrop);
  }
  function buttonsOn(
    core: string,
    top: number,
    low: number,
    hem: boolean,
  ): { kind: 'button'; at: P2 }[] {
    const list = buttons(
      top,
      low + (hem ? 6 : 3.5) * s,
      1.4 * s,
      (who === 'child' ? 6 : 8) * Math.sqrt(s),
    ).map((y): P2 => [0, y]);
    buttonsAt.push(...list.map((at) => ({ core, at })));
    return list.map((at) => ({ kind: 'button', at }));
  }
  function skirtPieces(
    skirt: SkirtInfo,
    open: 'F' | 'B' | null,
    how: Centre,
    l: Lap,
    elastic: boolean,
  ): void {
    for (const core of skirt.cores) {
      const here: Centre = open && core.id[5] === open ? how : closed(core);
      const first = !/\d/.test(core.id);
      const b = boundsOf(core.edges.map((e) => e.pts));
      const dots: Piece['dots'] =
        here === 'lap' && !toy
          ? buttonsOn(core.id, b.y1, b.y0, core === skirt.cores.findLast((k) => k.id[5] === open))
          : here === 'zip' && first
            ? [{ kind: 'dot', at: [0, b.y1 - Math.min(zipLen(), b.y1 - b.y0)], note: '開口止點' }]
            : [];
      const marks: Piece['marks'] = core.creases
        ? core.creases.map((u, i) => ({
            kind: i % 2 ? 'guide' : 'fold',
            pts: [
              [u, b.y1],
              [u, b.y0],
            ],
          }))
        : [];
      pieces.push(
        pieceOf(
          core,
          here,
          { name: name(core.id), allow: elastic && first ? { waist: casing() } : undefined },
          l,
          { dots, marks },
        ),
      );
    }
    const cloth = 2 * (lenOf(find('skirtF'), 'waist') + lenOf(find('skirtB'), 'waist'));
    const to = 2 * (skirt.waistF + skirt.waistB);
    if (elastic) gathered.push({ id: 'waist', part: 'waist', from: cloth, to: m.waist * 0.96 });
    else if (skirt.pleat || (cloth > to * 1.1 && d.skirt !== 'aline'))
      gathered.push({ id: 'skirt', part: 'skirt', from: cloth, to, pleat: !!skirt.pleat });
    for (const t of skirt.tiers?.slice(1) ?? [])
      gathered.push({ id: 'tier', part: 'skirt', from: t.from, to: t.to });
  }
  function waistOf(refs: Ref[], half: number, elastic: boolean): void {
    if (elastic) {
      needs.push({ id: 'elastic', n: 1, len: m.waist * 0.96 + (toy ? 1 : 2) });
      return;
    }
    const tall = 3 * s;
    const { core, seam } = waistBand(half, tall, refs);
    put({
      cores: [core],
      seams: [
        seam,
        {
          id: 'bandEnd',
          a: [{ core: 'band', edge: 'end' }],
          b: [{ core: 'band', edge: 'end' }],
          cross: true,
        },
      ],
    });
    pieces.push(
      doubled(
        { id: 'band', part: 'waist', name: PIECES.band, stiff: true },
        half,
        tall,
        { low: 'band.low' },
        {
          count: 1,
          fold: true,
          ext: 2.5 * s,
        },
      ),
    );
    needs.push({ id: 'zip', len: Math.floor(zipLen()) }, { id: 'hook', n: 1 });
  }
  function collarPieces(info: CollarInfo, atBack: boolean, ext: number): void {
    for (const core of info.cores) {
      const kind = d.kind === 'cape' ? d.capeNeck : d.collar;
      if (core.id === 'hood') {
        pieces.push(pieceOf(core, 'fold', { name: PIECES.hood }, undefined, { count: 1 }));
        continue;
      }
      const strip = kind === 'stand' || kind === 'bow' || kind === 'ruffle';
      const label =
        core.id === 'collarStand'
          ? PIECES.collarStand
          : kind === 'shirt'
            ? PIECES.collarFall
            : kind === 'ruffle'
              ? PIECES.ruffle
              : kind === 'bow'
                ? PIECES.neckBand
                : PIECES.collar;
      const count = kind === 'ruffle' ? 1 : 2;
      const o = { name: label, stiff: kind !== 'ruffle' };
      if (atBack && strip) {
        /* 後面開：摺雙換到前中心 */
        const e = (n: string) => edgeOf(core, n);
        const base = pieceOf(core, 'fold', o, undefined, { count });
        const end = e('front').pts;
        pieces.push({
          ...base,
          edges: [
            e('neck'),
            { ...e('front'), kind: 'fold' },
            e('top'),
            {
              name: 'centre',
              kind: 'hem',
              pts: [
                [0, end.at(-1)![1]],
                [0, 0],
              ],
            },
          ],
        });
      } else if (atBack) pieces.push(pieceOf(core, 'seam', o, undefined, { count }));
      else {
        const p = pieceOf(core, closed(core), o, undefined, { count });
        const longer = ext && (core.id === 'collarStand' || kind === 'stand');
        pieces.push(longer ? { ...p, edges: [...extended(core, ext), p.edges.at(-1)!] } : p);
      }
    }
    if (d.kind !== 'cape' && d.collar === 'ruffle')
      gathered.push({ id: 'collar', part: 'collar', from: info.from, to: info.round });
    if (d.kind !== 'cape' && d.collar === 'bow') {
      const k = (d.collarSize / 100) * s;
      const rect = (id: string, label: string, w: number, h: number, n: number) =>
        pieces.push(doubled({ id, part: 'collar', name: label }, w, h, {}, { count: n }));
      rect('bow', PIECES.bow, 26 * k, 7 * k, 1);
      rect('knot', PIECES.knot, 7 * k, 2.4 * k, 1);
      rect('tail', PIECES.tail, 24 * k, 5 * k, 2);
    }
  }
}
export const easeOf = (fit: Design['fit']): number => EASE[fit];
