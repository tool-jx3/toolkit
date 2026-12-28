/** 只畫頭的一張圖：對照片時給使用者看對得像不像，也用來找特徵點在皮膚的哪裡（scripts/avatar-real/landmarks.mjs）。 */
import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  LinearSRGBColorSpace,
  type Material,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  type Texture,
  Triangle,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { grow } from './grow';
import { ball, IRIS, insideMouth } from './person';
import type { RealSizes } from './sizes';
import { hairCard, irisReal, skinTexture, whiteTexture } from './store';
import type { RealTable } from './table';

/** 皮膚上的一點：哪三個點、前兩個點的份量 */
export type SkinSpot = [a: number, b: number, c: number, wa: number, wb: number];
export interface HeadShot {
  canvas: HTMLCanvasElement;
  /** 圖上的位置（0～1）→ 打到的皮膚在標準的人身上的位置；沒打到是 null */
  hit(x: number, y: number): [number, number, number] | null;
  /** 標準的人身上的位置 → 最靠近的皮膚 */
  nearest(p: readonly number[]): SkinSpot;
}
export interface HeadLook {
  /** 膚色；空的＝照長相 */
  skin?: string;
  iris?: readonly [string, string];
  brow?: string;
  lash?: string;
  hair?: string;
  /** 頭轉的角度（弧度）：抬頭、轉頭、歪頭 */
  turn?: readonly [number, number, number];
}
/** 要用的圖都讀好了沒；還沒讀的會開始讀 */
export const headReady = (s: RealSizes, look: HeadLook = {}): boolean =>
  ![
    skinTexture(s, look.skin ?? ''),
    ...[look.brow ?? 'brow1', look.lash ?? 'lash1'].map((v) => v === 'none' || hairCard(v)),
  ].some((v) => !v);
export function headShot(t: RealTable, s: RealSizes, px: number, look: HeadLook = {}): HeadShot {
  const g = grow(t, s);
  const at = (i: number) => (t.corner[i] as number) * 3;
  const joint = (name: string) => {
    const i = (t.count + t.joints.indexOf(name)) * 3;
    return new Vector3(g.points[i], g.points[i + 1], g.points[i + 2]);
  };
  const left = joint('eye.L');
  const middle = left.clone().add(joint('eye.R')).multiplyScalar(0.5);
  /* 兩眼距離決定頭多大 */
  const wide = left.distanceTo(middle) * 2;
  const group = new Group();
  const gone: { dispose(): void }[] = [];
  const add = (
    position: number[] | Float32Array,
    uv: number[] | Float32Array,
    index: number[],
    map: Texture | null,
    more: { clear?: boolean; tint?: string } = {},
  ) => {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(Float32Array.from(position), 3));
    geo.setAttribute('uv', new BufferAttribute(Float32Array.from(uv), 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    const material: Material = new MeshLambertMaterial({
      map,
      color: more.tint ?? '#ffffff',
      transparent: !!more.clear,
      depthWrite: !more.clear,
      side: more.clear ? DoubleSide : undefined,
    });
    const mesh = new Mesh(geo, material);
    gone.push(geo, material);
    group.add(mesh);
    return mesh;
  };
  /* 皮膚：只要脖子以上；貼圖接縫兩邊的方向一樣 */
  const skin = t.parts[0] as RealTable['parts'][number];
  const low = joint('neck').y - 0.08;
  const index: number[] = [];
  const deep = insideMouth(t);
  for (let i = skin.from * 3; i < skin.to * 3; i += 3) {
    const v = [0, 1, 2].map((k) => t.triangles[i + k] as number);
    if (v.every((c) => (g.points[at(c) + 1] as number) > low)) index.push(...v);
  }
  const body = new Float32Array(t.corner.length * 3);
  for (let i = 0; i < t.corner.length; i++) body.set(g.points.subarray(at(i), at(i) + 3), i * 3);
  const face = add(body, t.uv, index, skinTexture(s, look.skin ?? ''));
  const normal = face.geometry.getAttribute('normal') as BufferAttribute;
  const sum = new Float32Array(t.count * 3);
  for (let i = 0; i < t.corner.length; i++)
    for (let k = 0; k < 3; k++)
      sum[at(i) + k] = (sum[at(i) + k] as number) + normal.getComponent(i, k);
  for (let i = 0; i < t.corner.length; i++) {
    const n = new Vector3(sum[at(i)], sum[at(i) + 1], sum[at(i) + 2]).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  /* 眼睛 */
  const balls: { c: Vector3; r: number }[] = [];
  for (const side of ['L', 'R']) {
    const p = t.parts.find((v) => v.name === `eye${side}`) as RealTable['parts'][number];
    const c = joint(`eye.${side}`);
    let r = 0;
    for (let i = p.from * 3; i < p.to * 3; i++)
      r = Math.max(
        r,
        c.distanceTo(new Vector3().fromArray(g.points, at(t.triangles[i] as number))),
      );
    balls.push({ c, r });
    for (const [size, most, map] of [
      [0.985, 1.75, whiteTexture()],
      [0.99, IRIS, irisReal(...(look.iris ?? ['#4a3122', '#7a5236']), 1, true)],
    ] as const) {
      const b = ball(c, r * size, most, 12, 28);
      add(b.position, b.uv, b.index, map);
    }
  }
  /* 眉毛、睫毛 */
  for (const name of [look.brow ?? 'brow1', look.lash ?? 'lash1']) {
    const card = t.cards.find((c) => c.name === name);
    const map = card && hairCard(name);
    if (!card || !map) continue;
    const used = [...new Set(t.cardFace.subarray(card.from * 3, card.to * 3))];
    const position = used.flatMap((v) =>
      [0, 1, 2].map((k) =>
        [0, 1, 2].reduce(
          (a, q) =>
            a +
            (t.cardBy[v * 6 + q] as number) *
              (g.points[(t.cardOn[v * 3 + q] as number) * 3 + k] as number),
          t.cardBy[v * 6 + 3 + k] as number,
        ),
      ),
    );
    const uv = used.flatMap((v) => [t.cardUv[v * 2] as number, t.cardUv[v * 2 + 1] as number]);
    const list = [...t.cardFace.subarray(card.from * 3, card.to * 3)].map((v) => used.indexOf(v));
    add(position, uv, list, map, { clear: true, tint: look.hair ?? '#2a1d18' });
  }

  /* 轉頭：繞著兩眼中間往後一點 */
  const pivot = middle.clone().add(new Vector3(0, 0, -wide));
  const turned = new Group();
  group.position.copy(pivot).negate();
  turned.position.copy(pivot);
  if (look.turn) turned.rotation.set(...look.turn);
  turned.add(group);
  const scene = new Scene();
  scene.background = new Color('#c9ced6');
  const sun = new DirectionalLight('#ffffff', 1.5);
  sun.position.set(0.5, 0.8, 1.6);
  scene.add(turned, sun, new AmbientLight('#ffffff', 2));
  const camera = new PerspectiveCamera(15.5, 1, 0.1, 10);
  camera.position.set(middle.x, middle.y - wide * 0.25, middle.z + wide * 16);
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setSize(px, px, false);
  renderer.render(scene, camera);
  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = px;
  canvas.getContext('2d')?.drawImage(renderer.domElement, 0, 0);
  for (const v of gone) v.dispose();
  renderer.dispose();
  renderer.forceContextLoss();

  /* 嘴巴裡面的不算 */
  const shown: number[] = [];
  for (let i = 0; i < index.length; i += 3) {
    const v = index.slice(i, i + 3);
    if (!v.some((c) => deep[t.corner[c] as number])) shown.push(...v);
  }
  const base = (c: number) => new Vector3().fromArray(t.points, at(c));
  const ray = new Raycaster();
  return {
    canvas,
    hit(x, y) {
      ray.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), camera);
      const [hit] = ray.intersectObject(face);
      /* 眼球擋在前面，或打到臉的外面：最靠近的皮膚 */
      const eye = balls
        .map(({ c, r }) => {
          const m = group.localToWorld(c.clone());
          const d = Math.sqrt(ray.ray.distanceSqToPoint(m));
          return d < r ? ray.ray.origin.distanceTo(m) - Math.sqrt(r * r - d * d) : Infinity;
        })
        .reduce((a, b) => Math.min(a, b));
      if (hit?.face && hit.distance < eye) {
        const { a, b, c } = hit.face;
        const [p, q, r] = [a, b, c].map((v) =>
          group.localToWorld(new Vector3().fromArray(body, v * 3)),
        ) as [Vector3, Vector3, Vector3];
        const w = Triangle.getBarycoord(hit.point, p, q, r, new Vector3());
        if (!w) return null;
        return base(a)
          .multiplyScalar(w.x)
          .addScaledVector(base(b), w.y)
          .addScaledVector(base(c), w.z)
          .toArray();
      }
      let [best, near] = [-1, Infinity];
      const aim = eye < Infinity ? ray.ray.at(eye, new Vector3()) : null;
      for (const c of shown) {
        const p = group.localToWorld(new Vector3().fromArray(body, c * 3));
        const d = aim ? p.distanceToSquared(aim) : ray.ray.distanceSqToPoint(p);
        if (d < near) [best, near] = [c, d];
      }
      return near < (wide * 0.35) ** 2 ? base(best).toArray() : null;
    },
    nearest(p) {
      const v = new Vector3(...(p as [number, number, number]));
      let out: SkinSpot = [0, 0, 0, 1, 0];
      let near = Infinity;
      const tri = new Triangle();
      const spot = new Vector3();
      for (let i = 0; i < shown.length; i += 3) {
        const [a, b, c] = [shown[i], shown[i + 1], shown[i + 2]] as [number, number, number];
        tri.set(base(a), base(b), base(c));
        tri.closestPointToPoint(v, spot);
        const d = spot.distanceToSquared(v);
        if (d >= near) continue;
        const w = tri.getBarycoord(spot, new Vector3());
        if (!w) continue;
        near = d;
        out = [
          t.corner[a] as number,
          t.corner[b] as number,
          t.corner[c] as number,
          Number(w.x.toFixed(3)),
          Number(w.y.toFixed(3)),
        ];
      }
      return out;
    },
  };
}
