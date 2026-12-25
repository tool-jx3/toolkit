/** 用 WebGL 畫：先畫成透明的一張，再在一般的畫布上加外圈、發光、影子與背景。預覽和匯出用同一條路。 */
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  FrontSide,
  LinearFilter,
  Mesh,
  PerspectiveCamera,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { Built } from './build';
import { type Eye, eyeOf, type Frame, frameOf, padFrame, ratioOf } from './camera';
import type { TitleDoc } from './doc';
import { type Pose, poseAt, RESTING } from './motion';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/* 像素要利落，但邊緣不要鋸齒：放大時只在兩格的交界混一個螢幕像素 */
const FACE_VERT = `
attribute vec2 texel; attribute float tone; attribute float front;
varying vec2 vTexel; varying float vTone; varying float vFront; varying vec2 vPlace;
void main() {
  vTexel = texel; vTone = tone; vFront = front;
  vec4 p = modelMatrix * vec4(position, 1.0);
  vPlace = p.xy;
  gl_Position = projectionMatrix * viewMatrix * p;
}`;
const FACE_FRAG = `
uniform sampler2D map; uniform vec2 size; uniform vec3 sweep;
varying vec2 vTexel; varying float vTone; varying float vFront; varying vec2 vPlace;
void main() {
  vec2 w = max(fwidth(vTexel), vec2(1e-4));
  vec2 seam = floor(vTexel + 0.5);
  vec2 uv = seam + clamp((vTexel - seam) / w, -0.5, 0.5);
  vec3 c = texture2D(map, uv / size).rgb * vTone;
  if (sweep.z > 0.0) {
    float d = vPlace.x + vPlace.y * 0.55;
    float at = mix(sweep.x, sweep.y, sweep.z);
    float wide = (sweep.y - sweep.x) * 0.07;
    float k = smoothstep(wide, wide * 0.55, abs(d - at)) + 0.6 * smoothstep(wide * 0.3, 0.0, abs(d - at + wide * 1.7));
    c = mix(c, vec3(1.0), clamp(k, 0.0, 1.0) * mix(0.25, 0.75, vFront));
  }
  gl_FragColor = vec4(c, 1.0);
}`;
const HULL_VERT = `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const HULL_FRAG = `uniform vec3 tint; void main() { gl_FragColor = vec4(tint, 1.0); }`;

export function quadIndex(quads: number): Uint32Array {
  const out = new Uint32Array(quads * 6);
  for (let i = 0; i < quads; i++)
    out.set(
      [0, 1, 2, 0, 2, 3].map((v) => v + i * 4),
      i * 6,
    );
  return out;
}
interface Part {
  group: Mesh[];
  order: number;
  row: number;
  layer: string;
  center: readonly [number, number, number];
}
export interface View {
  eye: Eye;
  frame: Frame;
}

export function createStage() {
  const canvas = document.createElement('canvas');
  const gl = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  gl.setClearColor(0x000000, 0);
  const most = Math.min(4096, gl.capabilities.maxTextureSize, gl.getContext().getParameter(0x84e8));
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  camera.matrixAutoUpdate = false;
  const sweep = { value: new Vector3() };
  let parts: Part[] = [];
  let built: Built = { pieces: [], low: [0, 0, 0], high: [0, 0, 0] };
  let rows = 1;

  const clear = () => {
    for (const p of parts)
      for (const m of p.group) {
        scene.remove(m);
        m.geometry.dispose();
        const mat = m.material as ShaderMaterial;
        (mat.uniforms.map?.value as DataTexture | undefined)?.dispose();
        mat.dispose();
      }
    parts = [];
  };
  function setTitle(next: Built) {
    clear();
    built = next;
    rows = Math.max(1, ...next.pieces.map((p) => p.row + 1));
    for (const p of next.pieces) {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(p.faces.pos, 3));
      g.setAttribute('texel', new BufferAttribute(p.faces.uv, 2));
      g.setAttribute('tone', new BufferAttribute(p.faces.tone, 1));
      g.setAttribute(
        'front',
        new BufferAttribute(
          Float32Array.from(p.faces.kind, (v) => (v === 1 ? 1 : 0)),
          1,
        ),
      );
      g.setIndex(new BufferAttribute(quadIndex(p.faces.tone.length / 4), 1));
      const map = new DataTexture(
        new Uint8Array(p.skin.data.buffer),
        p.skin.w,
        p.skin.h,
        RGBAFormat,
      );
      map.magFilter = LinearFilter;
      map.minFilter = LinearFilter;
      map.needsUpdate = true;
      const face = new Mesh(
        g,
        new ShaderMaterial({
          vertexShader: FACE_VERT,
          fragmentShader: FACE_FRAG,
          uniforms: {
            map: { value: map },
            size: { value: new Vector2(p.skin.w, p.skin.h) },
            sweep,
          },
          side: FrontSide,
        }),
      );
      const group = [face];
      if (p.hull.length) {
        const h = new BufferGeometry();
        h.setAttribute('position', new BufferAttribute(p.hull, 3));
        h.setIndex(new BufferAttribute(quadIndex(p.hull.length / 12), 1));
        const [r, gg, b] = p.outline;
        group.push(
          new Mesh(
            h,
            new ShaderMaterial({
              vertexShader: HULL_VERT,
              fragmentShader: HULL_FRAG,
              uniforms: { tint: { value: new Color().setRGB(r / 255, gg / 255, b / 255) } },
              side: BackSide,
            }),
          ),
        );
      }
      for (const m of group) {
        m.frustumCulled = false;
        scene.add(m);
      }
      parts.push({ group, order: p.order, row: p.row, layer: p.layer, center: p.center });
    }
  }
  /** 鏡頭與畫面範圍；會動的圖整段用同一個範圍 */
  function viewOf(d: TitleDoc, moving = false): View {
    const eye = eyeOf(d.cam, built);
    const eyes = [eye];
    if (moving && (d.move === 'swing' || d.move === 'spin'))
      for (let i = 1; i < 16; i++) eyes.push(eyeOf(d.cam, built, poseAt(d.move, i / 16).yaw));
    const box = frameOf(built, eyes);
    if (moving && d.move === 'float') {
      box.top += 0.55 / eye.far;
      box.bottom -= 0.55 / eye.far;
    }
    return { eye, frame: padFrame(box, d) };
  }
  function draw(d: TitleDoc, frame: Frame, w: number, h: number, pose: Pose, only?: string) {
    gl.setSize(w, h, false);
    const eye = pose.yaw ? eyeOf(d.cam, built, pose.yaw) : eyeOf(d.cam, built);
    const size = Math.hypot(
      ...[0, 1, 2].map((i) => (built.high[i] as number) - (built.low[i] as number)),
    );
    const near = Math.max(0.2, eye.far - size * 1.5);
    const far = eye.far + size * 2 + 60;
    camera.projectionMatrix.makePerspective(
      frame.left * near,
      frame.right * near,
      frame.top * near,
      frame.bottom * near,
      near,
      far,
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const { right: r, up: u, ahead: a, at } = eye;
    camera.matrix.set(
      r[0],
      u[0],
      -a[0],
      at[0],
      r[1],
      u[1],
      -a[1],
      at[1],
      r[2],
      u[2],
      -a[2],
      at[2],
      0,
      0,
      0,
      1,
    );
    camera.matrixWorldNeedsUpdate = true;
    const span = built.high[0] - built.low[0] + 12;
    sweep.value.set(
      built.low[0] - span * 0.15 - 3,
      built.high[0] + span * 0.15 + 3,
      pose.sweep ?? 0,
    );
    for (const p of parts) {
      const m = pose.at(p.order, parts.length, p.row, rows);
      for (const mesh of p.group) {
        mesh.visible = !!m && (!only || p.layer === only);
        if (!m) continue;
        mesh.scale.setScalar(m.scale);
        /* 放大是往鏡頭的方向 */
        mesh.position.set(at[0] * 0.25, at[1] * 0.25, at[2] * 0.25).multiplyScalar(m.scale - 1);
        mesh.position.y += m.up;
      }
    }
    gl.render(scene, camera);
  }

  const sheet = document.createElement('canvas');
  const spare = document.createElement('canvas');
  /** 只有標題、背景透明的一張。很大的圖一塊一塊畫，顯示卡才放得下 */
  function raster(
    d: TitleDoc,
    box: Frame,
    w: number,
    h: number,
    pose: Pose,
    soft: boolean,
    only?: string,
  ) {
    const k = soft ? 1 : 2;
    if (Math.max(w, h) * k <= most) {
      draw(d, box, Math.round(w * k), Math.round(h * k), pose, only);
      return canvas;
    }
    sheet.width = w;
    sheet.height = h;
    const c = sheet.getContext('2d');
    if (!c) throw new Error('這個瀏覽器沒辦法建立這麼大的畫布，請把尺寸縮小。');
    c.imageSmoothingQuality = 'high';
    const side = most / 2;
    const [fw, fh] = [box.right - box.left, box.top - box.bottom];
    for (let y = 0; y < h; y += side)
      for (let x = 0; x < w; x += side) {
        const [tw, th] = [Math.min(side, w - x), Math.min(side, h - y)];
        const part = {
          left: box.left + (fw * x) / w,
          right: box.left + (fw * (x + tw)) / w,
          top: box.top - (fh * y) / h,
          bottom: box.top - (fh * (y + th)) / h,
        };
        draw(d, part, tw * 2, th * 2, pose, only);
        c.drawImage(canvas, x, y, tw, th);
      }
    return sheet;
  }
  /** 畫到一張一般的畫布上：背景、影子、發光、外圈、標題 */
  function shoot(
    ctx: Ctx,
    w: number,
    h: number,
    d: TitleDoc,
    { pose = RESTING, frame, only, soft = false, bare = false }: ShootOptions = {},
  ) {
    const img = raster(d, frame ?? viewOf(d).frame, w, h, pose, soft, only);
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    if (d.back && !bare) {
      ctx.fillStyle = d.backColor;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const unit = w / 1000;
    const { ring, shadow, glow } = effectSizes(d, unit);
    if (!only) {
      /* 圖畫在畫面外面，只留下影子（Safari 沒有 ctx.filter） */
      const blurred = (color: string, blur: number, dy: number, times: number) => {
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = blur * 2 + ring;
        ctx.shadowOffsetX = w * 2;
        ctx.shadowOffsetY = dy;
        for (let i = 0; i < times; i++) ctx.drawImage(img, -w * 2, 0, w, h);
        ctx.restore();
      };
      if (d.shadow) blurred('rgba(0,0,0,.6)', shadow * 0.45, shadow, 1);
      if (d.glow) {
        blurred(d.glowColor, glow, 0, 2);
        blurred(d.glowColor, glow * 0.3, 0, 1);
      }
      if (ring) {
        spare.width = w;
        spare.height = h;
        const c = spare.getContext('2d') as CanvasRenderingContext2D;
        c.drawImage(img, 0, 0, w, h);
        c.globalCompositeOperation = 'source-in';
        c.fillStyle = d.ringColor;
        c.fillRect(0, 0, w, h);
        for (const [r, n] of [
          [ring, Math.max(16, Math.min(64, Math.ceil(ring * 1.4)))],
          [ring / 2, ring > 6 ? 12 : 0],
        ] as const)
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2;
            ctx.drawImage(spare, Math.cos(a) * r, Math.sin(a) * r, w, h);
          }
      }
    }
    ctx.drawImage(img, 0, 0, w, h);
    ctx.restore();
  }
  return {
    setTitle,
    shoot,
    viewOf,
    ratio: (d: TitleDoc) => ratioOf(viewOf(d).frame),
    built: () => built,
    most,
    canvas,
    dispose() {
      clear();
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}
/** 外圈多寬、影子掉多遠、發光多散（unit＝畫面寬的千分之一） */
export const effectSizes = (d: Pick<TitleDoc, 'ring' | 'shadow' | 'glow'>, unit: number) => ({
  ring: d.ring * unit * 0.8,
  shadow: d.shadow * unit * 0.3,
  glow: d.glow * unit * 0.3,
});
export interface ShootOptions {
  pose?: Pose;
  frame?: Frame;
  /** 只畫這一段（分層存） */
  only?: string;
  /** 不用先畫兩倍大（正在拖曳、播放時） */
  soft?: boolean;
  /** 不要背景 */
  bare?: boolean;
}
export type TitleStage = ReturnType<typeof createStage>;
