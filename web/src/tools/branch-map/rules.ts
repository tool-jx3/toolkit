/** 一層一層分岔的路線圖（純計算；端對端測試也用）。同一組設定永遠是同一張圖 */
import { createRandom, type Random } from '@/core/timeline/random';

export const KINDS = ['battle', 'elite', 'event', 'shop', 'rest', 'treasure', 'boss'] as const;
export type Kind = (typeof KINDS)[number];
/** 起點也是一格，但不能選 */
export type NodeKind = Kind | 'start';
export const PICKABLE = KINDS.filter((k) => k !== 'boss');
export interface MapNode {
  id: string;
  /** 0 是起點，最後一層是頭目 */
  layer: number;
  /** 第幾列（0～lanes−1），起點和頭目在中間 */
  lane: number;
  kind: NodeKind;
  /** 那一種的第幾個（從 0；用來配內容） */
  nth: number;
  /** 下一層連到的 */
  next: string[];
}
export interface MapSpec {
  /** 起點與頭目中間有幾層 */
  layers: number;
  lanes: number;
  /** 從起點走出去幾條路（會合併） */
  paths: number;
  weights: Record<Exclude<Kind, 'boss'>, number>;
  /** 頭目之前一定是休息 */
  restBefore: boolean;
  seed: number;
}
const idOf = (layer: number, lane: number) => `${layer}-${lane}`;

/** 走出每一條路：一次往旁邊最多一格，而且不和已經有的路交叉 */
function walkPaths(s: MapSpec, r: Random): Map<string, Set<number>> {
  const out = new Map<string, Set<number>>();
  const edges = (layer: number, lane: number) => {
    const key = idOf(layer, lane);
    const set = out.get(key) ?? new Set<number>();
    out.set(key, set);
    return set;
  };
  const crosses = (layer: number, lane: number, to: number) => {
    if (to > lane) return !!out.get(idOf(layer, lane + 1))?.has(lane);
    if (to < lane) return !!out.get(idOf(layer, lane - 1))?.has(lane);
    return false;
  };
  const starts = Array.from({ length: s.lanes }, (_, i) => i);
  for (let p = 0; p < s.paths; p++) {
    /* 前幾條路從不同的地方出發，才有得選 */
    let lane = starts.length
      ? starts.splice(r.int(0, starts.length - 1), 1)[0]!
      : r.int(0, s.lanes - 1);
    for (let layer = 1; layer <= s.layers; layer++) {
      const set = edges(layer, lane);
      if (layer === s.layers) break;
      const choices = [lane - 1, lane, lane + 1].filter(
        (x) => x >= 0 && x < s.lanes && !crosses(layer, lane, x),
      );
      const to = r.pick(choices);
      set.add(to);
      lane = to;
    }
  }
  return out;
}
/** 不會連續兩格都是這些 */
const APART: readonly NodeKind[] = ['elite', 'shop', 'rest', 'treasure'];

export function makeMap(s: MapSpec): MapNode[] {
  const r = createRandom(`branch-${s.seed}`);
  const paths = walkPaths(s, r);
  const middle = (s.lanes - 1) / 2;
  const nodes: MapNode[] = [];
  const kinds = new Map<string, NodeKind>();
  const parents = new Map<string, string[]>();
  for (const [from, set] of paths) {
    const layer = Number(from.split('-')[0]);
    for (const to of set) {
      const key = idOf(layer + 1, to);
      parents.set(key, [...(parents.get(key) ?? []), from]);
    }
  }
  const lanesOf = (layer: number) =>
    Array.from({ length: s.lanes }, (_, i) => i).filter((i) => paths.has(idOf(layer, i)));
  const pick = (layer: number, lane: number): NodeKind => {
    if (s.restBefore && layer === s.layers && s.layers > 1) return 'rest';
    const above = (parents.get(idOf(layer, lane)) ?? []).map((k) => kinds.get(k));
    const list = PICKABLE.map((k): [NodeKind, number] => {
      /* 強敵不會一開始就出現；特別的格子不會連在一起，也不會排在頭目前的休息之前又休息 */
      const early = k === 'elite' && layer <= Math.max(1, Math.round(s.layers * 0.3));
      const twice = APART.includes(k) && above.includes(k);
      const last = k === 'rest' && s.restBefore && layer === s.layers - 1;
      return [k, early || twice || last ? 0 : Math.max(0, s.weights[k])];
    });
    const total = list.reduce((a, [, w]) => a + w, 0);
    if (!total) return 'battle';
    let left = r.next() * total;
    for (const [k, w] of list) {
      if (w && left < w) return k;
      left -= w;
    }
    return 'battle';
  };
  nodes.push({
    id: idOf(0, 0),
    layer: 0,
    lane: middle,
    kind: 'start',
    nth: 0,
    next: lanesOf(1).map((i) => idOf(1, i)),
  });
  const bossId = idOf(s.layers + 1, 0);
  for (let layer = 1; layer <= s.layers; layer++)
    for (const lane of lanesOf(layer)) {
      const id = idOf(layer, lane);
      const kind = pick(layer, lane);
      kinds.set(id, kind);
      nodes.push({
        id,
        layer,
        lane,
        kind,
        nth: 0,
        next:
          layer === s.layers
            ? [bossId]
            : [...paths.get(id)!].sort((a, b) => a - b).map((x) => idOf(layer + 1, x)),
      });
    }
  nodes.push({ id: bossId, layer: s.layers + 1, lane: middle, kind: 'boss', nth: 0, next: [] });
  return number(nodes);
}
/** 同一種的依出現的順序編號 */
export function number(nodes: readonly MapNode[]): MapNode[] {
  const n: Partial<Record<NodeKind, number>> = {};
  return nodes.map((x) => {
    const nth = n[x.kind] ?? 0;
    n[x.kind] = nth + 1;
    return { ...x, nth };
  });
}
/** 走過的路整理成走得通的：從起點開始，每一步都接得上 */
export function tidyWalk(nodes: readonly MapNode[], walk: readonly string[]): string[] {
  const by = new Map(nodes.map((n) => [n.id, n]));
  const out = [nodes[0]!.id];
  for (const id of walk.slice(walk[0] === out[0] ? 1 : 0)) {
    if (!by.get(out[out.length - 1]!)?.next.includes(id)) break;
    out.push(id);
  }
  return out;
}
/** 從這一格還走得到的格子（不含自己） */
export function reachable(nodes: readonly MapNode[], from: string): Set<string> {
  const by = new Map(nodes.map((n) => [n.id, n]));
  const out = new Set<string>();
  const go = (id: string) => {
    for (const x of by.get(id)?.next ?? [])
      if (!out.has(x)) {
        out.add(x);
        go(x);
      }
  };
  go(from);
  return out;
}
