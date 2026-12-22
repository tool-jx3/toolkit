/** 路線圖、車廂路線條、站名牌的圖（向量） */
import { readableTextColor } from '@/core/color';
import { estimateTextWidth, num, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import {
  type DrawnStation,
  type LabelInput,
  type LabelPlace,
  layoutMap,
  lineShown,
  type MapLayout,
  numberStations,
  type P,
  placeLabels,
  roundPath,
  stationShown,
  type View,
} from './layout';
import { CELL, type Line, type MetroDoc, type Station } from './model';

const GREY = '#9aa0a8';
const GHOST = '#c0263c';
const SMUDGE = '■■■■■■■■';

/** 玩家看到的站名：不存在的車站可以塗掉 */
export function shownName(d: MetroDoc, s: Station, view: View): string {
  if (view === 'pl' && s.state === 'phantom' && d.phantom === 'smudge')
    return SMUDGE.slice(0, Math.max(2, Math.min(8, [...s.name].length)));
  return s.name;
}

/** 混一點紙色（線的淡色版） */
function mix(a: string, b: string, k: number): string {
  const v = (h: string, i: number) => Number.parseInt(h.slice(i, i + 2), 16);
  return `#${[1, 3, 5]
    .map((i) =>
      Math.round(v(a, i) * (1 - k) + v(b, i) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

const text = (
  x: number,
  y: number,
  t: string,
  size: number,
  fill: string,
  more: Partial<Extract<Shape, { type: 'text' }>> = {},
): Shape => ({ type: 'text', x, y, text: t, size, fill, ...more });

const closedOf = (d: MetroDoc) => d.closedText.trim() || '停用';

/* ---------- 車站的記號 ---------- */

function farthest(points: readonly P[]): [P, P] {
  let best: [P, P] = [points[0] as P, points[0] as P];
  let far = 0;
  for (const a of points)
    for (const b of points) {
      const l = Math.hypot(a.x - b.x, a.y - b.y);
      if (l > far) {
        far = l;
        best = [a, b];
      }
    }
  return best;
}

interface Mark {
  at: P;
  r: number;
  shapes: Shape[];
}

function stationMark(d: MetroDoc, s: DrawnStation, view: View): Mark {
  const w = d.lineWidth;
  const { station } = s;
  const points = s.dots.length
    ? s.dots.map((x) => x.p)
    : [{ x: station.x * CELL, y: station.y * CELL }];
  const [a, b] = farthest(points);
  const at = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const many = s.dots.length > 1;
  const ghost = station.state === 'phantom' && view === 'gm';
  const color =
    station.state === 'closed'
      ? GREY
      : ghost
        ? GHOST
        : many || !s.dots.length
          ? d.ink
          : (s.dots[0] as { line: Line }).line.color;
  const shapes: Shape[] = [];
  const r = many ? w * 0.95 : w * 0.8;
  const stroke = Math.max(2, w * 0.3);
  const spread = Math.hypot(a.x - b.x, a.y - b.y);
  const pill = (width: number, fill: string) => {
    if (spread > 1)
      shapes.push({
        type: 'path',
        d: `M${num(a.x)} ${num(a.y)}L${num(b.x)} ${num(b.y)}`,
        stroke: fill,
        width: width * 2,
        cap: 'round',
      });
    else shapes.push({ type: 'circle', x: at.x, y: at.y, r: width, fill });
  };
  const solid = d.marker === 'dot' && !many && station.state === 'open';
  pill(r + stroke / 2, solid ? d.paper : color);
  pill(r - stroke / 2, solid ? color : d.paper);
  if (station.state === 'closed') {
    const k = r * 0.5;
    shapes.push({
      type: 'path',
      d: `M${num(at.x - k)} ${num(at.y - k)}L${num(at.x + k)} ${num(at.y + k)}M${num(at.x + k)} ${num(at.y - k)}L${num(at.x - k)} ${num(at.y + k)}`,
      stroke: GREY,
      width: stroke,
      cap: 'round',
    });
  }
  if (ghost)
    shapes.push({
      type: 'circle',
      x: at.x,
      y: at.y,
      r: r + stroke * 1.8,
      stroke: GHOST,
      width: 1.5,
      dash: [4, 3],
    });
  return { at, r: r + stroke / 2 + spread / 2 + (ghost ? stroke : 0), shapes };
}

const numbersAt = (layout: MapLayout, s: DrawnStation): string[] =>
  s.dots.map((x) => layout.numbers.get(x.line.id)?.get(s.station.id) ?? '').filter(Boolean);

/* ---------- 路線圖 ---------- */

export interface MapPicture {
  picture: Picture;
  /** 格子 (0,0) 在圖上的位置（編輯層用） */
  origin: P;
  layout: MapLayout;
}

export function mapPicture(d: MetroDoc, view: View): MapPicture {
  const layout = layoutMap(d, view);
  const M = 40;
  const items: Shape[] = [];
  const title = d.title.trim();
  const subtitle = d.subtitle.trim();
  const head = title || subtitle ? (title ? 52 : 0) + (subtitle ? 28 : 0) + 8 : 0;
  const mapW = d.cols * CELL;
  const mapH = d.rows * CELL;
  const width = mapW + M * 2;
  const origin = { x: M, y: M + head };
  if (title) items.push(text(M, M + 20, title, 40, d.ink, { weight: 700 }));
  if (view === 'gm')
    items.push(
      { type: 'rect', x: width - M - 110, y: M, w: 110, h: 32, radius: 4, fill: GHOST },
      text(width - M - 55, M + 16, '主持人版', 18, '#ffffff', { weight: 700, anchor: 'middle' }),
    );
  if (subtitle) items.push(text(M, M + (title ? 62 : 12), subtitle, 20, mix(d.ink, d.paper, 0.35)));

  /* 線：底下先鋪一圈紙色，交叉的地方分得清楚 */
  const map: Shape[] = [];
  /* 不存在的線墊在最下面，紙色的邊才不會切到其他線 */
  const ordered = [...layout.lines].sort(
    (a, b) => Number(b.line.state === 'phantom') - Number(a.line.state === 'phantom'),
  );
  for (const l of ordered) {
    const path = roundPath(l.pts, CELL * 0.45);
    if (l.pts.length < 2) continue;
    const st = l.line.state;
    map.push({
      type: 'path',
      d: path,
      stroke: d.paper,
      width: d.lineWidth + 3,
      cap: 'butt',
      join: 'round',
    });
    if (st === 'open')
      map.push({
        type: 'path',
        d: path,
        stroke: l.line.color,
        width: d.lineWidth,
        cap: 'round',
        join: 'round',
      });
    else if (st === 'closed')
      map.push(
        {
          type: 'path',
          d: path,
          stroke: mix(l.line.color, d.paper, 0.55),
          width: d.lineWidth,
          join: 'round',
        },
        { type: 'path', d: path, stroke: d.paper, width: d.lineWidth * 0.45, join: 'round' },
      );
    else
      map.push({
        type: 'path',
        d: path,
        stroke: l.line.color,
        width: d.lineWidth * 0.7,
        dash: [d.lineWidth * 1.4, d.lineWidth],
        join: 'round',
      });
  }

  /* 站與站名 */
  const notes: { n: number; station: Station }[] = [];
  const labels: LabelInput[] = [];
  const colors = new Map<string, { row: string; color: string }[]>();
  const small = Math.max(9, d.labelSize * 0.68);
  for (const s of layout.stations) {
    const mark = stationMark(d, s, view);
    map.push(...mark.shapes);
    const { station } = s;
    const rows: LabelInput['rows'] = [];
    const tint: { row: string; color: string }[] = [];
    let name = shownName(d, station, view);
    if (view === 'gm' && station.note.trim()) {
      notes.push({ n: notes.length + 1, station });
      name += ` *${notes.length}`;
    }
    const nameColor =
      station.state === 'closed'
        ? GREY
        : station.state === 'phantom' && view === 'gm'
          ? GHOST
          : d.ink;
    if (name) {
      rows.push({ text: name, size: d.labelSize });
      tint.push({ row: name, color: nameColor });
    }
    const second = [
      d.numbers ? numbersAt(layout, s).join('／') : '',
      station.state === 'phantom' && view === 'pl' && d.phantom === 'smudge'
        ? ''
        : station.sub.trim(),
      station.state === 'closed' ? closedOf(d) : '',
    ]
      .filter(Boolean)
      .join('　');
    if (second) {
      rows.push({ text: second, size: small });
      tint.push({ row: second, color: mix(nameColor, d.paper, 0.25) });
    }
    if (!rows.length) continue;
    colors.set(station.id, tint);
    labels.push({
      id: station.id,
      at: mark.at,
      r: mark.r,
      anchor: station.anchor,
      rows,
      weight: s.dots.length,
    });
  }
  const placed = placeLabels(
    labels,
    layout.lines.map((l) => ({ pts: l.pts, width: d.lineWidth })),
    { x: -M + 6, y: -10, w: mapW + M * 2 - 12, h: mapH + 20 },
  );
  for (const l of labels) {
    const p = placed.get(l.id) as LabelPlace;
    let y = p.box.y;
    l.rows.forEach((r, i) => {
      const x =
        p.align === 'start'
          ? p.box.x
          : p.align === 'end'
            ? p.box.x + p.box.w
            : p.box.x + p.box.w / 2;
      map.push(
        text(x, y + r.size * 0.6, r.text, r.size, colors.get(l.id)?.[i]?.color ?? d.ink, {
          weight: i === 0 ? 600 : 400,
          anchor: p.align,
          stroke: d.paper,
          width: 4,
        }),
      );
      y += r.size * 1.2;
    });
  }
  items.push({ type: 'group', x: origin.x, y: origin.y, items: map });

  /* 圖例 */
  let y = origin.y + mapH + 24;
  const listed = d.lines.filter((l) => !l.branch && lineShown(l, view) && l.stops.length > 1);
  if (d.legend && listed.length) {
    let x = M;
    for (const l of listed) {
      const label = `${l.name || '未命名'}${
        l.state === 'closed' ? `（${closedOf(d)}）` : l.state === 'phantom' ? '（不存在）' : ''
      }`;
      const badge = l.code ? Math.max(34, estimateTextWidth(l.code, 18) + 16) : 0;
      const w = 40 + badge + 8 + estimateTextWidth(label, 18) + 28;
      if (x + w > width - M && x > M) {
        x = M;
        y += 36;
      }
      items.push({
        type: 'path',
        d: `M${num(x)} ${num(y + 13)}h34`,
        stroke: l.state === 'closed' ? mix(l.color, d.paper, 0.55) : l.color,
        width: Math.min(12, d.lineWidth),
        dash: l.state === 'phantom' ? [9, 6] : undefined,
      });
      if (l.code)
        items.push(
          { type: 'rect', x: x + 42, y: y + 1, w: badge, h: 24, radius: 5, fill: l.color },
          text(x + 42 + badge / 2, y + 13, l.code, 17, readableTextColor(l.color), {
            weight: 700,
            anchor: 'middle',
          }),
        );
      items.push(text(x + 42 + badge + (badge ? 8 : 0), y + 13, label, 18, d.ink));
      x += w;
    }
    y += 40;
  }
  if (view === 'gm' && notes.length) {
    y += 8;
    items.push(text(M, y + 12, '主持人筆記', 20, GHOST, { weight: 700 }));
    y += 32;
    for (const { n, station } of notes)
      for (const [i, line] of wrapEstimated(
        `*${n} ${station.name}：${station.note.trim()}`,
        17,
        width - M * 2,
      ).entries()) {
        items.push(text(M + (i ? 28 : 0), y + 10, line, 17, d.ink));
        y += 26;
      }
  }
  return {
    picture: { width, height: Math.round(y + M - 16), background: d.paper, items },
    origin,
    layout,
  };
}

/* ---------- 車廂路線條 ---------- */

/** 直書：中文一字一行，英數整段轉 90 度 */
function vertical(
  x: number,
  top: number,
  t: string,
  size: number,
  fill: string,
): { shapes: Shape[]; h: number } {
  const shapes: Shape[] = [];
  let y = top;
  for (const part of t.match(/[\u2e80-\u{10ffff}■]|[^\u2e80-\u{10ffff}■]+/gu) ?? []) {
    if (/[\u2e80-\u{10ffff}■]/u.test(part)) {
      const turned = /[（）「」『』—－…～]/.test(part);
      shapes.push(
        text(x, y + size / 2, part, size, fill, {
          anchor: 'middle',
          weight: 600,
          rotate: turned ? 90 : undefined,
        }),
      );
      y += size * 1.08;
    } else if (part.trim()) {
      const w = estimateTextWidth(part.trim(), size) + size * 0.2;
      shapes.push(
        text(x, y + w / 2, part.trim(), size, fill, { anchor: 'middle', weight: 600, rotate: 90 }),
      );
      y += w + size * 0.1;
    } else y += size * 0.4;
  }
  return { shapes, h: y - top };
}

export function boardLine(d: MetroDoc, view: View): Line | null {
  const ok = d.lines.filter((l) => l.stops.length > 1 && lineShown(l, view));
  return ok.find((l) => l.id === d.board.line) ?? ok[0] ?? null;
}

/** 這條線的站（玩家看得到的），照行車方向 */
export function boardStops(d: MetroDoc, l: Line, view: View): { s: Station; skip: boolean }[] {
  const by = new Map(d.stations.map((s) => [s.id, s]));
  const out = l.stops
    .map((sid) => ({ s: by.get(sid) as Station, skip: l.skips.includes(sid) }))
    .filter((x) => stationShown(d, x.s, view));
  return d.board.reverse ? out.reverse() : out;
}

export function boardStation(d: MetroDoc, l: Line, view: View): number {
  const stops = boardStops(d, l, view);
  const i = stops.findIndex((x) => x.s.id === d.board.station && !x.skip);
  return i >= 0
    ? i
    : Math.max(
        0,
        stops.findIndex((x) => !x.skip),
      );
}

const blank = (d: MetroDoc, message: string): Picture => ({
  width: 900,
  height: 240,
  background: d.paper,
  items: [text(450, 120, message, 26, GREY, { anchor: 'middle' })],
});

export function stripPicture(d: MetroDoc, view: View): Picture {
  const l = boardLine(d, view);
  if (!l) return blank(d, '先在路線上接兩站以上');
  const stops = boardStops(d, l, view);
  if (stops.length < 2) return blank(d, '這條線看得到的站不到兩站');
  const here = boardStation(d, l, view);
  const numbers = numberStations(d);
  const gap = 92;
  const M = 60;
  const width = Math.max(900, M * 2 + gap * (stops.length - 1) + 40);
  const step = (width - M * 2 - 20) / (stops.length - 1);
  const items: Shape[] = [];
  /* 上緣：線的顏色 */
  items.push({ type: 'rect', x: 0, y: 0, w: width, h: 64, fill: l.color });
  const on = readableTextColor(l.color);
  const end = stops[stops.length - 1] as { s: Station };
  const name = l.name || '未命名';
  let x = 32;
  if (l.code) {
    const w = Math.max(44, estimateTextWidth(l.code, 26) + 20);
    items.push(
      { type: 'rect', x, y: 12, w, h: 40, radius: 8, fill: on },
      text(x + w / 2, 32, l.code, 26, l.color, { weight: 700, anchor: 'middle' }),
    );
    x += w + 14;
  }
  items.push(text(x, 32, name, 30, on, { weight: 700 }));
  x += estimateTextWidth(name, 30) + 28;
  items.push(text(x, 32, l.loop ? '環狀行駛' : `往 ${shownName(d, end.s, view)}`, 22, on));
  if (d.subtitle.trim())
    items.push(text(width - 32, 32, d.subtitle.trim(), 20, on, { anchor: 'end' }));

  const y = 128;
  const at = (i: number) => M + step * i;
  const tail = l.loop ? 34 : 0;
  const passed = mix(l.color, d.paper, 0.6);
  items.push({
    type: 'rect',
    x: at(0) - tail,
    y: y - 8,
    w: at(here) - at(0) + tail,
    h: 16,
    fill: passed,
  });
  items.push({
    type: 'rect',
    x: at(here),
    y: y - 8,
    w: at(stops.length - 1) - at(here) + tail,
    h: 16,
    fill: l.state === 'closed' ? mix(l.color, d.paper, 0.4) : l.color,
  });
  /* 行車方向 */
  for (let i = here; i < stops.length - 1; i++) {
    const mx = (at(i) + at(i + 1)) / 2;
    items.push({
      type: 'path',
      d: `M${num(mx - 4)} ${y - 5}l6 5l-6 5`,
      stroke: on,
      width: 2.4,
      cap: 'round',
      join: 'round',
    });
  }
  let bottom = y + 40;
  stops.forEach(({ s, skip }, i) => {
    const cx = at(i);
    const ghost = s.state === 'phantom' && view === 'gm';
    const color =
      s.state === 'closed'
        ? GREY
        : ghost
          ? GHOST
          : skip || i < here
            ? mix(d.ink, d.paper, 0.45)
            : d.ink;
    if (skip) items.push({ type: 'rect', x: cx - 2, y: y - 14, w: 4, h: 28, fill: color });
    else {
      items.push({
        type: 'circle',
        x: cx,
        y,
        r: i === here ? 17 : 12,
        fill: i === here ? GHOST : d.paper,
        stroke: i === here ? d.paper : color,
        width: 4,
      });
      if (s.state === 'closed')
        items.push({
          type: 'path',
          d: `M${num(cx - 5)} ${y - 5}l10 10M${num(cx + 5)} ${y - 5}l-10 10`,
          stroke: GREY,
          width: 3,
        });
    }
    if (i === here)
      items.push(text(cx, y - 32, '本站', 18, GHOST, { anchor: 'middle', weight: 700 }));
    let ty = y + 28;
    const no = d.numbers && !skip ? numbers.get(l.id)?.get(s.id) : '';
    if (no) {
      items.push(text(cx, ty + 8, no, 15, color, { anchor: 'middle' }));
      ty += 24;
    }
    const v = vertical(
      cx,
      ty,
      shownName(d, s, view) || '？',
      i === here ? 28 : 24,
      i === here ? GHOST : color,
    );
    items.push(...v.shapes);
    ty += v.h + 6;
    const foot = s.state === 'closed' ? closedOf(d) : skip ? '不停' : '';
    if (foot) {
      items.push(text(cx, ty + 8, foot, 14, color, { anchor: 'middle' }));
      ty += 22;
    }
    /* 轉乘 */
    if (!skip && s.state === 'open')
      for (const o of d.lines) {
        if (
          o === l ||
          o.branch ||
          !lineShown(o, view) ||
          !o.stops.includes(s.id) ||
          o.skips.includes(s.id)
        )
          continue;
        const label = o.code || [...o.name].slice(0, 2).join('') || '？';
        const w = Math.max(30, estimateTextWidth(label, 15) + 12);
        items.push(
          { type: 'rect', x: cx - w / 2, y: ty, w, h: 22, radius: 5, fill: o.color },
          text(cx, ty + 11, label, 15, readableTextColor(o.color), {
            anchor: 'middle',
            weight: 700,
          }),
        );
        ty += 26;
      }
    bottom = Math.max(bottom, ty);
  });
  return { width, height: Math.round(bottom + 28), background: d.paper, items };
}

/* ---------- 站名牌 ---------- */

export function signPicture(d: MetroDoc, view: View): Picture {
  const l = boardLine(d, view);
  if (!l) return blank(d, '先在路線上接兩站以上');
  const stops = boardStops(d, l, view).filter((x) => !x.skip);
  const all = boardStops(d, l, view);
  const here = all[boardStation(d, l, view)];
  if (!here || stops.length < 1) return blank(d, '這條線沒有看得到的站');
  const i = stops.findIndex((x) => x.s.id === here.s.id);
  const n = stops.length;
  const prev = l.loop && n > 2 ? stops[(i - 1 + n) % n] : stops[i - 1];
  const next = l.loop && n > 2 ? stops[(i + 1) % n] : stops[i + 1];
  const numbers = numberStations(d).get(l.id);
  const W = 1200;
  const H = 560;
  const s = here.s;
  const items: Shape[] = [];
  const name = shownName(d, s, view) || '？';
  const size = Math.min(150, Math.floor(1000 / Math.max(1, estimateTextWidth(name, 1))));
  const no = d.numbers ? numbers?.get(s.id) : '';
  if (no) {
    const w = estimateTextWidth(no, 44) + 40;
    items.push(
      {
        type: 'rect',
        x: W / 2 - w / 2,
        y: 36,
        w,
        h: 68,
        radius: 14,
        fill: d.paper,
        stroke: l.color,
        width: 8,
      },
      text(W / 2, 71, no, 44, d.ink, { anchor: 'middle', weight: 700 }),
    );
  }
  items.push(text(W / 2, 205, name, size, d.ink, { anchor: 'middle', weight: 700 }));
  const sub = [s.sub.trim(), s.state === 'closed' ? closedOf(d) : ''].filter(Boolean).join('　');
  if (sub) items.push(text(W / 2, 318, sub, 40, mix(d.ink, d.paper, 0.3), { anchor: 'middle' }));
  /* 色帶：往下一站的箭頭 */
  items.push({ type: 'rect', x: 0, y: 366, w: W, h: 64, fill: l.color });
  const on = readableTextColor(l.color);
  items.push({ type: 'rect', x: W / 2 - 32, y: 366, w: 64, h: 64, fill: d.paper });
  if (next)
    items.push({
      type: 'path',
      d: 'M1120 380l22 18l-22 18',
      stroke: on,
      width: 8,
      cap: 'round',
      join: 'round',
    });
  const side = (x: typeof prev, right: boolean) => {
    if (!x) return;
    const t = shownName(d, x.s, view) || '？';
    const sz = Math.min(46, Math.floor(480 / Math.max(1, estimateTextWidth(t, 1))));
    const px = right ? W - 48 : 48;
    const anchor = right ? 'end' : 'start';
    const xn = d.numbers ? numbers?.get(x.s.id) : '';
    items.push(text(px, 474, t, sz, d.ink, { anchor, weight: 600 }));
    const small = [xn, x.s.sub.trim()].filter(Boolean).join('　');
    if (small) items.push(text(px, 520, small, 26, mix(d.ink, d.paper, 0.3), { anchor }));
  };
  side(prev, false);
  side(next, true);
  return { width: W, height: H, background: d.paper, items };
}
