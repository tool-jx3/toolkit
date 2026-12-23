/** 人物姿勢參考（pose-doll）的計算：骨架、姿勢庫、拖曳、OpenPose、提示詞、匯出尺寸。規格第 6 節。 */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { ANGLES, angleOf, nearAngle, wrap } from '@/tools/pose-doll/angles';
import { BODIES, bodyId } from '@/tools/pose-doll/bodies';
import {
  bondFrom,
  copySide,
  drag,
  follow,
  grab,
  HANDLES,
  type Handle,
  handlePoint,
  mirrored,
} from '@/tools/pose-doll/edit';
import { MAX_SIDE, sheetSize } from '@/tools/pose-doll/exporting';
import { standing } from '@/tools/pose-doll/figures';
import { bodyPieces, handPieces } from '@/tools/pose-doll/flesh';
import { HAND_SHAPES, hand, shapeOf } from '@/tools/pose-doll/hands';
import { CATEGORIES, castEntry, POSES, poseOf, thingsOf } from '@/tools/pose-doll/library';
import {
  ASPECTS,
  type Figure,
  frameSize,
  initialDoc,
  MAX_FIGURES,
  MAX_THINGS,
  normalizeDoc,
  plainFigure,
  START_POSE,
} from '@/tools/pose-doll/model';
import { KEYPOINTS, LIMBS, poseJson, skeletonOf } from '@/tools/pose-doll/openpose';
import { heightWords, type PromptInput, promptOf, sideWords } from '@/tools/pose-doll/prompt';
import { HELD, heldParts, SCENERY, sceneryParts } from '@/tools/pose-doll/props';
import {
  fromQuat,
  JOINTS,
  lowest,
  metricsOf,
  SIDES,
  STANDARD,
  toQuat,
  type V3,
} from '@/tools/pose-doll/skeleton';
import { solvePose } from '@/tools/pose-doll/solve';
import { eyeOf, fitLook } from '@/tools/pose-doll/stage';
import { AXES, HELD_GROUP, JOINT_GROUP, limbLabel } from '@/tools/pose-doll/strings';

const one = (id: string): Figure => castEntry(poseOf(id)!)[0]!;
const world = (f: Figure, h: Handle) =>
  handlePoint(h, standing(f).place, f.body.head / 100).applyMatrix4(standing(f).matrix);
const finite = (v: unknown): boolean =>
  typeof v === 'number'
    ? Number.isFinite(v)
    : v && typeof v === 'object'
      ? Object.values(v).every(finite)
      : true;

describe('骨架', () => {
  it('角度換成旋轉再換回來是一樣的，左右互為鏡像', () => {
    for (const j of JOINTS) {
      const v: V3 = [23, -31, 17];
      const back = fromQuat(j, toQuat(j, v));
      back.forEach((n, i) => {
        expect(n, `${j} ${i}`).toBeCloseTo(v[i]!, 0);
      });
    }
    const l = toQuat('armL', [10, 20, 30]);
    const r = toQuat('armR', [10, 20, 30]);
    expect([r.x, -r.y, -r.z, r.w].map((n) => n.toFixed(6))).toEqual(
      [l.x, l.y, l.z, l.w].map((n) => n.toFixed(6)),
    );
  });
  it('立正時的高度就是設定的身高，腳底在地面', () => {
    for (const b of BODIES) {
      const f = { ...plainFigure('f'), body: { ...b.body } };
      const s = standing(f);
      const top = Math.max(...s.spheres.map((v) => v.p.y + v.r)) * s.m.scale;
      expect(Math.abs(top - b.body.height), b.id).toBeLessThan(b.body.height * 0.04);
      expect(lowest(s.spheres)).toBeCloseTo(0, 5);
      expect(bodyId(f.body)).toBe(b.id);
    }
    expect(bodyId({ ...STANDARD, waist: 101 })).toBeNull();
  });
  it('寫好的手腳位置真的搆得到', () => {
    const m = metricsOf(STANDARD);
    const { joints, hip } = solvePose({
      legs: { at: [12, 0, 6] },
      L: { at: [20, 130, 40], dir: [0, 0, 1], palm: [0, -1, 0] },
      R: { at: [-14, 150, 34], dir: [0, 1, 0], palm: [0, 0, 1] },
    });
    const f: Figure = { ...plainFigure('f'), joints, hip };
    const { place } = standing(f);
    const palm = (s: 'L' | 'R') =>
      new Vector3(0, -7, 0).applyQuaternion(place[`hand${s}`].q).add(place[`hand${s}`].p);
    expect(palm('L').distanceTo(new Vector3(20, 130, 40))).toBeLessThan(1.5);
    expect(palm('R').distanceTo(new Vector3(-14, 150, 34))).toBeLessThan(1.5);
    expect(place.footL.p.x).toBeCloseTo(12, 0);
    expect(place.footR.p.x).toBeCloseTo(-12, 0);
    expect(m.scale).toBeGreaterThan(0.9);
  });
  it('人偶、23 種手、每一種東西都做得出形狀', () => {
    const m = metricsOf(STANDARD);
    const good = (
      g: { attributes: Record<string, { array: ArrayLike<number> }> },
      name: string,
    ) => {
      const a = Array.from(g.attributes.position!.array);
      expect(a.length, name).toBeGreaterThan(20);
      expect(a.every(Number.isFinite), name).toBe(true);
    };
    for (const p of bodyPieces(STANDARD, m)) good(p.geometry, p.part);
    expect(HAND_SHAPES).toHaveLength(23);
    for (const s of HAND_SHAPES) {
      for (const side of SIDES)
        for (const p of handPieces(hand(s), side, 1)) good(p.geometry, `${s} ${p.part}`);
      expect(shapeOf(hand(s))).toBe(s);
    }
    for (const k of HELD)
      for (const out of [1, -1] as const)
        for (const p of heldParts(k, out, 0.5)) good(p.geometry, k);
    for (const k of SCENERY) for (const p of sceneryParts(k)) good(p.geometry, k);
  });
});

describe('姿勢庫', () => {
  it('編號與名稱不重複，每一類都有', () => {
    expect(POSES.length).toBeGreaterThanOrEqual(240);
    expect(new Set(POSES.map((p) => p.id)).size).toBe(POSES.length);
    expect(new Set(POSES.map((p) => p.name)).size).toBe(POSES.length);
    for (const c of CATEGORIES)
      expect(POSES.filter((p) => p.cat === c).length, c).toBeGreaterThanOrEqual(6);
  });
  it('每一個都算得出角度、站在地上，存檔再讀回來一樣', () => {
    for (const e of POSES) {
      const figures = castEntry(e);
      const things = thingsOf(e);
      expect(figures.length, e.id).toBeLessThanOrEqual(MAX_FIGURES);
      expect(things.length, e.id).toBeLessThanOrEqual(MAX_THINGS);
      expect(finite(figures), e.id).toBe(true);
      expect(e.en, e.id).toMatch(/^[\x20-\x7e]+$/);
      for (const f of figures)
        expect(Math.abs(lowest(standing(f).spheres) - f.lift), e.id).toBeLessThan(0.5);
      const back = normalizeDoc(JSON.parse(JSON.stringify({ ...initialDoc(), figures, things })));
      expect(back.figures, e.id).toEqual(figures);
      expect(back.things.map((t) => t.kind)).toEqual(things.map((t) => t.kind));
    }
  });
  it('一打開的姿勢就是姿勢庫裡的那一個', () => {
    const { figures } = initialDoc();
    const same = one(START_POSE);
    expect(figures[0]!.joints).toEqual(same.joints);
    expect(figures[0]!.hip).toEqual(same.hip);
  });
  it('換姿勢時身材和顏色留著', () => {
    const old = { ...plainFigure('me', '#123456'), body: { ...BODIES[6].body } };
    const [f] = castEntry(poseOf('hips')!, [old]);
    expect(f).toMatchObject({ id: 'me', color: '#123456', body: BODIES[6].body, pose: 'hips' });
  });
});

describe('拖圓點', () => {
  const pin = { feet: true, hands: false };
  it('每一個圓點都會動，拖手和腳會到指定的地方', () => {
    const f = one('natural');
    for (const h of HANDLES) {
      const from = world(f, h);
      const to = from.clone().add(new Vector3(4, 6, 5));
      const next = drag(f, grab(f, h, pin), to);
      expect(finite(next.joints), h).toBe(true);
      expect(world(next, h).distanceTo(from), h).toBeGreaterThan(0.8);
    }
    const hand0 = world(f, 'handL').add(new Vector3(10, 22, 14));
    const moved = drag(f, grab(f, 'handL', pin), hand0);
    expect(world(moved, 'handL').distanceTo(hand0)).toBeLessThan(0.6);
  });
  it('腳釘住時往下拖骨盆會蹲下，腳不動', () => {
    const f = one('natural');
    const feet = [world(f, 'footL'), world(f, 'footR')];
    const next = drag(f, grab(f, 'hips', pin), world(f, 'hips').add(new Vector3(3, -25, 0)));
    expect(world(next, 'hips').y).toBeLessThan(world(f, 'hips').y - 20);
    expect(world(next, 'footL').distanceTo(feet[0]!)).toBeLessThan(1);
    expect(world(next, 'footR').distanceTo(feet[1]!)).toBeLessThan(1);
    expect(next.joints.shinL[0]).toBeGreaterThan(f.joints.shinL[0] + 15);
  });
  it('兩隻手握同一把：主手動了，另一隻手跟上', () => {
    const e = POSES.find((p) => p.actors.length === 1 && castEntry(p)[0]!.bond)!;
    const f = castEntry(e)[0]!;
    const side = f.bond!.side;
    const off: Handle = side === 'L' ? 'handR' : 'handL';
    const main: Handle = side === 'L' ? 'handL' : 'handR';
    const gap = world(f, off).distanceTo(world(f, main));
    const next = drag(f, grab(f, main, pin), world(f, main).add(new Vector3(-3, -4, -4)));
    expect(world(next, off).distanceTo(world(f, off))).toBeGreaterThan(1.5);
    expect(world(next, off).distanceTo(world(next, main))).toBeCloseTo(gap, 0);
    expect(follow({ ...f, bond: bondFrom(f, side) }).joints.armL[0]).toBeCloseTo(
      f.joints.armL[0],
      0,
    );
  });
  it('左右相反兩次＝原本的，照抄一邊就左右對稱', () => {
    const f = one('hip-one');
    const twice = mirrored(mirrored(f));
    expect(twice.joints).toEqual(f.joints);
    expect(twice.hip).toEqual(f.hip);
    const right = world(f, 'handR');
    const flip = world(mirrored(f), 'handL');
    expect(flip.x).toBeCloseTo(-right.x, 1);
    expect(flip.y).toBeCloseTo(right.y, 1);
    const same = copySide(f, 'R', 'arm');
    expect(same.joints.armL).toEqual(f.joints.armR);
    expect(same.hands.L).toEqual(f.hands.R);
    expect(same.joints.thighL).toEqual(f.joints.thighL);
    expect(copySide(f, 'L', 'leg').joints.shinR).toEqual(f.joints.shinL);
  });
});

describe('OpenPose', () => {
  it('18 個點，左右照本人，轉到背面時臉上的點不見', () => {
    const f = one('t-pose');
    const at = (k: (typeof KEYPOINTS)[number], eye: Vector3, hidden = false) =>
      skeletonOf(f, eye, hidden).body[KEYPOINTS.indexOf(k)]!;
    const front = new Vector3(0, 100, 500);
    const back = new Vector3(0, 100, -500);
    expect(KEYPOINTS).toHaveLength(18);
    expect(LIMBS).toHaveLength(17);
    expect(at('wristL', front)!.x).toBeGreaterThan(50);
    expect(at('wristR', front)!.x).toBeLessThan(-50);
    expect(at('nose', front)).not.toBeNull();
    expect(at('nose', back)).toBeNull();
    expect(at('eyeL', back)).toBeNull();
    expect(at('nose', back, true)).not.toBeNull();
    const { hands } = skeletonOf(f, front, false);
    expect(hands.L).toHaveLength(21);
    expect(finite(hands)).toBe(true);
  });
  it('JSON 的格式', () => {
    const body = KEYPOINTS.map((_, i) => (i === 0 ? null : ([i, i * 2] as [number, number])));
    const d = JSON.parse(poseJson([{ body, hands: null }], 768, 1024));
    expect(d).toMatchObject({ canvas_width: 768, canvas_height: 1024 });
    expect(d.people[0].pose_keypoints_2d).toHaveLength(54);
    expect(d.people[0].pose_keypoints_2d.slice(0, 6)).toEqual([0, 0, 0, 1, 2, 1]);
    expect(d.people[0].hand_left_keypoints_2d).toEqual([]);
  });
});

describe('鏡頭與尺寸', () => {
  it('取景剛好裝得下，而且貼近邊緣', () => {
    const dots = standing(one('t-pose')).spheres.map((s) => ({ p: s.p.clone(), r: s.r }));
    for (const aspect of [0.5, 1, 1.8])
      for (const a of ANGLES) {
        const look = fitLook(dots, { yaw: a.yaw, pitch: a.pitch, fov: 28 }, aspect);
        const eye = eyeOf(look);
        const back = eye
          .clone()
          .sub(new Vector3(...look.at))
          .normalize();
        const right = new Vector3(0, 1, 0).cross(back).normalize();
        const up = back.clone().cross(right);
        const t = Math.tan((14 * Math.PI) / 180);
        const xs: number[] = [];
        for (const { p } of dots) {
          const v = p.clone().sub(eye);
          const z = -v.dot(back);
          xs.push(Math.abs(v.dot(right)) / z / (t * aspect), Math.abs(v.dot(up)) / z / t);
        }
        expect(Math.max(...xs), `${a.id} ${aspect}`).toBeLessThan(1);
        expect(Math.max(...xs), `${a.id} ${aspect}`).toBeGreaterThan(0.6);
      }
  });
  it('角度的按鈕：換另一邊、認得現在是哪一個', () => {
    expect(angleOf('side', false)).toEqual({ yaw: 90, pitch: 4 });
    expect(angleOf('side', true)).toEqual({ yaw: -90, pitch: 4 });
    expect(angleOf('back', true)).toEqual({ yaw: 180, pitch: 4 });
    expect(angleOf('now', false)).toBeNull();
    expect(nearAngle({ yaw: 270, pitch: 4 })).toBe('side');
    expect(nearAngle({ yaw: 20, pitch: 6 })).toBeNull();
    expect([wrap(190), wrap(-180), wrap(720)]).toEqual([-170, 180, 0]);
  });
  it('圖的寬高是 8 的倍數；排成一張不超過上限', () => {
    for (const aspect of ASPECTS) {
      const s = frameSize({ aspect, long: 1003 });
      expect(s.width % 8 || s.height % 8, aspect).toBe(0);
    }
    expect(frameSize({ aspect: '3:4', long: 1536 })).toEqual({ width: 1152, height: 1536 });
    for (const [c, r] of [
      [1, 9],
      [4, 9],
      [4, 1],
    ] as const) {
      const s = sheetSize({ width: 1152, height: 1536 }, c, r, true);
      expect(Math.max(s.width, s.height)).toBeLessThanOrEqual(MAX_SIDE);
      expect(s.head).toBeGreaterThan(0);
    }
    expect(sheetSize({ width: 400, height: 300 }, 2, 1, false)).toMatchObject({
      width: 800,
      height: 300,
    });
  });
});

describe('提示詞', () => {
  const ask = (id: string, v: Partial<PromptInput> = {}) => {
    const e = poseOf(id)!;
    return promptOf({
      doc: { figures: castEntry(e), things: thingsOf(e), props: true },
      kind: 'doll',
      look: { yaw: 0, pitch: 0 },
      crop: 'full',
      prompt: 'swap',
      english: false,
      who: '',
      keep: '',
      pose: true,
      ...v,
    });
  };
  it('寫出姿勢、手上的東西、角度與範圍', () => {
    const zh = ask('sword-rest', { crop: 'half', who: '銀髮騎士。' });
    expect(zh).toContain('拄劍而立');
    expect(zh).toContain('大劍');
    expect(zh).toContain('正面');
    expect(zh).toContain('上半身');
    expect(zh).toContain('角色是銀髮騎士。');
    expect(zh).not.toContain('undefined');
    const en = ask('chair', { english: true, look: { yaw: 90, pitch: 30 }, kind: 'depth' });
    expect(en).toContain('a depth map');
    expect(en).toContain('side profile');
    expect(en).toContain('high angle');
    expect(en).toContain('a chair');
    expect(ask('chair', { pose: false })).not.toContain('坐在椅子上');
    const tags = ask('bow', { prompt: 'tags', crop: 'knee' });
    expect(tags).toMatch(/^solo, /);
    expect(tags).toContain('cowboy shot');
    expect(tags).not.toMatch(/[\u4e00-\u9fff]/);
    expect(ask('duo-hug', { prompt: 'tags' })).toContain('2people');
    expect(ask('hero', { prompt: 'draw', english: true })).toMatch(/^Draw a character, /);
  });
  it('角度的說法', () => {
    expect(sideWords(5).zh).toBe('正面');
    expect(sideWords(40).zh).toContain('畫面的左邊');
    expect(sideWords(-90).en).toContain('facing right');
    expect(sideWords(179).zh).toBe('背面');
    expect(heightWords(80).zh).toContain('正上方');
    expect(heightWords(-20).zh).toContain('從低處');
  });
  it('好幾個人各擺各的：從畫面的左邊開始數', () => {
    const a = { ...one('salute'), x: 60 };
    const b = { ...one('hips'), id: 'b', x: -60 };
    const text = (yaw: number) =>
      ask('hips', {
        doc: { figures: [a, b], things: [], props: true },
        look: { yaw, pitch: 0 },
      });
    expect(text(0)).toContain('第 1 個人雙手叉腰，左邊數來第 2 個人敬禮');
    expect(text(180)).toContain('第 1 個人敬禮');
  });
});

describe('存檔', () => {
  it('壞掉的內容會變成能用的', () => {
    const d = normalizeDoc({
      figures: [
        { joints: { armL: [9999, 'x', null] }, body: { height: 9 }, held: { L: { kind: 'nope' } } },
        ...Array.from({ length: 9 }, () => ({ id: 'same' })),
      ],
      things: [{ kind: 'ufo', size: -4 }],
      long: 99999,
      aspect: '7:1',
    });
    expect(d.figures).toHaveLength(MAX_FIGURES);
    expect(new Set(d.figures.map((f) => f.id)).size).toBe(MAX_FIGURES);
    expect(d.figures[0]!.joints.armL).toEqual([360, 0, 0]);
    expect(d.figures[0]!.body.height).toBe(60);
    expect(d.figures[0]!.held.L.kind).toBe('none');
    expect(d.things[0]).toMatchObject({ kind: 'box', size: 30 });
    expect([d.long, d.aspect]).toEqual([4096, '3:4']);
    expect(normalizeDoc(null).figures).toHaveLength(1);
    expect(normalizeDoc(d)).toEqual(d);
  });
  it('每個關節都有名稱與能調的方向，每樣東西都選得到', () => {
    const listed = JOINT_GROUP.flatMap((g) => g.joints);
    expect([...listed].sort()).toEqual([...JOINTS].sort());
    for (const j of listed) {
      const limb = /[LR]$/.test(j) ? j.slice(0, -1) : j;
      expect(limbLabel(limb)).toBeTruthy();
      expect(AXES[limb]!.length).toBeGreaterThan(0);
    }
    expect(HELD_GROUP.flatMap((g) => g.kinds).sort()).toEqual([...HELD].sort());
  });
});
