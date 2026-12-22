/** 招牌上有哪幾盞燈（編號和 draw/job.ts 的 Circuit 相同），每盞現在的狀態。 */
import { type Doc, glows, type LampState, letterCount } from './model';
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

/** 改店名：字的燈照位置留著，圖案與其他的燈跟著往後（或往前）移 */
export function renameSign(d: Doc, name: string): void {
  const from = letterCount(d.name);
  const to = letterCount(name);
  d.name = name;
  if (from === to) return;
  const lamps: Record<string, LampState> = {};
  for (const [key, state] of Object.entries(d.lamps)) {
    const id = Number(key);
    if (id < from) {
      if (id < to) lamps[id] = state;
    } else lamps[id - from + to] = state;
  }
  d.lamps = lamps;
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
