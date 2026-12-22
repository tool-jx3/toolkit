/**
 * 搬地點、守住「未公開」（純計算；規格 D5）。
 *
 * - 會搬動地點的動作（拖曳、方向鍵、位置欄、自動排列、搬到別頁、紙縮小）都用 `shiftItems`：畫在地點裡的符號、塗鴉
 *   一起走，兩端走一樣遠的路線連彎折的點也一起走。
 * - 會改變「誰看得到」的動作做完之後都過一次 `keepUnseen`：玩家版原本看不到的東西，不會因為刪掉、搬走、改小
 *   藏著它的地點就跑出來。只有「未公開」的開關、直接拖那個符號才會讓它看得到。
 */
import { produce } from 'immer';
import { drawnIn, pictureKey, seenByPlayers } from './edition';
import type { Doc, Page, Pt } from './model';

/** 每個東西（id）要移動多少 */
export type Shifts = ReadonlyMap<string, Pt>;

/** 加上跟著地點走的符號與塗鴉；自己也在清單裡的照自己的 */
export function withRiders(page: Page, by: Shifts): Shifts {
  const out = new Map(by);
  for (const [id, place] of drawnIn(page).home) {
    const go = by.get(place);
    if (go && !out.has(id)) out.set(id, go);
  }
  return out;
}

/** 移動 d 裡的一頁；was 是這一頁還沒動之前的樣子。回傳實際動到的（含跟著走的） */
export function shiftItems(d: Doc, was: Page, by: Shifts): Shifts {
  const page = d.pages.find((p) => p.id === was.id);
  const all = withRiders(was, by);
  if (!page) return all;
  for (const x of [...page.places, ...page.marks]) {
    const go = all.get(x.id);
    if (go) [x.x, x.y] = [x.x + go.x, x.y + go.y];
  }
  for (const s of page.doodles) {
    const go = all.get(s.id);
    if (go) s.pts = s.pts.map((v, i) => Math.round(v + (i % 2 ? go.y : go.x)));
  }
  for (const r of d.routes) {
    const [a, b] = [by.get(r.a), by.get(r.b)];
    if (a && b && a.x === b.x && a.y === b.y)
      r.bends = r.bends.map((q) => ({ x: q.x + a.x, y: q.y + a.y }));
  }
  return all;
}

/** 為了不讓玩家看到而改成「未公開」的東西 */
export interface Kept {
  places: number;
  /** 符號與塗鴉 */
  drawn: number;
  pictures: number;
  /** 整頁（id） */
  pages: string[];
}

/** 原本玩家看得到、做完之後看不到了的（刪掉的不算） */
export interface Lost {
  /** 被未公開的地點蓋到的 */
  marks: number;
  doodles: number;
  /** 搬到看不到的頁的 */
  places: number;
  /** 沒有公開的地點了，整頁跟著看不到（id；頁上的東西不另外算） */
  pages: string[];
}

export function lostSight(was: Doc, now: Doc): Lost {
  const before = seenByPlayers(was);
  const after = seenByPlayers(now);
  const gone = ({ id }: { id: string }) => before.has(id) && !after.has(id);
  const pages = now.pages.filter(gone).map((p) => p.id);
  const rest = now.pages.filter((p) => !pages.includes(p.id));
  const shown = rest.filter((p) => after.has(p.id));
  return {
    marks: shown.flatMap((p) => p.marks).filter(gone).length,
    doodles: shown.flatMap((p) => p.doodles).filter(gone).length,
    places: rest.flatMap((p) => p.places).filter(gone).length,
    pages,
  };
}

export interface KeepOptions {
  /** 使用者直接拖的符號、塗鴉：看不看得到照放下的地方 */
  free?: ReadonlySet<string>;
  /** 複製出來的 id → 原本的 id：原本看不到的，複製出來的也看不到 */
  copies?: ReadonlyMap<string, string>;
}

const idsOf = (doc: Doc) =>
  new Set(
    doc.pages.flatMap((p) => [
      p.id,
      ...(p.backdrop ? [pictureKey(p.id)] : []),
      ...[...p.places, ...p.marks, ...p.doodles].map((x) => x.id),
    ]),
  );

/** 這一頁自己藏著的符號與塗鴉：關掉的，和在未公開的地點裡的 */
const coveredOn = (p: Page): string[] => {
  const { veiled } = drawnIn(p);
  return [...p.marks, ...p.doodles].filter((x) => x.secret || veiled.has(x.id)).map((x) => x.id);
};

/**
 * was 變成 now 之後，把玩家版多出來的舊東西改成「未公開」。
 * 唯一的例外：在整頁都看不到的頁放上公開的地點時，那一頁（頁名、給玩家的說明）本來就要出現；頁上其他東西照樣守住。
 */
export function keepUnseen(
  was: Doc,
  now: Doc,
  { free, copies }: KeepOptions = {},
): { doc: Doc; kept: Kept } {
  const kept: Kept = { places: 0, drawn: 0, pictures: 0, pages: [] };
  if (was === now) return { doc: now, kept };
  const old = idsOf(was);
  const seen = seenByPlayers(was);
  const covered = new Set(was.pages.flatMap(coveredOn));
  const leaksIn = (doc: Doc) => {
    const out = new Set<string>();
    const src = (id: string) => copies?.get(id) ?? id;
    for (const id of seenByPlayers(doc))
      if (old.has(src(id)) && !seen.has(src(id)) && !free?.has(id)) out.add(id);
    /* 整頁還沒公開時也要守：之後公開這一頁，才不會連它一起出來 */
    for (const p of doc.pages) {
      const still = new Set(coveredOn(p));
      for (const { id } of [...p.marks, ...p.doodles])
        if (covered.has(src(id)) && !still.has(id) && !free?.has(id)) out.add(id);
    }
    return out;
  };
  let doc = now;
  /* 先地點、再整頁、最後頁上的東西：前面的改完，後面的可能就不用改了 */
  const step = (seal: (page: Page, leaks: ReadonlySet<string>) => void) => {
    const leaks = leaksIn(doc);
    if (leaks.size)
      doc = produce(doc, (d) => {
        for (const p of d.pages) seal(p, leaks);
      });
  };
  step((page, leaks) => {
    for (const p of page.places)
      if (leaks.has(p.id)) {
        p.secret = true;
        kept.places++;
      }
  });
  step((page, leaks) => {
    if (!leaks.has(page.id) || page.places.length) return;
    page.secret = true;
    kept.pages.push(page.id);
  });
  step((page, leaks) => {
    for (const x of [...page.marks, ...page.doodles])
      if (leaks.has(x.id)) {
        x.secret = true;
        kept.drawn++;
      }
    if (page.backdrop && leaks.has(pictureKey(page.id))) {
      page.backdrop.secret = true;
      kept.pictures++;
    }
  });
  return { doc, kept };
}
