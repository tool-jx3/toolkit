/** 健身與運動動作（gym-motion）：動作庫、資料、姿勢、點、設定、匯出、提示詞。規格 docs/refactor/specs/gym-motion.md 第 6 節。 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { plainFigure } from '@/core/doll/doc';
import { standing } from '@/core/doll/figures';
import {
  CLIPS,
  clipOf,
  FAST,
  FIRST,
  finds,
  GROUP_LABEL,
  GROUPS,
  MUSCLES,
  REGIONS,
  TOOLS,
  trains,
} from '@/tools/gym-motion/catalog';
import { PULLS, RIGS, readBody, readGear, readSkin } from '@/tools/gym-motion/codec';
import {
  gridOf,
  MAX_SIDE,
  movieSeconds,
  movieSize,
  nameOf,
  sheetSize,
  timesOf,
} from '@/tools/gym-motion/exporting';
import { flip, openPose, personOf } from '@/tools/gym-motion/figure';
import { isHold, needsOf, oneSide, stepsOf, WAYS, wayOf } from '@/tools/gym-motion/howto';
import {
  FRAME,
  gearsOf,
  type Kit,
  LIST,
  PIVOTS,
  packOf,
  SEXES,
  type Sex,
  takeIn,
} from '@/tools/gym-motion/library';
import {
  initialDoc,
  musclesOf,
  normalize,
  phaseAt,
  shotAt,
  TOOL_ID,
} from '@/tools/gym-motion/model';
import { tintBody } from '@/tools/gym-motion/paint';
import { sample } from '@/tools/gym-motion/pose';
import { promptOf } from '@/tools/gym-motion/prompt';
import { BONE_NAMES, localBones, restBones, toBvh } from '@/tools/gym-motion/rigfile';
import { amountOf, picksFor, STRETCH, suits, WARM } from '@/tools/gym-motion/routine';
import { figureFrom, trackFrom } from '@/tools/gym-motion/send';
import { bend, sizedLegs } from '@/tools/gym-motion/skin';
import { aimLook, poseOf, shotMarks } from '@/tools/gym-motion/stage';
import { thumbUrl } from '@/tools/gym-motion/thumbs';

const root = new URL('../../src/tools/gym-motion/data/', import.meta.url);
const kept = new Map<string, Uint8Array>();
const data = (name: string): Uint8Array => {
  let v = kept.get(name);
  if (!v) {
    v = new Uint8Array(readFileSync(new URL(name, root)));
    kept.set(name, v);
  }
  return v;
};
const indexOf = (id: string) => CLIPS.findIndex((c) => c.id === id);
const takeOf = (i: number, sex: Sex) => takeIn(data(packOf(i)), i, sex);
const body = { male: readBody(data('body/male.bin')), female: readBody(data('body/female.bin')) };
const kitFor = (id: string, sex: Sex = 'male'): Kit => {
  const take = takeOf(indexOf(id), sex);
  return {
    sex,
    take,
    body: body[sex],
    skin: readSkin(data(`body/${sex}-${take.rig}.bin`)),
    photo: null as unknown as HTMLImageElement,
    gear: new Map(),
  };
};
const doc = (clip: string, more = {}) => normalize({ ...initialDoc(), clip, ...more });
const zh = /[\u4e00-\u9fff]/;

describe('動作庫', () => {
  it('680 個：編號與名稱不重複，中文、英文、分類、肌肉、縮圖都有', () => {
    expect(CLIPS).toHaveLength(680);
    expect(new Set(CLIPS.map((c) => c.id)).size).toBe(680);
    const names = CLIPS.map((c) => c.name);
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
    for (const c of CLIPS) {
      expect(c.name, c.id).toMatch(zh);
      expect(c.en, c.id).toMatch(/[A-Za-z]/);
      expect(GROUPS, c.id).toContain(c.group);
      expect(thumbUrl(c.id), c.id).toBeTruthy();
      expect(c.muscles.length, c.id).toBeGreaterThan(0);
      expect(c.muscles[0]![1], c.id).toBeGreaterThanOrEqual(0.5);
      c.muscles.forEach(([, share], i) => {
        expect(share, c.id).toBeLessThanOrEqual(c.muscles[i - 1]?.[1] ?? 1);
      });
      expect(c.tools.length, c.id).toBeGreaterThan(0);
      expect(c.peak > 0 && c.peak < c.seconds, c.id).toBe(true);
    }
    for (const g of GROUPS) {
      expect(GROUP_LABEL[g]).toMatch(zh);
      expect(CLIPS.some((c) => c.group === g)).toBe(true);
    }
    for (const n of [...MUSCLES, ...REGIONS, ...TOOLS]) expect(n).toMatch(zh);
    expect(clipOf(FIRST)?.name).toBe('槓鈴深蹲');
  });
  it('常見的錯誤都有中文與部位；同一個動作裡不重複', () => {
    for (const c of CLIPS) {
      expect(c.mistakes.length, c.id).toBeGreaterThan(0);
      expect(new Set(c.mistakes.map((m) => m.id)).size, c.id).toBe(c.mistakes.length);
      for (const m of c.mistakes) {
        expect(m.name, c.id).toMatch(zh);
        expect(REGIONS[m.region], c.id).toBeTruthy();
      }
    }
  });
  it('中文、英文、肌肉、器材都找得到，可以一次打好幾個字', () => {
    const hits = (q: string) => CLIPS.filter((c) => finds(c, q)).map((c) => c.id);
    expect(hits('槓鈴深蹲')).toContain(FIRST);
    expect(hits('Barbell SQUAT')).toContain(FIRST);
    expect(hits('股四頭肌 啞鈴').length).toBeGreaterThan(3);
    expect(hits('不存在的動作')).toEqual([]);
    expect(trains(clipOf(FIRST)!, MUSCLES.indexOf('股四頭肌'))).toBe(true);
    expect(trains(clipOf(FIRST)!, MUSCLES.indexOf('胸肌'))).toBe(false);
  });
});

describe('別種說法', () => {
  const clipNames = CLIPS.map((c) => c.name);
  const names = (q: string) => CLIPS.filter((c) => finds(c, q)).map((c) => c.name);
  it.each([
    ['游泳', '蛙式', '青蛙式臀推'],
    ['平板支撐', '肘撐棒式', '槓鈴深蹲'],
    ['單槓', '引體向上', '機器下拉'],
    ['俯臥撐', '伏地挺身', '椅上撐體'],
    ['弓箭步', '弓步走', '單腳腿推'],
    ['腳踏車', '室內飛輪', '跳繩'],
    ['拳擊', '空拳對打', '跳繩'],
    ['瑜珈', '貓駝式', '跳繩'],
    ['二頭彎舉', '槓鈴彎舉', '腿後彎舉'],
    ['肩推', '坐姿啞鈴推舉', '機器夾胸'],
    ['trx', '懸吊帶划船', '引體向上'],
  ])('%s 找得到「%s」，不會混進「%s」', (q, yes, no) => {
    expect(clipNames).toContain(yes);
    expect(clipNames).toContain(no);
    expect(names(q)).toContain(yes);
    expect(names(q)).not.toContain(no);
  });
});

describe('資料', () => {
  it('每一段男女都讀得出來：關節正常、頭尾接得起來、器材與錯誤的做法都在', () => {
    const gears = new Set(readdirSync(new URL('gear/', root)).map((f) => f.replace('.bin', '')));
    const used = new Set<string>();
    CLIPS.forEach((c, i) => {
      for (const sex of SEXES) {
        const at = `${c.id}（${sex}）`;
        const t = takeOf(i, sex);
        expect(RIGS, at).toContain(t.rig);
        for (const g of gearsOf(t)) {
          used.add(g);
          if (!gears.has(g)) throw new Error(`${at} 沒有器材 ${g}`);
        }
        for (const m of c.mistakes) {
          if (m.id !== FAST && !t.forms[m.id]) throw new Error(`${at} 沒有錯誤的做法 ${m.id}`);
          if (!t.guides[m.id]) throw new Error(`${at} 沒有看錯誤的角度 ${m.id}`);
        }
        for (const [key, f] of Object.entries(t.forms)) {
          for (const list of [f.turn, f.move, f.bar, f.parts, f.rigid])
            if (list && !list.every(Number.isFinite)) throw new Error(`${at} ${key} 有壞的數字`);
          for (let k = 0; k < f.turn.length; k += 4) {
            const n = Math.hypot(f.turn[k]!, f.turn[k + 1]!, f.turn[k + 2]!, f.turn[k + 3]!);
            if (Math.abs(n - 1) > 0.01) throw new Error(`${at} ${key} 的旋轉不是單位長`);
          }
          const last = (f.count - 1) * FRAME.joints.length * 3;
          const gap = Math.hypot(...[0, 1, 2].map((a) => f.move[a]! - f.move[last + a]!));
          if (gap > 0.1) throw new Error(`${at} ${key} 頭尾差 ${gap}`);
        }
      }
    });
    expect([...gears].filter((g) => !used.has(g))).toEqual([]);
  }, 60_000);
  it('器材的形狀都讀得出來', () => {
    for (const f of readdirSync(new URL('gear/', root))) {
      const g = readGear(data(`gear/${f}`));
      expect(g.pieces.length, f).toBeGreaterThan(0);
      expect(g.position.every(Number.isFinite), f).toBe(true);
      for (const p of g.pieces)
        expect(
          p.index.every((i) => i * 3 < g.position.length),
          f,
        ).toBe(true);
    }
  });
  it('身體：每一點的比重加起來是一、沒有破洞、肌肉與部位的範圍都有', () => {
    for (const sex of SEXES) {
      const b = body[sex];
      expect(existsSync(new URL(`body/${sex}.webp`, root))).toBe(true);
      expect(b.muscles).toHaveLength(MUSCLES.length);
      expect(b.regions).toHaveLength(REGIONS.length);
      for (const w of [...b.muscles, ...b.regions]) expect(Math.max(...w)).toBeGreaterThan(200);
      /* 只有一個三角形的邊是洞的邊緣；剩下的是原作皺褶裡幾公釐的細縫，看不到 */
      const edges = new Map<number, number>();
      for (let i = 0; i < b.index.length; i += 3)
        for (const [p, q] of [
          [0, 1],
          [1, 2],
          [2, 0],
        ] as const) {
          const u = b.weld[b.index[i + p]!]!;
          const v = b.weld[b.index[i + q]!]!;
          const key = Math.min(u, v) * 65536 + Math.max(u, v);
          edges.set(key, (edges.get(key) ?? 0) + 1);
        }
      expect([...edges.values()].filter((n) => n === 1).length).toBeLessThan(15);
      for (const rig of RIGS) {
        const s = readSkin(data(`body/${sex}-${rig}.bin`));
        expect(s.rest).toHaveLength(b.points * 3);
        for (let i = 0; i < b.points; i++) {
          let sum = 0;
          for (let k = 0; k < PULLS; k++) sum += s.weight[i * PULLS + k]!;
          if (Math.abs(sum - 255) > 3) throw new Error(`${sex} ${rig} 第 ${i} 點：${sum}`);
        }
      }
    }
  });
});

describe('姿勢', () => {
  it('兩格之間補得順；繞一圈回到原來的樣子', () => {
    const { take } = kitFor('barbell-squat');
    const f = take.forms.good ?? Object.values(take.forms)[0]!;
    const a = sample(f, 0.3);
    const b = sample(f, 1.3);
    a.turn.forEach((v, i) => {
      expect(b.turn[i]).toBeCloseTo(v, 4);
    });
    const near = sample(f, 0.301);
    expect(Math.max(...a.move.map((v, i) => Math.abs(v - near.move[i]!)))).toBeLessThan(1.5);
  });
  it('深蹲蹲下去時髖部變低，腳踩在原地', () => {
    const k = kitFor('barbell-squat');
    const d = doc('barbell-squat');
    const [up, down] = [0, clipOf(FIRST)!.peak].map((t) => shotMarks(shotAt(d, k, t)));
    expect(up!.hipL.y - down!.hipL.y).toBeGreaterThan(30);
    expect(up!.ankleL.distanceTo(down!.ankleL)).toBeLessThan(4);
    expect(up!.wristL.x).toBeGreaterThan(0);
    expect(up!.nose.z).toBeGreaterThan(up!.neck.z);
  });
  it('左右相反是鏡子', () => {
    const k = kitFor('side-plank-lateral-raise');
    const [a, b] = [false, true].map((mirror) =>
      shotMarks(shotAt(doc('side-plank-lateral-raise', { mirror }), k, 0.5)),
    );
    expect(b!.wristL.x).toBeCloseTo(-a!.wristR.x, 4);
    expect(b!.wristL.y).toBeCloseTo(a!.wristR.y, 4);
    expect(flip(flip(a!)).kneeL.x).toBeCloseTo(a!.kneeL.x, 6);
  });
  it('手掌的方向：伏地挺身掌心朝下、拇指向內；反握的臥推拇指向外', () => {
    const push = shotMarks(shotAt(doc('push-up'), kitFor('push-up'), 0));
    expect(push.indexL.x).toBeLessThan(push.pinkyL.x);
    expect(push.indexR.x).toBeGreaterThan(push.pinkyR.x);
    expect(Math.abs(push.indexL.y - push.pinkyL.y)).toBeLessThan(1);
    const id = 'reverse-grip-barbell-bench-press';
    const reverse = shotMarks(shotAt(doc(id), kitFor(id), 0));
    expect(reverse.indexL.x).toBeGreaterThan(reverse.pinkyL.x);
  });
  it('看錯誤：混一半在中間，太快是播兩倍', () => {
    const k = kitFor('barbell-squat');
    const d = doc('barbell-squat', { mistake: 'knees' });
    const wide = [0, 0.5, 1].map((w) => {
      const m = shotMarks(shotAt(d, k, clipOf(FIRST)!.peak, w));
      return m.kneeL.x - m.kneeR.x;
    });
    expect(wide[2]!).toBeLessThan(wide[0]! - 10);
    expect(wide[1]!).toBeLessThan(wide[0]!);
    expect(wide[1]!).toBeGreaterThan(wide[2]!);
    const quick = CLIPS.find((c) => c.mistakes.some((m) => m.id === FAST))!;
    const f = doc(quick.id, { mistake: FAST });
    expect(phaseAt(f, 1)).toBeCloseTo(2 / quick.seconds, 6);
    expect(phaseAt({ ...f, wrong: false }, 1)).toBeCloseTo(1 / quick.seconds, 6);
  });
  it('皮跟著骨頭：站著的人腳在地上、頭在上面', () => {
    const k = kitFor('barbell-squat');
    const out = new Float32Array(k.body.points * 3);
    bend(k.skin, poseOf(shotAt(doc(FIRST), k, 0)), FRAME.joints, out);
    let [low, high] = [1e9, -1e9];
    for (let i = 1; i < out.length; i += 3) {
      low = Math.min(low, out[i]!);
      high = Math.max(high, out[i]!);
    }
    expect(Math.abs(low)).toBeLessThan(3);
    expect(high).toBeGreaterThan(165);
    expect(high).toBeLessThan(200);
  });
});

describe('上色、點、鏡頭', () => {
  it('用到的肌肉照比例上色；看錯誤時只標做錯的地方', () => {
    const k = kitFor(FIRST);
    const red = (d: ReturnType<typeof doc>, area: Uint8Array) => {
      const color = new Float32Array(k.body.drawn * 3);
      tintBody(k.body, shotAt(d, k, 0), color);
      let [sum, n] = [0, 0];
      for (let i = 0; i < k.body.drawn; i++)
        if (area[k.body.weld[i]!]! > 220) {
          sum += color[i * 3]! - color[i * 3 + 1]!;
          n++;
        }
      return sum / n;
    };
    const quads = k.body.muscles[MUSCLES.indexOf('股四頭肌')]!;
    const chest = k.body.muscles[MUSCLES.indexOf('胸肌')]!;
    const knees = k.body.regions[REGIONS.indexOf('膝蓋')]!;
    expect(red(doc(FIRST), quads)).toBeGreaterThan(red(doc(FIRST), chest) + 0.2);
    expect(musclesOf(doc(FIRST, { paint: 'none' }))).toEqual([]);
    expect(musclesOf(doc(FIRST, { paint: 'one', muscle: 3 }))).toEqual([[3, 1]]);
    const wrong = doc(FIRST, { mistake: 'knees' });
    expect(musclesOf(wrong)).toEqual([]);
    expect(red(wrong, knees)).toBeGreaterThan(0.2);
    expect(red({ ...wrong, wrong: false }, knees)).toBeLessThan(0);
  });
  it('骨架圖的點：從背面看不到眼睛鼻子；33 點是公尺', () => {
    const m = shotMarks(shotAt(doc(FIRST), kitFor(FIRST), 0));
    const front = openPose(m, new Vector3(0, 150, 400));
    const back = openPose(m, new Vector3(0, 150, -400));
    expect(front).toHaveLength(18);
    expect(front.filter((p) => !p)).toHaveLength(0);
    expect(back[0]).toBeNull();
    expect(back.filter((p) => !p).length).toBeGreaterThan(2);
    const { world } = personOf(m);
    expect(world).toHaveLength(33);
    expect(world.every((p) => Math.abs(p.y) < 1.2)).toBe(true);
  });
  it('最清楚的角度對準人；左右相反時鏡頭也相反', () => {
    const { aim } = kitFor(FIRST).take;
    const a = aimLook(aim, 28, 1, false);
    const b = aimLook(aim, 28, 1, true);
    expect(b.yaw).toBeCloseTo(-a.yaw, 6);
    expect(a.far).toBeGreaterThan(200);
  });
  it('送出去的人偶：握著的拳頭、攤開的手掌，吊著的離地', () => {
    const send = (id: string, t = 0) =>
      figureFrom(shotAt(doc(id), kitFor(id), t), { yaw: 30, pitch: 5 }).figure;
    expect(send('push-up').hands.L).not.toEqual(send(FIRST).hands.L);
    expect(send(FIRST).lift).toBe(0);
    const hang = CLIPS.find((c) => /^(pull-up|chin-up|hanging)/.test(c.id))!;
    expect(send(hang.id).lift).toBeGreaterThan(5);
  });
  it('整段動作：每一格面向的方向和預覽一樣', () => {
    const wrong: string[] = [];
    for (const c of CLIPS.filter((_, i) => i % 23 === 0)) {
      const [d, k] = [doc(c.id), kitFor(c.id)];
      const track = trackFrom(d, k);
      expect(track.name).toBe(c.name);
      const n = track.frames.length;
      for (const i of [0, Math.floor(n / 3)]) {
        const m = shotMarks(shotAt(d, k, (i / n) * track.seconds));
        const { place, matrix } = standing({ ...plainFigure('a'), ...track.frames[i]! });
        const spot = (b: 'thighL' | 'thighR') => place[b].p.clone().applyMatrix4(matrix);
        const [a, b] = [m.hipL.clone().sub(m.hipR), spot('thighL').sub(spot('thighR'))].map((v) =>
          v.setY(0),
        );
        const off = Math.round((a!.angleTo(b!) * 180) / Math.PI);
        if (off > 25)
          wrong.push(
            `${c.id} ${i} ${off} (${a!.length().toFixed(1)}) turn ${track.frames[i]!.turn}`,
          );
      }
    }
    expect(wrong).toEqual([]);
  });
  it('整段動作：踩在地上的腳不會滑', () => {
    const [d, k] = [doc(FIRST), kitFor(FIRST)];
    const spots = trackFrom(d, k).frames.map((f) => {
      const { place, matrix } = standing({ ...plainFigure('a'), ...f });
      return place.footL.p.clone().applyMatrix4(matrix).setY(0);
    });
    expect(Math.max(...spots.map((p) => p.distanceTo(spots[0]!)))).toBeLessThan(12);
  });
});

describe('3D 檔', () => {
  it('骨架一節一節接回去，和預覽的關節在同一個地方', () => {
    for (const id of [FIRST, 'push-up']) {
      const k = kitFor(id);
      const pose = poseOf(shotAt(doc(id), k, 1));
      const rest = restBones(k);
      const world: Matrix4[] = [];
      localBones(k, pose).forEach(({ p, q }, j) => {
        const m = new Matrix4().compose(p, q, new Vector3(1, 1, 1));
        const up = FRAME.parents[j]!;
        world.push(up < 0 ? m : world[up]!.clone().multiply(m));
        const at = new Vector3().setFromMatrixPosition(world[j]!);
        const grip = k.skin.grips.some((g) => g.joint === j);
        const want = grip
          ? pose.spot[j]!
          : new Vector3()
              .setFromMatrixPosition(rest[j]!)
              .applyQuaternion(pose.q[j]!)
              .add(pose.p[j]!);
        expect(at.distanceTo(want), `${id} ${FRAME.joints[j]}`).toBeLessThan(0.01);
      });
    }
    expect(new Set(BONE_NAMES).size).toBe(FRAME.joints.length);
    expect(BONE_NAMES).toContain('LeftForeArm');
  });
  it('BVH：每一格的數字夠、左右相反時骨盆的左右也反過來', () => {
    const k = kitFor(FIRST);
    const text = toBvh(shotAt(doc(FIRST), k, 0), 1);
    expect(text.match(/JOINT/g)).toHaveLength(FRAME.joints.length - 1);
    expect(text).toContain('Frames: 31');
    const rows = text.trim().split('\n').slice(-31);
    for (const r of rows) {
      const n = r.split(' ').map(Number);
      expect(n).toHaveLength(6 + (FRAME.joints.length - 1) * 3);
      expect(n.every(Number.isFinite)).toBe(true);
    }
    const id = 'side-plank-lateral-raise';
    const x = (mirror: boolean) =>
      Number(
        toBvh(shotAt(doc(id, { mirror }), kitFor(id), 0), 1)
          .trim()
          .split('\n')
          .at(-1)!
          .split(' ')[0],
      );
    expect(x(true)).toBeCloseTo(-x(false), 2);
    expect(new Quaternion().length()).toBe(1);
  });
});

describe('設定、匯出、提示詞', () => {
  it('壞掉的專案檔換回預設，數字夾在範圍裡', () => {
    expect(normalize(null)).toEqual(initialDoc());
    const d = normalize({ clip: 'nope', mistake: 'nope', speed: 9999, at: 99, sex: 'x', long: 1 });
    expect(d).toMatchObject({ clip: FIRST, mistake: '', speed: 200, sex: 'male', long: 256 });
    expect(d.at).toBe(clipOf(FIRST)!.seconds);
    expect(normalize(JSON.parse(JSON.stringify(doc('push-up'))))).toEqual(doc('push-up'));
    expect(LIST.clips).toHaveLength(680);
    expect(TOOL_ID).toBe('gym-motion');
  });
  it('時刻、格數、大小、檔名', () => {
    const d = doc(FIRST);
    const { seconds, peak } = clipOf(FIRST)!;
    expect(timesOf(d, 'now', 9, 1.2)).toEqual([1.2]);
    expect(timesOf(d, 'ends', 9, 0)).toEqual([0, peak]);
    expect(timesOf(d, 'even', 4, 0)).toEqual([0, seconds / 4, seconds / 2, (seconds * 3) / 4]);
    expect(gridOf([1, 1, 1, 1])).toEqual([1, 1]);
    expect(gridOf([6, 1, 1, 1])).toEqual([3, 2]);
    expect(gridOf([4, 1, 1, 2])).toEqual([2, 4]);
    const s = sheetSize({ width: 2048, height: 2048 }, 4, 6, true);
    expect(Math.max(s.width, s.height)).toBeLessThanOrEqual(MAX_SIDE);
    expect(movieSize({ aspect: '1:1' }, 'motion')).toEqual({ width: 640, height: 640 });
    expect(movieSize({ aspect: '1:1' }, 'pair')).toEqual({ width: 1280, height: 640 });
    expect(movieSeconds({ ...d, speed: 200 }, { what: 'motion', seconds: 3 })).toBe(seconds / 2);
    expect(movieSeconds(d, { what: 'spin', seconds: 3 })).toBe(3);
    expect(nameOf(d)).toBe('槓鈴深蹲');
    expect(nameOf({ ...d, mistake: 'knees' })).toBe('槓鈴深蹲_膝蓋往內夾');
  });
  it('提示詞：動作、器材、鏡頭、圖的種類；故意做錯要講清楚', () => {
    const d = doc(FIRST);
    const zhText = promptOf(d, 'line', { yaw: 90, pitch: 40 }, false, '茜');
    for (const w of ['茜', '槓鈴深蹲', '器材：槓鈴', '側面', '從上往下', '線稿'])
      expect(zhText).toContain(w);
    const en = promptOf(d, 'depth', { yaw: 0, pitch: 0 }, true, '');
    for (const w of ['Barbell Squat', 'a barbell', 'front view', 'depth map'])
      expect(en).toContain(w);
    expect(en).not.toMatch(zh);
    expect(
      promptOf(doc(FIRST, { mistake: 'knees' }), 'doll', { yaw: 0, pitch: 0 }, false, ''),
    ).toContain('故意做錯（膝蓋往內夾）');
  });
});

describe('怎麼做、什麼時候做', () => {
  it('每個動作都有做法，沒有留下記號；每一種做法都用得到', () => {
    const used = new Set(CLIPS.map((c) => wayOf(c)));
    expect(used.has(null)).toBe(false);
    expect(used.size).toBe(WAYS.length);
    for (const c of CLIPS) {
      const steps = stepsOf(c);
      expect(steps.length, c.id).toBeGreaterThanOrEqual(3);
      for (const s of steps) {
        expect(s, c.id).toMatch(/。$/);
        expect(s, c.id).not.toMatch(/[[\]{}]|undefined|，。|，，|。。/);
      }
      const needs = needsOf(c);
      expect(new Set(needs).size, c.id).toBe(needs.length);
    }
  });
  it('要準備的東西、單邊、停住不動', () => {
    const at = (id: string) => clipOf(id)!;
    expect(needsOf(at('bodyweight-squat'))).toEqual([]);
    expect(needsOf(at('barbell-squat'))).toEqual(['槓鈴', '槓鈴架']);
    expect(needsOf(at('dumbbell-bench-press'))).toEqual(['啞鈴', '訓練椅或長凳']);
    expect(oneSide(at('dumbbell-single-arm-row'))).toBe(true);
    expect(oneSide(at('barbell-squat'))).toBe(false);
    expect(isHold(at('front-plank-on-elbows'))).toBe(true);
    expect(isHold(at('push-up'))).toBe(false);
  });
  it('每塊肌肉都有兩個以上的暖身、訓練、伸展；都有寫做多少', () => {
    for (const id of [...Object.keys(WARM), ...Object.keys(STRETCH)])
      expect(clipOf(id), id).toBeTruthy();
    MUSCLES.forEach((name, m) => {
      expect(picksFor('warm', m).length, name).toBeGreaterThanOrEqual(2);
      expect(picksFor('stretch', m).length, name).toBeGreaterThanOrEqual(2);
      expect(CLIPS.filter((c) => suits(c, 'train', m)).length, name).toBeGreaterThanOrEqual(2);
    });
    for (const c of CLIPS) expect(amountOf(c, 'all'), c.id).toMatch(/\d/);
    expect(suits(clipOf(FIRST)!, 'stretch')).toBe(false);
  });
});

describe('腿的粗細', () => {
  it('只有腿變細，上半身與腳掌不動；設定會夾在範圍裡', () => {
    const skin = kitFor(FIRST).skin;
    const thin = sizedLegs(skin, 0.5, FRAME.joints, PIVOTS.male);
    const of = (i: number) => FRAME.joints[skin.bone[i * PULLS]!]!;
    let legs = 0;
    for (let i = 0; i < skin.rest.length / 3; i++) {
      const same = [0, 1, 2].every((k) => thin.rest[i * 3 + k] === skin.rest[i * 3 + k]);
      if (skin.weight[i * PULLS]! < 255) continue;
      if (/^(thigh|shin)/.test(of(i))) legs += same ? 0 : 1;
      else expect(same, of(i)).toBe(true);
    }
    expect(legs).toBeGreaterThan(200);
    expect(doc(FIRST, { legs: 1 }).legs).toBe(35);
    expect(doc(FIRST, { legs: 'x' }).legs).toBe(100);
  });
});
