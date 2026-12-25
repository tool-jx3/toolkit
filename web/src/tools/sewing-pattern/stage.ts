/** 立體預覽的畫面：人台、布、車縫線、釦子。布的位置由 sim 給。 */
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  Quaternion,
  Raycaster,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from 'three';
import { computeNormals, type Finer, finer, type Lathe } from '@/core/cloth';
import { createOrbitView } from '@/core/three';
import type { Body } from './body';
import type { Print, SewDoc } from './model';
import { PARTS, type PartId } from './pattern';
import type { Garment, Shown, Spot } from './sim';

export interface SewView {
  yaw: number;
  pitch: number;
  zoom: number;
}
const TRIM: readonly PartId[] = ['collar', 'cuff', 'waist'];
const UP = new Vector3(0, 0, 1);

function latheGeometry(l: Lathe, tuck: number): BufferGeometry {
  const G = 40;
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < l.count; i++) {
    const r = l.rows;
    for (let g = 0; g < G; g++) {
      const a = (g / G) * Math.PI * 2;
      pos.push(
        r[i * 4 + 2]! + Math.sin(a) * Math.max(0.05, r[i * 4]! - tuck),
        l.from + i * l.gap,
        r[i * 4 + 3]! + Math.cos(a) * Math.max(0.05, r[i * 4 + 1]! - tuck),
      );
    }
  }
  for (let i = 0; i < l.count - 1; i++)
    for (let g = 0; g < G; g++) {
      const [a, b] = [i * G + g, i * G + ((g + 1) % G)];
      index.push(a, b, a + G, b, b + G, a + G);
    }
  for (const [row, up] of [
    [0, false],
    [l.count - 1, true],
  ] as const) {
    const c = pos.length / 3;
    pos.push(l.rows[row * 4 + 2]!, l.from + row * l.gap, l.rows[row * 4 + 3]!);
    for (let g = 0; g < G; g++) {
      const [a, b] = [row * G + g, row * G + ((g + 1) % G)];
      index.push(c, up ? a : b, up ? b : a);
    }
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  out.setIndex(index);
  out.computeVertexNormals();
  return out;
}
/** 花色：一格重複的小圖 */
export function printCanvas(print: Print, color: string, ink: string): HTMLCanvasElement {
  const n = 128;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, n, n);
  ctx.fillStyle = ink;
  if (print === 'stripe') ctx.fillRect(0, 0, n * 0.4, n);
  if (print === 'gingham') {
    ctx.globalAlpha = 0.5;
    ctx.fillRect(0, 0, n / 2, n);
    ctx.fillRect(0, 0, n, n / 2);
  }
  if (print === 'dots')
    for (const [x, y] of [
      [0.25, 0.25],
      [0.75, 0.75],
    ] as const) {
      ctx.beginPath();
      ctx.arc(x * n, y * n, n * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
  if (print === 'plaid')
    for (const [a, w, o] of [
      [0, 0.34, 0.45],
      [0.5, 0.07, 0.9],
      [0.64, 0.07, 0.9],
    ] as const) {
      ctx.globalAlpha = o;
      ctx.fillRect(a * n, 0, w * n, n);
      ctx.fillRect(0, a * n, n, w * n);
    }
  return c;
}

export type SewStage = ReturnType<typeof createStage>;
export function createStage(canvas: HTMLCanvasElement) {
  const view = createOrbitView(canvas, {
    width: 600,
    height: 800,
    fov: 24,
    near: 1,
    far: 3000,
    position: [60, 20, 300],
    logarithmicDepth: false,
  });
  const { scene, camera, controls, renderer } = view;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  controls.enablePan = false;
  controls.minPolarAngle = 0.2;
  controls.maxPolarAngle = 2.2;
  scene.add(new HemisphereLight('#f2f5ff', '#8d8276', 1.75));
  const key = new DirectionalLight('#fff4e4', 2.3);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  /* 領子翻下來看到的是布的另一面：用 normalBias 會往裡面偏，整片變暗 */
  key.shadow.normalBias = 0;
  key.shadow.bias = -0.0022;
  const rim = new DirectionalLight('#c3d4ff', 0.9);
  scene.add(key, key.target, rim, rim.target);

  const skin = new MeshStandardMaterial({ color: '#c2b8aa', roughness: 0.9 });
  const dolls = new Group();
  const clothes = new Group();
  scene.add(dolls, clothes);
  const cloth = new MeshStandardMaterial({ roughness: 0.92, side: DoubleSide });
  const trim = new MeshStandardMaterial({ roughness: 0.92, side: DoubleSide });
  const cloth2 = cloth.clone();
  const trim2 = trim.clone();
  for (const m of [cloth, trim]) {
    /* 改的部位：另外一份會發一點藍光的材質 */
    m.shadowSide = DoubleSide;
  }
  const glow = new Color('#2f7fd6');
  for (const m of [cloth2, trim2]) {
    m.emissive = glow;
    m.emissiveIntensity = 0.2;
  }
  const thread = new LineBasicMaterial({ color: '#000000', transparent: true, opacity: 0.32 });
  const stitch = new LineSegments(new BufferGeometry(), thread);
  stitch.frustumCulled = false;
  clothes.add(stitch);
  const pearl = new MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.35 });
  const disc = new CylinderGeometry(0.62, 0.62, 0.28, 18).rotateX(Math.PI / 2);
  const buttons = new Group();
  /** 拉鍊、開衩、門襟的邊：沿著中心的一條帶子 */
  const tape = new Mesh(
    new BufferGeometry(),
    new MeshStandardMaterial({ color: '#3a3d47', roughness: 0.6, side: DoubleSide }),
  );
  tape.frustumCulled = false;
  tape.receiveShadow = true;
  const bow = new Group();
  clothes.add(buttons, bow, tape);

  let made: {
    g: Garment;
    fine: Finer;
    /** 細分後的位置與法線 */
    pos: Float32Array;
    nor: Float32Array;
    /** 畫的點 → 細分後的第幾點 */
    src: Uint32Array;
    position: BufferAttribute;
    normal: BufferAttribute;
    meshes: { mesh: Mesh; part: PartId }[];
  } | null = null;
  let body: Body | null = null;
  let bowSize = 0;
  let look: SewDoc | null = null;
  let active: PartId | null = null;
  let texture: CanvasTexture | null = null;
  let fit = { y: -50, r: 90 };

  const materials = () => {
    if (!made || !look) return;
    for (const { mesh, part } of made.meshes) {
      const two = look.two && TRIM.includes(part);
      const lit = part === active;
      mesh.material = two ? (lit ? trim2 : trim) : lit ? cloth2 : cloth;
    }
  };
  const paint = (d: SewDoc) => {
    look = d;
    texture?.dispose();
    texture = null;
    if (d.print !== 'solid') {
      texture = new CanvasTexture(printCanvas(d.print, d.color, d.ink));
      texture.wrapS = texture.wrapT = RepeatWrapping;
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 8;
    }
    /* uv 是放大到胸圍 84 的公分 */
    const bust = body ? scaleNow : 1;
    texture?.repeat.setScalar(1 / Math.max(0.05, d.repeat * bust));
    for (const m of [cloth, cloth2]) {
      m.map = texture;
      m.color.set(texture ? '#ffffff' : d.color);
      m.needsUpdate = true;
    }
    for (const m of [trim, trim2]) m.color.set(d.trim);
    dolls.visible = d.mannequin;
    materials();
    paintBow();
    view.invalidate();
  };
  let scaleNow = 1;
  const paintBow = () => {
    const m = look?.two ? trim : cloth;
    bow.traverse((o) => {
      if (o instanceof Mesh) o.material = m;
    });
  };
  const light = () => {
    const { y, r } = fit;
    key.position.set(-r * 1.4, y + r * 2.2, r * 2.4);
    key.target.position.set(0, y, 0);
    rim.position.set(r * 1.6, y + r, -r * 2.4);
    rim.target.position.set(0, y, 0);
    const s = key.shadow.camera;
    s.left = s.bottom = -r * 1.3;
    s.right = s.top = r * 1.3;
    s.near = r * 0.6;
    s.far = r * 6;
    s.updateProjectionMatrix();
  };
  const whole = () =>
    (fit.r * 1.03) / (Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect * 1.25));
  const read = (): SewView => {
    const d = camera.position.clone().sub(controls.target);
    const len = d.length() || 1;
    return {
      yaw: (Math.atan2(d.x, d.z) * 180) / Math.PI,
      pitch: (Math.asin(d.y / len) * 180) / Math.PI,
      zoom: whole() / len,
    };
  };
  const aim = (v: SewView) => {
    const damp = controls.enableDamping;
    controls.enableDamping = false;
    controls.update();
    const [a, b] = [(v.yaw * Math.PI) / 180, (v.pitch * Math.PI) / 180];
    const d = whole() / v.zoom;
    controls.target.set(0, fit.y, 0);
    camera.position.set(
      Math.sin(a) * Math.cos(b) * d,
      fit.y + Math.sin(b) * d,
      Math.cos(a) * Math.cos(b) * d,
    );
    controls.minDistance = whole() / 6;
    controls.maxDistance = whole() / 0.5;
    controls.update();
    controls.enableDamping = damp;
    view.invalidate();
  };
  const frame = (f: Shown) => {
    if (!made) return;
    const { fine, pos, nor, src, position, normal, g } = made;
    fine.spread(f.x, pos, 3);
    computeNormals(pos, fine.tris, nor);
    const [P, N] = [position.array as Float32Array, normal.array as Float32Array];
    for (let i = 0; i < src.length; i++) {
      const k = src[i]! * 3;
      for (let c = 0; c < 3; c++) {
        P[i * 3 + c] = pos[k + c]!;
        N[i * 3 + c] = nor[k + c]!;
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
    const l = stitch.geometry.getAttribute('position') as BufferAttribute;
    let o = 0;
    for (const line of g.lines)
      for (let i = 1; i < line.length; i++)
        for (const q of [line[i - 1]!, line[i]!]) {
          const k = q * 3;
          l.setXYZ(
            o++,
            pos[k]! + nor[k]! * 0.18,
            pos[k + 1]! + nor[k + 1]! * 0.18,
            pos[k + 2]! + nor[k + 2]! * 0.18,
          );
        }
    l.needsUpdate = true;
    const on = (b: Spot) => {
      const at = new Vector3();
      const n = new Vector3();
      for (let c = 0; c < 3; c++) {
        const k = g.tris[b.t * 3 + c]! * 3;
        at.addScaledVector(new Vector3(pos[k], pos[k + 1], pos[k + 2]), b.w[c]!);
        n.addScaledVector(new Vector3(nor[k], nor[k + 1], nor[k + 2]), b.w[c]!);
      }
      return { at, n: n.normalize() };
    };
    if (g.opening) {
      const { kind, spots } = g.opening;
      const p = tape.geometry.getAttribute('position') as BufferAttribute;
      const all = spots.map(on);
      const wide = kind === 'zip' ? 0.45 : kind === 'slit' ? 0.3 : 0.07;
      all.forEach(({ at, n }, i) => {
        const go = all[Math.min(all.length - 1, i + 1)]!.at.clone().sub(
          all[Math.max(0, i - 1)]!.at,
        );
        const side = go.cross(n).normalize();
        /* 門襟的邊在中心旁邊 1.5 公分；開衩越往下越窄 */
        const shift = kind === 'lap' ? 1.5 : 0;
        const w = kind === 'slit' ? wide * (1.6 - (1.5 * i) / all.length) : wide;
        for (const s of [-1, 1]) {
          const q = at
            .clone()
            .addScaledVector(n, 0.2)
            .addScaledVector(side, shift + s * w);
          p.setXYZ(i * 2 + (s + 1) / 2, q.x, q.y, q.z);
        }
      });
      p.needsUpdate = true;
      tape.geometry.computeVertexNormals();
    }
    g.buttons.forEach((b, i) => {
      const { at, n } = on(b);
      const m = buttons.children[i]!;
      m.position.copy(at).addScaledVector(n, 0.25);
      m.quaternion.copy(new Quaternion().setFromUnitVectors(UP, n));
    });
    if (bow.children.length) {
      /* 領口前面正中間：領子那一片最前面的點 */
      let best = -1;
      let near = -Infinity;
      g.tris.forEach((i, k) => {
        const part = PARTS[g.parts[g.piece[Math.floor(k / 3)]!]!];
        const v = pos[i * 3 + 2]! - Math.abs(pos[i * 3]!) * 1.5;
        if (part === 'collar' && v > near) [near, best] = [v, i];
      });
      if (best >= 0) bow.position.set(0, pos[best * 3 + 1]!, pos[best * 3 + 2]! + 0.9);
    }
    view.invalidate();
  };
  const ray = new Raycaster();
  return {
    view,
    /** bow：蝴蝶結的大小（0＝沒有）；tuck：人台縮進去多少，布才不會被身體戳穿 */
    setBody(b: Body, d: number, scale: number, tuck = 0.45) {
      body = b;
      scaleNow = scale;
      bowSize = d;
      for (const o of [...dolls.children]) {
        (o as Mesh).geometry.dispose();
        dolls.remove(o);
      }
      for (const s of b.solids) {
        const m = new Mesh(latheGeometry(s.shape, tuck), skin);
        const p = b.pose.subarray(s.bone * 8, s.bone * 8 + 8);
        m.quaternion.set(p[0]!, p[1]!, p[2]!, p[3]!);
        m.position.set(p[4]!, p[5]!, p[6]!);
        m.castShadow = m.receiveShadow = true;
        dolls.add(m);
      }
      const keep = read();
      const low = b.floor;
      const next = { y: (b.top + low) / 2, r: ((b.top - low) / 2) * 1.06 };
      const first = fit.r === 90 && fit.y === -50;
      if (Math.abs(next.r - fit.r) > 0.5 || first) {
        fit = next;
        light();
        aim(first ? { yaw: 22, pitch: 4, zoom: 1 } : keep);
      }
    },
    setGarment(g: Garment, f: Shown) {
      for (const m of made?.meshes ?? []) {
        m.mesh.geometry.dispose();
        clothes.remove(m.mesh);
      }
      const fine = finer(g.count, g.tris);
      /* 一個點在不同的片上有不同的布紋位置：每一片各自一份 */
      const ids = new Map<number, number>();
      const src: number[] = [];
      const uv: number[] = [];
      const groups = new Map<PartId, number[]>();
      const many = g.parts.length;
      for (let t = 0; t < g.piece.length; t++) {
        const piece = g.piece[t]!;
        const part = PARTS[g.parts[piece]!]!;
        const list = groups.get(part) ?? [];
        groups.set(part, list);
        const c = [0, 1, 2].map((k): [number, number] => [
          g.uv[t * 6 + k * 2]!,
          g.uv[t * 6 + k * 2 + 1]!,
        ]);
        const mid = (a: number, b: number): [number, number] => [
          (c[a]![0] + c[b]![0]) / 2,
          (c[a]![1] + c[b]![1]) / 2,
        ];
        const [ab, bc, ca] = [mid(0, 1), mid(1, 2), mid(2, 0)];
        /* finer 切出來的四個小三角形的順序 */
        const at = [c[0]!, ab, ca, ab, c[1]!, bc, ca, bc, c[2]!, ab, bc, ca];
        for (let k = 0; k < 12; k++) {
          const p = fine.tris[t * 12 + k]!;
          const id = p * many + piece;
          let n = ids.get(id);
          if (n === undefined) {
            n = src.length;
            ids.set(id, n);
            src.push(p);
            uv.push(at[k]![0], at[k]![1]);
          }
          list.push(n);
        }
      }
      const position = new BufferAttribute(new Float32Array(src.length * 3), 3);
      const normal = new BufferAttribute(new Float32Array(src.length * 3), 3);
      const uvs = new BufferAttribute(new Float32Array(uv), 2);
      made = {
        g,
        fine,
        pos: new Float32Array(fine.count * 3),
        nor: new Float32Array(fine.count * 3),
        src: new Uint32Array(src),
        position,
        normal,
        meshes: [...groups].map(([part, index]) => {
          const geo = new BufferGeometry();
          geo.setAttribute('position', position);
          geo.setAttribute('normal', normal);
          geo.setAttribute('uv', uvs);
          geo.setIndex(index);
          const mesh = new Mesh(geo, cloth);
          mesh.castShadow = mesh.receiveShadow = true;
          mesh.frustumCulled = false;
          mesh.name = part;
          clothes.add(mesh);
          return { mesh, part };
        }),
      };
      stitch.geometry.dispose();
      stitch.geometry = new BufferGeometry();
      const segments = g.lines.reduce((s, l) => s + Math.max(0, l.length - 1), 0);
      stitch.geometry.setAttribute(
        'position',
        new BufferAttribute(new Float32Array(segments * 6), 3),
      );
      tape.geometry.dispose();
      tape.geometry = new BufferGeometry();
      tape.visible = !!g.opening;
      if (g.opening) {
        const many = g.opening.spots.length;
        tape.geometry.setAttribute('position', new BufferAttribute(new Float32Array(many * 6), 3));
        tape.geometry.setIndex(
          Array.from({ length: many - 1 }, (_, i) => [
            i * 2,
            i * 2 + 1,
            i * 2 + 2,
            i * 2 + 1,
            i * 2 + 3,
            i * 2 + 2,
          ]).flat(),
        );
      }
      buttons.clear();
      for (let i = 0; i < g.buttons.length; i++) buttons.add(new Mesh(disc, pearl));
      for (const o of [...bow.children]) {
        (o as Mesh).geometry.dispose();
        bow.remove(o);
      }
      if (bowSize) {
        const ball = (x: number, y: number, sx: number, sy: number, sz: number, turn = 0) => {
          const m = new Mesh(new SphereGeometry(1, 20, 14).scale(sx, sy, sz), cloth);
          m.position.set(x, y, 0);
          m.rotation.z = turn;
          m.castShadow = true;
          bow.add(m);
        };
        const k = bowSize;
        for (const s of [-1, 1]) {
          ball(s * 5.6 * k, 0.5 * k, 5.4 * k, 2.9 * k, 1.1 * k, s * 0.22);
          ball(s * 3.4 * k, -7.5 * k, 1.7 * k, 7.4 * k, 0.45 * k, s * 0.3);
        }
        ball(0, 0, 1.3 * k, 1.6 * k, 1.5 * k);
        paintBow();
      }
      materials();
      frame(f);
    },
    show: frame,
    paint,
    /** 標出正在改的部位 */
    light(part: PartId | null) {
      active = part;
      materials();
      view.invalidate();
    },
    getView: read,
    setView: aim,
    /** 點到哪個部位（畫布上 −1～1 的位置） */
    pick(x: number, y: number): PartId | null {
      if (!made) return null;
      for (const { mesh } of made.meshes) mesh.geometry.computeBoundingSphere();
      ray.setFromCamera(new Vector2(x, y), camera);
      const hit = ray.intersectObjects(
        made.meshes.map((m) => m.mesh),
        false,
      )[0];
      return hit ? (hit.object.name as PartId) : null;
    },
    /** 畫一張到 ctx */
    shoot(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, v?: SewView) {
      const keep = read();
      const lit = active;
      active = null;
      materials();
      view.setSize(w, h);
      if (v) aim(v);
      view.render();
      ctx.drawImage(canvas, x, y, w, h);
      active = lit;
      materials();
      aim(keep);
    },
    dispose() {
      for (const m of made?.meshes ?? []) m.mesh.geometry.dispose();
      stitch.geometry.dispose();
      disc.dispose();
      tape.geometry.dispose();
      (tape.material as MeshStandardMaterial).dispose();
      texture?.dispose();
      for (const m of [skin, cloth, cloth2, trim, trim2, pearl, thread]) m.dispose();
      key.dispose();
      view.dispose();
    },
  };
}
