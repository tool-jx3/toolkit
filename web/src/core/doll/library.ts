/** 全部的姿勢（規格 3.5） */
import { FIGHT, MAGIC } from './poses/action';
import { SIT, STAND } from './poses/calm';
import type { Entry } from './poses/kit';
import { DAILY, HALF, MOOD } from './poses/life';
import { DUO, GROUP } from './poses/people';
import { HURT, MOVE, SEARCH } from './poses/story';

export { CATEGORIES, type Category, castEntry, type Entry, thingsOf } from './poses/kit';

export const POSES: readonly Entry[] = [
  ...STAND,
  ...SIT,
  ...FIGHT,
  ...MAGIC,
  ...SEARCH,
  ...MOVE,
  ...HURT,
  ...MOOD,
  ...DAILY,
  ...HALF,
  ...DUO,
  ...GROUP,
];
const byId = new Map(POSES.map((p) => [p.id, p]));
export const poseOf = (id: string): Entry | undefined => byId.get(id);
