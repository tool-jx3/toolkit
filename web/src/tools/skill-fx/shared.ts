import { createDocFields } from '@/ui/docFields';
import { tool } from './model';

export const F = createDocFields(tool);
/** 正在調整的那一層 */
export interface Focus {
  id: number;
  set: (id: number) => void;
}
export const TABS = ['pick', 'layers', 'view', 'try', 'sound', 'output'] as const;
export type Tab = (typeof TABS)[number];
