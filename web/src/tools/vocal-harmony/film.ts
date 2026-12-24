/** 「餘韻薄膜」的底：每個音是一團會融在一起的顏色，邊緣有等高線（WebGL2；不支援時只畫點和線） */
import { makeCanvas } from '@/core/image';

export interface Blob2 {
  /** 以畫面短邊為 1 */
  x: number;
  y: number;
  r: number;
  strength: number;
  /** 0＝第一個顏色、1＝第二個顏色 */
  tint: number;
}
const MOST = 36;
const VERTEX = `#version 300 es
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(corner, 0.0, 1.0);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float time;
uniform int count;
uniform vec4 spots[${MOST}];
uniform float tints[${MOST}];
uniform vec3 line, cool, warm;
out vec4 color;

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / min(size.x, size.y);
  /* 慢慢晃，邊緣才像液體 */
  p += 0.018 * vec2(
    sin(p.y * 7.0 + time * 0.42) + 0.5 * sin(p.y * 15.0 + p.x * 4.0 - time * 0.31),
    cos(p.x * 6.0 - time * 0.37) + 0.5 * cos(p.x * 13.0 + p.y * 5.0 + time * 0.27));
  float field = 0.0, tint = 0.0;
  for (int i = 0; i < count; i++) {
    vec2 d = p - spots[i].xy;
    float g = spots[i].w * exp(-dot(d, d) / (spots[i].z * spots[i].z));
    field += g;
    tint += g * tints[i];
  }
  tint = field > 1e-4 ? tint / field : 0.5;
  float fill = smoothstep(0.16, 1.5, field) * 0.42;
  /* 等高線：每 1/7 一條，最外圈粗一點 */
  float level = field * 7.0;
  float px = max(fwidth(level), 1e-4);
  float rings = 1.0 - smoothstep(0.1, 1.1, abs(fract(level - 0.5) - 0.5) / px);
  rings *= smoothstep(1.5, 1.9, level) * (1.0 - smoothstep(0.25, 0.6, px));
  float rim = 1.0 - smoothstep(0.2, 1.25, abs(level - 1.0) / px);
  float ink = rings * 0.3 + rim * 0.5;
  vec3 c = mix(mix(cool, warm, smoothstep(0.15, 0.85, tint)), line, ink);
  float a = max(fill, ink);
  color = vec4(c * a, a);
}`;

interface Painter {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  gl: WebGL2RenderingContext;
  at: (name: string) => WebGLUniformLocation | null;
}
let painter: Painter | null | undefined;

function open(): Painter | null {
  const canvas = makeCanvas(16, 16);
  const gl = canvas.getContext('webgl2', {
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
  }) as WebGL2RenderingContext | null;
  const program = gl?.createProgram();
  if (!gl || !program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('歌聲和聲：薄膜的著色器不能用', gl.getProgramInfoLog(program));
    return null;
  }
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL 的函式，不是 React 的 hook
  gl.useProgram(program);
  canvas.addEventListener('webglcontextlost', () => {
    painter = undefined;
  });
  return { canvas, gl, at: (name) => gl.getUniformLocation(program, name) };
}

const unit = (hex: string): [number, number, number] =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

/** 畫一張（下一次呼叫就會蓋掉）；不能用 WebGL2 時回傳 null */
export function filmLayer(
  width: number,
  height: number,
  time: number,
  blobs: readonly Blob2[],
  colors: { line: string; cool: string; warm: string },
): HTMLCanvasElement | OffscreenCanvas | null {
  if (painter === undefined) painter = open();
  if (!painter || !blobs.length) return null;
  const { canvas, gl, at } = painter;
  /* 等高線是平滑的，用一半的解析度就夠 */
  const k = Math.min(1, 960 / Math.max(width, height));
  const [w, h] = [Math.round(width * k), Math.round(height * k)];
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const list = blobs.slice(-MOST);
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f(at('size'), w, h);
  gl.uniform1f(at('time'), time);
  gl.uniform1i(at('count'), list.length);
  gl.uniform4fv(
    at('spots'),
    list.flatMap((b) => [b.x, b.y, b.r, b.strength]),
  );
  gl.uniform1fv(
    at('tints'),
    list.map((b) => b.tint),
  );
  gl.uniform3fv(at('line'), unit(colors.line));
  gl.uniform3fv(at('cool'), unit(colors.cool));
  gl.uniform3fv(at('warm'), unit(colors.warm));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return canvas;
}
