import { readAsDataUrl } from '@/core/files';
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { PICTURE_SERIF, type Picture, pictureSvg, type Shape } from '@/core/vector';
import { heroineSample } from '@/core/vector/heroineSamples';
import { fitSize, linear, text as middleText, rect } from '@/core/vector/kit';
import { scenery } from '@/core/vector/scenery';
import { playCss } from './css';
import { mountPlay, type PlayConfig } from './engine';
import { assets, type Back, type TheaterDoc, uid } from './model';
import { type Compiled, compile } from './script';
import { S } from './strings';

/** y 是字的底線（kit 的 text 是中線） */
const text: typeof middleText = (t, x, y, size, p) => middleText(t, x, y - size * 0.36, size, p);
const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const cache = new Map<string, string>();
const cached = (key: string, make: () => Picture): string => {
  let u = cache.get(key);
  if (!u) {
    u = svgUrl(pictureSvg(make()));
    if (cache.size > 80) cache.clear();
    cache.set(key, u);
  }
  return u;
};
export const scenePicture = (
  b: Pick<Back, 'scene' | 'time' | 'name'>,
  w = 1280,
  h = 720,
): Picture => ({
  width: w,
  height: h,
  items: scenery(w, h, {
    scene: b.scene,
    time: b.time,
    seed: b.name,
    mist: 40,
    layers: 4,
    light: { x: 0.68, y: 0.26 },
    clouds: 45,
    front: false,
    details: true,
  }),
});
export const compiled = (d: Pick<TheaterDoc, 'script' | 'cast' | 'crowd' | 'page'>): Compiled =>
  compile(d.script, d.cast, { crowd: d.crowd, page: d.page });

export function playConfig(
  d: TheaterDoc,
  steps: Compiled['steps'],
  src: (id: string) => string,
  start = -1,
  save = '',
): PlayConfig {
  return {
    title: d.title.trim(),
    sub: d.sub.trim(),
    credit: d.credit.trim(),
    box: d.box,
    accent: d.accent,
    ratio: d.ratio,
    speed: d.speed,
    textSize: d.textSize,
    nameColor: d.nameColor,
    dim: d.dim,
    cast: d.cast.map((c) => ({
      name: c.label.trim() || c.name,
      color: c.color,
      scale: c.scale,
      dy: c.dy,
      mirror: c.mirror,
      poses: c.poses.map((p) =>
        p.image
          ? src(p.image.id)
          : c.sample >= 0
            ? cached(`h${c.sample}`, () => heroineSample(c.sample, { weapon: 'none' }))
            : '',
      ),
    })),
    backs: Object.fromEntries(
      d.backs.map((b) => [
        b.name,
        b.image ? src(b.image.id) : cached(`${b.scene}|${b.time}|${b.name}`, () => scenePicture(b)),
      ]),
    ),
    music: Object.fromEntries(d.music.flatMap((m) => (m.sound ? [[m.name, src(m.sound.id)]] : []))),
    steps,
    start,
    save,
  };
}
/** 只把台本裡真的用到的圖與音樂放進檔案 */
export function usedIds(d: TheaterDoc, steps: Compiled['steps']): string[] {
  const poses = new Set<string>();
  const backs = new Set<string>();
  const songs = new Set<string>();
  for (const s of steps) {
    backs.add(s.back);
    songs.add(s.music);
    for (const p of s.stage) {
      const c = d.cast[p.who];
      const image = c?.poses[p.pose]?.image ?? c?.poses.find((x) => x.image)?.image;
      if (image) poses.add(image.id);
    }
  }
  return [
    ...poses,
    ...d.backs.flatMap((b) => (b.image && backs.has(b.name) ? [b.image.id] : [])),
    ...d.music.flatMap((m) => (m.sound && songs.has(m.name) ? [m.sound.id] : [])),
  ];
}
export async function buildHtml(d: TheaterDoc): Promise<InteractiveHtml> {
  const { steps } = compiled(d);
  const urls = new Map<string, string>();
  for (const id of new Set(usedIds(d, steps))) {
    const blob = await assets.get(id);
    if (blob) urls.set(id, await readAsDataUrl(blob));
  }
  return mountedHtml({
    name: S.name,
    prefix: 'lt',
    title: d.title,
    page: 'html,body{margin:0}body{box-sizing:border-box;min-height:100vh;display:grid;align-items:center;padding:12px;background:#050609}@media(max-width:700px){body{padding:0}}',
    css: playCss,
    mount: mountPlay,
    config: playConfig(d, steps, (id) => urls.get(id) ?? '', -1, `log-theater:${uid()}`),
  });
}
export const htmlFileName = (d: TheaterDoc): string => interactiveFileName(S.name, d.title);

/** 封面圖：背景＋前三個角色＋標題 */
export function coverPicture(d: TheaterDoc, images: ReadonlyMap<string, ImageBitmap>): Picture {
  const [a = 16, b = 9] = d.ratio.split(':').map(Number);
  const W = 1920;
  const H = Math.round((W * b) / a);
  const items: Shape[] = [rect(0, 0, W, H, { fill: '#07080f' })];
  const back = d.backs[0];
  const bmp = back?.image ? images.get(back.image.id) : undefined;
  if (bmp) {
    const k = Math.max(W / bmp.width, H / bmp.height);
    items.push({
      type: 'image',
      source: bmp,
      x: (W - bmp.width * k) / 2,
      y: (H - bmp.height * k) / 2,
      w: bmp.width * k,
      h: bmp.height * k,
    });
  } else if (back) items.push(...scenePicture(back, W, H).items);
  const cast = d.cast.filter((c) => !c.narrator && !c.hidden).slice(0, 4);
  const shown = cast.filter((c) => c.sample >= 0 || c.poses.some((p) => p.image));
  shown.forEach((c, i) => {
    const image = c.poses.find((p) => p.image)?.image;
    const img = image ? images.get(image.id) : undefined;
    const pic = !image && c.sample >= 0 ? heroineSample(c.sample, { weapon: 'none' }) : null;
    const src = img ?? pic;
    if (!src) return;
    const h = H * 0.9 * (c.scale / 100);
    const k = h / src.height;
    const x = (W * (i + 0.5)) / shown.length;
    items.push({
      type: 'group',
      x,
      y: H - h + (h * c.dy) / 100,
      scale: k,
      mirror: c.mirror,
      items: [
        img
          ? { type: 'image', source: img, x: -img.width / 2, y: 0, w: img.width, h: img.height }
          : { type: 'group', x: -src.width / 2, y: 0, items: pic!.items },
      ],
    });
  });
  const title = d.title.trim() || S.name;
  const size = fitSize(title, 150, W * 0.86);
  items.push(
    rect(0, H * 0.5, W, H * 0.5, {
      fill: linear(0, H * 0.5, 0, H, [0, '#05060c00'], [0.55, '#05060ccc'], [1, '#05060cf2']),
    }),
    rect(W / 2 - 70, H - 66, 140, 3, { fill: d.accent }),
    text(title, W / 2, H - 96, size, {
      family: PICTURE_SERIF,
      weight: 900,
      fill: '#ffffff',
      anchor: 'middle',
    }),
  );
  if (d.sub.trim())
    items.push(
      text(d.sub.trim(), W / 2, H - 84 - size - 34, 34, {
        fill: d.accent,
        weight: 600,
        anchor: 'middle',
      }),
    );
  return { width: W, height: H, items };
}
