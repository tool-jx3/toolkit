import { type MeshPhysicalMaterial, Quaternion, Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { makeApi } from '@/tools/figure-viewer/daz/api';
import { DazBody, degreesOf, type Looks, turnOf } from '@/tools/figure-viewer/daz/body';
import { type Loaded, Pack } from '@/tools/figure-viewer/daz/pack';
import { makeRig } from '@/tools/figure-viewer/rig';
import { dressMaterial, materialFor, surfaceIn } from '@/tools/figure-viewer/shading';
import { DAZ_BONES, DAZ_POINTS, dazFiles, dazZip, GIRL } from '../helpers/dazPack';

const looks: Looks = {
  make: (s, dual) => materialFor(s, dual, ''),
  dress: (m, s) => void dressMaterial(m, s, async () => null),
  change: (m, c) => void dressMaterial(m, { ...surfaceIn(m)!, ...c }, async () => null),
};
const api = makeApi();
let girl: Loaded;
beforeAll(async () => {
  await api.open([{ file: new File([dazZip()], 'girl.zip'), path: 'girl.zip' }], () => undefined);
  girl = await api.load(GIRL);
});
const figure = async () => {
  const b = new DazBody(api, looks, girl);
  await b.reshape();
  await b.scan(() => undefined);
  return b;
};
const points = (b: DazBody, part = 0) =>
  b.parts[part]!.meshes[0]!.geometry.attributes.position!.array as Float32Array;
const span = (a: Float32Array, axis: number, when: (i: number) => boolean = () => true) => {
  let [low, high] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
  for (let i = 0; i < a.length; i += 3)
    if (when(i)) {
      low = Math.min(low, a[i + axis]!);
      high = Math.max(high, a[i + axis]!);
    }
  return [low, high] as const;
};

describe('F01、F02：放進 DAZ 的 ZIP 或資料夾', () => {
  it('ZIP：列出角色、衣服、頭髮、姿勢、材質，燈光不列', async () => {
    const r = await makeApi().open(
      [{ file: new File([dazZip()], 'girl.zip'), path: 'girl.zip' }],
      () => undefined,
    );
    expect(r.broken).toEqual([]);
    expect(r.entries.map((e) => [e.label, e.shelf])).toEqual([
      ['Shirt', 'wear'],
      ['Girl', 'figure'],
      ['Hat', 'hair'],
      ['Red', 'look'],
      ['Bend', 'pose'],
    ]);
    expect(r.entries[1]!.thumb).toBe('People/Test8/Girl.png');
  });
  it('資料夾：從素材庫裡的哪一層拖進來都找得到', async () => {
    const files = Object.entries(dazFiles()).map(([p, v]) => ({
      file: new File([v as Uint8Array<ArrayBuffer>], p.split('/').pop()!),
      path: `My DAZ 3D Library/${p}`,
    }));
    const a = makeApi();
    await a.open(files, () => undefined);
    const r = await a.load(GIRL);
    expect(r.missing).toEqual([]);
    expect(r.pieces).toHaveLength(1);
  });
  it('缺檔案時說出缺了哪一個', async () => {
    const files = Object.entries(dazFiles())
      .filter(([p]) => !p.startsWith('data/Test/Shirt/Shirt'))
      .map(([p, v]) => ({ file: new File([v as Uint8Array<ArrayBuffer>], 'x'), path: p }));
    const a = makeApi();
    await a.open(files, () => undefined);
    const r = await a.load('People/Test8/Clothing/Shirt.duf');
    expect(r.pieces).toEqual([]);
    expect(r.missing).toEqual(['data/Test/Shirt/Shirt.dsf']);
  });
});

describe('F03：角色檔', () => {
  it('骨架、形狀、貼圖座標、材質', () => {
    const p = girl.pieces[0]!;
    expect(p.nodes).toHaveLength(DAZ_BONES.length);
    expect(p.mesh.points).toHaveLength(DAZ_POINTS * 3);
    expect(p.skin!.mode).toBe('dual');
    expect(p.uvs[0]!.seams.length).toBeGreaterThan(0);
    expect(p.surfaces.map((s) => [s.name, s.kind])).toEqual([
      ['Torso', 'skin'],
      ['Limbs', 'plain'],
    ]);
    expect(p.surfaces[0]!.map).toEqual({
      url: '/Runtime/Textures/Test/Torso.png',
      over: [{ url: '/Runtime/Textures/Test/Mark.png', alpha: 0.5, blend: 'normal' }],
    });
    expect(p.surfaces[1]!.roughness).toBe(0.35);
  });
  it('骨頭轉幾度：先 X 再 Y 再 Z，照骨頭自己的座標軸', () => {
    const q = turnOf([90, 90, 0], 'XYZ', new Quaternion());
    /* z 軸先繞 X 轉 90 度到 −y，再繞 Y 轉：不動 */
    expect(new Vector3(0, 0, 1).applyQuaternion(q).y).toBeCloseTo(-1, 6);
    const o = new Quaternion(0.1, 0.2, 0.3, 0.9).normalize();
    const back = degreesOf(turnOf([12, -34, 56], 'YZX', o), 'YZX', o);
    [12, -34, 56].forEach((v, i) => {
      expect(back[i]).toBeCloseTo(v, 4);
    });
  });
  it('站起來：公尺、腳底在地上、法線朝外、認得出骨架', async () => {
    const b = await figure();
    b.scene.updateMatrixWorld(true);
    const rig = makeRig(b)!;
    expect(rig).not.toBeNull();
    expect(rig.stand.get('head')!.y).toBeGreaterThan(1.4);
    expect(rig.stand.get('head')!.y).toBeLessThan(1.8);
    expect(b.twist.get('leftUpperArm')!.name).toBe('lShldrTwist');
    const g = b.parts[0]!.meshes[0]!.geometry;
    const [p, n] = [g.attributes.position!, g.attributes.normal!];
    let out = 0;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (Math.abs(p.getX(i)) < 16 && y > 110 && y < 135)
        out += Math.sign(p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i));
    }
    expect(out).toBeGreaterThan(20);
  });
});

describe('F04：體型與算式', () => {
  it('體重：身體變寬、手臂跟著往外移、衣服跟著變大', async () => {
    const b = await figure();
    b.add(await api.load('People/Test8/Clothing/Shirt.duf'));
    await b.reshape();
    const arm = b.human.get('leftUpperArm')!;
    const waist = (part: number) => {
      const a = points(b, part);
      return span(a, 0, (i) => a[i + 1]! > 114 && a[i + 1]! < 116 && Math.abs(a[i]!) < 20)[1];
    };
    const before = [waist(0), waist(1), arm.getWorldPosition(new Vector3()).x];
    b.setDial('FBMHeavy', 1);
    await b.reshape();
    b.scene.updateMatrixWorld(true);
    expect(waist(0) - before[0]!).toBeCloseTo(2, 1);
    expect(waist(1) - before[1]!).toBeGreaterThan(1.3);
    expect(arm.getWorldPosition(new Vector3()).x - before[2]!).toBeCloseTo(0.03, 4);
  });
  it('頭的大小：只有頭變大，滑桿列得出來、修正用的不列', async () => {
    const b = await figure();
    expect(b.dials.map((d) => [d.id, d.group])).toEqual([
      ['FBMHeavy', 'Actor'],
      ['HeadBig', 'Actor / Head'],
    ]);
    const tall = () => span(points(b), 1);
    const [low, high] = tall();
    b.setDial('HeadBig', 1);
    await b.reshape();
    expect(tall()[0]).toBeCloseTo(low, 4);
    expect(tall()[1] - high).toBeCloseTo((176 - 157) * 0.5, 1);
  });
  it('手肘彎了，形狀修正才出現；伸直就拿掉', async () => {
    const b = await figure();
    await new Promise((ok) => setTimeout(ok, 20));
    const sum = () => points(b).reduce((s, v) => s + v, 0);
    const flat = sum();
    b.applyDazPose((await api.pose('People/Test8/Poses/Bend.duf'))!);
    const bent = sum();
    expect(bent - flat).toBeGreaterThan(10);
    b.toRest();
    b.settle();
    expect(sum()).toBeCloseTo(flat, 2);
  });
});

describe('F05：衣服、帽子、姿勢檔、材質檔', () => {
  it('上衣穿在身體外面，帽子跟著頭走', async () => {
    const b = await figure();
    const [shirt] = b.add(await api.load('People/Test8/Clothing/Shirt.duf'));
    const [hat] = b.add(await api.load('People/Test8/Hair/Hat.duf'));
    await b.reshape();
    expect([shirt!.shelf, hat!.shelf]).toEqual(['wear', 'hair']);
    expect(b.nodes.some((n) => n.name === 'tie')).toBe(true);
    b.scene.updateMatrixWorld(true);
    const at = () => hat!.meshes[0]!.localToWorld(new Vector3(0, 186, 0));
    expect(at().y).toBeCloseTo(1.86 + b.scene.children[0]!.position.y / 100, 3);
    b.human.get('head')!.rotation.x = Math.PI / 2;
    b.scene.updateMatrixWorld(true);
    expect(at().z).toBeCloseTo(0.29, 2);
    b.remove(shirt!.id);
    expect(b.parts.map((p) => p.label)).toEqual(['Girl', 'Hat']);
  });
  it('姿勢檔、材質檔', async () => {
    const b = await figure();
    b.add(await api.load('People/Test8/Clothing/Shirt.duf'));
    expect(b.applyDazPose((await api.pose('People/Test8/Poses/Bend.duf'))!)).toBe(2);
    expect(b.applyLook((await api.look('People/Test8/Materials/Red.duf')).changes)).toBe(1);
    const m = b.parts[1]!.meshes[0]!.material as MeshPhysicalMaterial[];
    expect(m[0]!.color.getHexString()).toBe('cc1a1a');
  });
});

it('Pack 沒有檔案時不會壞掉', async () => {
  const { Library } = await import('@/tools/figure-viewer/daz/library');
  expect((await new Pack(new Library()).load('x.duf')).missing).toEqual(['x.duf']);
});
