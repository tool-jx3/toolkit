import { PICTURE_MONO, type Picture, type Shape } from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  fitSize,
  line,
  mix,
  path,
  rect,
  text,
} from '@/core/vector/kit';
import type { ScreenDoc } from './model';
import { blipAt, breath, ecg, penAt, pulse, stateAt, sweptAt } from './signal';

export const SIZE = { vital: [960, 540], radar: [720, 720], strip: [960, 540] } as const;
const n1 = (v: number) => Math.round(v * 10) / 10;

/** 掃描式的波形：游標走過的地方換成新的，前面留一段空白 */
const SWEEP = 4;
function trace(
  f: (t: number) => number,
  t: number,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): Shape[] {
  const gap = 0.05;
  const now = (t % SWEEP) / SWEEP;
  const turn = Math.floor(t / SWEEP);
  const steps = 900;
  let d = '';
  let pen = false;
  for (let i = 0; i <= steps; i++) {
    const p = i / steps;
    const ahead = p > now;
    if (ahead && p < now + gap) {
      pen = false;
      continue;
    }
    /* 第一圈的右半邊還沒畫過：接上「開始之前」的波形，畫面才不會空一半 */
    const at = (turn - (ahead ? 1 : 0) + p) * SWEEP;
    d += `${pen ? 'L' : 'M'}${n1(x + p * w)} ${n1(y - f(at) * h)}`;
    pen = true;
  }
  const v = f(t);
  return [
    path(d, { stroke: color, width: 7, opacity: 0.16, join: 'round' }),
    path(d, { stroke: color, width: 2.6, join: 'round' }),
    circle(x + now * w, y - v * h, 5, { fill: '#ffffff' }),
  ];
}
function vital(d: ScreenDoc, t: number): Shape[] {
  const v = d.vital;
  const [W, H] = SIZE.vital;
  const e = stateAt(v.events, t);
  const bad = !!e && e.rhythm !== 'normal';
  const blink = bad && v.alarm && Math.floor(t * 2.5) % 2 === 0;
  const GREEN = v.color;
  const CYAN = '#52d6ff';
  const YELLOW = '#ffe05a';
  const side = 690;
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: '#05080b' }),
    path(
      Array.from({ length: 24 }, (_, i) => `M${i * 30} 56V${H}`).join('') +
        Array.from({ length: 17 }, (_, i) => `M0 ${56 + i * 30}H${side}`).join(''),
      { stroke: '#10211c', width: 1 },
    ),
    rect(0, 0, W, 48, { fill: blink ? '#b3171d' : '#12202a' }),
    text(
      `${v.bed.trim()}  ${v.name.trim()}`.trim(),
      20,
      25,
      fitSize(`${v.bed}  ${v.name}`, 23, 380),
      { fill: '#e8f1f5', weight: 700 },
    ),
    line(side, 48, side, H, { stroke: '#22323c', width: 2 }),
  ];
  const label = !e
    ? ''
    : {
        normal: '',
        fast: '心搏過速',
        slow: '心搏過緩',
        skip: '心律不整',
        vf: '心室顫動',
        flat: '心搏停止',
      }[e.rhythm];
  if (label && v.alarm)
    items.push(
      text(`※ ${label}`, W / 2 + 40, 25, 24, {
        anchor: 'middle',
        weight: 700,
        fill: blink ? '#ffffff' : '#ff6a5e',
      }),
    );
  const clock = Math.floor(t);
  items.push(
    text(
      `00:${String(Math.floor(clock / 60)).padStart(2, '0')}:${String(clock % 60).padStart(2, '0')}`,
      W - 20,
      25,
      20,
      { anchor: 'end', family: PICTURE_MONO, fill: '#9fb4bf' },
    ),
  );
  const wave: readonly [string, (x: number) => number, number, number, string][] = [
    ['II', (x) => ecg(v.events, x), 208, 120, GREEN],
    ['PLETH', (x) => pulse(v.events, x), 356, 86, CYAN],
    ['RESP', (x) => breath(v.events, x), 498, 74, YELLOW],
  ];
  for (const [name, f, y, h, color] of wave)
    items.push(
      ...trace(f, t, 10, y, side - 20, h, color),
      text(name, 14, y - h - 14, 16, { fill: color, weight: 700, family: PICTURE_MONO }),
    );
  const num = (
    y: number,
    name: string,
    unit: string,
    value: string,
    color: string,
    size: number,
    alarm: boolean,
  ) => {
    items.push(
      ...(alarm && blink
        ? [rect(side + 4, y - 8, W - side - 8, size + 34, { fill: color, opacity: 0.2 })]
        : []),
      text(name, side + 16, y + 8, 18, { fill: color, weight: 700 }),
      text(unit, side + 16, y + 30, 14, { fill: color, opacity: 0.75 }),
      text(value, W - 18, y + size / 2 + 14, fitSize(value, size, 176), {
        anchor: 'end',
        fill: color,
        weight: 700,
        family: PICTURE_MONO,
      }),
    );
  };
  const dead = !e?.rate;
  /* 數字每秒跳一下，才像真的在量 */
  const wob = (k: number) => (dead ? 0 : Math.round(createRandom(`${clock}-${k}`).signed() * 1.6));
  num(76, '心率', '次／分', dead ? '---' : String(Math.max(0, e.rate + wob(1))), GREEN, 96, bad);
  num(
    232,
    '血氧',
    '%',
    e?.spo2 ? String(Math.min(100, e.spo2)) : '---',
    CYAN,
    72,
    !!e && e.spo2 < 94,
  );
  num(
    352,
    '血壓',
    'mmHg',
    e?.high ? `${e.high}/${e.low}` : '---/---',
    '#ff8f8f',
    46,
    !!e && (e.high < 90 || e.high > 150),
  );
  num(446, '呼吸', '次／分', dead ? '---' : String(Math.round(e.rate / 4.4)), YELLOW, 48, false);
  return items;
}

function radar(d: ScreenDoc, t: number): Shape[] {
  const r = d.radar;
  const [W, H] = SIZE.radar;
  const c = r.color;
  const [cx, cy, R] = [W / 2, 386, 288];
  const at = (a: number, k: number): [number, number] => {
    const q = ((a - 90) * Math.PI) / 180;
    return [n1(cx + Math.cos(q) * R * k), n1(cy + Math.sin(q) * R * k)];
  };
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: '#04100b' }),
    circle(cx, cy, R, { fill: mix('#04100b', c, 0.09), stroke: c, width: 3 }),
    ...[0.25, 0.5, 0.75].map((k) =>
      circle(cx, cy, R * k, { stroke: c, width: 1.4, opacity: 0.45 }),
    ),
    path(
      Array.from({ length: 12 }, (_, i) => {
        const [a, b] = at(i * 30, 0.06);
        const [x, y] = at(i * 30, 1);
        return `M${a} ${b}L${x} ${y}`;
      }).join(''),
      { stroke: c, width: 1, opacity: 0.3 },
    ),
    ...Array.from({ length: 12 }, (_, i) => {
      const [x, y] = at(i * 30, 1.065);
      return text(String(i * 30).padStart(3, '0'), x, y, 15, {
        anchor: 'middle' as const,
        fill: c,
        opacity: 0.8,
        family: PICTURE_MONO,
      });
    }),
    ...[0.5, 1].map((k) =>
      text(`${n1(r.range * k)}`, cx + 6, cy - R * k + 14, 14, {
        fill: c,
        opacity: 0.75,
        family: PICTURE_MONO,
      }),
    ),
  ];
  const sweep = ((t / r.turn) % 1) * 360;
  const TAIL = 26;
  for (let i = 0; i < TAIL; i++) {
    const [x1, y1] = at(sweep - i * 3.2, 1);
    const [x2, y2] = at(sweep - (i + 1.1) * 3.2, 1);
    items.push(
      path(`M${cx} ${cy}L${x1} ${y1}A${R} ${R} 0 0 0 ${x2} ${y2}Z`, {
        fill: c,
        opacity: 0.32 * (1 - i / TAIL) ** 1.6,
      }),
    );
  }
  items.push(line(cx, cy, ...at(sweep, 1), { stroke: mix(c, '#ffffff', 0.5), width: 3 }));
  let nearest = '';
  let least = Number.POSITIVE_INFINITY;
  for (const b of r.blips) {
    /* 掃描線掃到的那一刻才更新位置，之後慢慢暗下去 */
    const seen = sweptAt(blipAt(b, t, d.duration).angle, t, r.turn);
    if (seen === null || seen < b.at) continue;
    const p = blipAt(b, seen, d.duration);
    const [x, y] = at(p.angle, p.dist / 100);
    const age = (t - seen) / r.turn;
    const o = Math.max(0.12, 1 - age * 0.95);
    items.push(
      circle(x, y, b.size * 2.1, { fill: c, opacity: o * 0.22 }),
      circle(x, y, b.size, { fill: mix(c, '#ffffff', 0.55), opacity: o }),
    );
    if (b.name.trim()) {
      const flip = x > cx + R * 0.6;
      items.push(
        text(b.name.trim(), x + (flip ? -1 : 1) * (b.size + 10), y - b.size - 4, 18, {
          anchor: flip ? 'end' : 'start',
          fill: c,
          opacity: Math.max(0.35, o),
          weight: 700,
        }),
      );
    }
    const far = (p.dist / 100) * r.range;
    const moving = b.dist !== b.toDist || b.angle !== b.toAngle;
    if (moving && far < least) {
      least = far;
      nearest = `${b.name.trim() || '目標'}　方位 ${String(Math.round((p.angle + 360) % 360)).padStart(3, '0')}　距離 ${Math.round(far)} ${r.unit.trim()}`;
    }
  }
  items.push(
    circle(cx, cy, 6, { fill: '#ffffff' }),
    text(r.center.trim(), cx + 12, cy + 16, 15, { fill: '#ffffff', opacity: 0.85 }),
    text(r.title.trim(), 24, 30, fitSize(r.title.trim(), 22, W - 48), { fill: c, weight: 700 }),
  );
  const note = r.note.trim() || nearest;
  if (note)
    items.push(
      text(note, 24, 60, fitSize(note, 18, W - 48), {
        fill: r.note.trim() ? '#ff8a6b' : c,
        weight: 700,
      }),
    );
  return items;
}

const PEN_NAMES = { lie: ['呼吸', '皮膚電', '心跳'], quake: ['上下', '南北', '東西'] } as const;
function strip(d: ScreenDoc, t: number): Shape[] {
  const s = d.strip;
  const [W, H] = SIZE.strip;
  const speed = 118;
  const penX = W - 150;
  const lanes = [168, 300, 432];
  const paper = '#f6f0de';
  const grid = s.mode === 'lie' ? '#d9b7a4' : '#c6d3c2';
  const shift = (t * speed) % 24;
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: paper }),
    path(
      Array.from({ length: 43 }, (_, i) => `M${n1(i * 24 - shift)} 74V${H - 34}`).join('') +
        Array.from({ length: 19 }, (_, i) => `M0 ${74 + i * 24}H${W}`).join(''),
      { stroke: grid, width: 1 },
    ),
    rect(0, 0, W, 60, { fill: '#33383d' }),
    text(s.title.trim(), 22, 31, fitSize(s.title.trim(), 23, 560), {
      fill: '#f0ede4',
      weight: 700,
    }),
    text(s.mode === 'lie' ? '多功能生理記錄儀' : '地震儀', W - 22, 31, 17, {
      anchor: 'end',
      fill: '#aab2b8',
    }),
  ];
  /* 傳動孔 */
  for (let i = 0; i < 43; i++) {
    const x = n1(i * 24 - shift);
    items.push(
      circle(x, 67, 3.2, { fill: '#33383d', opacity: 0.55 }),
      circle(x, H - 17, 3.2, { fill: '#33383d', opacity: 0.55 }),
    );
  }
  for (const e of s.events) {
    const x = penX - (t - e.at) * speed;
    if (t < e.at || x < -200) continue;
    items.push(line(n1(x), 78, n1(x), H - 34, { stroke: '#b3261e', width: 1.6, dash: [6, 5] }));
    if (e.label.trim())
      items.push(text(e.label.trim(), n1(x) + 7, 92, 17, { fill: '#b3261e', weight: 700 }));
  }
  const back = penX / speed;
  lanes.forEach((y, pen) => {
    const amp = s.mode === 'quake' ? 62 : 50;
    const steps = 560;
    const at = (x: number) => Math.max(-1.05, Math.min(1.05, penAt(s, pen, x)));
    const d2 = Array.from({ length: steps + 1 }, (_, i) => {
      const u = t - back + (back * i) / steps;
      return `${i ? 'L' : 'M'}${n1((penX * i) / steps)} ${n1(y - at(u) * amp)}`;
    }).join('');
    const py = y - at(t) * amp;
    items.push(
      path(d2, { stroke: s.ink, width: 2.2, join: 'round' }),
      text(PEN_NAMES[s.mode][pen]!, 12, y - 50, 15, { fill: '#6d6250', weight: 700 }),
      line(W + 10, y + 34, penX, py, { stroke: '#4a5056', width: 7, cap: 'round' }),
      line(W + 10, y + 34, penX, py, { stroke: '#a5adb3', width: 2.5, cap: 'round' }),
      circle(penX, py, 5, { fill: s.ink }),
    );
  });
  items.push(
    rect(W - 40, 60, 40, H - 60, { fill: '#33383d' }),
    rect(W - 46, 60, 6, H - 60, { fill: alpha('#000000', 0.25) }),
  );
  return items;
}
export function screenPicture(d: ScreenDoc, t: number): Picture {
  const [width, height] = SIZE[d.kind];
  return { width, height, items: { vital, radar, strip }[d.kind](d, t) };
}
