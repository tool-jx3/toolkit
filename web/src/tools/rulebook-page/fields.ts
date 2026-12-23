import { createDocFields } from '@/ui/docFields';
import { type Entry, type Look, makeEntry, type RuleDoc, tool } from './model';
import type { TableLook } from './parts';

export const F = createDocFields(tool);
export const opts = <V extends string>(m: Readonly<Record<V, string>>) =>
  (Object.keys(m) as V[]).map((value) => ({ value, label: m[value] }));

/** 一個職業的欄位 */
export const onEntry =
  (id: string) =>
  <K extends keyof Entry>(k: K) => ({
    get: (d: RuleDoc): Entry[K] => (d.entries.find((e) => e.id === id) ?? EMPTY)[k],
    set: (d: RuleDoc, v: Entry[K]): void => {
      const e = d.entries.find((x) => x.id === id);
      if (e) e[k] = v;
    },
  });
const EMPTY = makeEntry({ name: '' });
export const onLook = <K extends keyof Look>(k: K) => ({
  get: (d: RuleDoc): Look[K] => d.look[k],
  set: (d: RuleDoc, v: Look[K]): void => {
    d.look[k] = v;
  },
});
export const onTable = <K extends keyof TableLook>(k: K) => ({
  get: (d: RuleDoc): TableLook[K] => d.look.table[k],
  set: (d: RuleDoc, v: TableLook[K]): void => {
    d.look.table[k] = v;
  },
});
export const onWord = <K extends keyof RuleDoc['words']>(k: K) => ({
  get: (d: RuleDoc): string => d.words[k],
  set: (d: RuleDoc, v: string): void => {
    d.words[k] = v;
  },
});
