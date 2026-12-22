/**
 * 一頁的版面（純計算；量字寬由呼叫端給）：路線的走法、名字的斷行、編號、標籤與出沒的小牌、標示文字、
 * 跨頁的小牌各放在哪裡。畫圖（page.ts）、點選（hit.ts）、裁切範圍都用同一份。
 */
import { breakText } from '@/core/typeset';
import { type Edition, exitsOf } from '../edition';
import {
  anchorOf,
  type Box,
  boxOf,
  crossings,
  grow,
  markBox,
  outlineOf,
  overlapArea,
  pageBox,
  segmentHitsBox,
  textRoom,
  unionBox,
} from '../geometry';
import { pageTitle, placeTitle } from '../listing';
import type { Page, Place, Pt, Route } from '../model';
import { layoutRoutes, placeLabel, type RouteLine } from '../routing';
import { S } from '../strings';
import { STYLE_SPECS } from '../themes';

/** 量一段字的寬度（px）；face：名字或標示的字型 */
export type Measure = (text: string, size: number, face: 'name' | 'text') => number;

export interface PlacePlan {
  place: Place;
  /** 名字的行與字級 */
  lines: string[];
  size: number;
  center: Pt;
  /** 編號（空的＝不顯示） */
  no: string;
  noAt: Pt;
  noSize: number;
  noBox: Box;
  chips: Chip[];
  /** 「未公開」的小牌（GM 版；公開的地點是 null） */
  hidden: Box | null;
}

export interface Chip {
  kind: 'tag' | 'person';
  text: string;
  box: Box;
}

export interface LabelPlan {
  route: Route;
  text: string;
  box: Box;
}

export interface BadgePlan {
  route: Route;
  /** 畫在哪個地點旁邊 */
  placeId: string;
  text: string;
  box: Box;
  secret: boolean;
}

export interface PagePlan {
  page: Page;
  /** 要標成未公開的符號與塗鴉（關掉的，和在未公開的地點裡的；玩家版沒有） */
  hidden: ReadonlySet<string>;
  lines: Map<string, RouteLine>;
  routes: Route[];
  places: PlacePlan[];
  labels: LabelPlan[];
  badges: BadgePlan[];
  /** 標題與頁名（不印時是空的） */
  title: { text: string; size: number; at: Pt }[];
  /** 有東西的範圍（空的頁是 null） */
  box: Box | null;
}

const LINE_HEIGHT = 1.24;
const NAME_MIN = 12;
const NAME_LINES = 4;
export const LABEL_SIZE = 16;
export const CHIP_SIZE = 14;
export const HIDDEN_SIZE = 13;
const CHIP_H = 22;
export const BADGE_SIZE = 16;
/** 種類的記號大小 */
export const GLYPH = 30;
/** 路太短時記號跟著縮小，短過這個就不畫 */
export const GLYPH_MIN = 12;
const TITLE_AT = { x: 40, y: 36 };
const TITLE_SIZE = 34;
const TITLE_LINE = 1.36;
const TITLE_GAP = 20;

/** 名字斷行：放得進外形裡的最大字級（最小 12；再放不下就用 12 px 多幾行） */
export function fitName(
  name: string,
  room: { w: number; h: number },
  want: number,
  measure: Measure,
): { lines: string[]; size: number } {
  const text = name.trim();
  if (!text) return { lines: [], size: want };
  for (let size = want; ; size = Math.max(NAME_MIN, size - 1)) {
    const lines = breakText(text, {
      limit: room.w,
      unit: (ch) => measure(ch, size, 'name'),
    }).map((l) => l.join('').trim());
    const fits =
      lines.length <= NAME_LINES &&
      lines.length * size * LINE_HEIGHT <= room.h &&
      lines.every((l) => measure(l, size, 'name') <= room.w * 1.02);
    /* 字級大得要從詞的中間斷開時也再小一點：三行以上而且還能縮 */
    if (fits || size <= NAME_MIN) return { lines, size };
  }
}

export const nameLineHeight = (size: number): number => size * LINE_HEIGHT;

/** 編號放在外框的左上：從中心往左上的方向碰到外框的地方 */
export function numberSpot(p: Place): Pt {
  const c = anchorOf(p);
  if (p.shape === 'rect') return { x: p.x, y: p.y };
  const to = { x: c.x - p.w * 2, y: c.y - p.h * 2 };
  const t = crossings(p, c, to)[0] ?? 0.25;
  return { x: c.x + (to.x - c.x) * t, y: c.y + (to.y - c.y) * t };
}

const shorten = (t: string, max: number) => {
  const list = Array.from(t);
  return list.length > max ? `${list.slice(0, max).join('')}…` : t;
};

/** 標籤與出沒：一排一排放在外框下緣（壓在邊上），放不下就換行 */
function chipRows(p: Place, measure: Measure): Chip[] {
  const items = [
    ...p.tags.map((text) => ({ kind: 'tag' as const, text })),
    ...p.people
      .map((q) => q.name.trim())
      .filter(Boolean)
      .map((name) => ({ kind: 'person' as const, text: shorten(name, 10) })),
  ];
  if (!items.length) return [];
  const max = Math.max(p.w, 180);
  const rows: { items: { kind: Chip['kind']; text: string; w: number }[]; w: number }[] = [];
  for (const it of items) {
    const w = measure(it.text, CHIP_SIZE, 'text') + (it.kind === 'person' ? 32 : 16);
    const row = rows[rows.length - 1];
    if (row && row.w + 4 + w <= max) {
      row.items.push({ ...it, w });
      row.w += 4 + w;
    } else rows.push({ items: [{ ...it, w }], w });
  }
  const cx = anchorOf(p).x;
  const bottom = Math.max(...outlineOf(p).map((q) => q.y));
  return rows.flatMap((row, i) => {
    let x = cx - row.w / 2;
    const y = bottom - CHIP_H / 2 + i * (CHIP_H + 3);
    return row.items.map((it) => {
      const chip = { kind: it.kind, text: it.text, box: { x, y, w: it.w, h: CHIP_H } };
      x += it.w + 4;
      return chip;
    });
  });
}

const ARROWS = { up: '↑', down: '↓', side: '⇒' } as const;

/** 編號的小圓牌：一位數是圓，兩位以上往左右拉長 */
function numberBox(at: Pt, no: string, size: number): Box {
  const h = size * 1.62;
  const w = Math.max(h, no.length * size * 0.62 + size * 0.95);
  return { x: at.x - w / 2, y: at.y - h / 2, w, h };
}

/** 「未公開」：外框的右上 */
function hiddenBox(p: Place, measure: Measure): Box {
  const w = measure(S.sheet.hidden, HIDDEN_SIZE, 'text') + 14;
  const top = Math.min(...outlineOf(p).map((q) => q.y));
  const x = Math.min(p.x + p.w - w * 0.7, anchorOf(p).x + p.w * 0.36 - w / 2);
  return { x, y: top - 11, w, h: 21 };
}

/** 跨頁的小牌：放在地點的下、上、右、左，挑和別的東西重疊最少的一邊（也盡量不蓋住路線） */
function placeBadge(
  p: Place,
  size: { w: number; h: number },
  avoid: readonly Box[],
  lines: Iterable<RouteLine>,
  sheet: { w: number; h: number },
  /** 地點與它的標籤最下面到哪裡 */
  low: number,
): Box {
  const paths = [...lines].map((l) => l.pts);
  const c = anchorOf(p);
  const gap = 8;
  const spots = [0, 1, 2].flatMap((i) => {
    const step = i * (size.h + 5);
    return [
      { x: c.x - size.w / 2, y: low + gap + step },
      { x: c.x - size.w / 2, y: p.y - gap - size.h - step },
      { x: p.x + p.w + gap, y: c.y - size.h / 2 + step },
      { x: p.x - gap - size.w, y: c.y - size.h / 2 + step },
    ];
  });
  let best: Box = { ...spots[0], ...size };
  let least = Number.POSITIVE_INFINITY;
  spots.forEach((s, i) => {
    const box = { ...s, ...size };
    const covered = paths.filter((pts) =>
      pts.some((q, k) => k > 0 && segmentHitsBox(pts[k - 1], q, box)),
    ).length;
    /* 凸出紙外的部分和疊到別的東西一樣不好 */
    const outside = size.w * size.h - overlapArea(box, { x: 0, y: 0, ...sheet });
    const score =
      (avoid.reduce((n, b) => n + overlapArea(grow(box, 2), b), 0) + outside) * 10 +
      covered * 40 +
      i;
    if (score < least) {
      least = score;
      best = box;
    }
  });
  return best;
}

/** 路上放得下多大的記號 */
export function glyphSize(line: RouteLine): number {
  if (line.touching) return GLYPH * 0.8;
  return Math.min(GLYPH, line.length * 0.72);
}

/** 有種類記號的路線（走路沒有） */
export const hasGlyph = (r: Route): boolean => r.kind !== 'walk';

export interface PlanOptions {
  /** 標題放在內容的正上方（裁到有東西的地方時）；不給時在紙的左上角 */
  titleAbove?: boolean;
}

export function planPage(
  ed: Edition,
  page: Page,
  measure: Measure,
  { titleAbove = false }: PlanOptions = {},
): PagePlan {
  const look = ed.look;
  const spec = STYLE_SPECS[look.style];
  const lines = layoutRoutes(page.places, ed.routes, { octo: spec.octo });
  const routes = ed.routes.filter((r) => lines.has(r.id));

  const places: PlacePlan[] = page.places.map((place) => {
    const chips = chipRows(place, measure);
    /* 標籤壓在下緣：名字往上讓一點 */
    const lift = chips.length ? CHIP_H / 2 : 0;
    const room = textRoom(place);
    const fit = fitName(place.name, { w: room.w, h: room.h - lift }, look.nameSize, measure);
    const no = ed.showNo ? String(ed.no.get(place.id) ?? '') : '';
    const noAt = numberSpot(place);
    const noSize = Math.max(13, Math.min(20, look.nameSize * 0.72));
    return {
      place,
      ...fit,
      center: { x: anchorOf(place).x, y: anchorOf(place).y - lift / 2 },
      no,
      noAt,
      noSize,
      noBox: numberBox(noAt, no, noSize),
      chips,
      hidden: place.secret ? hiddenBox(place, measure) : null,
    };
  });

  const boxes = page.places.map(boxOf);
  const taken: Box[] = [
    ...boxes,
    ...places.flatMap((p) => [
      ...p.chips.map((c) => c.box),
      ...(p.no ? [p.noBox] : []),
      ...(p.hidden ? [p.hidden] : []),
    ]),
    ...page.marks.map(markBox),
  ];

  /* 跨頁的小牌先放（只能在地點旁邊），標示文字再避開它們 */
  const badges: BadgePlan[] = [];
  const exits = exitsOf(ed);
  for (const { place: p, chips } of places) {
    const low = Math.max(p.y + p.h, ...chips.map((c) => c.box.y + c.box.h));
    for (const e of exits.get(p.id) ?? []) {
      if (!e.heading) continue;
      const where = e.heading === 'side' ? areaName(ed, e.toPage) : '';
      const label = e.route.label.trim();
      const text = `${ARROWS[e.heading]} ${placeTitle(ed, e.to)}${where}${label ? `・${label}` : ''}`;
      const size = { w: measure(text, BADGE_SIZE, 'text') + 18, h: 26 };
      const box = placeBadge(p, size, taken, lines.values(), page, low);
      taken.push(box);
      badges.push({ route: e.route, placeId: p.id, text, box, secret: e.route.secret });
    }
  }

  /* 路線中間的記號也要避開（含自己的） */
  for (const r of routes) {
    const line = lines.get(r.id) as RouteLine;
    const g = hasGlyph(r) ? glyphSize(line) : 0;
    if (g >= GLYPH_MIN)
      taken.push(grow({ x: line.joint.x - g / 2, y: line.joint.y - g / 2, w: g, h: g }, 3));
  }
  const all = [...lines.values()];
  const labels: LabelPlan[] = [];
  for (const r of routes) {
    const text = r.label.trim();
    const line = lines.get(r.id) as RouteLine;
    if (!text) continue;
    const size = { w: measure(text, LABEL_SIZE, 'text') + 16, h: 24 };
    const box = placeLabel(line, size, taken, all);
    taken.push(box);
    labels.push({ route: r, text, box });
  }

  const inner = unionBox([
    ...taken,
    ...[pageBox(page)].flatMap((b) => b ?? []),
    ...routes.map((r) => {
      const pts = (lines.get(r.id) as RouteLine).pts;
      const x = Math.min(...pts.map((q) => q.x));
      const y = Math.min(...pts.map((q) => q.y));
      return {
        x,
        y,
        w: Math.max(...pts.map((q) => q.x)) - x,
        h: Math.max(...pts.map((q) => q.y)) - y,
      };
    }),
  ]);
  const title = look.heading ? titleLines(ed, page) : [];
  const titleH = title.reduce((s, t) => s + t.size * TITLE_LINE, 0);
  const at =
    titleAbove && inner ? { x: inner.x, y: inner.y - titleH - TITLE_GAP } : { ...TITLE_AT };
  let y = at.y;
  const placed = title.map((t) => {
    const out = { ...t, at: { x: at.x, y } };
    y += t.size * TITLE_LINE;
    return out;
  });
  const box = inner
    ? unionBox([
        inner,
        ...placed.map((t) => ({ ...t.at, w: measure(t.text, t.size, 'name'), h: t.size * 1.2 })),
      ])
    : null;
  const hidden = new Set(
    [...page.marks, ...page.doodles]
      .filter((x) => x.secret || ed.veiled.has(x.id))
      .map((x) => x.id),
  );
  return { page, hidden, lines, routes, places, labels, badges, title: placed, box };
}

/** 地圖標題與頁名（沒寫的不印；好幾頁時沒寫頁名就印「第 N 頁」） */
function titleLines(ed: Edition, page: Page): { text: string; size: number }[] {
  const main = ed.title.trim();
  const sub =
    page.name.trim() || (ed.pages.length > 1 ? pageTitle(page, ed.pages.indexOf(page)) : '');
  return [
    ...(main ? [{ text: main, size: TITLE_SIZE }] : []),
    ...(sub ? [{ text: sub, size: main ? 22 : TITLE_SIZE }] : []),
  ];
}

/** 去別區時寫出那一頁的名字 */
function areaName(ed: Edition, to: Page): string {
  return `（${pageTitle(to, ed.pages.indexOf(to))}）`;
}
