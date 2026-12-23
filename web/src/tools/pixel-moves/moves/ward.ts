/** 結界：不該說的字飛過來，欄位外圍一圈蜂巢結界合起來把它撞碎（改寫自 Moveset UI 的 Email field，MIT）。自給自足。 */
import type { Core, Sprite } from '../core';
import type { Move, MoveData, PlayState } from '../types';

export function ward(K: Core, d: MoveData): Move {
  const { C, clamp, hex } = K;
  const W = 178;
  const H = 30;
  const Y = 50;
  const CX = W / 2;
  const CY = Y + H / 2;
  const TX = 214;
  const TW = 86;
  const FLIGHT = 300;
  const items = d.items;
  const tagY = (i: number) => 6 + i * 25;
  const TINT = ['#17a6c4', '#3f86ea', '#7a5cf0', '#c052d0', '#ea5aa4'].map(hex);
  const PALE = ['#a6f4f2', '#b4d6ff', '#cfc0ff', '#f0b8f4', '#ffc2de'].map(hex);
  const RED = ['#ffb3a3', '#e63a3f', '#9c1f3d'].map(hex);
  const R = K.RAMPS[d.ramp === 'auto' ? 'ward' : d.ramp] ?? K.RAMPS.ward!;
  /* 結界是欄位的外框往外推：d 是離邊緣多遠，u 是沿著邊緣走了多遠 */
  const IN = 2;
  const OUT = 13;
  const RC = 3;
  const hx = W / 2;
  const hy = H / 2;
  const outline = (px: number, py: number) => {
    const ex = hx - RC;
    const ey = hy - RC;
    const qx = px - clamp(px, -ex, ex);
    const qy = py - clamp(py, -ey, ey);
    const ro = RC + 8;
    const q = (ro * Math.PI) / 2;
    let u: number;
    if (!qx && qy <= 0) u = px + ex;
    else if (qx > 0 && qy < 0) u = 2 * ex + ro * Math.atan2(qx, -qy);
    else if (qx > 0 && !qy) u = 2 * ex + q + py + ey;
    else if (qx > 0) u = 2 * ex + q + 2 * ey + ro * Math.atan2(qy, qx);
    else if (!qx) u = 2 * ex + 2 * q + 2 * ey + ex - px;
    else if (qy > 0) u = 4 * ex + 2 * q + 2 * ey + ro * Math.atan2(-qx, qy);
    else if (!qy) u = 4 * ex + 3 * q + 2 * ey + ey - py;
    else u = 4 * ex + 3 * q + 4 * ey + ro * Math.atan2(-qy, -qx);
    return { d: Math.hypot(qx, qy) - RC, u, per: 4 * ex + 4 * ey + 4 * q };
  };
  let shell: { x: number; y: number; d: number; u: number; edge: boolean; cell: number }[] | null =
    null;
  const per = outline(0, -hy).per;
  const cells = () => {
    if (shell) return shell;
    shell = [];
    for (let y = -hy - OUT - 1; y < hy + OUT + 1; y++)
      for (let x = -hx - OUT - 1; x < hx + OUT + 1; x++) {
        const o = outline(x + 0.5, y + 0.5);
        if (o.d < IN || o.d >= OUT) continue;
        let a = 1e9;
        let b = 1e9;
        let mx = 0;
        let my = 0;
        const r = Math.round((y + 0.5) / 7);
        for (let j = r - 1; j <= r + 1; j++)
          for (let k = -1; k <= 1; k++) {
            const off = (j & 1) * 4;
            const qx = (Math.round((x + 0.5 - off) / 8) + k) * 8 + off;
            const e = Math.hypot(x + 0.5 - qx, y + 0.5 - j * 7);
            if (e < a) {
              b = a;
              a = e;
              mx = qx;
              my = j * 7;
            } else if (e < b) b = e;
          }
        shell.push({
          x,
          y,
          d: o.d,
          u: o.u,
          edge: b - a < 1.15,
          cell: outline(mx + 0.01, my + 0.01).u,
        });
      }
    return shell;
  };
  const gap = (a: number, b: number) => {
    const z = Math.abs(a - b) % per;
    return Math.min(z, per - z);
  };
  /** 從 (x0, y0) 飛向欄位，在哪裡碰到結界 */
  const meet = (x0: number, y0: number, seed: number) => {
    const tx = CX + hx - 6;
    const ty = CY + (K.pick256(seed) - 0.5) * 16;
    for (let i = 0; i <= 400; i++) {
      const x = x0 + ((tx - x0) * i) / 400;
      const y = y0 + ((ty - y0) * i) / 400;
      const o = outline(x - CX, y - CY);
      if (o.d < OUT + 6) {
        const nx = outline(x - CX + 0.5, y - CY).d - outline(x - CX - 0.5, y - CY).d;
        const ny = outline(x - CX, y - CY + 0.5).d - outline(x - CX, y - CY - 0.5).d;
        return { x, y, u: o.u, a: Math.atan2(ny, nx) };
      }
    }
    return { x: tx, y: ty, u: 0, a: 0 };
  };
  const wordSprite = (s: string): Sprite => {
    const t = K.cut(s || '？', 66, 1);
    const z = Array.from(t).length <= 2 ? 2 : 1;
    const w = K.width(t, 1) * z + 6;
    const h = 12 * z + 6;
    return K.sprite(w, h, () => {
      for (const [a, b] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
        [2, 2],
        [1, 2],
        [2, 1],
      ] as const)
        K.text(t, 2 + a, 2 + b, C.ink, { bold: 1, z });
      K.text(t, 3, 3, RED[2]!, { bold: 1, z });
      K.text(t, 2, 2, RED[1]!, { bold: 1, z });
    });
  };
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const plan = (s: PlayState) => {
    const open = s.mode === 'open';
    const list =
      s.mode === 'one'
        ? [{ t: items[s.pick]?.text ?? '', x: TX + 20, y: tagY(s.pick) + 10, tag: s.pick }]
        : s.mode === 'say'
          ? [{ t: s.typed, x: 270, y: -14, tag: -1 }]
          : open
            ? []
            : items.map((it, i) => ({ t: it.text, x: TX + 20, y: tagY(i) + 10, tag: i }));
    const shots = list.map((o, i) => ({
      ...o,
      m: meet(o.x, o.y, i * 41 + 5),
      t0: 120 + i * 900,
      spr: wordSprite(o.t),
    }));
    const last = shots.length ? shots[shots.length - 1]!.t0 + FLIGHT : 0;
    const down = last + 1000;
    const words = (t: string) => ({ 招: d.name, 名: d.a, 詞: t });
    return {
      ms: open ? 600 : last + 420,
      says: open
        ? ([[0, K.fill(d.says[1] ?? '', words(s.typed))]] as const)
        : shots.map(
            (o) => [o.t0 + FLIGHT, K.fill(d.says[0] ?? '', words(o.t))] as [number, string],
          ),
      cues: open
        ? ([[0, 'sunburst']] as const)
        : shots.flatMap(
            (o) =>
              [
                [o.t0 - 90, 'leap'],
                [o.t0 + FLIGHT, 'ping'],
                [o.t0 + FLIGHT, 'shatter'],
              ] as [number, string][],
          ),
      draw(e: number, T: number) {
        const c = K.pal();
        const hits = shots.map((o) => ({ u: o.m.u, e: e - o.t0 - FLIGHT }));
        let jolt = 0;
        for (const x of hits) if (x.e >= 0) jolt = Math.max(jolt, clamp(1 - x.e / 200));
        const [jx, jy] = K.quake(T, jolt);
        /* 右邊的字卡 */
        items.forEach((it, i) => {
          const o = shots.find((v) => v.tag === i);
          const lit = !!o && e >= o.t0 - 120 && e < o.t0 + 60;
          const y = tagY(i) + (lit ? 1 : 0);
          K.panel(TX, y, TW, 20, lit);
          const t = K.cut(it.text, TW - 14);
          K.text(t, TX + Math.round((TW - K.width(t)) / 2), y + 3, '#e63a3f');
        });
        /* 欄位 */
        const fx = jx - Math.round(jolt * 2);
        const fy = Y + jy;
        const good = open && e >= 0 ? clamp(e / 420) : 0;
        K.panel(fx, fy, W, H, false, 3);
        K.rect(fx + 3, fy + 3, W - 6, 2, c.edge);
        if (good >= 1) {
          K.box(fx, fy, W, H, '#2fa35a', 3);
          K.box(fx + 2, fy + 2, W - 4, H - 4, c.face);
        } else if (good > 0) {
          const n = Math.floor(2 * (W + H) * good);
          for (let i = 0; i < n; i++) {
            const [x, y] =
              i < W
                ? [i, 0]
                : i < W + H
                  ? [W - 1, i - W]
                  : i < 2 * W + H
                    ? [W - 1 - (i - W - H), H - 1]
                    : [0, H - 1 - (i - 2 * W - H)];
            K.rect(
              fx + Math.min(W - 2, x),
              fy + Math.min(H - 2, y),
              2,
              2,
              n - i < 26 ? '#f6ffc4' : '#2fa35a',
            );
          }
        }
        const lab = K.cut(d.a, 62);
        const lw = lab ? K.width(lab) + 8 : 0;
        if (lab) K.text(lab, fx + 9, fy + 8, c.soft);
        const v = s.typed;
        let shown = v || d.b;
        while (v && K.width(shown) > W - 48 - lw) shown = shown.slice(1);
        K.text(v ? shown : K.cut(shown, W - 48 - lw), fx + 9 + lw, fy + 8, v ? c.fg : c.soft);
        if (v && !open && Math.floor(T * 2) % 2 === 0)
          K.rect(fx + 10 + lw + K.width(shown), fy + 8, 1, 13, '#7a5cf0');
        const bx = fx + W - 30;
        const by = fy + 5;
        const ok = open && e >= 0;
        K.box(bx, by, 24, 20, ok ? '#2fa35a' : c.fg);
        if (!ok) K.box(bx + 1, by + 1, 22, 16, c.sel, 1);
        if (ok) {
          for (let i = 0; i < 4; i++) K.rect(bx + 7 + i, by + 9 + i, 2, 2, '#ffffff');
          for (let i = 0; i < 7; i++) K.rect(bx + 10 + i, by + 12 - i, 2, 2, '#ffffff');
        } else {
          K.rect(bx + 6, by + 8, 9, 2, c.fg);
          for (let i = 0; i < 4; i++) K.rect(bx + 13 + i, by + 5 + i, 2, 8 - 2 * i, c.fg);
        }
        if (open && e >= 0) K.twinkle(e, 0, Y, W, H, 4);
        if (e < 0 || !shots.length) return;
        /* 結界 */
        const s0 = (e - shots[0]!.t0) / 1000;
        let wall = s0 < 0 ? 0 : 1 - Math.exp(-15 * s0);
        if (wall > 0.985) wall = 1;
        if (e > down) wall = Math.exp((-9 * (e - down)) / 1000);
        if (wall > 0.02) {
          const reach = wall * (per / 2 + 6);
          const own = d.ramp === 'auto' ? null : R;
          const line = own ? [own[3]!, own[4]!, own[5]!, own[4]!, own[3]!] : K.dark ? PALE : TINT;
          const fill = own ? [own[1]!, own[2]!, own[2]!, own[2]!, own[1]!] : K.dark ? TINT : PALE;
          const live = hits.filter((q) => q.e >= 0 && q.e < 620);
          for (const z of cells()) {
            const g = gap(z.cell, shots[0]!.m.u);
            if (g > reach) continue;
            const i = Math.min(
              4,
              Math.floor((0.5 + 0.5 * Math.sin((z.u / per) * 12.566 - T * 1.6)) * 5),
            );
            let hot = reach - g < 7 && wall < 0.97;
            for (const q of live) {
              const o = gap(z.cell, q.u);
              if ((Math.abs(o - q.e * 0.34) < 11 && q.e < 560) || (o < 9 && q.e < 240)) hot = true;
            }
            const x = fx + CX + z.x;
            const y = CY + jy + z.y;
            if (z.d > OUT - 1.6 || z.edge) K.p(x, y, hot && K.dark ? C.core : line[i]!);
            else if (hot) K.p(x, y, K.dark ? line[i]! : fill[i]!);
            else if (((z.d - IN) / (OUT - IN)) * 0.6 + 0.08 > K.dot(z.x, z.y)) K.p(x, y, fill[i]!);
          }
        }
        for (const [n, o] of shots.entries()) {
          const q = e - o.t0;
          if (q < 0) continue;
          const k = q / FLIGHT;
          const { m, spr } = o;
          if (k >= 1) {
            const w = q - FLIGHT;
            if (w < 200)
              K.orb(m.x - Math.cos(m.a) * 6, m.y - Math.sin(m.a) * 6, 9 * (1 - w / 200), T, R, 13);
            K.burst(w, 90, 60 + n, (r) => {
              const v = 50 + r() * 130;
              const a = m.a + (r() - 0.5) * 2;
              return {
                x: m.x + (r() - 0.3) * spr.w * 0.7,
                y: m.y + (r() - 0.5) * spr.h,
                vx: Math.cos(a) * v,
                vy: Math.sin(a) * v - 40,
                g: 330,
                l: 0.45 + r() * 0.5,
                c: RED[Math.floor(r() * 3)]!,
                s: 1 + Math.floor(r() * 3),
              };
            });
            continue;
          }
          const z = k * k * 0.55 + k * 0.45;
          const x = o.x + (m.x + spr.w / 2 - 6 - o.x) * z;
          const y = o.y + (m.y - o.y) * z;
          const L = Math.hypot(m.x - o.x, m.y - o.y) || 1;
          const ux = (m.x - o.x) / L;
          const uy = (m.y - o.y) / L;
          for (let i = 0; i < 46 * k + 6; i++)
            for (let w = -6; w <= 6; w++) {
              const px = Math.round(x - ux * (i + spr.w / 2) - uy * w);
              const py = Math.round(y - uy * (i + spr.w / 2) + ux * w);
              if (
                (px + py) & 1 &&
                (((w * 7 + 91) * 13) % 11) / 11 > i / 52 &&
                Math.abs(w) < 7 - i * 0.06
              )
                K.p(px, py, i < 14 ? RED[1]! : RED[2]!);
            }
          K.blit(spr, x, y + spr.h / 2);
        }
      },
    };
  };
  return {
    start: () => ({ pick: 0, on: [], typed: '', from: 0, to: 0, mode: '' }),
    plan,
    hots: (s) =>
      s.mode === 'open'
        ? []
        : [
            { id: 'text', label: d.a || d.name, role: 'text', x: 0, y: Y, w: W - 32, h: H },
            { id: 'go', label: d.name, role: 'button', x: W - 32, y: Y, w: 32, h: H },
            ...items.map((it, i) => ({
              id: `tag${i}`,
              label: it.text,
              role: 'button' as const,
              x: TX,
              y: tagY(i),
              w: TW,
              h: 21,
            })),
          ],
    act(id, s, _e, _ms, value) {
      if (id === 'text')
        return {
          s: { ...s, typed: (value ?? '').slice(0, 24), mode: s.mode === 'one' ? 'one' : s.mode },
          play: false,
        };
      if (id.startsWith('tag'))
        return { s: { ...s, pick: Number(id.slice(3)), mode: 'one' }, play: true };
      if (!s.typed.trim()) return null;
      return { s: { ...s, mode: d.c.trim() && same(s.typed, d.c) ? 'open' : 'say' }, play: true };
    },
  };
}
