/** 內附人體（寫實人體、VRoid 素體）的圖：用到了才下載、換顏色、做成貼圖。 */
import {
  CanvasTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  type Texture,
} from 'three';

/** 讀圖：讀好了就回傳；還沒讀就開始讀，讀好會叫 done */
export function pictures(
  files: Readonly<Record<string, string>>,
  done: () => void,
): (name: string) => ImageBitmap | null {
  const images = new Map<string, ImageBitmap | 'busy' | 'failed'>();
  return (name) => {
    const hit = images.get(name);
    if (hit && typeof hit !== 'string') return hit;
    if (!hit) {
      images.set(name, 'busy');
      const url = files[`./data/${name}.webp`];
      void (url ? fetch(url) : Promise.reject())
        .then((r) => r.blob())
        .then((b) =>
          createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }),
        )
        .then(
          (i) => images.set(name, i),
          () => images.set(name, 'failed'),
        )
        .then(done);
    }
    return null;
  };
}
const textures = new Map<string, Texture>();
/** 同一個 key 只做一次；太多時丟掉最早做的 */
export function keep(key: string, make: () => HTMLCanvasElement, clear = false): Texture {
  const hit = textures.get(key);
  if (hit) return hit;
  const t = new CanvasTexture(make());
  t.colorSpace = NoColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.userData.clear = clear;
  t.userData.key = key;
  textures.set(key, t);
  if (textures.size > 20) {
    const [old, gone] = textures.entries().next().value as [string, Texture];
    textures.delete(old);
    gone.dispose();
  }
  return t;
}
export const board = (w: number, h = w) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return [c, g] as const;
};
/** 紅綠藍各乘多少；亮的地方不會爆掉：照比例靠近白色 */
export function recolour(g: CanvasRenderingContext2D, n: number, by: readonly number[]): void {
  const d = g.getImageData(0, 0, n, n);
  const table = by.map((k) =>
    Uint8ClampedArray.from({ length: 256 }, (_, v) => {
      const x = v / 255;
      return 255 * (k <= 1 ? x * k : 1 - (1 - x) ** k);
    }),
  );
  for (let i = 0; i < d.data.length; i += 4)
    for (let k = 0; k < 3; k++)
      d.data[i + k] = (table[k] as Uint8ClampedArray)[d.data[i + k] as number] as number;
  g.putImageData(d, 0, 0);
}
