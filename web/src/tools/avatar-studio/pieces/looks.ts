/** 載入的頭髮、衣服怎麼上色：用檔案裡的貼圖；要換色時把貼圖照明暗重新染過。 */
import { CanvasTexture, NoColorSpace, type Texture } from 'three';
import { luma, rgb } from '../color';
import type { Paint } from '../toon';

export interface Look {
  map: Texture | null;
  /** 和貼圖乘在一起 */
  color: string;
  /** 平均的顏色 */
  mean: string;
  /** 半透明（紗） */
  see: boolean;
  /** 貼圖透明的地方切掉 */
  cut: boolean;
  hair: boolean;
}
const dyed = new Map<string, Texture>();
/** 照明暗換成另一個顏色：平均的亮度變成選的那個顏色，亮的更亮、暗的更暗 */
function dye(look: Look, to: string): Texture | null {
  const { map } = look;
  if (!map) return null;
  const key = `${map.userData.key as string}>${to}`;
  const hit = dyed.get(key);
  if (hit) return hit;
  const from = map.image as HTMLCanvasElement;
  const c = document.createElement('canvas');
  c.width = from.width;
  c.height = from.height;
  const g = c.getContext('2d');
  if (!g) return map;
  g.drawImage(from, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height);
  const { data } = im;
  const base = rgb(look.color);
  const mid = Math.max(0.04, luma(rgb(look.mean)));
  const want = rgb(to);
  /* 每一種亮度先算好 */
  const table = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const k = i / 255 / mid;
    for (let j = 0; j < 3; j++) {
      const v = want[j] as number;
      table[i * 3 + j] = 255 * (k <= 1 ? v * k ** 0.8 : v + (1 - v) * (1 - Math.exp(1 - k)) * 0.8);
    }
  }
  for (let i = 0; i < data.length; i += 4) {
    const l = Math.round(
      luma([
        (data[i] as number) * (base[0] as number),
        (data[i + 1] as number) * (base[1] as number),
        (data[i + 2] as number) * (base[2] as number),
      ]),
    );
    data[i] = table[l * 3] as number;
    data[i + 1] = table[l * 3 + 1] as number;
    data[i + 2] = table[l * 3 + 2] as number;
  }
  g.putImageData(im, 0, 0);
  const t = new CanvasTexture(c);
  t.colorSpace = NoColorSpace;
  t.wrapS = map.wrapS;
  t.wrapT = map.wrapT;
  t.anisotropy = map.anisotropy;
  t.userData.key = key;
  /* 拖色盤時會一直換：只留最近的幾張 */
  if (dyed.size > 24) {
    for (const old of dyed.values()) old.dispose();
    dyed.clear();
  }
  dyed.set(key, t);
  return t;
}
/** to＝要染成的顏色；'' ＝檔案原本的 */
export function paintOf(look: Look, to: string): Paint {
  const map = to ? dye(look, to) : look.map;
  return {
    color: to ? (map ? '#ffffff' : to) : look.color,
    ink: to || look.mean,
    stuff: look.hair ? 'hair' : 'cloth',
    double: true,
    ...(map ? { map } : {}),
    ...(look.cut ? (look.see ? { see: true } : { cut: true }) : {}),
    ...(look.hair ? { gloss: map ? 0.18 : 0.5 } : {}),
  };
}
