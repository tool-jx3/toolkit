/** 內建的整頂髮型、整套服裝：VRoid 的 CC0 範例角色（scripts/avatar-vroid/looks.mjs 整理的）。用到了才下載。 */
import { gunzipSync } from 'fflate';

export type Use = 'hair' | 'wear';
export interface Look {
  id: string;
  use: Use;
  name: string;
}
const FILES = import.meta.glob<string>('./looks/*.bin', {
  query: '?url',
  import: 'default',
  eager: true,
});
const NAMES = {
  d: ['銀白短髮', '黑色長大衣'],
  e: ['棕色短髮', '圍裙洋裝'],
  f: ['藍白短髮', '藍光機能服'],
  g: ['淡金側馬尾', '禮服洋裝'],
  female: ['貓耳雙馬尾', '白色洋裝'],
  male: ['黑色短髮', '帽T與長褲'],
} as const satisfies Record<string, readonly [string, string]>;
export const LOOKS: readonly Look[] = Object.entries(NAMES).flatMap(([who, [hair, wear]]) => [
  { id: `vroid-${who}-hair`, use: 'hair' as const, name: hair },
  { id: `vroid-${who}-wear`, use: 'wear' as const, name: wear },
]);
export const lookOf = (id: string): Look | undefined => LOOKS.find((l) => l.id === id);
export async function lookBytes(id: string): Promise<Uint8Array> {
  const url = FILES[`./looks/${id.replace('vroid-', '')}.bin`];
  const r = url ? await fetch(url) : null;
  if (!r?.ok) throw new Error('missing');
  return gunzipSync(new Uint8Array(await r.arrayBuffer()));
}
