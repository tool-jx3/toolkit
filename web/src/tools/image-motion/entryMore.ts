/** 登場與退場要改像素的，第二批（2026-12-27）。k＝0 完全看不到、k＝1 和原圖一樣，規矩和 entry.ts 相同 */
import { distanceField } from '@/core/image';
import { popShapePath } from '@/core/popfx';
import { hashUnit } from '@/core/timeline';
import { alpha, mix } from '@/core/vector/kit';
import { blurOf, copyOf, ctxOf, inside, keep, type Layer, put, shapeOf } from './canvas';
import { type EntryEnv, masked, type Op, orderOf, reveal } from './reveal';
import { clamp01, type EntryId, lerp } from './rules';
import { field, outlineOf, rgb, scramble, tape } from './skinMore';
import { slices, split } from './tricks';
import { loopCloud, warpPixels } from './warp';

const TAU = Math.PI * 2;
/** 0 → 1 → 0，兩頭是 0 */
const hump = (k: number): number => Math.sin(clamp01(k) * Math.PI);
/** 圖在畫布上的範圍（四周有留白） */
const boxOf = (l: Layer, e: EntryEnv) => ({
  x: e.pad,
  y: e.pad,
  w: Math.max(1, l.width - e.pad * 2),
  h: Math.max(1, l.height - e.pad * 2),
});

export const MORE_ENTRIES = {
  swirl(layer, k, e) {
    const v = 1 - k;
    if (v <= 0) return;
    const [cx, cy] = [layer.width / 2, layer.height / 2];
    const R = Math.hypot(cx - e.pad, cy - e.pad);
    warpPixels(layer, (x, y, to) => {
      const [dx, dy] = [x - cx, y - cy];
      const r = Math.hypot(dx, dy) / R;
      /* 越靠外面轉得越多，捲成一條一條的 */
      const a = v ** 1.2 * 7.5 * (0.15 + Math.min(1.3, r));
      const [c, s] = [Math.cos(a), Math.sin(a)];
      to[0] = cx + dx * c - dy * s;
      to[1] = cy + dx * s + dy * c;
    });
  },
  peel(layer, k, e) {
    if (k >= 1) return;
    const src = copyOf(e.pool, 'slices', layer);
    const { x: bx, y: by, w, h } = boxOf(layer, e);
    /* 摺線從左上往右下走；還沒翻開的那一邊不見，翻過來的紙背蓋在已經翻開的地方 */
    const n = Math.SQRT1_2;
    const [cx, cy] = [bx + w / 2, by + h / 2];
    const half = ((w + h) / 2) * n;
    const at = lerp(-half, half, k);
    const big = layer.width + layer.height;
    const side = (x: ReturnType<typeof ctxOf>, from: number, to: number) => {
      x.save();
      x.translate(cx, cy);
      x.rotate(Math.PI / 4);
      x.beginPath();
      x.rect(from, -big, to - from, big * 2);
      x.restore();
    };
    const flap = e.pool.get('both', layer.width, layer.height);
    const f = ctxOf(flap);
    side(f, -big, at);
    f.clip();
    f.save();
    /* 沿摺線（法線 45 度）鏡射 */
    f.translate(cx + n * at, cy + n * at);
    f.transform(0, -1, -1, 0, 0, 0);
    f.translate(-(cx + n * at), -(cy + n * at));
    f.drawImage(src, 0, 0);
    f.restore();
    f.globalCompositeOperation = 'source-atop';
    f.fillStyle = alpha(e.color, 0.93);
    f.fillRect(0, 0, flap.width, flap.height);
    const shade = f.createLinearGradient(
      cx + n * at,
      cy + n * at,
      cx + n * (at - e.u * 0.34),
      cy + n * (at - e.u * 0.34),
    );
    shade.addColorStop(0, 'rgba(0,0,0,.42)');
    shade.addColorStop(0.16, 'rgba(255,255,255,.5)');
    shade.addColorStop(0.4, 'rgba(0,0,0,.03)');
    shade.addColorStop(1, 'rgba(0,0,0,.2)');
    f.fillStyle = shade;
    f.fillRect(0, 0, flap.width, flap.height);
    const shadow = blurOf(e.pool, 'near', shapeOf(e.pool, 'shape', flap, '#000000'), e.u * 0.02);
    put(layer, (x) => {
      x.save();
      side(x, -big, at);
      x.clip();
      x.drawImage(src, 0, 0);
      x.globalCompositeOperation = 'source-atop';
      x.globalAlpha = 0.45;
      x.drawImage(shadow, 0, 0, layer.width, layer.height);
      x.restore();
      x.drawImage(flap, 0, 0);
    });
  },
  gather(layer, k, e) {
    const src = copyOf(e.pool, 'slices', layer);
    const v = 1 - k;
    if (v <= 0) return;
    const n = 4;
    put(layer, (x) => {
      for (let i = n; i >= 1; i--)
        for (const s of [-1, 1]) {
          x.globalAlpha = 0.42 * clamp01(k * 4) * (1 - (i - 1) / (n + 0.5));
          x.drawImage(src, s * i * v * e.u * 0.11, 0);
        }
      x.globalAlpha = clamp01(k * 1.3 - 0.1);
      x.drawImage(src, 0, 0);
    });
  },
  split(layer, k, e) {
    const v = 1 - k;
    if (v <= 0) return;
    const src = copyOf(e.pool, 'slices', layer);
    const [w, h] = [layer.width, layer.height];
    const mid = Math.round(w / 2);
    const far = v * e.u * 0.4;
    put(layer, (x) => {
      x.globalAlpha = clamp01(k * 2.2);
      x.drawImage(src, 0, 0, mid, h, -far, 0, mid, h);
      x.drawImage(src, mid, 0, w - mid, h, mid + far, 0, w - mid, h);
    });
  },
  slash(layer, k, e) {
    const v = 1 - k;
    if (v <= 0) return;
    const src = copyOf(e.pool, 'slices', layer);
    const [w, h] = [layer.width, layer.height];
    const [cx, cy] = [w / 2, h / 2];
    const a = -0.5;
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const big = w + h;
    /* 一開始只有刀光，過一下兩半才錯開 */
    const open = clamp01((v - 0.22) / 0.78) ** 1.3;
    put(layer, (x) => {
      for (const s of [-1, 1]) {
        x.save();
        x.globalAlpha = clamp01((1 - open) * 1.7);
        x.translate(
          dx * s * open * e.u * 0.34 - dy * s * open * e.u * 0.05,
          dy * s * open * e.u * 0.34 + dx * s * open * e.u * 0.05,
        );
        x.translate(cx, cy);
        x.rotate(a);
        x.beginPath();
        x.rect(-big, s < 0 ? -big : -0.5, big * 2, big);
        x.clip();
        x.rotate(-a);
        x.translate(-cx, -cy);
        x.drawImage(src, 0, 0);
        x.restore();
      }
      /* 刀光：中間粗、兩頭尖 */
      const lit = clamp01(1 - Math.abs(v - 0.16) / 0.2);
      if (lit <= 0) return;
      const long = e.u * 0.72;
      x.translate(cx, cy);
      x.rotate(a);
      for (const [wide, color, o] of [
        [0.05, e.color, 0.35],
        [0.022, e.color, 0.9],
        [0.009, '#ffffff', 1],
      ] as const) {
        x.globalAlpha = o * lit;
        x.fillStyle = color;
        x.beginPath();
        x.moveTo(-long, 0);
        x.quadraticCurveTo(0, -e.u * wide * lit, long, 0);
        x.quadraticCurveTo(0, e.u * wide * lit, -long, 0);
        x.fill();
      }
    });
  },
  diamond: (l, k, e) =>
    masked(l, e.pool, (x, w, h) => {
      const r = ((w + h) / 2) * k;
      x.beginPath();
      x.moveTo(w / 2, h / 2 - r);
      x.lineTo(w / 2 + r, h / 2);
      x.lineTo(w / 2, h / 2 + r);
      x.lineTo(w / 2 - r, h / 2);
      x.fill();
    }),
  luma(layer, k) {
    if (k >= 1) return;
    const c = ctxOf(layer);
    const img = c.getImageData(0, 0, layer.width, layer.height);
    const d = img.data;
    const at = lerp(-0.12, 1.12, k);
    /* 亮的先出來，暗的後出來 */
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const dark = 1 - (d[i]! * 0.3 + d[i + 1]! * 0.59 + d[i + 2]! * 0.11) / 255;
      d[i + 3]! *= clamp01((at - dark) / 0.12);
    }
    c.putImageData(img, 0, 0);
  },
  brush(layer, k, e) {
    if (k >= 1) return;
    const { x: bx, y: by, w, h } = boxOf(layer, e);
    masked(layer, e.pool, (x, W, H) => {
      const n = 5;
      const hairs = 30;
      const tall = (h * 1.12) / n;
      x.strokeStyle = '#000';
      x.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const go = clamp01((k / 0.9) * n - i);
        if (go <= 0) continue;
        const left = i % 2 === 0;
        const top = by - h * 0.06 + tall * i;
        for (let j = 0; j < hairs; j++) {
          const r = (c: number) => hashUnit(e.seed, i * 67 + j, 200 + c);
          /* 每根毛的長短、濃淡不同；墨快用完的地方才會有飛白 */
          const from = -0.06 + r(0) * 0.05;
          const to = lerp(from, 1.1, clamp01(go * (0.86 + 0.28 * r(1))));
          const y = top + (tall * 1.15 * (j + 0.5)) / hairs;
          const X = (v: number) => bx + (left ? v : 1 - v) * w;
          x.lineWidth = ((tall * 1.15) / hairs) * lerp(0.7, 1.5, r(2));
          x.globalAlpha = r(3) < 0.18 ? 0.35 : 1;
          x.beginPath();
          x.moveTo(X(from), y);
          x.quadraticCurveTo(
            X((from + to) / 2),
            y - e.u * 0.02,
            X(to),
            y + (r(4) - 0.5) * e.u * 0.02,
          );
          x.stroke();
        }
      }
      /* 最後把沒刷到的地方補滿 */
      x.globalAlpha = clamp01((k - 0.82) / 0.18);
      x.fillRect(0, 0, W, H);
    });
  },
  trace(layer, k, e) {
    if (k >= 1) return;
    const [w, h] = [layer.width, layer.height];
    const [cx, cy] = [w / 2, h / 2];
    const shape = shapeOf(e.pool, 'shape', layer, e.color);
    const src = copyOf(e.pool, 'slices', layer);
    /* 描邊：剪影往外推一圈，再挖掉中間 */
    const ring = e.pool.get('halo', w, h);
    const x = ctxOf(ring);
    const r = Math.max(1, e.u * 0.007);
    for (let i = 0; i < 16; i++)
      x.drawImage(shape, Math.cos((i / 16) * TAU) * r, Math.sin((i / 16) * TAU) * r);
    x.globalCompositeOperation = 'destination-out';
    x.drawImage(src, 0, 0);
    const go = clamp01(k / 0.66);
    const from = -TAU / 4;
    const sector = (c: ReturnType<typeof ctxOf>, a: number, b: number) => {
      c.globalCompositeOperation = 'destination-in';
      c.beginPath();
      c.moveTo(cx, cy);
      c.arc(cx, cy, w + h, a, b);
      c.closePath();
      c.fill();
    };
    /* 光點：正在描的那一小段，模糊以後疊亮 */
    const spot = copyOf(e.pool, 'both', ring);
    sector(ctxOf(spot), from + go * TAU - 0.16, from + go * TAU + 0.02);
    if (go < 1) sector(x, from, from + go * TAU);
    const near = blurOf(e.pool, 'near', ring, e.u * 0.012);
    const hot = blurOf(e.pool, 'far', spot, e.u * 0.022);
    const line = 1 - clamp01((k - 0.8) / 0.2);
    put(layer, (l) => {
      l.globalAlpha = clamp01((k - 0.5) / 0.4);
      l.drawImage(src, 0, 0);
      l.globalAlpha = line;
      l.drawImage(ring, 0, 0);
      l.drawImage(near, 0, 0, w, h);
      if (go < 1) {
        l.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) l.drawImage(hot, 0, 0, w, h);
      }
    });
  },
  vhs(layer, k, e) {
    const v = 1 - k;
    if (v <= 0) return;
    const env = { ...e, p: e.raw, strength: v, times: 1, random: 0 };
    slices(layer, e, Math.floor(e.raw * 12), 0.16 * v);
    tape(layer, env, clamp01(v * 1.6));
    /* 剛接上訊號時整張偏亮 */
    inside(e.pool, 'fx', layer, 'screen', clamp01(v * 1.4 - 0.5), (x, w, h) => {
      x.fillStyle = '#b9c8d8';
      x.fillRect(0, 0, w, h);
    });
  },
  corrupt(layer, k, e) {
    const v = 1 - k;
    if (v <= 0) return;
    scramble(layer, e, Math.floor(e.raw * 9), v * 1.1, 0.12 + 0.5 * v);
    split(layer, e, e.u * 0.03 * v);
  },
  jpeg(layer, k, e) {
    const v = 1 - k;
    if (v <= 0) return;
    /* 有的格子糊成一塊，有的偏色，每一小段時間換一次 */
    const slot = Math.floor(e.raw * 12);
    const s = Math.max(4, Math.round(e.u / 13));
    const [w, h] = [layer.width, layer.height];
    const tiny = e.pool.get('small', w / s, h / s);
    const t = ctxOf(tiny);
    t.imageSmoothingQuality = 'high';
    t.drawImage(layer, 0, 0, tiny.width, tiny.height);
    const l = ctxOf(layer);
    l.save();
    l.imageSmoothingEnabled = false;
    for (let y = 0, j = 0; y < h; y += s, j++)
      for (let x = 0, i = 0; x < w; x += s, i++) {
        const r = (c: number) => hashUnit(e.seed + slot * 71, i * 89 + j, 210 + c);
        if (r(0) > v * 1.25) continue;
        l.globalCompositeOperation = 'source-over';
        l.globalAlpha = 1;
        l.clearRect(x, y, s, s);
        l.drawImage(tiny, i, j, 1, 1, x, y, s, s);
        if (r(1) > 0.5) continue;
        l.globalCompositeOperation = 'source-atop';
        l.globalAlpha = 0.5;
        l.fillStyle = `hsl(${Math.floor(r(2) * 6) * 60} 80% 55%)`;
        l.fillRect(x, y, s, s);
      }
    l.restore();
  },
  smoke(layer, k, e) {
    if (k >= 1) return;
    const v = 1 - k;
    /* 煙先把圖的形狀佔滿，圖才從裡面透出來；離圖越遠越淡，一邊往上捲一邊收進來 */
    const { a, w, h, cell } = outlineOf(layer);
    const shape = new Uint8Array(a.length);
    for (let i = 0; i < a.length; i++) shape[i] = a[i]! > 0.4 ? 1 : 0;
    const off = distanceField(shape, w, h);
    const u = e.u / cell;
    const cloud = loopCloud(e.seed + 5);
    const reach = u * (0.05 + 0.34 * v);
    const thick = hump(0.08 + k * 0.92) ** 0.7;
    const [r, g, b] = rgb(e.color);
    const smoke = field('smoke', w, h, (x, y, i, out, at) => {
      const d = off[i]! / reach;
      if (d >= 1) return;
      const [X, Y] = [x / u, y / u - k * 0.45];
      /* 雜訊再被另一層雜訊推歪，才有捲起來的樣子 */
      const bend = cloud(X * 0.6 + 0.2, Y * 0.6) - 0.5;
      const n =
        cloud(X * 0.8 + bend * 0.7, Y * 0.8 - bend * 0.5) * 0.65 +
        cloud(X * 1.9, Y * 1.9 + bend) * 0.35;
      const o = clamp01((n - 0.34 - 0.24 * d) * 4.5) * (1 - d ** 2) * thick;
      if (o <= 0) return;
      const lit = clamp01((n - 0.36) * 2.6);
      out[at] = lerp(r * 0.55, Math.min(255, r * 1.35), lit);
      out[at + 1] = lerp(g * 0.55, Math.min(255, g * 1.35), lit);
      out[at + 2] = lerp(b * 0.58, Math.min(255, b * 1.35), lit);
      out[at + 3] = 255 * o * 0.92;
    });
    keep(layer, reveal('cloud', layer, e.seed, clamp01((k - 0.3) / 0.62), 0.4, 0.1).mask);
    const l = ctxOf(layer);
    l.save();
    l.imageSmoothingQuality = 'high';
    l.drawImage(smoke, 0, 0, layer.width, layer.height);
    l.restore();
  },
  freeze(layer, k, e) {
    if (k >= 1) return;
    const src = copyOf(e.pool, 'slices', layer);
    const ice = copyOf(e.pool, 'recolor', layer);
    const i0 = ctxOf(ice);
    i0.globalCompositeOperation = 'source-atop';
    i0.globalAlpha = 0.72;
    i0.fillStyle = e.color;
    i0.fillRect(0, 0, ice.width, ice.height);
    const { x: bx, y: by, w, h } = boxOf(layer, e);
    const n = 9;
    const [cw, ch] = [w / n, h / n];
    /* 格子的角各自歪一點，拼起來才像結晶 */
    const corner = (i: number, j: number): [number, number] => [
      bx + (i + (hashUnit(e.seed, i * 31 + j, 230) - 0.5) * 0.8) * cw,
      by + (j + (hashUnit(e.seed, i * 31 + j, 231) - 0.5) * 0.8) * ch,
    ];
    const layerOut = e.pool.get('both', layer.width, layer.height);
    const x = ctxOf(layerOut);
    for (let j = -1; j <= n; j++)
      for (let i = -1; i <= n; i++) {
        const [a, b, c, d] = [
          corner(i, j),
          corner(i + 1, j),
          corner(i + 1, j + 1),
          corner(i, j + 1),
        ];
        for (const [half, tri] of [
          [a, b, d],
          [b, c, d],
        ].entries()) {
          const r = (ch2: number) => hashUnit(e.seed, (j + 1) * 41 + (i + 1) * 2 + half, 232 + ch2);
          /* 從下面往上結冰 */
          const turn = 0.75 * (1 - (j + 1) / (n + 1)) + 0.25 * r(0);
          const t = k * 1.6 - turn;
          const grow = clamp01(t / 0.22);
          if (grow <= 0) continue;
          const frost = 1 - clamp01((t - 0.3) / 0.3);
          const mx = (tri[0]![0] + tri[1]![0] + tri[2]![0]) / 3;
          const my = (tri[0]![1] + tri[1]![1] + tri[2]![1]) / 3;
          x.save();
          x.beginPath();
          for (const [m, [px, py]] of tri.entries()) {
            const g = grow * 1.02;
            const [X, Y] = [mx + (px - mx) * g, my + (py - my) * g];
            m ? x.lineTo(X, Y) : x.moveTo(X, Y);
          }
          x.closePath();
          x.save();
          x.clip();
          x.drawImage(src, 0, 0);
          x.globalAlpha = frost;
          x.drawImage(ice, 0, 0);
          x.globalCompositeOperation = 'source-atop';
          x.globalAlpha = frost * 0.55 * r(1);
          x.fillStyle = r(2) < 0.6 ? '#ffffff' : '#2f6fa8';
          x.fillRect(mx - cw * 1.5, my - ch * 1.5, cw * 3, ch * 3);
          x.restore();
          x.globalCompositeOperation = 'source-atop';
          x.globalAlpha = frost * 0.8;
          x.strokeStyle = '#ffffff';
          x.lineWidth = Math.max(0.5, e.u * 0.003);
          x.stroke();
          x.restore();
        }
      }
    put(layer, (l) => {
      l.drawImage(layerOut, 0, 0);
      /* 快結束時三角形之間的細縫補滿 */
      l.globalAlpha = clamp01((k - 0.85) / 0.15);
      l.drawImage(src, 0, 0);
    });
  },
  motif(layer, k, e) {
    if (k >= 1) return;
    /* 圖案聚到哪裡，那裡的圖就慢慢出來 */
    keep(layer, reveal('cloud', layer, e.seed, clamp01((k - 0.25) / 0.75), 0.25, 0.1).mask);
    const { x: bx, y: by, w, h } = boxOf(layer, e);
    const order = orderOf('cloud', e.seed, layer.width / layer.height, 24);
    const path = new Path2D(popShapePath(e.motif));
    const l = ctxOf(layer);
    l.save();
    const n = 120;
    for (let i = 0; i < n; i++) {
      const r = (c: number) => hashUnit(e.seed, i, 240 + c);
      const [u, v] = [r(0), r(1)];
      const [tx, ty] = [bx + u * w, by + v * h];
      const at = order[Math.min(23, Math.floor(v * 24)) * 24 + Math.min(23, Math.floor(u * 24))]!;
      /* 每一片在自己那塊圖出來之前飛到，之後縮小消失 */
      const life = clamp01((k - at * 0.5 - 0.06 * r(9)) / 0.44);
      if (life <= 0 || life >= 1) continue;
      const go = 1 - (1 - Math.min(1, life / 0.7)) ** 3;
      const away = 1 - go;
      const a = r(2) * TAU + away * 2.2;
      const x = tx + Math.cos(a) * away * e.u * 0.42;
      const y = ty + Math.sin(a) * away * e.u * 0.34 - away * e.u * 0.12;
      const s = (e.u * (0.07 + 0.08 * r(3)) * (1 - clamp01((life - 0.7) / 0.3))) / 100;
      l.save();
      l.translate(x, y);
      l.rotate((r(4) - 0.5) * 2.4 + away * 3 * (r(5) - 0.5));
      l.scale(s * (0.55 + 0.45 * Math.abs(Math.cos(life * 7 + r(6) * TAU))), s);
      l.globalAlpha = clamp01(life * 7);
      l.fillStyle = mix(e.color, r(7) < 0.5 ? '#ffffff' : '#000000', 0.28 * r(8));
      l.fill(path, 'evenodd');
      l.restore();
    }
    l.restore();
  },
} satisfies Partial<Record<EntryId, Op>>;
