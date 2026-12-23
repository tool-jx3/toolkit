import { PICTURE_MONO, type Picture, type Shape } from '@/core/vector';
import {
  circle,
  fitSize,
  lightness,
  line,
  linear,
  mix,
  path,
  rect,
  text,
  vertical,
} from '@/core/vector/kit';
import type { TrainDoc } from './model';
import { clock, departures, parseClock, stopAt, type Train, trainsOf } from './trains';

const on = (c: string) => (lightness(c) > 0.62 ? '#1b1f24' : '#ffffff');
const nameOf = (d: TrainDoc, i: number) => d.stations[i]?.name.trim() || `第 ${i + 1} 站`;
const nowOf = (d: TrainDoc) => parseClock(d.now) ?? 0;
const service = (d: TrainDoc, t: Train) => d.services[t.service]!;
export const stationIndex = (d: TrainDoc): number =>
  Math.max(
    0,
    d.stations.findIndex((s) => s.id === d.station),
  );
const empty = (message: string): Picture => ({
  width: 960,
  height: 320,
  background: '#f4f2ec',
  items: [text(message, 480, 160, 26, { anchor: 'middle', fill: '#5d5a52' })],
});

/** 車站看板：翻牌或 LED */
function board(d: TrainDoc, trains: Train[]): Picture {
  const at = stationIndex(d);
  const list = departures(trains, at, nowOf(d)).slice(0, 7);
  const W = 1200;
  const top = 168;
  const pitch = 82;
  const H = top + 7 * pitch + 40;
  const led = d.boardStyle === 'led';
  const amber = '#ffb52e';
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: led ? '#101214' : '#1d2125' }),
    rect(0, 0, W, 104, { fill: d.color }),
    text(nameOf(d, at), 40, 54, fitSize(nameOf(d, at), 54, 420), {
      weight: 900,
      fill: on(d.color),
    }),
    text(
      `${d.company.trim()}　${d.line.trim()}`.trim(),
      500,
      56,
      fitSize(`${d.company}　${d.line}`, 26, 380),
      { fill: on(d.color), opacity: 0.9 },
    ),
    rect(W - 230, 18, 192, 68, { fill: '#0b0d0f', radius: 8 }),
    text(clock(nowOf(d)), W - 134, 53, 46, {
      anchor: 'middle',
      family: PICTURE_MONO,
      weight: 700,
      fill: led ? '#ff5c3c' : '#ffffff',
    }),
  ];
  const cols = [
    ['時刻', 40],
    ['車種', 210],
    ['車次', 400],
    ['往', 540],
    ['狀況', 880],
  ] as const;
  for (const [t, x] of cols) items.push(text(t, x, 136, 21, { fill: '#9aa3ab', weight: 700 }));
  /** 一格一格的翻牌 */
  const flaps = (
    value: string,
    x: number,
    y: number,
    n: number,
    w: number,
    size: number,
    color = '#f3f1ea',
  ) => {
    const cs = [...value].slice(0, n);
    for (let i = 0; i < n; i++) {
      const c = cs[i] ?? '';
      items.push(
        rect(x + i * w, y - 29, w - 5, 58, {
          fill: linear(
            0,
            y - 29,
            0,
            y + 29,
            [0, '#32383e'],
            [0.49, '#3a4148'],
            [0.51, '#282d32'],
            [1, '#2f353b'],
          ),
          radius: 5,
        }),
        ...(c
          ? [
              text(c, x + i * w + (w - 5) / 2, y + 1, size, {
                anchor: 'middle' as const,
                weight: 700,
                fill: color,
              }),
            ]
          : []),
        line(x + i * w, y, x + i * w + w - 5, y, { stroke: '#0e1012', width: 2.4, opacity: 0.75 }),
      );
    }
  };
  for (let i = 0; i < 7; i++) {
    const y = top + i * pitch + pitch / 2 - 6;
    const x = list[i];
    items.push(line(24, y + 39, W - 24, y + 39, { stroke: '#ffffff', width: 1, opacity: 0.1 }));
    const s = x ? service(d, x.train) : null;
    const planned = x ? clock(x.stop.dep - x.train.delay) : '';
    const end = x ? nameOf(d, x.train.stops.at(-1)!.station) : '';
    const state = !x
      ? ''
      : x.train.note || (x.train.cancel ? '停駛' : x.train.delay ? `晚${x.train.delay}分` : '準點');
    const tone = x?.train.cancel ? '#ff6a5c' : x?.train.delay ? '#ffcf5a' : '#7fe0a0';
    if (led) {
      if (!x || !s) continue;
      const off = x.train.cancel ? 0.45 : 1;
      items.push(
        text(planned, 40, y, 44, { family: PICTURE_MONO, weight: 700, fill: amber, opacity: off }),
        text(s.name.trim(), 210, y, fitSize(s.name.trim(), 36, 170), {
          weight: 700,
          fill: mix(s.color, '#ffffff', 0.45),
        }),
        text(x.train.no, 400, y, 36, {
          family: PICTURE_MONO,
          weight: 700,
          fill: amber,
          opacity: off,
        }),
        text(end, 540, y, fitSize(end, 42, 320), { weight: 700, fill: amber, opacity: off }),
        text(state, 880, y, fitSize(state, 36, 290), { weight: 700, fill: tone }),
      );
      continue;
    }
    flaps(planned, 40, y, 5, 32, 34);
    if (s && x) {
      items.push(
        rect(210, y - 26, 168, 52, { fill: s.color, radius: 6 }),
        text(s.name.trim(), 294, y + 1, fitSize(s.name.trim(), 30, 150), {
          anchor: 'middle',
          weight: 700,
          fill: on(s.color),
        }),
      );
    } else items.push(rect(210, y - 26, 168, 52, { fill: '#282d32', radius: 6 }));
    flaps(x?.train.no ?? '', 400, y, 4, 32, 34);
    flaps(end, 540, y, 6, 54, 40);
    flaps(state, 880, y, 6, 48, 30, tone);
  }
  if (!list.length)
    items.push(
      text('今天已經沒有車了', W / 2, top + 3.5 * pitch - 6, 38, {
        anchor: 'middle',
        weight: 700,
        fill: led ? amber : '#f3f1ea',
      }),
    );
  return { width: W, height: H, items };
}

/** 貼在月台上的時刻表：一行一個鐘頭 */
function hours(d: TrainDoc, trains: Train[]): Picture {
  const at = stationIndex(d);
  const sides = (['down', 'up'] as const).map((dir) => ({
    dir,
    list: departures(trains, at, 0).filter((x) => x.train.dir === dir),
  }));
  const shown = sides.filter((s) => s.list.length);
  if (!shown.length) return empty('這一站沒有車會開。');
  const all = shown.flatMap((s) =>
    s.list.map((x) => Math.floor((x.stop.dep - x.train.delay) / 60)),
  );
  const [h0, h1] = [Math.min(...all), Math.max(...all)];
  const most = Math.max(
    ...shown.flatMap((s) =>
      Array.from(
        { length: h1 - h0 + 1 },
        (_, k) =>
          s.list.filter((x) => Math.floor((x.stop.dep - x.train.delay) / 60) === h0 + k).length,
      ),
    ),
  );
  const cell = 62;
  const colW = 86 + Math.max(4, most) * cell + 16;
  const W = Math.max(820, 80 + shown.length * colW + (shown.length - 1) * 30);
  const wide = (W - 80 - (shown.length - 1) * 30) / shown.length;
  const row = 50;
  const top = 214;
  const H = top + (h1 - h0 + 1) * row + 110;
  const ink = '#22262b';
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: '#fbfaf5' }),
    rect(0, 0, W, 120, { fill: d.color }),
    text(nameOf(d, at), 40, 62, fitSize(nameOf(d, at), 58, W * 0.5), {
      weight: 900,
      fill: on(d.color),
    }),
    text(d.line.trim(), W - 40, 44, fitSize(d.line.trim(), 28, W * 0.4), {
      anchor: 'end',
      weight: 700,
      fill: on(d.color),
    }),
    text(`${d.company.trim()}　發車時刻表`.trim(), W - 40, 82, 21, {
      anchor: 'end',
      fill: on(d.color),
      opacity: 0.9,
    }),
  ];
  shown.forEach(({ dir, list }, k) => {
    const x = 40 + k * (wide + 30);
    const end = nameOf(d, dir === 'down' ? d.stations.length - 1 : 0);
    items.push(
      rect(x, 140, wide, 46, { fill: mix(d.color, '#ffffff', 0.82), radius: 6 }),
      text(`往 ${end}`, x + wide / 2, 164, fitSize(`往 ${end}`, 27, wide - 30), {
        anchor: 'middle',
        weight: 700,
        fill: ink,
      }),
    );
    for (let h = h0; h <= h1; h++) {
      const y = top + (h - h0) * row;
      if ((h - h0) % 2 === 0) items.push(rect(x, y - row / 2, wide, row, { fill: '#eef0ea' }));
      items.push(
        rect(x, y - row / 2, 66, row, { fill: ink }),
        text(String(h % 24), x + 33, y + 1, 28, {
          anchor: 'middle',
          weight: 700,
          family: PICTURE_MONO,
          fill: '#ffffff',
        }),
      );
      list
        .filter((t) => Math.floor((t.stop.dep - t.train.delay) / 60) === h)
        .slice(0, Math.floor((wide - 76) / cell))
        .forEach((t, i) => {
          const s = service(d, t.train);
          const cx = x + 86 + i * cell + 22;
          const m = String((t.stop.dep - t.train.delay) % 60).padStart(2, '0');
          items.push(
            text(m, cx, y + 1, 28, {
              anchor: 'middle',
              weight: 700,
              family: PICTURE_MONO,
              fill: s.color,
            }),
          );
          if (t.train.cancel)
            items.push(line(cx - 24, y + 1, cx + 24, y + 1, { stroke: '#c8281e', width: 3 }));
        });
    }
  });
  let lx = 40;
  for (const s of d.services) {
    if (!s.name.trim()) continue;
    items.push(
      circle(lx + 9, H - 44, 9, { fill: s.color }),
      text(s.name.trim(), lx + 26, H - 43, 21, { fill: ink }),
    );
    lx += 50 + [...s.name.trim()].length * 22;
  }
  if (trains.some((t) => t.cancel))
    items.push(text('劃掉的班次停駛', W - 40, H - 43, 19, { anchor: 'end', fill: '#c8281e' }));
  return { width: W, height: H, items };
}
const inRange = (d: TrainDoc, trains: Train[]) =>
  trains.filter((t) => t.path[0]!.dep < d.to * 60 && t.path.at(-1)!.arr >= d.from * 60);

/** 全線時刻表：一欄一班車 */
function table(d: TrainDoc, trains: Train[]): Picture {
  const list = inRange(d, trains)
    .filter((t) => t.dir === d.dir)
    .slice(0, 30);
  if (!list.length) return empty('這段時間沒有往這個方向的車。');
  const order = d.stations.map((_, i) => (d.dir === 'down' ? i : d.stations.length - 1 - i));
  const left = 190;
  const col = 84;
  const row = 46;
  const top = 206;
  const W = Math.max(760, left + list.length * col + 40);
  const H = top + order.length * row + 60;
  const ink = '#22262b';
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: '#fbfaf5' }),
    text(
      `${d.line.trim()}　往 ${nameOf(d, order.at(-1)!)}`,
      40,
      46,
      fitSize(`${d.line}　往 ${nameOf(d, order.at(-1)!)}`, 34, W - 330),
      { weight: 900, fill: ink },
    ),
    text(`${d.from}:00 – ${d.to % 24 || 24}:00`, W - 40, 48, 22, {
      anchor: 'end',
      fill: '#6b6f74',
    }),
    rect(40, 78, W - 80, 6, { fill: d.color }),
    text('車次', 56, 112, 20, { weight: 700, fill: '#6b6f74' }),
    text('車種', 56, 156, 20, { weight: 700, fill: '#6b6f74' }),
  ];
  order.forEach((s, i) => {
    const y = top + i * row;
    if (i % 2 === 0) items.push(rect(40, y - row / 2, W - 80, row, { fill: '#eef0ea' }));
    items.push(
      line(172, y - (i ? row : 0), 172, y, { stroke: d.color, width: i ? 5 : 0.01 }),
      text(nameOf(d, s), 156, y + 1, fitSize(nameOf(d, s), 24, 112), {
        anchor: 'end',
        weight: 700,
        fill: ink,
      }),
    );
  });
  order.forEach((_, i) => {
    items.push(circle(172, top + i * row, 7, { fill: '#ffffff', stroke: d.color, width: 4 }));
  });
  list.forEach((t, k) => {
    const s = service(d, t);
    const cx = left + 8 + k * col + col / 2;
    items.push(
      text(t.no, cx, 112, 22, { anchor: 'middle', weight: 700, family: PICTURE_MONO, fill: ink }),
      rect(cx - 38, 137, 76, 38, { fill: s.color, radius: 5 }),
      text(s.name.trim(), cx, 157, fitSize(s.name.trim(), 20, 70), {
        anchor: 'middle',
        weight: 700,
        fill: on(s.color),
      }),
      line(cx + col / 2, 98, cx + col / 2, H - 48, { stroke: '#cfd3cd', width: 1 }),
    );
    order.forEach((station, i) => {
      const y = top + i * row;
      const stop = stopAt(t, station);
      if (!stop) {
        items.push(
          path(`M${cx - 5} ${y - 9}L${cx} ${y + 9}M${cx + 1} ${y - 9}L${cx + 6} ${y + 9}`, {
            stroke: '#a9aea9',
            width: 1.8,
          }),
        );
        return;
      }
      const last = t.stops.at(-1) === stop;
      items.push(
        text(clock(last ? stop.arr : stop.dep), cx, y + 1, 23, {
          anchor: 'middle',
          family: PICTURE_MONO,
          weight: 600,
          fill: t.cancel ? '#a9aea9' : t.delay ? '#c8281e' : ink,
        }),
      );
    });
    if (t.cancel)
      items.push(
        rect(cx - 17, top + 4, 34, 74, { fill: '#c8281e', radius: 5 }),
        ...vertical('停駛', cx, top + 24, 24, { fill: '#ffffff', weight: 700 }),
      );
  });
  items.push(
    text(
      `斜線是不停的站。${list.some((t) => t.delay) ? '紅字是誤點之後的時間。' : ''}`,
      40,
      H - 24,
      17,
      { fill: '#6b6f74' },
    ),
  );
  return { width: W, height: H, items };
}

/** 運行圖：橫的是時間、直的是車站 */
function graph(d: TrainDoc, trains: Train[]): Picture {
  const span = (d.to - d.from) * 60;
  const [left, top] = [150, 120];
  const inner = Math.max(780, Math.min(2200, (d.to - d.from) * 170));
  const total = d.stations.slice(1).reduce((a, s) => a + s.run, 0);
  const tall = Math.max(420, Math.min(900, d.stations.length * 74));
  const [W, H] = [left + inner + 50, top + tall + 70];
  const ink = '#22262b';
  let sum = 0;
  const ys = d.stations.map((s, i) => {
    if (i) sum += s.run;
    return top + (sum / total) * tall;
  });
  const x = (t: number) => Math.round((left + ((t - d.from * 60) / span) * inner) * 10) / 10;
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: '#fbfaf5' }),
    text(`${d.line.trim()}　運行圖`, 40, 44, fitSize(`${d.line}　運行圖`, 34, W - 80), {
      weight: 900,
      fill: ink,
    }),
  ];
  for (let m = 0; m <= span; m += 10) {
    const hour = m % 60 === 0;
    items.push(
      line(x(d.from * 60 + m), top, x(d.from * 60 + m), top + tall, {
        stroke: d.color,
        width: hour ? 2 : 0.8,
        opacity: hour ? 0.55 : m % 30 ? 0.18 : 0.36,
      }),
    );
    if (hour)
      items.push(
        text(`${(d.from + m / 60) % 24 || (m ? 24 : 0)} 時`, x(d.from * 60 + m), top - 18, 19, {
          anchor: 'middle',
          weight: 700,
          fill: ink,
        }),
      );
  }
  d.stations.forEach((_, i) => {
    items.push(
      line(left, ys[i]!, left + inner, ys[i]!, { stroke: d.color, width: 1.6, opacity: 0.6 }),
      text(nameOf(d, i), left - 14, ys[i]!, fitSize(nameOf(d, i), 22, 126), {
        anchor: 'end',
        weight: 700,
        fill: ink,
      }),
    );
  });
  const lines: Shape[] = [];
  const labels: Shape[] = [];
  for (const t of inRange(d, trains)) {
    const s = service(d, t);
    const pts = t.path.flatMap((p) => [
      [x(p.arr), ys[p.station]!],
      [x(p.dep), ys[p.station]!],
    ]);
    lines.push(
      path(pts.map(([a, b], i) => `${i ? 'L' : 'M'}${a} ${b!.toFixed(1)}`).join(''), {
        stroke: s.color,
        width: 3.4,
        join: 'round',
        dash: t.cancel ? [7, 8] : undefined,
        opacity: t.cancel ? 0.55 : 1,
      }),
    );
    for (const p of t.stops) lines.push(circle(x(p.dep), ys[p.station]!, 3.6, { fill: s.color }));
    /* 車次寫在第一段線旁邊 */
    const [a, b] = [t.path[0]!, t.path[1]!];
    const [x1, y1, x2, y2] = [x(a.dep), ys[a.station]!, x(b.arr), ys[b.station]!];
    const turn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    if (x1 > left && x2 < left + inner)
      labels.push(
        text(t.no, (x1 + x2) / 2 + 13, (y1 + y2) / 2 + (t.dir === 'down' ? -4 : 6), 15, {
          anchor: 'middle',
          rotate: turn,
          weight: 700,
          fill: s.color,
          stroke: undefined,
        }),
      );
  }
  items.push(
    {
      type: 'group',
      clip: `M${left} ${top - 4}H${left + inner}V${top + tall + 4}H${left}Z`,
      items: lines,
    },
    ...labels,
  );
  let lx = left;
  for (const s of d.services) {
    items.push(
      line(lx, H - 32, lx + 34, H - 32, { stroke: s.color, width: 4 }),
      text(s.name.trim(), lx + 44, H - 31, 19, { fill: ink }),
    );
    lx += 80 + [...s.name.trim()].length * 20;
  }
  if (trains.some((t) => t.cancel))
    items.push(text('虛線：停駛', left + inner, H - 31, 17, { anchor: 'end', fill: '#6b6f74' }));
  return { width: W, height: H, items };
}
export function timetablePicture(d: TrainDoc, view = d.view): Picture {
  if (d.stations.length < 2) return empty('至少要有兩個車站。');
  return { board, hours, table, graph }[view](d, trainsOf(d));
}
