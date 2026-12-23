/** 暗爪：三道爪痕把畫面撕開，底下是黑夜與另一張紙；再按一次天亮（改寫自 Moveset UI 的 Dark mode，MIT）。自給自足。 */
import type { Core } from '../core';
import type { Move, MoveData, PlayState } from '../types';

export function claw(K: Core, d: MoveData): Move {
  const { C, clamp, hex } = K;
  const NIGHT = hex('#0d0c14');
  /* 深色主題也要有白天可以撕 */
  const noon = K.dark ? hex('#ffffff') : 0;
  const RIP = 520;
  const NIGHT_MS = 240 + RIP;
  const DAWN_MS = Math.round(RIP * 1.35);
  const SW = 132;
  const SY = 44;
  const CX = 142;
  const CW = 158;
  const CH = 90;
  const CY = 2;
  const w = K.W;
  const h = K.H;
  const R = d.ramp === 'auto' ? null : K.RAMPS[d.ramp];
  const RIM = R ? [R[2]!, R[5]!] : [hex('#e0a6f5'), hex('#8a3fb0')];
  const DAWN = ['#fffef2', '#fff3b8', '#ffd24a', '#f67b30', '#d8477b'].map(hex);
  const pages = [0, 1].map((i) => d.items[i] ?? { text: '', note: '' });
  const at = (x: number, y: number, c: number) => {
    K.data[y * w + x] = c;
  };
  const scene = (night: boolean, knob: number) => {
    const c = K.pal();
    const page = pages[night ? 1 : 0]!;
    K.panel(CX, CY, CW, CH, false, 3);
    K.text(K.cut(page.text, CW - 20, 1), CX + 10, CY + 8, c.fg, { bold: 1 });
    K.rect(CX + 10, CY + 23, 16, 2, '#e63a3f');
    for (const [i, s] of K.wrap(page.note, CW - 20, 4).entries())
      K.text(s, CX + 10, CY + 29 + i * 14, c.soft);
    K.panel(0, SY, SW, 29, false, 3);
    K.text(K.cut(d.name, SW - 62), 10, SY + 7, c.fg);
    const X = SW - 47;
    K.box(X, SY + 5, 39, 18, c.ink, 3);
    K.box(X + 1, SY + 6, 37, 16, knob > 0.5 ? '#4a2478' : '#bfe4ff', 3);
    if (knob > 0.5)
      for (const [a, b] of [
        [7, 9],
        [13, 15],
        [5, 16],
      ] as const)
        K.rect(X + a, SY + b, 1, 1, '#d8ccf4');
    else {
      K.rect(X + 24, SY + 14, 9, 2, '#ffffff');
      K.rect(X + 26, SY + 12, 5, 2, '#ffffff');
    }
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 16; i++) {
        const r = Math.hypot(i - 7.5, j - 7.5);
        if (r > 7.6) continue;
        const moon = Math.hypot(i - 11, j - 5) > 5.6;
        K.p(
          X + 2 + i + Math.round(knob * 20),
          SY + 6 + j,
          hex(
            r > 6.6
              ? '#241339'
              : knob > 0.5
                ? moon
                  ? '#fff3b8'
                  : '#8a7ab8'
                : i + j < 11
                  ? '#fff3b8'
                  : '#ffc928',
          ),
        );
      }
  };
  const plan = (s: PlayState) => {
    const night = s.mode !== 'day';
    const words = { 招: d.name };
    const px = K.OX + 165;
    const py = K.OY + 40;
    const dx = Math.cos(2.42);
    const dy = Math.sin(2.42);
    const LEN = Math.hypot(w, h) * 0.86;
    const GAP = 34;
    /** 爪痕：回傳每個點離裂口邊緣多深，大於 0 是裂開的地方 */
    const tears = (e: number, put: (x: number, y: number, c: number) => void) => {
      const open = clamp((e - 240) / RIP);
      const gape = open ** 3 * Math.hypot(w, h) * 0.7;
      const tip = [0, 1, 2].map((i) => clamp((e - 60 - i * 38) / 130));
      const wide = (i: number, k: number) =>
        k < 0 || k > 1
          ? open
            ? gape
            : -1
          : k < tip[i]! || tip[i]! >= 1
            ? Math.max(0, Math.sin(k * Math.PI)) ** 0.55 * (4.5 + 4 * clamp((e - 160) / 160)) + gape
            : -1;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const u = (x - px) * dx + (y - py) * dy;
          const v = (y - py) * dx - (x - px) * dy;
          let best = -9;
          for (let i = 0; i < 3; i++) {
            const o = v - (i - 1) * GAP;
            const m = wide(i, u / LEN + 0.5);
            if (m <= 0) continue;
            const j = Math.floor(u + 1024 + i * 97 + (o > 0 ? 311 : 0));
            best = Math.max(
              best,
              m -
                Math.abs(o) +
                (K.pick256(j) - 0.5) * 3 +
                (K.pick256(j >> 3) - 0.5) * 7 * clamp(open * 3),
            );
          }
          if (best > 0) put(x, y, best < 1.2 ? RIM[0]! : best < 3 ? RIM[1]! : NIGHT);
        }
      return { open, tip };
    };
    return {
      ms: night ? NIGHT_MS : DAWN_MS,
      says: (night
        ? [
            [0, K.fill(d.says[0] ?? '', words)],
            [NIGHT_MS + 900, K.fill(d.says[1] ?? '', words)],
          ]
        : [
            [0, K.fill(d.says[2] ?? '', words)],
            [DAWN_MS + 900, K.fill(d.says[3] ?? '', words)],
          ]) as [number, string][],
      cues: (night
        ? [
            [0, 'leap'],
            [130, 'slash'],
          ]
        : [
            [0, 'ready'],
            [60, 'sunburst'],
          ]) as [number, string][],
      draw(e: number, T: number) {
        const ms = night ? NIGHT_MS : DAWN_MS;
        const knob = e < 0 ? (night ? 0 : 1) : night ? 1 - Math.exp(-e / 55) : Math.exp(-e / 55);
        if (K.calm && e >= 0) {
          K.dark = night;
          if (night) K.data.fill(NIGHT);
          else if (noon) K.data.fill(noon);
          scene(night, knob);
          return;
        }
        if (night) {
          if (e >= ms) {
            K.data.fill(NIGHT);
            K.dark = true;
          } else {
            K.dark = false;
            if (noon) K.data.fill(noon);
          }
          const open = clamp((e - 240) / RIP);
          if (e > 60 && e < ms) tears(e, at);
          if (open >= 0.62) K.dark = true;
          scene(open >= 0.62, knob);
          if (e > 60 && open < 0.28) {
            const { tip } = tears(e, at);
            tip.forEach((k, i) => {
              if (k <= 0) return;
              const q = (k - 0.5) * LEN;
              const x = px - K.OX + dx * q - dy * (i - 1) * GAP;
              const y = py - K.OY + dy * q + dx * (i - 1) * GAP;
              if (k < 1)
                for (let j = 25; j >= 0; j--)
                  K.sq(
                    x - dx * j,
                    y - dy * j,
                    Math.max(1, Math.round(5 - j / 5)),
                    j < 8 ? C.core : RIM[0]!,
                  );
            });
          }
          for (let i = 0; i < 3; i++)
            K.each(e, 60 + i * 38, 190 + i * 38, 120, 0.7, 26 + i, (r, _k, age, n) => {
              const q = ((n * 1000) / 120 / 130 - 0.5) * LEN;
              K.fly(age, {
                x: px - K.OX + dx * q - dy * (i - 1) * GAP,
                y: py - K.OY + dy * q + dx * (i - 1) * GAP,
                vx: (r() - 0.5) * 160 - dy * 40,
                vy: (r() - 0.5) * 160,
                g: 200,
                l: 0.3 + r() * 0.4,
                c: RIM[Math.floor(r() * 2)]!,
                s: 1 + Math.floor(r() * 2),
              });
            });
          /* 暗處有眼睛 */
          if (e >= ms)
            [
              [24, 22],
              [150, 14],
              [302, 140],
              [96, 118],
            ].forEach(([x, y], i) => {
              const k = (e - ms - i * 170) / 1500;
              if (k < 0 || k >= 1) return;
              const o = Math.min(1, k * 7, (1 - k) * 7) * (Math.abs(k - 0.55) < 0.04 ? 0.15 : 1);
              const hh = Math.round((3 + (i % 3) * 0.5) * o);
              for (const sd of [-1, 1])
                for (let j = -hh; j <= hh; j++) {
                  const ww = Math.round(4 * Math.sqrt(1 - (j / (hh + 0.6)) ** 2));
                  for (let m = -ww; m <= ww; m++)
                    if (m * sd > -4 - j * 0.5)
                      K.p(
                        x! - K.OX + sd * 7 + m,
                        y! - K.OY + j - Math.round(m * sd * 0.3),
                        Math.abs(m) < 1 && Math.abs(j) < hh ? NIGHT : j < 0 ? C.yellow : C.gold,
                      );
                }
            });
          if (e < 0) K.cursor(-1, SY + 13, T);
          return;
        }
        /* 天亮：光從開關裡炸開 */
        if (noon) K.data.fill(noon);
        const day = Uint32Array.from(K.data);
        const kx = K.OX + SW - 36;
        const ky = K.OY + SY + 14;
        const k = clamp(e / ms);
        const far = Math.hypot(w, h) + 10;
        const r0 = e < 0 ? -99 : (k * k * 0.75 + k * 0.25) * far;
        if (e < ms) K.data.fill(NIGHT);
        if (e >= 0 && e < ms)
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
              const z = Math.hypot(x - kx, y - ky);
              if (z > r0 + 12) continue;
              const a = ((((Math.atan2(y - ky, x - kx) + T * 0.5) / 6.2832) * 22) % 1) + 1;
              const sp = Math.abs((a % 1) - 0.5) * 2;
              const m = r0 + (sp * sp - 0.4) * Math.min(18, r0 * 0.4) - z;
              if (m > 0)
                at(
                  x,
                  y,
                  m < 2
                    ? DAWN[4]!
                    : m < 5
                      ? DAWN[3]!
                      : m < 10
                        ? DAWN[2]!
                        : m < 16
                          ? DAWN[1]!
                          : day[y * w + x]!,
                );
            }
        const lit = e >= ms || r0 > far * 0.42;
        K.dark = !lit;
        scene(!lit, knob);
        if (e < 0) K.cursor(-1, SY + 13, T);
      },
    };
  };
  return {
    /* 深色主題從夜裡開始 */
    start: () => ({ pick: 0, on: [], typed: '', from: 0, to: 0, mode: d.amount ? 'day' : 'night' }),
    plan,
    hots: (s, e) => [
      {
        id: 'go',
        label: d.name,
        role: 'button',
        x: 0,
        y: SY,
        w: SW,
        h: 29,
        checked: (s.mode === 'night') === e >= 0,
      },
    ],
    act(_id, s, e, ms) {
      if (e >= 0 && e < ms) return null;
      return { s: e < 0 ? s : { ...s, mode: s.mode === 'night' ? 'day' : 'night' }, play: true };
    },
  };
}
