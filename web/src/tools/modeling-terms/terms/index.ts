import { EDIT } from './edit';
import { FIRST } from './first';
import { LIGHT, SHADER, SURFACE } from './look';
import { OPTIMIZE, PRINT, RIG } from './make';
import { DEFORM, GENERATE, SCULPT } from './shape';
import type { Term } from './types';

export const TERMS: readonly Term[] = [
  ...FIRST,
  ...EDIT,
  ...GENERATE,
  ...DEFORM,
  ...SCULPT,
  ...SURFACE,
  ...LIGHT,
  ...SHADER,
  ...RIG,
  ...OPTIMIZE,
  ...PRINT,
];
const BY_ID = new Map(TERMS.map((t) => [t.id, t]));
export const termOf = (id: string): Term | undefined => BY_ID.get(id);
export * from './types';
