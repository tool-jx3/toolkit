/**
 * 檢查（規格 F55）：沒有名字、同名、重疊、走不到、只有單向、玩家版的漏洞。
 * 走不走得到是照方向從第一個地點走一遍；玩家版的檢查吃玩家版的 Edition。
 */
import { type Edition, editionOf } from './edition';
import { boxesTouch, boxOf, grow } from './geometry';
import { type Doc, type Place, placeIndex, type Route } from './model';
import { S } from './strings';

export type IssueCode =
  | 'noName'
  | 'sameName'
  | 'overlap'
  | 'noRoute'
  | 'unreachable'
  | 'oneWay'
  | 'leak'
  | 'publicAlone'
  | 'emptyPublic';

export interface Issue {
  code: IssueCode;
  level: 'warning' | 'info';
  message: string;
  /** 按「前往」時選取的東西 */
  ids: string[];
}

/** 從每個地點直接走得到的地點 */
function nextOf(routes: readonly Route[]): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  const add = (from: string, to: string) => {
    const s = out.get(from) ?? new Set<string>();
    s.add(to);
    out.set(from, s);
  };
  for (const r of routes) {
    if (r.way !== 'back') add(r.a, r.b);
    if (r.way !== 'go') add(r.b, r.a);
  }
  return out;
}

export function reachableFrom(start: string, routes: readonly Route[]): Set<string> {
  const next = nextOf(routes);
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length)
    for (const id of next.get(queue.pop() as string) ?? [])
      if (!seen.has(id)) {
        seen.add(id);
        queue.push(id);
      }
  return seen;
}

/** 名字太短（一個字）時不找，免得到處都是 */
const LEAK_MIN = 2;

export function checkDoc(doc: Doc, gm: Edition = editionOf(doc, 'gm')): Issue[] {
  const out: Issue[] = [];
  const at = placeIndex(doc.pages);
  const all = [...at.values()].map((v) => v.place);
  const label = (p: Place) => `${gm.no.get(p.id)}${p.name.trim() ? ` ${p.name.trim()}` : ''}`;
  const labels = (list: readonly Place[]) => {
    const shown = list.slice(0, 6).map(label).join('、');
    return list.length > 6 ? S.checks.more(shown, list.length) : shown;
  };
  const push = (code: IssueCode, level: Issue['level'], message: string, list: readonly Place[]) =>
    out.push({ code, level, message, ids: list.map((p) => p.id) });

  const unnamed = all.filter((p) => !p.name.trim());
  if (unnamed.length) push('noName', 'warning', S.checks.noName(labels(unnamed)), unnamed);

  const byName = new Map<string, Place[]>();
  for (const p of all) {
    const k = p.name.trim();
    if (k) byName.set(k, [...(byName.get(k) ?? []), p]);
  }
  for (const [name, list] of byName)
    if (list.length > 1) push('sameName', 'info', S.checks.sameName(name, labels(list)), list);

  for (const page of doc.pages)
    for (let i = 0; i < page.places.length; i++)
      for (let j = i + 1; j < page.places.length; j++) {
        const a = page.places[i];
        const b = page.places[j];
        if (boxesTouch(grow(boxOf(a), -4), boxOf(b)))
          push('overlap', 'info', S.checks.overlap(label(a), label(b)), [a, b]);
      }

  /* 走得到嗎 */
  const linked = new Set(doc.routes.flatMap((r) => [r.a, r.b]));
  if (all.length > 1) {
    const alone = all.filter((p) => !linked.has(p.id));
    if (alone.length) push('noRoute', 'warning', S.checks.noRoute(labels(alone)), alone);
    const start = all[0];
    if (linked.has(start.id)) {
      const seen = reachableFrom(start.id, doc.routes);
      const far = all.filter((p) => linked.has(p.id) && !seen.has(p.id));
      if (far.length)
        push('unreachable', 'warning', S.checks.unreachable(label(start), labels(far)), far);
    }
  }

  /* 只有單向：同一對地點全部的路線合起來看 */
  const next = nextOf(doc.routes);
  const done = new Set<string>();
  for (const r of doc.routes) {
    const [from, to] = r.way === 'back' ? [r.b, r.a] : [r.a, r.b];
    const key = `${from}>${to}`;
    if (r.way === 'both' || done.has(key) || next.get(to)?.has(from)) continue;
    done.add(key);
    const a = at.get(from)?.place;
    const b = at.get(to)?.place;
    if (!a || !b) continue;
    const back = reachableFrom(to, doc.routes).has(from);
    push('oneWay', 'info', S.checks.oneWay(label(a), label(b), back), [a, b]);
  }

  /* 玩家版 */
  const pub = editionOf(doc, 'player');
  const open = placeIndex(pub.pages);
  if (all.length && !open.size) push('emptyPublic', 'warning', S.checks.emptyPublic, []);
  const secrets = [
    ...all.filter((p) => !open.has(p.id)).map((p) => p.name.trim()),
    ...doc.pages.filter((p) => !pub.pages.some((q) => q.id === p.id)).map((p) => p.name.trim()),
  ].filter((n) => Array.from(n).length >= LEAK_MIN);
  /* 公開的地點剛好同名的不算 */
  const openNames = new Set([
    ...[...open.values()].map((v) => v.place.name.trim()),
    ...pub.pages.map((p) => p.name.trim()),
  ]);
  const hidden = [...new Set(secrets)].filter((n) => !openNames.has(n));
  const leak = (text: string, where: string, list: readonly Place[]) => {
    const found = hidden.find((n) => text.includes(n));
    if (found) push('leak', 'warning', S.checks.leak(where, found), list);
  };
  if (hidden.length) {
    leak(pub.title, S.checks.whereTitle, []);
    for (const page of pub.pages) {
      leak(`${page.name}\n${page.text}`, S.checks.wherePage(page.name.trim()), []);
      for (const p of page.places) leak(`${p.name}\n${p.text}`, S.checks.wherePlace(label(p)), [p]);
    }
    for (const r of pub.routes) {
      const a = open.get(r.a)?.place;
      if (a) leak(r.label, S.checks.whereRoute(r.label.trim()), [a]);
    }
  }
  if (open.size > 1) {
    const joined = new Set(pub.routes.flatMap((r) => [r.a, r.b]));
    const alone = [...open.values()]
      .map((v) => v.place)
      .filter((p) => linked.has(p.id) && !joined.has(p.id));
    if (alone.length) push('publicAlone', 'info', S.checks.publicAlone(labels(alone)), alone);
  }
  return out;
}
