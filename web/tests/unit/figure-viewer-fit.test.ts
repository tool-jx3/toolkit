import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SkinnedMesh,
  Vector3,
} from 'three';
import { describe, expect, it } from 'vitest';
import { parseGlb } from '@/core/three/glbInfo';
import { shapeOf, standUp, weightsOf } from '@/tools/figure-viewer/fit/build';
import { makeGrid, middleAt } from '@/tools/figure-viewer/fit/grid';
import { bonesFrom, fitOf, type PointId } from '@/tools/figure-viewer/fit/joints';
import { toVrm } from '@/tools/figure-viewer/fit/vrm';
import { wear } from '@/tools/figure-viewer/fit/wear';
import { islands, weld } from '@/tools/figure-viewer/fit/weigh';
import { findIn, weighIn } from '@/tools/figure-viewer/fit/work';
import { isPlain, kindOfFile } from '@/tools/figure-viewer/kinds';
import { initialDoc, normalizeDoc, setWho } from '@/tools/figure-viewer/model';
import { ModelBody } from '@/tools/figure-viewer/modelBody';
import { sampleMove } from '@/tools/figure-viewer/moves';
import { mirrored } from '@/tools/figure-viewer/placing';
import { applyPose, makeRig, placesOf } from '@/tools/figure-viewer/rig';
import { readVrm } from '@/tools/motion-capture/vrm';
import { type ManOptions, plainMan } from '../helpers/plainMan';
import { tinyVrm } from '../helpers/tinyVrm';

const meshOf = (o: ManOptions = {}): { mesh: Mesh; man: ReturnType<typeof plainMan> } => {
  const man = plainMan(o);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(man.shape.position, 3));
  g.setIndex(new BufferAttribute(man.shape.index, 1));
  g.computeVertexNormals();
  return { mesh: new Mesh(g, new MeshStandardMaterial({ name: 'clay' })), man };
};
const bodyOf = (mesh: Mesh) => new ModelBody('glb', '方塊人', new Group().add(mesh));
const gap = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

describe('F22：自動找關節', () => {
  const cases: [string, ManOptions][] = [
    ['T 字', {}],
    ['A 字', { down: 45 }],
    ['手垂著', { down: 78 }],
    ['頭很大的角色', { down: 40, head: 2 }],
  ];
  it.each(cases)('%s：每個關節都差不到身高的 5%%', (_, o) => {
    const { shape, joints } = plainMan(o);
    const { points } = findIn(shape);
    const far = Object.entries(joints)
      .map(([id, at]) => [id, gap(points[id as PointId], at)] as const)
      .filter(([, d]) => d > 0.08);
    expect(far).toEqual([]);
    expect(mirrored(points)).toBe(true);
  });
  it('躺著、背對、用公分做的：轉正之後腳在地上、和選的身高一樣高', () => {
    const { mesh } = meshOf();
    mesh.scale.setScalar(100);
    mesh.rotation.x = Math.PI / 2;
    const body = bodyOf(mesh);
    standUp(body.scene, { tip: 3, yaw: 0, tall: 170 });
    const { position } = shapeOf(body.scene).shape;
    const ys = position.filter((_, i) => i % 3 === 1);
    expect(Math.min(...ys)).toBeCloseTo(0, 3);
    expect(Math.max(...ys)).toBeCloseTo(1.7, 3);
    const { points } = findIn({ position, index: plainMan().shape.index });
    expect(points.leftHand[0]).toBeGreaterThan(0.4);
    expect(points.leftToes[2]).toBeGreaterThan(points.leftFoot[2]);
  });
  it('正面拖的點對到身體前後的中間', () => {
    const { shape } = plainMan();
    const g = makeGrid({
      ...shape,
      position: shape.position.map((v, i) => (i % 3 === 2 ? v + 0.2 : v)),
    });
    expect(middleAt(g, 0, 1, 0.12, 0.2)).toBeCloseTo(0.2, 1);
    /* 旁邊是空的：留在原來的深度 */
    expect(middleAt(g, 0.4, 0.3, 0.05, 0.1)).toBe(0.05);
  });
});

describe('F24：每一點跟著對的骨頭', () => {
  const main = (w: ReturnType<typeof weighIn>, v: number) => w.bones[w.skinIndex[v * 4]!]!;
  it.each([0, 45, 78])('手臂往下 %i 度：手不拉身體、頭整塊跟著頭', (down) => {
    const { shape, piece } = plainMan({ down });
    const { points } = findIn(shape);
    const w = weighIn(shape, points);
    let [wrong, count] = [0, 0];
    piece.forEach((name, v) => {
      const sum = [0, 1, 2, 3].reduce((s, k) => s + w.skinWeight[v * 4 + k]!, 0);
      expect(sum).toBeCloseTo(1, 4);
      const y = shape.position[v * 3 + 1]!;
      const bone = main(w, v);
      if (name === 'head' && y > points.head[1] + 0.05) expect(bone).toBe('head');
      if (name !== 'body') return;
      count++;
      if (/LowerArm|Hand/.test(bone)) wrong++;
    });
    expect(wrong / count).toBeLessThan(0.02);
  });
  it('連在一起的算同一塊，貼圖接縫不算斷開', () => {
    const p = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 5, 0, 0, 6, 0, 0, 5, 1, 0];
    const part = islands([0, 1, 2, 3, 4, 5, 6, 7, 8], weld(p));
    expect(new Set([...part].slice(0, 6)).size).toBe(1);
    expect(part[6]).not.toBe(part[0]);
  });
  it('裝上去：站著時和原本一樣，走路時手腳跟著骨頭', async () => {
    const { mesh, man } = meshOf({ down: 45 });
    const raw = bodyOf(mesh);
    const { points } = findIn(man.shape);
    const tall = 160 * 1;
    const before = shapeOf(raw.scene).shape.position.slice();
    const body = await wear(raw, { tip: 0, yaw: 0, tall, points });
    expect(body.fitted).toBe(true);
    expect([...bonesFrom(points).keys()].every((b) => body.human.has(b))).toBe(true);
    const skin = body.parts.flatMap((p) => p.meshes)[0] as SkinnedMesh;
    expect(skin).toBeInstanceOf(SkinnedMesh);
    const after = shapeOf(body.scene).shape.position;
    /* 轉正時會把整個人移到中間，形狀不變 */
    const k = (a: ArrayLike<number>) => Math.max(...Array.from(a).filter((_, i) => i % 3 === 1));
    expect(k(after)).toBeCloseTo(tall / 100, 2);
    expect(after.length).toBe(before.length);
    const rig = makeRig(body)!;
    const move = sampleMove(initialDoc(), 'dance');
    const pose = move.pose!(rig, 0.6);
    applyPose(rig, pose);
    const at = placesOf(rig, pose);
    const v = new Vector3();
    /* 手掌的點離手腕和站著時一樣近 */
    const ends = man.piece.flatMap((name, i) => (name === 'leftArm' ? [i] : [])).slice(-14);
    for (const i of ends) {
      skin.getVertexPosition(i, v).applyMatrix4(skin.matrixWorld);
      expect(v.distanceTo(at.get('leftHand')!)).toBeLessThan(0.22);
    }
    const w = weightsOf(body.scene);
    expect(w.bones).toContain('leftHand');
    expect(w.skinIndex.length).toBe((after.length / 3) * 4);
  });
  it('VRM 的檔頭：骨頭對到節點、條件是最嚴的，讀得回來', async () => {
    const { json } = parseGlb(tinyVrm());
    const names = (json.nodes as { name: string }[]).map((n) => n.name);
    const bytes = toVrm(tinyVrm(), [...names, '沒有這根'], { name: '甲', author: ' ' });
    const now = parseGlb(bytes).json as unknown as {
      extensionsUsed: string[];
      extensions: {
        VRMC_vrm: {
          meta: Record<string, unknown>;
          humanoid: { humanBones: Record<string, { node: number }> };
        };
      };
    };
    expect(now.extensionsUsed.filter((e) => e === 'VRMC_vrm')).toHaveLength(1);
    const { meta, humanoid } = now.extensions.VRMC_vrm;
    expect(meta).toMatchObject({
      name: '甲',
      authors: ['（沒有填寫）'],
      allowRedistribution: false,
      avatarPermission: 'onlyAuthor',
    });
    expect(Object.keys(humanoid.humanBones)).toEqual(names);
    const { vrm } = await readVrm(new Uint8Array(bytes).buffer as ArrayBuffer);
    expect(vrm.humanoid.getNormalizedBoneNode('leftHand')).toBeTruthy();
  });
});

describe('F21 F23：檔案與存檔', () => {
  it('認得 OBJ、STL、PLY', () => {
    expect(['a.obj', 'a.STL', 'a.ply'].map(kindOfFile)).toEqual(['obj', 'stl', 'ply']);
    expect(['obj', 'glb', null].map((k) => isPlain(k as 'obj' | null))).toEqual([
      true,
      false,
      false,
    ]);
  });
  it('關節跟著文件存；缺一點、壞掉的就當成沒有裝', () => {
    const { points } = findIn(plainMan().shape);
    const bones = { tip: 5, yaw: 1, tall: 900, points };
    const who = { kind: 'file', id: 'a', name: '人.obj', bones };
    const d = normalizeDoc({ who });
    expect(d.who).toEqual({ ...who, bones: { tip: 1, yaw: 1, tall: 250, points } });
    expect(normalizeDoc(structuredClone(d))).toEqual(d);
    const { head: _, ...rest } = points;
    expect(fitOf({ ...bones, points: rest })).toBeNull();
    expect(fitOf({ ...bones, points: { ...points, head: [0, Number.NaN, 0] } })).toBeNull();
    setWho(d, { kind: 'file', id: 'a', name: '人.obj' });
    expect(d.who).not.toHaveProperty('bones');
  });
});
