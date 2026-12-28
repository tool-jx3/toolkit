/** 每一種零件有哪些可以選、叫什麼名字 */
import { CENTRE_IDS, centreName } from './art/centres';
import { CORNER_IDS, cornerName } from './art/corners';
import { FRAME_IDS, frameName } from './art/frames';
import { GROUND_IDS, groundName } from './art/grounds';
import { HEAD_IDS, headName } from './art/heads';
import { ICON_GROUPS, iconName } from './art/icons';
import { FINISHES } from './art/pen';
import { SCENE_IDS, sceneName } from './art/scenes';
import { CORNER_SPOTS, type PartKey, PLATES, SIDES } from './look';
import {
  FINISH_LABEL,
  GRADIENT_LABEL,
  PLATE_LABEL,
  SCATTER_LABEL,
  SIDE_LABEL,
  SPOT_LABEL,
  TEXTURE_LABEL,
} from './strings';
import { GRADIENTS, SCATTERS, TEXTURES } from './themes';

export interface PartOption {
  value: string;
  label: string;
}
const named = <V extends string>(ids: readonly V[], name: (v: V) => string): PartOption[] =>
  ids.map((value) => ({ value, label: name(value) }));
const from = <V extends string>(ids: readonly V[], labels: Record<V, string>) =>
  named(ids, (v) => labels[v]);

export const PART_OPTIONS: Record<PartKey, readonly PartOption[]> = {
  finish: from(FINISHES, FINISH_LABEL),
  frame: named(FRAME_IDS, frameName),
  corner: named(CORNER_IDS, cornerName),
  cornerAt: from(CORNER_SPOTS, SPOT_LABEL),
  sides: from(SIDES, SIDE_LABEL),
  icon: ICON_GROUPS.flatMap((g) => named(g.ids, iconName)),
  ground: named(GROUND_IDS, groundName),
  centre: named(CENTRE_IDS, centreName),
  head: named(HEAD_IDS, headName),
  scene: named(SCENE_IDS, sceneName),
  gradient: from(GRADIENTS, GRADIENT_LABEL),
  texture: from(TEXTURES, TEXTURE_LABEL),
  scatter: from(SCATTERS, SCATTER_LABEL),
  plate: from(PLATES, PLATE_LABEL),
};
export const partName = (key: PartKey, value: string): string =>
  PART_OPTIONS[key].find((o) => o.value === value)?.label ?? value;
