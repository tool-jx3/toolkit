import { CLASSIC } from './classic';
import { FANTASY } from './fantasy';
import { HANDMADE } from './handmade';
import { MODERN } from './modern';
import { RETRO } from './retro';
import { SUBCULTURE } from './subculture';
import type { PosterStyle } from './types';

export type { PosterStyle } from './types';
export const POSTER_STYLES: readonly PosterStyle[] = [
  ...MODERN,
  ...RETRO,
  ...CLASSIC,
  ...FANTASY,
  ...SUBCULTURE,
  ...HANDMADE,
];
