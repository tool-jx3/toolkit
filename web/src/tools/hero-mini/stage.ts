/** 畫面：光、鏡頭、上色。形狀由 figure.ts 做好交過來。 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  Vector3,
} from 'three';
import type { Meshed } from '@/core/sdf';
import { createOrbitView } from '@/core/three';
import { TONES, type Tone } from './kit';
import type { Finish } from './model';
import type { Colors } from './presets';

const mix = (a: Color, b: Color, t: number) => a.clone().lerp(b, t);
/** 每一種部位的顏色與光澤 */
export function toneColors(c: Colors, finish: Finish): Record<Tone, Color> {
  if (finish !== 'paint') {
    const v = new Color(finish === 'resin' ? '#aab0b6' : '#a9713c');
    return Object.fromEntries(TONES.map((t) => [t, v])) as Record<Tone, Color>;
  }
  const g = (v: string) => new Color(v);
  const black = g('#14141a');
  const skin = g(c.skin);
  return {
    skin,
    hair: g(c.hair),
    main: g(c.main),
    second: g(c.second),
    leather: g(c.leather),
    metal: g(c.metal),
    trim: g(c.trim),
    wood: g(c.wood),
    light: g(c.light),
    dark: mix(g(c.leather), black, 0.62),
    glow: g(c.glow),
    eye: g(c.eye),
    lips: mix(skin, g('#a02c3c'), 0.38),
    base: g(c.base),
    ground: g(c.ground),
    plant: g('#5f8a3e'),
  };
}
/** 頂點的顏色：縫隙暗一點，像上過洗漬 */
export function paint(m: Meshed['mesh'], c: Colors, finish: Finish, deep = 0.62): Float32Array {
  const list = toneColors(c, finish);
  const table = TONES.map((t) => [list[t].r, list[t].g, list[t].b] as const);
  const n = m.tone.length;
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) out.set(table[m.tone[i] as number] ?? [1, 1, 1], i * 3);
  if (finish === 'paint') soften(m, out);
  for (let i = 0; i < n; i++) {
    const k = 1 - deep + (deep * (m.shade[i] as number)) / 255;
    for (let j = 0; j < 3; j++) out[i * 3 + j] = (out[i * 3 + j] as number) * k;
  }
  return out;
}
/** 眼睛、嘴唇很小，抹開就糊了 */
const SHARP = TONES.map((t) => t === 'eye' || t === 'lips' || t === 'dark' || t === 'light');
/** 兩種顏色的交界照格子走會有鋸齒：只在交界的地方和旁邊的點平均 */
function soften({ tone, index }: Meshed['mesh'], color: Float32Array): void {
  const n = tone.length;
  let edge = new Uint8Array(n);
  for (let round = 0; round < 2; round++) {
    const sum = new Float32Array(n * 3);
    const count = new Uint8Array(n);
    const next = edge.slice();
    for (let i = 0; i < index.length; i += 3)
      for (let e = 0; e < 3; e++) {
        const a = index[i + e] as number;
        const b = index[i + ((e + 1) % 3)] as number;
        if (SHARP[tone[a] as number] || SHARP[tone[b] as number]) continue;
        if (tone[a] === tone[b] && !edge[a] && !edge[b]) continue;
        next[a] = next[b] = 1;
        for (let j = 0; j < 3; j++) {
          sum[a * 3 + j] = (sum[a * 3 + j] as number) + (color[b * 3 + j] as number);
          sum[b * 3 + j] = (sum[b * 3 + j] as number) + (color[a * 3 + j] as number);
        }
        count[a] = (count[a] as number) + 1;
        count[b] = (count[b] as number) + 1;
      }
    for (let i = 0; i < n; i++) {
      const c = count[i] as number;
      if (!c) continue;
      for (let j = 0; j < 3; j++)
        color[i * 3 + j] = ((color[i * 3 + j] as number) + (sum[i * 3 + j] as number) / c) / 2;
    }
    edge = next;
  }
}
export function geometryOf(m: Meshed['mesh']): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(m.position, 3));
  g.setAttribute('normal', new BufferAttribute(m.normal, 3));
  g.setIndex(new BufferAttribute(m.index, 1));
  return g;
}

export interface MiniView {
  yaw: number;
  pitch: number;
  zoom: number;
}
export type MiniStage = ReturnType<typeof createStage>;

export function createStage(canvas: HTMLCanvasElement) {
  const view = createOrbitView(canvas, {
    width: 600,
    height: 800,
    fov: 22,
    near: 1,
    far: 4000,
    position: [40, 50, 120],
    logarithmicDepth: false,
  });
  const { scene, camera, controls, renderer } = view;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  controls.enablePan = false;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = 1.72;
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.06,
  });
  const mesh = new Mesh(new BufferGeometry(), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  scene.add(new HemisphereLight('#eaf1ff', '#6a5c4e', 1.55));
  const key = new DirectionalLight('#fff1de', 2.7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = 0.12;
  key.shadow.bias = -0.0006;
  scene.add(key, key.target);
  const rim = new DirectionalLight('#a9c4ff', 1.5);
  scene.add(rim, rim.target);

  let now: Meshed | null = null;
  let look: { colors: Colors; finish: Finish } | null = null;
  let sun = -35;
  /** 剛好放得下整個棋子的球 */
  let fit = { y: 18, r: 24 };
  let turned = 0;
  const target = new Vector3();

  const light = () => {
    const a = (sun * Math.PI) / 180;
    const { y, r } = fit;
    key.position.set(Math.sin(a) * r * 3, y + r * 2.6, Math.cos(a) * r * 3);
    key.target.position.set(0, y, 0);
    rim.position.set(-Math.sin(a) * r * 3, y + r, -Math.cos(a) * r * 3);
    rim.target.position.set(0, y, 0);
    const s = key.shadow.camera;
    s.left = s.bottom = -r * 1.15;
    s.right = s.top = r * 1.15;
    s.near = r;
    s.far = r * 7;
    s.updateProjectionMatrix();
    view.invalidate();
  };
  const tint = () => {
    if (!now || !look) return;
    material.roughness = look.finish === 'bronze' ? 0.34 : 0.62;
    material.metalness = look.finish === 'bronze' ? 0.75 : 0.06;
    mesh.geometry.setAttribute(
      'color',
      new BufferAttribute(paint(now.mesh, look.colors, look.finish), 3),
    );
    view.invalidate();
  };
  /** 正好看得到整個棋子的距離（zoom＝1） */
  const whole = () => {
    const half = Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect * 1.12);
    return (fit.r * 1.04) / half;
  };
  let zoomed = 1;
  const read = (): MiniView => {
    const d = camera.position.clone().sub(controls.target);
    const len = d.length() || 1;
    return {
      yaw: (Math.atan2(d.x, d.z) * 180) / Math.PI,
      pitch: (Math.asin(d.y / len) * 180) / Math.PI,
      zoom: whole() / len,
    };
  };
  const aim = (v: MiniView) => {
    const damp = controls.enableDamping;
    controls.enableDamping = false;
    controls.update();
    const [a, b] = [(v.yaw * Math.PI) / 180, (v.pitch * Math.PI) / 180];
    const d = whole() / v.zoom;
    zoomed = v.zoom;
    /* 拉近時看上半身 */
    target.set(0, fit.y + fit.r * 0.42 * Math.min(1, Math.max(0, (v.zoom - 1) / 1.6)), 0);
    controls.target.copy(target);
    camera.position.set(
      target.x + Math.sin(a) * Math.cos(b) * d,
      target.y + Math.sin(b) * d,
      target.z + Math.cos(a) * Math.cos(b) * d,
    );
    controls.minDistance = whole() / 6;
    controls.maxDistance = whole() / 0.5;
    controls.update();
    controls.enableDamping = damp;
    view.invalidate();
  };
  return {
    view,
    get zoomed() {
      return zoomed;
    },
    setMesh(m: Meshed) {
      const keep = now ? read() : null;
      now = m;
      const old = mesh.geometry;
      mesh.geometry = geometryOf(m.mesh);
      old.dispose();
      const { low, high } = m.stats;
      const wide = Math.max(high[0], -low[0], high[2], -low[2]);
      const tall = high[1] - Math.min(0, low[1]);
      /* 長的武器不要讓整個人變太小 */
      const next = { y: tall * 0.5, r: Math.max(tall * 0.53, Math.min(wide * 1.05, tall * 0.8)) };
      const jump = Math.abs(next.r - fit.r) / fit.r > 0.02;
      if (jump) fit = next;
      tint();
      light();
      if (keep && jump) aim(keep);
      return !keep;
    },
    setLook(colors: Colors, finish: Finish) {
      look = { colors, finish };
      tint();
    },
    setSun(v: number) {
      sun = v;
      light();
    },
    getView: read,
    setView: aim,
    /** 自動轉 */
    spin(deg: number) {
      turned = deg;
      mesh.rotation.y = (deg * Math.PI) / 180;
      view.invalidate();
    },
    /** 畫一張到 ctx（透明；底色由呼叫端先塗） */
    shoot(
      ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
      w: number,
      h: number,
      turn = 0,
    ) {
      const was = turned;
      mesh.rotation.y = ((was + turn) * Math.PI) / 180;
      view.setSize(w, h);
      view.render();
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(canvas, 0, 0, w, h);
      ctx.restore();
      mesh.rotation.y = (was * Math.PI) / 180;
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
      key.dispose();
      view.dispose();
    },
  };
}
