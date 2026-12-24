/** GLB：會透光的寶石，加上滾進來與轉一圈的動作；也可以把紙一起放進去。長度的單位照 glTF 是公尺。 */
import {
  AnimationClip,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  QuaternionKeyframeTrack,
  SRGBColorSpace,
  VectorKeyframeTrack,
} from 'three';
import { disposeObject, exportGlb } from '@/core/three';
import { solidFor } from './cuts';
import type { GemDoc, RollDoc } from './doc';
import { halfOf, posesAt, totalOf } from './scene';

/** 寶石半長 1 → 1 公分 */
const UNIT = 0.01;
const FPS = 30;

function materialOf(g: GemDoc): MeshPhysicalMaterial {
  const l = g.look;
  const clear = (1 - l.solid / 100) * (1 - l.milk / 160);
  return new MeshPhysicalMaterial({
    name: g.name,
    /* 透光的顏色交給衰減，表面留白 */
    color: new Color(l.color).lerp(new Color('#ffffff'), clear * 0.75),
    roughness: l.solid ? 0.18 : 0.02,
    metalness: 0,
    transmission: clear,
    ior: Math.min(2.33, l.bend),
    /* 照網格自己的單位，會跟著縮放 */
    thickness: 1,
    attenuationColor: new Color(l.color),
    attenuationDistance: ((1.3 * UNIT * g.size) / 100) * (100 / Math.max(20, l.depth)),
    iridescence: Math.min(1, (l.film + l.opal * 0.6) / 100),
    dispersion: l.fire / 100,
    emissive: new Color(l.glowColor),
    emissiveIntensity: l.glow / 260,
  });
}

export async function rollGlb(d: RollDoc, paper: HTMLCanvasElement | null): Promise<Uint8Array> {
  const root = new Group();
  root.name = d.title || '誕生石登場';
  /* 紙是 z 朝上，glTF 是 y 朝上 */
  root.rotation.x = -Math.PI / 2;
  root.scale.setScalar(UNIT);
  const gems = d.gems.map((g, i) => {
    const s = solidFor(g.cut);
    const n = s.mesh.length / 6;
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      pos.set(s.mesh.subarray(k * 6, k * 6 + 3), k * 3);
      nor.set(s.mesh.subarray(k * 6 + 3, k * 6 + 6), k * 3);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(pos, 3));
    geometry.setAttribute('normal', new BufferAttribute(nor, 3));
    const mesh = new Mesh(geometry, materialOf(g));
    mesh.name = `gem_${i + 1}`;
    mesh.scale.setScalar(g.size / 100);
    root.add(mesh);
    return mesh;
  });
  if (paper) {
    const [w, h] = halfOf(d);
    const map = new CanvasTexture(paper);
    map.colorSpace = SRGBColorSpace;
    const sheet = new Mesh(
      new PlaneGeometry(w * 2, (h * 2) / Math.cos((d.tilt * Math.PI) / 180)),
      new MeshStandardMaterial({ map, roughness: 0.95, name: '紙' }),
    );
    sheet.name = 'paper';
    root.add(sheet);
  }
  const total = totalOf(d);
  const count = Math.round(total * FPS) + 1;
  const times = Float32Array.from({ length: count }, (_, i) => (i / (count - 1)) * total);
  const place = gems.map(() => new Float32Array(count * 3));
  const turn = gems.map(() => new Float32Array(count * 4));
  times.forEach((t, f) => {
    posesAt(d, t).forEach(({ p, q }, i) => {
      place[i]?.set(p, f * 3);
      const spin = turn[i];
      if (!spin) return;
      /* 四元數的正負號接續，播放器補間才不會繞遠路 */
      let sign = 1;
      if (f) {
        let dot = 0;
        for (let k = 0; k < 4; k++) dot += (q[k] as number) * (spin[(f - 1) * 4 + k] as number);
        sign = dot < 0 ? -1 : 1;
      }
      spin.set(
        q.map((v) => v * sign),
        f * 4,
      );
    });
  });
  /* 不播動作時，停在擺好的樣子 */
  posesAt(d, total).forEach(({ p, q }, i) => {
    gems[i]?.position.set(...p);
    gems[i]?.quaternion.set(...q);
  });
  const clip = new AnimationClip(
    'roll',
    total,
    gems.flatMap((m, i) => [
      new VectorKeyframeTrack(`${m.name}.position`, times, place[i] as Float32Array),
      new QuaternionKeyframeTrack(`${m.name}.quaternion`, times, turn[i] as Float32Array),
    ]),
  );
  const world = new Group();
  world.add(root);
  try {
    return await exportGlb(world, { animations: [clip] });
  } finally {
    disposeObject(world);
  }
}
