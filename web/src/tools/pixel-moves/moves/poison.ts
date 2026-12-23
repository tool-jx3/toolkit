/** 猛毒：訊息中毒，每過一回合少掉更大一塊，最後消失（改寫自 Moveset UI 的 Expire，MIT）。自給自足。 */
import type { Core, Sprite } from '../core';
import type { Move, MoveData, PlayState } from '../types';

export function poison(K: Core, d: MoveData): Move {
  const { clamp, hex, noise } = K;
  const V = ['#fbe6ff', '#e6a0f5', '#b44fd6', '#76249e', '#3a0f55'].map(hex);
  const FLY = 460;
  const TURN = Math.round(clamp(d.amount || 0.64, 0.3, 10) * 1000);
  const GONE = FLY + 6 * TURN + 420;
  const BY = 57;
  const items = d.items;
  const STEP = items.length > 3 ? 23 : 27;
  const LY = Math.round((94 - items.length * STEP) / 2) + 2;
  const HH = 22;
  const h = K.hue(d.hue);
  const name = K.cut(d.name, 78, 1);
  const cure = K.cut(d.b || '', 78, 1);
  const bw = Math.max(K.buttonWidth(name), cure ? K.buttonWidth(cure) : 0);
  const say = (i: number) => K.cut(items[i]?.text ?? '', 172);
  const wide = (i: number) => K.width(say(i)) + 17;
  const bubble = (x: number, y: number, i: number, on: boolean) => {
    const c = K.pal();
    const w = wide(i);
    const f = on ? c.sel : c.face;
    K.box(x, y, w, HH - 3, c.ink, 3);
    for (let k = 0; k < 4; k++) K.rect(x + w - 13 + k, y + HH - 4 + k, 6 - k, 1, c.ink);
    K.box(x + 1, y + 1, w - 2, HH - 5, c.edge);
    K.box(x + 1, y + 1, w - 2, HH - 6, f);
    for (let k = 0; k < 3; k++) K.rect(x + w - 12 + k, y + HH - 5 + k, 4 - k, 1, f);
    K.text(say(i), x + 8, y + 3, c.fg);
  };
  const bub = (x: number, y: number, r: number, k: number) => {
    if (k > 0.9) {
      for (const [a, b] of [
        [-r - 1, -r],
        [r + 1, -r],
        [-r - 1, r],
        [r + 1, r],
      ] as const)
        K.p(Math.round(x) + a, Math.round(y) + b, V[2]!);
      return;
    }
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        const z = Math.hypot(i, j);
        if (z <= r + 0.3)
          K.p(Math.round(x) + i, Math.round(y) + j, V[z > r - 0.8 ? 3 : i < 0 && j < 0 ? 0 : 1]!);
      }
  };
  const plan = (s: PlayState) => {
    const i = clamp(s.pick, 0, items.length - 1);
    const healed = s.mode === 'cure';
    const w = wide(i);
    const x1 = 300 - w;
    const y1 = LY + i * STEP;
    let S: Sprite | null = null;
    const words = { 招: d.name, 項: items[i]!.text };
    const hp = (n: number) => (n <= 0 ? 1 : n >= 6 ? 0 : 1 - (n * (n + 1)) / 32);
    return {
      ms: healed ? 600 : GONE,
      says: (healed
        ? [[0, K.fill(d.says[3] ?? '', words)]]
        : [
            [FLY, K.fill(d.says[0] ?? '', words)],
            [FLY + 3 * TURN, K.fill(d.says[1] ?? '', words)],
            [GONE, K.fill(d.says[2] ?? '', words)],
          ]) as [number, string][],
      cues: (healed
        ? [[0, 'back']]
        : [
            [0, 'leap'],
            [FLY, 'poof'],
            ...[0, 1, 2, 3, 4, 5, 6].map((n) => [FLY + n * TURN, 'seep', n]),
            [GONE, 'gone'],
          ]) as [number, string, number?][],
      draw(e: number, T: number) {
        const ill = !healed && e >= FLY && e < GONE;
        items.forEach((_, n) => {
          if (s.on[n] || (n === i && !healed && e >= FLY)) return;
          bubble(300 - wide(n), LY + n * STEP, n, n === i);
        });
        const treat = ill && !!cure && e < FLY + 6 * TURN;
        K.button(0, BY, treat ? cure : name, treat ? K.hue('#2fa35a') : h, {
          w: bw,
          down: e >= 0 && e < 90,
        });
        if (e < 0) {
          if (!s.on[i]) K.cursor(x1 - 3, y1 + 9, T);
          return;
        }
        if (healed) {
          K.twinkle(e, x1, y1, w, HH, 9);
          return;
        }
        if (e < FLY) {
          const x0 = bw * 0.9;
          const y0 = BY + 6;
          const tx = x1 + w * 0.2;
          const at = (k: number): [number, number] => [
            x0 + (tx - x0) * k,
            y0 + (y1 + 10 - y0) * k - Math.sin(k * Math.PI) * 44,
          ];
          const k = e / FLY;
          for (let n = 5; n >= 0; n--) {
            const [x, y] = at(clamp(k - n * 0.035));
            const r = n ? 4.4 - n * 0.7 : 5.6;
            for (let b = -6; b <= 6; b++)
              for (let a = -6; a <= 6; a++) {
                const o = r + Math.sin(Math.atan2(b, a) * 3 + T * 18) * 0.8;
                const z = Math.hypot(a, b);
                if (z < o)
                  K.p(
                    Math.round(x) + a,
                    Math.round(y) + b,
                    V[z > o - 1.2 ? 4 : a + b < -4 ? 0 : a + b < 0 ? 1 : 2]!,
                  );
              }
          }
          return;
        }
        const q = e - FLY;
        K.burst(q, 40, 15, (r) => {
          const a = r() * 6.283;
          const v = 40 + r() * 130;
          return {
            x: x1 + w * 0.2,
            y: y1 + 10,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v - 50,
            g: 330,
            l: 0.35 + r() * 0.5,
            c: V[1 + Math.floor(r() * 3)]!,
            s: 1 + Math.floor(r() * 3),
          };
        });
        const n = Math.min(6, Math.floor(q / TURN));
        /* 每咬一口冒一陣泡泡 */
        for (let m = Math.max(0, n - 2); m <= n; m++)
          for (let b = 0; b < 3 + m * 2; b++) {
            const r = K.rand(900 + m * 40 + b);
            const x = x1 + r() * w * Math.max(0.3, hp(m));
            const y = y1 + 6 + r() * 8;
            const size = 1 + Math.floor(r() * 3);
            const speed = 20 + r() * 30;
            const age = (q - m * TURN) / 1000;
            const k = age / (0.6 + r() * 0.8);
            if (age >= 0 && k < 1) bub(x + Math.sin(k * 7 + b) * 2.5, y - speed * age, size, k);
          }
        if (e >= GONE) return;
        S ??= K.sprite(w, HH, () => bubble(0, 0, i, true));
        const since = q - n * TURN;
        const show = hp(n) + (hp(n - 1) - hp(n)) * Math.exp((-9 * since) / 1000);
        const left = show * 1.12 - 0.06;
        const X0 =
          x1 +
          (since < 220 && !K.calm ? Math.round(Math.sin(since / 14) * 3 * (1 - since / 220)) : 0);
        const coat = q * 0.28;
        let edge = -1;
        for (let y = 0; y < S.h; y++)
          for (let x = 0; x < S.w; x++) {
            const c = S.d[y * S.w + x]!;
            if (!c) continue;
            const v = ((x / S.w) * 0.5 + noise(x * 0.12, y * 0.19 + 9) * 0.5) * 1.02;
            if (v > left) continue;
            let o = c;
            const z = Math.hypot(x - w * 0.2, (y - 10) * 1.6);
            if (z < coat) {
              const lum = (c & 255) + ((c >> 8) & 255) + ((c >> 16) & 255);
              const m = noise(x * 0.09 + T * 0.5, y * 0.16 - T * 1.1) + (y / S.h - 0.5) * 0.5;
              o = K.dark
                ? lum > 420
                  ? V[0]!
                  : m > 0.72
                    ? V[2]!
                    : m > 0.5 || (m > 0.42 && (x + y) & 1)
                      ? V[3]!
                      : V[4]!
                : lum < 300
                  ? V[4]!
                  : m > 0.72
                    ? V[2]!
                    : m > 0.5 || (m > 0.42 && (x + y) & 1)
                      ? V[1]!
                      : V[0]!;
            } else if (z < coat + 3) o = V[2]!;
            if (left - v < 0.035 && show < 0.985) o = since < 130 ? V[0]! : V[3]!;
            if (since < 60 && n) o = V[1]!;
            K.p(X0 + x, y1 + y, o);
            if (x > edge) edge = x;
          }
        /* 往下滴 */
        for (let k = 0; k < 6; k++) {
          const x = Math.round(((k + 0.5) / 6) * w * 0.92 + 3);
          if (x > edge || Math.abs(x - w * 0.2) > coat) continue;
          const len = 2 + noise(k * 7, T * 0.7) * 9;
          const z = (T * 0.7 + k * 0.37) % 1;
          for (let j = 0; j < len; j++) {
            K.p(X0 + x, y1 + 18 + j, V[2]!);
            if (j < len - 2) K.p(X0 + x + 1, y1 + 18 + j, V[3]!);
          }
          K.sq(X0 + x + 1, y1 + 18 + len, 3, V[2]!);
          if (z > 0.5) K.sq(X0 + x + 1, y1 + 21 + len + (z - 0.5) * (z - 0.5) * 90, 2, V[2]!);
        }
      },
    };
  };
  return {
    start: () => ({
      pick: clamp(d.pick, 0, items.length - 1),
      on: items.map(() => false),
      typed: '',
      from: 0,
      to: 0,
      mode: '',
    }),
    plan,
    hots(s, e, ms) {
      const ill = s.mode === '' && e >= FLY && e < FLY + 6 * TURN;
      if (e >= 0 && e < ms && !ill && s.mode === '') return [];
      const gone = (i: number) => s.on[i] || (s.mode === '' && e >= ms && i === s.pick);
      const rest = items.map((_, i) => i).filter((i) => !gone(i));
      return [
        ...(ill
          ? []
          : rest.map((i) => ({
              id: `row${i}`,
              label: items[i]!.text,
              role: 'radio' as const,
              x: 300 - wide(i),
              y: LY + i * STEP,
              w: wide(i),
              h: HH,
              checked: i === s.pick,
            }))),
        ...((ill && cure) || (!ill && rest.length)
          ? [
              {
                id: 'go',
                label: ill ? d.b : d.name,
                role: 'button' as const,
                x: 0,
                y: BY,
                w: bw,
                h: 29,
              },
            ]
          : []),
      ];
    },
    act(id, s, e, ms) {
      if (s.mode === '' && e >= FLY && e < FLY + 6 * TURN)
        return id === 'go' && cure ? { s: { ...s, mode: 'cure' }, play: true } : null;
      if (e >= 0 && e < ms && s.mode === '') return null;
      const on = items.map((_, i) => !!s.on[i] || (s.mode === '' && e >= ms && i === s.pick));
      if (id !== 'go') return { s: { ...s, on, pick: Number(id.slice(3)), mode: '' }, play: false };
      const pick = on[s.pick] ? on.indexOf(false) : s.pick;
      return pick < 0 ? null : { s: { ...s, on, pick, mode: '' }, play: true };
    },
  };
}
