/** 影片動作捕捉（規格 docs/refactor/specs/motion-capture.md）：把現成的動作「拍」成關節點再還原，動作檔讀回來比對 */

import {
  createVRMAnimationClip,
  type VRMAnimation,
  VRMAnimationLoaderPlugin,
} from '@pixiv/three-vrm-animation';
import { AnimationMixer, Quaternion, Vector3 } from 'three';
import { BVHLoader } from 'three/examples/jsm/loaders/BVHLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { assetFileInfo } from '@/core/assets';
import { standing } from '@/core/doll/figures';
import { JOINTS } from '@/core/doll/skeleton';
import { toBvh } from '@/tools/motion-capture/bvh';
import {
  autoBlink,
  BONES,
  facePose,
  humanPose,
  STANDARD_REST,
} from '@/tools/motion-capture/humanoid';
import { figureAt, initialDoc, normalizeDoc } from '@/tools/motion-capture/model';
import {
  type Clip,
  cutClip,
  JOINT_COUNT,
  lengthOf,
  mirrorClip,
  momentAt,
  type SolveOptions,
  solve,
} from '@/tools/motion-capture/motion';
import { around, boundsOf } from '@/tools/motion-capture/region';
import { SAMPLE_IDS, sampleClip } from '@/tools/motion-capture/samples';
import { FACE_KEYS, type Take, takeFromText, takeToText } from '@/tools/motion-capture/take';
import { momentOf, playLength, trimmed } from '@/tools/motion-capture/useMotion';
import { aboutVrm, NotVrmError, readVrm } from '@/tools/motion-capture/vrm';
import { toVrma } from '@/tools/motion-capture/vrma';
import { filmClip } from '../helpers/motionTake';
import { tinyVrm } from '../helpers/tinyVrm';

const DEG = 180 / Math.PI;
const PLAIN: SolveOptions = { smooth: 0, pitch: 0, lock: true, jump: true, fingers: true };
const doc = initialDoc();
const place = (c: Clip, n: number) => standing(figureAt(doc, momentAt(c, n, false))).place;
/** 每一格、每一節的方向差幾度（取第 90 百分位） */
function gap(a: Clip, b: Clip, shift = 0): number {
  const links = [
    ['armL', 'foreL'],
    ['foreL', 'handL'],
    ['armR', 'foreR'],
    ['foreR', 'handR'],
    ['thighL', 'shinL'],
    ['shinL', 'footL'],
    ['thighR', 'shinR'],
    ['shinR', 'footR'],
  ] as const;
  const all: number[] = [];
  for (let n = 2; n < Math.min(a.count, b.count) - 2; n += 3) {
    const u = place(a, n + shift);
    const v = place(b, n);
    for (const [x, y] of links)
      all.push(u[y].p.clone().sub(u[x].p).angleTo(v[y].p.clone().sub(v[x].p)) * DEG);
  }
  return all.sort((x, y) => x - y)[Math.floor(all.length * 0.9)]!;
}

describe('附的動作', () => {
  it.each(SAMPLE_IDS)('%s：頭尾接得起來，腳不會穿過地板', (id) => {
    const c = sampleClip(id);
    expect(c.count).toBeGreaterThan(c.fps * 0.8);
    const jump = (n: number, m: number) => {
      const a = momentAt(c, n, true);
      const b = momentAt(c, m, true);
      return Math.max(...a.turns.map((q, i) => q.angleTo(b.turns[i]!) * DEG));
    };
    const usual = Math.max(...Array.from({ length: c.count - 1 }, (_, n) => jump(n, n + 1)));
    expect(jump(c.count - 1, 0)).toBeLessThan(usual * 1.2 + 1);
    for (let n = 0; n < c.count; n += 5) {
      const m = momentAt(c, n, true);
      expect(m.root[2]).toBeGreaterThanOrEqual(-0.01);
      expect(m.turns.every((q) => Math.abs(q.length() - 1) < 1e-3)).toBe(true);
    }
  });
  it('跳起來有離地，走路沒有', () => {
    const top = (id: 'jump' | 'walk') => {
      const c = sampleClip(id);
      return Math.max(...Array.from({ length: c.count }, (_, n) => momentAt(c, n, false).root[2]));
    };
    expect(top('jump')).toBeGreaterThan(20);
    expect(top('walk')).toBeLessThan(6);
  });
});

describe('從關節點整理成動作', () => {
  it.each(['walk', 'wave', 'dance', 'bow'] as const)('%s 拍成影片再還原，手腳方向差不多', (id) => {
    const c = sampleClip(id);
    expect(gap(c, solve(filmClip(c), PLAIN)!)).toBeLessThan(12);
  });
  it('跳起來的高度還原得出來；關掉就一直踩在地上', () => {
    const c = sampleClip('jump');
    const take = filmClip(c);
    const top = (o: SolveOptions) => {
      const s = solve(take, o)!;
      return Math.max(...Array.from({ length: s.count }, (_, n) => momentAt(s, n, false).root[2]));
    };
    const real = Math.max(
      ...Array.from({ length: c.count }, (_, n) => momentAt(c, n, false).root[2]),
    );
    const got = top(PLAIN);
    expect(got).toBeGreaterThan(real * 0.6);
    expect(got).toBeLessThan(real * 1.4);
    expect(top({ ...PLAIN, jump: false })).toBeLessThan(0.01);
  });
  it('中間幾格沒找到人用前後的補；整段都沒有人回傳 null', () => {
    const c = sampleClip('wave');
    const take = filmClip(c);
    const holes: Take = {
      ...take,
      frames: take.frames.map((f, n) => (n > 10 && n < 14 ? null : f)),
    };
    const s = solve(holes, PLAIN)!;
    expect(s.count).toBe(c.count);
    expect(gap(c, s)).toBeLessThan(14);
    expect(solve({ ...take, frames: take.frames.map(() => null) }, PLAIN)).toBeNull();
  });
  it('抖動的關節點整理後變順', () => {
    const c = sampleClip('idle');
    const take = filmClip(c);
    let seed = 7;
    const noise = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed / 2147483647 - 0.5) * 0.05;
    };
    for (const f of take.frames)
      for (const p of f!.world) {
        p.x += noise();
        p.y += noise();
        p.z += noise();
      }
    const shake = (o: SolveOptions) => {
      const s = solve(take, o)!;
      let sum = 0;
      for (let n = 1; n < s.count; n++)
        sum += place(s, n).handL.p.distanceTo(place(s, n - 1).handL.p);
      return sum / s.count;
    };
    expect(shake({ ...PLAIN, smooth: 60 })).toBeLessThan(shake(PLAIN) * 0.5);
  });
  it('看不到腳的鏡頭，腿站直', () => {
    const c = sampleClip('walk');
    const take = filmClip(c);
    for (const f of take.frames) for (let i = 25; i < 33; i++) f!.image[i]!.v = 0.05;
    const s = solve(take, PLAIN)!;
    const p = place(s, 12);
    for (const side of ['L', 'R'] as const) {
      const up = p[`shin${side}`].p.clone().sub(p[`thigh${side}`].p);
      const low = p[`foot${side}`].p.clone().sub(p[`shin${side}`].p);
      expect(up.angleTo(low) * DEG).toBeLessThan(12);
    }
  });
});

describe('存檔', () => {
  it('抓好的動作存成文字再讀回來一樣', () => {
    const take = filmClip(sampleClip('cast'));
    take.frames[3] = null;
    take.frames[4]!.cut = true;
    take.frames[5]!.face = { values: FACE_KEYS.map((_, i) => i / 10), turn: [0, 0.6, 0, 0.8] };
    const back = takeFromText(takeToText(take));
    expect(back.fps).toBe(take.fps);
    expect(back.frames).toHaveLength(take.frames.length);
    expect(back.frames[3]).toBeNull();
    expect(back.frames[4]!.cut).toBe(true);
    expect(back.frames[5]!.face!.values[7]).toBeCloseTo(0.7, 3);
    expect(back.frames[5]!.face!.turn[1]).toBeCloseTo(0.6, 3);
    expect(back.frames[9]!.image[15]!.x).toBeCloseTo(take.frames[9]!.image[15]!.x, 3);
    expect(back.frames[9]!.world[15]!.z).toBeCloseTo(take.frames[9]!.world[15]!.z, 3);
    expect(back.frames[9]!.bend.L!.index).toBeCloseTo(take.frames[9]!.bend.L!.index, 1);
    expect(back.frames[9]!.bend.R!.thumb).toBeCloseTo(take.frames[9]!.bend.R!.thumb, 1);
    expect(gap(solve(take, PLAIN)!, solve(back, PLAIN)!)).toBeLessThan(1);
  });
  it('壞掉的檔案丟錯，不會讀成怪東西', () => {
    expect(() => takeFromText('{"a":1}')).toThrow();
    expect(() => takeFromText('不是 JSON')).toThrow();
    const t = takeToText(filmClip(sampleClip('bow')));
    expect(() => takeFromText(t.replace(/"([A-Za-z0-9+/]{200})[^"]*"/, '"$1"'))).toThrow();
  });
  it('設定壞掉時用預設值', () => {
    const d = normalizeDoc({
      sample: '沒有',
      speed: 9999,
      aspect: 3,
      actor: 'vrm',
      take: { id: 5 },
    });
    expect(d).toMatchObject({
      sample: 'walk',
      speed: 300,
      aspect: '3:4',
      actor: 'doll',
      take: null,
    });
    expect(normalizeDoc(null)).toEqual(initialDoc());
    expect(normalizeDoc({ start: 3, end: 2 }).end).toBe(0);
  });
  it('VRM 檔存進資產庫時認得是模型', () => {
    expect(assetFileInfo(tinyVrm())).toMatchObject({ ext: 'glb' });
  });
});

describe('剪接', () => {
  it('頭尾接起來：總長變短，接縫沒有跳', () => {
    const c = sampleClip('dance');
    const o = { from: 5, to: 45, blend: 10, mirror: false, stay: true };
    const cut = cutClip(c, o);
    expect(cut.count).toBe(30);
    const a = momentAt(cut, cut.count - 1, true);
    const b = momentAt(cut, 0, true);
    const hard = cutClip(c, { ...o, blend: 0 });
    const seam = (x: typeof a, y: typeof a) =>
      Math.max(...x.turns.map((q, i) => q.angleTo(y.turns[i]!) * DEG));
    expect(seam(a, b)).toBeLessThan(
      Math.max(8, seam(momentAt(hard, hard.count - 1, true), momentAt(hard, 0, true))),
    );
    expect(cutClip(c, { ...o, blend: 0 }).count).toBe(40);
  });
  it('左右相反兩次回到原來', () => {
    const c = sampleClip('wave');
    const once = mirrorClip(c);
    expect(gap(c, once)).toBeGreaterThan(30);
    expect(gap(c, mirrorClip(once))).toBeLessThan(0.01);
  });
  it('速度與剪頭尾', () => {
    const c = sampleClip('walk');
    const d = { ...initialDoc(), speed: 200, loop: false, start: 0.2, end: 0.8 };
    const t = trimmed(c, d);
    expect(lengthOf(t)).toBeCloseTo(0.6, 1);
    expect(playLength(t, d)).toBeCloseTo(0.3, 1);
    const at = momentOf(t, d, 0.1);
    expect(at.turns[0]!.angleTo(momentAt(c, 0.4 * c.fps, false).turns[0]!) * DEG).toBeLessThan(4);
  });
});

describe('套到 VRM', () => {
  it('讀得到自己做的最小 VRM，列出作者的條件', async () => {
    const who = await readVrm(tinyVrm().slice().buffer as ArrayBuffer);
    expect(aboutVrm(who)).toEqual({
      name: '方塊人',
      author: '測試',
      notes: ['不能商用', '不能用在過度暴力的場面', '要寫出作者的名字', '不能把模型檔給別人'],
    });
    const { turns, hips } = humanPose(momentAt(sampleClip('walk'), 8, true), who.rest);
    expect(turns.has('leftUpperArm')).toBe(true);
    /* 沒有的骨頭不會出現 */
    expect(turns.has('leftToes')).toBe(false);
    expect(hips.y).toBeGreaterThan(0.6);
    expect(hips.y).toBeLessThan(1);
  });
  it('不是 VRM 的檔案說得出來', async () => {
    await expect(readVrm(new TextEncoder().encode('hello').buffer as ArrayBuffer)).rejects.toThrow(
      NotVrmError,
    );
  });
  it('標準身材擺出來的手腳方向和人偶一樣', () => {
    const c = sampleClip('cast');
    for (const n of [0, 12, 24]) {
      const m = momentAt(c, n, true);
      const doll = standing(figureAt(doc, m)).place;
      const { turns } = humanPose(m, STANDARD_REST);
      const world = new Map<string, Quaternion>();
      const chain = [
        'hips',
        'spine',
        'chest',
        'upperChest',
        'leftShoulder',
        'leftUpperArm',
        'leftLowerArm',
      ];
      let q = new Quaternion();
      for (const b of chain) {
        const t = turns.get(b);
        if (t) q = q.clone().multiply(t);
        world.set(b, q);
      }
      const arm = new Vector3(1, 0, 0).applyQuaternion(world.get('leftLowerArm')!);
      const want = doll.handL.p.clone().sub(doll.foreL.p).normalize();
      expect(arm.angleTo(want) * DEG).toBeLessThan(3);
    }
  });
  it('表情：左右眨眼分開，沒有臉就沒有；自動眨眼會張開也會閉上', () => {
    const v = FACE_KEYS.map((k) => (k === 'blinkL' ? 1 : 0));
    const f = facePose(v, 1)!;
    expect(f.weights.blinkLeft).toBeGreaterThan(0.8);
    expect(f.weights.blinkRight).toBeLessThan(0.1);
    expect(facePose(null, 1)).toBeNull();
    const shut = Array.from({ length: 200 }, (_, i) => autoBlink(i / 25, 0));
    expect(Math.max(...shut)).toBeGreaterThan(0.9);
    expect(shut.filter((x) => x === 0).length).toBeGreaterThan(150);
  });
});

describe('動作檔', () => {
  const clip = sampleClip('dance');
  /** 第 n 格每根骨頭的世界方向與骨盆位置 */
  const expected = (t: number) => humanPose(momentAt(clip, t * clip.fps, true), STANDARD_REST);

  it('BVH 用 three 的讀檔器讀回來，角度與位置一樣', () => {
    const text = toBvh(clip, STANDARD_REST, { fps: 30, loop: true });
    const { skeleton, clip: read } = new BVHLoader().parse(text);
    expect(read.duration).toBeCloseTo(lengthOf(clip) - 1 / 30, 1);
    const root = skeleton.bones[0]!;
    const mixer = new AnimationMixer(root);
    mixer.clipAction(read).play();
    for (const t of [0, 0.5, 1]) {
      mixer.setTime(t);
      root.updateMatrixWorld(true);
      const want = expected(t);
      for (const bone of ['hips', 'leftUpperArm', 'leftLowerArm', 'rightUpperLeg', 'head']) {
        const b = skeleton.bones.find((x) => x.name === bone[0]!.toUpperCase() + bone.slice(1))!;
        expect(b.quaternion.angleTo(want.turns.get(bone)!) * DEG).toBeLessThan(0.5);
      }
      expect(root.position.y).toBeCloseTo(want.hips.y * 100, 0);
    }
  });
  it('VRMA 用官方的讀檔器讀回來，套到 VRM 上一樣；表情也在', async () => {
    const face = new Float32Array(clip.count * FACE_KEYS.length);
    for (let n = 0; n < clip.count; n++) face[n * FACE_KEYS.length + 2] = 1;
    const bytes = toVrma({ ...clip, face }, STANDARD_REST, { fps: 30, loop: true });
    const loader = new GLTFLoader();
    loader.register((p) => new VRMAnimationLoaderPlugin(p));
    const gltf = await loader.parseAsync(bytes.slice().buffer as ArrayBuffer, '');
    const anim = (gltf.userData.vrmAnimations as VRMAnimation[])[0]!;
    expect(anim.duration).toBeCloseTo(lengthOf(clip) - 1 / 30, 1);
    expect(anim.expressionTracks.preset.get('aa')!.values[0]).toBeGreaterThan(0.5);
    const { vrm } = await readVrm(tinyVrm().slice().buffer as ArrayBuffer);
    const mixer = new AnimationMixer(vrm.scene);
    mixer.clipAction(createVRMAnimationClip(anim, vrm)).play();
    for (const t of [0, 0.5, 1]) {
      mixer.setTime(t);
      const want = expected(t);
      for (const bone of ['leftLowerArm', 'rightUpperLeg', 'rightLowerLeg'] as const)
        expect(
          vrm.humanoid.getNormalizedBoneNode(bone)!.quaternion.angleTo(want.turns.get(bone)!) * DEG,
        ).toBeLessThan(0.5);
    }
  });
  it('速度放慢，格數變多', () => {
    const frames = (speed: number) =>
      Number(/Frames: (\d+)/.exec(toBvh(clip, STANDARD_REST, { speed }))![1]);
    expect(frames(0.5)).toBe(frames(1) * 2);
  });
});

describe('找人的範圍', () => {
  it('留一點邊、不超出畫面', () => {
    const f = filmClip(sampleClip('idle')).frames[0]!;
    const b = boundsOf(f);
    const r = around(b, 0.75);
    expect(r.w).toBeGreaterThan(b.w);
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.x + r.w).toBeLessThanOrEqual(1.0001);
    expect(r.y + r.h).toBeLessThanOrEqual(1.0001);
  });
});

it('骨頭與關節的數目沒有變', () => {
  expect(JOINT_COUNT).toBe(JOINTS.length);
  expect(BONES[0]).toBe('hips');
});
