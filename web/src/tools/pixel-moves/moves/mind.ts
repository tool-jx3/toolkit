/** 念力：整份名單浮起來，互相讓路，照數字放回去（改寫自 Moveset UI 的 Sort，MIT）。自給自足。 */
import type { Core, Sprite } from '../core';
import type { Move, MoveData, PlayState } from '../types';

export function mind(K: Core, d: MoveData): Move {
  const { clamp, hex } = K;
  const LX = 150;
  const LW = 150;
  const items = d.items;
  const n = items.length;
  const STEP = n > 5 ? 17 : n > 4 ? 19 : 22;
  const RH = STEP - 2;
  const LY = Math.round((96 - n * STEP) / 2);
  const BY = 52;
  const FLY = 760;
  const PUT = 540 + FLY;
  const END = PUT + (n - 1) * 80 + 170;
  const M = ['#fff2fb', '#ffb3e0', '#f266b5', '#b8359a', '#5c1c74'].map(hex);
  const GOLD = [hex('#e08a1c'), hex('#ffd24a')];
  const tint = ['#3b7be0', '#e63a3f', '#e08a1c', '#2fa35a', '#8a5cd0', '#d04a90'];
  const h = K.hue(d.hue);
  const name = K.cut(d.name, 78, 1);
  const bw = K.buttonWidth(name);
  const value = (i: number) => {
    const m = /-?\d+(\.\d+)?/.exec(items[i]!.note);
    return m ? Number(m[0]) : -1e9;
  };
  const sorted = (order: number[], up: boolean) =>
    [...order].sort(
      (a, b) =>
        (up ? value(a) - value(b) : value(b) - value(a)) || order.indexOf(a) - order.indexOf(b),
    );
  const drawRow = (x: number, y: number, i: number) => {
    K.row(x, y, LW, RH, false, items[i]!.text, items[i]!.note, 24);
    const t = y + Math.round((RH - 13) / 2);
    K.rect(x + 8, t, 9, 11, K.pal().ink);
    K.rect(x + 9, t + 1, 7, 9, tint[i % 6]!);
    K.rect(x + 11, t + 3, 3, 3, '#ffffff');
    K.rect(x + 10, t + 7, 5, 2, '#ffffff');
  };
  const aura = (
    x: number,
    y: number,
    w: number,
    hh: number,
    k: number,
    T: number,
    seed: number,
  ) => {
    if (k <= 0) return;
    for (let j = -4; j < hh + 4; j++)
      for (let i = -4; i < w + 4; i++) {
        if (i === 0 && j >= 0 && j < hh) i = w;
        const z = Math.hypot(
          i < 0 ? -i : i >= w ? i - w + 1 : 0,
          j < 0 ? -j : j >= hh ? j - hh + 1 : 0,
        );
        const r = (1.6 + K.noise((i + j) * 0.16 + seed * 9, T * 5) * 3.4) * k;
        if (z < r && (z < r * 0.5 || K.dot(i, j) < 0.55))
          K.p(x + i, y + j, M[z < 1.5 === K.dark ? 1 : 2]!);
      }
  };
  const parse = (s: PlayState) => {
    const o = s.typed.split(',').map(Number);
    return o.length === n && o.every((v) => v >= 0 && v < n) ? o : items.map((_, i) => i);
  };
  const plan = (s: PlayState) => {
    const from = parse(s);
    const up = s.mode === 'up';
    const to = sorted(from, up);
    const cards: Sprite[] = items.map((_, i) => K.sprite(LW, RH, () => drawRow(0, 0, i)));
    const words = { 招: d.name, 首: items[to[0]!]!.text };
    /* 位子換得少的先畫，飛得遠的蓋在上面 */
    const layers = to
      .map((i, b) => ({ i, b, a: from.indexOf(i) }))
      .sort((p, q) => Math.abs(p.b - p.a) - Math.abs(q.b - q.a));
    return {
      ms: END,
      says: [
        [0, K.fill(d.says[0] ?? '', words)],
        [END, K.fill((s.typed ? d.says[2] : d.says[1]) ?? '', words)],
      ] as const,
      cues: [
        [0, 'hum', 1.3],
        ...to.map((_, b) => [PUT + b * 80 + 130, 'stitch', b / n] as [number, string, number]),
        [END, 'ready'],
      ] as [number, string, number?][],
      draw(e: number, T: number) {
        const cap = K.cut(d.a, 140);
        K.text(cap, 2, BY + 32, K.pal().soft);
        if (e < 0 || e > END) {
          for (const [b, i] of (e < 0 ? from : to).entries())
            K.blit(cards[i]!, LX + LW / 2, LY + b * STEP + RH);
          K.button(0, BY, name, h);
          if (e < 0) K.cursor(-1, BY + 13, T);
        } else {
          /* 一圈一圈的念波 */
          const bx = bw / 2;
          const by = BY + 14;
          const A = Math.atan2(48 - by, LX + LW / 2 - bx);
          const stop = LX - bx + 4;
          const r0 = bw / 2 + 6;
          const fade = clamp((PUT - e) / 200);
          for (let i = 0; i < 9 && fade > 0; i++) {
            const o = e * 0.13 - i * 15;
            const R = r0 + o;
            if (o < 0 || R > stop) continue;
            const span = 7 + 20 * (o / Math.max(1, stop - r0));
            const soft = Math.min(1, o / 10, (stop - R) / 8) * fade;
            const m = Math.ceil(span * 3);
            for (let q = 0; q <= m; q++) {
              const u = (q / m) * 2 - 1;
              const a = A + (u * span) / R;
              for (let w = 0; w < Math.round(1 + 2 * (1 - u * u)); w++) {
                const x = Math.round(bx + Math.cos(a) * (R + w));
                const y = Math.round(by + Math.sin(a) * (R + w));
                if (soft > K.dot(x, y)) K.p(x, y, i % 2 ? GOLD[w ? 1 : 0]! : M[w ? 2 : 3]!);
              }
            }
          }
          aura(0, BY, bw, 29, Math.min(1, e / 200) * clamp((END - e) / 200), T, 5);
          K.button(0, BY, name, h, { down: e < 90 });
          for (const { i, a, b } of layers) {
            const rise = K.ease((e - 230 - a * 55) / 230);
            const m = clamp((e - 540) / FLY);
            const put = clamp((e - PUT - b * 80) / 130);
            const side = b < a ? -1 : b > a ? 1 : 0;
            const wob =
              rise > 0 && rise < 1 && !K.calm
                ? Math.round(K.pick256(Math.floor(T * 40) + i * 9) * 2 - 1)
                : 0;
            const x = LX + LW / 2 + side * Math.sin(m * Math.PI) * (K.calm ? 6 : 16) + wob;
            const y =
              LY +
              (a + (b - a) * K.smooth(m)) * STEP +
              RH -
              5 * rise * (1 - put * put) +
              (put ? 0 : Math.sin(T * 6 + a * 1.7) * 1.5 * rise);
            if (put < 1)
              aura(Math.round(x - LW / 2), Math.round(y) - RH, LW, RH, rise * (1 - put), T, i);
            K.blit(cards[i]!, x, y);
          }
        }
        for (const b of to.keys())
          K.burst(e - PUT - b * 80 - 130, 10, 200 + b, (r) => ({
            x: LX + r() * LW,
            y: LY + b * STEP + RH,
            vx: (r() - 0.5) * 90,
            vy: -10 - r() * 30,
            drag: 4,
            l: 0.25 + r() * 0.3,
            c: M[1 + Math.floor(r() * 3)]!,
            s: 1 + Math.floor(r() * 2),
          }));
      },
    };
  };
  return {
    /* amount 1：由小到大 */
    start: () => ({ pick: 0, on: [], typed: '', from: 0, to: 0, mode: d.amount ? 'up' : 'down' }),
    plan,
    hots: () => [{ id: 'go', label: d.name, role: 'button', x: 0, y: BY, w: bw, h: 29 }],
    /* 排好之後再按：反過來排 */
    act(_id, s, e, ms) {
      if (e >= 0 && e < ms) return null;
      if (e < 0) return { s, play: true };
      const now = sorted(parse(s), s.mode === 'up');
      return {
        s: { ...s, typed: now.join(','), mode: s.mode === 'up' ? 'down' : 'up' },
        play: true,
      };
    },
  };
}
