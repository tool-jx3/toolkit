/** 全部的示範，用語的編號 → 示範 */
import { BASICS } from './basics';
import { EDITING } from './editing';
import { GENERATING } from './generating';
import { FINISHING, PRINTING, RIGGING } from './making';
import { SHADERS } from './shaders';
import { DEFORMING, SCULPTING } from './shaping';
import { LIGHTING, SURFACES } from './surface';
import type { Demo, Demos } from './types';

export const DEMOS: Demos = {
  ...BASICS,
  ...EDITING,
  ...GENERATING,
  ...DEFORMING,
  ...SCULPTING,
  ...SURFACES,
  ...LIGHTING,
  ...SHADERS,
  ...RIGGING,
  ...FINISHING,
  ...PRINTING,
};
export type { Demo };
