import type { MoveId, MoveMaker } from '../types';
import { beam } from './beam';
import { bolt } from './bolt';
import { claw } from './claw';
import { decoy } from './decoy';
import { dig } from './dig';
import { drain } from './drain';
import { ghost } from './ghost';
import { mind } from './mind';
import { poison } from './poison';
import { status } from './status';
import { steel } from './steel';
import { sunburst } from './sunburst';
import { tide } from './tide';
import { ward } from './ward';

/** 招式的畫法。每一個都自給自足（只用參數給的畫布），玩家的 HTML 只放用到的那一個 */
export const MAKERS: Record<MoveId, MoveMaker> = {
  beam,
  bolt,
  decoy,
  sunburst,
  ward,
  status,
  tide,
  ghost,
  poison,
  steel,
  mind,
  drain,
  dig,
  claw,
};
