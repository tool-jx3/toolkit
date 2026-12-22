/** 三視錯視立體：謎面角度、動作、玩家的 HTML（規格 3.8、3.9、3.11）。 */
import { beforeAll, describe, expect, it } from 'vitest';
import { openSealed } from '../../src/core/interactive/seal';
import { type BuiltSolid, buildAll } from '../../src/tools/three-view/build';
import { findHiddenPose } from '../../src/tools/three-view/hide';
import { type Doc, LIMIT, newDoc, newFace, tidyAnswer } from '../../src/tools/three-view/model';
import { boxExtent, fitView, type MotionStage, poseAt } from '../../src/tools/three-view/motion';
import { unhush } from '../../src/tools/three-view/playerEngine';
import { buildPlayerHtml, hush, sealAnswers } from '../../src/tools/three-view/playerHtml';
import {
  FINISH_SHADE,
  FRAGMENT_SHADER,
  lightVector,
  shadeUniforms,
  VERTEX_SHADER,
} from '../../src/tools/three-view/shade';
import { angleText } from '../../src/tools/three-view/strings';
import { buildSurface, unpackCells } from '../../src/tools/three-view/surface';
import {
  eyeDirection,
  FACE_IDS,
  FACE_POSE,
  normalizePose,
  type Pose,
} from '../../src/tools/three-view/views';
import { LETTER_NAMES, letterMask } from '../helpers/threeViewLetters';

const N = 32;
const masks = { front: letterMask('F', N), side: letterMask('R', N), top: letterMask('G', N) };
const options = { size: N, repair: true, join: true, favour: 'even', base: 'none' } as const;
let solid: BuiltSolid;
beforeAll(() => {
  solid = buildAll({ masks, options, smooth: false });
});

const angleBetween = (a: Pose, b: Pose) => {
  const [p, q] = [eyeDirection(a), eyeDirection(b)];
  const dot = p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  return (Math.acos(Math.min(1, Math.max(-1, dot))) * 180) / Math.PI;
};

describe('謎面角度', () => {
  it('離三個面（含背面）都很遠，而且比正對時不像', () => {
    const { hidden } = solid;
    for (const f of FACE_IDS) {
      const away = angleBetween(hidden, FACE_POSE[f]);
      expect(Math.min(away, 180 - away)).toBeGreaterThan(35);
    }
    expect(hidden.likeness).toBeLessThan(0.7);
    /* 同樣的輸入一定是同一個角度 */
    expect(findHiddenPose(solid.volume, masks)).toEqual(hidden);
  });

  it('一定站在前面這半邊、從平視到上 60°，玩家一開頁不會看到左右相反的字', () => {
    for (let i = 0; i < 10; i++) {
      const pick = (k: number) => letterMask(LETTER_NAMES[(i * k + k) % LETTER_NAMES.length], 24);
      const { hidden } = buildAll({
        masks: { front: pick(1), side: pick(5), top: i % 4 ? pick(7) : null },
        options: { ...options, size: 24, base: i % 2 ? 'round' : 'none' },
        smooth: false,
      });
      expect(Math.abs(hidden.yaw)).toBeLessThanOrEqual(90);
      expect(hidden.pitch).toBeGreaterThanOrEqual(0);
      expect(hidden.pitch).toBeLessThanOrEqual(60);
    }
  });

  it('只用兩面也找得到', () => {
    const two = buildAll({ masks: { ...masks, top: null }, options, smooth: false });
    expect(two.hidden.likeness).toBeLessThan(0.75);
  });
});

describe('動作', () => {
  const stage: MotionStage = {
    riddle: { yaw: -50, pitch: 36 },
    faces: ['front', 'side', 'top'],
    dims: [32, 32, 32],
  };
  const near = (a: Pose, b: Pose) => angleBetween(a, b) < 0.01;
  const samples = 400;
  const visits = (kind: 'spin' | 'sway' | 'tour', hold: boolean, at = stage) =>
    FACE_IDS.map(
      (f) =>
        Array.from({ length: samples }, (_, i) => poseAt({ kind, hold }, i / samples, at)).filter(
          (p) => near(p, FACE_POSE[f]),
        ).length / samples,
    );

  it('頭尾接得起來、角度連續', () => {
    for (const kind of ['spin', 'sway', 'tour'] as const)
      for (const hold of [true, false]) {
        const first = poseAt({ kind, hold }, 0, stage);
        const last = poseAt({ kind, hold }, 0.99999, stage);
        expect(angleBetween(first, last)).toBeLessThan(0.2);
        expect(Math.abs(first.view - last.view)).toBeLessThan(0.1);
        for (let i = 0; i < samples; i++) {
          const a = poseAt({ kind, hold }, i / samples, stage);
          const b = poseAt({ kind, hold }, (i + 1) / samples, stage);
          expect(angleBetween(a, b)).toBeLessThan(6);
        }
      }
  });

  it('一面一面看：從謎面開始，每一面都停得住', () => {
    expect(poseAt({ kind: 'tour', hold: true }, 0, stage)).toMatchObject(stage.riddle);
    for (const share of visits('tour', true)) expect(share).toBeGreaterThan(0.1);
    const two = visits('tour', true, { ...stage, faces: ['front', 'side'] });
    expect(two[0]).toBeGreaterThan(0.1);
    expect(two[2]).toBe(0);
  });

  it('轉一圈：停在正面與側面，看不到上面；不停時剛好 360°', () => {
    const [front, side, top] = visits('spin', true);
    expect(front).toBeGreaterThan(0.1);
    expect(side).toBeGreaterThan(0.1);
    expect(top).toBe(0);
    const go = (t: number) => poseAt({ kind: 'spin', hold: false }, t, stage).yaw;
    expect(go(0.5) - go(0)).toBeCloseTo(180, 9);
  });

  it('搖擺：不會露出答案', () => {
    for (let i = 0; i < samples; i++) {
      const p = poseAt({ kind: 'sway', hold: true }, i / samples, stage);
      for (const f of FACE_IDS) expect(angleBetween(p, FACE_POSE[f])).toBeGreaterThan(20);
    }
  });

  it('每個角度都裝得下', () => {
    const dims = [32, 32, 20];
    expect(boxExtent({ yaw: 90, pitch: 0 }, [10, 20, 30])).toEqual({
      width: expect.closeTo(20, 9),
      height: expect.closeTo(30, 9),
    });
    for (const kind of ['spin', 'sway', 'tour'] as const)
      for (let i = 0; i < 60; i++) {
        const p = poseAt({ kind, hold: true }, i / 60, { ...stage, dims });
        const e = boxExtent(p, dims);
        expect(Math.max(e.width, e.height)).toBeLessThanOrEqual(p.view);
      }
    expect(fitView(FACE_POSE.front, [10, 10, 10], 1)).toBeCloseTo(10, 9);
  });
});

describe('角度與顏色', () => {
  it('角度的說法', () => {
    expect(angleText(0, 0)).toBe('正前方・平視');
    expect(angleText(-50.2, 36)).toBe('左 50°・上 36°');
    expect(angleText(90, -10)).toBe('右 90°・下 10°');
    expect(normalizePose({ yaw: 270, pitch: 100 })).toEqual({ yaw: -90, pitch: 90 });
    expect(normalizePose({ yaw: -180, pitch: 0 }).yaw).toBe(180);
  });

  it('光是單位向量，朝著看的人；單色時三個方向同色', () => {
    for (const v of [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: -0.35, y: -0.5 },
    ]) {
      const l = lightVector(v);
      expect(Math.hypot(...l)).toBeCloseTo(1, 9);
      expect(l[2]).toBeGreaterThan(0);
    }
    const d = newDoc();
    const one = shadeUniforms({ ...d.look, split: false }, 64);
    expect(one.uTop).toEqual(one.uFront);
    for (const name of Object.keys(one))
      expect(`${VERTEX_SHADER}${FRAGMENT_SHADER}`).toContain(` ${name};`);
    expect(Object.keys(FINISH_SHADE)).toHaveLength(6);
  });
});

describe('玩家的 HTML', () => {
  const doc = (part: Partial<Doc['riddle']> = {}): Doc => {
    const d = newDoc({
      faces: {
        front: newFace({ text: 'F', note: '備註甲：不可以外流' }),
        side: newFace({ text: 'R', note: '備註乙：不可以外流' }),
        top: newFace({ text: 'G' }),
      },
      size: N,
    });
    d.riddle = { ...d.riddle, title: '<b>標題</b>', lead: '一句話</script>', ...part };
    return d;
  };

  it('沒有網路也能開：沒有外部資源；備註、答案、答對的文字都沒有原文', async () => {
    const d = doc({ answer: '祕密答案\nABC', reveal: '門打開了' });
    const sealed = await sealAnswers(d);
    expect(sealed).toHaveLength(2);
    const html = buildPlayerHtml({ doc: d, solid, riddle: { yaw: -50, pitch: 36 }, sealed });
    expect(html).not.toMatch(/https?:|src=|<link/);
    for (const secret of ['備註甲', '備註乙', '祕密答案', '門打開了', 'ABC'])
      expect(html).not.toContain(secret);
    expect(html).toContain('&lt;b&gt;標題&lt;/b&gt;');
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    expect(html.length).toBeLessThan(60_000);
    expect(await openSealed(tidyAnswer('ａ b C'), sealed[1])).toBe('門打開了');
    expect(await openSealed('abd', sealed[1])).toBeNull();
  });

  const page = (d: Doc) =>
    buildPlayerHtml({ doc: d, solid, riddle: { yaw: -50, pitch: 36 }, sealed: [] });

  it('顯示目前角度：預設沒有這一行；開了才有', () => {
    const off = page(doc());
    expect(newDoc().riddle.showAngle).toBe(false);
    expect(off).not.toContain('data-part="angle"');
    expect(off).toContain('"showAngle":false');
    const on = page(doc({ showAngle: true }));
    expect(on).toContain('data-part="angle"');
    expect(on).toContain('"showAngle":true');
  });

  it('靠近時吸住：對正的角度不寫明文，程式解得開；關掉時整個不放', () => {
    const html = page(doc());
    expect(newDoc().riddle.snap).toBe(true);
    expect(html).not.toContain('"goals"');
    expect(html).not.toMatch(/"yaw":(0|90)\b/);
    const [, pulls] = html.match(/"pulls":"([^"]*)"/) ?? [];
    expect(pulls).toBeTruthy();
    expect(atob(pulls)).not.toMatch(/90/);
    expect(unhush(pulls)).toEqual([FACE_POSE.front, FACE_POSE.side, FACE_POSE.top]);
    expect(page(doc({ snap: false }))).toContain('"pulls":""');
    expect(unhush('')).toEqual([]);
  });

  it('答案的長度和工具的答案欄一致', async () => {
    const answer = '長'.repeat(LIMIT.answer);
    const d = doc({ answer });
    const html = buildPlayerHtml({
      doc: d,
      solid,
      riddle: { yaw: 45, pitch: 30 },
      sealed: await sealAnswers(d),
    });
    expect(html).toContain(`maxlength="${LIMIT.answer}"`);
  });

  it('沒有答案時沒有輸入欄', () => {
    const html = buildPlayerHtml({
      doc: doc(),
      solid,
      riddle: { yaw: 45, pitch: 30 },
      sealed: [],
    });
    expect(html).not.toContain('data-part="form"');
    expect(html).toContain('"start":{"yaw":45,"pitch":30}');
  });

  it('放進去的函式自給自足：單獨執行的結果和工具裡的相同', async () => {
    const lone = <T>(fn: T): T => new Function(`return (${String(fn)})`)() as T;
    const { volume, surface } = solid;
    const again = lone(buildSurface)(volume.cells, volume.nx, volume.ny, volume.nz, false);
    expect(again.index).toEqual(surface.index);
    expect(again.position).toEqual(surface.position);
    expect(lone(unpackCells)('gQ==', 3, 9)).toHaveLength(3);
    expect(lone(angleText)(10, 0)).toBe('右 10°・平視');
    expect(lone(tidyAnswer)('Ａ')).toBe('a');
    expect(lone(unhush)(hush([{ yaw: 90, pitch: 0 }]))).toEqual([{ yaw: 90, pitch: 0 }]);
    const [one] = await sealAnswers(doc({ answer: '472', reveal: '開了' }));
    expect(await lone(openSealed)('472', one)).toBe('開了');
  });
});
