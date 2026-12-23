/** 名字：大字的九種畫法，直排、橫排都能用 */
import type { Shape } from '@/core/vector';
import { linear, path, polygon, rect, text } from '@/core/vector/kit';
import { type Env, type Ink, ink, mix } from './env';
import { upright } from './flow';
import type { TitleId } from './parts';

export interface Slot {
  x: number;
  y: number;
  w: number;
  h: number;
  dir: 'v' | 'h';
  align?: 'left' | 'center' | 'right';
}
export interface TitleInk extends Ink {
  /** 畫出來的範圍（還沒轉） */
  box: { x: number; y: number; w: number; h: number };
  /** 外框、底板多出來的寬 */
  pad: number;
}
/** 外框、底板比字多出多少（字級為 1） */
const PAD: Record<TitleId, number> = {
  glow: 0.2,
  solid: 0,
  block: 0.16,
  cells: 0.06,
  outline: 0.07,
  offset: 0.1,
  ribbon: 0.24,
  rules: 0.24,
  jump: 0.26,
};
interface Letter {
  t: string;
  /** 字的中心 */
  x: number;
  y: number;
  size: number;
  turn: number;
}

/** 直排的名字太長就排成兩行，第二行在左邊、低一截 */
const columnsOf = (name: string): string[] => {
  const chars = [...name];
  if (chars.length <= 5 || /[!-~]{2}/.test(name)) return [name];
  const cut = name.includes(' ') ? name.indexOf(' ') : Math.ceil(chars.length / 2);
  return [chars.slice(0, cut).join(''), chars.slice(cut).join('').trim()];
};

export function title(env: Env, name: string, slot: Slot, tilt = 0): TitleInk {
  const { c, measure, look } = env;
  const kind = look.title;
  const t = name.trim();
  const out: TitleInk = { ...ink(), box: { x: slot.x, y: slot.y, w: 1, h: 1 }, pad: 0 };
  if (!t) return out;
  const scale = (look.titleSize / 100) * (kind === 'jump' ? 0.9 : 1);
  const css = env.fonts.title;
  const pitch = kind === 'cells' ? 1.24 : 1.04;
  const letters: Letter[] = [];
  let size: number;
  let box: TitleInk['box'];
  /* 每一行（直排）或整行（橫排）的範圍，黑底、細線用 */
  const bars: TitleInk['box'][] = [];
  if (slot.dir === 'v') {
    const cols = columnsOf(t).map((v) => upright(v, 'title', true, measure));
    const units = cols.map((v) => v.reduce((a, u) => a + u.h * pitch, 0));
    const step = cols.length > 1 ? 0.7 : 0;
    const tall = Math.max(units[0] ?? 1, (units[1] ?? 0) + step);
    size = Math.min(slot.w / (cols.length * pitch), slot.h / tall) * scale;
    const w = cols.length * pitch * size;
    const right = slot.align === 'left' ? slot.x + w : slot.x + (slot.w + w) / 2;
    cols.forEach((col, i) => {
      const x = right - (i + 0.5) * pitch * size;
      let y = slot.y + i * step * size;
      bars.push({ x: x - size / 2, y, w: size, h: (units[i] ?? 1) * size });
      for (const u of col) {
        const h = u.h * pitch * size;
        if (u.t !== ' ') letters.push({ t: u.t, x, y: y + h / 2, size, turn: u.turn ? 90 : 0 });
        y += h;
      }
    });
    box = { x: right - w, y: slot.y, w, h: tall * size };
  } else {
    const cells = [...t].map((ch) => ({ ch, w: ch === ' ' ? 0.35 : measure(ch, 'title', true) }));
    const units = cells.reduce((a, v) => a + v.w * pitch, 0);
    size = Math.min(slot.h, slot.w / units) * scale;
    const w = units * size;
    const x0 =
      slot.align === 'center'
        ? slot.x + (slot.w - w) / 2
        : slot.align === 'right'
          ? slot.x + slot.w - w
          : slot.x;
    const y = slot.y + slot.h / 2;
    let x = x0;
    for (const v of cells) {
      const cw = v.w * pitch * size;
      if (v.ch !== ' ') letters.push({ t: v.ch, x: x + cw / 2, y, size, turn: 0 });
      x += cw;
    }
    box = { x: x0, y: y - size / 2, w, h: size };
    bars.push(box);
  }
  const v = slot.dir === 'v';
  const one = (l: Letter, p: Parameters<typeof text>[4]): Shape =>
    text(l.t, l.x, l.y, l.size, {
      family: css.family,
      weight: css.bold,
      anchor: 'middle',
      ...(l.turn ? { rotate: l.turn } : {}),
      ...p,
    });
  const all = (p: Parameters<typeof text>[4], dx = 0, dy = 0): Shape[] =>
    letters.map((l) => one({ ...l, x: l.x + dx, y: l.y + dy }, p));
  const edge = (color: string, width: number, opacity = 1) =>
    all({ fill: color, stroke: color, width, opacity });
  const items: Shape[] = [];
  switch (kind) {
    case 'solid':
      items.push(...edge(c.paper, size * 0.1), ...all({ fill: c.main }));
      break;
    case 'glow': {
      const far = mix(c.main, c.paper, 0.42);
      const glow = mix(c.ink, c.paper, 0.45);
      for (let i = 4; i > 0; i--) items.push(...edge(glow, size * (0.16 + i * 0.05), 0.13));
      items.push(...edge(c.paper, size * 0.15));
      /* 每個字自己從深到淺，像印刷的漸層字 */
      items.push(
        ...letters.map(
          (l): Shape => ({
            type: 'group',
            x: l.x,
            y: l.y,
            items: [
              one(
                { ...l, x: 0, y: 0 },
                { fill: linear(0, -size * 0.5, 0, size * 0.62, [0.3, c.main], [1, far]) },
              ),
            ],
          }),
        ),
      );
      break;
    }
    case 'block': {
      const p = size * 0.14;
      for (const b of bars)
        items.push(rect(b.x - p, b.y - p, b.w + p * 2, b.h + p * 2, { fill: c.main }));
      items.push(...all({ fill: c.onMain }));
      break;
    }
    case 'cells':
      for (const l of letters) {
        const q = size * 1.12;
        items.push(
          rect(l.x - q / 2, l.y - q / 2, q, q, {
            fill: c.main,
            stroke: c.paper,
            width: size * 0.05,
          }),
        );
      }
      items.push(...letters.map((l) => one({ ...l, size: l.size * 0.84 }, { fill: c.onMain })));
      break;
    case 'outline':
      items.push(...edge(c.main, size * 0.13), ...all({ fill: c.paper }));
      break;
    case 'offset': {
      const q = size * 0.06;
      items.push(
        ...edge(c.paper, size * 0.18),
        ...all({ fill: c.accent }, q, q),
        ...all({ fill: c.main, stroke: c.paper, width: size * 0.05 }),
      );
      break;
    }
    case 'ribbon': {
      const p = size * 0.2;
      for (const b of bars) {
        const s = size * 0.34;
        const [x, y, w, h] = [b.x - p, b.y - p * 0.6, b.w + p * 2, b.h + p * 1.2];
        const shape = (d: number) =>
          v
            ? polygon([
                [x + d, y + d],
                [x + w + d, y - s + d],
                [x + w + d, y + h + d],
                [x + d, y + h + s + d],
              ])
            : polygon([
                [x - s + d, y + h + d],
                [x + d, y + d],
                [x + w + s + d, y + d],
                [x + w + d, y + h + d],
              ]);
        items.push(path(shape(size * 0.1), { fill: c.accent }), path(shape(0), { fill: c.main }));
      }
      items.push(...all({ fill: c.onMain }));
      break;
    }
    case 'rules': {
      const lw = size * 0.035;
      items.push(...edge(c.paper, size * 0.1), ...all({ fill: c.main }));
      const g = size * 0.2;
      const gem = (x: number, y: number) =>
        path(
          polygon([
            [x - g * 0.4, y],
            [x, y - g * 0.4],
            [x + g * 0.4, y],
            [x, y + g * 0.4],
          ]),
          { fill: c.accent },
        );
      for (const s of [-1, 1]) {
        if (v) {
          const x = s < 0 ? box.x - g : box.x + box.w + g;
          items.push(
            path(`M${x} ${box.y}V${box.y + box.h}`, { stroke: c.accent, width: lw }),
            gem(x, box.y),
            gem(x, box.y + box.h),
          );
        } else {
          const y = s < 0 ? box.y - g : box.y + box.h + g;
          items.push(
            path(`M${box.x} ${y}H${box.x + box.w}`, { stroke: c.accent, width: lw }),
            gem(box.x + box.w / 2, y),
          );
        }
      }
      break;
    }
    case 'jump': {
      const moved = letters.map((l, i) => ({
        ...l,
        size: l.size * (i % 2 ? 0.86 : 1.1),
        turn: l.turn + (i % 2 ? 7 : -6),
        x: l.x + (v ? (i % 2 ? 0.12 : -0.08) * size : 0),
        y: l.y + (v ? 0 : (i % 2 ? 0.08 : -0.06) * size),
      }));
      for (const [color, width] of [
        [c.main, 0.3],
        [c.paper, 0.17],
      ] as const)
        items.push(
          ...moved.map((l) => one(l, { fill: color, stroke: color, width: size * width })),
        );
      items.push(...moved.map((l, i) => one(l, { fill: i % 2 ? c.accent : c.main })));
      break;
    }
  }
  if (tilt) {
    const [cx, cy] = [box.x + box.w / 2, box.y + box.h / 2];
    const back = items.map((s) => shift(s, -cx, -cy));
    out.under.push({ type: 'group', x: cx, y: cy, rotate: tilt, items: back });
  } else out.under.push(...items);
  out.box = box;
  out.pad = PAD[kind] * size;
  return out;
}
const shift = (s: Shape, x: number, y: number): Shape => ({ type: 'group', x, y, items: [s] });
