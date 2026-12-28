/** 寫實人體的資料與圖：用到了才下載（本站自己的檔案，MakeHuman 的 CC0 資料）。 */
import {
  CanvasTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  type Texture,
} from 'three';
import { create } from 'zustand';
import { rgb } from '../color';
import binUrl from './data/body.bin?url';
import { ancestry, type RealSizes } from './sizes';

const FILES = import.meta.glob<string>('./data/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
});
/** none＝還沒下載、busy＝下載中、ready＝可以用、failed＝下載不了 */
export type RealState = 'none' | 'busy' | 'ready' | 'failed';
interface Store {
  state: RealState;
  /** 又多讀好幾張圖：畫面要重畫 */
  pictures: number;
}
export const useReal = create<Store>(() => ({ state: 'none', pictures: 0 }));
let bytes: Uint8Array | null = null;
export const realBytes = (): Uint8Array | null => bytes;
export async function openReal(): Promise<void> {
  if (['busy', 'ready'].includes(useReal.getState().state)) return;
  useReal.setState({ state: 'busy' });
  try {
    const r = await fetch(binUrl);
    if (!r.ok) throw new Error(String(r.status));
    bytes = new Uint8Array(await r.arrayBuffer());
    useReal.setState({ state: 'ready' });
  } catch {
    useReal.setState({ state: 'failed' });
  }
}

/* ---------- 圖 ---------- */
const images = new Map<string, ImageBitmap | 'busy' | 'failed'>();
/** 讀好了就回傳；還沒讀就開始讀，讀好會通知畫面 */
function picture(name: string): ImageBitmap | null {
  const hit = images.get(name);
  if (hit && typeof hit !== 'string') return hit;
  if (!hit) {
    images.set(name, 'busy');
    const url = FILES[`./data/${name}.webp`];
    void (url ? fetch(url) : Promise.reject())
      .then((r) => r.blob())
      .then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
      .then(
        (i) => images.set(name, i),
        () => images.set(name, 'failed'),
      )
      .then(() => useReal.setState((s) => ({ pictures: s.pictures + 1 })));
  }
  return null;
}
const textures = new Map<string, Texture>();
function keep(key: string, make: () => HTMLCanvasElement, clear = false, most = 14): Texture {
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
  if (textures.size > most) {
    const [old, gone] = textures.entries().next().value as [string, Texture];
    textures.delete(old);
    gone.dispose();
  }
  return t;
}
const board = (n: number) => {
  const c = document.createElement('canvas');
  c.width = n;
  c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return [c, g] as const;
};

/** 每張皮膚平均的顏色（scripts/avatar-real/pictures.mjs 印出來的） */
const AVERAGE: Record<string, readonly [number, number, number]> = {
  'asian-female': [210, 164, 127],
  'asian-male': [187, 138, 112],
  'caucasian-female': [207, 163, 132],
  'caucasian-male': [212, 154, 123],
  'african-female': [105, 61, 43],
  'african-male': [93, 59, 42],
  'old-female': [215, 178, 155],
  'old-male': [228, 181, 146],
};
/** 照性別、年紀、長相混哪幾張皮膚；份量取 5% 一格，拖滑桿時不用每一步都重畫 */
export function skinMix(s: RealSizes): [string, number][] {
  const old = Math.min(1, Math.max(0, (s.age - 38) / 34));
  const race = ancestry(s);
  const out: [string, number][] = [];
  for (const [sex, k] of [
    ['female', 1 - s.gender / 100],
    ['male', s.gender / 100],
  ] as const) {
    for (const [r, v] of Object.entries(race)) out.push([`${r}-${sex}`, k * v * (1 - old * 0.8)]);
    out.push([`old-${sex}`, k * old * 0.8]);
  }
  const step = out.map(([n, v]) => [n, Math.round(v * 20) / 20] as [string, number]);
  return step.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
}
/** 混好以後平均的膚色 */
export function skinColour(s: RealSizes): readonly [number, number, number] {
  const mix = skinMix(s);
  const sum = mix.reduce((a, [, v]) => a + v, 0) || 1;
  const young = mix.filter(([n]) => !n.startsWith('old'));
  const base = young.length ? young : mix;
  const all = base.reduce((a, [, v]) => a + v, 0) || sum;
  return [0, 1, 2].map((k) =>
    base.reduce((a, [n, v]) => a + ((AVERAGE[n]?.[k] ?? 200) * v) / all, 0),
  ) as [number, number, number];
}
/** 圖是在平的光下畫的，這裡的光比較暗，提亮一點 */
const lit = (c: readonly number[]) => c.map((v) => 255 * (v / 255) ** 0.84);
const hexOf = (c: readonly number[]) =>
  `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
export const skinHex = (s: RealSizes): string => hexOf(lit(skinColour(s)));
/** 皮膚的圖；want 是選的膚色（空的＝照長相）。圖還沒讀好是 null */
export function skinTexture(s: RealSizes, want: string): Texture | null {
  const mix = skinMix(s);
  const list = mix.map(([n, v]) => [n, v, picture(`skin-${n}`)] as const);
  if (list.some(([, , i]) => !i)) return null;
  const key = `real-skin,${mix.map((v) => v.join(':')).join()},${want}`;
  return keep(key, () => {
    const [c, g] = board(2048);
    const aim = want ? rgb(want).map((v) => v * 255) : lit(skinColour(s));
    let sum = 0;
    for (const [, v, image] of list) {
      sum += v;
      g.globalAlpha = v / sum;
      g.drawImage(image as ImageBitmap, 0, 0, 2048, 2048);
    }
    g.globalAlpha = 1;
    /* 混出來的平均 → 要的膚色 */
    const now = [0, 1, 2].map(
      (k) => mix.reduce((a, [n, v]) => a + (AVERAGE[n]?.[k] ?? 200) * v, 0) / sum,
    );
    const by = aim.map((v, k) => v / Math.max(1, now[k] as number));
    if (by.some((v) => Math.abs(v - 1) > 0.02)) {
      const d = g.getImageData(0, 0, 2048, 2048);
      /* 亮的地方不會爆掉：照比例靠近白色 */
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
    return c;
  });
}
/** 眉毛、睫毛：白色，濃淡在透明度裡 */
export function hairCard(name: string): Texture | null {
  const image = picture(name);
  if (!image) return null;
  return keep(
    `real-${name}`,
    () => {
      const [c, g] = board(image.width);
      g.drawImage(image, 0, 0);
      return c;
    },
    true,
  );
}
/** 眼白：邊緣暗一點、眼角偏紅 */
export const whiteTexture = (): Texture =>
  keep('real-white', () => {
    const [c, g] = board(256);
    const r = g.createRadialGradient(128, 128, 30, 128, 128, 128);
    r.addColorStop(0, '#f4f1ee');
    r.addColorStop(0.45, '#ece6e2');
    r.addColorStop(0.75, '#dcc6bf');
    r.addColorStop(1, '#c79a90');
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    return c;
  });
/** 虹膜：一絲一絲的紋路、深色的外圈、瞳孔與窗戶的反光 */
export const irisReal = (top: string, low: string, pupil: number, shine: boolean): Texture =>
  keep(`real-iris,${top},${low},${pupil.toFixed(1)},${shine}`, () => {
    const N = 256;
    const [c, g] = board(N);
    const d = g.createImageData(N, N);
    const [a, b] = [rgb(top), rgb(low)];
    let seed = 11;
    const noise = Array.from({ length: 180 }, () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    });
    const hole = 0.36 * pupil;
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const [u, v] = [(x + 0.5) / N - 0.5, 0.5 - (y + 0.5) / N];
        const r = Math.hypot(u, v) * 2;
        const w = ((Math.atan2(v, u) / (Math.PI * 2) + 1) % 1) * 180;
        const i = Math.floor(w);
        const t = w - i;
        const n = (noise[i % 180] as number) * (1 - t) + (noise[(i + 1) % 180] as number) * t;
        const down = Math.min(1, Math.max(0, 0.5 - v * 1.4));
        const near = Math.min(1, Math.max(0, (r - hole) / Math.max(0.05, 0.86 - hole)));
        const bright = (0.62 + n * 0.5) * (1.12 - near * 0.42) * (0.82 + down * 0.32);
        const ring = 1 - 0.72 * Math.min(1, Math.max(0, (r - 0.8) / 0.16));
        const dark = Math.min(1, Math.max(0, (r - hole) / 0.05));
        const o = (y * N + x) * 4;
        for (let k = 0; k < 3; k++) {
          const base = (a[k] as number) + ((b[k] as number) - (a[k] as number)) * down;
          d.data[o + k] = 255 * Math.min(1, base * bright * ring) * dark + 10 * (1 - dark);
        }
        d.data[o + 3] = 255;
      }
    g.putImageData(d, 0, 0);
    /* 上眼皮的影子 */
    const s = g.createLinearGradient(0, 0, 0, N * 0.55);
    s.addColorStop(0, 'rgba(10,6,10,0.6)');
    s.addColorStop(1, 'rgba(10,6,10,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, N, N);
    if (shine) {
      g.fillStyle = 'rgba(255,255,255,0.92)';
      g.beginPath();
      g.ellipse(N * 0.38, N * 0.34, N * 0.055, N * 0.075, 0.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath();
      g.ellipse(N * 0.62, N * 0.66, N * 0.04, N * 0.03, 0, 0, Math.PI * 2);
      g.fill();
    }
    return c;
  });
