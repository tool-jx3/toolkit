/** 畫面：一組骨頭、好幾塊模型，卡通上色。React 只呼叫這裡的方法。 */
import {
  Bone,
  Box3,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  DirectionalLight,
  Group,
  Matrix4,
  Mesh,
  PCFShadowMap,
  Points,
  ShaderMaterial,
  ShadowMaterial,
  Skeleton,
  SkinnedMesh,
  Vector2,
  Vector3,
} from 'three';
import { createOrbitView } from '@/core/three';
import { bendAmounts, bendingShadow } from './bend';
import { rgb } from './color';
import type { Geo } from './mesh';
import { BONES, type Rig, type Skin } from './rig';
import { lineMaterial, type Paint, type ToonShared, toonMaterial } from './toon';

/** 一塊模型：形狀、跟著哪些骨頭、怎麼上色 */
export interface Part {
  id: string;
  geo: Geo;
  skin: Skin;
  paint: Paint;
  /** 風吹得動多少（0～1），一個點一個 */
  sway?: Float32Array;
  /** 抬腿時往大腿貼多少（公分），一個點一個 */
  drape?: Float32Array;
}
export interface Camera3 {
  yaw: number;
  pitch: number;
  /** 看多高的範圍（公分） */
  span: number;
  /** 看哪裡 */
  at: [number, number, number];
  fov: number;
}
interface Item {
  mesh: SkinnedMesh;
  line: SkinnedMesh | null;
}
export type AvatarStage = ReturnType<typeof createStage>;
const RAD = Math.PI / 180;

function geometryOf(p: Part): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(p.geo.position, 3));
  g.setAttribute('normal', new BufferAttribute(p.geo.normal, 3));
  g.setAttribute('uv', new BufferAttribute(p.geo.uv, 2));
  g.setAttribute('skinIndex', new BufferAttribute(p.skin.bones, 4));
  g.setAttribute('skinWeight', new BufferAttribute(p.skin.weights, 4));
  g.setAttribute(
    'sway',
    new BufferAttribute(p.sway ?? new Float32Array(p.geo.position.length / 3), 1),
  );
  const bend = new Float32Array((p.geo.position.length / 3) * 2);
  bendAmounts(p.skin, p.geo.normal).forEach((v, i) => {
    bend[i * 2] = v;
    bend[i * 2 + 1] = p.drape?.[i] ?? 0;
  });
  g.setAttribute('bend', new BufferAttribute(bend, 2));
  if (p.geo.tangent) g.setAttribute('tan4', new BufferAttribute(p.geo.tangent, 4));
  if (p.geo.shade) g.setAttribute('shade4', new BufferAttribute(p.geo.shade, 4));
  g.setIndex(new BufferAttribute(p.geo.index, 1));
  return g;
}

export function createStage(canvas: HTMLCanvasElement) {
  const view = createOrbitView(canvas, {
    width: 600,
    height: 800,
    fov: 24,
    near: 4,
    far: 3000,
    position: [0, 90, 400],
    logarithmicDepth: false,
    colorPipeline: 'legacy',
  });
  const { scene, camera, controls, renderer } = view;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  controls.enableDamping = false;
  controls.minDistance = 20;
  controls.maxDistance = 1600;
  const root = new Group();
  scene.add(root);
  const bones = BONES.map(() => {
    const b = new Bone();
    b.matrixAutoUpdate = false;
    b.matrixWorldAutoUpdate = false;
    return b;
  });
  const skeleton = new Skeleton(
    bones,
    BONES.map(() => new Matrix4()),
  );
  const sun = new DirectionalLight('#ffffff', 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 1.2;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.35;
  scene.add(sun, sun.target);

  const shared: ToonShared = {
    uSun: { value: new Vector3(0, 0, 1) },
    uTone: { value: { x: 0.5, y: 0.035, z: 0.1, w: 0 } },
    uWind: { value: { x: 0, y: 0, z: 0, w: 0 } },
    uLine: { value: { x: 0.11, y: 0.55, z: 2.6, w: 0 } },
    uView: { value: new Vector2(600, 800) },
    uGray: { value: 0 },
  };
  const floor = new Mesh(
    new CircleGeometry(400, 48),
    new ShadowMaterial({ opacity: 0.22, color: '#26304a' }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.visible = false;
  scene.add(floor);
  /** 鏡頭的右、上、朝鏡頭 */
  const axes = (yaw: number, pitch: number): [Vector3, Vector3, Vector3] => {
    const [a, b] = [yaw * RAD, pitch * RAD];
    const z = new Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
    const x = new Vector3(Math.cos(a), 0, -Math.sin(a));
    return [x, z.clone().cross(x), z];
  };
  /* 編輯用的點：看得到、照片裡沒有 */
  const dots = new Points(
    new BufferGeometry(),
    new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { uPx: { value: 1 } },
      vertexShader:
        'attribute float size; attribute vec3 tint; uniform float uPx; varying vec3 vC; void main() { vC = tint; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); gl_PointSize = size * uPx; }',
      fragmentShader:
        'varying vec3 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(mix(vC, vec3(1.0), smoothstep(0.6, 0.68, r)), 0.92 * smoothstep(1.0, 0.88, r)); }',
    }),
  );
  dots.renderOrder = 99;
  dots.frustumCulled = false;
  dots.visible = false;
  scene.add(dots);
  const slots = new Map<string, Map<string, { part: Part; item: Item }>>();
  let lines = true;
  let drawn: Group | null = null;
  let sunAt = { yaw: -30, pitch: 38 };
  let bounds = { y: 86, r: 100 };

  const drop = (i: Item) => {
    for (const m of [i.mesh, i.line]) {
      if (!m) continue;
      m.removeFromParent();
      (m.material as { dispose(): void }).dispose();
    }
    i.mesh.geometry.dispose();
  };
  const plainShadow = bendingShadow();
  const build = (p: Part): Item => {
    const g = geometryOf(p);
    const mesh = new SkinnedMesh(g, toonMaterial(p.paint, shared));
    /* 照貼圖切的，影子也要切，不能和別人共用 */
    mesh.customDepthMaterial = p.paint.map && p.paint.cut ? bendingShadow() : plainShadow;
    mesh.bindMode = 'detached';
    mesh.bind(skeleton, new Matrix4());
    mesh.frustumCulled = false;
    mesh.castShadow = p.paint.cast ?? (!p.paint.flat && (p.paint.alpha ?? 1) === 1 && !p.paint.see);
    mesh.receiveShadow = true;
    mesh.renderOrder = p.paint.order ?? 0;
    mesh.name = p.id;
    root.add(mesh);
    let line: SkinnedMesh | null = null;
    const k = p.paint.line ?? 1;
    if (k > 0 && !p.paint.flat) {
      line = new SkinnedMesh(g, lineMaterial(p.paint, shared));
      line.bindMode = 'detached';
      line.bind(skeleton, new Matrix4());
      line.frustumCulled = false;
      line.visible = lines;
      root.add(line);
    }
    return { mesh, line };
  };

  /** 形狀一樣、只換顏色：不用重新送形狀 */
  const dye = (i: Item, p: Part): Item => {
    if (!!i.line !== ((p.paint.line ?? 1) > 0 && !p.paint.flat)) {
      const { visible } = i.mesh;
      drop(i);
      const made = build(p);
      made.mesh.visible = visible;
      return made;
    }
    (i.mesh.material as { dispose(): void }).dispose();
    i.mesh.material = toonMaterial(p.paint, shared);
    i.mesh.castShadow = p.paint.cast ?? (!p.paint.flat && (p.paint.alpha ?? 1) === 1);
    i.mesh.renderOrder = p.paint.order ?? 0;
    if (i.line) {
      (i.line.material as { dispose(): void }).dispose();
      i.line.material = lineMaterial(p.paint, shared);
    }
    return i;
  };

  const light = () => {
    const a = sunAt.yaw * RAD;
    const b = sunAt.pitch * RAD;
    const d = new Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
    sun.position.set(0, bounds.y, 0).addScaledVector(d, 400);
    sun.target.position.set(0, bounds.y, 0);
    sun.target.updateMatrixWorld();
    const s = sun.shadow.camera;
    s.left = s.bottom = -bounds.r;
    s.right = s.top = bounds.r;
    s.near = 100;
    s.far = 700;
    s.updateProjectionMatrix();
    worldSun.copy(d);
    view.invalidate();
  };
  const worldSun = new Vector3(0, 0, 1);

  const hooks: { before: ((eye: Vector3) => void) | null } = { before: null };
  const render = () => {
    camera.updateMatrixWorld();
    hooks.before?.(camera.position);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    shared.uSun.value.copy(worldSun).transformDirection(camera.matrixWorldInverse);
    shared.uView.value.set(view.size.width, view.size.height);
    renderer.render(scene, camera);
  };
  const read = (): Camera3 => {
    const d = camera.position.clone().sub(controls.target);
    const len = d.length() || 1;
    return {
      yaw: Math.atan2(d.x, d.z) / RAD,
      pitch: Math.asin(d.y / len) / RAD,
      span: 2 * len * Math.tan((camera.fov * RAD) / 2),
      at: [controls.target.x, controls.target.y, controls.target.z],
      fov: camera.fov,
    };
  };
  const aim = (c: Camera3) => {
    camera.fov = c.fov;
    const d = c.span / (2 * Math.tan((c.fov * RAD) / 2));
    const [a, b] = [c.yaw * RAD, Math.max(-89, Math.min(89, c.pitch)) * RAD];
    controls.target.set(...c.at);
    camera.position.set(
      c.at[0] + Math.sin(a) * Math.cos(b) * d,
      c.at[1] + Math.sin(b) * d,
      c.at[2] + Math.cos(a) * Math.cos(b) * d,
    );
    camera.updateProjectionMatrix();
    controls.update();
    view.invalidate();
  };
  light();

  return {
    view,
    /** 每次畫之前（給鏡頭的位置） */
    hooks,
    camera,
    controls,
    root,
    skeleton,
    shared,
    render,
    /** 換掉一組模型；形狀物件沒變的只換材質 */
    set(slot: string, parts: readonly Part[]) {
      const old = slots.get(slot) ?? new Map();
      const next = new Map<string, { part: Part; item: Item }>();
      for (const p of parts) {
        if (!p.geo.index.length) continue;
        const was = old.get(p.id);
        if (
          was &&
          was.part.geo === p.geo &&
          was.part.paint === p.paint &&
          was.part.skin === p.skin
        ) {
          next.set(p.id, was);
          old.delete(p.id);
          continue;
        }
        if (was) {
          old.delete(p.id);
          if (was.part.geo === p.geo && was.part.skin === p.skin && was.part.sway === p.sway) {
            next.set(p.id, { part: p, item: dye(was.item, p) });
            continue;
          }
          drop(was.item);
        }
        next.set(p.id, { part: p, item: build(p) });
      }
      for (const v of old.values()) drop(v.item);
      slots.set(slot, next);
      view.invalidate();
    },
    parts(slot?: string): Part[] {
      const list = slot ? [slots.get(slot)] : [...slots.values()];
      return list.flatMap((m) => (m ? [...m.values()].map((v) => v.part) : []));
    },
    slot: (name: string) => [...(slots.get(name)?.values() ?? [])],
    show(slot: string, on: boolean) {
      for (const { item } of slots.get(slot)?.values() ?? []) {
        item.mesh.visible = on;
        if (item.line) item.line.visible = on && lines;
      }
      view.invalidate();
    },
    /** 骨頭現在的位置（已經乘上身高與站的地方） */
    pose(rig: Rig, matrices: readonly Matrix4[]) {
      rig.inverse.forEach((m, i) => {
        (skeleton.boneInverses[i] as Matrix4).copy(m);
      });
      matrices.forEach((m, i) => {
        (bones[i] as Bone).matrixWorld.copy(m);
      });
      skeleton.update();
      view.invalidate();
    },
    setBounds(y: number, r: number) {
      bounds = { y, r };
      light();
    },
    setSun(yaw: number, pitch: number) {
      sunAt = { yaw, pitch };
      light();
    },
    setLines(on: boolean, width: number) {
      lines = on;
      shared.uLine.value.x = 0.11 * width;
      shared.uLine.value.y = 0.55 * width;
      shared.uLine.value.z = 2.6 * width;
      for (const m of slots.values())
        for (const { item } of m.values())
          if (item.line) item.line.visible = on && item.mesh.visible;
      view.invalidate();
    },
    setTone(edge: number, soft: number, rim: number) {
      Object.assign(shared.uTone.value, { x: edge, y: soft, z: rim });
      view.invalidate();
    },
    /** 編輯用的點（舞台的座標、公分）；大小是畫面上的 px */
    setDots(list: readonly { p: Vector3; size: number; color: string }[], ratio = 1) {
      const g = new BufferGeometry();
      g.setAttribute(
        'position',
        new BufferAttribute(Float32Array.from(list.flatMap((d) => d.p.toArray())), 3),
      );
      g.setAttribute('size', new BufferAttribute(Float32Array.from(list.map((d) => d.size)), 1));
      g.setAttribute(
        'tint',
        new BufferAttribute(Float32Array.from(list.flatMap((d) => rgb(d.color))), 3),
      );
      dots.geometry.dispose();
      dots.geometry = g;
      dots.material.uniforms.uPx = { value: ratio };
      dots.visible = list.length > 0;
      view.invalidate();
    },
    /** 舞台的座標 → 畫布上的 0～1 與離鏡頭多遠 */
    project(p: Vector3): { x: number; y: number; far: number } {
      camera.updateMatrixWorld();
      const far = -p.clone().applyMatrix4(camera.matrixWorldInverse).z;
      const q = p.clone().project(camera);
      return { x: (q.x + 1) / 2, y: (1 - q.y) / 2, far };
    },
    /** 畫布上的 0～1、離鏡頭 far 公分的那一點 */
    unproject(x: number, y: number, far: number): Vector3 {
      camera.updateMatrixWorld();
      const d = new Vector3(x * 2 - 1, 1 - y * 2, 0.5).unproject(camera).sub(camera.position);
      const ahead = new Vector3();
      camera.getWorldDirection(ahead);
      return camera.position.clone().addScaledVector(d, far / d.dot(ahead));
    },
    setGray(on: boolean) {
      shared.uGray.value = on ? 1 : 0;
      view.invalidate();
    },
    /** 先畫這一組、不畫角色（建模過程的線框）；null＝回到角色 */
    sketch(group: Group | null) {
      if (drawn) scene.remove(drawn);
      drawn = group;
      if (group) scene.add(group);
      root.visible = !group;
      view.invalidate();
    },
    /** 地上的影子 */
    setFloor(on: boolean) {
      floor.visible = on;
      view.invalidate();
    },
    axes,
    /** 模型佔的範圍；給角度時座標是鏡頭的右、上、朝鏡頭 */
    box(yaw = 0, pitch = 0): Box3 | null {
      const [x, y, z] = axes(yaw, pitch);
      const out = new Box3();
      const m = skeleton.boneMatrices;
      if (!m) return null;
      const p = new Vector3();
      for (const s of slots.values())
        for (const { part } of s.values()) {
          const { position } = part.geo;
          const { bones: ids, weights } = part.skin;
          const n = position.length / 3;
          for (let i = 0; i < n; i += 5) {
            p.set(0, 0, 0);
            const [a, b, c] = [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]] as [
              number,
              number,
              number,
            ];
            for (let j = 0; j < 4; j++) {
              const w = weights[i * 4 + j] as number;
              if (!w) continue;
              const k = (ids[i * 4 + j] as number) * 16;
              const e = (o: number) => m[k + o] as number;
              p.x += w * (e(0) * a + e(4) * b + e(8) * c + e(12));
              p.y += w * (e(1) * a + e(5) * b + e(9) * c + e(13));
              p.z += w * (e(2) * a + e(6) * b + e(10) * c + e(14));
            }
            out.expandByPoint(new Vector3(p.dot(x), p.dot(y), p.dot(z)));
          }
        }
      return out.isEmpty() ? null : out;
    },
    setWind(power: number, phase: number, x = 0, z = 0) {
      Object.assign(shared.uWind.value, { x: power, y: phase, z: x, w: z });
      view.invalidate();
    },
    getCamera: read,
    setCamera: aim,
    shoot(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, w: number, h: number) {
      view.setSize(w, h);
      const was = dots.visible;
      dots.visible = false;
      const picked = [...(slots.get('pick')?.values() ?? [])].map((v) => v.item.mesh);
      for (const m of picked) m.visible = false;
      render();
      dots.visible = was;
      for (const m of picked) m.visible = true;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(canvas, 0, 0, w, h);
      ctx.restore();
    },
    dispose() {
      for (const m of slots.values()) for (const v of m.values()) drop(v.item);
      skeleton.dispose();
      sun.dispose();
      dots.geometry.dispose();
      dots.material.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      view.dispose();
    },
  };
}
