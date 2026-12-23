/** 演出風格「星線連字」：星光走過的地方亮出字，用細線連成星座；字的大小差很多，色影跟著鏡頭錯開 */
import type { LyricStyle } from '../../types';
import { drawStarline } from './draw';
import { planStarline, type StarPlan } from './plan';
import {
  normalizeStarline,
  STARLINE_CONTROLS,
  type StarlineSettings,
  starlineDefaults,
} from './settings';
import { STARLINE_TEXT } from './strings';

export const starlineStyle: LyricStyle<StarlineSettings, StarPlan> = {
  id: 'starline',
  name: STARLINE_TEXT.name,
  description: STARLINE_TEXT.description,
  defaults: starlineDefaults,
  normalize: normalizeStarline,
  controls: STARLINE_CONTROLS,
  fonts: (s) => [s.font],
  plan: planStarline,
  draw: drawStarline,
  visibleAt: (plan, key, t) => {
    const l = plan.byKey.get(key);
    return !!l && t >= l.start && t < l.end;
  },
  settledAt: (plan) => plan.lines.at(-1)?.nodes.at(-1)?.at ?? 0,
};
