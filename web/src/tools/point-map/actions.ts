/**
 * 對地圖做的事：新增、刪除、複製、移動、換頁、換順序、路線、自動排列。每個動作一步復原（拖曳由 Board 開手勢）。
 * 回傳字串＝做不到的原因（介面跳提示），null＝做好了。
 */
import { produce } from 'immer';
import { arrangePlaces } from './arrange';
import { pictureKey } from './edition';
import {
  type Box,
  boxOf,
  cornersToPlace,
  doodleBox,
  markBox,
  outlineOf,
  unionBox,
} from './geometry';
import { pageTitle } from './listing';
import {
  type Doc,
  GRID_STEP,
  LIMITS,
  MARK_MAX,
  MARK_MIN,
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
  type ShapeId,
  uid,
} from './model';
import {
  type KeepOptions,
  type Kept,
  keepUnseen,
  lostSight,
  shiftItems,
  withRiders,
} from './moves';
import {
  docNow,
  edit,
  goPage,
  pageNow,
  pageOf,
  patchView,
  sayAfter,
  sayWaiting,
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

/* ---------- 守住「未公開」的變更 ---------- */

/** 同一個手勢裡上一下的結果：下一下還是從手勢開始的樣子算起（拖過頭再拖回來，不會留下中間的痕跡） */
let going: { from: Doc; now: Doc; steps: unknown } | null = null;

const originNow = (): Doc => {
  const now = docNow();
  const steps = useDoc.temporal.getState().pastStates;
  return useDoc.inGesture() && going?.now === now && going.steps === steps ? going.from : now;
};

const list = (parts: readonly string[]) => parts.filter(Boolean).join('、');

/** 做完之後要說的話：順便改成未公開的、玩家版看不到了的（都沒有時 null） */
function sayWhat(from: Doc, doc: Doc, k: Kept): string | null {
  const T = S.aside;
  const wholePage = (id: string) => {
    const i = doc.pages.findIndex((p) => p.id === id);
    return T.page(pageTitle(doc.pages[i], i));
  };
  const lost = lostSight(from, doc);
  const kept = list([
    k.places ? T.places(k.places) : '',
    k.drawn ? T.drawn(k.drawn) : '',
    k.pictures ? S.backdrop.title : '',
    ...k.pages.map(wholePage),
  ]);
  const covered = list([
    lost.marks ? T.marks(lost.marks) : '',
    lost.doodles ? T.doodles(lost.doodles) : '',
  ]);
  const gone = list([...lost.pages.map(wholePage), lost.places ? T.places(lost.places) : '']);
  const said = [kept && T.kept(kept), covered && T.covered(covered), gone && T.gone(gone)].filter(
    Boolean,
  );
  return said.length ? said.join('；') : null;
}

interface ChangeOptions extends KeepOptions {
  /** 從哪個樣子算起（不給時：手勢中是手勢開始時，其他是現在） */
  from?: Doc;
  /** 過多久才說（連續按的方向鍵：停下來才說） */
  wait?: number;
}

/**
 * 會影響玩家版看得到什麼的變更（搬、刪、改大小與外形、複製…）都走這裡：做完之後，原本看不到的東西不會跑出來
 * （該藏的改成「未公開」），看不到了的說一句。recipe 的 d 是還沒動過的樣子（手勢中是手勢開始時），was 是同一份的唯讀版。
 */
function change(
  recipe: (d: Doc, was: Doc) => void,
  { from = originNow(), wait = 0, ...keep }: ChangeOptions = {},
): void {
  if (!wait) sayWaiting();
  const made = produce(from, (d) => {
    recipe(d, from);
  });
  const { doc, kept } = keepUnseen(from, made, keep);
  useDoc.getState().replace(doc);
  going = useDoc.inGesture()
    ? { from, now: doc, steps: useDoc.temporal.getState().pastStates }
    : null;
  sayAfter(() => sayWhat(from, doc, kept), wait);
}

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

/** 開始移動時的樣子（拖曳、方向鍵） */
export interface MoveBase {
  pageId: string;
  /** 選到的東西（跟著走的不算） */
  ids: ReadonlySet<string>;
  /** 抓著的那一個地點（沒有時對齊整組的左上角） */
  lead: Pt;
  hasPlace: boolean;
  /** 整組的範圍（含跟著走的） */
  box: Box;
}

export function moveBase(sel: readonly string[]): MoveBase | null {
  const page = pageNow();
  const own = pickedOf(docNow(), page, sel);
  const ids = new Set([...own.places, ...own.marks, ...own.doodles].map((x) => x.id));
  const all = withRiders(page, new Map([...ids].map((id) => [id, { x: 0, y: 0 }])));
  const box = unionBox([
    ...own.places.map(boxOf),
    ...page.marks.filter((m) => all.has(m.id)).map(markBox),
    ...page.doodles.filter((s) => all.has(s.id)).map(doodleBox),
  ]);
  if (!box) return null;
  const { x, y } = own.places[0] ?? box;
  return { pageId: page.id, ids, lead: { x, y }, hasPlace: own.places.length > 0, box };
}

/** 從開始的位置移動 (dx, dy)；整組不超出紙。回傳實際移動了多少 */
export function applyMove(base: MoveBase, dx: number, dy: number, opts: ChangeOptions = {}): Pt {
  const { w, h } = pageOf(docNow(), base.pageId);
  const b = base.box;
  const by = {
    x: Math.round(clamp(dx, Math.min(0, -b.x), Math.max(0, w - b.x - b.w))),
    y: Math.round(clamp(dy, Math.min(0, -b.y), Math.max(0, h - b.y - b.h))),
  };
  change(
    (d, was) =>
      shiftItems(d, pageOf(was, base.pageId), new Map([...base.ids].map((id) => [id, by]))),
    { ...opts, free: base.ids },
  );
  return by;
}

/** 方向鍵相隔這麼久以內算同一段（毫秒） */
const RUN = 700;

/** 正在連續按的那一段：從哪裡開始、到目前為止移動了多少 */
let run: {
  from: Doc;
  base: MoveBase;
  by: Pt;
  now: Doc;
  steps: unknown;
  at: number;
  key: string;
} | null = null;

/**
 * 方向鍵：連按併成一步復原，而且和拖曳一樣整段從開始的樣子算起——只帶走開始時就在裡面的東西，
 * 路過的留在原地。接不接得上的條件和 repeatStep 一樣（時間、同一批東西、中間沒有別的變更或復原）。
 */
export function nudge(dx: number, dy: number, big: boolean, at: number): boolean {
  const sel = uiNow().sel;
  const key = sel.join();
  const steps = () => useDoc.temporal.getState().pastStates;
  const now = docNow();
  const same = run?.now === now && run.steps === steps() && run.key === key;
  const going = run && same && at >= run.at && at - run.at <= RUN ? run : null;
  const base = going?.base ?? moveBase(sel);
  if (!base) return false;
  const from = going?.from ?? now;
  if (!going) sayWaiting();
  const step = viewNow().snap ? GRID_STEP * (big ? 5 : 1) : big ? 10 : 1;
  let by = going?.by ?? { x: 0, y: 0 };
  useDoc.repeatStep(
    () => {
      by = applyMove(base, by.x + dx * step, by.y + dy * step, { from, wait: RUN + 200 });
    },
    { at, ms: RUN, key },
  );
  run = { from, base, by, now: docNow(), steps: steps(), at, key };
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
  change((d) => {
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
    x: Math.round(clamp(at.x, 0, page.w)),
    y: Math.round(clamp(at.y, 0, page.h)),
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

/** 刪除（地點的路線一起刪；畫在未公開的地點裡的符號與塗鴉留著，改成未公開） */
export function removeItems(sel: readonly string[]): boolean {
  const ids = new Set(sel);
  if (!ids.size) return false;
  change((d) => {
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
  for (const m of made.marks) [m.x, m.y] = [clamp(m.x, 0, page.w), clamp(m.y, 0, page.h)];
  change(
    (dd) => {
      const pg = livePage(dd);
      pg.places.push(...made.places);
      pg.marks.push(...made.marks);
      pg.doodles.push(...made.doodles);
      dd.routes.push(...made.routes);
    },
    { copies: made.from },
  );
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
  /** 新的 id → 原本的 id */
  const from = new Map([...ids].map(([old, id]) => [id, old]));
  const renew = (old: string, prefix: string) => {
    const id = uid(prefix);
    from.set(id, old);
    return id;
  };
  return {
    from,
    places: own.places.map((p) => ({
      ...p,
      id: ids.get(p.id) as string,
      x: p.x + by,
      y: p.y + by,
      tags: [...p.tags],
      people: p.people.map((q) => ({ ...q, id: uid('n') })),
    })),
    marks: own.marks.map((m) => ({ ...m, id: renew(m.id, 'm'), x: m.x + by, y: m.y + by })),
    doodles: own.doodles.map((s) => ({
      ...s,
      id: renew(s.id, 's'),
      pts: s.pts.map((v) => v + by),
    })),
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

/** 文字、顏色、未公開（外形用 setShape，位置與大小用 setPlaceBox） */
export function patchPlace(
  id: string,
  patch: Partial<Omit<Place, 'shape' | 'corners' | 'x' | 'y' | 'w' | 'h'>>,
): void {
  edit((d) => {
    const at = placeIndex(d.pages).get(id);
    if (at) Object.assign(at.place, patch);
  });
}

/** 改大小、位置（數字欄、拖曳控制點）：不超出紙。只改位置時，裡面的符號、塗鴉一起走 */
export function setPlaceBox(id: string, box: Box): void {
  change((d, was) => {
    const at = placeIndex(was.pages).get(id);
    const live = placeIndex(d.pages).get(id)?.place;
    if (!at || !live) return;
    const { place, page } = at;
    const w = Math.round(clamp(box.w, PLACE_MIN, page.w));
    const h = Math.round(clamp(box.h, PLACE_MIN, page.h));
    const x = Math.round(clamp(box.x, 0, page.w - w));
    const y = Math.round(clamp(box.y, 0, page.h - h));
    if (w === place.w && h === place.h)
      shiftItems(d, page, new Map([[id, { x: x - place.x, y: y - place.y }]]));
    else Object.assign(live, { x, y, w, h });
  });
}

export function setShape(id: string, shape: Exclude<ShapeId, 'poly'>): void {
  change((d) => {
    const place = placeIndex(d.pages).get(id)?.place;
    if (!place) return;
    place.shape = shape;
    delete place.corners;
  });
}

/** 改成多邊形：角照現在的外形（圓取 12 個角） */
export function toPolygon(id: string): void {
  change((d) => {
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
  change((d) => {
    const at = placeIndex(d.pages).get(id);
    if (at) Object.assign(at.place, next, { shape: 'poly' });
  });
}

/** 符號的大小（變小可能就不在未公開的地點裡了） */
export function setMarkSize(id: string, size: number): void {
  change((d) => {
    for (const p of d.pages)
      for (const m of p.marks)
        if (m.id === id) m.size = Math.round(clamp(size, MARK_MIN, MARK_MAX));
  });
}

/** 搬到別頁（接在最後），裡面的符號、塗鴉一起走；同一頁的路線變成跨頁的連結，彎折的點拿掉 */
export function movePlaceToPage(id: string, pageId: string): string | null {
  const d = docNow();
  const target = d.pages.find((p) => p.id === pageId);
  const at = placeIndex(d.pages).get(id);
  if (!target || !at || at.page.id === pageId) return null;
  const riders = withRiders(at.page, new Map([[id, { x: 0, y: 0 }]]));
  const coming = (list: readonly { id: string }[]) => list.filter((x) => riders.has(x.id)).length;
  if (target.places.length >= LIMITS.places) return S.limit.places(LIMITS.places);
  if (target.marks.length + coming(at.page.marks) > LIMITS.marks)
    return S.limit.marks(LIMITS.marks);
  if (target.doodles.length + coming(at.page.doodles) > LIMITS.doodles)
    return S.limit.doodles(LIMITS.doodles);
  change((dd, was) => {
    const home = placeIndex(dd.pages).get(id);
    const to = dd.pages.find((p) => p.id === pageId);
    if (!home || !to) return;
    const { place, page } = home;
    const w = Math.min(place.w, to.w);
    const h = Math.min(place.h, to.h);
    const by = {
      x: clamp(place.x, 0, to.w - w) - place.x,
      y: clamp(place.y, 0, to.h - h) - place.y,
    };
    const gone = shiftItems(dd, pageOf(was, page.id), new Map([[id, by]]));
    [place.w, place.h] = [w, h];
    const take = <T extends { id: string }>(from: T[], into: T[]): T[] => {
      into.push(...from.filter((x) => gone.has(x.id)));
      return from.filter((x) => !gone.has(x.id));
    };
    page.places = take(page.places, to.places);
    page.marks = take(page.marks, to.marks);
    page.doodles = take(page.doodles, to.doodles);
    for (const r of dd.routes) if (r.a === id || r.b === id) r.bends = [];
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
  const { routes, from, ...rest } = parts;
  const p: Page = { ...cur, ...rest, id: uid('g'), name: nextPageName(d) };
  from.set(p.id, cur.id).set(pictureKey(p.id), pictureKey(cur.id));
  change(
    (dd) => {
      const i = dd.pages.findIndex((x) => x.id === cur.id);
      dd.pages.splice(i + 1, 0, p);
      dd.routes.push(...routes);
    },
    { copies: from },
  );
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

/** 紙的大小：縮小時把東西留在紙裡（地點搬進來時，裡面的符號、塗鴉一起走） */
export function setSheet(id: string, w: number, h: number): void {
  change((d, was) => {
    const p = d.pages.find((x) => x.id === id);
    const old = was.pages.find((x) => x.id === id);
    if (!p || !old) return;
    [p.w, p.h] = [w, h];
    const inside = (q: Place) => ({
      x: clamp(q.x, 0, w - Math.min(q.w, w)) - q.x,
      y: clamp(q.y, 0, h - Math.min(q.h, h)) - q.y,
    });
    shiftItems(d, old, new Map(old.places.map((q) => [q.id, inside(q)])));
    for (const q of p.places) [q.w, q.h] = [Math.min(q.w, w), Math.min(q.h, h)];
    const here = new Set(p.places.map((q) => q.id));
    const bends = d.routes.filter((r) => here.has(r.a)).flatMap((r) => r.bends);
    for (const q of [...p.marks, ...bends]) [q.x, q.y] = [clamp(q.x, 0, w), clamp(q.y, 0, h)];
  });
}

/** 上一頁、下一頁 */
export function stepPage(by: -1 | 1): void {
  const d = docNow();
  const next = d.pages[d.pages.indexOf(pageNow()) + by];
  if (next) goPage(next.id);
}

/* ---------- 自動排列 ---------- */

/** 照連線把這一頁排開；彎折的點拿掉，放不下時紙加大（再放不下就不排）。裡面的符號、塗鴉跟著走 */
export function arrangePage(): string | null {
  const d = docNow();
  const page = pageNow();
  if (page.places.length < 2) return S.arrange.need;
  const r = arrangePlaces(page.places, d.routes, page, d.look.heading ? 60 : 0);
  if (!r) return S.arrange.full(SHEET_MAX);
  change((dd) => {
    const pg = livePage(dd);
    [pg.w, pg.h] = [Math.max(page.w, r.w), Math.max(page.h, r.h)];
    const by = new Map(
      page.places.map((p) => {
        const to = r.at.get(p.id) ?? p;
        return [p.id, { x: to.x - p.x, y: to.y - p.y }];
      }),
    );
    for (const q of dd.routes) if (by.has(q.a) && by.has(q.b)) q.bends = [];
    shiftItems(dd, page, by);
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
