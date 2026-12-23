/** 光束：按鈕吸光、射出光束，選到的那一列碎成像素（改寫自 Moveset UI 的 Delete，MIT）。自給自足，會放進玩家的 HTML。 */
import type { Core, Sprite } from '../core';
import type { Item, Move, MoveData, PlayState } from '../types';

export function beam(K: Core, d: MoveData): Move {
  const { C, clamp, ease } = K;
  const LX = 150;
  const LW = 150;
  const RH = 20;
  const STEP = 22;
  const CHARGE = 680;
  const SHOT = 980;
  const GONE = CHARGE + SHOT + 230;
  const END = GONE + 420;
  const items = d.items;
  const h = K.hue(d.hue);
  const R = K.RAMPS[d.ramp === 'auto' ? 'fire' : d.ramp] ?? K.RAMPS.fire!;
  const name = K.cut(d.name, 78, 1);
  const bw = K.buttonWidth(name);
  const BY = 57;
  const tint = ['#3f7fe0', '#e08a1c', '#e63a3f', '#2fa36b'];
  const drawRow = (x: number, y: number, it: Item, i: number, on: boolean) => {
    K.row(x, y, LW, RH, on, it.text, it.note, 22);
    const c = K.pal().fg;
    /* 一張摺角的紙 */
    K.rect(x + 7, y + 4, 6, 1, c);
    K.rect(x + 7, y + 4, 1, 11, c);
    K.rect(x + 7, y + 14, 9, 1, c);
    K.rect(x + 15, y + 7, 1, 8, c);
    K.rect(x + 12, y + 5, 1, 3, c);
    K.rect(x + 13, y + 6, 2, 1, c);
    K.rect(x + 9, y + 9, 5, 1, tint[i % 4]!);
    K.rect(x + 9, y + 11, 5, 1, tint[i % 4]!);
  };
  const rowY = (i: number) => i * STEP + Math.round((92 - items.length * STEP) / 2);
  const gone = (s: PlayState) => s.on;
  const plan = (s: PlayState) => {
    const pick = clamp(s.pick, 0, items.length - 1);
    const left = items.map((_, i) => i).filter((i) => !gone(s)[i]);
    let spr: Sprite | null = null;
    const it = items[pick]!;
    const words = { 招: d.name, 項: it.text };
    return {
      ms: END,
      says: [
        [0, K.fill(d.says[0] ?? '', words)],
        [GONE, K.fill(d.says[1] ?? '', words)],
      ] as const,
      cues: [
        [0, 'charge', CHARGE / 1000],
        [CHARGE, 'beam', SHOT / 1000],
        [GONE, 'gone'],
        [END + 1600, 'ready'],
      ] as const,
      draw(e: number, T: number) {
        const mx = bw + 5;
        const my = BY + 12;
        const q = e - CHARGE;
        const tail = clamp((q - SHOT) / 230);
        const firing = q >= 0 && tail < 1;
        const [lx, ly] = firing ? K.quake(T, 1 - tail) : [0, 0];
        const close = clamp((e - GONE - 160) / 260);
        /* 清單：打掉的那一列收起來 */
        left.forEach((i) => {
          const up = i > pick && e >= GONE + 160 ? Math.round(ease(close) * STEP) : 0;
          if (i === pick && e >= CHARGE) return;
          drawRow(LX + lx, rowY(left.indexOf(i)) + ly - up, items[i]!, i, i === pick);
        });
        const at = rowY(left.indexOf(pick));
        let bx = 0;
        if (e >= 0 && q < 0 && !K.calm)
          bx = Math.round((K.pick256(Math.floor(T * 50)) - 0.5) * 2.4 * (e / CHARGE));
        if (firing) bx = -Math.round(4 * (1 - clamp(q / 300)));
        const level = e < GONE ? 1 : clamp((e - GONE) / 2000);
        K.button(bx, BY, name, h, { down: e >= 0 && e < 90, level });
        if (e < 0 && left.length) {
          K.cursor(LX - 3, at + 9, T);
          return;
        }
        if (q < 0) {
          const k = e / CHARGE;
          K.each(e, 0, CHARGE * 0.82, 90, 0.52, 3, (r, z) => {
            const a0 = r() * 6.283;
            const far = 34 + r() * 46;
            const w = (r() - 0.5) * 1.8;
            const c = [R[4]!, R[5]!, R[3]!, R[6]!][Math.floor(r() * 4)]!;
            const away = far * (1 - z * z);
            const a = a0 + w * z;
            for (let i = 0; i < 4; i++) {
              const u = away + i * 1.6 * (1 + z * 2);
              K.sq(
                mx + 3 + Math.cos(a - i * 0.03) * u,
                my + Math.sin(a - i * 0.03) * u,
                i === 0 && z > 0.3 ? 2 : 1,
                c,
              );
            }
          });
          K.orb(mx + 3, my, 1.5 + ease(k) * 9 + Math.sin(T * 60) * 0.8 * k, T, R);
          return;
        }
        spr ??= K.sprite(LW, RH, () => drawRow(0, 0, it, pick, true));
        const front = clamp((q - 130) / (SHOT - 200));
        const S = spr;
        if (tail < 1 || front < 1) {
          /* 從左邊開始燒：先亮，再剩焦黑的一段 */
          const edge = front * (S.w + 14) - 8;
          for (let y = 0; y < S.h; y++)
            for (let x = 0; x < S.w; x++) {
              const c = S.d[y * S.w + x]!;
              if (!c) continue;
              const z = x - edge - (K.noise(x * 0.35, y * 0.35 + front * 3) - 0.5) * 14;
              if (z < 0) continue;
              K.p(
                LX + lx + x,
                at + ly + y,
                z < 3
                  ? R[0]!
                  : z < 6
                    ? R[2]!
                    : z < 10
                      ? R[4]!
                      : z < 15
                        ? R[5]!
                        : front < 0.02
                          ? R[0]!
                          : z < 60
                            ? K.dark
                              ? C.deep
                              : C.ink
                            : c,
              );
            }
        }
        /* 碎掉的像素：每一欄在火線經過時飛出去 */
        for (let i = 0; i < 260; i++) {
          const r = K.rand(7000 + i);
          const x = r() * S.w;
          const born = 130 + ((x + 8) / (S.w + 14)) * (SHOT - 200);
          const y = Math.floor(r() * S.h);
          const c = S.d[y * S.w + Math.floor(x)]!;
          if (c)
            K.fly((q - born) / 1000, {
              x: LX + x,
              y: at + y,
              vx: 50 + r() * 170,
              vy: -70 + r() * 90 + (y - 9) * 4,
              g: 190,
              l: 0.35 + r() * 0.55,
              c,
              hot: true,
              s: r() < 0.25 ? 2 : 1,
            });
        }
        if (tail >= 1) return;
        const reach = clamp(q / 85);
        const amp = (0.8 + 0.2 * ease(q / 160) + Math.sin(T * 70) * 0.05) * (1 - ease(tail));
        const tx = LX + LW * (0.05 + front * 0.5);
        const ty = at + 10;
        const ex = mx + (tx - mx) * reach;
        const ey = my + (ty - my) * reach;
        K.stream(q, 85, SHOT, 110, 5, (r) => {
          const a = Math.atan2(ey - my, ex - mx) + Math.PI + (r() - 0.5) * 2.6;
          const v = 60 + r() * 130;
          return {
            x: ex,
            y: ey,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            g: 60,
            l: 0.22 + r() * 0.3,
            c: R[1 + Math.floor(r() * 5)]!,
            s: r() < 0.35 ? 2 : 1,
          };
        });
        K.beam(mx + 2, my, ex, ey, 9.3, 15, T, amp, R);
        K.orb(mx + 2, my, 10.4 * amp, T, R, 14);
        if (reach >= 1) K.orb(ex, ey, 14.7 * amp * (1 + 0.1 * Math.sin(T * 50)), T + 9, R, 16);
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
      const left = items.map((_, i) => i).filter((i) => !s.on[i]);
      if (e >= 0 && e < ms) return [];
      const rest = e < 0 ? left : left.filter((i) => i !== s.pick);
      return [
        ...rest.map((i, n) => ({
          id: `row${i}`,
          label: items[i]!.text,
          role: 'radio' as const,
          x: LX,
          y: rowY(n) - 1,
          w: LW,
          h: STEP,
          checked: e < 0 && i === s.pick,
        })),
        ...(rest.length
          ? [{ id: 'go', label: d.name, role: 'button' as const, x: 0, y: BY, w: bw, h: 29 }]
          : []),
      ];
    },
    act(id, s, e, ms) {
      if (e >= 0 && e < ms) return null;
      /* 打掉的那一項收進 on，下一次從剩下的選 */
      const on = e < 0 ? s.on : s.on.map((v, i) => v || i === s.pick);
      const left = items.map((_, i) => i).filter((i) => !on[i]);
      if (!left.length) return null;
      if (id === 'go')
        return {
          s: {
            ...s,
            on,
            pick: on[s.pick] ? (left.find((i) => i > s.pick) ?? left[left.length - 1]!) : s.pick,
          },
          play: true,
        };
      return { s: { ...s, on, pick: Number(id.slice(3)) }, play: false };
    },
  };
}
