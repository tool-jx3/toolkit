import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { kindOfFile } from '@/tools/figure-viewer/kinds';
import { initialDoc, normalizeDoc, setWho } from '@/tools/figure-viewer/model';
import { fileMove, SOLO, sampleMove } from '@/tools/figure-viewer/moves';
import { findHuman, plainName } from '@/tools/figure-viewer/names';
import { readModel, readMotion } from '@/tools/figure-viewer/open';
import { applyPose, makeRig, placesOf, readPose, splitTwist } from '@/tools/figure-viewer/rig';
import { freedom } from '@/tools/figure-viewer/sway';
import { toBvh } from '@/tools/motion-capture/bvh';
import { STANDARD_REST } from '@/tools/motion-capture/humanoid';
import { sampleClip } from '@/tools/motion-capture/samples';
import { tinyVrm } from '../helpers/tinyVrm';

const buffer = (b: Uint8Array): ArrayBuffer => new Uint8Array(b).buffer as ArrayBuffer;
const vrm = () => readModel(buffer(tinyVrm()), '方塊人.vrm');
const bvh = () =>
  readMotion(
    buffer(new TextEncoder().encode(toBvh(sampleClip('walk'), STANDARD_REST, { loop: true }))),
    '走路.bvh',
  );

describe('F06：讀 VRM、動作檔', () => {
  it('VRM：名字、骨架、腳在地上', async () => {
    const b = await vrm();
    expect(b.source).toBe('vrm');
    expect(b.name).toBe('方塊人');
    const rig = makeRig(b)!;
    expect(rig.stand.get('head')!.y).toBeGreaterThan(1);
  });
  it('副檔名是 .glb 的 VRM 也認得', async () => {
    expect((await readModel(buffer(tinyVrm()), 'a.glb')).source).toBe('vrm');
  });
  it('認得出副檔名；讀不了的說讀不了', async () => {
    expect(['A.VRM', 'a.gltf', 'a.fbx', 'a.bvh', 'a.vrma', 'a.txt'].map(kindOfFile)).toEqual([
      'vrm',
      'glb',
      'fbx',
      'bvh',
      'vrma',
      null,
    ]);
    await expect(readModel(new ArrayBuffer(8), 'a.glb')).rejects.toThrow();
    await expect(readMotion(buffer(tinyVrm()), 'a.vrm')).rejects.toThrow('no motion');
  });
});

describe('F07：套動作', () => {
  it('BVH 套到別的骨架：手腳的位置和直接用那個動作一樣', async () => {
    const [b, src] = [await vrm(), await bvh()];
    const rig = makeRig(b)!;
    const d = initialDoc();
    const [a, c] = [sampleMove(d, 'walk'), fileMove(d, 'x', src, src.clips[0]!.name)!];
    expect(c.seconds).toBeCloseTo(a.seconds, 1);
    for (const t of [0, 0.3, 0.7]) {
      const want = placesOf(rig, a.pose!(rig, t));
      const got = placesOf(rig, c.pose!(rig, t));
      for (const bone of ['leftHand', 'rightFoot', 'head'])
        expect(got.get(bone)!.distanceTo(want.get(bone)!)).toBeLessThan(0.03);
    }
  });
  it('擺上去再讀回來是同一個姿勢', async () => {
    const rig = makeRig(await vrm())!;
    const pose = sampleMove(initialDoc(), 'dance').pose!(rig, 0.8);
    applyPose(rig, pose);
    rig.body.scene.updateMatrixWorld(true);
    const back = readPose(rig);
    for (const bone of ['hips', 'leftLowerArm', 'rightUpperLeg', 'head'])
      expect(Math.abs(back.world.get(bone)!.dot(pose.world.get(bone)!))).toBeGreaterThan(0.9999);
    expect(back.hips.distanceTo(pose.hips)).toBeLessThan(1e-4);
  });
  it('把扭轉拆出來，兩段合起來等於原本', () => {
    const q = new Quaternion(0.3, -0.5, 0.2, 0.7).normalize();
    const axis = new Vector3(1, 0, 0);
    const { swing, twist } = splitTwist(q, axis);
    expect(Math.abs(swing.clone().multiply(twist).dot(q))).toBeCloseTo(1, 6);
    expect(Math.hypot(twist.y, twist.z)).toBeCloseTo(0, 6);
  });
  it('姿勢庫只列一個人、不用道具的', () => {
    expect(SOLO.length).toBeGreaterThan(150);
    expect(SOLO.every((e) => e.actors.length === 1 && !e.things?.length)).toBe(true);
  });
});

describe('F07：認骨頭的名字', () => {
  const human = (rows: [string, number][]) => {
    const { human: h } = findHuman(rows.map(([name, parent]) => ({ name, parent })));
    return Object.fromEntries([...h].map(([k, i]) => [k, rows[i]![0]]));
  };
  it('Mixamo、Unreal、Blender、DAZ', () => {
    expect(plainName('mixamorig:LeftForeArm')).toBe('leftforearm');
    expect(plainName('upperarm_l')).toBe('leftupperarm');
    expect(plainName('thigh.R')).toBe('rightthigh');
    expect(plainName('rShin')).toBe('rightshin');
  });
  it('Unreal 的 pelvis 是臀，脊椎照節數分', () => {
    const h = human([
      ['root', -1],
      ['pelvis', 0],
      ['spine_01', 1],
      ['spine_02', 2],
      ['spine_03', 3],
      ['neck_01', 4],
      ['head', 5],
      ['thigh_l', 1],
      ['calf_l', 7],
      ['thigh_r', 1],
    ]);
    expect(h).toMatchObject({
      hips: 'pelvis',
      spine: 'spine_01',
      chest: 'spine_02',
      upperChest: 'spine_03',
      neck: 'neck_01',
      leftUpperLeg: 'thigh_l',
      leftLowerLeg: 'calf_l',
    });
  });
});

describe('F10：頭髮、裙子哪裡會晃', () => {
  const room = { body: new Float32Array(), head: 145, top: 168 };
  it('貼身的衣服不動，離身體遠的下襬動得多', () => {
    expect(freedom('wear', 1, 80, room)).toBe(0);
    expect(freedom('wear', 12, 40, room)).toBe(1);
  });
  it('頭頂的頭髮不動，垂下來的髮尾會動', () => {
    expect(freedom('hair', 2, 166, room)).toBe(0);
    expect(freedom('hair', 2, 130, room)).toBeGreaterThan(0.9);
  });
});

describe('F14：專案檔', () => {
  it('壞掉的內容回到預設，數字夾在範圍裡', () => {
    expect(normalizeDoc(null)).toEqual(initialDoc());
    const d = normalizeDoc({
      who: { kind: 'file' },
      move: { kind: 'sample', id: 'nope' },
      wears: ['a.duf', 'a.duf', 3],
      dials: { Fat: 99, bad: 'x' },
      muscle: -4,
      long: 99999,
      background: 'red',
    });
    expect(d.who).toEqual(initialDoc().who);
    expect(d.move).toEqual({ kind: 'sample', id: 'idle' });
    expect(d.wears).toEqual(['a.duf']);
    expect(d.dials).toEqual({ Fat: 5 });
    expect([d.muscle, d.long, d.background]).toEqual([0, 1920, '#e9ebee']);
    expect(normalizeDoc(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
  it('換人就脫掉衣服、滑桿歸零；別人的姿勢檔換成站著', () => {
    const d = {
      ...initialDoc(),
      wears: ['x'],
      dials: { a: 1 },
      move: { kind: 'daz', path: 'p' } as const,
    };
    setWho(d, { kind: 'demo', id: 'witch' });
    expect([d.wears, d.dials, d.move]).toEqual([[], {}, { kind: 'sample', id: 'idle' }]);
  });
});
