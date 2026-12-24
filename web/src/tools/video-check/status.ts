/** 檢查表每一項現在的狀態、整支影片可不可以交（純計算） */
import {
  type CheckItem,
  checkSpec,
  type FileFacts,
  GROUPS,
  type Group,
  type Spec,
  type SpecProblem,
} from './checks';
import type { Finding } from './findings';
import type { CheckDoc, Note, Video } from './model';
import { checkNames, type NameProblem } from './names';

export type ItemState =
  /** 還沒看 */
  | 'todo'
  /** 看過、沒問題 */
  | 'ok'
  /** 機器看過、沒問題 */
  | 'auto'
  /** 這支不用看 */
  | 'skip'
  /** 有機器挑出來、還沒決定的地方 */
  | 'look'
  /** 有要改的 */
  | 'bad';
export interface ItemStatus {
  item: CheckItem;
  state: ItemState;
  count: number;
}

export const factsOf = (v: Video): FileFacts | null =>
  v.info && {
    name: v.name,
    size: v.size,
    width: v.info.width,
    height: v.info.height,
    seconds: v.info.seconds,
    fps: v.info.fps,
    even: v.info.even,
    sound: !!v.info.sound,
    loop: v.info.loop,
    clear: v.info.clear,
  };
/** 範例沒有檔案，不比規格 */
export function specProblems(v: Video, spec: Spec): SpecProblem[] {
  const f = factsOf(v);
  return f && v.size ? checkSpec(f, spec) : [];
}
export const nameProblems = (d: Pick<CheckDoc, 'videos' | 'pattern'>): NameProblem[] =>
  checkNames(
    d.videos.filter((v) => v.size).map((v) => v.name),
    d.pattern,
  );
export const nameHits = (list: readonly NameProblem[], v: Video): number =>
  list.filter((p) =>
    'file' in p ? p.file === v.name : 'files' in p ? p.files.includes(v.name) : true,
  ).length;

/** 還要決定的：警告以上、沒有按「沒關係」、附近也還沒記成要改的 */
export function openFindings(v: Video): Finding[] {
  return v.findings.filter((f) => !f.hidden && f.level !== 'info');
}
export const openNotes = (v: Video): Note[] => v.notes.filter((n) => !n.done);

export function itemStatus(d: CheckDoc, v: Video): ItemStatus[] {
  const names = nameProblems(d);
  const notes = openNotes(v);
  const findings = openFindings(v);
  return d.items
    .filter((i) => i.on)
    .map((item) => {
      const bad = notes.filter((n) => n.item === item.id).length;
      if (bad) return { item, state: 'bad' as const, count: bad };
      const mark = v.checks[item.id];
      if (mark === 'skip') return { item, state: 'skip' as const, count: 0 };
      /* 規格和檔名是事實，按「過關」也不會變成對的 */
      const wrong =
        item.machine === 'names'
          ? nameHits(names, v)
          : item.machine === 'spec'
            ? specProblems(v, d.spec).filter((p) =>
                item.id === 'loop' ? p.key === 'loop' : p.key !== 'loop',
              ).length
            : 0;
      if (wrong && mark !== 'ok') return { item, state: 'look' as const, count: wrong };
      if (mark === 'ok') return { item, state: 'ok' as const, count: 0 };
      const look = findings.filter((f) => item.codes.includes(f.code)).length;
      if (look) return { item, state: 'look' as const, count: look };
      if (item.machine && v.info && v.size) return { item, state: 'auto' as const, count: 0 };
      return { item, state: 'todo' as const, count: 0 };
    });
}
export const byGroup = (list: readonly ItemStatus[]): [Group, ItemStatus[]][] =>
  GROUPS.map((g): [Group, ItemStatus[]] => [g, list.filter((s) => s.item.group === g)]).filter(
    ([, l]) => l.length,
  );

export interface Verdict {
  /** 一定要改的、可以的話改的（還沒改好） */
  must: number;
  maybe: number;
  /** 檢查表還沒看的、還沒決定的 */
  left: number;
  look: number;
  shotsLeft: number;
  ready: boolean;
}
export function verdictOf(d: CheckDoc, v: Video): Verdict {
  const list = itemStatus(d, v);
  const notes = openNotes(v);
  const must = notes.filter((n) => n.must).length;
  const left = list.filter((s) => s.state === 'todo').length;
  const look = list.filter((s) => s.state === 'look').length;
  return {
    must,
    maybe: notes.length - must,
    left,
    look,
    shotsLeft: v.shots.filter((s) => !s.ok).length,
    ready: !!v.info && !must && !left && !look,
  };
}
export const shotAt = (v: Pick<Video, 'shots'>, t: number): number => {
  let i = 0;
  while (i + 1 < v.shots.length && v.shots[i + 1]!.start <= t + 1e-3) i++;
  return i;
};
