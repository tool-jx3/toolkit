/** 把設定畫成一張海報（純資料；處理圖片要有 canvas） */
import type { Picture } from '@/core/vector';
import { type Bitmap, createRandom } from '@/core/vector/kit';
import { W, type Words } from './kit';
import type { PosterDoc } from './model';
import { POSTER_STYLES, type PosterStyle } from './styles';
import { treat } from './treat';

export const SIZES = [
  { value: 'poster', label: '海報', h: 1528 },
  { value: 'post', label: '貼文', h: 1350 },
  { value: 'story', label: '限時動態', h: 1920 },
] as const;

export const styleOf = (id: string): PosterStyle =>
  POSTER_STYLES.find((s) => s.id === id) ?? POSTER_STYLES[0]!;
export const wordsOf = (d: PosterDoc): Words => ({
  title: d.title.trim() || '未命名的故事',
  english: d.english.trim(),
  tagline: d.tagline.trim(),
  info: d.info
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 5),
  credit: d.credit.trim(),
});
/** 圖上會出現的字（載字型用） */
export const charsOf = (d: PosterDoc): string => {
  const w = wordsOf(d);
  const all = [w.title, w.english, w.tagline, ...w.info, w.credit].join('');
  return `${all}${all.toUpperCase()}0123456789NO.SYS//ONLINE↑→●—・／◆NOTE.TXT`;
};

/* 同一張圖、同一組顏色只處理一次：改文字時不用重算 */
const cooked = new WeakMap<object, Map<string, Bitmap>>();
function cook(image: Bitmap, style: PosterStyle, colors: readonly string[]): Bitmap {
  if (style.treat === 'plain') return image;
  const [dark, light, mid] = style.ink;
  const ink = [colors[dark]!, colors[light]!, mid === undefined ? undefined : colors[mid]] as const;
  const key = `${style.treat}/${ink.join('/')}`;
  let done = cooked.get(image.source);
  if (!done) {
    done = new Map();
    cooked.set(image.source, done);
  }
  const hit = done.get(key);
  if (hit) return hit;
  const made = treat(image, style.treat, ink);
  if (done.size > 3) done.clear();
  done.set(key, made);
  return made;
}

export function posterPicture(
  d: PosterDoc,
  h: number,
  image: Bitmap | null,
  style = styleOf(d.style),
): Picture {
  return {
    width: W,
    height: h,
    items: style.draw({
      w: W,
      h,
      c: d.colors,
      words: wordsOf(d),
      emblem: d.emblem,
      image: image && cook(image, style, d.colors),
      focus: { x: d.focusX, y: d.focusY, zoom: d.zoom / 100 },
      r: createRandom(`${style.id}${d.seed}`),
      seed: d.seed,
    }),
  };
}
