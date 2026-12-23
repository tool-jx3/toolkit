import {
  estimateTextWidth,
  PICTURE_FONT,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  alpha,
  circle,
  coverImage,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  num,
  path,
  polygon,
  radial,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import { type GachaDoc, type Look, type Prize, specOf } from './model';
import { itemOdds, type NeedOdds, percent, tierOdds } from './rules';
import { needLine } from './strings';

export type Images = ReadonlyMap<string, CanvasImageSource & { width: number; height: number }>;
export const W = 1280;
export const H = 720;
const INK = '#f4f1ea';
const bold = { weight: 900, family: PICTURE_FONT, anchor: 'middle' as const };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const out = (v: number) => 1 - (1 - clamp(v)) ** 3;
const inOut = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
export const SKY: Record<Look, [string, string]> = {
  gate: ['#17191f', '#08090c'],
  tunnel: ['#1b1614', '#070606'],
  comet: ['#141a33', '#05060f'],
};
const tierOf = (p: Prize) => Number(p.tier);

/* ---------- 一張卡 ---------- */
export const CARD_W = 240;
export const CARD_H = 350;
/** 卡的正面，左上角是 (0, 0) */
export function cardFace(d: GachaDoc, p: Prize, images: Images): Shape[] {
  const t = tierOf(p);
  const { color, name: tier } = d.tiers[t]!;
  const dark = mix(color, '#0d0f13', 0.78);
  const im = p.image && images.get(p.image.id);
  const label = p.name.trim() || '沒有名字';
  const [bx, by, bw, bh] = [12, 12, CARD_W - 24, 246];
  const art: Shape[] = im
    ? [coverImage({ source: im, width: im.width, height: im.height }, bx, by, bw, bh)]
    : [
        path(
          Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            const b = a + Math.PI / 12;
            return `M120 135L${num(120 + Math.cos(a) * 240)} ${num(135 + Math.sin(a) * 240)}L${num(120 + Math.cos(b) * 240)} ${num(135 + Math.sin(b) * 240)}Z`;
          }).join(''),
          { fill: alpha(color, 0.1 + t * 0.05) },
        ),
        circle(120, 135, 92, {
          fill: radial(120, 135, 92, [0, alpha(color, 0.55)], [1, alpha(color, 0)]),
        }),
        emblem(p.emblem, 120, 135, 140, { fill: mix(color, '#ffffff', 0.4) }),
      ];
  return [
    rect(0, 0, CARD_W, CARD_H, {
      fill: linear(
        0,
        0,
        CARD_W,
        CARD_H,
        [0, mix(color, '#ffffff', 0.35)],
        [1, mix(color, '#000000', 0.35)],
      ),
      radius: 14,
    }),
    rect(6, 6, CARD_W - 12, CARD_H - 12, { fill: '#101217', radius: 10 }),
    {
      type: 'group',
      clip: `M${bx} ${by}h${bw}v${bh}h${-bw}Z`,
      items: [
        rect(bx, by, bw, bh, { fill: linear(0, by, 0, by + bh, [0, dark], [1, '#0d0f13']) }),
        ...art,
      ],
    },
    rect(bx, by + bh, bw, 4, { fill: color }),
    ...Array.from({ length: t + 1 }, (_, i) =>
      path(polygon(star(120 + (i - t / 2) * 26, by + bh + 2, 13, 5, 0.45)), {
        fill: mix(color, '#ffffff', 0.3),
        stroke: '#101217',
        width: 3,
        join: 'round',
      }),
    ),
    text(label, 120, 292, fitSize(label, 25, bw - 8), { ...bold, fill: INK }),
    text(tier, 120, 322, 17, { ...bold, weight: 700, fill: mix(color, '#ffffff', 0.35) }),
  ];
}
function cardBack(color: string, hot: number): Shape[] {
  const at = mix('#59606d', color, hot);
  return [
    rect(0, 0, CARD_W, CARD_H, { fill: at, radius: 14 }),
    rect(6, 6, CARD_W - 12, CARD_H - 12, { fill: '#14171d', radius: 10 }),
    rect(18, 18, CARD_W - 36, CARD_H - 36, { stroke: alpha(at, 0.7), width: 2, radius: 6 }),
    path(polygon(star(120, 175, 74, 4, 0.36)), { fill: alpha(at, 0.35) }),
    path(polygon(star(120, 175, 74, 4, 0.36, -45)), { stroke: at, width: 3, join: 'round' }),
    circle(120, 175, 16, { fill: at }),
  ];
}
/* ---------- 時間表 ---------- */
export const OPENING = 2.2;
const DEAL = 0.55;
const FLIP = 0.36;
const END = 2.2;
/** 每一張翻開的時間；高級的前面多停一下 */
export interface Show {
  got: readonly Prize[];
  flips: number[];
  best: number;
  duration: number;
}
export function schedule(got: readonly Prize[]): Show {
  let t = OPENING + DEAL + got.length * 0.05;
  const flips = got.map((p) => {
    t += tierOf(p) >= 2 ? 0.75 : 0.2;
    const at = t;
    if (tierOf(p) >= 2) t += 0.45;
    return at;
  });
  return { got, flips, best: Math.max(0, ...got.map(tierOf)), duration: t + FLIP + END };
}

/* ---------- 開場 ---------- */
function gate(p: number, glow: string): Shape[] {
  const open = inOut((p - 0.45) / 0.5) * 660;
  const turn = inOut(p / 0.45) * 240;
  const seam = clamp((p - 0.3) / 0.25);
  const half = (side: 1 | -1): Shape => ({
    type: 'group',
    x: W / 2 + side * open,
    mirror: side < 0,
    items: [
      rect(0, 0, 660, H, {
        fill: linear(0, 0, 660, 0, [0, '#565d68'], [0.5, '#3a3f49'], [1, '#22252b']),
      }),
      ...[110, 280, 450].map((x) =>
        rect(x, 0, 14, H, { fill: linear(x, 0, x + 14, 0, [0, '#1d2026'], [1, '#6a717d']) }),
      ),
      ...[60, 220, 500, 660].map((y) => rect(0, y - 9, 660, 18, { fill: '#2a2e35' })),
      path(
        [60, 220, 500, 660]
          .flatMap((y) =>
            [55, 195, 365, 560].map((x) => `M${x - 6} ${y}a6 6 0 1 0 12 0a6 6 0 1 0 -12 0`),
          )
          .join(''),
        { fill: '#878f9b' },
      ),
      path('M0 200A160 160 0 0 1 0 520Z', { fill: '#1b1e24', stroke: '#7b838f', width: 8 }),
      rect(0, 0, 5, H, { fill: mix('#15171b', glow, seam) }),
    ],
  });
  const wheel: Shape = {
    type: 'group',
    x: W / 2,
    y: H / 2,
    rotate: turn,
    opacity: 1 - clamp((p - 0.45) / 0.12),
    items: [
      ...Array.from({ length: 6 }, (_, i): Shape => {
        const a = (i * Math.PI) / 3;
        return line(0, 0, Math.cos(a) * 118, Math.sin(a) * 118, {
          stroke: '#a7afbb',
          width: 16,
          cap: 'round',
        });
      }),
      circle(0, 0, 118, { stroke: '#c0c7d1', width: 18 }),
      circle(0, 0, 34, { fill: '#2a2e35', stroke: '#c0c7d1', width: 8 }),
      circle(0, 0, 15, { fill: mix('#3b414b', glow, seam) }),
    ],
  };
  return [
    circle(W / 2, H / 2, 620, {
      fill: radial(
        W / 2,
        H / 2,
        620,
        [0, mix(glow, '#ffffff', 0.6)],
        [0.4, alpha(glow, 0.7)],
        [1, alpha(glow, 0)],
      ),
      opacity: seam,
    }),
    half(-1),
    half(1),
    wheel,
  ];
}
function tunnel(p: number, glow: string): Shape[] {
  const items: Shape[] = [];
  const go = p * 5;
  for (let i = 0; i < 9; i++) {
    const depth = i - (go % 1);
    if (depth < -0.6) continue;
    const k = 1.9 / (depth + 1.1);
    const [w, h] = [470 * k, 400 * k];
    items.unshift(
      rect(W / 2 - w / 2, H / 2 - h / 2 - 20 * k, w, h, {
        stroke: mix('#7a6a5c', '#0a0808', clamp(depth / 8)),
        width: 26 * k,
        radius: 120 * k,
      }),
    );
  }
  for (const s of [-1, 1])
    items.push(
      line(W / 2 + s * 12, H / 2 + 34, W / 2 + s * 330, H, { stroke: '#8d857a', width: 7 }),
    );
  const near = 0.12 + inOut(p) ** 3 * 5;
  const lamp = (x: number): Shape =>
    circle(W / 2 + x * near, H / 2 + 10, 70 * near, {
      fill: radial(
        W / 2 + x * near,
        H / 2 + 10,
        70 * near,
        [0, '#ffffff'],
        [0.35, mix(glow, '#ffffff', 0.4)],
        [1, alpha(glow, 0)],
      ),
    });
  return [...items, lamp(-95), lamp(95), lamp(0)];
}
function comet(p: number, glow: string, best: number): Shape[] {
  const r = createRandom('gacha-sky');
  const items: Shape[] = Array.from({ length: 90 }, (_, i) => {
    const s = r.range(0.8, 2.6);
    return circle(r.range(0, W), r.range(0, H), s, {
      fill: '#ffffff',
      opacity: 0.35 + 0.5 * Math.abs(Math.sin(p * 9 + i)),
    });
  });
  items.push(
    path(`M0 ${H}L0 610L180 520L330 600L520 480L700 610L880 530L1080 620L${W} 540L${W} ${H}Z`, {
      fill: '#04050b',
    }),
  );
  for (let i = 0; i < 3 + best * 2; i++) {
    const main = i === 0;
    const q = main ? inOut(p / 0.85) : clamp((p - 0.12 * i) / 0.45);
    if (q <= 0 || (!main && q >= 1)) continue;
    const from = main ? 1190 : 460 + i * 150;
    const x = from - q * (main ? 550 : 520);
    const y = -60 + q * (main ? 420 : 330) + (main ? 0 : i * 18);
    const k = main ? 1 + q * 1.6 : 0.5;
    items.push({
      type: 'group',
      x,
      y,
      rotate: -37,
      scale: k,
      items: [
        path('M0 -9L330 0L0 9Z', { fill: linear(0, 0, 330, 0, [0, glow], [1, alpha(glow, 0)]) }),
        circle(0, 0, 26, {
          fill: radial(0, 0, 26, [0, '#ffffff'], [0.4, glow], [1, alpha(glow, 0)]),
        }),
      ],
    });
  }
  return items;
}
const backdrop = (d: GachaDoc): Shape => {
  const [a, b] = SKY[d.look];
  return rect(0, 0, W, H, { fill: linear(0, 0, 0, H, [0, a], [1, b]) });
};

/* ---------- 第 t 秒 ---------- */
export function spot(i: number, n: number): { x: number; y: number; k: number } {
  if (n === 1) return { x: W / 2, y: H / 2 - 24, k: 1.55 };
  const cols = 5;
  const k = 0.84;
  return {
    x: W / 2 + ((i % cols) - 2) * 226,
    y: 206 + Math.floor(i / cols) * 316,
    k,
  };
}
export function showPicture(d: GachaDoc, show: Show, images: Images, t: number): Picture {
  const { got, flips, best } = show;
  const color = d.tiers[best]!.color;
  if (!got.length)
    return {
      width: W,
      height: H,
      items: [backdrop(d), text('抽取池是空的', W / 2, H / 2, 40, { ...bold, fill: INK })],
    };
  const items: Shape[] = [backdrop(d)];
  if (t < OPENING) {
    const p = t / OPENING;
    /* 一開始是最低級的顏色，後半才看出最好的那張是哪一級 */
    const glow = mix(d.tiers[0]!.color, color, inOut((p - 0.3) / 0.35));
    items.push(
      ...(d.look === 'gate'
        ? gate(p, glow)
        : d.look === 'tunnel'
          ? tunnel(p, glow)
          : comet(p, glow, best)),
    );
    const flash = inOut((p - 0.84) / 0.16);
    if (flash) items.push(rect(0, 0, W, H, { fill: '#ffffff', opacity: flash }));
    return { width: W, height: H, items };
  }
  const n = got.length;
  const since = t - OPENING;
  const shine = flips.findIndex((f, i) => tierOf(got[i]!) >= 2 && t > f - 0.7 && t < f + 0.5);
  /* 光都在卡的後面，不蓋到旁邊的卡 */
  const glows: Shape[] = [];
  const cards: Shape[] = [];
  got.forEach((p, i) => {
    const at = spot(i, n);
    const tier = tierOf(p);
    const c = d.tiers[tier]!.color;
    const enter = out((since - i * 0.05) / DEAL);
    const q = (t - flips[i]!) / FLIP;
    const front = q >= 0.5;
    const squash = q > 0 && q < 1 ? Math.max(0.05, Math.abs(Math.cos(q * Math.PI))) : 1;
    const wait = tier >= 2 ? clamp((t - flips[i]! + 0.75) / 0.7) : 0;
    const shake = wait && q < 0 ? Math.sin(t * 70) * 3 * wait : 0;
    const pop = q > 0 && q < 2 ? Math.sin(clamp(q / 2) * Math.PI) * 0.1 : 0;
    const k = at.k * (1 + pop);
    const [cx, cy] = [at.x + shake, at.y + (1 - enter) * 520];
    const glow = tier >= 2 ? (q < 0 ? wait * 0.8 : 1) : 0;
    if (glow) {
      const r = 250 * at.k;
      glows.push(
        circle(cx, cy, r, {
          fill: radial(cx, cy, r, [0, alpha(c, 0.85 * glow)], [1, alpha(c, 0)]),
        }),
      );
      if (front && tier === 3)
        glows.push({
          type: 'group',
          x: cx,
          y: cy,
          rotate: t * 14,
          opacity: 0.45,
          items: [
            path(polygon(star(0, 0, 290 * at.k, 12, 0.35)), { fill: mix(c, '#ffffff', 0.4) }),
          ],
        });
    }
    cards.push({
      type: 'group',
      x: cx,
      y: cy,
      scale: k * squash,
      stretch: 1 / squash,
      opacity: clamp(enter * 2),
      items: [
        {
          type: 'group',
          x: -CARD_W / 2,
          y: -CARD_H / 2,
          items: front ? cardFace(d, p, images) : cardBack(c, wait),
        },
      ],
    });
    const burst = q > 0.5 && q < 2.4 && tier >= 2 ? (q - 0.5) / 1.9 : 0;
    if (burst)
      cards.push(
        ...Array.from({ length: 10 }, (_, j): Shape => {
          const a = (j / 10) * Math.PI * 2 + i;
          const r = (120 + out(burst) * 150) * at.k;
          return path(
            polygon(
              star(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.15, 13 * (1 - burst), 4, 0.3),
            ),
            {
              fill: mix(c, '#ffffff', 0.6),
            },
          );
        }),
      );
  });
  items.push(...glows, ...cards);
  if (n === 1 && got[0]!.note.trim() && t > flips[0]! + FLIP) {
    const note = got[0]!.note.trim();
    items.push(
      text(note, W / 2, 668, fitSize(note, 27, W - 120), {
        ...bold,
        weight: 500,
        fill: INK,
        opacity: clamp((t - flips[0]! - FLIP) * 3),
      }),
    );
  }
  const white = 1 - clamp(since / 0.45);
  if (white) items.push(rect(0, 0, W, H, { fill: '#ffffff', opacity: white }));
  if (shine >= 0) {
    const q = Math.abs(t - flips[shine]! - FLIP / 2);
    if (q < 0.12) items.push(rect(0, 0, W, H, { fill: '#ffffff', opacity: 0.35 * (1 - q / 0.12) }));
  }
  return { width: W, height: H, items };
}
export const pullClip = (d: GachaDoc, show: Show, images: Images) => ({
  width: W,
  height: H,
  duration: Math.round((show.duration / d.pace) * 100) / 100,
  loop: false,
  frame: (t: number) => showPicture(d, show, images, t * d.pace),
});

/* ---------- 機率表 ---------- */
export function oddsPicture(
  d: GachaDoc,
  need: NeedOdds | null,
  target: Prize | undefined,
): Picture {
  const [bg, ink, soft, rule] = ['#f7f4ec', '#202329', '#5c6069', '#d9d3c4'];
  const at = { family: PICTURE_FONT, fill: ink };
  const spec = specOf(d);
  const tiers = tierOdds(spec);
  const odds = itemOdds(spec);
  const list = d.prizes
    .map((p, i) => ({ p, odds: odds[i]!, tier: tierOf(p) }))
    .sort((a, b) => b.tier - a.tier || b.odds - a.odds);
  const rows = Math.max(1, Math.ceil(list.length / 2));
  const items: Shape[] = [];
  const title = d.title.trim() || '抽取機率';
  items.push(text(title, 60, 62, fitSize(title, 42, 1160), { ...at, weight: 900 }));
  /* 每一級 */
  let x = 60;
  const bar = W - 120;
  tiers.forEach((p, i) => {
    const w = p * bar;
    if (w > 0) items.push(rect(x, 108, w, 26, { fill: d.tiers[i]!.color }));
    x += w;
  });
  items.push(rect(60, 108, bar, 26, { stroke: ink, width: 2 }));
  [...d.tiers].reverse().forEach((t, i) => {
    const k = d.tiers.length - 1 - i;
    const px = 60 + i * (bar / 4);
    items.push(
      rect(px, 158, 20, 20, { fill: t.color, radius: 4 }),
      text(t.name, px + 30, 168, fitSize(t.name, 24, 120), { ...at, weight: 700 }),
      text(percent(tiers[k]!), px + 40 + Math.min(120, estimateTextWidth(t.name, 24)), 168, 24, at),
    );
  });
  const guards = [
    d.pity
      ? `連續 ${d.pity - 1} 抽沒有，第 ${d.pity} 抽一定是「${d.tiers[Number(d.pityTier)]!.name}」以上`
      : '',
    d.floor
      ? `連續 ${d.floor - 1} 抽沒有，第 ${d.floor} 抽一定是「${d.tiers[Number(d.floorTier)]!.name}」以上`
      : '',
  ].filter(Boolean);
  guards.forEach((g, i) => {
    items.push(text(`保底：${g}`, 60, 216 + i * 32, 21, { ...at, fill: soft }));
  });
  const top = 216 + guards.length * 32 + 18;
  list.forEach(({ p, odds: o, tier }, i) => {
    const px = 60 + (i >= rows ? 600 : 0);
    const y = top + (i % rows) * 40;
    const name = p.name.trim() || '沒有名字';
    items.push(
      rect(px, y - 14, 8, 28, { fill: d.tiers[tier]!.color, radius: 2 }),
      text(name, px + 22, y, fitSize(name, 23, 390), { ...at, weight: p === target ? 900 : 500 }),
      text(percent(o), px + 560, y, 23, { ...at, anchor: 'end', weight: 700 }),
      line(px, y + 20, px + 560, y + 20, { stroke: rule, width: 1.5 }),
    );
  });
  let y = top + rows * 40 + 24;
  if (target) {
    const say = needLine(target.name.trim() || '沒有名字', need);
    for (const l of wrapEstimated(say, 22, bar)) {
      items.push(text(l, 60, y, 22, at));
      y += 32;
    }
    if (need) {
      /* 幾抽之內抽到：畫到九成五 */
      const far = need.curve.findIndex((v) => v >= 0.95);
      const n = Math.max(10, far < 0 ? need.curve.length - 1 : far);
      const [gx, gy, gw, gh] = [120, y + 14, bar - 80, 200];
      const pos = (i: number) =>
        [
          gx + (i / n) * gw,
          gy + gh * (1 - (need.curve[Math.min(i, need.curve.length - 1)] ?? 1)),
        ] as const;
      for (const p of [0, 0.5, 1])
        items.push(
          line(gx, gy + gh * (1 - p), gx + gw, gy + gh * (1 - p), { stroke: rule, width: 1.5 }),
          text(`${p * 100}%`, gx - 12, gy + gh * (1 - p), 18, { ...at, fill: soft, anchor: 'end' }),
        );
      const step = Math.max(1, Math.floor(n / 300));
      const pts = Array.from({ length: Math.floor(n / step) + 1 }, (_, i) => pos(i * step));
      pts.push(pos(n));
      const c = mix(d.tiers[tierOf(target)]!.color, '#000000', 0.15);
      items.push(
        path(`${polygon(pts, false)}L${num(gx + gw)} ${gy + gh}L${gx} ${gy + gh}Z`, {
          fill: alpha(c, 0.18),
        }),
        path(polygon(pts, false), { stroke: c, width: 4, join: 'round' }),
      );
      const marks = [...new Set([0, 0.25, 0.5, 0.75, 1].map((v) => Math.round(v * n)))];
      for (const m of marks)
        items.push(
          text(`${m} 抽`, gx + (m / n) * gw, gy + gh + 24, 18, {
            ...at,
            fill: soft,
            anchor: 'middle',
          }),
        );
      y = gy + gh + 50;
    }
  }
  return { width: W, height: Math.max(560, Math.round(y + 20)), background: bg, items };
}
