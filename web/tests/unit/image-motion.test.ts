/** 圖片動態產生器（docs/refactor/specs/image-motion.md）：存檔、時間怎麼分段、動作接不接得起來、現成的組合 */
import { describe, expect, it } from 'vitest';
import { mineFile, readMine, removeMine, saveMine, useMine } from '@/tools/image-motion/mine';
import * as m from '@/tools/image-motion/model';
import { applyPart, cleanPart, PRESETS, partOf, partPatch } from '@/tools/image-motion/presets';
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
  type Phase,
  type Pose,
  pathPoints,
  phaseWeight,
  plan,
  poseAt,
  REST,
} from '@/tools/image-motion/rules';
import { EFFECT_LABEL, IN_LABEL, MOTION_LABEL, OUT_LABEL } from '@/tools/image-motion/strings';
import { shrinkTries } from '@/ui/PictureMotion';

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
      backdrop: 'image',
      backdropImage: { id: 'c', name: '背景.jpg', width: 30, height: 20 },
      pathBends: [
        [10, -40],
        [-30, 20],
      ],
      inColor: '#112233',
      outMotif: 'star',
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

describe('以前的存檔', () => {
  it('「走過去再走回來」的開關換成走法；沒有的欄位維持原本的樣子', () => {
    expect(m.normalize({ pathBack: false }).pathWay).toBe('once');
    expect(m.normalize({ pathBack: true }).pathWay).toBe('back');
    const old = m.normalize({ effects: [{ id: 'glow', strength: 40 }] });
    expect(old.effects[0]!.phases).toEqual(['in', 'main', 'out']);
    expect(old).toMatchObject({ backdrop: 'none', pivot: 'center', inMoves: true, inColor: '' });
  });
});

describe('有哪些', () => {
  it('每一種都有名字，同一格清單裡不重複', () => {
    expect([MOTION_IDS.length, EFFECT_IDS.length]).toEqual([25, 49]);
    expect([IN_IDS.length - 1, OUT_IDS.length - 1]).toEqual([55, 54]);
    expect(PRESETS).toHaveLength(34);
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
    const d = doc({ motions: [m.newMotion('path')], pathX: 50, pathY: -20, pathWay: 'once' });
    expect(poseAt(d, 1, 1)).toMatchObject({ x: 0.5, y: -0.2 });
    expect(isOpenPath(d)).toBe(true);
    expect(isOpenPath({ ...d, pathWay: 'back' })).toBe(false);
    expect(isOpenPath({ ...d, pathX: 0, pathY: 0 })).toBe(false);
  });
  it('疊在一起：位移與角度相加、倍率相乘', () => {
    const p = addPose(addPose(REST, { x: 1, rot: 10, sx: 2 }), { x: 2, rot: 5, sx: 3, alpha: 0.5 });
    expect(p).toMatchObject({ x: 3, rot: 15, sx: 6, sy: 1, alpha: 0.5 });
  });
});

describe('自訂移動的路線', () => {
  const walk = (o: Partial<m.MotionDoc>) =>
    doc({ motions: [m.newMotion('path')], pathX: 100, pathY: 0, ...o });
  const at = (d: m.MotionDoc, p: number) => poseAt(d, p, 1);
  it('照長度走，每個轉折點都會經過；圓滑的也是', () => {
    const d = walk({ pathWay: 'once', pathCurve: false, pathBends: [[0, 100]] });
    /* 100＋141：走了 100 時在轉折點 */
    expect(at(d, 1 / (1 + Math.SQRT2))).toMatchObject({
      x: expect.closeTo(0),
      y: expect.closeTo(1),
    });
    const near = pathPoints({ ...d, pathCurve: true });
    expect(near.some(([x, y]) => Math.hypot(x, y - 1) < 1e-9)).toBe(true);
    expect(near.at(-1)).toEqual([1, 0]);
  });
  it('繞一圈回到起點；來回在中間到終點', () => {
    const round = walk({ pathWay: 'round', pathBends: [[50, 80]] });
    same(at(round, 0), at(round, 1));
    expect(at(walk({}), 0.5)).toMatchObject({ x: expect.closeTo(1), y: 0 });
  });
  it('朝前進的方向轉；往左走時翻面', () => {
    expect(at(walk({ pathFace: 'turn', pathX: 0, pathY: 50, pathWay: 'once' }), 0.5).rot).toBe(90);
    const flip = walk({ pathFace: 'flip' });
    expect([at(flip, 0.25).sx, at(flip, 0.75).sx]).toEqual([1, -1]);
  });
});

describe('轉動的中心', () => {
  it.each(['spin', 'turnback', 'sway'] as const)('%s：以上面為準時，上面那一點不動', (id) => {
    const d = doc({ motions: [m.newMotion(id)], pivot: 'top' });
    for (const p of [0.1, 0.3, 0.7]) {
      const v = poseAt(d, p, 0.8);
      const a = (v.rot * Math.PI) / 180;
      expect(v.x + 0.4 * Math.sin(a)).toBeCloseTo(0);
      expect(v.y - 0.4 * Math.cos(a)).toBeCloseTo(-0.4);
    }
  });
});

describe('效果用在哪一段', () => {
  it('只選動作時，登場與退場裡沒有；全選時一直都在', () => {
    const d = doc({ inKind: 'fade', inSeconds: 1, outKind: 'fade', outSeconds: 1, main: 2 });
    const p = plan(d);
    const at = (on: Phase[], t: number) => phaseWeight(on, p, t);
    expect([at(['main'], 0.2), at(['main'], 2), at(['main'], 3.8)]).toEqual([0, 1, 0]);
    expect(at(['in'], 0.2)).toBe(1);
    expect(at(['in'], 2)).toBe(0);
    for (const t of [0, 0.99, 1, 2, 3.01, 4]) expect(at(['in', 'main', 'out'], t)).toBe(1);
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
    applyPart(d, p.part);
    expect(again(d)).toEqual(d);
    expect(d).toMatchObject({ source: 'text', text: '我的字', side: 200, fit: 'custom', seed: 9 });
  });
  it('換組合不會留著上一個的東西；名字不同樣子就不同', () => {
    const d = doc();
    for (const p of PRESETS) applyPart(d, p.part);
    const last = doc();
    applyPart(last, PRESETS.at(-1)!.part);
    expect(d).toEqual(last);
    expect(new Set(PRESETS.map((p) => JSON.stringify(partPatch(p.part)))).size).toBe(
      PRESETS.length,
    );
  });
});

describe('我的組合', () => {
  it('只存組合管的設定；存成檔案再讀回來一樣，名稱重複加編號', () => {
    const d = doc({ side: 200, text: '字', pathBends: [[3, 4]], ease: 'slam' });
    expect(cleanPart(JSON.parse(JSON.stringify(partOf(d))))).toEqual(partOf(d));
    expect(saveMine(d, '漂浮')).toBe(true);
    const [first] = useMine.getState().data.items;
    expect(first!.part).not.toHaveProperty('text');
    expect(readMine(mineFile([first!]))).toEqual({ added: 1, dropped: 0 });
    const list = useMine.getState().data.items;
    expect(list.map((v) => v.name)).toEqual(['漂浮', '漂浮（2）']);
    expect(list[1]!.part).toEqual(first!.part);
    for (const v of list) removeMine(v.id);
  });
  it('不是組合檔就不收；滿了就不再加', () => {
    for (const bad of ['', '{', '{}', '[]', '{"format":"x","sets":[{}]}'])
      expect(readMine(bad)).toBe(null);
    for (let i = 0; i < 29; i++) saveMine(doc(), 'x');
    const file = mineFile(useMine.getState().data.items.slice(0, 3));
    expect(readMine(file)).toEqual({ added: 1, dropped: 2 });
    expect(saveMine(doc(), 'x')).toBe(false);
    for (const v of useMine.getState().data.items) removeMine(v.id);
  });
});

describe('檔案上限', () => {
  it('先減色、再減格數、最後才縮小；第一個就是原本的設定', () => {
    const list = shrinkTries({ format: 'apng', fps: 24, scale: 1, colors: 128 }, 0.8);
    expect(list[0]).toMatchObject({ scale: 1, fps: 24, colors: 128 });
    expect(list[1]).toMatchObject({ scale: 1, fps: 24, colors: 64 });
    const work = list.map((v) => v.scale ** 2 * v.fps);
    expect(list.findIndex((v) => v.fps < 24)).toBeLessThan(list.findIndex((v) => v.scale < 1));
    expect(work.at(-1)).toBeLessThan(work[0]! / 20);
  });
});
