/**
 * 對地圖做的事：新增、刪除、複製、移動、換頁、換順序、路線、自動排列。每個動作一步復原（拖曳由 Board 開手勢）。
 * 回傳字串＝做不到的原因（介面跳提示），null＝做好了。
 */
import { arrangePlaces } from './arrange';
import {
  type Box,
  boxOf,
  contains,
  cornersToPlace,
  doodleBox,
  doodlePoints,
  outlineOf,
  unionBox,
} from './geometry';
import {
  type Doc,
  GRID_STEP,
  LIMITS,
  type Mark,
  newPage,
  newPlace,
  newRoute,
  type Page,
  PLACE_MIN,
  type Place,
  type Pt,
  placeIndex,
  type Route,
  type RouteKind,
  SHEET_MAX,
  uid,
} from './model';
import {
  docNow,
  edit,
  goPage,
  pageNow,
  pageOf,
  patchView,
  select,
  uiNow,
  useDoc,
  useUi,
  viewNow,
} from './store';
import { S } from './strings';

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(lo, hi), Math.max(lo, v));
export const snapTo = (v: number, on: boolean): number =>
  on ? Math.round(v / GRID_STEP) * GRID_STEP : Math.round(v);

const livePage = (d: Doc, id = viewNow().pageId): Page => pageOf(d, id);

export const findRoute = (d: Doc, id: string): Route | undefined =>
  d.routes.find((r) => r.id === id);

/* ---------- 選取的東西 ---------- */

export interface Picked {
  places: Place[];
  routes: Route[];
  marks: Mark[];
  doodles: Page['doodles'];
}

/** 目前這一頁選到的東西 */
export function pickedOf(d: Doc, page: Page, sel: readonly string[]): Picked {
  const ids = new Set(sel);
  return {
    places: page.places.filter((p) => ids.has(p.id)),
    routes: d.routes.filter((r) => ids.has(r.id)),
    marks: page.marks.filter((m) => ids.has(m.id)),
    doodles: page.doodles.filter((s) => ids.has(s.id)),
  };
}

export const markBox = (m: Mark): Box => ({
  x: m.x - m.size / 2,
  y: m.y - m.size / 2,
  w: m.size,
  h: m.size,
});

/** 移動地點時一起走的符號與塗鴉（畫在它裡面的） */
export function companionsOf(page: Page, placeIds: ReadonlySet<string>): string[] {
  const moving = page.places.filter((p) => placeIds.has(p.id));
  const inside = (q: Pt) => moving.some((p) => contains(p, q));
  return [
    ...page.marks.filter(inside).map((m) => m.id),
    ...page.doodles
      .filter((s) => {
        const pts = doodlePoints(s);
        return pts.filter(inside).length * 2 > pts.length;
      })
      .map((s) => s.id),
  ];
}

/** 一起移動的東西開始時的樣子（拖曳、方向鍵） */
export interface MoveBase {
  pageId: string;
  places: Place[];
  marks: Mark[];
  doodles: Page['doodles'];
  bends: { id: string; bends: Pt[] }[];
  box: Box;
}

export function moveBase(sel: readonly string[]): MoveBase | null {
  const d = docNow();
  const page = pageNow();
  const own = pickedOf(d, page, sel);
  const placeIds = new Set(own.places.map((p) => p.id));
  const ids = new Set([...sel, ...companionsOf(page, placeIds)]);
  const marks = page.marks.filter((m) => ids.has(m.id));
  const doodles = page.doodles.filter((s) => ids.has(s.id));
  /* 兩端都一起移動的路線，彎折的點也跟著走 */
  const bends = d.routes
    .filter((r) => r.bends.length && placeIds.has(r.a) && placeIds.has(r.b))
    .map((r) => ({ id: r.id, bends: r.bends }));
  const box = unionBox([
    ...own.places.map(boxOf),
    ...marks.map(markBox),
    ...doodles.map(doodleBox),
  ]);
  return box ? { pageId: page.id, places: own.places, marks, doodles, bends, box } : null;
}

/** 從開始的位置移動 (dx, dy)；整組不超出紙 */
export function applyMove(base: MoveBase, dx: number, dy: number): void {
  edit((d) => {
    const page = livePage(d, base.pageId);
    const b = base.box;
    const mx = Math.round(clamp(dx, Math.min(0, -b.x), Math.max(0, page.w - b.x - b.w)));
    const my = Math.round(clamp(dy, Math.min(0, -b.y), Math.max(0, page.h - b.y - b.h)));
    const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((v) => [v.id, v]));
    const places = byId(page.places);
    for (const p of base.places) {
      const q = places.get(p.id);
      if (q) [q.x, q.y] = [p.x + mx, p.y + my];
    }
    const marks = byId(page.marks);
    for (const m of base.marks) {
      const q = marks.get(m.id);
      if (q) [q.x, q.y] = [m.x + mx, m.y + my];
    }
    const doodles = byId(page.doodles);
    for (const s of base.doodles) {
      const q = doodles.get(s.id);
      if (q) q.pts = s.pts.map((v, i) => v + (i % 2 ? my : mx));
    }
    const routes = byId(d.routes);
    for (const r of base.bends) {
      const q = routes.get(r.id);
      if (q) q.bends = r.bends.map((p) => ({ x: p.x + mx, y: p.y + my }));
    }
  });
}

/** 方向鍵：連按併成一步復原 */
export function nudge(dx: number, dy: number, big: boolean, at: number): boolean {
  const sel = uiNow().sel;
  const base = moveBase(sel);
  if (!base) return false;
  const step = viewNow().snap ? GRID_STEP * (big ? 5 : 1) : big ? 10 : 1;
  useDoc.repeatStep(() => applyMove(base, dx * step, dy * step), {
    at,
    ms: 700,
    key: sel.join(),
  });
  return true;
}

/* ---------- 新增 ---------- */

export function addPlace(patch: Partial<Place>): { id: string } | { error: string } {
  const page = pageNow();
  if (page.places.length >= LIMITS.places) return { error: S.limit.places(LIMITS.places) };
  const p = newPlace(patch);
  p.w = clamp(Math.round(p.w), PLACE_MIN, page.w);
  p.h = clamp(Math.round(p.h), PLACE_MIN, page.h);
  p.x = clamp(Math.round(p.x), 0, page.w - p.w);
  p.y = clamp(Math.round(p.y), 0, page.h - p.h);
  edit((d) => {
    livePage(d).places.push(p);
  });
  return { id: p.id };
}

/** 加地點（按鈕）：放在不和別人重疊的地方，找不到時放中間 */
export function addPlaceSomewhere(): { id: string } | { error: string } {
  const page = pageNow();
  const { w, h } = newPlace();
  const free = (x: number, y: number) =>
    page.places.every(
      (p) => x + w + 40 <= p.x || p.x + p.w + 40 <= x || y + h + 40 <= p.y || p.y + p.h + 40 <= y,
    );
  let at = { x: snapTo((page.w - w) / 2, true), y: snapTo((page.h - h) / 2, true) };
  search: for (let y = 160; y + h + 40 <= page.h; y += 60)
    for (let x = 80; x + w + 40 <= page.w; x += 60)
      if (free(x, y)) {
        at = { x: snapTo(x, true), y: snapTo(y, true) };
        break search;
      }
  return addPlace({ ...at, shape: viewNow().shape });
}

export function addRoute(a: string, b: string, patch: Partial<Route> = {}): string | null {
  if (a === b) return null;
  if (docNow().routes.length >= LIMITS.routes) return S.limit.routes;
  const r = newRoute(a, b, patch);
  edit((d) => {
    d.routes.push(r);
  });
  select([r.id]);
  patchView({ tab: 'item' });
  return null;
}

/** 從一個地點拉路線到空白處：順便新增地點（兩件事一步復原） */
export function addPlaceWithRoute(from: string, at: Pt): string | null {
  if (docNow().routes.length >= LIMITS.routes) return S.limit.routes;
  const { w, h } = newPlace();
  const snap = viewNow().snap;
  useDoc.beginGesture();
  try {
    const made = addPlace({
      x: snapTo(at.x - w / 2, snap),
      y: snapTo(at.y - h / 2, snap),
      shape: viewNow().shape,
    });
    if ('error' in made) return made.error;
    addRoute(from, made.id);
    select([made.id]);
    return null;
  } finally {
    useDoc.endGesture();
  }
}

export function addMark(at: Pt): string | null {
  const page = pageNow();
  if (page.marks.length >= LIMITS.marks) return S.limit.marks(LIMITS.marks);
  const v = viewNow();
  const m: Mark = {
    id: uid('m'),
    symbol: v.symbol,
    x: Math.round(at.x),
    y: Math.round(at.y),
    size: v.markSize,
    turn: 0,
    ink: v.ink,
    secret: false,
  };
  edit((d) => {
    livePage(d).marks.push(m);
  });
  select([m.id]);
  return null;
}

export function addDoodle(pts: readonly Pt[]): string | null {
  const page = pageNow();
  if (page.doodles.length >= LIMITS.doodles) return S.limit.doodles(LIMITS.doodles);
  const v = viewNow();
  edit((d) => {
    livePage(d).doodles.push({
      id: uid('s'),
      pts: pts.slice(0, LIMITS.doodlePts).flatMap((p) => [Math.round(p.x), Math.round(p.y)]),
      width: v.penWidth,
      ink: v.ink,
      secret: false,
    });
  });
  return null;
}

/* ---------- 刪除、複製、順序 ---------- */

/** 刪除（地點的路線一起刪） */
export function removeItems(sel: readonly string[]): boolean {
  const ids = new Set(sel);
  if (!ids.size) return false;
  edit((d) => {
    for (const p of d.pages) {
      p.places = p.places.filter((x) => !ids.has(x.id));
      p.marks = p.marks.filter((x) => !ids.has(x.id));
      p.doodles = p.doodles.filter((x) => !ids.has(x.id));
    }
    d.routes = d.routes.filter((r) => !ids.has(r.id) && !ids.has(r.a) && !ids.has(r.b));
  });
  select([]);
  return true;
}

/** 複製一份（往右下 40 px）；選到的地點之間的路線也一起複製 */
export function duplicateItems(sel: readonly string[]): string | null {
  const d = docNow();
  const page = pageNow();
  const own = pickedOf(d, page, sel);
  if (!own.places.length && !own.marks.length && !own.doodles.length) return null;
  if (page.places.length + own.places.length > LIMITS.places) return S.limit.places(LIMITS.places);
  if (page.marks.length + own.marks.length > LIMITS.marks) return S.limit.marks(LIMITS.marks);
  if (page.doodles.length + own.doodles.length > LIMITS.doodles)
    return S.limit.doodles(LIMITS.doodles);
  const by = GRID_STEP * 2;
  const made = copyParts(own, d.routes, by);
  if (d.routes.length + made.routes.length > LIMITS.routes) return S.limit.routes;
  for (const p of made.places) {
    p.x = clamp(p.x, 0, page.w - p.w);
    p.y = clamp(p.y, 0, page.h - p.h);
  }
  edit((dd) => {
    const pg = livePage(dd);
    pg.places.push(...made.places);
    pg.marks.push(...made.marks);
    pg.doodles.push(...made.doodles);
    dd.routes.push(...made.routes);
  });
  select([...made.places, ...made.marks, ...made.doodles].map((x) => x.id));
  return null;
}

/** 換新 id 的一份（地點、符號、塗鴉，與兩端都在裡面的路線） */
function copyParts(
  own: Pick<Picked, 'places' | 'marks' | 'doodles'>,
  routes: readonly Route[],
  by: number,
) {
  const ids = new Map(own.places.map((p) => [p.id, uid('p')]));
  return {
    places: own.places.map((p) => ({
      ...p,
      id: ids.get(p.id) as string,
      x: p.x + by,
      y: p.y + by,
      tags: [...p.tags],
      people: p.people.map((q) => ({ ...q, id: uid('n') })),
    })),
    marks: own.marks.map((m) => ({ ...m, id: uid('m'), x: m.x + by, y: m.y + by })),
    doodles: own.doodles.map((s) => ({ ...s, id: uid('s'), pts: s.pts.map((v) => v + by) })),
    routes: routes
      .filter((r) => ids.has(r.a) && ids.has(r.b))
      .map((r) => ({
        ...r,
        id: uid('r'),
        a: ids.get(r.a) as string,
        b: ids.get(r.b) as string,
        bends: r.bends.map((q) => ({ x: q.x + by, y: q.y + by })),
      })),
  };
}

/** 未公開／公開（一次好幾個） */
export function setSecret(sel: readonly string[], secret: boolean): void {
  const ids = new Set(sel);
  edit((d) => {
    for (const p of d.pages)
      for (const x of [...p.places, ...p.marks, ...p.doodles]) if (ids.has(x.id)) x.secret = secret;
    for (const r of d.routes) if (ids.has(r.id)) r.secret = secret;
  });
}

/** 清單拖曳換順序（編號跟著變） */
export function reorderPlace(from: number, to: number): void {
  edit((d) => {
    const list = livePage(d).places;
    const [x] = list.splice(from, 1);
    if (x) list.splice(clamp(to, 0, list.length), 0, x);
  });
}

/** 符號疊的順序 */
export function restackMark(id: string, front: boolean): void {
  edit((d) => {
    const list = livePage(d).marks;
    const i = list.findIndex((m) => m.id === id);
    if (i < 0) return;
    const [m] = list.splice(i, 1);
    if (front) list.push(m);
    else list.unshift(m);
  });
}

/* ---------- 地點 ---------- */

export function patchPlace(id: string, patch: Partial<Place>): void {
  edit((d) => {
    const at = placeIndex(d.pages).get(id);
    if (at) Object.assign(at.place, patch);
  });
}

/** 改大小、位置（數字欄、拖曳控制點）：不超出紙 */
export function setPlaceBox(id: string, box: Box): void {
  edit((d) => {
    const at = placeIndex(d.pages).get(id);
    if (!at) return;
    const { place, page } = at;
    place.w = Math.round(clamp(box.w, PLACE_MIN, page.w));
    place.h = Math.round(clamp(box.h, PLACE_MIN, page.h));
    place.x = Math.round(clamp(box.x, 0, page.w - place.w));
    place.y = Math.round(clamp(box.y, 0, page.h - place.h));
  });
}

/** 改成多邊形：角照現在的外形（圓取 12 個角） */
export function toPolygon(id: string): void {
  edit((d) => {
    const place = placeIndex(d.pages).get(id)?.place;
    if (!place || place.shape === 'poly') return;
    let pts = outlineOf({ ...place });
    if (pts.length > 12) pts = pts.filter((_, i) => i % Math.round(pts.length / 12) === 0);
    Object.assign(place, cornersToPlace(pts), { shape: 'poly' });
  });
}

/** 多邊形的角（頁上的座標）；太小、太少時不改 */
export function setCorners(id: string, pts: readonly Pt[]): void {
  if (pts.length < 3 || pts.length > LIMITS.corners) return;
  const next = cornersToPlace(pts);
  if (next.w < PLACE_MIN / 2 || next.h < PLACE_MIN / 2) return;
  edit((d) => {
    const at = placeIndex(d.pages).get(id);
    if (at) Object.assign(at.place, next, { shape: 'poly' });
  });
}

/** 搬到別頁（接在最後）；同一頁的路線變成跨頁的連結，彎折的點拿掉 */
export function movePlaceToPage(id: string, pageId: string): string | null {
  const target = docNow().pages.find((p) => p.id === pageId);
  if (!target) return null;
  if (target.places.length >= LIMITS.places) return S.limit.places(LIMITS.places);
  edit((d) => {
    const at = placeIndex(d.pages).get(id);
    const to = d.pages.find((p) => p.id === pageId);
    if (!at || !to || at.page.id === pageId) return;
    at.page.places = at.page.places.filter((p) => p.id !== id);
    const p = at.place;
    p.w = Math.min(p.w, to.w);
    p.h = Math.min(p.h, to.h);
    p.x = clamp(p.x, 0, to.w - p.w);
    p.y = clamp(p.y, 0, to.h - p.h);
    to.places.push(p);
    for (const r of d.routes) if (r.a === id || r.b === id) r.bends = [];
  });
  goPage(pageId);
  select([id]);
  return null;
}

/** 改編號：在同一頁裡換位置 */
export function setPlaceNumber(id: string, no: number, first: number): void {
  const list = pageNow().places;
  const from = list.findIndex((p) => p.id === id);
  if (from < 0) return;
  const to = clamp(Math.round(no) - first, 0, list.length - 1);
  if (from !== to) reorderPlace(from, to);
}

/* ---------- 路線 ---------- */

export function patchRoute(id: string, patch: Partial<Route>): void {
  edit((d) => {
    const r = d.routes.find((x) => x.id === id);
    if (r) Object.assign(r, patch);
  });
}

/**
 * 換種類：換成祕道時一律未公開；從祕道換成別的時**不**自動公開（要自己關掉「未公開」，免得換個種類就漏出去）。
 */
export function setRouteKind(id: string, kind: RouteKind): void {
  patchRoute(id, kind === 'secret' ? { kind, secret: true } : { kind });
}

export function setBend(id: string, i: number, p: Pt): void {
  edit((d) => {
    const r = d.routes.find((x) => x.id === id);
    const page = livePage(d);
    if (r?.bends[i])
      r.bends[i] = {
        x: Math.round(clamp(p.x, 0, page.w)),
        y: Math.round(clamp(p.y, 0, page.h)),
      };
  });
}

/** 加一個彎：at 是放在第幾個 */
export function addBend(id: string, at: number, p: Pt): boolean {
  const r = findRoute(docNow(), id);
  if (!r || r.bends.length >= LIMITS.bends) return false;
  edit((d) => {
    d.routes
      .find((x) => x.id === id)
      ?.bends.splice(at, 0, { x: Math.round(p.x), y: Math.round(p.y) });
  });
  return true;
}

export function removeBend(id: string, i: number): void {
  edit((d) => {
    d.routes.find((x) => x.id === id)?.bends.splice(i, 1);
  });
}

/* ---------- 頁 ---------- */

/** 新的頁的名稱：最後一頁是「2F」就接「3F」，看不出來時用「N F」 */
function nextPageName(d: Doc): string {
  const names = new Set(d.pages.map((p) => p.name.trim()));
  for (let n = d.pages.length + 1; ; n++) if (!names.has(S.pages.names(n))) return S.pages.names(n);
}

export function addPage(): string | null {
  const d = docNow();
  if (d.pages.length >= LIMITS.pages) return S.page.full(LIMITS.pages);
  const cur = pageNow();
  const p = newPage(nextPageName(d), { w: cur.w, h: cur.h });
  edit((dd) => {
    const i = dd.pages.findIndex((x) => x.id === cur.id);
    dd.pages.splice(i + 1, 0, p);
  });
  goPage(p.id);
  return null;
}

export function duplicatePage(): string | null {
  const d = docNow();
  if (d.pages.length >= LIMITS.pages) return S.page.full(LIMITS.pages);
  const cur = pageNow();
  const parts = copyParts(cur, d.routes, 0);
  if (d.routes.length + parts.routes.length > LIMITS.routes) return S.limit.routes;
  const { routes, ...rest } = parts;
  const p: Page = { ...cur, ...rest, id: uid('g'), name: nextPageName(d) };
  edit((dd) => {
    const i = dd.pages.findIndex((x) => x.id === cur.id);
    dd.pages.splice(i + 1, 0, p);
    dd.routes.push(...routes);
  });
  goPage(p.id);
  return null;
}

export function removePage(id: string): void {
  const d = docNow();
  if (d.pages.length < 2) return;
  const i = d.pages.findIndex((p) => p.id === id);
  const gone = new Set(d.pages[i]?.places.map((p) => p.id));
  const next = d.pages[i + 1] ?? d.pages[i - 1];
  edit((dd) => {
    dd.pages = dd.pages.filter((p) => p.id !== id);
    dd.routes = dd.routes.filter((r) => !gone.has(r.a) && !gone.has(r.b));
  });
  goPage(next.id);
}

export function movePage(id: string, by: -1 | 1): void {
  edit((d) => {
    const i = d.pages.findIndex((p) => p.id === id);
    const j = i + by;
    if (i < 0 || j < 0 || j >= d.pages.length) return;
    [d.pages[i], d.pages[j]] = [d.pages[j], d.pages[i]];
  });
}

export function patchPage(id: string, patch: Partial<Page>): void {
  edit((d) => {
    const p = d.pages.find((x) => x.id === id);
    if (p) Object.assign(p, patch);
  });
}

/** 紙的大小：縮小時把東西留在紙裡 */
export function setSheet(id: string, w: number, h: number): void {
  edit((d) => {
    const p = d.pages.find((x) => x.id === id);
    if (!p) return;
    p.w = w;
    p.h = h;
    for (const q of p.places) {
      q.w = Math.min(q.w, w);
      q.h = Math.min(q.h, h);
      q.x = clamp(q.x, 0, w - q.w);
      q.y = clamp(q.y, 0, h - q.h);
    }
    for (const m of p.marks) {
      m.x = clamp(m.x, 0, w);
      m.y = clamp(m.y, 0, h);
    }
    const here = new Set(p.places.map((q) => q.id));
    for (const r of d.routes)
      if (here.has(r.a)) for (const q of r.bends) [q.x, q.y] = [clamp(q.x, 0, w), clamp(q.y, 0, h)];
  });
}

/** 上一頁、下一頁 */
export function stepPage(by: -1 | 1): void {
  const d = docNow();
  const next = d.pages[d.pages.indexOf(pageNow()) + by];
  if (next) goPage(next.id);
}

/* ---------- 自動排列 ---------- */

/** 照連線把這一頁排開；彎折的點拿掉，放不下時紙加大。畫在地點裡的符號、塗鴉跟著走 */
export function arrangePage(): string | null {
  const d = docNow();
  const page = pageNow();
  if (page.places.length < 2) return S.arrange.need;
  const r = arrangePlaces(page.places, d.routes, page, d.look.heading ? 60 : 0);
  const w = Math.min(SHEET_MAX, Math.max(page.w, r.w));
  const h = Math.min(SHEET_MAX, Math.max(page.h, r.h));
  const riders = new Map(
    page.places.map((p) => [p.id, new Set(companionsOf(page, new Set([p.id])))]),
  );
  edit((dd) => {
    const pg = livePage(dd);
    pg.w = w;
    pg.h = h;
    const here = new Set(pg.places.map((p) => p.id));
    for (const p of pg.places) {
      const to = r.at.get(p.id);
      if (!to) continue;
      const nx = clamp(to.x, 0, w - p.w);
      const ny = clamp(to.y, 0, h - p.h);
      const [dx, dy] = [nx - p.x, ny - p.y];
      [p.x, p.y] = [nx, ny];
      const with_ = riders.get(p.id);
      for (const m of pg.marks) if (with_?.has(m.id)) [m.x, m.y] = [m.x + dx, m.y + dy];
      for (const s of pg.doodles)
        if (with_?.has(s.id)) s.pts = s.pts.map((v, i) => Math.round(v + (i % 2 ? dy : dx)));
    }
    for (const q of dd.routes) if (here.has(q.a) && here.has(q.b)) q.bends = [];
  });
  return null;
}

/* ---------- 整份 ---------- */

/** 換成另一份（範例、開檔）：選取與頁重來 */
export function loadDoc(next: Doc): void {
  useDoc.getState().replace(next);
  patchView({ pageId: next.pages[0].id, audience: 'gm' });
  useUi.setState({ sel: [], poly: [], from: null, tool: 'select' });
}
