/**
 * 2.5D 動態立繪（anime-rig）：still2rig-psd 的圖層（規格 1.16、3.8）。
 * - 圖層名稱的對照（手臂、表情、成對的嘴、袖子等；舊的名稱不變）、隱藏的「手放在身前」、表情的臉紅；
 * - 手臂：肩膀與手的位置、平常收回的角度、手臂高度、彈簧（慢半拍再回彈）、身體傾斜、「手放在身前」不會和一般的同時出現；
 * - 姿勢待機：停的時間、緩進緩出、項目的延遲；
 * - 表情：眼睛的畫的切換（0.5、閉著眼直接換、睜著眼 0.25 秒）、成對的嘴、畫好的表情、攝影機的笑臉、不透明度；
 * - 設定 JSON 的 extra 與 auto.act。
 * 測試用的 PSD 由 `tests/helpers/animeRigStill2rig.ts` 用程式畫（原作沒有附樣本 PSD）。
 */
import { describe, expect, it } from 'vitest';
import {
  ACT_KEYS,
  ACT_LAG,
  ACT_RETURN_CHANCE,
  ACT_SCENES,
  type ActValues,
  cubicGlide,
  IdleActing,
  zeroAct,
} from '../../src/tools/anime-rig/acting';
import {
  LIMB,
  type Limb,
  type LimbDrive,
  type LimbHost,
  LimbSet,
  limbWeight,
  measureLimb,
  Pendulum,
  screenTurn,
  sliderLift,
  turnAbout,
} from '../../src/tools/anime-rig/arms';
import {
  chooseEye,
  defaultExtras,
  type ExpressionFrame,
  type Extras,
  expressionAvailable,
  expressionLayersOf,
  expressionValues,
  eyeWeights,
  matchExpression,
  mouthLayersOf,
  mouthRestWeight,
  resolveMouth,
  stepEye,
  trackedLaugh,
} from '../../src/tools/anime-rig/expression';
import { genericParts } from '../../src/tools/anime-rig/genericParts';
import { type AutoState, defaultParams } from '../../src/tools/anime-rig/params';
import {
  ACT_SWAY,
  Animator,
  applyAnchorOffsets,
  armAlpha,
  deform,
  fadeAlpha,
  prepareLayer,
  stillFrame,
} from '../../src/tools/anime-rig/pose';
import {
  buildRig,
  cleanPsdLayers,
  normName,
  olderName,
  type PsdRoot,
  type Rig,
} from '../../src/tools/anime-rig/rigger';
import { parseSettings } from '../../src/tools/anime-rig/runtime';
import { clonePsd, rigTestPsd } from '../helpers/animeRig';
import { rigTestPsdWithOverlays, S2_ORDER, still2rigPsd } from '../helpers/animeRigStill2rig';

function rigOf(opts: Parameters<typeof still2rigPsd>[0] = {}): Rig {
  const tree = clonePsd(still2rigPsd(opts)) as unknown as PsdRoot;
  cleanPsdLayers(tree);
  return buildRig(tree, { generic: genericParts() });
}

const part = (rig: Rig, name: string) => {
  const p = rig.layers.find((l) => l.name === name);
  if (!p) throw new Error(`沒有 ${name}：${rig.layers.map((l) => l.name).join(',')}`);
  return p;
};

/** 決定性的亂數（mulberry32） */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- 圖層名稱 ---------- */

describe('圖層名稱（F108～F110）', () => {
  it.each([
    ['arm_right', 'arm_right'],
    ['Arm Left', 'arm_left'],
    ['arm-right-front', 'arm_right_front'],
    ['ARM_LEFT_FRONT', 'arm_left_front'],
    ['eye_smile', 'eye_smile'],
    ['Eye Smile のコピー 2', 'eye_smile'],
    ['eyes_angry', 'eyes_angry'],
    ['eyes-half', 'eyes_half'],
    ['eyes_flustered', 'eyes_flustered'],
    ['tears', 'tears'],
    ['sweat', 'sweat'],
    ['anger_mark', 'anger_mark'],
    ['mouth_laugh', 'mouth_laugh'],
    ['mouth smile close', 'mouth_smile_close'],
    ['mouth_frown', 'mouth_frown'],
    ['mouth_frown_open', 'mouth_frown_open'],
    ['mouth_round', 'mouth_round'],
    ['sleeve', 'sleeve'],
    ['Sleeves', 'sleeve'],
    ['hair ribbon', 'hair ribbon'],
    ['hair_ribbon', 'hair ribbon'],
    ['neck ribbon', 'neck ribbon'],
  ])('%s → %s', (raw, want) => {
    expect(normName(raw)).toBe(want);
  });

  it.each([
    ['blush', 'facedetail'],
    ['skirt', 'bottomwear'],
    ['necktie', 'neckwear'],
    ['legwear', 'legwear'],
    ['footwear', 'footwear'],
    ['earwear', 'earwear'],
    ['arm', 'handwear'],
    ['mouth', 'mouth_open'],
    ['ribbon', 'ribbon'],
    ['eyes', 'eyes'],
  ])('舊的名稱照舊：%s → %s', (raw, want) => {
    expect(normName(raw)).toBe(want);
  });

  it('綁定：每個圖層的部位、左右、淡入淡出、擺動；隱藏的「手放在身前」也讀', () => {
    const rig = rigOf();
    expect(rig.warnings.filter((w) => w.code === 'unknownLayer')).toEqual([]);
    /* arm_right 是角色的右手＝畫面左邊 */
    expect(part(rig, 'arm_right')).toMatchObject({
      side: 'L',
      group: 'body',
      depth: 1,
      fade: null,
    });
    expect(part(rig, 'arm_left')).toMatchObject({ side: 'R', group: 'body' });
    expect(part(rig, 'arm_right_front')).toMatchObject({ side: 'L', group: 'body' });
    expect(part(rig, 'arm_left_front')).toMatchObject({ side: 'R' });
    expect(part(rig, 'eye_smile_l')).toMatchObject({ side: 'L', fade: 'eyeSmile', depth: 1.12 });
    expect(part(rig, 'eyes_angry_r')).toMatchObject({ side: 'R', fade: 'eyeDrawn' });
    expect(part(rig, 'tears_l')).toMatchObject({ side: 'L', fade: 'overlay' });
    expect(part(rig, 'sweat')).toMatchObject({ fade: 'overlay', depth: 1.3 });
    expect(part(rig, 'anger_mark')).toMatchObject({ fade: 'overlay' });
    expect(part(rig, 'blush')).toMatchObject({ fade: 'blush', depth: 1.03, group: 'head' });
    expect(part(rig, 'mouth_laugh')).toMatchObject({ fade: 'mouthOpen', depth: 1.08 });
    expect(part(rig, 'mouth_frown_open')).toMatchObject({ fade: 'mouthOpen' });
    expect(part(rig, 'mouth_round')).toMatchObject({ fade: 'mouthOpen' });
    expect(part(rig, 'mouth_smile_close')).toMatchObject({ fade: 'mouthClose' });
    expect(part(rig, 'mouth_frown')).toMatchObject({ fade: 'mouthClose' });
    expect(part(rig, 'sleeve')).toMatchObject({ group: 'body', phys: 'sway' });
    expect(part(rig, 'sleeve').unknown).toBeFalsy();
    expect(part(rig, 'hair ribbon')).toMatchObject({ group: 'head', phys: 'sway' });
    expect(part(rig, 'neck ribbon')).toMatchObject({ group: 'body', phys: 'sway' });
    expect(part(rig, 'hair ribbon').strands?.length).toBeGreaterThan(0);
    /* 錨點照一般的嘴（mouth_open）、眼白 */
    expect(rig.anchors.mouth.cy).toBeCloseTo(231.5, 0);
    expect(rig.synth).toEqual({ eye: false, mouth: false });
  });

  it('畫好的眼睛每個像素依臉中心分左右（連著的線也分得開）', () => {
    const rig = rigOf();
    const l = part(rig, 'eyes_angry_l');
    const r = part(rig, 'eyes_angry_r');
    expect(l.x + l.w).toBeLessThanOrEqual(Math.ceil(rig.anchors.face.cx) + 2);
    expect(r.x).toBeGreaterThanOrEqual(Math.floor(rig.anchors.face.cx) - 2);
  });

  it('隱藏的圖層只有「手放在身前」會讀；其他隱藏的照舊略過', () => {
    const psd = still2rigPsd({
      only: ['face', 'eyewhite', 'irides', 'arm_right', 'arm_right_front', 'sweat'],
    });
    const sweat = psd.children.find((c) => c.name === 'sweat');
    if (sweat) sweat.hidden = true;
    const tree = clonePsd(psd) as unknown as PsdRoot;
    cleanPsdLayers(tree);
    const rig = buildRig(tree, { generic: genericParts() });
    const names = rig.layers.map((l) => l.name);
    expect(names).toContain('arm_right_front');
    expect(names).not.toContain('sweat');
  });

  it('blush：有其他表情圖層時是表情的臉紅（不去雜點、淡的邊緣也留著）；沒有時照舊是臉部細節', () => {
    const withExpr = rigOf();
    const blush = part(withExpr, 'blush');
    let faint = 0;
    for (let i = 3; i < blush.img.data.length; i += 4)
      if (blush.img.data[i] > 0 && blush.img.data[i] <= 16) faint++;
    expect(faint).toBeGreaterThan(0);
    const plain = rigOf({
      only: S2_ORDER.filter(
        (n) => !/^(eye_smile|eyes_|tears|sweat|anger_mark|mouth_(laugh|smile|frown|round))/.test(n),
      ),
    });
    expect(plain.layers.some((l) => l.name === 'blush')).toBe(false);
    expect(part(plain, 'facedetail')).toMatchObject({ fade: null, depth: 1.02, source: 'blush' });
  });

  it('單獨的 blush、tears、sweat、anger_mark（沒有表情的眼或嘴）：照改版前的名稱與部位、一直顯示（D17）', () => {
    const tree = clonePsd(rigTestPsdWithOverlays()) as unknown as PsdRoot;
    cleanPsdLayers(tree);
    const rig = buildRig(tree, { generic: genericParts() });
    for (const n of ['tears', 'sweat', 'anger-mark'])
      expect(part(rig, n)).toMatchObject({ unknown: true, fade: null, depth: 1, side: null });
    expect(part(rig, 'facedetail')).toMatchObject({ source: 'blush', fade: null, depth: 1.02 });
    expect(rig.warnings.filter((w) => w.code === 'unknownLayer').map((w) => w.args[0])).toEqual([
      'ribbon',
      'tears',
      'sweat',
      'anger-mark',
    ]);
    expect(olderName('anger-mark')).toBe('anger-mark');
    expect(normName('anger-mark')).toBe('anger_mark');
    expect(olderName('Tears 2')).toBe('tears 2');
    expect(normName('Tears 2')).toBe('tears_2');
    const layers = rig.layers.map((p) => ({ ...prepareLayer(p, 512), unknown: p.unknown }));
    const ex = expressionLayersOf(layers);
    expect([...ex.parts]).toEqual([]);
    const e = stillFrame(defaultParams());
    for (const L of layers.filter((l) => /tears|sweat|anger/.test(l.bn)))
      expect(fadeAlpha(L, e, { L: false, R: false }, 1)).toBe(1);
  });

  it('加了一個表情的眼（eye_smile）：同樣的 blush、tears、sweat、anger_mark 變成由強度控制的表情圖層', () => {
    const tree = clonePsd(rigTestPsdWithOverlays(['eye_smile'])) as unknown as PsdRoot;
    cleanPsdLayers(tree);
    const rig = buildRig(tree, { generic: genericParts() });
    expect(part(rig, 'blush')).toMatchObject({ fade: 'blush' });
    expect(part(rig, 'sweat')).toMatchObject({ fade: 'overlay', depth: 1.3 });
    expect(part(rig, 'anger_mark')).toMatchObject({ fade: 'overlay' });
    expect(rig.layers.filter((l) => l.name.startsWith('tears_')).map((l) => l.fade)).toEqual([
      'overlay',
      'overlay',
    ]);
    expect(rig.warnings.filter((w) => w.code === 'unknownLayer').map((w) => w.args[0])).toEqual([
      'ribbon',
    ]);
  });

  it('只有 still2rig-psd 的新名稱會改變綁定：測試用的人形不受影響（golden 另外比對）', () => {
    const tree = clonePsd(rigTestPsd()) as unknown as PsdRoot;
    cleanPsdLayers(tree);
    const rig = buildRig(tree, { generic: genericParts() });
    expect(rig.layers.some((l) => /arm_|eye_smile|mouth_laugh|sleeve/.test(l.name))).toBe(false);
  });
});

/* ---------- 手臂 ---------- */

/** 從肩膀 (x0, y0) 到手 (x1, y1)、粗 r 的手臂圖 */
function armImage(x0: number, y0: number, x1: number, y1: number, r: number) {
  const left = Math.floor(Math.min(x0, x1) - r);
  const top = Math.floor(Math.min(y0, y1) - r);
  const w = Math.ceil(Math.abs(x1 - x0) + 2 * r) + 1;
  const h = Math.ceil(Math.abs(y1 - y0) + 2 * r) + 1;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const px = x + left + 0.5;
      const py = y + top + 0.5;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy)));
      if (Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy)) <= r) data[(y * w + x) * 4 + 3] = 255;
    }
  return { x: left, y: top, w, h, img: { width: w, height: h, data } };
}

describe('手臂（F111、3.8）', () => {
  const limbOf = (pic: ReturnType<typeof armImage>): Limb => {
    const got = measureLimb(pic, 256);
    if (typeof got === 'string') throw new Error(got);
    return got;
  };

  it('肩膀與手：最上面與最下面 12% 的中心，往內 6%；張開的角度收回一半、最多 14°', () => {
    /* 畫面左邊的手臂，肩膀 (184, 312)，手 (120, 470)：張開約 22° */
    const s = limbOf(armImage(184, 312, 120, 470, 14));
    expect(s.away).toBe(-1);
    expect(s.hinge.x).toBeGreaterThan(178);
    expect(s.hinge.x).toBeLessThan(192);
    const spread = (Math.atan2(-(s.dir.x * s.reach), s.dir.y * s.reach) * 180) / Math.PI;
    expect(spread).toBeGreaterThan(18);
    const beside = (Math.asin((0.1 * Math.abs(s.hinge.x - 256)) / s.reach) * 180) / Math.PI;
    expect(s.tuck).toBeCloseTo(0.5 * (spread - beside), 6);
    /* 張得很開的手臂最多收 14° */
    expect(limbOf(armImage(184, 312, 20, 400, 14)).tuck).toBe(LIMB.tuckCap);
    /* 垂直垂著的手臂（手在肩膀線外一點以內）不收 */
    expect(limbOf(armImage(184, 312, 186, 470, 14)).tuck).toBe(0);
    /* 太短、太淡：量不到（不轉） */
    expect(measureLimb(armImage(184, 312, 184, 316, 2), 256)).toBe('short');
    const faint = armImage(184, 312, 120, 470, 14);
    for (let i = 3; i < faint.img.data.length; i += 4)
      faint.img.data[i] = Math.min(faint.img.data[i], 100);
    expect(measureLimb(faint, 256)).toBe('faint');
  });

  it('頂點跟著轉的比例：肩膀以上 0、手臂長 32% 以後 1；轉的是角度（長度不變）', () => {
    const s = limbOf(armImage(184, 312, 120, 470, 14));
    const at = (k: number) => [
      s.hinge.x + s.dir.x * s.reach * k,
      s.hinge.y + s.dir.y * s.reach * k,
    ];
    expect(limbWeight(s, s.hinge.x, s.hinge.y)).toBe(0);
    expect(limbWeight(s, at(-0.05)[0], at(-0.05)[1])).toBe(0);
    expect(limbWeight(s, at(0.5)[0], at(0.5)[1])).toBe(1);
    expect(limbWeight(s, at(0.16)[0], at(0.16)[1])).toBeCloseTo(0.5, 6);
    const [hx, hy] = at(1);
    const out = { x: 0, y: 0 };
    turnAbout(s, 1, hx, hy, 10, out);
    expect(Math.hypot(out.x - s.hinge.x, out.y - s.hinge.y)).toBeCloseTo(s.reach, 6);
    /* 舉高（往外）：畫面左邊的手往左上 */
    turnAbout(s, 1, hx, hy, screenTurn(s, 10, 0), out);
    expect(out.x).toBeLessThan(hx);
    expect(out.y).toBeLessThan(hy);
  });

  it('手臂高度：0＝平常（收回）、1＝比畫的高 10°、−1＝再往內 5°', () => {
    const s = { ...limbOf(armImage(184, 312, 120, 470, 14)), tuck: 6 };
    expect(sliderLift(s, 0)).toBe(-6);
    expect(sliderLift(s, 1)).toBe(10);
    expect(sliderLift(s, -1)).toBe(-11);
    expect(sliderLift({ ...s, tuck: 0 }, 0.5)).toBe(5);
    expect(sliderLift(s, 2)).toBe(10);
  });

  it('彈簧：慢半拍、超過一點再回來（1.7 Hz、阻尼比 0.38）', () => {
    const p = new Pendulum();
    let max = 0;
    for (let i = 0; i < 600; i++) {
      p.pull(10, 1 / 60);
      max = Math.max(max, p.ang);
      if (i < 3) expect(p.ang).toBeLessThan(5);
    }
    expect(max).toBeGreaterThan(10.5);
    expect(max).toBeLessThan(15);
    expect(p.ang).toBeCloseTo(10, 3);
    /* 慢的畫面（dt 0.2 秒）也穩定 */
    const slow = new Pendulum();
    for (let i = 0; i < 100; i++) slow.pull(10, 0.2);
    expect(slow.ang).toBeCloseTo(10, 2);
  });

  function limbSet(opts: Parameters<typeof still2rigPsd>[0] = {}) {
    const rig = rigOf(opts);
    const layers = rig.layers.map((p) => prepareLayer(p, rig.canvas.w));
    const items = layers.map((L, i) => ({ host: L as LimbHost, pic: rig.layers[i] }));
    return { rig, layers, arms: new LimbSet(items, rig.anchors.neckPivot.cx) };
  }
  const drive = (o: Partial<LimbDrive> = {}): LimbDrive => ({
    slider: 0,
    tilt: 0,
    breath: 0,
    gesture: 0,
    gestureFront: 0,
    frontSwitch: 0,
    ...o,
  });

  it('身體傾斜時手臂往反方向轉 65%、慢半拍', () => {
    const { layers, arms } = limbSet();
    expect(arms.size).toBe(4);
    expect(arms.turning).toBe(2);
    expect(arms.canSwap).toBe(true);
    const right = layers.find((L) => L.bn === 'arm_right');
    if (!right?.limb) throw new Error('no arm');
    arms.settle(drive());
    const rest = right.limb.swing.ang;
    expect(rest).toBeCloseTo(screenTurn(right.limb.limb, -right.limb.limb.tuck, 0), 9);
    arms.settle(drive({ tilt: 1 }));
    const tilted = right.limb.swing.ang;
    expect(tilted - rest).toBeCloseTo((-1 * 0.028 * 180 * LIMB.counter) / Math.PI, 9);
    /* 動起來：一開始還沒跟上 */
    arms.settle(drive());
    arms.update(drive({ tilt: 1 }), 0, 1 / 60);
    expect(Math.abs(right.limb.swing.ang - rest)).toBeLessThan(Math.abs(tilted - rest) * 0.2);
  });

  it('「手放在身前」：先擺到交接的角度（最多 0.35 秒）再換圖；兩張圖每一格都不會同時出現', () => {
    const { layers, arms } = limbSet();
    const hanging = layers.filter((L) => L.bn === 'arm_right' || L.bn === 'arm_left');
    const front = layers.filter((L) => L.bn.endsWith('_front'));
    arms.reset();
    let t = 0;
    let switchedAt = -1;
    for (let i = 0; i < 120; i++) {
      t += 1 / 60;
      arms.update(drive({ frontSwitch: 1 }), t, 1 / 60);
      const h = hanging.map(armAlpha);
      const f = front.map(armAlpha);
      expect(h.every((v) => v === 1) !== f.every((v) => v === 1)).toBe(true);
      expect(h.some((v) => v === 1) && f.some((v) => v === 1)).toBe(false);
      if (switchedAt < 0 && arms.inFront) switchedAt = t;
    }
    expect(switchedAt).toBeGreaterThan(0);
    expect(switchedAt).toBeLessThanOrEqual(LIMB.swapWait + 1 / 60 + 1e-9);
    /* 回到一般的手臂 */
    for (let i = 0; i < 60; i++) {
      t += 1 / 60;
      arms.update(drive({ frontSwitch: 0 }), t, 1 / 60);
    }
    expect(arms.inFront).toBe(false);
    expect(hanging.every((L) => armAlpha(L) === 1)).toBe(true);
    expect(front.every((L) => armAlpha(L) === 0)).toBe(true);
  });

  it('只有一邊有「手放在身前」：換過去時另一邊的一般手臂照常顯示（D27）', () => {
    const { layers, arms } = limbSet({ omit: ['arm_left_front'] });
    const right = layers.find((L) => L.bn === 'arm_right');
    const left = layers.find((L) => L.bn === 'arm_left');
    const rf = layers.find((L) => L.bn === 'arm_right_front');
    if (!right || !left || !rf) throw new Error('no arms');
    expect(arms.canSwap).toBe(true);
    let t = 0;
    for (let i = 0; i < 60; i++) {
      t += 1 / 60;
      arms.update(drive({ frontSwitch: 1 }), t, 1 / 60);
      expect(armAlpha(left)).toBe(1);
      expect(armAlpha(right) + armAlpha(rf)).toBe(1);
    }
    expect(arms.inFront).toBe(true);
    expect(armAlpha(rf)).toBe(1);
    expect(armAlpha(right)).toBe(0);
    arms.settle(drive({ frontSwitch: 1 }));
    expect([armAlpha(left), armAlpha(right), armAlpha(rf)]).toEqual([1, 0, 1]);
  });

  it('沒有一般的手臂時「手放在身前」的圖不顯示；沒有手臂時其他部件不受影響', () => {
    expect(armAlpha({ bn: 'arm_right_front' })).toBe(0);
    expect(armAlpha({ bn: 'topwear' })).toBe(1);
    const { layers, arms } = limbSet({ omit: ['arm_right', 'arm_left'] });
    arms.update(drive({ frontSwitch: 1 }), 1, 1 / 60);
    expect(arms.canSwap).toBe(false);
    expect(arms.turning).toBe(0);
    for (const L of layers.filter((x) => x.bn.endsWith('_front'))) expect(armAlpha(L)).toBe(0);
  });
});

/* ---------- 姿勢待機 ---------- */

describe('姿勢待機（F112、3.8）', () => {
  it('緩進緩出', () => {
    expect(cubicGlide(0)).toBe(0);
    expect(cubicGlide(0.5)).toBe(0.5);
    expect(cubicGlide(1)).toBe(1);
    expect(cubicGlide(0.25)).toBeCloseTo(0.0625, 9);
    expect(cubicGlide(0.75)).toBeCloseTo(0.9375, 9);
  });

  it('停在一個姿勢，再依項目的延遲換到下一個；不連續兩次同一個姿勢、約 30% 回到正面', () => {
    const acting = new IdleActing();
    const out: ActValues = zeroAct();
    const random = seeded(3);
    const seen = new Set<string>();
    let lastPose = '';
    let changes = 0;
    for (let i = 0; i < 60 * 60; i++) {
      acting.advance(i / 60, random, out);
      const key = ACT_KEYS.map((k) => out[k].toFixed(3)).join(',');
      if (key !== lastPose) changes++;
      lastPose = key;
      seen.add(out.front.toFixed(0));
      for (const k of ACT_KEYS) {
        expect(Number.isFinite(out[k])).toBe(true);
        expect(Math.abs(out[k])).toBeLessThanOrEqual(9.0001);
      }
    }
    expect(changes).toBeGreaterThan(30);
    expect(seen.has('1')).toBe(true);
    expect(ACT_LAG.ex[0]).toBeLessThan(ACT_LAG.ax[0]);
    expect(ACT_LAG.ax[0]).toBeLessThan(ACT_LAG.bd[0]);
    expect(ACT_LAG.bd[0]).toBeLessThan(ACT_LAG.arm[0]);
    expect(ACT_SCENES).toHaveLength(7);
    /* 選姿勢的統計：每次換的時候記下目標（手臂的角度＋左右以外的值當代號） */
    const picks: string[] = [];
    const probe = new IdleActing();
    const r2 = seeded(11);
    const o2 = zeroAct();
    for (let i = 0; i < 4000; i++) {
      probe.advance(i * 5, r2, o2);
      probe.advance(i * 5 + 1, r2, o2);
      picks.push([o2.ay, o2.ey, o2.arm, o2.front].map((v) => v.toFixed(2)).join(','));
    }
    const center = '0.00,0.00,0.00,0.00';
    let repeats = 0;
    for (let i = 1; i < picks.length; i++)
      if (picks[i] === picks[i - 1] && picks[i] !== center) repeats++;
    expect(repeats).toBe(0);
    const rate = picks.filter((p) => p === center).length / picks.length;
    /* 回到正面只在上一個不是正面時抽：1 − 1 ÷ (1＋0.3) ≈ 0.23 */
    expect(rate).toBeGreaterThan(ACT_RETURN_CHANCE / (1 + ACT_RETURN_CHANCE) - 0.03);
    expect(rate).toBeLessThan(ACT_RETURN_CHANCE / (1 + ACT_RETURN_CHANCE) + 0.03);
  });

  it('動作開始的那一格：視線立刻開始動，手臂 0.24 秒後才動；停的時間 1.1 秒以上', () => {
    const acting = new IdleActing();
    const out = zeroAct();
    /* 第一個姿勢：random 依序給 0（第 0 個姿勢：往旁邊看）、0.9（往右）、0（停 1.1 秒） */
    const seq = [0, 0.9, 0];
    acting.advance(0, () => seq.shift() ?? 0, out);
    acting.advance(0.06, () => 0, out);
    expect(Math.abs(out.ex)).toBeGreaterThan(0);
    expect(out.arm).toBe(0);
    acting.advance(0.24 + 0.42, () => 0, out);
    expect(out.ax).toBeCloseTo(0.85, 9);
    expect(out.arm).toBeCloseTo(2, 9);
    /* 還在停 */
    acting.advance(0.66 + 1.0, () => 0.5, out);
    expect(out.ax).toBeCloseTo(0.85, 9);
    /* 往左：左右對稱的項目反過來，其他不變 */
    const left = new IdleActing();
    const seq2 = [0, 0.1, 0];
    left.advance(0, () => seq2.shift() ?? 0, out);
    left.advance(1, () => 0, out);
    expect(out).toMatchObject({ ax: -0.85, az: -0.38, bd: -0.42, ex: -0.8, ay: 0.05, arm: 2 });
  });

  it('Animator：開著時取代隨機動作、待機的搖擺剩 0.336 倍；關著時和以前相同', () => {
    const auto: AutoState = {
      idle: true,
      blink: false,
      rand: true,
      talk: false,
      mouse: false,
      phys: true,
    };
    const base = {
      target: defaultParams(),
      auto,
      preset: false,
      cam: null,
      mouse: null,
      mic: null,
    };
    const a = new Animator(defaultParams(), 0, seeded(5));
    const b = new Animator(defaultParams(), 0, seeded(5));
    for (let i = 1; i <= 120; i++) {
      const ea = a.step(i * 16.7, 1 / 60, base, false);
      const eb = b.step(i * 16.7, 1 / 60, { ...base, act: false }, false);
      expect(ea).toEqual(eb);
    }
    expect(ACT_SWAY).toBeCloseTo(0.336, 9);
    const c = new Animator(defaultParams(), 0, seeded(5));
    let moved = 0;
    for (let i = 1; i <= 300; i++) {
      c.step(i * 16.7, 1 / 60, { ...base, act: true }, false);
      moved = Math.max(moved, Math.abs(c.act.ax));
    }
    expect(moved).toBeGreaterThan(0.1);
    /* 攝影機追蹤時停止 */
    const cam = { ax: 0, ay: 0, az: 0, eL: 1, eR: 1, mo: 0, ex: 0, ey: 0, br: 0, mf: 0 };
    c.step(400 * 16.7, 1 / 60, { ...base, act: true, cam }, false);
    expect(c.act).toEqual(zeroAct());
  });
});

/* ---------- 表情 ---------- */

describe('表情（F109、F110、3.8）', () => {
  const rig = rigOf();
  const layers = expressionLayersOf(
    rig.layers.map((p) => ({ bn: prepareLayer(p, 512).bn, side: p.side })),
  );
  const x = (o: Partial<Extras>): Extras => ({ ...defaultExtras(), ...o });

  it('有的表情圖層、每一邊的眼睛的畫', () => {
    expect([...layers.parts].sort()).toEqual(
      [
        'anger_mark',
        'arm_front',
        'blush',
        'eye_smile',
        'eyes_angry',
        'mouth_frown',
        'mouth_frown_open',
        'mouth_laugh',
        'mouth_round',
        'mouth_smile_close',
        'sweat',
        'tears',
      ].sort(),
    );
    expect([...layers.eyes.L].sort()).toEqual(['angry', 'smile']);
  });

  it('眼睛的畫：強度過 0.5 才換（一般＝1 − 最大值），差 0.001 以內不換', () => {
    const have = layers.eyes.L;
    expect(chooseEye('neutral', eyeWeights(x({ eyeSmile: 0.5 }), 'L', have))).toBe('neutral');
    expect(chooseEye('neutral', eyeWeights(x({ eyeSmile: 0.51 }), 'L', have))).toBe('smile');
    expect(chooseEye('smile', eyeWeights(x({ eyeSmile: 0.4995 }), 'L', have))).toBe('smile');
    expect(chooseEye('smile', eyeWeights(x({ eyeSmile: 0.49 }), 'L', have))).toBe('neutral');
    expect(chooseEye('neutral', eyeWeights(x({ eyeSmile: 0.6, eyeAngry: 0.8 }), 'L', have))).toBe(
      'angry',
    );
    /* 那一邊沒有的畫不算；左眼的笑眼只影響左邊 */
    expect(chooseEye('neutral', eyeWeights(x({ eyeSad: 1 }), 'L', have))).toBe('neutral');
    expect(chooseEye('neutral', eyeWeights(x({ eyeSmileL: 1 }), 'R', layers.eyes.R))).toBe(
      'neutral',
    );
  });

  it('換畫：閉著眼（≤ 0.12）直接換；睜著眼 0.25 秒交叉淡化', () => {
    const w = eyeWeights(x({ eyeSmile: 1 }), 'L', layers.eyes.L);
    const closed = stepEye({ drawing: 'neutral', from: null, t: 1 }, w, 0.1, 1 / 60);
    expect(closed).toEqual({ drawing: 'smile', from: null, t: 1 });
    let v = stepEye({ drawing: 'neutral', from: null, t: 1 }, w, 1, 1 / 60);
    expect(v).toMatchObject({ drawing: 'smile', from: 'neutral', t: 0 });
    for (let i = 0; i < 14; i++) v = stepEye(v, w, 1, 1 / 60);
    expect(v.from).toBe('neutral');
    /* 0.25 秒（15～16 格，浮點數的誤差）之後淡化結束 */
    for (let i = 0; i < 2; i++) v = stepEye(v, w, 1, 1 / 60);
    expect(v).toEqual({ drawing: 'smile', from: null, t: 1 });
  });

  const L = (name: string) => {
    const p = part(rig, name);
    return { fade: p.fade, side: p.side, bn: prepareLayer(p, 512).bn };
  };
  const frame = (
    o: Partial<ExpressionFrame> & { drawing?: 'neutral' | 'smile' | 'angry' },
  ): ExpressionFrame => {
    const d = o.drawing ?? 'neutral';
    return {
      eyes: { L: { drawing: d, from: null, t: 1 }, R: { drawing: d, from: null, t: 1 } },
      mouth: o.mouth ?? { open: 'mouth_open', close: 'mouth_close', base: 1, restOpen: 0 },
      x: o.x ?? defaultExtras(),
    };
  };
  const alt = { L: false, R: false };

  it('不透明度：笑眼取代睜眼與閉眼（眨眼時不變）；畫好的眼睛眨眼時換成閉眼、眉毛只在閉眼時出現', () => {
    const e = stillFrame(defaultParams());
    const closed = { ...e, eyeOpenL: 0.05, eyeOpenR: 0.05 };
    const smile = frame({ drawing: 'smile' });
    expect(fadeAlpha(L('eye_smile_l'), e, alt, 1, smile)).toBe(1);
    expect(fadeAlpha(L('eye_smile_l'), closed, alt, 1, smile)).toBe(1);
    expect(fadeAlpha(L('irides_l'), e, alt, 1, smile)).toBe(0);
    expect(fadeAlpha(L('eye_close_l'), closed, alt, 1, smile)).toBe(0);
    expect(fadeAlpha(L('eyebrow_l'), e, alt, 1, smile)).toBe(1);
    const angry = frame({ drawing: 'angry' });
    expect(fadeAlpha(L('eyes_angry_l'), e, alt, 1, angry)).toBe(1);
    expect(fadeAlpha(L('eyewhite_l'), e, alt, 1, angry)).toBe(0);
    expect(fadeAlpha(L('eyebrow_l'), e, alt, 1, angry)).toBe(0);
    expect(fadeAlpha(L('eye_close_l'), e, alt, 1, angry)).toBe(0);
    expect(fadeAlpha(L('eyes_angry_l'), closed, alt, 1, angry)).toBe(0);
    expect(fadeAlpha(L('eye_close_l'), closed, alt, 1, angry)).toBe(1);
    expect(fadeAlpha(L('eyebrow_l'), closed, alt, 1, angry)).toBe(1);
    /* 一般：和沒有表情資料時相同；表情圖層不顯示 */
    const neutral = frame({});
    for (const n of ['eyewhite_l', 'irides_r', 'eyelash_l', 'eye_close_r', 'eyebrow_l'])
      for (const ee of [e, closed])
        expect(fadeAlpha(L(n), ee, alt, 1, neutral)).toBe(fadeAlpha(L(n), ee, alt, 1));
    expect(fadeAlpha(L('eye_smile_l'), e, alt, 1, neutral)).toBe(0);
    expect(fadeAlpha(L('eyes_angry_r'), e, alt, 1, neutral)).toBe(0);
    /* 沒有表情資料時表情圖層都不顯示 */
    for (const n of ['eye_smile_l', 'eyes_angry_l', 'blush', 'tears_l', 'sweat'])
      expect(fadeAlpha(L(n), e, alt, 1)).toBe(0);
  });

  it('交叉淡化中兩張畫的不透明度相加是 1', () => {
    const e = stillFrame(defaultParams());
    const xf = frame({});
    xf.eyes.L = { drawing: 'smile', from: 'neutral', t: 0.5 };
    const a = fadeAlpha(L('eye_smile_l'), e, alt, 1, xf);
    const b = fadeAlpha(L('irides_l'), e, alt, 1, xf);
    expect(a).toBeCloseTo(0.5, 9);
    expect(a + b).toBeCloseTo(1, 9);
  });

  it('臉紅、眼淚、汗、生氣符號：強度就是不透明度', () => {
    const e = stillFrame(defaultParams());
    const xf = frame({ x: x({ blush: 0.3, tears: 0.6, sweat: 1, angerMark: 0.2 }) });
    expect(fadeAlpha(L('blush'), e, alt, 1, xf)).toBe(0.3);
    expect(fadeAlpha(L('tears_r'), e, alt, 1, xf)).toBe(0.6);
    expect(fadeAlpha(L('sweat'), e, alt, 1, xf)).toBe(1);
    expect(fadeAlpha(L('anger_mark'), e, alt, 1, xf)).toBe(0.2);
  });

  it('眼淚由上往下顯露、上緣跟著下眼瞼；汗淡入時滑下來；生氣符號從 0.75 倍放大（F109）', () => {
    const P = applyAnchorOffsets(rig.anchors, {});
    const prep = (n: string) => prepareLayer(part(rig, n), 512);
    const e = stillFrame(defaultParams());
    const base = { ...P, phys: false, bounceDy: 0 };
    const tear = prep('tears_l');
    expect(tear.vis).not.toBeNull();
    const nx = Math.round(Math.sqrt(tear.base.length / 2)) - 1;
    expect(nx).toBeGreaterThanOrEqual(40);
    const visAt = (row: number) => (tear.vis as Float32Array)[row * (nx + 1)];
    deform(tear, e, { ...base, extra: x({ tears: 0.5 }) });
    expect(visAt(0)).toBe(1);
    expect(visAt(nx)).toBe(0);
    expect(visAt(Math.round(nx * 0.3))).toBe(1);
    expect(visAt(Math.round(nx * 0.7))).toBe(0);
    deform(tear, e, { ...base, extra: x({ tears: 1 }) });
    /* 全部顯露（最下面一列是交界，淡化的寬度是高的 8%） */
    expect(visAt(nx - 8)).toBe(1);
    expect(visAt(nx)).toBe(0);
    /* 閉眼時上緣往閉眼的位置移，下緣不動 */
    const eye = rig.anchors.eyeL as NonNullable<typeof rig.anchors.eyeL>;
    deform(tear, { ...e, eyeOpenL: 0 }, { ...base, extra: x({ tears: 1 }) });
    expect(tear.cur[1] - tear.base[1]).toBeCloseTo(eye.closeY - eye.y1, 4);
    const last = tear.base.length - 1;
    expect(tear.cur[last]).toBeCloseTo(tear.base[last], 4);
    /* 汗：強度 0 時往上 5 × 臉的比例，1 時在原位 */
    const sweat = prep('sweat');
    deform(sweat, e, { ...base, extra: x({ sweat: 0 }) });
    expect(sweat.cur[1] - sweat.base[1]).toBeCloseTo(-5 * P.FS, 4);
    deform(sweat, e, { ...base, extra: x({ sweat: 1 }) });
    expect(sweat.cur[1]).toBeCloseTo(sweat.base[1], 4);
    /* 生氣符號：強度 0 → 0.75 倍、1 → 1 倍（以部件中心） */
    const mark = prep('anger_mark');
    const cx = mark.x + mark.w / 2;
    deform(mark, e, { ...base, extra: x({ angerMark: 0 }) });
    expect(mark.cur[0] - cx).toBeCloseTo((mark.base[0] - cx) * 0.75, 4);
    deform(mark, e, { ...base, extra: x({ angerMark: 1 }) });
    expect(mark.cur[0]).toBeCloseTo(mark.base[0], 4);
    /* 沒有表情的資料時不動 */
    deform(mark, e, base);
    expect(mark.cur[0]).toBeCloseTo(mark.base[0], 4);
  });

  it('成對的嘴：笑嘴 ≥ 0.5 時閉上的是 mouth_smile_close；嘴角下垂 ≥ 0.5 時是 mouth_frown；只顯示選到的', () => {
    const has = new Set(rig.layers.map((p) => prepareLayer(p, 512).bn));
    const m = mouthLayersOf(has);
    expect(m).toEqual({ laugh: true, round: true, smilePair: true, frown: true, frownPair: true });
    expect(resolveMouth(x({}), m, has, 'base')).toMatchObject({
      open: 'mouth_open',
      close: 'mouth_close',
      base: 1,
      restOpen: 0,
    });
    expect(resolveMouth(x({ mouthLaugh: 1 }), m, has, 'base')).toMatchObject({
      open: 'mouth_laugh',
      close: 'mouth_smile_close',
      base: 0,
      restOpen: 0,
    });
    expect(resolveMouth(x({ mouthLaugh: 0.4 }), m, has, 'base')).toMatchObject({
      open: 'mouth_open',
      close: 'mouth_close',
    });
    expect(resolveMouth(x({ mouthFrown: 1 }), m, has, 'base')).toMatchObject({
      open: 'mouth_frown_open',
      close: 'mouth_frown',
    });
    /* 圓嘴：不說話時也張開 0.4 */
    expect(resolveMouth(x({ mouthRound: 1 }), m, has, 'base')).toMatchObject({
      open: 'mouth_round',
      close: 'mouth_close',
      restOpen: 0.4,
    });
    /* 換張開的畫：差 0.04 以上才換 */
    expect(resolveMouth(x({ mouthLaugh: 0.51 }), m, has, 'base').open).toBe('mouth_open');
    expect(resolveMouth(x({ mouthLaugh: 0.53 }), m, has, 'base').open).toBe('mouth_laugh');
    expect(resolveMouth(x({ mouthLaugh: 0.49 }), m, has, 'laugh').open).toBe('mouth_laugh');
    /* 沒有成對閉嘴的笑嘴：不說話時微微張開 0.22 */
    const noPair = new Set([...has].filter((b) => b !== 'mouth_smile_close'));
    expect(resolveMouth(x({ mouthLaugh: 1 }), mouthLayersOf(noPair), noPair, 'base')).toMatchObject(
      { open: 'mouth_laugh', close: 'mouth_close', restOpen: 0.22 },
    );
    const e = { ...stillFrame(defaultParams()), mouthOpen: 1 };
    const laugh = frame({
      mouth: { open: 'mouth_laugh', close: 'mouth_smile_close', base: 0, restOpen: 0 },
    });
    expect(fadeAlpha(L('mouth_laugh'), e, alt, 1, laugh)).toBe(1);
    expect(fadeAlpha(L('mouth_open'), e, alt, 1, laugh)).toBe(0);
    expect(fadeAlpha(L('mouth_smile_close'), { ...e, mouthOpen: 0 }, alt, 1, laugh)).toBe(1);
    expect(fadeAlpha(L('mouth_close'), { ...e, mouthOpen: 0 }, alt, 1, laugh)).toBe(0);
  });

  it('麥克風或攝影機沒有聲音時，微微張開的嘴也閉上', () => {
    expect(mouthRestWeight(null)).toBe(1);
    expect(mouthRestWeight(0)).toBe(0);
    expect(mouthRestWeight(0.1)).toBe(1);
    expect(mouthRestWeight(0.0625)).toBeCloseTo(0.5, 9);
  });

  it('攝影機的笑臉選笑嘴：smoothstep((笑臉 − 0.25) ÷ 0.52)；有表情的強度時不選', () => {
    expect(trackedLaugh(0)).toBe(0);
    expect(trackedLaugh(-0.8)).toBe(0);
    expect(trackedLaugh(0.25)).toBe(0);
    expect(trackedLaugh(0.51)).toBeCloseTo(0.5, 9);
    expect(trackedLaugh(0.77)).toBe(1);
    const has = new Set(rig.layers.map((p) => prepareLayer(p, 512).bn));
    const mouth = { layers: mouthLayersOf(has), has };
    const cam = { ax: 0, ay: 0, az: 0, eL: 1, eR: 1, mo: 0.5, ex: 0, ey: 0, br: 0, mf: 1 };
    const auto: AutoState = {
      idle: false,
      blink: false,
      rand: false,
      talk: false,
      mouse: false,
      phys: true,
    };
    const base = { target: defaultParams(), auto, preset: false, mouse: null, mic: null, mouth };
    const a = new Animator(defaultParams(), 0, seeded(1));
    for (let i = 1; i < 60; i++)
      a.step(i * 16.7, 1 / 60, { ...base, cam, extra: defaultExtras() }, false);
    expect(a.x.mouthLaugh).toBe(1);
    expect(a.mouthView?.open).toBe('mouth_laugh');
    const b = new Animator(defaultParams(), 0, seeded(1));
    for (let i = 1; i < 60; i++)
      b.step(i * 16.7, 1 / 60, { ...base, cam, extra: x({ eyeAngry: 1 }) }, false);
    expect(b.x.mouthLaugh).toBe(0);
  });

  it('Animator：表情的強度平滑地跟上（差 0.001 以內直接到）；圓嘴不說話時嘴巴張開 0.4', () => {
    const has = new Set(rig.layers.map((p) => prepareLayer(p, 512).bn));
    const auto: AutoState = {
      idle: false,
      blink: false,
      rand: false,
      talk: false,
      mouse: false,
      phys: true,
    };
    const a = new Animator(defaultParams(), 0, seeded(1));
    const input = {
      target: defaultParams(),
      auto,
      preset: false,
      cam: null,
      mouse: null,
      mic: null,
      extra: x({ mouthRound: 1 }),
      mouth: { layers: mouthLayersOf(has), has },
    };
    const first = a.step(16.7, 1 / 60, input, false);
    expect(a.x.mouthRound).toBeGreaterThan(0.1);
    expect(a.x.mouthRound).toBeLessThan(0.5);
    void first;
    let e = first;
    for (let i = 2; i < 120; i++) e = a.step(i * 16.7, 1 / 60, input, false);
    expect(a.x.mouthRound).toBe(1);
    expect(e.mouthOpen).toBeCloseTo(0.4, 9);
    /* 麥克風開著、沒有聲音：閉上 */
    e = a.step(121 * 16.7, 1 / 60, { ...input, mic: 0 }, false);
    expect(e.mouthOpen).toBeLessThan(0.01);
  });

  it('畫好的表情：原作的 9 種；沒有那張畫時停用；套用時表情的強度全部換掉（沒有的畫設 0，手臂不動）', () => {
    expect(expressionAvailable('joy', layers)).toBe(true);
    expect(expressionAvailable('angry', layers)).toBe(true);
    expect(expressionAvailable('sad', layers)).toBe(false);
    expect(expressionAvailable('neutral', layers)).toBe(true);
    const joy = expressionValues('joy', layers, x({ armFront: 1, eyeAngry: 0.7 }));
    expect(joy).toMatchObject({
      eyeSmile: 1,
      blush: 0.25,
      mouthLaugh: 1,
      eyeAngry: 0,
      armFront: 1,
    });
    expect(matchExpression(joy, layers)).toBe('joy');
    const angry = expressionValues('angry', layers, joy);
    expect(angry).toMatchObject({ eyeAngry: 1, mouthFrown: 1, eyeSmile: 0, blush: 0 });
    expect(matchExpression(angry, layers)).toBe('angry');
    expect(matchExpression(defaultExtras(), layers)).toBe('neutral');
    expect(matchExpression(x({ blush: 0.5 }), layers)).toBeNull();
    /* 沒有眼淚、難過的眼睛的 PSD：悲傷的強度只留有的 */
    const sad = expressionValues('sad', layers, defaultExtras());
    expect(sad).toMatchObject({ eyeSad: 0, mouthFrown: 1, tears: 1 });
  });
});

/* ---------- 設定 ---------- */

describe('設定 JSON 的 extra 與 auto.act（3.3）', () => {
  const base = {
    format: 'anime25d-settings',
    version: 2,
    modelId: 'm',
    params: {},
    preset: null,
    auto: {},
    background: 'checker',
    layers: [],
  };
  it('extra：認得的鍵夾 0～1，沒寫的是 0；沒有 extra 時不寫；結構不對時錯誤', () => {
    const p = parseSettings(
      { ...base, extra: { eyeSmile: 2, blush: 0.3, nope: 1 } },
      'm',
      [],
      defaultParams(),
    );
    expect(p.extra).toEqual({ ...defaultExtras(), eyeSmile: 1, blush: 0.3 });
    expect(parseSettings(base, 'm', [], defaultParams()).extra).toBeUndefined();
    expect(() => parseSettings({ ...base, extra: [1] }, 'm', [], defaultParams())).toThrow(
      '表情圖層的設定不正確。',
    );
    expect(() =>
      parseSettings({ ...base, extra: { blush: 'x' } }, 'm', [], defaultParams()),
    ).toThrow('表情圖層的設定不正確。');
  });
  it('auto.act：有就讀，沒有時不寫（用模型的預設）', () => {
    expect(parseSettings({ ...base, auto: { act: true } }, 'm', [], defaultParams()).act).toBe(
      true,
    );
    expect(parseSettings(base, 'm', [], defaultParams()).act).toBeUndefined();
    expect(() => parseSettings({ ...base, auto: { act: 1 } }, 'm', [], defaultParams())).toThrow();
  });
});
