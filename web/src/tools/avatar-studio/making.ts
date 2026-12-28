/**
 * 「建模過程」短片：線框 → 越來越細 → 塑形 → 上色 → 動起來。
 *
 * 前面幾步是真的把這個角色減成幾百、幾千個面（thin.ts）再畫成線框，不是貼圖做的效果。
 * 每換一步，一條亮線從腳底掃到頭頂：線的下面是新的、上面是舊的。
 * 兩邊各畫一次再切開來拼，所以著色程式不用為這支短片多寫東西。
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh as Model,
  ShaderMaterial,
  Vector3,
} from 'three';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import type { AvatarDoc, Motion } from './model';
import { frozen } from './modeling';
import type { Camera3 } from './stage';
import { actName, MAKING_STEP } from './strings';
import type { Studio } from './studio';
import { type Mesh, thin } from './thin';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** 線框的三個細度 */
const LEVELS = [1600, 4000, 11_000] as const;
/** 幾步：三種線框、塑形、上色 */
const STEPS = LEVELS.length + 2;
/** 一步裡面，亮線掃過佔多少；剩下的停著看 */
const SWEEP = 0.72;
/** 線框階段：臉不用留太多，不然身體只剩幾片 */
const EVEN = { Face: 2, Hair: 0.8, Body: 1.2, Accessory: 1.2 };

const CLAY_VERTEX = /* glsl */ `
varying vec3 vN;
varying vec3 vP;
void main() {
  vN = normalMatrix * normal;
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  vP = p.xyz;
  gl_Position = projectionMatrix * p;
}`;
const CLAY_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uFlat;
uniform float uLit;
varying vec3 vN;
varying vec3 vP;
void main() {
  vec3 f = normalize(cross(dFdx(vP), dFdy(vP)));
  if (f.z < 0.0) f = -f;
  vec3 n = normalize(vN);
  if (dot(n, f) < 0.0) n = -n;
  n = normalize(mix(n, f, uFlat));
  float key = max(0.0, dot(n, normalize(vec3(-0.45, 0.6, 0.75))));
  float fill = 0.5 + 0.5 * n.y;
  float rim = pow(1.0 - max(0.0, n.z), 3.0);
  float light = 0.46 + 0.16 * fill + 0.44 * key + 0.12 * rim;
  gl_FragColor = vec4(uColor * mix(1.0, light, uLit), 1.0);
}`;

export interface Making {
  build: number;
  dance: number;
  motion: Motion;
  words: boolean;
}
export const makingSeconds = (m: Making): number => m.build + m.dance;

const geometry = (list: readonly Mesh[]): BufferGeometry => {
  const size = list.reduce((s, m) => s + m.position.length, 0);
  const position = new Float32Array(size);
  const normal = new Float32Array(size);
  const index = new Uint32Array(list.reduce((s, m) => s + m.index.length, 0));
  let [p, i] = [0, 0];
  for (const m of list) {
    position.set(m.position, p);
    normal.set(m.normal, p);
    for (const v of m.index) index[i++] = v + p / 3;
    p += m.position.length;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('normal', new BufferAttribute(normal, 3));
  g.setIndex(new BufferAttribute(index, 1));
  return g;
};
/** 每條邊只畫一次 */
function edges(g: BufferGeometry): Float32Array {
  const p = (g.getAttribute('position') as BufferAttribute).array;
  const index = g.getIndex()?.array ?? [];
  const seen = new Set<number>();
  const n = p.length / 3;
  const out: number[] = [];
  for (let i = 0; i < index.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const a = index[i + k] as number;
      const b = index[i + ((k + 1) % 3)] as number;
      const key = Math.min(a, b) * n + Math.max(a, b);
      if (seen.has(key)) continue;
      seen.add(key);
      for (const v of [a, b])
        out.push(p[v * 3] as number, p[v * 3 + 1] as number, p[v * 3 + 2] as number);
    }
  return Float32Array.from(out);
}
const light = (hex: string): boolean => {
  const c = new Color(hex).convertLinearToSRGB();
  return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.45;
};
const ease = (t: number) => t * t * (3 - 2 * t);

/** 一步：畫什麼、幾個面 */
interface Step {
  group: Group;
  faces: number;
}
export interface Film {
  /** 從鏡頭 home 看，畫第 at 秒；畫完鏡頭回到 home */
  draw(ctx: Ctx, w: number, h: number, at: number, back: string | null, home: Camera3): void;
  dispose(): void;
}
/** 先把每一步的模型做好。m 的動作的第一刻就是前面幾步的姿勢，跳起來才接得上 */
export async function createFilm(studio: Studio, d: AvatarDoc, m: Making): Promise<Film> {
  const { stage } = studio;
  const beat = studio.beat(m.motion, d);
  /* 整數圈：短片重播時接得起來 */
  const loops = Math.max(1, Math.round(m.dance / beat));
  const act = (t: number) => studio.move(m.motion, t, m.dance / loops, d);
  act(0);
  const box = stage.box();
  const [low, high] = box ? [box.min.y, box.max.y] : [0, 170];
  const whole = frozen(
    {
      Face: stage.parts('head'),
      Hair: stage.parts('hair'),
      Body: stage.parts('wear'),
      Accessory: [...stage.parts('gear'), ...stage.parts('held')],
    },
    studio.bones(),
    EVEN,
  );
  studio.rest(d);
  const made: Step[] = [];
  const used: { dispose(): void }[] = [];
  const wires: LineMaterial[] = [];
  const clays: ShaderMaterial[] = [];
  const add = (list: readonly Mesh[], wire: boolean, flat: number) => {
    const g = geometry(list);
    const clay = new ShaderMaterial({
      vertexShader: CLAY_VERTEX,
      fragmentShader: CLAY_FRAGMENT,
      side: DoubleSide,
      polygonOffset: wire,
      polygonOffsetFactor: 1.5,
      polygonOffsetUnits: 2,
      uniforms: {
        uColor: { value: new Color().setRGB(0.83, 0.85, 0.89) },
        uFlat: { value: flat },
        uLit: { value: 1 },
      },
    });
    const group = new Group();
    /* 公尺 → 舞台的公分 */
    group.scale.setScalar(100);
    const solid = new Model(g, clay);
    solid.frustumCulled = false;
    group.add(solid);
    used.push(g, clay);
    clays.push(clay);
    if (wire) {
      const lines = new LineSegmentsGeometry();
      lines.setPositions(edges(g));
      const ink = new LineMaterial({ linewidth: 1, transparent: true });
      const web = new LineSegments2(lines, ink);
      web.frustumCulled = false;
      group.add(web);
      used.push(lines, ink);
      wires.push(ink);
    }
    made.push({ group, faces: (g.getIndex()?.count ?? 0) / 3 });
  };
  for (const n of LEVELS) {
    const list = (await thin(whole, n)).filter((v): v is Mesh => !!v);
    add(list, true, 1);
  }
  add(whole, false, 0);

  /** 第 step 步的樣子；-1＝還沒有東西 */
  const paint = (
    ctx: Ctx,
    w: number,
    h: number,
    step: number,
    back: string | null,
    from: number,
    to: number,
  ) => {
    if (step < 0 || to <= from) return;
    const group = made[step]?.group;
    if (group) {
      const pale = !back || light(back);
      wires.forEach((v, i) => {
        v.linewidth = (Math.max(w, h) / 900) * ([1.7, 1.25, 0.85][i] as number);
        v.resolution.set(w, h);
        v.color.set(pale ? '#2f4270' : '#9fd0ff');
        v.opacity = [1, 0.85, 0.6][i] as number;
      });
      /* 第一步只有線：面塗成底色，後面的線才會被擋住 */
      const first = clays[0] as ShaderMaterial;
      (first.uniforms.uLit as { value: number }).value = 0;
      (first.uniforms.uColor as { value: Color }).value
        .set(back ?? '#ffffff')
        .convertLinearToSRGB();
      first.colorWrite = !!back;
      stage.sketch(group);
    } else stage.sketch(null);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath();
    ctx.rect(0, from, w, to - from);
    ctx.clip();
    stage.shoot(ctx, w, h);
    ctx.restore();
    stage.sketch(null);
  };
  const write = (ctx: Ctx, w: number, h: number, step: number, back: string | null) => {
    const size = Math.round(Math.max(14, Math.min(w, h) * 0.042));
    const x = size;
    const y = h - size;
    const dark = !back || light(back);
    const n = made[step]?.faces;
    const title = step >= STEPS ? actName(m.motion, d.track) : (MAKING_STEP[step] as string);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.lineJoin = 'round';
    ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.92)' : 'rgba(14,18,30,0.85)';
    ctx.fillStyle = dark ? '#24304d' : '#f2f6ff';
    const line = (text: string, at: number, px: number, weight: number) => {
      ctx.font = `${weight} ${px}px "Noto Sans TC", sans-serif`;
      ctx.lineWidth = px * 0.28;
      ctx.strokeText(text, x, at);
      ctx.fillText(text, x, at);
    };
    if (n) line(`${n.toLocaleString('zh-TW')} 面`, y, size * 0.72, 500);
    line(title, n ? y - size * 1.05 : y, size, 700);
    ctx.restore();
  };

  return {
    draw(ctx, w, h, at, back, home) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (back) {
        ctx.fillStyle = back;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
      const building = at < m.build;
      const turn = act(building ? 0 : (((at - m.build) / m.dance) * loops) % 1);
      /* 前面幾步剛好繞一圈，回到原本的角度才開始動 */
      const spin = building ? (1 - ease(Math.max(0, at / m.build))) * -360 : turn;
      stage.setCamera({ ...home, yaw: home.yaw + spin });
      const s = building ? Math.min(STEPS - 1, Math.floor((at / m.build) * STEPS)) : STEPS;
      const inside = building ? (at / m.build) * STEPS - s : 1;
      const k = Math.min(1, inside / SWEEP);
      if (k >= 1) paint(ctx, w, h, Math.min(s, STEPS - 1), back, 0, h);
      else {
        const [top, foot] = [high + 3, low - 2].map(
          (y) => stage.project(new Vector3(home.at[0], y, home.at[2])).y * h,
        ) as [number, number];
        const y = Math.round(Math.min(h, Math.max(0, foot + (top - foot) * ease(k))));
        paint(ctx, w, h, s - 1, back, 0, y);
        paint(ctx, w, h, s, back, y, h);
        const thick = Math.max(2, h / 260);
        const glow = ctx.createLinearGradient(0, y - thick * 6, 0, y + thick * 6);
        glow.addColorStop(0, 'rgba(64,196,255,0)');
        glow.addColorStop(0.5, 'rgba(64,196,255,0.55)');
        glow.addColorStop(1, 'rgba(64,196,255,0)');
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = glow;
        ctx.fillRect(0, y - thick * 6, w, thick * 12);
        ctx.fillStyle = '#d6f4ff';
        ctx.fillRect(0, y - thick / 2, w, thick);
        ctx.restore();
      }
      if (m.words) write(ctx, w, h, s, back);
      stage.setCamera(home);
    },
    dispose() {
      for (const v of used) v.dispose();
    },
  };
}
