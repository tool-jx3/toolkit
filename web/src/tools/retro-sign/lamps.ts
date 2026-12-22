/** 招牌上有哪幾盞燈（編號和 draw/job.ts 的 Circuit 相同），每盞現在的狀態。 */
import { type Doc, glows, type LampState } from './model';
import { S } from './strings';

export interface LampItem {
  id: number;
  name: string;
}

/** 店名的每個看得見的字、圖案、其他（霓虹的副標與外框） */
export function lampItems(d: Doc): LampItem[] {
  if (!glows(d)) return [];
  if (d.kind === 'lantern' && !d.looks.lantern.each) return [{ id: 0, name: S.wear.lampWhole }];
  const chars = Array.from(d.name.replace(/\s/g, ''));
  const out: LampItem[] = chars.map((name, id) => ({ id, name }));
  if (d.icon !== 'none') out.push({ id: chars.length, name: S.wear.lampIcon });
  if (d.kind === 'neon' && (d.sub.trim() || d.looks.neon.border))
    out.push({ id: chars.length + 1, name: S.wear.lampRest });
  return out;
}

/** 有效的壞燈：店名改短之後，多出來的編號不算 */
export function liveLamps(d: Doc): Record<string, LampState> {
  const ids = new Set(lampItems(d).map((l) => String(l.id)));
  return Object.fromEntries(Object.entries(d.lamps).filter(([k]) => ids.has(k)));
}

export const lampState = (d: Doc, id: number): LampState | 'on' =>
  (d.lamps[id] as LampState | undefined) ?? 'on';

export const NEXT_STATE: Record<LampState | 'on', LampState | 'on'> = {
  on: 'flicker',
  flicker: 'dead',
  dead: 'on',
};

type Lamps = Record<string, LampState>;

const seen = (name: string): string[] => Array.from(name.replace(/\s/g, ''));

/**
 * 店名從 from 改成 to，燈跟著字走：相同的開頭與結尾，燈跟著字移；中間換掉的部分照位置對過去（多出來的不要）；
 * 圖案與其他的燈接在最後一個字後面，跟著往後（或往前）移。
 */
export function carryLamps(from: string, lamps: Readonly<Lamps>, to: string): Lamps {
  const a = seen(from);
  const b = seen(to);
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (
    tail < a.length - head &&
    tail < b.length - head &&
    a[a.length - 1 - tail] === b[b.length - 1 - tail]
  )
    tail++;
  const grow = b.length - a.length;
  const out: Lamps = {};
  for (const [key, state] of Object.entries(lamps)) {
    const id = Number(key);
    if (id < head) out[id] = state;
    else if (id >= a.length - tail) out[id + grow] = state;
    else if (id < b.length - tail) out[id] = state;
  }
  return out;
}

/**
 * 正在編輯的店名：每次改動都從「開始編輯時」的店名與燈重算，所以清空再重打、中文輸入法組字到一半，燈都不會亂掉。
 * 店名或燈在別的地方被改過（復原、範本、點燈）時，從那時候重新開始。
 */
export function lampKeeper(): { begin: (d: Doc) => void; rename: (d: Doc, name: string) => void } {
  let base: { name: string; lamps: Lamps } | null = null;
  let last = '';
  const mark = (d: Doc) => JSON.stringify([d.name, d.lamps]);
  const begin = (d: Doc): void => {
    base = { name: d.name, lamps: { ...d.lamps } };
    last = mark(d);
  };
  return {
    begin,
    rename: (d, name) => {
      if (!base || mark(d) !== last) begin(d);
      const from = base as unknown as { name: string; lamps: Lamps };
      /* 整個店名在一個燈籠上：只有一盞（0 號），和字無關 */
      const whole = d.kind === 'lantern' && !d.looks.lantern.each ? from.lamps[0] : undefined;
      const { 0: first, ...others } = from.lamps;
      const lamps = carryLamps(from.name, whole ? others : from.lamps, name);
      if (whole) lamps[0] = first;
      d.name = name;
      d.lamps = lamps;
      last = mark(d);
    },
  };
}

/** 正在忽明忽暗而且看得到（黃昏、晚上） */
export const flickers = (d: Doc): boolean =>
  d.time !== 'day' && Object.values(liveLamps(d)).includes('flicker');

/** 一盞燈都沒有：不會發光又沒開上照的燈，或是會發光的招牌每一盞都壞了 */
export function unlit(d: Doc): boolean {
  if (!glows(d)) return !d.spot;
  const all = lampItems(d);
  return all.length > 0 && all.every((l) => lampState(d, l.id) === 'dead');
}

/** 黃昏、晚上不會亮的招牌：提醒可以開上照的燈 */
export const wantsSpot = (d: Doc): boolean => d.time !== 'day' && !glows(d) && !d.spot;
