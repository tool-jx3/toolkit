/** 剪紙自動排的位置（純計算）：飄著的避開中間、不互相蓋住，上面吊一排、下面站一排 */
import { createRandom, type Random, shuffled } from '@/core/vector/kit';
import { artOf, type PieceId } from './arts';
import { type BarrierDoc, fixList, LAYERS, type LayerId, type Piece } from './model';
import { firstPlace, placed, themeSet } from './props';

export function canvasSize(d: Pick<BarrierDoc, 'canvas'>): { W: number; H: number; M: number } {
  const [W, H] = d.canvas.split('x').map(Number) as [number, number];
  return { W, H, M: Math.min(W, H) };
}
export interface Arrangement {
  W: number;
  H: number;
  M: number;
  /** 背景圖案的中心 */
  center: [number, number];
  /** 中間留空的半徑（far 的單位） */
  clear: number;
  /** 離中心多遠：1＝邊的中點 */
  far: (x: number, y: number) => number;
  pieces: Piece[];
  /** 排完剪紙之後接著用的亂數（紙、塗鴉） */
  r: Random;
}
export function arrange(d: BarrierDoc, which: LayerId): Arrangement {
  const L = d[which];
  const { W, H, M } = canvasSize(d);
  const scene = which === 'back';
  const r = createRandom(
    scene ? `barrier-${d.theme}-${d.layout}-${L.seed}` : `barrier-front-${d.theme}-${L.seed}`,
  );
  const center: [number, number] = [
    W * r.range(0.45, 0.55),
    H * (scene && d.layout === 'stage' ? 0.42 : r.range(0.42, 0.52)),
  ];
  const clear = scene ? L.clear / 100 : 0.52 + (L.clear / 100) * 0.42;
  const far = (x: number, y: number) => Math.hypot((x - W / 2) / (W / 2), (y - H / 2) / (H / 2));
  const set = L.source === 'theme' ? themeSet(d.theme, L.mix) : placed(L.props);
  const pieces: Piece[] = [];
  const amount = L.amount / 100;
  const k = (L.size / 100) * M;
  const deal = (ids: readonly PieceId[]) => {
    let bag: PieceId[] = [];
    return () => {
      if (!bag.length) bag = shuffled(ids, r);
      return bag.pop()!;
    };
  };
  const put = (
    id: PieceId,
    x: number,
    y: number,
    size: number,
    { hang = false, turn }: { hang?: boolean; turn?: number } = {},
  ) => {
    const tone = r.int(0, 2);
    const dark = r.next() < 0.2;
    const lean = r.signed() * 0.35;
    const flip = r.next() < 0.5;
    if (/gear/.test(id)) r.next();
    pieces.push({
      id,
      x: (x / W) * 100,
      y: (y / H) * 100,
      size: (Math.max(24, Math.round(size / 16) * 16) / M) * 100,
      turn: ((turn ?? lean) * 180) / Math.PI,
      flip,
      hang,
      tone,
      dark,
    });
  };
  /* 自己挑但一個都沒挑：不放剪紙 */
  const some = set.float.length > 0;
  const floats = deal(set.float);
  const taken: [number, number, number][] = [];
  for (let i = 0, tries = 0; some && i < Math.round(30 * amount) && tries < 1500; tries++) {
    const [x, y] = [r.range(-0.02, 1.02) * W, r.range(0, 1) * H];
    const q = far(x, y);
    const size = k * r.range(0.09, 0.17) * (0.5 + 0.75 * q);
    if (q < clear + (size / M) * 0.7) continue;
    if (taken.some(([u, v, s]) => Math.hypot(u - x, v - y) < (s + size) * 0.47)) continue;
    taken.push([x, y, size]);
    put(floats(), x, y, size);
    i++;
  }
  const hangs = deal(set.hang);
  const nh = !some ? 0 : Math.max(2, Math.round((W / M) * 4.2 * amount));
  for (let i = 0; i < nh; i++) {
    const x = ((i + r.range(0.25, 0.75)) / nh) * W;
    const size = k * r.range(0.13, 0.2);
    const edge = Math.abs(x / W - 0.5) * 2;
    const len = H * (0.03 + r.range(0.02, 0.2) * (0.25 + edge)) * (scene ? 1 : 0.6);
    put(hangs(), x, len + size / 2, size, { hang: true, turn: r.signed() * 0.08 });
  }
  const stands = deal(set.stand);
  const ns = !some ? 0 : Math.max(3, Math.round((W / M) * 5 * amount));
  for (const i of shuffled(
    Array.from({ length: ns }, (_, n) => n),
    r,
  )) {
    const x = ((i + r.range(0.2, 0.8)) / ns) * W;
    const edge = Math.abs(x / W - 0.5) * 2;
    const size = k * r.range(0.2, 0.27) * (0.55 + 0.75 * edge);
    put(stands(), x, H - size * r.range(0.4, 0.5), size, { turn: r.signed() * 0.1 });
  }
  /* 不要的最後才拿掉，其他的位置才不會變 */
  const kept = L.skip.length ? pieces.filter((p) => !L.skip.includes(p.id)) : pieces;
  return { W, H, M, center, clear, far, pieces: kept, r };
}

/** 這一層現在的剪紙：自己擺的，或自動排的（整理成可以存的） */
export const piecesOf = (d: BarrierDoc, which: LayerId): Piece[] =>
  d[which].pieces ?? fixList('pieces', arrange(d, which).pieces) ?? [];
/** 這一層的剪紙有哪幾種（自動排的連不要的也算） */
export const kindsIn = (d: BarrierDoc, which: LayerId): PieceId[] => [
  ...new Set(piecesOf({ ...d, [which]: { ...d[which], skip: [] } }, which).map((p) => p.id)),
];
/** 兩層用到的館藏圖（素材庫的代號） */
export const artsIn = (d: BarrierDoc): string[] => [
  ...new Set(
    LAYERS.flatMap((v) => piecesOf(d, v).map((p) => artOf(p.id))).filter((v) => v !== null),
  ),
];
/** 新加的一張：吊著的在上面、站著的在下面，其他在正中間 */
export function newPiece(id: PieceId): Piece {
  const place = firstPlace(id);
  return {
    id,
    x: 50,
    y: place === 'hang' ? 22 : place === 'stand' ? 88 : 50,
    size: place === 'stand' ? 24 : 18,
    turn: 0,
    flip: false,
    hang: place === 'hang',
    tone: 0,
    dark: false,
  };
}
