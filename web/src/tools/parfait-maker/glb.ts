/** GLB：果凍與玻璃用會透光的材質，食物用頂點顏色。glTF 的長度是公尺。 */
import { Group, type Material, Matrix4, Mesh, MeshPhysicalMaterial } from 'three';
import type { CupShape } from './cups';
import { bitParts, cupParts, layerShell, solidLayer } from './filling';
import { levels, type Placed } from './layout';
import type { Recipe, Top } from './model';
import { type Form, type Mat, type Part, rgb } from './mold';
import { layerBody } from './pantry';

const ROUGH: Record<Mat, number> = {
  cream: 0.55,
  ice: 0.65,
  baked: 0.85,
  choco: 0.35,
  fruit: 0.35,
  candy: 0.15,
  metal: 0.27,
  petal: 0.62,
  plain: 0.5,
  glow: 0.5,
};
export function glbScene(
  r: Recipe,
  cup: CupShape,
  placed: readonly Placed[],
  formOf: (t: Top) => Form,
): Group {
  const root = new Group();
  root.name = r.name || '芭菲';
  const cache = new Map<string, Material>();
  const material = (p: Part): Material => {
    const key = p.map ? p.map.uuid : p.mat;
    let m = cache.get(key);
    if (!m) {
      m = new MeshPhysicalMaterial({
        vertexColors: true,
        roughness: ROUGH[p.mat],
        metalness: p.mat === 'metal' ? 1 : 0,
        clearcoat: p.mat === 'candy' ? 1 : p.mat === 'fruit' ? 0.6 : 0,
        side: p.mat === 'petal' || p.mat === 'metal' ? 2 : 0,
        map: p.map ?? null,
        alphaTest: p.map ? 0.35 : 0,
      });
      cache.set(key, m);
    }
    return m;
  };
  const add = (parts: readonly Part[], name: string, matrix?: Matrix4) => {
    const g = new Group();
    g.name = name;
    for (const p of parts) g.add(new Mesh(p.geo, material(p)));
    if (matrix) g.applyMatrix4(matrix);
    root.add(g);
  };
  const clear = (color: string, distance: number, rough: number) =>
    new MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: rough,
      transmission: 1,
      ior: 1.36,
      thickness: 3,
      attenuationColor: color,
      attenuationDistance: distance,
    });
  const lv = levels(r, cup);
  r.layers.forEach((l, i) => {
    const level = lv[i];
    if (!level) return;
    const under = lv[i - 1] ?? null;
    if (layerBody(l.kind) === 'clear') {
      const geo = layerShell(cup, under, level, () => [1, 1, 1], { inset: 0.03 });
      geo.deleteAttribute('color');
      const m = new Mesh(geo, clear(l.color, 2.5, 0.05));
      m.name = `第 ${i + 1} 層`;
      root.add(m);
    } else add(solidLayer(cup, under, level, l), `第 ${i + 1} 層`);
    if (l.bit !== 'none') add(bitParts(cup, under, level, l), `第 ${i + 1} 層裡面`);
  });
  for (const p of placed) {
    const [t, s] = [
      p.turn as [number, number, number, number, number, number, number, number, number],
      p.scale,
    ];
    add(
      formOf(p.top).parts,
      p.top.kind,
      new Matrix4().set(
        t[0] * s,
        t[1] * s,
        t[2] * s,
        p.at[0],
        t[3] * s,
        t[4] * s,
        t[5] * s,
        p.at[1],
        t[6] * s,
        t[7] * s,
        t[8] * s,
        p.at[2],
        0,
        0,
        0,
        1,
      ),
    );
  }
  const g = cupParts(cup);
  const body = clear(r.tinted ? r.tint : '#ffffff', r.tinted ? 260 / r.tinted : 100, 0.02);
  for (const [geo, name] of [
    [g.outer, '杯身'],
    [g.inner, '杯子內側'],
    [g.foot, '杯腳'],
  ] as const) {
    if (name === '杯腳' && cup.cup.metal) {
      const c = rgb('#f0bf55');
      const a = geo.getAttribute('color');
      for (let i = 0; i < a.count; i++) a.setXYZ(i, c[0], c[1], c[2]);
      root.add(new Mesh(geo, material({ mat: 'metal', geo })));
      continue;
    }
    geo.deleteAttribute('color');
    const m = new Mesh(geo, body);
    m.name = name;
    root.add(m);
  }
  root.scale.setScalar(0.01);
  return root;
}
