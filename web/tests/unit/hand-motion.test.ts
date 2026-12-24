/** 手部動作參考（hand-motion）：動作、手的模型、彎手指、設定、匯出、提示詞。規格 docs/refactor/specs/hand-motion.md 第 6 節。 */
import { readFileSync } from 'node:fs';
import { Quaternion, Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  apart,
  facing,
  mirrorTurn,
  nearSide,
  SIDE_IDS,
  sideTurn,
} from '@/tools/hand-motion/angles';
import { CLIPS, clipAt, clipOf, GROUPS, swapsOf } from '@/tools/hand-motion/clips';
import { gridOf, MAX_SIDE, movieSeconds, sheetSize, timesOf } from '@/tools/hand-motion/exporting';
import { GESTURES } from '@/tools/hand-motion/gestures';
import { HAND_TYPES, setHand } from '@/tools/hand-motion/hands';
import {
  bendOf,
  frameAt,
  initialDoc,
  isTweaked,
  normalize,
  noTweak,
  shotAt,
} from '@/tools/hand-motion/model';
import { MOVES, setMoves } from '@/tools/hand-motion/moves';
import { promptOf } from '@/tools/hand-motion/prompt';
import { FAMILY, type FamilyId, isProp, propPieces } from '@/tools/hand-motion/props';
import { dragTip } from '@/tools/hand-motion/reach';
import { BONE_COUNT, FINGERS, layBones, STRAIGHT, tipOf, wristTurn } from '@/tools/hand-motion/rig';
import { dotsOf, fromScene, pointsOf, toScene } from '@/tools/hand-motion/stage';
import { FAMILY_LABEL, S } from '@/tools/hand-motion/strings';
import { thumbUrl } from '@/tools/hand-motion/thumbs';

const data = (name: string) =>
  new Uint8Array(
    readFileSync(new URL(`../../src/tools/hand-motion/data/${name}`, import.meta.url)),
  );
beforeAll(() => setMoves(data('moves.bin')));
const doc = (clip: string, more = {}) => normalize({ ...initialDoc(), clip, ...more });

describe('動作', () => {
  it('133 個：編號不重複，名稱、英文、說明、縮圖都有，停的那一刻在動作裡面', () => {
    expect(GESTURES).toHaveLength(69);
    expect(MOVES).toHaveLength(64);
    expect(CLIPS).toHaveLength(133);
    expect(new Set(CLIPS.map((c) => c.id)).size).toBe(133);
    expect(new Set(CLIPS.map((c) => c.name)).size).toBe(133);
    for (const c of CLIPS) {
      expect(c.name && c.note, c.id).toMatch(/[\u4e00-\u9fff]/);
      expect(c.en, c.id).toMatch(/^[ -~]+$/);
      expect(GROUPS, c.id).toContain(c.group);
      expect(thumbUrl(c.id), c.id).toBeTruthy();
      expect(c.best, c.id).toBeGreaterThanOrEqual(0);
      expect(c.best, c.id).toBeLessThanOrEqual(c.seconds);
      expect(c.beats.length, c.id).toBeGreaterThan(1);
      for (const b of c.beats) expect(b <= c.seconds + 0.02 && b >= 0, c.id).toBe(true);
    }
    for (const g of GROUPS)
      expect(
        CLIPS.some((c) => c.group === g),
        g,
      ).toBe(true);
  });
  it('每一刻的關節都是正常的旋轉、手指不會折斷、相鄰兩格不會跳', () => {
    for (const c of CLIPS) {
      let last: Vector3[] | null = null;
      const n = Math.ceil(c.seconds * 30);
      for (let i = 0; i <= n; i++) {
        const f = clipAt(c.id, Math.min(c.seconds, i / 30));
        expect(f.hands.length, c.id).toBe(c.two ? 2 : 1);
        for (const h of f.hands) {
          expect(h.joints).toHaveLength(15);
          for (const q of [...h.joints, h.q, h.fore]) expect(q.length(), c.id).toBeCloseTo(1, 2);
        }
        const now = f.hands.flatMap((h) => pointsOf(h));
        expect(
          now.every((p) => p.toArray().every(Number.isFinite)),
          c.id,
        ).toBe(true);
        /* 丟球、接球這種很快的動作一格也不到 9 公分 */
        if (last)
          now.forEach((p, k) => {
            expect(p.distanceTo(last![k]!), `${c.id} 第 ${i} 格`).toBeLessThan(90);
          });
        last = now;
      }
    }
  });
  it('首尾接得起來的動作，最後一格和第一格一樣', () => {
    for (const c of CLIPS.filter((v) => v.loop)) {
      const [a, b] = [clipAt(c.id, 0), clipAt(c.id, c.seconds)].map((f) =>
        f.hands.flatMap((h) => pointsOf(h)),
      );
      a!.forEach((p, i) => {
        expect(p.distanceTo(b![i]!), c.id).toBeLessThan(8);
      });
    }
  });
  it('手上的東西每一種都做得出來，換了也會換', () => {
    for (const f of Object.keys(FAMILY) as FamilyId[]) {
      expect(FAMILY_LABEL[f]).toBeTruthy();
      for (const id of swapsOf(f)) {
        expect(isProp(id)).toBe(true);
        const pieces = propPieces(`${f}:${id}`);
        expect(pieces.length, `${f}:${id}`).toBeGreaterThan(0);
        for (const { geometry } of pieces) {
          geometry.computeBoundingBox();
          expect(geometry.boundingBox!.min.toArray().every(Number.isFinite)).toBe(true);
          geometry.dispose();
        }
      }
    }
    const kinds = (swap: object) => clipAt('Handle', 0.5, swap).props.map((p) => p.kind);
    expect(kinds({})).not.toEqual(kinds({ grip: 'pole' }));
    expect(kinds({ grip: 'pole' })).toContain('grip:pole');
  });
});

describe('手的模型', () => {
  it('兩種手：權重加起來是一、骨頭編號對、每一節都有皮', () => {
    for (const type of HAND_TYPES) {
      const m = setHand(type, data(`${type}.bin`));
      const n = m.tone.length;
      expect(n).toBeGreaterThan(10_000);
      const used = new Set<number>();
      for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let k = 0; k < 4; k++) {
          const w = m.weight[i * 4 + k]!;
          sum += w;
          if (w > 0) used.add(m.bone[i * 4 + k]!);
        }
        if (Math.abs(sum - 255) > 3 && Math.abs(sum - 1) > 0.02) throw new Error(`${type} ${i}`);
      }
      expect(Math.max(...used)).toBeLessThan(BONE_COUNT);
      expect(used.size).toBe(BONE_COUNT);
      expect(m.index.every((i) => i < n)).toBe(true);
    }
  });
});

describe('左右手與角度', () => {
  it('左手是右手的鏡子', () => {
    const [r, l] = [doc('g-sword'), doc('g-sword', { lead: 'l' })].map((d) => frameAt(d, d.at));
    expect([r!.hands[0]!.side, l!.hands[0]!.side]).toEqual(['r', 'l']);
    const [a, b] = [r, l].map((f) => pointsOf(f!.hands[0]!));
    a!.forEach((p, i) => {
      expect(
        p
          .clone()
          .multiply(new Vector3(-1, 1, 1))
          .distanceTo(b![i]!),
      ).toBeLessThan(0.01);
    });
  });
  it('手背、掌心…照手的方向算，看到的就是那一面；左手也一樣', () => {
    for (const id of ['g-sword', 'Rest', 'g-orb', 'Easy'])
      for (const lead of ['r', 'l'] as const) {
        const d = doc(id, { lead });
        const hand = frameAt(d, d.at).hands[0]!;
        for (const side of SIDE_IDS) {
          const t = sideTurn(side, hand);
          expect(Math.abs(t.pitch)).toBeLessThanOrEqual(86);
          if (side !== 'slant') expect(facing(t, hand), `${id} ${lead} ${side}`).toBe(side);
          expect(nearSide(t, { yaw: t.yaw + 90, pitch: -t.pitch }, hand)).toBe(side);
        }
        expect(apart(sideTurn('back', hand), sideTurn('palm', hand))).toBeGreaterThan(150);
      }
    expect(mirrorTurn({ yaw: 30, pitch: 5 })).toEqual({ yaw: -30, pitch: 5 });
  });
  it('場景與手掌的座標來回一樣', () => {
    for (const lead of ['r', 'l'] as const) {
      const d = doc('Point', { lead });
      const pose = frameAt(d, d.at).hands[0]!;
      const p = new Vector3(90, 12, -30);
      expect(fromScene(toScene(p.clone(), pose), pose).distanceTo(p)).toBeLessThan(1e-6);
    }
  });
});

describe('彎手指', () => {
  it('拖指尖：做得到的地方到得了，做不到的停在手指的極限', () => {
    const joints = clipAt('Rest', 0).hands[0]!.joints;
    const still = new Quaternion();
    FINGERS.forEach((_, finger) => {
      const from = tipOf(layBones(joints, still), finger);
      const to = from.clone().add(new Vector3(-25, 0, -18));
      const got = dragTip(joints, finger, { ...STRAIGHT }, to);
      const d = doc('Rest');
      d.at = 0;
      d.tweak[0].fingers[finger] = bendOf(got, finger);
      const end = tipOf(layBones(frameAt(d, 0).hands[0]!.joints, still), finger);
      expect(end.distanceTo(to), FINGERS[finger]).toBeLessThan(6);
      const far = dragTip(joints, finger, { ...STRAIGHT }, new Vector3(400, 0, 400));
      expect(Object.values(far).every(Number.isFinite)).toBe(true);
      expect(far.root).toBeGreaterThan(-91);
    });
  });
  it('調了整段動作都跟著，沒調的手不變；手腕、收緊也算進去', () => {
    const d = doc('Wave');
    const tips = (v: typeof d, t: number) => pointsOf(frameAt(v, t).hands[0]!);
    const bent = structuredClone(d);
    bent.tweak[0].fingers[0]!.mid = 50;
    expect([isTweaked(d.tweak[0]), isTweaked(bent.tweak[0])]).toEqual([false, true]);
    for (const t of [0, 0.7, 1.5]) {
      const [a, b] = [tips(d, t), tips(bent, t)];
      expect(a[8]!.distanceTo(b[8]!)).toBeGreaterThan(10);
      expect(a[12]!.distanceTo(b[12]!)).toBeLessThan(1e-6);
    }
    const tight = structuredClone(d);
    tight.tweak[0].curl = 100;
    expect(tips(tight, 0)[12]!.distanceTo(tips(tight, 0)[0]!)).toBeLessThan(
      tips(d, 0)[12]!.distanceTo(tips(d, 0)[0]!) - 20,
    );
    const wrist = structuredClone(d);
    wrist.tweak[0].wrist = [40, 0, 0];
    const fore = (v: typeof d) => frameAt(v, 0).hands[0]!.fore;
    expect((fore(wrist).angleTo(fore(d)) * 180) / Math.PI).toBeCloseTo(40, 1);
    expect(wristTurn([0, 0, 0]).angleTo(new Quaternion())).toBeCloseTo(0);
  });
});

describe('設定', () => {
  it('亂寫的檔案會變回可以用的', () => {
    const d = normalize({
      clip: '不存在',
      at: 999,
      swap: { grip: 'spear', rail: '沒有', 亂寫: 'x' },
      tweak: [{ fingers: [{ root: 999, roll: 30 }], wrist: ['a', 99] }, null],
      colors: { skin: 'red' },
      long: 9e9,
    });
    expect(d.clip).toBe('g-sword');
    expect(d.at).toBe(clipOf('g-sword')!.seconds);
    expect(Object.keys(d.swap)).not.toContain('rail');
    expect(d.tweak[0].fingers).toHaveLength(5);
    expect(d.tweak[0].fingers[0]).toMatchObject({ root: 90, roll: 0 });
    expect(d.tweak[0].wrist).toEqual([0, 35, 0]);
    expect(d.tweak[1]).toEqual(noTweak());
    expect(d.colors.skin).toBe(initialDoc().colors.skin);
    expect(d.long).toBe(4096);
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
  it('藏起另一隻手、手上的東西；取景的點都是數字', () => {
    const d = doc('g-crystal');
    expect(frameAt(d, d.at).hands).toHaveLength(2);
    expect(frameAt({ ...d, second: false }, d.at).hands).toHaveLength(1);
    expect(frameAt({ ...d, props: false }, d.at).props).toHaveLength(0);
    for (const c of CLIPS)
      for (const p of dotsOf(shotAt(doc(c.id), c.best), true))
        expect(p.p.toArray().every(Number.isFinite), c.id).toBe(true);
  });
});

describe('匯出與提示詞', () => {
  it('要存哪幾格、怎麼排、多大', () => {
    const d = doc('Wave');
    const c = clipOf('Wave')!;
    expect(timesOf(d, 'now', 8, 0.4)).toEqual([0.4]);
    expect(timesOf(d, 'beats', 8, 0.4)).toEqual(c.beats);
    const even = timesOf(d, 'even', 8, 0);
    expect(even).toHaveLength(8);
    expect(even.at(-1)).toBeLessThanOrEqual(c.seconds);
    expect(gridOf(4, 1, 4)).toEqual([4, 4]);
    expect(gridOf(8, 1, 1)[0] * gridOf(8, 1, 1)[1]).toBeGreaterThanOrEqual(8);
    expect(gridOf(2, 3, 2)).toEqual([2, 6]);
    const s = sheetSize({ width: 1024, height: 1024 }, 6, 6, true);
    expect(Math.max(s.width, s.height)).toBeLessThanOrEqual(MAX_SIDE);
    expect(movieSeconds({ ...d, speed: 50 }, { what: 'motion', seconds: 4 })).toBeCloseTo(
      c.seconds * 2,
    );
    expect(movieSeconds(d, { what: 'spin', seconds: 4 })).toBe(4);
  });
  it('提示詞：動作、左右手、看到哪一面、換過的東西', () => {
    const d = doc('Handle', { lead: 'l', swap: { grip: 'pole' }, type: 'robot' });
    const hand = frameAt(d, d.at).hands[0]!;
    const zh = promptOf(d, d.at, 'line', sideTurn('palm', hand), false, '獵人。');
    expect(zh).toContain('請畫獵人的左手特寫：用力握把手');
    expect(zh).toMatch(/機械手|看得到掌心/);
    expect(zh).toContain('線稿');
    expect(zh).toContain('握著的東西是');
    const en = promptOf(d, d.at, 'bones', sideTurn('back', hand), true, '');
    expect(en).toContain('a left hand, a firm power grip');
    expect(en).toContain('the back of the hand faces the viewer');
    expect(en).toMatch(/^[ -~\n]+$/);
    expect(S.usage.length).toBeGreaterThan(3);
  });
});
