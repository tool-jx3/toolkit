/**
 * 版本（GM 版、玩家版）：**唯一**決定哪些東西給玩家看的地方（規格 F40～F44）。
 *
 * `editionOf(doc, 'player')` 做出一份「公開的資料」：未公開的頁、地點、路線、符號、塗鴉、背景圖整個拿掉，GM 備註、出沒、
 * 標籤清空，編號重新數。畫圖、清單、檢查、送出都只吃 Edition，不另外判斷要不要給玩家看——新的輸出不會漏。
 */
import { contains, markBox, shareInside, strokeSamples } from './geometry';
import {
  type Doc,
  type Doodle,
  type Look,
  type Mark,
  type Page,
  type Place,
  type Pt,
  placeIndex,
  placeNumbers,
  type Route,
} from './model';

export type Audience = 'gm' | 'player';

export interface Edition {
  audience: Audience;
  title: string;
  look: Look;
  pages: readonly Page[];
  routes: readonly Route[];
  /** 這一版的編號 */
  no: ReadonlyMap<string, number>;
  /** 要不要顯示編號（玩家版可以不顯示） */
  showNo: boolean;
  /** GM 版才有：同一個地點在玩家版是幾號（玩家版不顯示編號時是空的） */
  playerNo: ReadonlyMap<string, number>;
  /** GM 版才有：自己沒有關掉，但在未公開的地點裡、玩家版看不到的符號與塗鴉 */
  veiled: ReadonlySet<string>;
}

/** 給玩家的地點：GM 的資料整個拿掉 */
const publicPlace = (p: Place): Place => ({
  ...p,
  memo: '',
  people: [],
  tags: [],
});

/* ---------- 畫在地點裡的符號與塗鴉 ---------- */

/** 有這麼多在未公開的地點裡，就跟著未公開（四分之一；留一點量測的誤差） */
const VEIL = 0.24;

const markIn = (p: Place, m: Mark) => (contains(p, m) ? 1 : shareInside(p, markBox(m)));

const strokeIn = (places: readonly Place[], pts: readonly Pt[]) =>
  pts.filter((q) => places.some((p) => contains(p, q))).length / Math.max(1, pts.length);

interface Drawn {
  /** 在未公開的地點裡，跟著看不到的符號與塗鴉 */
  veiled: ReadonlySet<string>;
  /** 符號、塗鴉的 id → 畫在哪個地點裡（搬那個地點時一起走；不在任何地點裡的沒有） */
  home: ReadonlyMap<string, string>;
}

/** 存檔裡的頁是凍結的（改了一定換一份），才記得住 */
const drawnCache = new WeakMap<Page, Drawn>();

/**
 * 符號、塗鴉各在哪個地點裡、有沒有因此跟著未公開。
 * 符號：中心在裡面，或四分之一以上的面積在裡面；塗鴉：四分之一以上的長度在裡面。同時也在公開的地點裡時照樣藏——
 * 要給玩家看的就畫在外面，不猜。未公開的地點優先當「畫在哪裡」，搬走公開的地點不會把它帶出來。
 */
export function drawnIn(page: Page): Drawn {
  const hit = drawnCache.get(page);
  if (hit) return hit;
  const hidden = page.places.filter((p) => p.secret);
  const open = page.places.filter((p) => !p.secret);
  const veiled = new Set<string>();
  const home = new Map<string, string>();
  const put = (id: string, share: (list: readonly Place[]) => number) => {
    if (hidden.length && share(hidden) >= VEIL) veiled.add(id);
    const most = (list: readonly Place[], least: number) => {
      let best: Place | null = null;
      for (const p of list) {
        const v = share([p]);
        if (v >= least) [best, least] = [p, v];
      }
      return best;
    };
    const at = veiled.has(id) ? most(hidden, 0.01) : most(open, 0.5);
    if (at) home.set(id, at.id);
  };
  for (const m of page.marks) put(m.id, (list) => list.reduce((s, p) => s + markIn(p, m), 0));
  for (const d of page.doodles) {
    const pts = strokeSamples(d as Doodle);
    put(d.id, (list) => strokeIn(list, pts));
  }
  const out = { veiled, home };
  if (Object.isFrozen(page)) drawnCache.set(page, out);
  return out;
}

/** 給玩家的頁；整頁都不該出現時 null */
function publicPage(page: Page): Page | null {
  if (page.secret) return null;
  const open = page.places.filter((p) => !p.secret);
  /* 有地點、但一個都沒公開：連頁名都不給（看得到「地下室」就知道有地下室） */
  if (page.places.length && !open.length) return null;
  const { veiled } = drawnIn(page);
  const shown = (x: Mark | Doodle) => !x.secret && !veiled.has(x.id);
  return {
    ...page,
    memo: '',
    places: open.map(publicPlace),
    marks: page.marks.filter(shown),
    doodles: page.doodles.filter(shown),
    backdrop: page.backdrop?.secret ? null : page.backdrop,
  };
}

export function editionOf(doc: Doc, audience: Audience): Edition {
  const publicPages = doc.pages.flatMap((p) => publicPage(p) ?? []);
  const publicNo = doc.playerNo === 'none' ? new Map() : placeNumbers(publicPages);
  if (audience === 'gm')
    return {
      audience,
      title: doc.title,
      look: doc.look,
      pages: doc.pages,
      routes: doc.routes,
      no: placeNumbers(doc.pages),
      showNo: true,
      playerNo: publicNo,
      veiled: new Set(doc.pages.flatMap((p) => [...drawnIn(p).veiled])),
    };
  const there = placeIndex(publicPages);
  return {
    audience,
    title: doc.title,
    look: doc.look,
    pages: publicPages,
    routes: doc.routes
      .filter((r) => !r.secret && there.has(r.a) && there.has(r.b))
      .map((r) => ({ ...r, memo: '' })),
    no: publicNo,
    showNo: doc.playerNo !== 'none',
    playerNo: new Map(),
    veiled: new Set(),
  };
}

/** 背景圖沒有自己的 id：用頁的 id 記 */
export const pictureKey = (pageId: string): string => `${pageId}/picture`;

/** 玩家版看得到的東西（頁、地點、路線、符號、塗鴉的 id，與背景圖） */
export function seenByPlayers(doc: Doc): Set<string> {
  const ed = editionOf(doc, 'player');
  const out = new Set(ed.routes.map((r) => r.id));
  for (const p of ed.pages) {
    out.add(p.id);
    if (p.backdrop) out.add(pictureKey(p.id));
    for (const x of [...p.places, ...p.marks, ...p.doodles]) out.add(x.id);
  }
  return out;
}

export const hasPlaces = (ed: Pick<Edition, 'pages'>): boolean =>
  ed.pages.some((p) => p.places.length > 0);

/** 有沒有畫任何東西（空的頁不算） */
export const hasContent = (ed: Edition): boolean =>
  hasPlaces(ed) || ed.pages.some((p) => p.marks.length > 0 || p.doodles.length > 0);

/* ---------- 樓層 ---------- */

const HAN = '零一二三四五六七八九';

/** 「3」「三」「十二」「二十」→ 數字 */
function readCount(t: string): number {
  if (/^\d+$/.test(t)) return Number(t);
  const [tens, ones] = t.includes('十') ? t.split('十') : ['0', t];
  const one = (c: string, empty: number) => (c ? Math.max(0, HAN.indexOf(c)) : empty);
  return (t.includes('十') ? one(tens, 1) * 10 : 0) + one(ones, 0);
}

const COUNT = '(\\d{1,2}|[一二三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九])';
const BASEMENT = /(?:^|[^A-Z])B(\d{1,2})(?:F|樓)?(?![A-Z0-9])/;
const BASEMENT_HAN = new RegExp(`地下${COUNT}(?:樓|層|F)`);
const FLOOR = new RegExp(`${COUNT}(?:F(?![A-Z])|樓)`);

/** 頁名看得出是幾樓時：1F、2 樓、三樓、B1、地下二樓、地下室、閣樓、屋頂…；看不出來時 null */
export function floorOf(name: string): number | null {
  const s = name.normalize('NFKC').replace(/\s+/g, '').toUpperCase();
  const below = BASEMENT.exec(s) ?? BASEMENT_HAN.exec(s);
  if (below) return -readCount(below[1]);
  if (/地下|地窖/.test(s)) return -1;
  const floor = FLOOR.exec(s);
  if (floor) return readCount(floor[1]);
  if (/屋頂|頂樓|天台/.test(s)) return 100;
  if (/閣樓/.test(s)) return 99;
  if (/地面|地上/.test(s)) return 1;
  return null;
}

/** 從 from 頁到 to 頁是往上、往下還是去別區 */
export function headingOf(r: Route, from: 'a' | 'b', pageA: Page, pageB: Page) {
  let h = r.heading;
  if (h === 'auto') {
    const a = floorOf(pageA.name);
    const b = floorOf(pageB.name);
    h = a === null || b === null || a === b ? 'side' : b > a ? 'up' : 'down';
  }
  if (from === 'a' || h === 'side') return h;
  return h === 'up' ? 'down' : 'up';
}

/* ---------- 每個地點通到哪裡 ---------- */

export interface Exit {
  route: Route;
  /** 通到哪個地點 */
  to: Place;
  toPage: Page;
  /** 同一頁時 null */
  heading: 'up' | 'down' | 'side' | null;
  /** 從這裡過得去嗎／從那邊過得來嗎 */
  out: boolean;
  back: boolean;
}

/** 每個地點的路線（照對面的編號排） */
export function exitsOf(ed: Edition): Map<string, Exit[]> {
  const at = placeIndex(ed.pages);
  const out = new Map<string, Exit[]>();
  for (const id of at.keys()) out.set(id, []);
  for (const route of ed.routes) {
    const a = at.get(route.a);
    const b = at.get(route.b);
    if (!a || !b) continue;
    const cross = a.pageIndex !== b.pageIndex;
    for (const side of ['a', 'b'] as const) {
      const here = side === 'a' ? a : b;
      const there = side === 'a' ? b : a;
      const go = route.way === 'both' || route.way === (side === 'a' ? 'go' : 'back');
      const come = route.way === 'both' || route.way === (side === 'a' ? 'back' : 'go');
      out.get(here.place.id)?.push({
        route,
        to: there.place,
        toPage: there.page,
        heading: cross ? (headingOf(route, side, a.page, b.page) as 'up' | 'down' | 'side') : null,
        out: go,
        back: come,
      });
    }
  }
  /* 照頁與地點的順序（玩家版不顯示編號時也一樣） */
  const order = new Map([...at.keys()].map((id, i) => [id, i]));
  for (const list of out.values())
    list.sort((x, y) => (order.get(x.to.id) ?? 0) - (order.get(y.to.id) ?? 0));
  return out;
}
