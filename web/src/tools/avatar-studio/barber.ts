/** 理髮：在畫面上點、梳、剪、染、加頭髮。位置都先換到畫面上比，再換回頭的座標記下來。 */
import { Matrix4, Vector3 } from 'three';
import { type Avatar, MAX_EXTRA } from './avatar';
import {
  along,
  KNOTS,
  type Lock,
  type LockEdit,
  len,
  mix3,
  add as plus,
  resample,
  sub,
  unit,
  type V3,
} from './hair';
import { hangWeights, locksOf, trinketSpot } from './look';
import {
  across,
  canTie,
  edgeOf,
  freshId,
  isBand,
  MAX_TIES,
  plainTie,
  restOf,
  type Tie,
  type TieKind,
  type Trinket,
} from './salon';
import type { HoldTool } from './session';
import { hairline } from './strands';
import type { Studio } from './studio';

/** 畫布上的位置：0～1；width、height 是畫布的顯示大小（px） */
export interface Spot {
  x: number;
  y: number;
}
export interface Sheet {
  width: number;
  height: number;
}
const FINE = 12;
interface Seen {
  lock: Lock;
  /** 每一段的端點在畫面上（px）與離鏡頭多遠 */
  pts: { x: number; y: number; far: number }[];
  /** 這一縷在畫面上的半寬（px） */
  half: number;
}
const round = (v: number) => Math.round(v * 100) / 100;

export function createBarber(studio: Studio, now: () => Avatar) {
  const { stage } = studio;
  const need = () => {
    const { hair, rig } = studio;
    return hair && rig ? { hair, rig, weights: hangWeights(rig, hair.seat) } : null;
  };
  /** 頭的座標 → 現在的位置（舞台） */
  const world = (p: V3): Vector3 => {
    const n = need();
    if (!n) return new Vector3(...p);
    const { at, k } = n.hair.seat;
    const y = p[1] * k + at[1];
    return new Vector3(p[0] * k + at[0], y, p[2] * k + at[2]).applyMatrix4(
      studio.blended(n.weights(y)),
    );
  };
  /** 舞台上的一點、一段距離 → 頭的座標；near 是大概在哪裡（決定跟著哪根骨頭） */
  const back = (near: V3): Matrix4 => {
    const n = need();
    if (!n) return new Matrix4();
    const { at, k } = n.hair.seat;
    const m = studio.blended(n.weights(near[1] * k + at[1]));
    return new Matrix4()
      .makeScale(1 / k, 1 / k, 1 / k)
      .multiply(new Matrix4().makeTranslation(-at[0], -at[1], -at[2]))
      .multiply(m.invert());
  };
  const headFar = () => stage.project(world([0, 10, 1])).far;
  const view = (s: Sheet): Seen[] => {
    const n = need();
    if (!n) return [];
    return n.hair.locks
      .filter((l) => !isBand(l))
      .map((lock) => {
        const pts = resample(lock.path, FINE + 1).map((p) => {
          const q = stage.project(world(p));
          return { x: q.x * s.width, y: q.y * s.height, far: q.far };
        });
        const mid = pts[FINE >> 1] as Seen['pts'][number];
        const px = s.height / (2 * Math.tan((stage.camera.fov * Math.PI) / 360) * mid.far);
        return { lock, pts, half: (lock.width / 2) * n.hair.seat.k * n.rig.m.scale * px };
      });
  };
  /** 點到哪一縷：最靠近鏡頭的 */
  const hitAt = (at: Spot, s: Sheet, slack = 4): { id: string; t: number } | null => {
    const [x, y] = [at.x * s.width, at.y * s.height];
    let hit: { id: string; t: number } | null = null;
    let far = Number.POSITIVE_INFINITY;
    for (const v of view(s))
      for (let i = 0; i < FINE; i++) {
        const [a, b] = [v.pts[i], v.pts[i + 1]] as [Seen['pts'][number], Seen['pts'][number]];
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const t = Math.max(
          0,
          Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)),
        );
        const d = Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
        const f = a.far + (b.far - a.far) * t;
        if (d < v.half + slack && f < far) {
          far = f;
          hit = { id: v.lock.id, t: (i + t) / FINE };
        }
      }
    /* 點到臉的時候不要選到後腦勺的頭髮 */
    return far < headFar() + 4 ? hit : null;
  };
  const pick = (at: Spot, s: Sheet, slack = 4): string => hitAt(at, s, slack)?.id ?? '';
  const lockOf = (id: string) => need()?.hair.locks.find((l) => l.id === id) ?? null;
  /** 左右對稱的那一縷：髮型沒變就不用重算 */
  let pairs: { deps: readonly unknown[]; map: Map<string, string> } | null = null;
  const twinOf = (id: string): string => {
    const n = need();
    if (!n) return '';
    const a = now();
    const deps = [a.hair, a.head, a.extra, a.ties, a.gear.hat.kind, a.outfit, n.rig];
    if (!pairs || pairs.deps.some((v, i) => v !== deps[i])) {
      const raw = locksOf({ ...a, body: n.rig.body as Avatar['body'], edits: {} }, n.rig).filter(
        (l) => !isBand(l),
      );
      const spots = raw.map((l) => [0.15, 0.6, 1].map((t) => along(l.path, t)));
      const map = new Map<string, string>();
      raw.forEach((me, i) => {
        let near = 3.2;
        raw.forEach((l, k) => {
          if (k === i) return;
          const d =
            (spots[k] as V3[]).reduce(
              (sum, p, t) => sum + len(sub([-p[0], p[1], p[2]], (spots[i] as V3[])[t] as V3)),
              0,
            ) / 3;
          if (d < near) {
            near = d;
            map.set(me.id, l.id);
          }
        });
      });
      pairs = { deps, map };
    }
    return pairs.map.get(id) ?? '';
  };
  /** 五個可以拖的點現在的位置 */
  const knots = (id: string): Vector3[] => {
    const l = lockOf(id);
    if (!l) return [];
    const p = resample(l.path, 13);
    return Array.from({ length: KNOTS }, (_, i) => world(along(p, i / (KNOTS - 1))));
  };
  const knotSpots = (id: string): V3[] => {
    const l = lockOf(id);
    if (!l) return [];
    const p = resample(l.path, 13);
    return Array.from({ length: KNOTS }, (_, i) => along(p, i / (KNOTS - 1)));
  };
  /** 不要拖進頭裡面 */
  const outside = (p: V3): V3 => {
    const h = need()?.hair.head;
    if (!h) return p;
    const c = h.center;
    const d: V3 = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
    const r = len(d) || 1;
    const lim = h.reach(...d) + 0.35;
    return r < lim
      ? [c[0] + (d[0] / r) * lim, c[1] + (d[1] / r) * lim, c[2] + (d[2] / r) * lim]
      : p;
  };
  /** 搬動：每一點搬 delta × 那一點的份量；回傳要記下來的 move */
  const shifted = (
    id: string,
    edit: LockEdit | undefined,
    delta: (i: number, at: V3) => V3 | null,
  ): V3[] | null => {
    const now = knotSpots(id);
    if (!now.length) return null;
    const move = (edit?.move ?? Array.from({ length: KNOTS }, () => [0, 0, 0])).map((v) => [
      ...v,
    ]) as V3[];
    let any = false;
    now.forEach((p, i) => {
      const d = delta(i, p);
      if (!d) return;
      any = true;
      const q = outside([p[0] + d[0], p[1] + d[1], p[2] + d[2]]);
      const m = move[i] as V3;
      for (let k = 0; k < 3; k++)
        m[k] = round((m[k] as number) + (q[k] as number) - (p[k] as number));
    });
    return any ? move : null;
  };
  /** 畫面上搬了多少 → 頭的座標搬了多少（在那一點的深度） */
  const deltaAt = (from: Spot, to: Spot, near: V3): V3 => {
    const { far } = stage.project(world(near));
    const m = back(near);
    const [a, b] = [from, to].map((v) => stage.unproject(v.x, v.y, far).applyMatrix4(m)) as [
      Vector3,
      Vector3,
    ];
    return [b.x - a.x, b.y - a.y, b.z - a.z];
  };
  /** 一次改好幾縷：左右一起時，另一邊照著反過來 */
  const settle = (a: Avatar, done: ReadonlyMap<string, V3[]>, twin: boolean): void => {
    for (const [id, move] of done) {
      const old = a.edits[id]?.move;
      const other = twin ? twinOf(id) : '';
      a.edits[id] = { ...a.edits[id], move };
      if (!other || done.has(other)) continue;
      const his = (a.edits[other]?.move ?? move.map(() => [0, 0, 0] as V3)) as V3[];
      a.edits[other] = {
        ...a.edits[other],
        move: his.map((v, i) => {
          const [m, o] = [move[i] as V3, old?.[i] ?? [0, 0, 0]];
          return [
            round(v[0] - (m[0] - o[0])),
            round(v[1] + m[1] - o[1]),
            round(v[2] + m[2] - o[2]),
          ] as V3;
        }),
      };
    }
  };
  /** 圓圈裡的頭髮：每一縷五個點各有多少份量（0～1）；整縷都碰不到的不列 */
  const under = (at: Spot, s: Sheet, radius: number) => {
    const limit = headFar() + 3;
    const [x, y] = [at.x * s.width, at.y * s.height];
    const out: { id: string; p: V3[]; k: number[] }[] = [];
    for (const l of need()?.hair.locks ?? []) {
      if (isBand(l)) continue;
      const p = knotSpots(l.id);
      const k = p.map((v) => {
        const q = stage.project(world(v));
        if (q.far > limit) return 0;
        const r = Math.hypot(q.x * s.width - x, q.y * s.height - y) / radius;
        return r >= 1 ? 0 : (1 - r * r) ** 2;
      });
      if (k.some((v) => v > 0)) out.push({ id: l.id, p, k });
    }
    return out;
  };
  const chop = (a: Avatar, id: string, t: number) => {
    const cut = Math.max(0.06, round((a.edits[id]?.cut ?? 1) * t));
    /* 剪短之後，梳過的樣子也只留剩下的那一段 */
    const m = a.edits[id]?.move;
    const move =
      m &&
      Array.from({ length: KNOTS }, (_, i) => along(m, (i / (KNOTS - 1)) * t).map(round) as V3);
    a.edits[id] = { ...a.edits[id], cut, ...(move ? { move } : {}) };
  };
  /** 視線碰到頭的地方；lift＝離頭皮多遠 */
  const onScalp = (p: Spot, lift: number): V3 | null => {
    const h = need()?.hair.head;
    if (!h) return null;
    const c = h.center;
    const m = back([0, 12, 0]);
    const eye = stage.camera.position.clone().applyMatrix4(m);
    const d = stage.unproject(p.x, p.y, 100).applyMatrix4(m).sub(eye).normalize();
    let t = eye.distanceTo(new Vector3(...c)) - 26;
    for (let i = 0; i < 90; i++, t += 0.6) {
      const q: V3 = [eye.x + d.x * t - c[0], eye.y + d.y * t - c[1], eye.z + d.z * t - c[2]];
      if (len(q) < h.reach(...q) + lift) return [q[0] + c[0], q[1] + c[1], q[2] + c[2]];
    }
    return null;
  };
  /** 這一個真的綁著（換了髮型之後，抓的那幾縷可能不見了） */
  const holds = (t: Tie): boolean =>
    (need()?.hair.locks ?? []).some((l) => l.id.startsWith(`tie:${t.id}u`));
  /** 綁的地方現在在哪裡 */
  const tieSpot = (t: Tie): Vector3 => {
    const h = need()?.hair.head;
    if (!h) return new Vector3();
    const u = unit(t.at);
    const k = h.reach(...u) + 2.6;
    const c = h.center;
    return world([c[0] + u[0] * k, c[1] + u[1] * k, c[2] + u[2] * k]);
  };
  const trinketAt = (t: Trinket): Vector3 => {
    const n = need();
    return n ? world(trinketSpot(t, n.hair.locks, n.hair.head).p) : new Vector3();
  };
  return {
    world,
    pick,
    holds,
    tieSpot,
    trinketAt,
    /** 抓起來的那幾縷：沿線幾個點，用來標出來 */
    trace(ids: readonly string[]): Vector3[] {
      const want = new Set(ids);
      return (need()?.hair.locks ?? []).flatMap((l) =>
        want.has(l.id) ? knotSpots(l.id).slice(1).map(world) : [],
      );
    },
    /** 圓圈裡可以綁的頭髮 */
    within(at: Spot, s: Sheet, radius: number): string[] {
      const near = new Set(
        under(at, s, radius)
          .filter(({ k }) => Math.max(...k) > 0.12)
          .map(({ id }) => id),
      );
      return view(s)
        .filter(({ lock, pts }) => {
          if (!canTie(lock)) return false;
          if (near.has(lock.id)) return true;
          /* 每一縷只有五個點會漏掉：再看細的線 */
          return pts.some(
            (p) =>
              p.far < headFar() + 3 &&
              Math.hypot(p.x - at.x * s.width, p.y - at.y * s.height) < radius * 0.8,
          );
        })
        .map(({ lock }) => lock.id);
    },
    /** 綁起來；左右一起時另一邊也綁。回傳新的編號 */
    tie(a: Avatar, ids: readonly string[], kind: TieKind, twin: boolean): string {
      const n = need();
      if (!n || !ids.length || a.ties.length >= MAX_TIES) return '';
      const at = restOf(n.hair.locks, ids, n.hair.head);
      const id = freshId('t', a.ties);
      /* 左右一起：塗過中間的算到自己那一邊，兩邊才一樣多 */
      const side = (v: string) =>
        Math.sign(edgeOf(lockOf(v) as Lock, n.hair.head).p[0]) !== -Math.sign(at[0]);
      const own = new Set<string>();
      if (twin && at[0])
        for (const v of ids) {
          const other = twinOf(v);
          if (side(v)) own.add(v);
          else if (other) own.add(other);
        }
      const others = [...own].map(twinOf).filter((v) => v && !own.has(v));
      const both = others.length > 0 && a.ties.length + 1 < MAX_TIES;
      a.ties.push({ ...plainTie(), id, kind, at, locks: both ? [...own] : [...ids] });
      if (both) {
        const pair = freshId('t', a.ties);
        a.ties.push({ ...plainTie(), id: pair, kind, at: across(at), locks: others, pair: id });
        const me = a.ties.find((t) => t.id === id);
        if (me) me.pair = pair;
      }
      return id;
    },
    /** 把綁的地方拖到頭上別的位置 */
    moveTie(a: Avatar, id: string, to: Spot, twin: boolean): void {
      const h = need()?.hair.head;
      const p = onScalp(to, 1.2);
      const me = a.ties.find((t) => t.id === id);
      if (!h || !p || !me) return;
      const at = unit(sub(p, [...h.center] as V3)).map((v) => Math.round(v * 1000) / 1000) as V3;
      me.at = at;
      const other = twin && a.ties.find((t) => t.id === me.pair);
      if (other) other.at = across(at);
    },
    /** 這一點可以別髮飾嗎：頭髮上，或沒有頭髮的頭上 */
    perch(at: Spot, s: Sheet): Pick<Trinket, 'lock' | 't' | 'at' | 'out'> | null {
      const n = need();
      if (!n) return null;
      const hit = hitAt(at, s);
      const c = [...n.hair.head.center] as V3;
      const l = hit && lockOf(hit.id);
      if (hit && l) {
        const spot = trinketSpot(
          { lock: hit.id, t: hit.t, at: c, out: [0, 0, 1] },
          n.hair.locks,
          n.hair.head,
        );
        return {
          lock: hit.id,
          t: Math.round(hit.t * 1000) / 1000,
          at: spot.p.map(round) as V3,
          out: spot.out.map(round) as V3,
        };
      }
      const p = onScalp(at, 1);
      if (!p || p[1] < hairline(p[0], p[2]) - 1) return null;
      return { lock: '', t: 0, at: p.map(round) as V3, out: unit(sub(p, c)).map(round) as V3 };
    },
    /** 對面那一點 */
    mirror(
      p: Pick<Trinket, 'lock' | 't' | 'at' | 'out'>,
    ): Pick<Trinket, 'lock' | 't' | 'at' | 'out'> {
      const lock = p.lock ? twinOf(p.lock) : '';
      return { lock, t: p.t, at: across(p.at), out: across(p.out) };
    },
    /** 一刀剪齊：線下面的全部剪掉，前後一起，髮尾是平的 */
    trim(a: Avatar, from: Spot, to: Spot): number {
      const n = need();
      if (!n) return 0;
      const far = headFar();
      const p = stage.unproject(from.x, from.y, far);
      const q = stage.unproject(to.x, to.y, far);
      const along = q.clone().sub(p);
      const eye = stage.camera.position;
      const ahead = p.clone().add(q).multiplyScalar(0.5).sub(eye);
      /* 鏡頭往下看的時候也水平地剪過去 */
      ahead.y = 0;
      if (along.lengthSq() < 1 || ahead.lengthSq() < 1) return 0;
      const face = along.clone().cross(ahead).normalize();
      const keep = world([...n.hair.head.center] as V3);
      if (face.dot(keep.clone().sub(p)) < 0) face.negate();
      const side = (v: Vector3) => face.dot(v.clone().sub(p));
      let count = 0;
      for (const l of n.hair.locks) {
        if (isBand(l) || l.rope) continue;
        const pts = resample(l.path, 25).map((v) => world(v));
        for (let i = 1; i < pts.length; i++) {
          const [u, v] = [pts[i - 1] as Vector3, pts[i] as Vector3];
          const [d0, d1] = [side(u), side(v)];
          if (d0 < 0 || d1 >= 0) continue;
          const f = d0 / (d0 - d1);
          const at = stage.project(u.clone().lerp(v, f));
          const t =
            ((at.x - from.x) * (to.x - from.x) + (at.y - from.y) * (to.y - from.y)) /
            ((to.x - from.x) ** 2 + (to.y - from.y) ** 2);
          if (t < -0.04 || t > 1.04) break;
          chop(a, l.id, (i - 1 + f) / 24);
          a.edits[l.id] = { ...a.edits[l.id], blunt: true };
          count++;
          break;
        }
      }
      return count;
    },
    twinOf,
    knots,
    lockOf,
    /** 拖一個點：旁邊的點跟著一點 */
    pull(a: Avatar, id: string, knot: number, from: Spot, to: Spot): void {
      const at = knotSpots(id)[knot];
      if (!at) return;
      const d = deltaAt(from, to, at);
      const move = shifted(id, a.edits[id], (i) => {
        const k =
          i === knot ? 1 : i === 0 ? 0 : Math.abs(i - knot) === 1 ? 0.45 : i > knot ? 0.3 : 0.1;
        return k ? [d[0] * k, d[1] * k, d[2] * k] : null;
      });
      if (move) a.edits[id] = { ...a.edits[id], move };
    },
    /** 梳：圓圈裡的頭髮跟著走，越靠近中心走越多 */
    comb(a: Avatar, from: Spot, to: Spot, s: Sheet, radius: number, twin: boolean): void {
      const limit = headFar() + 3;
      const [x, y] = [from.x * s.width, from.y * s.height];
      const done = new Map<string, V3[]>();
      for (const { id } of need()?.hair.locks ?? []) {
        if (id.startsWith('band')) continue;
        const move = shifted(id, a.edits[id], (i, p) => {
          if (!i) return null;
          const q = stage.project(world(p));
          if (q.far > limit) return null;
          const r = Math.hypot(q.x * s.width - x, q.y * s.height - y) / radius;
          if (r >= 1) return null;
          const k = (1 - r * r) ** 2 * (0.4 + 0.6 * (i / (KNOTS - 1)));
          const d = deltaAt(from, to, p);
          return [d[0] * k, d[1] * k, d[2] * k];
        });
        if (move) done.set(id, move);
      }
      settle(a, done, twin);
    },
    /** 按著不放的筆刷：每一小步改一點。pace＝這一步多用力，flip＝反過來（壓平、變短） */
    hold(
      a: Avatar,
      kind: HoldTool,
      at: Spot,
      s: Sheet,
      radius: number,
      { pace, flip, twin }: { pace: number; flip: boolean; twin: boolean },
    ): boolean {
      const hit = under(at, s, radius);
      const n = need();
      if (!hit.length || !n) return false;
      if (kind === 'length') {
        const seen = new Set<string>();
        for (const { id, k } of hit) {
          if (seen.has(id)) continue;
          const grow = Math.exp((flip ? -1 : 1) * 0.05 * pace * Math.max(...k));
          const cut = Math.min(2.5, Math.max(0.1, (a.edits[id]?.cut ?? 1) * grow));
          for (const v of [id, twin ? twinOf(id) : ''])
            if (v) {
              seen.add(v);
              a.edits[v] = { ...a.edits[v], cut: Math.round(cut * 1000) / 1000 };
            }
        }
        return true;
      }
      const done = new Map<string, V3[]>();
      /** 這一點旁邊的頭髮往哪裡走：越近的份量越多 */
      const flow = (at: V3): V3 => {
        let sum: V3 = [0, 0, 0];
        for (const { p } of hit)
          for (let i = 1; i < KNOTS; i++) {
            const [a, b] = [p[i - 1] as V3, p[i] as V3];
            const d = len(sub(mix3(a, b, 0.5), at));
            sum = plus(sum, unit(sub(b, a)), Math.exp(-(d * d) / 18));
          }
        return unit(sum);
      };
      const c = n.hair.head.center;
      for (const { id, p, k } of hit) {
        /* 撫平：一節一節接下去，長度不變 */
        const chain = [...p];
        if (kind === 'smooth')
          for (let i = 1; i < KNOTS; i++) {
            const [me, prev] = [p[i] as V3, p[i - 1] as V3];
            const step = sub(me, prev);
            const before = i > 1 ? unit(sub(prev, p[i - 2] as V3)) : unit(step);
            const want = unit(mix3(before, flow(mix3(prev, me, 0.5)), 0.75));
            const w = Math.min(1, 0.16 * pace * (k[i] as number));
            chain[i] = plus(chain[i - 1] as V3, unit(mix3(unit(step), want, w)), len(step));
          }
        const move = shifted(id, a.edits[id], (i, v) => {
          const w = (k[i] as number) * pace;
          if (!i) return null;
          if (kind === 'smooth') return sub(chain[i] as V3, v);
          if (!w) return null;
          if (kind === 'pinch') {
            const here = stage.project(world(v));
            const d = deltaAt({ x: here.x, y: here.y }, at, v);
            const g = 0.14 * w * (0.3 + (0.7 * i) / (KNOTS - 1));
            return [d[0] * g, d[1] * g, d[2] * g];
          }
          /* 蓬鬆：離開頭的方向；垂下來的部分只往外，不往上 */
          const o = unit([v[0] - c[0], Math.max(0, v[1] - c[1]) * 1.1, v[2] - c[2]]);
          const g = 0.3 * w * (flip ? -1 : 1);
          return [o[0] * g, o[1] * g, o[2] * g];
        });
        if (move) done.set(id, move);
      }
      settle(a, done, twin);
      return done.size > 0;
    },
    /** 剪：這一刀劃過的頭髮，劃到哪裡就剪到哪裡 */
    cut(a: Avatar, from: Spot, to: Spot, s: Sheet, twin: boolean): number {
      const limit = headFar() + 3;
      const [ax, ay, bx, by] = [
        from.x * s.width,
        from.y * s.height,
        to.x * s.width,
        to.y * s.height,
      ];
      let n = 0;
      for (const v of view(s))
        for (let i = 0; i < FINE; i++) {
          const [p, q] = [v.pts[i], v.pts[i + 1]] as [Seen['pts'][number], Seen['pts'][number]];
          if (Math.min(p.far, q.far) > limit) continue;
          const [ux, uy, wx, wy] = [q.x - p.x, q.y - p.y, bx - ax, by - ay];
          const det = ux * wy - uy * wx;
          if (Math.abs(det) < 1e-6) continue;
          const t = ((ax - p.x) * wy - (ay - p.y) * wx) / det;
          const u = ((ax - p.x) * uy - (ay - p.y) * ux) / det;
          if (t < 0 || t > 1 || u < 0 || u > 1) continue;
          const at = (i + t) / FINE;
          const other = twin ? twinOf(v.lock.id) : '';
          chop(a, v.lock.id, at);
          if (other) chop(a, other, at);
          n++;
          break;
        }
      return n;
    },
    /** 加一縷：照畫的線；太短時就從那裡自然垂下來 */
    grow(a: Avatar, line: readonly Spot[], twin: boolean): string {
      const n = need();
      const first = line[0];
      if (!n || !first || a.extra.length >= MAX_EXTRA) return '';
      const h = n.hair.head;
      const c = h.center;
      const touch = onScalp;
      const over = (d: V3, lift: number): V3 => {
        const r = len(d) || 1;
        const k = (h.reach(...d) + lift) / r;
        return [c[0] + d[0] * k, c[1] + d[1] * k, c[2] + d[2] * k];
      };
      const root = touch(first, 0.4);
      if (!root) return '';
      const path: V3[] = [root];
      let depth = stage.project(world(root)).far;
      for (const p of line.slice(1)) {
        const last = path.at(-1) as V3;
        const on = touch(p, 1.3);
        const free = stage.unproject(p.x, p.y, depth).applyMatrix4(back(last));
        const q: V3 = on ?? [free.x, free.y, free.z];
        if (on) depth = stage.project(world(on)).far;
        if (len(sub(q, last)) > 0.9) path.push(q);
      }
      let full = path;
      if (path.length < 3) {
        full = [root];
        const d = sub(root, [...c] as V3);
        const flat = Math.hypot(d[0], d[2]) || 1;
        for (let i = 1; i <= 7; i++) {
          const last = full.at(-1) as V3;
          const q: V3 = [
            last[0] + (d[0] / flat) * (i < 3 ? 0.9 : 0.1),
            last[1] - (i < 2 ? 0.8 : 2.2),
            last[2] + (d[2] / flat) * (i < 3 ? 0.9 : 0.1),
          ];
          const e = sub(q, [...c] as V3);
          full.push(q[1] > 0 && len(e) < h.reach(...e) + 1.4 ? over(e, 1.4) : q);
        }
      }
      const add = (p: V3[]) => {
        if (a.extra.length >= MAX_EXTRA) return '';
        const id = `my${a.extra.length}`;
        delete a.edits[id];
        a.extra.push({
          id,
          path: p.map((v) => v.map(round) as V3),
          width: 2.6,
          thick: 1.1,
          tip: 0.85,
          root: 0.45,
          belly: 0.4,
        });
        return id;
      };
      const shape = resample(full, 10);
      const id = add(shape);
      if (twin && Math.abs(root[0]) > 0.8) add(shape.map(([x, y, z]) => [-x, y, z] as V3));
      return id;
    },
  };
}
export type Barber = ReturnType<typeof createBarber>;

/** 拿掉一縷：自己加的真的刪掉（後面的編號往前補），髮型裡的記成拿掉 */
export function pluck(a: Avatar, id: string): void {
  const i = a.extra.findIndex((l) => l.id === id);
  if (i < 0) {
    a.edits[id] = { gone: true };
    return;
  }
  a.extra.splice(i, 1);
  a.extra.forEach((l, k) => {
    l.id = `my${k}`;
  });
  /* 綁起來的、別在上面的也照新的號碼 */
  const next = (v: string): string => {
    const k = /^my(\d+)$/.exec(v);
    return !k
      ? v
      : +(k[1] as string) === i
        ? ''
        : +(k[1] as string) > i
          ? `my${+(k[1] as string) - 1}`
          : v;
  };
  for (const t of a.ties) t.locks = t.locks.map(next).filter(Boolean);
  a.ties = a.ties.filter((t) => t.locks.length);
  for (const t of a.trinkets) t.lock = next(t.lock);
  const edits = a.edits;
  delete edits[id];
  for (let k = i + 1; k <= a.extra.length; k++) {
    const e = edits[`my${k}`];
    delete edits[`my${k}`];
    if (e) edits[`my${k - 1}`] = e;
  }
}
/** 改一縷（左右一起時兩邊都改） */
export function editLock(a: Avatar, ids: readonly string[], change: LockEdit): void {
  for (const id of ids) if (id) a.edits[id] = { ...a.edits[id], ...change };
}
