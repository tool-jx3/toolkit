/** VRoid 素體與 Siroino 素體的資料與圖：用到了才下載（本站自己的檔案，原作都是 CC0）。 */
import type { Texture } from 'three';
import { create } from 'zustand';
import { rgb } from '../color';
import { board, keep, pictures, recolour } from '../pictures';
import { type IrisKind, paintIris } from '../textures';
import femaleUrl from './data/female.bin?url';
import maleUrl from './data/male.bin?url';
import siroinoUrl from './data/siroino.bin?url';
import type { Sex } from './sizes';

const FILES = import.meta.glob<string>('./data/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
});
const BIN: Readonly<Record<Sex, string>> = {
  female: femaleUrl,
  male: maleUrl,
  siroino: siroinoUrl,
};
/** 圖：Siroino 素體的頭是 VRoid 女性的，只有皮膚是自己的 */
const fileOf = (sex: Sex, name: string) =>
  `${sex === 'siroino' && name !== 'skin' ? 'female' : sex}-${name}`;
/** none＝還沒下載、busy＝下載中、ready＝可以用、failed＝下載不了 */
export type VroidState = 'none' | 'busy' | 'ready' | 'failed';
interface Store extends Record<Sex, VroidState> {
  /** 又多讀好幾張圖：畫面要重畫 */
  pictures: number;
}
export const useVroid = create<Store>(() => ({
  female: 'none',
  male: 'none',
  siroino: 'none',
  pictures: 0,
}));
const bytes = new Map<Sex, Uint8Array>();
export const vroidBytes = (sex: Sex): Uint8Array | null => bytes.get(sex) ?? null;
export async function openVroid(sex: Sex): Promise<void> {
  if (['busy', 'ready'].includes(useVroid.getState()[sex])) return;
  useVroid.setState({ [sex]: 'busy' });
  try {
    const r = await fetch(BIN[sex]);
    if (!r.ok) throw new Error(String(r.status));
    bytes.set(sex, new Uint8Array(await r.arrayBuffer()));
    useVroid.setState({ [sex]: 'ready' });
  } catch {
    useVroid.setState({ [sex]: 'failed' });
  }
}

/* ---------- 圖 ---------- */
const picture = pictures(FILES, () => useVroid.setState((s) => ({ pictures: s.pictures + 1 })));
/** 原本的膚色、睫毛與眉毛的顏色 */
const GIRL = { skin: '#f4cbb3', lash: '#712929', brow: '#2d3673' } as const;
export const VROID_HUE = {
  female: GIRL,
  siroino: GIRL,
  male: { skin: '#f4d3b8', lash: '#5e4645', brow: '#5e4645' },
} as const satisfies Record<Sex, { skin: string; lash: string; brow: string }>;

/** 皮膚、臉、嘴巴裡面；want 是選的膚色（空的＝原本的）。圖還沒讀好是 null */
export function vroidSkin(sex: Sex, name: 'skin' | 'face', want: string): Texture | null {
  const image = picture(fileOf(sex, name));
  if (!image) return null;
  return keep(`vroid-${fileOf(sex, name)},${want}`, () => {
    const n = image.width;
    const [c, g] = board(n);
    g.drawImage(image, 0, 0);
    if (want) {
      const now = rgb(VROID_HUE[sex].skin);
      recolour(
        g,
        n,
        rgb(want).map((v, k) => v / (now[k] as number)),
      );
    }
    return c;
  });
}
/** 照原本的圖（嘴巴、眼白、虹膜、亮點、睫毛、眉毛） */
export function vroidPicture(sex: Sex, name: string, clear: boolean): Texture | null {
  const image = picture(fileOf(sex, name));
  if (!image) return null;
  return keep(
    `vroid-${fileOf(sex, name)}`,
    () => {
      const [c, g] = board(image.width, image.height);
      g.drawImage(image, 0, 0);
      return c;
    },
    clear,
  );
}
/** 虹膜在圖上的位置（1024×512）：左、上、右、下；前面是右眼、後面是左眼 */
const BOX: Readonly<
  Record<Exclude<Sex, 'siroino'>, readonly (readonly [number, number, number, number])[]>
> = {
  female: [
    [138, 124, 374, 389],
    [650, 124, 886, 389],
  ],
  male: [
    [132, 123, 369, 389],
    [655, 123, 892, 389],
  ],
};
/** 自己選的瞳孔與顏色，畫在素體的眼睛那兩格 */
export const vroidIris = (
  sex: Sex,
  kind: IrisKind,
  right: readonly [string, string],
  left: readonly [string, string],
  pupil: number,
): Texture =>
  keep(
    `vroid-iris,${[sex, kind, ...right, ...left, pupil.toFixed(2)].join()}`,
    () => {
      const [c, g] = board(1024, 512);
      BOX[sex === 'siroino' ? 'female' : sex].forEach(([x0, y0, x1, y1], i) => {
        const [one, pen] = board(256);
        paintIris(pen, 256, kind, ...(i ? left : right), null, pupil);
        g.drawImage(one, x0, y0, x1 - x0, y1 - y0);
      });
      return c;
    },
    true,
  );
