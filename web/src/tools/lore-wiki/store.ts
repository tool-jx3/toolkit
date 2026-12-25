/** 開著的維基（自動存檔、復原）與目前看哪裡 */
import { createDocTool, createPreviewStore } from '@/core/storage';
import { dbSave } from '@/core/storage/dbSave';
import { renameLinks } from './inline';
import {
  type Chart,
  cleanTitle,
  findTitle,
  type Kind,
  MAX,
  newChart,
  newPage,
  type Page,
  readWiki,
  TOOL_ID,
  uid,
  type WikiDoc,
} from './model';
import { sampleWiki } from './sample';

export const tool = createDocTool<WikiDoc>({
  id: TOOL_ID,
  version: 1,
  initial: sampleWiki,
  normalize: readWiki,
  save: dbSave(TOOL_ID),
});

export type Mode = 'read' | 'edit';
/** route 的寫法同 engine.ts：`p:<id>`、`c:<id>`、`k:<分類>`、`t:<標籤>`、空白＝首頁 */
export const useView = createPreviewStore<{ route: string; mode: Mode }>(TOOL_ID, {
  route: '',
  mode: 'read',
});
export const goTo = (route: string, mode?: Mode): void =>
  useView.getState().patch({ route, ...(mode ? { mode } : {}) });

export const editPage = (id: string, on: (p: Page) => void): void =>
  tool.edit((d) => {
    const p = d.pages.find((x) => x.id === id);
    if (!p) return;
    on(p);
    p.updated = Date.now();
  });
export const editChart = (id: string, on: (c: Chart) => void): void =>
  tool.edit((d) => {
    const c = d.charts.find((x) => x.id === id);
    if (c) on(c);
  });

/** 加一頁並打開；已經有同名的就打開那一頁。滿了傳回 null */
export function addPage(title: string, kind: Kind, bare = false): Page | null {
  const { pages } = tool.now();
  const old = title.trim() ? findTitle(pages, title) : undefined;
  if (old) {
    goTo(`p:${old.id}`);
    return old;
  }
  if (pages.length >= MAX.pages) return null;
  const page = newPage(title, kind, bare);
  tool.edit((d) => {
    d.pages.push(page);
  });
  goTo(`p:${page.id}`, 'edit');
  return page;
}
export function copyPage(id: string): void {
  const { pages } = tool.now();
  const i = pages.findIndex((x) => x.id === id);
  const from = pages[i];
  if (!from || pages.length >= MAX.pages) return;
  /* 標題很長時先縮短，後面的「複本」才不會被切掉 */
  const named = (tail: string) => cleanTitle(from.title).slice(0, MAX.title - tail.length) + tail;
  let title = named('（複本）');
  for (let n = 2; findTitle(pages, title); n++) title = named(`（複本 ${n}）`);
  const page: Page = {
    ...structuredClone(from),
    id: uid('p'),
    title,
    updated: Date.now(),
  };
  tool.edit((d) => {
    d.pages.splice(i + 1, 0, page);
  });
  goTo(`p:${page.id}`);
}
export function removePage(id: string): void {
  tool.edit((d) => {
    d.pages = d.pages.filter((x) => x.id !== id);
    /* 關係圖上的人留著，名字也留著 */
    const gone = tool.now().pages.find((x) => x.id === id);
    for (const c of d.charts)
      for (const n of c.nodes)
        if (n.page === id) {
          n.page = '';
          n.name ||= gone?.title ?? '';
        }
  });
  goTo('');
}
/** 改標題；傳回跟著改了幾個連結 */
export function renamePage(id: string, title: string): number {
  const next = cleanTitle(title).trim();
  const old = tool.now().pages.find((x) => x.id === id);
  if (!old || !next || next === old.title) return 0;
  /* 還有別頁叫舊的名字時，連結留給那一頁 */
  const shared = tool.now().pages.some((x) => x.id !== id && findTitle([x], old.title));
  let count = 0;
  tool.edit((d) => {
    const p = d.pages.find((x) => x.id === id);
    if (!p) return;
    p.title = next;
    p.updated = Date.now();
    if (!shared) count = renameLinks(d, old.title, next);
  });
  return count;
}
/** 同一類裡往上、往下移 */
export function shiftPage(id: string, by: -1 | 1): void {
  tool.edit((d) => {
    const i = d.pages.findIndex((x) => x.id === id);
    const kind = d.pages[i]?.kind;
    let j = i + by;
    while (d.pages[j] && d.pages[j]?.kind !== kind) j += by;
    const [a, b] = [d.pages[i], d.pages[j]];
    if (a && b) {
      d.pages[i] = b;
      d.pages[j] = a;
    }
  });
}
export function addChart(): Chart | null {
  if (tool.now().charts.length >= MAX.charts) return null;
  const c = newChart(`關係圖 ${tool.now().charts.length + 1}`);
  tool.edit((d) => {
    d.charts.push(c);
  });
  goTo(`c:${c.id}`, 'edit');
  return c;
}
export function removeChart(id: string): void {
  tool.edit((d) => {
    d.charts = d.charts.filter((x) => x.id !== id);
  });
  goTo('');
}
