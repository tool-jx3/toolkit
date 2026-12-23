/** 範例小人、背景、一張 16:9 的角色圖（給不能放網頁的地方） */
import { PICTURE_FONT, PICTURE_SERIF, type Picture, pictureSvg, type Shape } from '@/core/vector';
import { type EmblemId, emblemShapes } from '@/core/vector/emblems';
import { HEROINE_BOX, heroine } from '@/core/vector/heroine';
import {
  alpha,
  circle,
  fitSize,
  line,
  linear,
  mix,
  path,
  radial,
  rect,
  text,
} from '@/core/vector/kit';
import { type SceneKind, scenery } from '@/core/vector/scenery';
import { type Chara, factsOf, SAMPLES, statsOf, type TheaterDoc, type ThemeId } from './model';

export function samplePicture(n: number): Picture {
  const b = HEROINE_BOX;
  const pad = 14;
  const [w, h] = [b.right - b.left + pad * 2, b.bottom - b.top + pad * 2];
  return {
    width: w,
    height: h,
    items: [
      {
        type: 'group',
        x: pad - b.left,
        y: pad - b.top,
        items: heroine(SAMPLES[n % SAMPLES.length]!),
      },
    ],
  };
}
export const emblemSvg = (id: EmblemId): string =>
  pictureSvg({
    width: 110,
    height: 110,
    items: [{ type: 'group', x: 55, y: 55, items: emblemShapes(id, { fill: 'currentColor' }) }],
  })
    .replace(/<\?xml[^>]*\?>\s*/, '')
    .replace(/<svg /, '<svg aria-hidden="true" ')
    .replace(/ width="110" height="110"/, '');
export function backPicture(
  d: Pick<TheaterDoc, 'back' | 'time' | 'title'>,
  w = 1600,
  h = 900,
): Picture | null {
  if (d.back === 'theme' || d.back === 'image') return null;
  return {
    width: w,
    height: h,
    items: scenery(w, h, {
      scene: d.back as SceneKind,
      time: d.time,
      seed: d.title || 'theater',
      mist: 45,
      layers: 4,
      light: { x: 0.62, y: 0.3 },
      clouds: 45,
      front: false,
      details: true,
    }),
  };
}
const FLAT: Record<ThemeId, { a: string; b: string; fg: string; mute: string; panel: string }> = {
  night: { a: '#2c3566', b: '#0b0e1e', fg: '#f2f1fa', mute: '#a9adcf', panel: '#0e1226' },
  paper: { a: '#f6f1e6', b: '#e2d8c2', fg: '#241d1a', mute: '#7b6c5f', panel: '#fffdf6' },
  tech: { a: '#dfe7ee', b: '#9db2c2', fg: '#14222e', mute: '#51697b', panel: '#f4f8fb' },
  gothic: { a: '#4a0f1b', b: '#0d0306', fg: '#f3e6df', mute: '#b99a94', panel: '#12060a' },
  candy: { a: '#ffe3f0', b: '#dfe4ff', fg: '#5a3558', mute: '#8d6390', panel: '#ffffff' },
};
export interface Art {
  source: CanvasImageSource;
  width: number;
  height: number;
}
/** 效果最多兩行，放不下的用「…」 */
const twoLines = (v: string): string[] => {
  const c = Array.from(v.replace(/\s+/g, ' ').trim());
  const n = 20;
  const second = c.slice(n, n * 2).join('');
  return [c.slice(0, n).join(''), c.length > n * 2 ? `${second.slice(0, -1)}…` : second].filter(
    Boolean,
  );
};
const shapesOf = (a: Art | Picture): readonly Shape[] =>
  'items' in a
    ? a.items
    : [{ type: 'image', source: a.source, x: 0, y: 0, w: a.width, h: a.height }];
export function charaPicture(
  d: TheaterDoc,
  c: Chara,
  art: Art | Picture | null,
  back: Art | Picture | null,
): Picture {
  const [W, H] = [1920, 1080];
  const t = FLAT[d.theme];
  const items: Shape[] = [rect(0, 0, W, H, { fill: linear(0, 0, W, H, [0, t.a], [1, t.b]) })];
  if (back) {
    const k = Math.max(W / back.width, H / back.height);
    items.push(
      {
        type: 'group',
        x: (W - back.width * k) / 2,
        y: (H - back.height * k) / 2,
        scale: k,
        items: shapesOf(back),
      },
      rect(0, 0, W, H, { fill: '#05060c', opacity: d.dim / 100 }),
    );
  }
  const cx = 820;
  items.push(
    circle(cx - 60, H / 2, 440, {
      fill: radial(
        cx - 60,
        H / 2,
        440,
        [0, alpha(c.color, 0.42)],
        [0.7, alpha(c.color, 0.08)],
        [1, alpha(c.color, 0)],
      ),
      stroke: alpha(c.color, 0.6),
      width: 4,
    }),
    {
      type: 'group',
      x: cx - 60,
      y: H / 2,
      scale: 6.4,
      opacity: 0.15,
      items: emblemShapes(c.mark, { fill: c.color }),
    },
  );
  const latin = (c.latin || c.name).toUpperCase();
  items.push(
    text(latin, 34, H - 10, fitSize(latin, 230, W * 1.05), {
      weight: 900,
      family: PICTURE_SERIF,
      fill: alpha(c.color, 0.26),
    }),
  );
  if (art) {
    const h = H * (c.scale / 100);
    const w = (art.width / art.height) * h;
    items.push({
      type: 'group',
      x: cx + (c.dx / 100) * w,
      y: H * 0.04 + (c.dy / 100) * H,
      mirror: c.mirror,
      items: [{ type: 'group', x: -w / 2, y: 0, scale: h / art.height, items: shapesOf(art) }],
    });
  }
  /* 左下：名字 */
  let y = H - 96;
  if (c.quote) {
    const q = fitSize(c.quote, 32, 560);
    items.push(
      rect(78, y - q * 1.05, 5, q * 1.4, { fill: c.color }),
      text(c.quote, 98, y, q, { family: PICTURE_SERIF, fill: t.fg }),
    );
    y -= 64;
  }
  if (c.latin) {
    items.push(text(c.latin, 80, y, fitSize(c.latin, 28, 560), { fill: t.mute, weight: 600 }));
    y -= 60;
  }
  const size = fitSize(c.name, 104, 620);
  items.push(text(c.name, 76, y, size, { family: PICTURE_SERIF, weight: 900, fill: t.fg }));
  y -= size * 1.06;
  if (c.title) {
    const s = fitSize(c.title, 32, 480);
    const w = Array.from(c.title).length * s * 1.02 + 56;
    items.push(
      path(`M92 ${y - 36}H${80 + w}L${66 + w} ${y + 14}H78Z`, { fill: c.color }),
      text(c.title, 106, y, s, { weight: 700, fill: '#ffffff' }),
    );
    y -= 66;
  }
  if (c.stars) items.push(text('★'.repeat(c.stars), 78, y, 42, { fill: '#f4b93c' }));
  /* 右邊：資料 */
  const px = 1290;
  const pw = 550;
  const facts = factsOf(c).slice(0, 9);
  const stats = statsOf(c).slice(0, 7);
  const skills = c.skills.slice(0, 3);
  const ph = Math.min(
    H - 120,
    60 +
      facts.length * 46 +
      (stats.length ? stats.length * 40 + 26 : 0) +
      (skills.length ? skills.length * 100 + 18 : 0),
  );
  const py = Math.max(60, (H - ph) / 2);
  items.push(
    rect(px, py, pw, ph, { fill: t.panel, opacity: 0.87 }),
    rect(px, py, pw, 8, { fill: c.color }),
  );
  let ry = py + 58;
  for (const f of facts) {
    items.push(
      text(f.label, px + 34, ry, 25, { fill: t.mute, family: PICTURE_FONT }),
      text(f.value || '—', px + 190, ry, fitSize(f.value, 26, pw - 224, 12), {
        fill: t.fg,
        weight: 500,
      }),
      line(px + 34, ry + 15, px + pw - 34, ry + 15, { stroke: t.fg, width: 1, opacity: 0.18 }),
    );
    ry += 46;
  }
  if (stats.length) ry += 14;
  for (const s of stats) {
    const v = Math.min(1, s.value / d.statMax);
    items.push(
      text(s.label, px + 34, ry, 24, { fill: t.fg }),
      rect(px + 170, ry - 15, 270, 12, { fill: t.fg, opacity: 0.16, radius: 6 }),
      rect(px + 170, ry - 15, Math.max(4, 270 * v), 12, { fill: c.color, radius: 6 }),
      text(String(s.value), px + pw - 34, ry, 25, { fill: t.fg, weight: 700, anchor: 'end' }),
    );
    ry += 40;
  }
  if (skills.length) ry += 6;
  for (const s of skills) {
    if (ry + 66 > py + ph) break;
    items.push(
      circle(px + 66, ry + 16, 32, { fill: c.color }),
      {
        type: 'group',
        x: px + 66,
        y: ry + 16,
        scale: 0.42,
        items: emblemShapes(s.icon, { fill: '#ffffff' }),
      },
      text(s.name, px + 116, ry + 8, fitSize(s.name, 28, 300), { fill: t.fg, weight: 700 }),
      ...twoLines(s.text).map((l, n) =>
        text(l, px + 116, ry + 40 + n * 27, 20, { fill: mix(t.fg, t.mute, 0.5) }),
      ),
    );
    ry += 100;
  }
  return { width: W, height: H, items };
}
