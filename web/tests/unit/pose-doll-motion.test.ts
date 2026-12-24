/** 人物姿勢參考的動畫與人體（F21～F24）：接姿勢、現成的動作、人體的外形跟著姿勢動。規格第 6 節。 */
import { describe, expect, it } from 'vitest';
import { BODIES } from '@/core/doll/bodies';
import { type Figure, plainFigure } from '@/core/doll/doc';
import { standing } from '@/core/doll/figures';
import { hand } from '@/core/doll/hands';
import { buildHuman, type Human, PARTS } from '@/core/doll/human';
import { humanOf } from '@/core/doll/humans';
import { castEntry, POSES, poseOf } from '@/core/doll/library';
import { MOTIONS, moving } from '@/core/doll/motions';
import { JOINTS, type Joint, STANDARD, toQuat } from '@/core/doll/skeleton';
import { moveSkin, movesOf } from '@/core/doll/skin';
import {
  type Beat,
  beatAt,
  beatsLength,
  between,
  type Moment,
  mixJoints,
  momentOf,
} from '@/core/doll/tween';
import {
  filmAt,
  filmCrowd,
  filmLoops,
  filmMoves,
  filmOf,
  filmTiming,
  initialFilm,
  MAX_STEPS,
  normalizePose,
  type PoseDoc,
} from '@/tools/pose-doll/film';

const person = (id: string): Figure => castEntry(poseOf(id)!)[0]!;
/** 兩個姿勢差最多的關節差幾度 */
function apart(a: Moment, b: Moment): number {
  let most = 0;
  for (const j of JOINTS) {
    const d = Math.abs(toQuat(j, a.joints[j]).dot(toQuat(j, b.joints[j])));
    most = Math.max(most, (2 * Math.acos(Math.min(1, d)) * 180) / Math.PI);
  }
  return most;
}

describe('F23 接自己的姿勢', () => {
  const beats: Beat[] = [
    { stay: 1, go: 0.5 },
    { stay: 0.2, go: 0.4 },
    { stay: 0, go: 0.3 },
  ];
  it('時間：接回第一個、倒著播回去、停住', () => {
    expect(beatsLength(beats, 'stop')).toBeCloseTo(2.1);
    expect(beatsLength(beats, 'loop')).toBeCloseTo(2.4);
    expect(beatsLength(beats, 'back')).toBeCloseTo(3.2);
    expect(beatAt(beats, 'loop', 0.5)).toMatchObject({ from: 0, to: 0 });
    expect(beatAt(beats, 'loop', 1.25)).toMatchObject({ from: 0, to: 1, k: 0.5 });
    expect(beatAt(beats, 'loop', 2.25)).toMatchObject({ from: 2, to: 0 });
    expect(beatAt(beats, 'back', 2.2)).toMatchObject({ from: 2, to: 1 });
    expect(beatAt(beats, 'stop', 99)).toEqual({ from: 2, to: 2, k: 0 });
    expect(beatAt([], 'loop', 1)).toEqual({ from: 0, to: 0, k: 0 });
  });
  it('兩個姿勢中間：頭尾就是那兩個，中間一點一點過去，不會繞遠路', () => {
    const [a, b] = [momentOf(person('kick-high')), momentOf(person('jump-joy'))];
    expect(between(a, b, 0)).toBe(a);
    expect(between(a, b, 1)).toBe(b);
    const total = apart(a, b);
    let last = a;
    for (let k = 0.1; k < 1.01; k += 0.1) {
      const now = between(a, b, k);
      expect(apart(last, now)).toBeLessThan(total * 0.1 + 1);
      last = now;
    }
    const half = mixJoints(a.joints, b.joints, 0.5);
    expect(apart(a, { ...a, joints: half })).toBeCloseTo(total / 2, 0);
  });
  it('面向走近的那一邊；手上的東西不一樣時在中間換', () => {
    const a = { ...momentOf(person('kick-high')), turn: 170 };
    const b = { ...a, turn: -170, held: { ...a.held, R: { ...a.held.R, kind: 'sword' as const } } };
    expect(between(a, b, 0.5).turn).toBeCloseTo(180);
    expect(between(a, b, 0.4).held.R.kind).toBe(a.held.R.kind);
    expect(between(a, b, 0.6).held.R.kind).toBe('sword');
  });
});

describe('F22 現成的動作', () => {
  it.each(MOTIONS.map((m) => [m.name, m] as const))(
    '%s：會動、頭尾接得起來、沒有突然跳一下',
    (_, m) => {
      const f = plainFigure('a');
      const at = (p: number) => moving(f, m, p);
      const turning = Math.abs(at(0.5).turn - at(0).turn) > 90;
      /* 鎖骨取整數度，剛好在交界時會差 1 度 */
      expect(apart(at(0), at(0.99999))).toBeLessThan(1.1);
      expect(Math.abs(at(0).lift - at(0.99999).lift)).toBeLessThan(0.1);
      let most = 0;
      let moved = turning;
      const n = 60;
      for (let i = 0; i < n; i++) {
        const [a, b] = [at(i / n), at((i + 1) / n)];
        most = Math.max(most, apart(a, b));
        if (apart(at(0), a) > 0.8 || Math.abs(a.lift - at(0).lift) > 1) moved = true;
        for (const j of JOINTS) expect(a.joints[j].every(Number.isFinite)).toBe(true);
        expect(a.lift).toBeGreaterThanOrEqual(0);
      }
      expect(moved).toBe(true);
      /* 出拳、踢腿最快的一格也不超過 46 度 */
      expect(most).toBeLessThan(46);
    },
  );
  it('加在姿勢上的留著原本的姿勢；整個身體的留著手上的東西', () => {
    const f = person('kick-high');
    f.held.R = { ...f.held.R, kind: 'sword' };
    for (const m of MOTIONS) {
      const now = moving(f, m, 0.3);
      /* 揮劍有自己的刀，其他的留著 */
      expect(now.held.R.kind).toBe(m.id === 'slash' ? 'katana' : 'sword');
      if (m.make.kind === 'over') expect(apart(f, now)).toBeLessThan(40);
    }
  });
  it('幅度大，動得多', () => {
    const f = plainFigure('a');
    const walk = MOTIONS.find((m) => m.id === 'walk')!;
    const reach = (k: number) => apart(moving(f, walk, 0, k), moving(f, walk, 0.5, k));
    expect(reach(1.4)).toBeGreaterThan(reach(0.6) + 5);
  });
});

describe('F22、F23 動畫的設定', () => {
  const doc = (film: Partial<PoseDoc['film']>, ids = ['kick-high']): PoseDoc => ({
    ...normalizePose({}),
    figures: ids.map((id, i) => ({ ...person(id), id: `p${i}`, x: i * 80 })),
    film: { ...initialFilm(), ...film },
  });
  const step = (id: string, pose: string) => ({
    id,
    stay: 0.5,
    go: 0.5,
    figures: [momentOf(person(pose))],
  });
  it('壞掉的設定整理成能用的；編號不重複；太多的丟掉', () => {
    expect(filmOf(null)).toEqual(initialFilm());
    const f = filmOf({
      source: 'x',
      motion: 'nope',
      power: 9999,
      speed: 'a',
      end: 3,
      steps: [
        ...Array.from({ length: 40 }, () => ({ id: 'same', stay: -4, go: 0, figures: [{}] })),
      ],
    });
    expect(f).toMatchObject({
      source: 'ready',
      motion: 'walk',
      power: 160,
      speed: 100,
      end: 'loop',
    });
    expect(f.steps).toHaveLength(MAX_STEPS);
    expect(new Set(f.steps.map((s) => s.id)).size).toBe(MAX_STEPS);
    expect(f.steps[0]).toMatchObject({ stay: 0, go: 0.05 });
    expect(filmOf({ steps: [{ figures: [] }, 5] }).steps).toEqual([]);
    expect(filmOf(JSON.parse(JSON.stringify(f)))).toEqual(f);
  });
  it('只有選到的人動；快慢改長度', () => {
    const d = doc({ motion: 'nod', who: 'p1' }, ['kick-high', 'jump-joy']);
    const { figures } = filmAt(d, 0.4);
    expect(figures[0]).toBe(d.figures[0]);
    expect(figures[1]).not.toEqual(d.figures[1]);
    /* 那個人已經不在了：大家都動 */
    expect(filmAt(doc({ motion: 'nod', who: 'gone' }), 0.4).figures[0]).not.toEqual(d.figures[0]);
    expect(filmTiming({ ...d.film, speed: 200 }).total).toBeCloseTo(filmTiming(d.film).total / 2);
  });
  it('接起來的：停的時候就是那個姿勢；一個不會動；停住的不循環', () => {
    const steps = [step('a', 'kick-high'), step('b', 'jump-joy')];
    const d = doc({ source: 'steps', steps });
    expect(filmTiming(d.film).total).toBeCloseTo(2);
    expect(apart(filmAt(d, 0.2).figures[0]!, steps[0]!.figures[0]!)).toBeLessThan(0.01);
    expect(apart(filmAt(d, 1.2).figures[0]!, steps[1]!.figures[0]!)).toBeLessThan(0.01);
    expect(filmMoves(d.film)).toBe(true);
    expect(filmMoves({ ...d.film, steps: steps.slice(0, 1) })).toBe(false);
    expect(filmLoops({ ...d.film, end: 'stop' })).toBe(false);
    /* 沒有姿勢時停在現在的樣子 */
    expect(filmAt(doc({ source: 'steps' }), 0.3).figures[0]!.joints).toEqual(
      person('kick-high').joints,
    );
  });
  it('轉一圈：家具一起轉，剛好轉完，至少 4 秒', () => {
    const d = doc({ orbit: true, motion: 'walk' }, ['kick-high', 'jump-joy']);
    d.things = [
      {
        id: 'u1',
        kind: 'chair',
        x: 50,
        z: 0,
        turn: 0,
        size: 100,
        tall: 100,
        raise: 0,
        color: '#888888',
      },
    ];
    const { round, rounds, total } = filmTiming(d.film);
    expect(total).toBeCloseTo(round * rounds);
    expect(total).toBeGreaterThanOrEqual(3.9);
    const quarter = filmAt(d, total / 4);
    expect(quarter.things[0]!.x).toBeCloseTo(0);
    expect(Math.abs(quarter.things[0]!.z)).toBeCloseTo(50);
    expect(filmCrowd(d, 8)).toHaveLength(16);
  });
});

/* ---------- 人體 ---------- */

const pose = (h: Human, f: Figure) => {
  const s = standing(f);
  const moves = movesOf(h.bind, s.place, {
    size: f.body.hand / 100,
    bind: h.fingers,
    now: f.hands,
  });
  return h.skins.map((k) => {
    const position = new Float32Array(k.position.length);
    const normal = new Float32Array(k.normal.length);
    moveSkin(k, moves, position, normal);
    return { position, normal, index: k.index };
  });
};
/** 用到的點的範圍 */
function box(parts: { position: Float32Array; index: Uint32Array }[]) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const { position, index } of parts)
    for (const i of index)
      for (let a = 0; a < 3; a++) {
        const v = position[i * 3 + a]!;
        lo[a] = Math.min(lo[a]!, v);
        hi[a] = Math.max(hi[a]!, v);
      }
  return { lo, hi };
}
const rough = (body: Figure['body']): Human => ({
  ...humanOf(STANDARD),
  ...{ skins: buildHuman(body, true) },
});

describe('F21 人體', () => {
  const human = humanOf(STANDARD);
  it('六塊都有；每個點最多跟著四節，加起來是 1；左右一樣', () => {
    expect(human.skins).toHaveLength(PARTS.length);
    for (const s of human.skins)
      for (const i of new Set(s.index)) {
        const w = s.weights.subarray(i * 4, i * 4 + 4);
        expect(w[0]! + w[1]! + w[2]! + w[3]!).toBeCloseTo(1, 3);
      }
    const [l, r] = [box([human.skins[4]!]), box([human.skins[5]!])];
    expect(l.lo[0]).toBeCloseTo(-r.hi[0]!, 3);
    expect(l.hi[1]).toBeCloseTo(r.hi[1]!, 3);
  });
  it('站好時身高對、腳踩在地上', () => {
    const f = { ...plainFigure('a') };
    const { lo, hi } = box(pose(human, f));
    expect(Math.abs(lo[1]!)).toBeLessThan(1.5);
    expect(Math.abs(hi[1]! - f.body.height)).toBeLessThan(4);
  });
  it('每一類各一個姿勢：沒有算壞的點，不會陷進地裡，也不會有一塊飛出去', () => {
    const picked = [...new Map(POSES.map((p) => [p.cat, p])).values()];
    for (const p of picked) {
      const f = { ...castEntry(p)[0]!, lift: 0 };
      const { lo, hi } = box(pose(human, f));
      expect([...lo, ...hi].every(Number.isFinite), p.name).toBe(true);
      expect(lo[1], p.name).toBeGreaterThan(-5);
      const s = standing(f);
      const far = Math.max(
        ...(Object.keys(s.place) as Joint[]).flatMap((j) => [
          Math.abs(s.place[j].p.x),
          Math.abs(s.place[j].p.z),
          s.place[j].p.y,
        ]),
      );
      expect(Math.max(...hi, -lo[0]!, -lo[2]!), p.name).toBeLessThan(far + 40);
    }
  });
  it('握拳時手指收進來', () => {
    const f = plainFigure('a');
    const size = (h: Figure['hands']['L']) => {
      const b = box([pose(human, { ...f, hands: { L: h, R: h } })[4]!]);
      return Math.hypot(...b.hi.map((v, i) => v - b.lo[i]!));
    };
    expect(size(hand('fist'))).toBeLessThan(size(hand('open')) - 3);
  });
  it('肌肉、脂肪、胸部會變大；每一種體型都做得出來', () => {
    const wide = (b: Partial<Figure['body']>) => {
      const s = box([rough({ ...STANDARD, ...b }).skins[0]!]);
      return s.hi[2]! - s.lo[2]!;
    };
    const base = wide({});
    expect(wide({ fat: 150 })).toBeGreaterThan(base + 1);
    expect(wide({ bust: 80 })).toBeGreaterThan(base + 1);
    expect(wide({ muscle: 150 })).toBeGreaterThan(base);
    for (const b of BODIES)
      for (const s of buildHuman(b.body, true)) {
        expect(s.index.length, b.name).toBeGreaterThan(300);
        expect(s.position.every(Number.isFinite), b.name).toBe(true);
      }
  });
});
