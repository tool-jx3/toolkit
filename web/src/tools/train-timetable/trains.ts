/** 從規則排出每一班車，與「最快幾點到」（純計算；時間是從 0 點起的分鐘，可以超過 24 小時） */
import type { TrainDoc } from './model';

export interface Stop {
  station: number;
  arr: number;
  dep: number;
}
export interface Train {
  no: string;
  service: number;
  dir: 'down' | 'up';
  /** 只列停靠的站（照行進順序） */
  stops: Stop[];
  /** 經過每一站的時間（含不停的站；運行圖用） */
  path: Stop[];
  delay: number;
  cancel: boolean;
  note: string;
}
export const parseClock = (t: string): number | null => {
  const m = /^\s*(\d{1,2})\s*[:：.點時]?\s*(\d{2})\s*分?\s*$/.exec(t.normalize('NFKC'));
  if (!m) return null;
  const [h, n] = [Number(m[1]), Number(m[2])];
  return h > 29 || n > 59 ? null : h * 60 + n;
};
const two = (n: number) => String(n).padStart(2, '0');
export const clock = (t: number): string => `${two(Math.floor(t / 60) % 24)}:${two(t % 60)}`;
export const MAX_TRAINS = 600;

export function trainsOf(d: TrainDoc): Train[] {
  const out: Train[] = [];
  const n = d.stations.length;
  if (n < 2) return out;
  d.services.forEach((s, k) => {
    const first = parseClock(s.first);
    const last = parseClock(s.last);
    if (first === null) return;
    const end = last === null ? first : last < first ? last + 1440 : last;
    for (const dir of ['down', 'up'] as const) {
      if (s.dir !== 'both' && s.dir !== dir) continue;
      const order = d.stations.map((_, i) => (dir === 'down' ? i : n - 1 - i));
      for (
        let t = first, i = 0;
        t <= end && out.length < MAX_TRAINS;
        t += Math.max(1, s.every), i++
      ) {
        let at = t;
        const path = order.map((station, j): Stop => {
          /* 往下開看這一站的分鐘，往上開看前一站（剛離開的那站）的 */
          if (j) at += d.stations[dir === 'down' ? station : station + 1]!.run;
          const arr = at;
          const calls = j === 0 || j === n - 1 || !s.skips.includes(d.stations[station]!.id);
          if (j && j < n - 1 && calls) at += d.dwell;
          return { station, arr, dep: at };
        });
        const no = String((k + 1) * 100 + i * 2 + (dir === 'down' ? 1 : 2));
        const c = d.changes.find((x) => x.no.trim() === no);
        const late = c && !c.cancel ? c.delay : 0;
        const shift = (x: Stop): Stop => ({ ...x, arr: x.arr + late, dep: x.dep + late });
        /* 起訖站一定停；中間勾了「不停」的只有經過 */
        const calls = path.filter(
          (x, j) => j === 0 || j === n - 1 || !s.skips.includes(d.stations[x.station]!.id),
        );
        out.push({
          no,
          service: k,
          dir,
          stops: calls.map(shift),
          path: path.map(shift),
          delay: late,
          cancel: !!c?.cancel,
          note: c?.note.trim() ?? '',
        });
      }
    }
  });
  return out.sort((a, b) => a.stops[0]!.dep - b.stops[0]!.dep || a.no.localeCompare(b.no));
}
export const stopAt = (t: Train, station: number): Stop | undefined =>
  t.stops.find((s) => s.station === station);
/** 某一站接下來會開的車（終點站不算） */
export function departures(
  trains: readonly Train[],
  station: number,
  from: number,
): { train: Train; stop: Stop }[] {
  return trains
    .flatMap((train) => {
      const stop = stopAt(train, station);
      return stop && train.stops.at(-1) !== stop ? [{ train, stop }] : [];
    })
    .filter((x) => x.stop.dep >= from)
    .sort((a, b) => a.stop.dep - b.stop.dep);
}
export interface Leg {
  train: Train;
  from: Stop;
  to: Stop;
}
/** 最快到達（可以換車，換車至少留 1 分鐘）；停駛的不算 */
export function fastest(
  trains: readonly Train[],
  from: number,
  to: number,
  at: number,
): Leg[] | null {
  if (from === to) return [];
  const best = new Map<number, number>([[from, at]]);
  const via = new Map<number, Leg>();
  const hops = trains
    .filter((t) => !t.cancel)
    .flatMap((train) => train.stops.slice(1).map((b, i) => ({ train, a: train.stops[i]!, b })))
    .sort((x, y) => x.a.dep - y.a.dep || x.b.arr - y.b.arr);
  const board = new Map<Train, Stop>();
  for (const h of hops) {
    const ready = best.get(h.a.station);
    const margin = h.a.station === from ? 0 : 1;
    if (!board.has(h.train)) {
      if (ready === undefined || ready + margin > h.a.dep) continue;
      board.set(h.train, h.a);
    }
    const known = best.get(h.b.station);
    if (known !== undefined && known <= h.b.arr) continue;
    best.set(h.b.station, h.b.arr);
    via.set(h.b.station, { train: h.train, from: board.get(h.train)!, to: h.b });
  }
  const legs: Leg[] = [];
  for (let s = to; s !== from; ) {
    const leg = via.get(s);
    if (!leg || legs.length > 20) return null;
    legs.unshift(leg);
    s = leg.from.station;
  }
  return legs;
}
