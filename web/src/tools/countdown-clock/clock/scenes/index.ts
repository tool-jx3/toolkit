import type { Painter } from '../kit';
import type { SceneId } from '../spec';
import { peak, sea, shrine } from './dawn';
import { candle, circle, eye, gears, plain } from './mystic';
import { city, cracker, lantern, tree } from './party';

export const PAINTERS: Record<SceneId, Painter> = {
  sea,
  peak,
  city,
  shrine,
  lantern,
  cracker,
  tree,
  circle,
  gears,
  eye,
  candle,
  plain,
};
