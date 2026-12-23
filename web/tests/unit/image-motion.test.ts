/** 圖片動態產生器（docs/refactor/specs/image-motion.md）：存檔、時間怎麼分段、動作接不接得起來、現成的組合 */
import { describe, expect, it } from 'vitest';
import * as m from '@/tools/image-motion/model';
import { applyPreset, PRESETS, presetPatch } from '@/tools/image-motion/presets';
import {
  AROUND_IDS,
  addPose,
  EFFECT_IDS,
  EFFECTS,
  ENTRY_IDS,
  type EntryId,
  entryPose,
  IN_IDS,
  isAround,
  isOpenPath,
  MOTION_IDS,
  MOTIONS,
  momentAt,
  OUT_IDS,
  type Pose,
  plan,
  poseAt,
  REST,
} from '@/tools/image-motion/rules';
import { EFFECT_LABEL, IN_LABEL, MOTION_LABEL, OUT_LABEL } from '@/tools/image-motion/strings';

const doc = (o: Partial<m.MotionDoc> = {}): m.MotionDoc => ({ ...m.initialDoc(), ...o });
const again = (v: unknown) => m.normalize(JSON.parse(JSON.stringify(v)));

describe('存檔', () => {
  it('存了再讀回來一模一樣；全部的動作與效果都放上去也一樣', () => {
    expect(again(m.initialDoc())).toEqual(m.initialDoc());
    const full = doc({
      motions: MOTION_IDS.map(m.newMotion),
      effects: EFFECT_IDS.map(m.newEffect),
      image: { id: 'a', name: '劍.png', width: 10, height: 20 },
      back: { id: 'b', name: '背面.png', width: 10, height: 20 },
      text: '獲得道具！\n鑰匙',
    });
    expect(again(full)).toEqual(full);
  });
  it.each([null, 'x', -1, 1e9, Number.NaN, [], {}, [null, 3, 'x', {}, { id: 'no' }]])(
    '壞資料 %j 也整理成可以用的',
    (bad) => {
      const first = m.initialDoc();
      for (const raw of [bad, Object.fromEntries(Object.keys(first).map((k) => [k, bad]))]) {
        const d = m.normalize(raw);
        expect(again(d)).toEqual(d);
        expect(Object.keys(d).sort()).toEqual(Object.keys(first).sort());
      }
    },
  );
  it('同一種動作或效果只留第一個；數值夾在範圍裡；登場不能用只有退場的', () => {
    const d = m.normalize({
      motions: [
        { id: 'updown', amount: 999, times: 0 },
        { id: 'updown', amount: 1, times: 2 },
      ],
      effects: [
        { id: 'glow', strength: -5, times: 99, color: 'red' },
        { id: 'glow', strength: 50 },
      ],
      inKind: 'fall',
      outKind: 'drop',
    });
    expect(d.motions).toEqual([{ id: 'updown', amount: MOTIONS.updown.max, times: 1 }]);
    expect(d.effects).toHaveLength(1);
    expect(d.effects[0]).toMatchObject({ strength: 0, times: m.MAX_EFFECT_TIMES });
    expect(d.effects[0]!.color).toBe(EFFECTS.glow.color);
    expect([d.inKind, d.outKind]).toEqual(['none', 'none']);
  });
});

describe('有哪些', () => {
  it('每一種都有名字，同一格清單裡不重複', () => {
    expect([MOTION_IDS.length, EFFECT_IDS.length]).toEqual([23, 33]);
    expect([IN_IDS.length - 1, OUT_IDS.length - 1]).toEqual([39, 38]);
    expect(PRESETS).toHaveLength(23);
    const lists = [
      MOTION_IDS.map((v) => MOTION_LABEL[v]),
      EFFECT_IDS.map((v) => EFFECT_LABEL[v]),
      IN_IDS.map((v) => IN_LABEL[v]),
      OUT_IDS.map((v) => OUT_LABEL[v]),
      PRESETS.map((v) => v.name),
    ];
    for (const list of lists) {
      expect(list.every(Boolean)).toBe(true);
      expect(new Set(list).size).toBe(list.length);
    }
    expect(EFFECT_IDS.filter(isAround)).toEqual([...AROUND_IDS]);
  });
  it('四欄的格子放得下：動作、效果、登場、退場的名字最多五個字', () => {
    for (const label of [MOTION_LABEL, EFFECT_LABEL, IN_LABEL, OUT_LABEL])
      for (const v of Object.values(label)) expect(v.length, v).toBeLessThanOrEqual(5);
  });
});

describe('時間', () => {
  const t = { inSeconds: 1, main: 2, outSeconds: 0.5, holdIn: 0.3, holdOut: 0.2, gap: 0 };
  it('登場、停、動作、停、退場、空白依序排好', () => {
    const p = plan(doc({ ...t, inKind: 'fade', outKind: 'fade', gap: 0.4 }));
    expect(p).toMatchObject({ hold1: 1, main: 1.3, hold2: 3.3, out: 3.5, gap: 4, seam: 0 });
    expect(p.total).toBeCloseTo(4.4);
  });
  it('什麼時候要把尾巴接回開頭', () => {
    const seam = (o: Partial<m.MotionDoc>, open = false) =>
      plan(doc({ ...t, seamSeconds: 0.4, ...o }), open).seam;
    expect(seam({})).toBe(0);
    expect(seam({ inKind: 'fade', outKind: 'burn' })).toBe(0);
    expect(seam({ inKind: 'fade' })).toBeCloseTo(0.4);
    expect(seam({ outKind: 'fade' })).toBeCloseTo(0.4);
    expect(seam({}, true)).toBeCloseTo(0.4);
    expect(seam({ inKind: 'fade', loop: false })).toBe(0);
    expect(seam({ inKind: 'fade', seam: false })).toBe(0);
  });
  it('只有退場時先完全消失，再另外花時間回到第一格', () => {
    const d = doc({ ...t, outKind: 'burn', seamSeconds: 0.4 });
    const p = plan(d);
    expect(p.total).toBeCloseTo(p.gap + 0.4);
    expect(momentAt(d, p, p.total - p.seam).left).toBe(1);
  });
  it('每一刻的進度', () => {
    const d = doc({ ...t, inKind: 'fade', outKind: 'fade', gap: 0.5 });
    const p = plan(d);
    expect(momentAt(d, p, 0)).toMatchObject({ entered: 0, left: 0, motion: -0.5, blank: false });
    expect(momentAt(d, p, p.hold1)).toMatchObject({ entered: 1, motion: 0, effect: 0 });
    expect(momentAt(d, p, p.main + 1).motion).toBeCloseTo(0.5);
    expect(momentAt(d, p, p.out)).toMatchObject({ motion: 1, effect: 1, left: 0 });
    expect(momentAt(d, p, p.gap)).toMatchObject({ left: 1, blank: true });
  });
});

/** 差一圈的角度、差整數的相位算同一個姿勢 */
const same = (a: Pose, b: Pose) => {
  for (const k of Object.keys(REST) as (keyof Pose)[]) {
    const turn = k === 'rot' || k === 'yaw' || k === 'pitch' ? 360 : k.endsWith('Phase') ? 1 : 0;
    const gap = turn ? ((((a[k] - b[k]) % turn) + turn * 1.5) % turn) - turn / 2 : a[k] - b[k];
    expect(Math.abs(gap), k).toBeLessThan(1e-6);
  }
};
describe('動作', () => {
  it.each(MOTION_IDS)('%s：走完整段回到起點，換次數、反方向、每種快慢都一樣', (id) => {
    for (const times of [1, 2, 7])
      for (const ease of m.EASES)
        for (const reverse of [false, true]) {
          const d = doc({ motions: [{ ...m.newMotion(id), times }], ease, reverse });
          for (const tall of [0.4, 1]) same(poseAt(d, 0, tall), poseAt(d, 1, tall));
        }
  });
  it.each(MOTION_IDS)('%s：中間真的有動，而且沒有算壞', (id) => {
    const d = doc({ motions: [m.newMotion(id)], pathX: 40 });
    const all = Array.from({ length: 41 }, (_, i) => poseAt(d, i / 40, 1));
    for (const p of all) for (const v of Object.values(p)) expect(Number.isFinite(v)).toBe(true);
    expect(new Set(all.map((p) => JSON.stringify(p))).size).toBeGreaterThan(10);
  });
  it('單程的移動停在終點；頭尾接不起來要標出來', () => {
    const d = doc({ motions: [m.newMotion('path')], pathX: 50, pathY: -20, pathBack: false });
    expect(poseAt(d, 1, 1)).toMatchObject({ x: 0.5, y: -0.2 });
    expect(isOpenPath(d)).toBe(true);
    expect(isOpenPath({ ...d, pathBack: true })).toBe(false);
    expect(isOpenPath({ ...d, pathX: 0, pathY: 0 })).toBe(false);
  });
  it('疊在一起：位移與角度相加、倍率相乘', () => {
    const p = addPose(addPose(REST, { x: 1, rot: 10, sx: 2 }), { x: 2, rot: 5, sx: 3, alpha: 0.5 });
    expect(p).toMatchObject({ x: 3, rot: 15, sx: 6, sy: 1, alpha: 0.5 });
  });
});

describe('登場與退場', () => {
  it.each(ENTRY_IDS.filter((v): v is EntryId => v !== 'none'))(
    '%s：到位時剛好是原本的樣子',
    (id) => {
      same({ ...REST, ...entryPose(id, 1, 1, 0.7) }, REST);
      for (let i = 0; i <= 20; i++)
        for (const v of Object.values(entryPose(id, i / 20, i / 20, 0.7)))
          expect(Number.isFinite(v)).toBe(true);
    },
  );
});

describe('現成的組合', () => {
  it.each(PRESETS.map((p) => [p.name, p] as const))('%s：存得起來，不動圖、文字與尺寸', (_, p) => {
    const mine = doc({ source: 'text', text: '我的字', side: 200, fit: 'custom', seed: 9 });
    const d = structuredClone(mine);
    applyPreset(d, p);
    expect(again(d)).toEqual(d);
    expect(d).toMatchObject({ source: 'text', text: '我的字', side: 200, fit: 'custom', seed: 9 });
  });
  it('換組合不會留著上一個的東西；名字不同樣子就不同', () => {
    const d = doc();
    for (const p of PRESETS) applyPreset(d, p);
    const last = doc();
    applyPreset(last, PRESETS.at(-1)!);
    expect(d).toEqual(last);
    expect(new Set(PRESETS.map((p) => JSON.stringify(presetPatch(p)))).size).toBe(PRESETS.length);
  });
});
