/** 把必殺技畫到畫布上。世界座標一律往右放，往左時整個鏡像（字除外）；往前時從畫面中間往外 */
import { PICTURE_FONT } from '@/core/vector';
import { charmPath } from '@/core/vector/charms';
import { alpha, createRandom, mix, type Pt, polygon, star as starPts } from '@/core/vector/kit';
import {
  actor,
  blurred,
  brushes,
  type Layer,
  layer,
  light,
  titleFrame,
  titleWriter,
} from '@/core/vector/stage';
import type { PictureClip } from '@/ui/PictureMotion';
import type { FinisherDoc } from './model';
import {
  charged,
  clamp01,
  easeInOut,
  easeOut,
  fadeAt,
  fired,
  flashAt,
  opened,
  PHASE,
  shakeAt,
  span,
} from './timeline';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const TAU = Math.PI * 2;
export const TITLE_FONT = 'Huninn';
const FONT = `"${TITLE_FONT}", ${PICTURE_FONT}`;
const words = titleWriter(FONT);

/** 魔法陣的外圈與內圈（兩層反方向轉），畫在邊長 2R 的方形裡 */
function circleLayers(d: FinisherDoc, R: number): { outer: Layer; inner: Layer } {
  const mark = new Path2D(charmPath(d.charm));
  const pale = mix(d.main, '#ffffff', 0.62);
  const other = mix(d.sub, '#ffffff', 0.5);
  const S = R * 2.3;
  const glow = (paint: (c: Ctx) => void): Layer => {
    const lines = layer(S, S, (c) => {
      c.translate(S / 2, S / 2);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      paint(c);
    });
    const soft = blurred(lines, 8);
    return layer(S, S, (c) => {
      c.globalAlpha = 0.9;
      for (let i = 0; i < 2; i++) c.drawImage(soft, 0, 0, S, S);
      c.globalAlpha = 1;
      c.drawImage(lines, 0, 0);
    });
  };
  const ring = (c: Ctx, r: number, w: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = w * (R / 260);
    c.beginPath();
    c.arc(0, 0, R * r, 0, TAU);
    c.stroke();
  };
  const outer = glow((c) => {
    ring(c, 0.98, 6, pale);
    ring(c, 0.92, 2.5, '#ffffff');
    ring(c, 0.7, 5, other);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.5 * (R / 260);
    for (let i = 0; i < 72; i++) {
      const a = (TAU * i) / 72;
      const r0 = i % 6 ? 0.89 : 0.86;
      c.beginPath();
      c.moveTo(Math.cos(a) * R * r0, Math.sin(a) * R * r0);
      c.lineTo(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92);
      c.stroke();
    }
    for (let i = 0; i < 12; i++) {
      c.save();
      c.rotate((TAU * i) / 12);
      c.translate(0, -R * 0.79);
      if (i % 2) {
        c.fillStyle = other;
        c.beginPath();
        c.arc(0, 0, R * 0.024, 0, TAU);
        c.fill();
        c.strokeStyle = '#ffffff';
        c.beginPath();
        c.arc(0, 0, R * 0.05, 0, TAU);
        c.stroke();
      } else {
        const k = (R * 0.13) / 100;
        c.scale(k, k);
        c.fillStyle = '#ffffff';
        c.fill(mark);
      }
      c.restore();
    }
  });
  const inner = glow((c) => {
    c.strokeStyle = pale;
    c.lineWidth = 4.5 * (R / 260);
    for (const turn of [-90, 90])
      c.stroke(new Path2D(polygon(starPts(0, 0, R * 0.7, 3, undefined, turn))));
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.5 * (R / 260);
    for (const turn of [-60, 0])
      c.stroke(new Path2D(polygon(starPts(0, 0, R * 0.62, 3, undefined, turn))));
    ring(c, 0.4, 4, '#ffffff');
    ring(c, 0.35, 2, other);
    for (let i = 0; i < 6; i++) {
      const a = (TAU * i) / 6 - TAU / 4;
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(Math.cos(a) * R * 0.7, Math.sin(a) * R * 0.7, R * 0.032, 0, TAU);
      c.fill();
    }
    const k = (R * 0.5) / 100;
    c.scale(k, k);
    c.fillStyle = pale;
    c.fill(mark);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 5;
    c.stroke(mark);
  });
  return { outer, inner };
}

export function finisherClip(d: FinisherDoc, image: ImageBitmap | null): PictureClip {
  const [W, H] = d.size.split('x').map(Number) as [number, number];
  const px = Math.min(W, H) / 720;
  const T = d.seconds;
  const front = d.aim === 'front';
  const R = H * (front ? 0.4 : 0.36);
  const O = front ? { x: W / 2, y: H * 0.45 } : { x: W * (W > H ? 0.27 : 0.3), y: H * 0.46 };
  const far = Math.hypot(W, H);
  const power = d.power / 100;
  const { outer, inner } = circleLayers(d, R);
  const { star, emblem } = brushes(d.charm);
  /* 很大的十字光：四角星放大會變成一塊白色，改用壓扁的光 */
  const glint = (ctx: Ctx, x: number, y: number, s: number, o: number) => {
    for (const [a, long, thin] of [
      [0, 1.7, 0.05],
      [Math.PI / 2, 1, 0.05],
      [Math.PI / 4, 0.55, 0.06],
      [-Math.PI / 4, 0.55, 0.06],
    ] as const) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.scale(1, thin);
      for (let i = 0; i < 2; i++) light(ctx, 0, 0, s * long, '#ffffff', Math.min(1, o));
      ctx.restore();
    }
  };
  const body =
    d.caster === 'none' || (d.caster === 'image' && !image)
      ? null
      : actor(
          { scale: d.scale * (front ? 0.8 : 0.72), main: d.main, sub: d.sub },
          d.caster === 'image' ? image : null,
          H,
          d,
        );
  const pale = mix(d.main, '#ffffff', 0.6);
  const hot = mix(d.main, '#ffffff', 0.86);
  const cool = mix(d.sub, '#ffffff', 0.35);
  const r = createRandom(`finisher-${d.seed}`);
  const many = (n: number) => Math.max(4, Math.round(n));
  const motes = Array.from({ length: 90 }, () => ({
    a: r.range(0, TAU),
    far: r.range(0.5, 1.25) * H,
    at: r.next(),
    size: r.range(3, 9) * px,
    hue: r.next(),
  }));
  const flecks = Array.from({ length: many(110 * power) }, () => ({
    x: r.next(),
    y: r.signed(),
    v: r.range(1.4, 3.4),
    len: r.range(0.06, 0.24) * W,
    w: r.range(1.5, 6) * px,
    a: r.range(0, TAU),
    size: r.range(12, 44) * px,
    turn: r.signed() * 3,
    hue: r.next(),
  }));
  const arrows = Array.from({ length: many(46 * power) }, () => ({
    y: r.signed(),
    fan: r.signed(),
    at: r.next(),
    len: r.range(0.1, 0.2) * W,
    w: r.range(5, 12) * px,
    a: r.range(0, TAU),
    hue: r.next(),
  }));
  const shards = Array.from({ length: many(64 * power) }, () => ({
    a: r.range(0, TAU),
    q: r.range(0.25, 1),
    size: r.range(14, 60) * px,
    turn: r.signed() * 5,
    hue: r.next(),
    /** 斬擊時第幾刀噴出來的 */
    at0: r.range(0, 0.2),
  }));
  const cuts = Array.from({ length: Math.max(3, Math.round(6 * power)) }, (_, i) => ({
    a: (i % 2 ? -1 : 1) * r.range(0.25, 0.95) + (i % 3 ? 0 : Math.PI / 2),
    x: r.signed() * 0.06 * W,
    y: r.signed() * 0.08 * H,
    len: r.range(0.55, 0.85) * H,
    bend: (r.next() < 0.5 ? -1 : 1) * r.range(0.16, 0.34) * H,
  }));
  const skyStars = Array.from({ length: 120 }, () => ({
    x: r.range(0, W),
    y: r.range(0, H),
    s: r.range(0.6, 2.4) * px,
    o: r.range(0.2, 0.9),
    at: r.next(),
  }));
  const speed = Array.from({ length: 90 }, (_, i) => ({
    a: (TAU * (i + r.next() * 0.8)) / 90,
    in: r.range(0.34, 0.62),
    w: r.range(0.004, 0.02),
  }));
  const tone = (h: number) => (h < 0.4 ? '#ffffff' : h < 0.72 ? pale : cool);

  const backdrop: Layer | null =
    d.backdrop === 'none'
      ? null
      : layer(W, H, (c) => {
          const g = c.createRadialGradient(O.x, O.y, 0, O.x, O.y, far);
          const stops =
            d.backdrop === 'night'
              ? [mix(d.sub, '#120a2c', 0.62), '#0b0720', '#06040f']
              : d.backdrop === 'speed'
                ? ['#ffffff', mix(d.main, '#ffffff', 0.5), mix(d.sub, '#ffffff', 0.1)]
                : [
                    mix(d.main, '#ffffff', 0.5),
                    mix(d.main, '#ffffff', 0.12),
                    mix(d.sub, '#ffffff', 0.12),
                  ];
          stops.forEach((s, i) => {
            g.addColorStop(i * 0.5, s);
          });
          c.fillStyle = g;
          c.fillRect(0, 0, W, H);
        });

  /** 核心：最前面那個魔法陣的中間 */
  const n = d.circles;
  const place = (i: number, u: number) =>
    front
      ? { x: O.x, y: O.y, k: [1, 0.62, 1.42, 0.36][i]! }
      : { x: O.x + i * W * 0.075 * opened(u, i), y: O.y, k: [1, 0.74, 0.52, 0.34][i]! };
  const core = front ? { x: O.x, y: O.y } : { x: O.x + (n - 1) * W * 0.075 + W * 0.03, y: O.y };
  const target = front ? { x: O.x, y: O.y } : { x: W * 0.7, y: H * 0.46 };

  const circles = (ctx: Ctx, u: number) => {
    const gone = 1 - easeInOut(span(u, 0.82, PHASE.fade + 0.02));
    const kick = 1 + 0.12 * Math.exp(-Math.max(0, u - PHASE.fire) * 18) * (u >= PHASE.fire ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const o = opened(u, i);
      if (o <= 0 || gone <= 0) continue;
      const p = place(i, u);
      const s = R * 2.3 * p.k * (0.6 + 0.4 * o) * kick;
      const spin = (u * T * (i % 2 ? -0.5 : 0.42) + (1 - o) * 1.6) * (1 + charged(u) * 0.6);
      ctx.save();
      ctx.globalAlpha = o * gone;
      ctx.translate(p.x, p.y);
      if (!front) ctx.scale(0.34, 1);
      /* 一筆畫出來 */
      if (o < 1) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, s, -TAU / 4, -TAU / 4 + TAU * o);
        ctx.closePath();
        ctx.clip();
      }
      ctx.save();
      ctx.rotate(spin);
      ctx.drawImage(outer, -s / 2, -s / 2, s, s);
      ctx.restore();
      ctx.rotate(-spin * 1.5);
      ctx.drawImage(inner, -s / 2, -s / 2, s, s);
      ctx.restore();
    }
  };
  const charge = (ctx: Ctx, u: number) => {
    const c = charged(u);
    if (c <= 0) return;
    ctx.lineCap = 'round';
    for (const m of motes) {
      const p = (m.at + u * T * 1.15) % 1;
      if (m.at > c * 1.2) continue;
      const q = 1 - easeInOut(p);
      const swirl = m.a + (1 - q) * 1.5;
      const [x, y] = [
        core.x + Math.cos(swirl) * m.far * q,
        core.y + Math.sin(swirl) * m.far * q * 0.8,
      ];
      const [x1, y1] = [
        core.x + Math.cos(swirl - 0.12) * m.far * Math.min(1.1, q + 0.09),
        core.y + Math.sin(swirl - 0.12) * m.far * Math.min(1.1, q + 0.09) * 0.8,
      ];
      ctx.globalAlpha = Math.sin(Math.PI * p) * c;
      ctx.strokeStyle = tone(m.hue);
      ctx.lineWidth = m.size * 0.6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x, y);
      ctx.stroke();
      star(ctx, x, y, m.size * 2.2, '#ffffff', Math.sin(Math.PI * p) * c);
    }
    ctx.globalAlpha = 1;
    const beat = 1 + 0.07 * Math.sin(u * T * 26);
    const s = (34 + 170 * c) * px * beat * (0.7 + 0.3 * power);
    light(ctx, core.x, core.y, s * 2.2, d.main, 0.7 * c);
    light(ctx, core.x, core.y, s, '#ffffff', c);
    glint(ctx, core.x, core.y, s * 1.6, c);
  };
  /** 光束：頭從核心往前衝，邊緣有波動 */
  const beamPath = (half: number, head: number, u: number, k: number): Path2D => {
    const p = new Path2D();
    const N = 28;
    const edge = (i: number, side: number): Pt => {
      const q = i / N;
      const x = core.x + (head - core.x) * q;
      const grow = 0.32 + 0.68 * easeOut(q * 2.6);
      const ripple =
        1 +
        0.09 * Math.sin(q * 17 - u * T * 30 + side + k) +
        0.05 * Math.sin(q * 41 - u * T * 47 + k);
      const nose = head < W * 1.05 ? Math.sqrt(1 - Math.max(0, q - 0.86) / 0.14 + 1e-6) : 1;
      return [x, core.y + side * half * grow * ripple * nose];
    };
    for (let i = 0; i <= N; i++) p.lineTo(...(edge(i, -1) as [number, number]));
    for (let i = N; i >= 0; i--) p.lineTo(...(edge(i, 1) as [number, number]));
    p.closePath();
    return p;
  };
  const rings = (
    ctx: Ctx,
    x: number,
    y: number,
    u: number,
    from: number,
    f: number,
    count: number,
    reach: number,
    squash = 1,
  ) => {
    for (let k = 0; k < count; k++) {
      const p = span(u, from + k * 0.035, from + 0.2 + k * 0.05);
      if (p <= 0 || p >= 1) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(squash, 1);
      ctx.globalAlpha = (1 - p) * Math.min(1, f * 1.4);
      ctx.strokeStyle = k % 2 ? cool : '#ffffff';
      ctx.lineWidth = 22 * px * (1 - p) + 1;
      ctx.beginPath();
      ctx.arc(0, 0, reach * easeOut(p), 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  };
  const fire = (ctx: Ctx, u: number) => {
    const f = fired(u);
    if (f <= 0) return;
    const go = u - PHASE.fire;
    const t = go * T;
    const swell = 1 + 0.05 * Math.sin(t * 34);
    switch (d.kind) {
      case 'beam': {
        if (front) {
          const s = far * 0.62 * easeOut(go / 0.12) * f * swell * (0.75 + 0.25 * power);
          light(ctx, O.x, O.y, s * 1.35, d.main, 0.95);
          light(ctx, O.x, O.y, s, hot, 1);
          light(ctx, O.x, O.y, s * 0.72, '#ffffff', 1);
          ctx.lineCap = 'round';
          for (const k of flecks) {
            const q = (k.x + t * k.v * 0.6) % 1;
            const [a, b] = [q ** 2 * s * 1.5, (q ** 2 + 0.05 + q * 0.12) * s * 1.5];
            ctx.globalAlpha = f * Math.min(1, q * 2);
            ctx.strokeStyle = tone(k.hue);
            ctx.lineWidth = k.w * (0.5 + q * 2.4);
            ctx.beginPath();
            ctx.moveTo(O.x + Math.cos(k.a) * a, O.y + Math.sin(k.a) * a);
            ctx.lineTo(O.x + Math.cos(k.a) * b, O.y + Math.sin(k.a) * b);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
          rings(ctx, O.x, O.y, u, PHASE.fire, f, 5, far * 0.7);
          return;
        }
        const half = H * 0.17 * power * f * swell;
        const head = core.x + (W * 1.25 - core.x) * easeOut(go / 0.09);
        const g = ctx.createLinearGradient(0, core.y - half * 2.4, 0, core.y + half * 2.4);
        g.addColorStop(0, alpha(d.main, 0));
        g.addColorStop(0.5, alpha(d.main, 0.85));
        g.addColorStop(1, alpha(d.main, 0));
        ctx.fillStyle = g;
        ctx.fill(beamPath(half * 2.4, head, u, 0));
        ctx.fillStyle = d.sub;
        ctx.globalAlpha = 0.55 * f;
        ctx.fill(beamPath(half * 1.22, head, u, 2));
        ctx.globalAlpha = 1;
        ctx.fillStyle = pale;
        ctx.fill(beamPath(half, head, u, 0));
        ctx.fillStyle = hot;
        ctx.fill(beamPath(half * 0.74, head, u, 4));
        ctx.fillStyle = '#ffffff';
        ctx.fill(beamPath(half * 0.46, head, u, 7));
        /* 纏著光束的兩條帶子 */
        ctx.lineCap = 'round';
        for (const k of [0, 1]) {
          ctx.beginPath();
          for (let i = 0; i <= 60; i++) {
            const x = core.x + ((head - core.x) * i) / 60;
            const y =
              core.y +
              Math.sin(i * 0.36 - t * 24 + k * Math.PI) * half * 1.28 * Math.min(1, i / 10);
            ctx.lineTo(x, y);
          }
          ctx.globalAlpha = 0.9 * f;
          ctx.strokeStyle = k ? cool : '#ffffff';
          ctx.lineWidth = 9 * px * power;
          ctx.stroke();
        }
        for (const k of flecks) {
          const q = (k.x + t * k.v) % 1;
          const x = core.x + q * (W * 1.2 - core.x);
          if (x > head) continue;
          const y = core.y + k.y * half * 1.7;
          ctx.globalAlpha = f * 0.85;
          ctx.strokeStyle = tone(k.hue);
          ctx.lineWidth = k.w;
          ctx.beginPath();
          ctx.moveTo(x - k.len * 0.6, y);
          ctx.lineTo(x, y);
          ctx.stroke();
          if (k.hue > 0.7) emblem(ctx, x, y, k.size * 1.2, k.turn * t * 2, '#ffffff', f, d.main);
        }
        ctx.globalAlpha = 1;
        light(ctx, core.x, core.y, half * 2.6, '#ffffff', f);
        glint(ctx, core.x, core.y, half * 2.8, f);
        rings(ctx, core.x, core.y, u, PHASE.fire, f, 4, H * 0.5, 0.36);
        return;
      }
      case 'arrows': {
        for (const k of arrows) {
          const p = (k.at + t * 1.5) % 1;
          if (t * 1.5 < k.at) continue;
          ctx.save();
          let grow = 1;
          if (front) {
            const q = p ** 1.8;
            grow = 0.3 + q * 2.6;
            ctx.translate(O.x + Math.cos(k.a) * q * far * 0.7, O.y + Math.sin(k.a) * q * far * 0.7);
            ctx.rotate(k.a);
          } else {
            const spread = Math.atan2(k.fan * H * 0.34, W * 0.75);
            const x0 = O.x + (n - 1) * W * 0.05;
            const dist = p * W * 1.05;
            ctx.translate(
              x0 + Math.cos(spread) * dist,
              O.y + k.y * R * 0.7 + Math.sin(spread) * dist,
            );
            ctx.rotate(spread);
          }
          ctx.globalAlpha = f * Math.min(1, p * 8);
          const L = k.len * grow;
          const w = k.w * grow * (0.7 + 0.3 * power);
          const g = ctx.createLinearGradient(-L * 1.5, 0, 0, 0);
          g.addColorStop(0, alpha(k.hue < 0.5 ? d.main : d.sub, 0));
          g.addColorStop(1, k.hue < 0.5 ? pale : cool);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(-L * 1.5, 0);
          ctx.lineTo(0, -w * 0.8);
          ctx.lineTo(0, w * 0.8);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(-L * 0.55, 0);
          ctx.lineTo(-w * 1.6, -w * 0.45);
          ctx.lineTo(-w * 2.2, -w * 1.7);
          ctx.lineTo(w * 2.2, 0);
          ctx.lineTo(-w * 2.2, w * 1.7);
          ctx.lineTo(-w * 1.6, w * 0.45);
          ctx.closePath();
          ctx.fill();
          light(ctx, 0, 0, w * 5, pale, 0.8);
          ctx.restore();
        }
        light(ctx, core.x, core.y, R * 0.8, '#ffffff', 0.7 * f);
        rings(ctx, core.x, core.y, u, PHASE.fire, f, 5, H * 0.55, front ? 1 : 0.36);
        return;
      }
      case 'storm': {
        light(ctx, core.x, core.y, R, hot, 0.8 * f);
        /* 遠的先畫：螺旋前後有深淺 */
        const list = flecks
          .map((k) => {
            const q = (k.x + t * k.v * 0.42) % 1;
            const a = k.a + q * 9 + t * 5;
            const wide = H * (0.05 + 0.4 * q) * (0.6 + 0.4 * power) * (0.5 + 0.5 * Math.abs(k.y));
            return front
              ? {
                  k,
                  q,
                  z: q,
                  x: O.x + Math.cos(k.a + q * 2.4 + t) * q ** 1.6 * far * 0.62,
                  y: O.y + Math.sin(k.a + q * 2.4 + t) * q ** 1.6 * far * 0.62,
                }
              : {
                  k,
                  q,
                  z: Math.sin(a),
                  x: core.x + q * (W * 1.15 - core.x),
                  y: core.y + Math.cos(a) * wide,
                };
          })
          .sort((a, b) => a.z - b.z);
        ctx.lineCap = 'round';
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          for (let i = 0; i <= 70; i++) {
            const q = i / 70;
            const a = q * 11 - t * 14 + (k * TAU) / 4;
            if (front)
              ctx.lineTo(
                O.x + Math.cos(a * 0.5) * q * far * 0.62,
                O.y + Math.sin(a * 0.5) * q * far * 0.62,
              );
            else
              ctx.lineTo(
                core.x + q * (W * 1.15 - core.x),
                core.y + Math.cos(a) * H * (0.04 + 0.36 * q) * (0.6 + 0.4 * power),
              );
          }
          ctx.globalAlpha = 0.34 * f;
          ctx.strokeStyle = k % 2 ? cool : pale;
          ctx.lineWidth = 24 * px;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        for (const { k, q, z, x, y } of list) {
          const s = k.size * (front ? 0.4 + q * 3.4 : 0.9 + q * 1.5 + z * 0.3);
          emblem(
            ctx,
            x,
            y,
            s,
            k.a + k.turn * t * 1.6,
            k.hue < 0.45 ? d.main : k.hue < 0.8 ? cool : '#ffffff',
            f * Math.min(1, q * 7) * (front ? 1 : 0.72 + 0.28 * z),
            '#ffffff',
          );
        }
        rings(ctx, core.x, core.y, u, PHASE.fire, f, 4, H * 0.5, front ? 1 : 0.36);
        return;
      }
      case 'burst': {
        const fly = front ? 1 : easeInOut(go / 0.05);
        const [x, y] = [core.x + (target.x - core.x) * fly, core.y + (target.y - core.y) * fly];
        if (fly < 1) {
          light(ctx, x, y, 200 * px, pale, 1);
          light(ctx, x, y, 90 * px, '#ffffff', 1);
          ctx.strokeStyle = hot;
          ctx.lineWidth = 34 * px;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(core.x + (x - core.x) * 0.3, y);
          ctx.lineTo(x, y);
          ctx.stroke();
          return;
        }
        const boom = PHASE.fire + (front ? 0 : 0.05);
        const p = easeOut(span(u, boom, boom + 0.22));
        const s = H * 0.52 * p * (0.7 + 0.3 * power);
        light(ctx, x, y, s * 1.7, d.main, 0.9 * f);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * 0.25);
        ctx.beginPath();
        for (let i = 0; i < 22; i++) {
          const a = (TAU * i) / 22;
          const len = s * (i % 2 ? 1.05 : 1.6) * (1 + 0.06 * Math.sin(t * 20 + i * 2));
          ctx.moveTo(Math.cos(a - 0.09) * s * 0.3, Math.sin(a - 0.09) * s * 0.3);
          ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
          ctx.lineTo(Math.cos(a + 0.09) * s * 0.3, Math.sin(a + 0.09) * s * 0.3);
        }
        ctx.fillStyle = hot;
        ctx.globalAlpha = f * 0.9;
        ctx.fill();
        ctx.restore();
        emblem(ctx, x, y, s * 1.35, t * -0.2, d.main, 0.95 * f, '#ffffff');
        light(ctx, x, y, s * 0.85, '#ffffff', f * (1 - 0.45 * span(u, boom + 0.1, 0.8)));
        rings(ctx, x, y, u, boom, f, 6, H * 0.85);
        for (const k of shards) {
          const q = easeOut(span(u, boom, boom + 0.14 + k.q * 0.2));
          emblem(
            ctx,
            x + Math.cos(k.a) * H * 0.8 * k.q * q,
            y + Math.sin(k.a) * H * 0.62 * k.q * q,
            k.size * (1.3 - q * 0.5),
            k.turn * q,
            tone(k.hue),
            f,
            k.hue < 0.4 ? d.main : '#ffffff',
          );
        }
        return;
      }
      case 'slash': {
        const hit = front ? { x: W / 2, y: H * 0.46 } : { x: W * 0.62, y: H * 0.46 };
        light(ctx, hit.x, hit.y, H * 0.5, d.main, 0.4 * f);
        const total = 0.24;
        cuts.forEach((k, i) => {
          const from = PHASE.fire + (total * i) / cuts.length;
          const p = easeOut(span(u, from, from + 0.045));
          if (p <= 0) return;
          const last = i === cuts.length - 1;
          const o =
            (1 - easeInOut(span(u, from + (last ? 0.2 : 0.08), from + (last ? 0.4 : 0.26)))) *
            Math.min(1, f * 2);
          if (o <= 0) return;
          const L = k.len * (last ? 1.45 : 1);
          ctx.save();
          ctx.translate(hit.x + k.x, hit.y + k.y);
          ctx.rotate(k.a);
          const crescent = (w: number): Path2D => {
            const q = new Path2D();
            const e = -L + 2 * L * p;
            q.moveTo(-L, 0);
            q.quadraticCurveTo((e - L) / 2, k.bend - w, e, 0);
            q.quadraticCurveTo((e - L) / 2, k.bend + w, -L, 0);
            return q;
          };
          const w = (last ? 58 : 34) * px * (0.6 + 0.4 * power) * (0.35 + 0.65 * o);
          ctx.globalAlpha = o * 0.55;
          ctx.fillStyle = i % 2 ? d.sub : d.main;
          ctx.fill(crescent(w * 2.4));
          ctx.globalAlpha = o;
          ctx.fillStyle = i % 2 ? cool : pale;
          ctx.fill(crescent(w * 1.4));
          ctx.fillStyle = '#ffffff';
          ctx.fill(crescent(w * 0.8));
          ctx.restore();
          star(
            ctx,
            hit.x + k.x,
            hit.y + k.y,
            130 * px * (1 - span(u, from + 0.02, from + 0.12)) * p,
            '#ffffff',
            o,
          );
        });
        for (const k of shards) {
          const q = easeOut(span(u, PHASE.fire + k.at0, PHASE.fire + k.at0 + 0.26));
          if (q <= 0) continue;
          emblem(
            ctx,
            hit.x + Math.cos(k.a) * H * 0.75 * k.q * q,
            hit.y + Math.sin(k.a) * H * 0.55 * k.q * q,
            k.size * (1.15 - q * 0.6),
            k.turn * q,
            tone(k.hue),
            f * (1 - q * 0.4),
            k.hue < 0.4 ? d.main : '#ffffff',
          );
        }
        return;
      }
    }
  };
  const person = (ctx: Ctx, u: number) => {
    if (!body) return;
    const show = easeOut(span(u, 0, 0.08));
    const f = fired(u);
    const x = front ? W / 2 : W * (W > H ? 0.135 : 0.16);
    const recoil = front ? 0 : -W * 0.012 * f;
    const h = body.h;
    const pad = H * 0.09;
    const top = H * (front ? 0.99 : 0.94) - h + pad - (1 - show) * -H * 0.05;
    ctx.save();
    ctx.globalAlpha = show * (0.45 + 0.55 * Math.max(charged(u), f));
    ctx.drawImage(body.glow, x + recoil - body.w * body.mid, top, body.w, h);
    ctx.globalAlpha = show;
    ctx.drawImage(body.body, x + recoil - body.w * body.mid, top, body.w, h);
    ctx.restore();
  };

  const render = (ctx: Ctx, t: number): void => {
    const u = clamp01(t / T);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    if (backdrop) {
      ctx.drawImage(backdrop, 0, 0, W, H);
      if (d.backdrop === 'night')
        for (const s of skyStars)
          star(
            ctx,
            s.x,
            s.y,
            s.s * 3.4,
            '#ffffff',
            s.o * (0.5 + 0.5 * Math.sin(TAU * (s.at + u * 4))),
          );
    }
    const q = d.shake ? shakeAt(u) * 15 * px : 0;
    ctx.save();
    ctx.translate(Math.sin(t * 91) * q, Math.cos(t * 77) * q);
    if (d.aim === 'left') {
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
    }
    if (d.backdrop === 'speed' || d.backdrop === 'bright') {
      const push = 0.06 * Math.sin(t * 23) - 0.16 * fired(u);
      ctx.beginPath();
      for (const s of speed) {
        const a = s.a + (d.backdrop === 'bright' ? u * 0.5 : 0);
        const r0 = far * Math.max(0.12, s.in + push) * (d.backdrop === 'bright' ? 0.5 : 1);
        ctx.moveTo(O.x + Math.cos(a) * r0, O.y + Math.sin(a) * r0);
        ctx.lineTo(O.x + Math.cos(a - s.w) * far * 1.2, O.y + Math.sin(a - s.w) * far * 1.2);
        ctx.lineTo(O.x + Math.cos(a + s.w) * far * 1.2, O.y + Math.sin(a + s.w) * far * 1.2);
      }
      ctx.fillStyle = d.backdrop === 'speed' ? mix(d.sub, '#1c0a30', 0.55) : '#ffffff';
      ctx.globalAlpha = d.backdrop === 'speed' ? 0.85 : 0.4;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    light(ctx, O.x, O.y, R * 1.7, d.main, 0.34 * opened(u, 0) * (1 - span(u, 0.85, 0.95)));
    if (front) {
      circles(ctx, u);
      person(ctx, u);
      charge(ctx, u);
    } else {
      person(ctx, u);
      circles(ctx, u);
      charge(ctx, u);
    }
    fire(ctx, u);
    ctx.restore();
    /* 閃白 */
    const w = flashAt(u) * (d.flash ? 0.9 : 0.22);
    if (w > 0.01) {
      if (d.backdrop === 'none') light(ctx, W / 2, H / 2, far * 0.6, '#ffffff', Math.min(1, w));
      else {
        ctx.globalAlpha = Math.min(1, w);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }
    }
    /* ---- 字 ---- */
    const deep = mix(d.sub, '#22093c', 0.6);
    if (d.shout.trim()) {
      const o = Math.min(span(u, 0.1, 0.16), 1 - span(u, PHASE.fire - 0.04, PHASE.fire));
      if (o > 0) {
        ctx.save();
        ctx.globalAlpha = o;
        words(
          ctx,
          d.shout.trim(),
          W / 2,
          H * 0.9 + (1 - easeOut(span(u, 0.1, 0.18))) * 16 * px,
          42 * px,
          '#ffffff',
          [[deep, 12 * px]],
          W * 0.9,
        );
        ctx.restore();
      }
    }
    const letters = [...d.name.trim()];
    if (letters.length && u > PHASE.name) {
      const size = Math.min(150 * px, (W * 0.86) / letters.length);
      const y = H * 0.8;
      const x0 = W / 2 - ((letters.length - 1) * size * 1.02) / 2;
      const g = ctx.createLinearGradient(0, -size / 2, 0, size / 2);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.42, mix(d.main, '#ffffff', 0.5));
      g.addColorStop(0.5, d.main);
      g.addColorStop(1, mix(d.main, d.sub, 0.7));
      letters.forEach((c, i) => {
        const p = easeOut(span(u, PHASE.name + i * 0.016, PHASE.name + 0.045 + i * 0.016));
        if (p <= 0) return;
        ctx.save();
        ctx.globalAlpha = p;
        ctx.translate(x0 + i * size * 1.02, y + (i % 2 ? 5 : -5) * px);
        ctx.transform(1, 0, -0.16, 1, 0, 0);
        ctx.scale(2.4 - 1.4 * p, 2.4 - 1.4 * p);
        words(
          ctx,
          c,
          0,
          0,
          size,
          g,
          [
            [deep, size * 0.24],
            ['#ffffff', size * 0.14],
          ],
          size * 1.4,
        );
        ctx.restore();
      });
      if (d.english.trim()) {
        const o = easeOut(span(u, PHASE.name + 0.06, PHASE.name + 0.12));
        ctx.save();
        ctx.globalAlpha = o;
        words(
          ctx,
          d.english.trim(),
          W / 2 + (1 - o) * 50 * px,
          y + size * 0.72,
          34 * px,
          '#ffffff',
          [[deep, 10 * px]],
          W * 0.8,
        );
        ctx.restore();
      }
    }
    /* 透明的：最後整個淡出，疊在場景上不會突然消失 */
    if (!backdrop) {
      const o = 1 - fadeAt(u);
      if (o > 0) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = o;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, W, H);
      }
    }
    ctx.restore();
  };
  return {
    width: W,
    height: H,
    duration: T,
    loop: false,
    frame: () => titleFrame(W, H, FONT, [d.shout, d.name, d.english]),
    render,
  };
}
