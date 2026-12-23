import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { drawPicture } from '@/core/vector';
import { lightness, polygon } from '@/core/vector/kit';
import { type Art, frontShapes, markSize, markText } from './art';
import { mountPanels, type PanelConfig } from './engine';
import { type PanelDoc, sizeOf } from './model';
import { S } from './strings';

const libs = { kit: playerKit };
function toUrl(w: number, h: number, alpha: boolean, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) return '';
  draw(g);
  if (!alpha) return c.toDataURL('image/jpeg', 0.88);
  const webp = c.toDataURL('image/webp', 0.9);
  return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png');
}
export function playConfig(d: PanelDoc, a: Art): PanelConfig {
  const { w, h } = sizeOf(d);
  const flat = d.cover === 'shade' || d.cover === 'mosaic';
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    accent: d.edge,
    w,
    h,
    front: toUrl(w, h, !!d.image, (g) =>
      drawPicture(g, { width: w, height: h, items: frontShapes(d, a.image) }),
    ),
    cover: toUrl(w, h, d.alpha, (g) => {
      if (a.cover) g.drawImage(a.cover.source, 0, 0, w, h);
      else {
        g.fillStyle = d.color;
        g.fillRect(0, 0, w, h);
      }
    }),
    fx: d.fx,
    ink: flat || lightness(d.color) < 0.6 ? '#ffffff' : '#201d1a',
    edge: d.edge,
    edgeWidth: d.alpha ? 0 : d.edgeWidth,
    panels: a.list.map((p, i) => ({
      d: polygon(p.poly),
      x: Math.round(p.at[0]),
      y: Math.round(p.at[1]),
      size: Math.round(markSize(d, p, a.list.length)),
      mark: markText(d, i),
      cond: d.slips[i]?.cond.trim() ?? '',
      note: d.slips[i]?.note.trim() ?? '',
    })),
    labels: { ...S.player },
  };
}
const GONE: Record<PanelDoc['fx'], string> = {
  fade: 'none',
  flip: 'scaleY(0)',
  fall: 'translateY(70%) rotate(24deg)',
  fly: 'scale(2.2)',
  burst: 'scale(.3) rotate(120deg)',
};
export const playCss =
  (d: Pick<PanelDoc, 'fx'>) =>
  (s: string): string =>
    [
      playerCss(s, { max: 1000 }),
      `${s} .pz-title,${s}>.pz-text{max-width:none;text-align:center}`,
      `${s} .pr-view{display:block;width:100%;max-height:78vh;margin:12px auto 0;touch-action:manipulation}`,
      `${s} .pr-lid{cursor:pointer;transition:transform .55s,opacity .55s}${s} .pr-hit{fill:#fff;opacity:0;transition:opacity .15s}${s} .pr-lid:hover .pr-hit{opacity:.14}${s} .pr-lid text{pointer-events:none;user-select:none}`,
      `${s} .pr-lid:focus-visible{outline:none}${s} .pr-lid:focus-visible .pr-hit{opacity:.3;stroke:#ffd166;stroke-width:14}`,
      `${s} .pr-open{opacity:0;transform:${GONE[d.fx]}}${s} .pr-open .pr-hit{pointer-events:all}`,
      `${s} .pr-list{max-width:36em;margin:14px auto 0;padding:0;list-style:none}${s} .pr-list li{margin:6px 0;padding:4px 12px;border-left:4px solid #808590;white-space:pre-line;overflow-wrap:anywhere}${s} .pr-list li[data-open]{border-color:var(--pz-accent)}`,
    ].join('\n');
export const buildHtml = (d: PanelDoc, a: Art): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'pr',
    title: d.title,
    css: playCss(d),
    mount: mountPanels,
    config: playConfig(d, a),
    libs,
  });
export const htmlFileName = (d: PanelDoc): string => interactiveFileName(S.name, d.title);
