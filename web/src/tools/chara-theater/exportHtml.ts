import { readAsDataUrl } from '@/core/files';
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { pictureSvg } from '@/core/vector';
import type { EmblemId } from '@/core/vector/emblems';
import { backPicture, emblemSvg, samplePicture } from './art';
import { theaterCss } from './css';
import { mountTheater, type TheaterConfig } from './engine';
import { assets, factsOf, imagesOf, soundsOf, statsOf, type TheaterDoc } from './model';
import { S } from './strings';

const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const samples = new Map<number, string>();
const sampleUrl = (n: number): string => {
  let u = samples.get(n);
  if (!u) {
    u = svgUrl(pictureSvg(samplePicture(n)));
    samples.set(n, u);
  }
  return u;
};
/** 內容 → 畫面要的東西；src 把素材的 id 換成網址（試玩用物件網址、匯出用 data URL） */
export function playConfig(
  d: TheaterDoc,
  src: (id: string) => string,
  start = -1,
  panel = '',
): TheaterConfig {
  const icon = (id: EmblemId) => emblemSvg(id);
  const back = backPicture(d, 1280, 720);
  return {
    title: d.title.trim(),
    sub: d.sub.trim(),
    theme: d.theme,
    back: back
      ? svgUrl(pictureSvg(back))
      : d.back === 'image' && d.backImage
        ? src(d.backImage.id)
        : '',
    dim: d.dim,
    statMax: d.statMax,
    love: d.love,
    loveName: d.loveName,
    bgm: d.bgm ? src(d.bgm.id) : '',
    start,
    panel,
    charas: d.charas.map((c) => ({
      name: c.name.trim() || '？？？',
      latin: c.latin.trim(),
      title: c.title.trim(),
      voice: c.voice.trim(),
      stars: c.stars,
      color: c.color,
      mark: icon(c.mark),
      quote: c.quote.trim(),
      scale: c.scale,
      dx: c.dx,
      dy: c.dy,
      mirror: c.mirror,
      poses: c.poses.map((p, i) => ({
        name: p.name,
        note: p.note.trim(),
        face: p.image ? c.face : 21,
        src: (p.image && src(p.image.id)) || sampleUrl(c.sample + i * 3),
      })),
      facts: factsOf(c),
      stats: statsOf(c),
      skills: c.skills.map((s) => ({
        name: s.name,
        kind: s.kind,
        text: s.text,
        icon: icon(s.icon),
      })),
      stories: c.stories.map(({ title, text, need }) => ({ title, text, need })),
      lines: c.lines.map(({ title, text, need, sound }) => ({
        title,
        text,
        need,
        sound: sound ? src(sound.id) : '',
      })),
    })),
  };
}
export async function buildHtml(d: TheaterDoc): Promise<InteractiveHtml> {
  const ids = [...new Set([...imagesOf(d), ...soundsOf(d)])].filter((x): x is string => !!x);
  const urls = new Map<string, string>();
  for (const id of ids) {
    const blob = await assets.get(id);
    if (blob) urls.set(id, await readAsDataUrl(blob));
  }
  return mountedHtml({
    name: S.name,
    prefix: 'ct',
    title: d.title,
    page: 'html,body{margin:0}body{box-sizing:border-box;min-height:100vh;display:grid;align-items:center;padding:12px;background:#08090f}',
    css: theaterCss,
    mount: mountTheater,
    config: playConfig(d, (id) => urls.get(id) ?? ''),
  });
}
export const htmlFileName = (d: TheaterDoc): string => interactiveFileName(S.name, d.title);
