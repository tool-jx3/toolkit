/** 貼圖：從素材庫讀出來、縮到裝置放得下的大小、把刺青與妝疊上去（規格 3.4） */
import { CanvasTexture, type Texture } from 'three';
import type { Picture } from './daz/surface';

export interface TextureShelf {
  get(p: Picture, color: boolean): Promise<Texture | null>;
  /** 讀不到、看不懂的 */
  readonly missing: ReadonlySet<string>;
  /** 還在讀的有幾張 */
  readonly left: number;
  dispose(): void;
}
const MIX = { normal: 'source-over', multiply: 'multiply', add: 'lighter' } as const;
const picture = async (bytes: Uint8Array<ArrayBuffer>, url: string): Promise<ImageBitmap> => {
  const ext = url.slice(url.lastIndexOf('.') + 1).toLowerCase();
  const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  return createImageBitmap(new Blob([bytes], { type }));
};
export function createTextures(
  read: (url: string) => Promise<Uint8Array<ArrayBuffer> | null>,
  /** 顏色貼圖最長的一邊；凹凸這類的用一半 */
  size: number,
  onChange: () => void,
): TextureShelf {
  const known = new Map<string, Promise<CanvasTexture | null>>();
  const missing = new Set<string>();
  let left = 0;
  let dead = false;
  /* 一次最多解三張：同時解十幾張 4K 的圖，手機會沒有記憶體 */
  const line: (() => void)[] = [];
  let busy = 0;
  const turn = async <T>(run: () => Promise<T>): Promise<T> => {
    if (busy >= 3) await new Promise<void>((ok) => line.push(ok));
    busy++;
    try {
      return await run();
    } finally {
      busy--;
      line.shift()?.();
    }
  };
  const open = async (url: string): Promise<ImageBitmap | null> => {
    const bytes = await read(url);
    if (!bytes) {
      missing.add(url.replace(/^\//, ''));
      return null;
    }
    try {
      return await picture(bytes, url);
    } catch {
      missing.add(url.replace(/^\//, ''));
      return null;
    }
  };
  const make = async (p: Picture, color: boolean): Promise<CanvasTexture | null> => {
    const base = await open(p.url);
    if (!base || dead) return null;
    const max = color ? size : size / 2;
    const k = Math.min(1, max / Math.max(base.width, base.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(base.width * k));
    canvas.height = Math.max(1, Math.round(base.height * k));
    const g = canvas.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(base, 0, 0, canvas.width, canvas.height);
    base.close();
    for (const o of p.over) {
      if (o.alpha <= 0) continue;
      const top = await open(o.url);
      if (!top) continue;
      g.globalAlpha = o.alpha;
      g.globalCompositeOperation = MIX[o.blend];
      g.drawImage(top, 0, 0, canvas.width, canvas.height);
      top.close();
    }
    const t = new CanvasTexture(canvas);
    t.anisotropy = 8;
    return t;
  };
  return {
    missing,
    get left() {
      return left;
    },
    get(p, color) {
      const key = `${color ? 'c' : 'd'}${JSON.stringify(p)}`.toLowerCase();
      let t = known.get(key);
      if (!t) {
        left++;
        t = turn(() => make(p, color)).finally(() => {
          left--;
          onChange();
        });
        known.set(key, t);
      }
      return t;
    },
    dispose() {
      dead = true;
      for (const t of known.values()) void t.then((x) => x?.dispose());
      known.clear();
    },
  };
}
