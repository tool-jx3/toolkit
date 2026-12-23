/** GLB：晶體用會透光的材質（KHR_materials_transmission），石頭用頂點顏色。長度的單位照 glTF 是公尺。 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
} from 'three';
import { disposeObject, exportGlb } from '@/core/three';
import type { GemLook } from './look';
import { gemMesh } from './mesh';

export async function gemGlb(look: GemLook, mm: number): Promise<Uint8Array> {
  const { shells, rock, scale } = gemMesh(look, mm);
  const k = scale / 1000;
  const root = new Group();
  const [low, mid, high] = [look.low, look.mid, look.high].map((c) => new Color(c)) as [
    Color,
    Color,
    Color,
  ];
  const metal = look.luster === 'metal';
  const material = new MeshPhysicalMaterial({
    color: '#ffffff',
    vertexColors: true,
    metalness: metal ? 1 : 0,
    roughness: look.luster === 'wax' ? 0.5 : look.luster === 'silk' ? 0.35 : metal ? 0.22 : 0.04,
    transmission: metal ? 0 : (look.clear / 100) * 0.92,
    ior: look.luster === 'diamond' ? 2.1 : 1.52,
    thickness: 0.3 * k,
    attenuationColor: mid,
    attenuationDistance: Math.max(0.05, 1.4 - look.depth / 160) * k,
    iridescence: look.film / 100,
    emissive: look.glow ? new Color(look.glowColor) : new Color(0),
    emissiveIntensity: look.glow / 100,
    flatShading: false,
  });
  const points: number[] = [];
  const colors: number[] = [];
  const normals: number[] = [];
  const c = new Color();
  for (const s of shells) {
    if (s.smooth) normals.push(...s.smooth);
    else for (let i = 0; i < s.points.length; i++) normals.push(0);
    s.rise.forEach((h, i) => {
      points.push(
        (s.points[i * 3] as number) * k,
        (s.points[i * 3 + 1] as number) * k,
        (s.points[i * 3 + 2] as number) * k,
      );
      if (look.zone === 'one') c.copy(low);
      else if (h < 0.5) c.lerpColors(low, mid, h * 2);
      else c.lerpColors(mid, high, h * 2 - 1);
      colors.push(c.r, c.g, c.b);
    });
  }
  const add = (
    pos: number[],
    col: number[],
    m: MeshStandardMaterial,
    name: string,
    smooth: number[],
  ) => {
    if (!pos.length) return;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.computeVertexNormals();
    /* 圓球用自己的法線，其他的照平面 */
    const n = g.getAttribute('normal');
    for (let i = 0; i < smooth.length; i += 3) {
      const [x, y, z] = [smooth[i], smooth[i + 1], smooth[i + 2]] as [number, number, number];
      if (x || y || z) n.setXYZ(i / 3, x, y, z);
    }
    const mesh = new Mesh(g, m);
    mesh.name = name;
    root.add(mesh);
  };
  add(points, colors, material, 'crystal', normals);
  const rp: number[] = [];
  const rc: number[] = [];
  for (let i = 0; i < rock.length; i += 10) {
    for (let j = 0; j < 3; j++) rp.push((rock[i + j] as number) * k);
    for (let j = 6; j < 9; j++) rc.push(rock[i + j] as number);
  }
  add(
    rp,
    rc,
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: 2 }),
    'rock',
    [],
  );
  try {
    return await exportGlb(root);
  } finally {
    disposeObject(root);
  }
}
