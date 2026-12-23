/** 把一整張畫出來：底、標題、數字、變化量與結果 */
import { getEasing } from '@/core/timeline';
import { mix } from '@/core/vector/kit';
import type { PictureClip } from '@/ui/PictureMotion';
import type { NumberFxDoc, StyleId } from '../model';
import { momentAt, planOf } from '../timeline';
import { difference } from '../values';
import { BOARDS } from './boards';
import { type Ctx, clamp01, inOut, Kit, overshoot, type Setup, type Style, span } from './kit';
import { METERS } from './meters';
import { TALLIES } from './tallies';
import { TYPE } from './type';

export { floorsBetween, scoreParts } from './boards';
export { niceStep } from './meters';
export const STYLES: Record<StyleId, Style> = { ...TYPE, ...BOARDS, ...METERS, ...TALLIES };

const setupOf = (d: NumberFxDoc): Setup => ({
  look: {
    ink: d.ink,
    accent: d.accent,
    plate: d.plate,
    line: d.outlined ? d.outline : null,
    lineWidth: d.outlineWidth / 10,
    font: d.font,
  },
  plan: planOf(d),
  ease: getEasing(d.ease),
  max: d.max,
  icon: d.icon,
  tally: d.tally,
  caption: d.caption.trim(),
  seed: d.seed,
  trend: d.trend === 'up' ? 1 : d.trend === 'down' ? -1 : 0,
});

/** 給設定，回傳「畫第 t 秒」的函式；同樣的時間一定畫出同樣的圖 */
export function painter(d: NumberFxDoc): {
  duration: number;
  paint: (ctx: Ctx, t: number) => void;
} {
  const setup = setupOf(d);
  const { plan } = setup;
  const style = STYLES[d.style];
  const memo = new Map<string, unknown>();
  const caption = style.ownCaption ? '' : setup.caption;
  const result = d.result.trim();
  const changes = plan.values
    .slice(1)
    .map((v, i) => (d.delta ? difference(plan.values[i]!, v) : ''));
  const below = !!result || changes.some(Boolean);
  let shape: { u: number; nw: number; nh: number; cap: number; foot: number } | null = null;

  const paint = (ctx: Ctx, t: number) => {
    ctx.save();
    const k = new Kit(ctx, setup, memo);
    const [W, H] = [d.width, d.height];
    const s = d.scale / 100;
    const [bw, bh] = [W * 0.9 * s, H * 0.86 * s];
    if (!shape) {
      const [nw, nh] = style.size(k);
      const rows = 1 - (caption ? 0.18 : 0) - (below ? 0.2 : 0);
      const u = Math.min(bw / nw, (bh * rows) / nh);
      /* 標題與結果跟著數字的大小走，不會離太遠 */
      const cap = caption ? Math.min(bh * 0.15, Math.max(bh * 0.09, u * 42)) : 0;
      const foot = below ? Math.min(bh * 0.16, Math.max(bh * 0.1, u * 46)) : 0;
      shape = { u, nw, nh, cap, foot };
    }
    const { u, nw, nh, cap, foot } = shape;
    const top = cap * 1.25;
    const total = top + nh * u + foot * 1.25;
    const m = momentAt(plan, t);
    const changing = m.p > 0 && m.p < 1 && m.from !== m.to;

    if (d.backdrop === 'fill') {
      ctx.fillStyle = d.backColor;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.translate(W / 2, H / 2);
    if (d.backdrop === 'card') {
      const pad = Math.min(W, H) * 0.06;
      const words = Math.max(
        caption ? k.width(caption, cap) : 0,
        result ? k.width(result, foot) : 0,
      );
      const cw = Math.min(W, Math.max(nw * u, words) + pad * 2.4);
      const ch = Math.min(H, total + pad * 1.6);
      k.box(-cw / 2, -ch / 2, cw, ch, pad * 0.8, d.backColor);
    }
    if (d.shake && changing) {
      const a = (1 - m.p) ** 2 * Math.min(1, m.p * 12) * u * 9;
      ctx.translate(Math.sin(m.p * 57) * a, Math.cos(m.p * 43) * a * 0.6);
    }
    ctx.translate(0, -total / 2);
    if (caption) k.fitText(caption, 0, cap * 0.55, cap, W * 0.94, { outline: true });

    /* 變色 */
    if (d.tint === 'during' && changing) k.ink = mix(d.ink, d.accent, Math.sin(Math.PI * m.p));
    if (d.tint === 'after')
      k.ink = m.index ? d.accent : mix(d.ink, d.accent, inOut(span(m.p, 0.3, 0.9)));
    k.at(0, top + (nh * u) / 2, u, u, 0, () => {
      if (style.open) {
        if (d.outlined) {
          k.pass = 'line';
          k.save(() => style.paint(k, m));
        }
        k.pass = 'fill';
        k.save(() => style.paint(k, m));
        k.pass = 'both';
      } else style.paint(k, m);
    });

    if (below) {
      const y = top + nh * u + foot * 0.75;
      const change = changes[m.index]!;
      const pill = change && m.p > 0 ? change : '';
      const say = m.done ? result : '';
      const pw = change ? k.width(change, foot * 0.8) + foot * 0.8 : 0;
      const rw = result && m.index === changes.length - 1 ? k.width(result, foot) : 0;
      const gap = pw && rw ? foot * 0.4 : 0;
      const fit = Math.min(1, (W * 0.94) / Math.max(1, pw + gap + rw));
      k.at(0, y, fit, fit, 0, () => {
        const x0 = -(pw + gap + rw) / 2;
        if (pill) {
          const o = span(m.p, 0.1, 0.5);
          const q = overshoot(o);
          k.fade(o * 2, () =>
            k.at(x0 + pw / 2, 0, q, q, 0, () => {
              k.box(-pw / 2, -foot * 0.55, pw, foot * 1.1, foot * 0.55, d.accent);
              k.text(pill, 0, 0, foot * 0.8, { color: d.accentInk });
            }),
          );
        }
        if (say) {
          /* 數字停了才出現 */
          const o = clamp01(m.since / 0.3);
          const q = overshoot(o);
          k.fade(o * 2, () =>
            k.at(x0 + pw + gap + rw / 2, 0, q, q, 0, () =>
              k.text(say, 0, 0, foot, { color: d.accent, outline: true }),
            ),
          );
        }
      });
    }
    ctx.restore();
  };
  return { duration: plan.duration, paint };
}
const NO_FRAME = { width: 1, height: 1, items: [] };
export function numberClip(d: NumberFxDoc): PictureClip {
  const { duration, paint } = painter(d);
  return {
    width: d.width,
    height: d.height,
    duration,
    loop: false,
    frame: () => NO_FRAME,
    render: paint,
  };
}
