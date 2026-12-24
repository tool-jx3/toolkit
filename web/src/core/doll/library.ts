/** 全部的姿勢（規格 3.5） */
import { FIGHT, MAGIC } from './poses/action';
import { SIT, STAND } from './poses/calm';
import { CATEGORIES, type Entry } from './poses/kit';
import { DAILY, HALF, MOOD } from './poses/life';
import { PAIRS } from './poses/pairs';
import { DUO, GROUP } from './poses/people';
import { LIE, MORE, SPORT } from './poses/rest';
import { DANCE, FASHION, HERO } from './poses/stage';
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
  ...LIE,
  ...SPORT,
  ...DANCE,
  ...HERO,
  ...FASHION,
  ...MORE,
  ...PAIRS,
].sort((a, b) => CATEGORIES.indexOf(a.cat) - CATEGORIES.indexOf(b.cat));
const byId = new Map(POSES.map((p) => [p.id, p]));
export const poseOf = (id: string): Entry | undefined => byId.get(id);
