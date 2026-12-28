/** 對關節（規格 3.10）：把沒有骨架的模型擺正、找關節、拖點，好了才裝上 */
import { showBody, whoKey } from './crew';
import { middleAt, type P3 } from './fit/grid';
import { type Fit, type PointId, type Points, type Stand, TALL, twinOf } from './fit/joints';
import { assets, setWho, tool, type Who } from './model';
import { boundsOf } from './modelBody';
import { live, type Placing, patchLive } from './session';
import { S } from './strings';

type FileWho = Extract<Who, { kind: 'file' }>;

const fileNow = (): FileWho | null => {
  const { who } = tool.now();
  return who.kind === 'file' ? who : null;
};
const change = (v: Partial<Placing>): void => {
  const { placing } = live();
  if (placing) patchLive({ placing: { ...placing, ...v } });
};
const clampTall = (v: number): number => Math.max(TALL.min, Math.min(TALL.max, Math.round(v)));

/** 左右對稱站著的：拖一邊，另一邊跟著 */
export function mirrored(p: Points): boolean {
  return (Object.keys(p) as PointId[]).every((id) => {
    const other = twinOf(id);
    if (!other) return true;
    const [a, b] = [p[id], p[other]];
    return Math.hypot(a[0] + b[0] - 2 * p.hips[0], a[1] - b[1], a[2] - b[2]) < 0.05;
  });
}

let round = 0;
/** 照現在站的樣子找一次關節 */
async function search(): Promise<void> {
  const { placing, body } = live();
  if (!placing || !body) return;
  const id = ++round;
  change({ points: null, grid: null, at: null });
  const [{ shapeOf }, { find }] = await Promise.all([
    import('./fit/build'),
    import('./fit/client'),
  ]);
  try {
    const { points, grid } = await find(shapeOf(body.scene).shape);
    if (id !== round || live().body !== body) return;
    change({ points, grid, both: mirrored(points) });
  } catch {
    if (id === round) patchLive({ placing: null, error: S.noJoints });
  }
}
async function turnTo(stand: Stand): Promise<void> {
  const { body } = live();
  if (!body || !live().placing) return;
  const { standUp } = await import('./fit/build');
  body.toRest();
  standUp(body.scene, stand);
  live().stage?.measure();
  change({ stand, turned: (live().placing?.turned ?? 0) + 1 });
}

/** 開始對：已經裝過的從上次的位置接著改 */
export async function startPlacing(): Promise<void> {
  const who = fileNow();
  if (!who) return;
  patchLive({ busy: '正在準備…', error: '' });
  try {
    let { body } = live();
    if (who.bones || !body) {
      const blob = await assets.get(who.id);
      if (!blob) throw new Error(S.noFile);
      const { readModel } = await import('./open');
      body = await readModel(await blob.arrayBuffer(), who.name);
      if (fileNow()?.id !== who.id) return body.dispose();
    }
    const old = who.bones;
    const stand: Stand = old
      ? { tip: old.tip, yaw: old.yaw, tall: old.tall }
      : guess(body.scene as Parameters<typeof boundsOf>[0]);
    if (live().body !== body) showBody(body, whoKey(who));
    patchLive({
      placing: { stand, turned: 0, points: null, grid: null, both: true, at: null },
      busy: '',
    });
    await turnTo(stand);
    await search();
    if (old) change({ points: old.points, both: mirrored(old.points) });
  } catch (e) {
    patchLive({ error: e instanceof Error ? e.message : S.badFile, placing: null });
  } finally {
    patchLive({ busy: '' });
  }
}
/** 躺著的立起來、側著的轉正；大小像人的就照原本的 */
function guess(scene: Parameters<typeof boundsOf>[0]): Stand {
  const box = boundsOf(scene);
  const [x, y, z] = [0, 1, 2].map((k) => box.max.getComponent(k) - box.min.getComponent(k)) as P3;
  const tip = z > y * 1.3 && z > x * 0.8 ? 3 : 0;
  const deep = tip ? y : z;
  return {
    tip,
    yaw: !tip && deep > x * 1.6 ? 1 : 0,
    tall: y > 1.2 && y < 2.2 && !tip ? clampTall(y * 100) : 165,
  };
}
export async function turnModel(way: 'tip' | 'yaw'): Promise<void> {
  const { placing } = live();
  if (!placing) return;
  await turnTo({ ...placing.stand, [way]: (placing.stand[way] + 1) & 3 });
  await search();
}
/** 身高：點跟著一起放大縮小，不用重新找 */
export async function setTall(tall: number): Promise<void> {
  const p = live().placing;
  if (!p) return;
  const k = tall / p.stand.tall;
  const by = (v: Readonly<P3>): P3 => [v[0] * k, v[1] * k, v[2] * k];
  change({
    points:
      p.points &&
      (Object.fromEntries(Object.entries(p.points).map(([id, v]) => [id, by(v)])) as Points),
    grid: p.grid && { ...p.grid, cell: p.grid.cell * k, origin: by(p.grid.origin) },
  });
  await turnTo({ ...p.stand, tall });
}
export const searchAgain = (): Promise<void> => search();
export const setBoth = (both: boolean): void => change({ both });
export const touch = (at: PointId | null): void => change({ at });

/** 一個點搬到 to；看正面時前後對到身體的中間 */
export function movePoint(id: PointId, to: P3, front: boolean): void {
  const { placing } = live();
  if (!placing?.points) return;
  const { points, grid, both } = placing;
  const old = points[id];
  const at: P3 =
    front && grid ? [to[0], to[1], middleAt(grid, to[0], to[1], old[2], 0.12)] : [...to];
  const next: Points = { ...points, [id]: at };
  const other = twinOf(id);
  if (both && other) next[other] = [2 * points.hips[0] - at[0], at[1], at[2]];
  change({ points: next, at: id });
}

const short = (p: Points): Points =>
  Object.fromEntries(
    Object.entries(p).map(([id, v]) => [id, v.map((n) => Math.round(n * 1e4) / 1e4)]),
  ) as Points;
export function install(): void {
  const { placing } = live();
  const who = fileNow();
  if (!placing?.points || !who) return;
  const bones: Fit = { ...placing.stand, points: short(placing.points) };
  /* 沒有改也要換回裝好的樣子 */
  patchLive({ placing: null, bodyOf: '' });
  tool.edit((d) => {
    d.who = { kind: 'file', id: who.id, name: who.name, bones };
    if (d.move.kind === 'own') d.move = { kind: 'sample', id: 'idle' };
  });
  if (JSON.stringify(who.bones) === JSON.stringify(bones)) reopen();
}
/** 不裝了：回到開始對之前的樣子 */
export function stopPlacing(): void {
  round++;
  patchLive({ placing: null, bodyOf: '' });
  reopen();
}
const reopen = (): void => patchLive({ again: live().again + 1 });
export function removeBones(): void {
  const who = fileNow();
  if (who) tool.edit((d) => setWho(d, { kind: 'file', id: who.id, name: who.name }));
}
