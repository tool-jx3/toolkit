/** 匯出：幾個角度的圖、會動的圖、髮絲曲線（.abc）、髮片 GLB 與貼圖、頭皮。 */
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
} from 'three';
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportGlb } from '@/core/three';
import { type AnimationExportFormat, exportAnimation } from '@/core/timeline';
import type { ExportBatchOutput, ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { PictureClip } from '@/ui/PictureMotion';
import { type CurveSet, writeAlembic } from './alembic';
import type { Hair } from './engine';
import { type Fibers, taperAt } from './finish';
import type { Up } from './load';
import { aspectOf, frameSize, type HairDoc, paintOf } from './model';
import { type Baked, MOVE_STEPS, moveAt, poseAt, STILL } from './motion';
import { sampleOf } from './samples';
import type { AngleId, Target } from './session';
import { paintShell, type Shell } from './shell';
import { outOfFrame } from './solve/groom';
import type { HairStage, Look } from './stage';
import { ANGLE_LABEL, S } from './strings';
import { tintOf } from './tint';

export const MAX_SIDE = 4096;
const MOVING = 640;
type Size = { width: number; height: number };

export const nameOf = (d: HairDoc): string =>
  safeFileName(d.title.trim() || d.file?.name.replace(/\.[^.]+$/, '') || sampleOf(d.sample).name, {
    fallback: S.file,
    maxLength: 40,
  });
const page = ({ width, height }: Size) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error(S.noCanvas);
  return { canvas, ctx };
};
const breathe = () => new Promise((r) => setTimeout(r));

const TURN: Record<Exclude<AngleId, 'now'>, [yaw: number, pitch: number]> = {
  front: [0, 3],
  quarter: [32, 6],
  side: [90, 4],
  back: [180, 4],
  top: [25, 52],
};
export const lookAt = (stage: HairStage, id: Exclude<AngleId, 'now'>, aspect: number): Look =>
  stage.fit(...TURN[id], aspect);

/** 存檔時：畫全部的髮絲，存完換回預覽的樣子 */
async function full<T>(
  stage: HairStage,
  d: HairDoc,
  density: number,
  solid: boolean,
  run: () => Promise<T>,
): Promise<T> {
  const p = paintOf(d);
  /* JPEG、MP4 不能透明：墊白的 */
  stage.setPaint(solid && d.back === 'clear' ? { ...p, back: 'plain', backColor: '#ffffff' } : p);
  try {
    return await run();
  } finally {
    stage.setPaint(paintOf(d, density));
  }
}

/* ---------- 圖片 ---------- */

export async function exportPictures(
  stage: HairStage,
  d: HairDoc,
  o: { angles: readonly AngleId[]; look: Look; sheet: boolean; density: number },
  set: ExportSettings,
  { signal, onProgress }: Pick<ExportContext, 'signal' | 'onProgress'>,
): Promise<ExportOutput | ExportBatchOutput> {
  throwIfAborted(signal);
  const base = frameSize(d);
  const one = {
    width: Math.round(base.width * set.scale),
    height: Math.round(base.height * set.scale),
  };
  const many = o.angles.length > 1;
  const cols = many && o.sheet ? Math.min(3, o.angles.length) : 1;
  const rows = Math.ceil(o.angles.length / cols);
  const k =
    many && o.sheet
      ? Math.min(1, MAX_SIDE / (one.width * cols), MAX_SIDE / (one.height * rows))
      : 1;
  const size = { width: Math.floor(one.width * k), height: Math.floor(one.height * k) };
  if (Math.max(size.width, size.height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  const type = `image/${set.format}`;
  const ext = set.format === 'jpeg' ? 'jpg' : set.format;
  const name = nameOf(d);
  const clear = d.back === 'clear' && set.format !== 'jpeg';
  return full(stage, d, o.density, set.format === 'jpeg', async () => {
    const shots: ImageData[] = [];
    for (const [i, id] of o.angles.entries()) {
      const look = id === 'now' ? o.look : lookAt(stage, id, aspectOf(d.aspect));
      shots.push(stage.shoot(size.width, size.height, look, clear));
      onProgress((i + 1) / o.angles.length);
      await breathe();
      throwIfAborted(signal);
    }
    const save = async (list: ImageData[], w: Size, tag = ''): Promise<ExportOutput> => {
      const { canvas, ctx } = page(w);
      list.forEach((im, i) => {
        ctx.putImageData(im, (i % cols) * size.width, Math.floor(i / cols) * size.height);
      });
      return {
        blob: await canvasToBlob(canvas, type, 0.93),
        fileName: `${name}${tag && `_${tag}`}.${ext}`,
        ...w,
      };
    };
    if (!many) return save(shots, size);
    if (o.sheet) return save(shots, { width: size.width * cols, height: size.height * rows });
    const files: ExportOutput[] = [];
    for (const [i, im] of shots.entries())
      files.push(await save([im], size, ANGLE_LABEL[o.angles[i]!]));
    return { files, zipName: name };
  });
}

/* ---------- 會動的圖 ---------- */

export function movieSize(d: Pick<HairDoc, 'aspect'>): Size {
  const a = aspectOf(d.aspect);
  const even = (v: number) => Math.round(v / 2) * 2;
  return a >= 1
    ? { width: MOVING, height: even(MOVING / a) }
    : { width: even(MOVING * a), height: MOVING };
}
/** 把第幾秒的晃動放進畫面 */
export function pose(
  stage: HairStage,
  b: Baked | null,
  t: number,
  buffer: Float32Array | null,
): void {
  if (!b || !buffer) {
    stage.setMove(null);
    stage.setTurn(STILL);
    return;
  }
  stage.setMove(moveAt(b, t, buffer), b.rows);
  stage.setTurn(poseAt(b.options, t / b.seconds));
}
export const poseBuffer = (b: Baked | null): Float32Array | null =>
  b && new Float32Array(b.rows * MOVE_STEPS * 4);

export async function exportMoving(
  stage: HairStage,
  d: HairDoc,
  baked: Baked | null,
  o: { what: 'motion' | 'spin'; look: Look; spin: number; at: number; density: number },
  set: ExportSettings,
  ctx: ExportContext,
): Promise<ExportOutput> {
  const size = movieSize(d);
  const movie = set.format === 'mp4';
  const spin = o.what === 'spin';
  if (!spin && !baked) throw new Error(S.noMotion);
  const duration = spin ? o.spin : baked!.seconds;
  /* 轉一圈時晃動也走整數輪，頭尾才接得起來 */
  const rounds = baked ? Math.max(1, Math.round(duration / baked.seconds)) : 0;
  const buffer = poseBuffer(baked);
  const clear = d.back === 'clear' && !movie;
  let fine: boolean | null = null;
  const clip: PictureClip = {
    ...size,
    duration,
    loop: true,
    frame: () => ({ ...size, items: [] }),
    render: (g, t) => {
      const { width, height } = g.canvas;
      pose(stage, baked, baked ? (t / duration) * rounds * baked.seconds : 0, buffer);
      const look = spin ? { ...o.look, yaw: o.look.yaw + (t / duration) * 360 } : o.look;
      /* 先試畫一格：很慢的機器就不畫兩倍大，不然要等好幾分鐘 */
      if (fine === null) {
        const start = performance.now();
        stage.shoot(width, height, look, clear);
        fine = performance.now() - start < 400;
      }
      g.putImageData(stage.shoot(width, height, look, clear, fine), 0, 0);
    },
  };
  const name = `${nameOf(d)}${spin ? '_轉一圈' : ''}`;
  try {
    return await full(stage, d, o.density, movie, async () => {
      if (movie) {
        const { exportClipMovie } = await import('@/ui/clipMovie');
        return exportClipMovie(
          clip,
          null,
          { format: 'mp4', fps: set.fps, name, fallback: S.file, scale: set.scale },
          ctx,
        );
      }
      const r = await exportAnimation(
        { ...size, duration, loop: true, render: clip.render! },
        {
          format: set.format as AnimationExportFormat,
          fps: set.fps,
          plays: set.plays,
          scale: set.scale,
          quantize: set.quantize,
          webpQuality: 0.88,
          fileName: name,
          signal: ctx.signal,
          onProgress: ctx.onProgress,
        },
      );
      return {
        blob: r.blob,
        fileName: r.fileName,
        width: r.width,
        height: r.height,
        frames: r.frames,
        duration: r.duration,
      };
    });
  } finally {
    pose(stage, baked, o.at, buffer);
  }
}

/* ---------- 3D 檔 ---------- */

/** 真人的頭（平均半徑）多大：公尺 */
const REAL = 0.1;
export interface Place {
  target: Target | 'gltf';
  real: boolean;
}
/** 畫面的座標 → 檔案的座標（原本模型的位置；或換成真人大小），再照軟體換軸與單位 */
export function placed(p: Float32Array, hair: Hair, up: Up, o: Place): Float32Array {
  const { frame } = hair.strands;
  const v = outOfFrame(p.slice(), frame);
  const k =
    (o.real ? REAL / frame.r : 1) * (o.target === 'unreal' || o.target === 'maya' ? 100 : 1);
  for (let i = 0; i < v.length; i += 3) {
    let [x, y, z] = [v[i]! * k, v[i + 1]! * k, v[i + 2]! * k];
    /* 讀檔時轉過來的，轉回去，才會和原本的模型對齊 */
    if (up === 'z') [y, z] = [-z, y];
    else if (up === '-z') [y, z] = [z, -y];
    else if (up === '-y') [y, z] = [-y, -z];
    /* Unreal：前面 +x、上面 +z、左手座標 */
    if (o.target === 'unreal') [x, y, z] = [z, -x, y];
    v[i] = x;
    v[i + 1] = y;
    v[i + 2] = z;
  }
  return v;
}
/** 頭皮攤平：左右是角度、上下是高度 */
const scalpUv = (x: number, y: number, z: number): [number, number] => [
  Math.atan2(x, z) / (Math.PI * 2) + 0.5,
  Math.acos(Math.max(-1, Math.min(1, y / (Math.hypot(x, y, z) || 1)))) / Math.PI,
];

export function curvesOf(
  hair: Hair,
  f: Fibers,
  d: HairDoc,
  o: Place & { strands: 'all' | 'guides' },
): CurveSet[] {
  const { strands: s } = hair;
  const N = s.points;
  const tint = tintOf(s, paintOf(d));
  const unit = (o.real ? REAL : s.frame.r) * (o.target === 'blender' ? 1 : 100);
  const set = (
    name: string,
    n: number,
    pos: Float32Array,
    guide: boolean,
    of: (i: number) => { parent: number; luck: number; thick: number },
  ): CurveSet => {
    const width = new Float32Array(n * N);
    const color = new Float32Array(n * N * 3);
    const uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const { parent, luck, thick } = of(i);
      uv.set(scalpUv(pos[i * N * 3]!, pos[i * N * 3 + 1]!, pos[i * N * 3 + 2]!), i * 2);
      for (let j = 0; j < N; j++) {
        const t = j / (N - 1);
        width[i * N + j] = (d.width / 1000) * thick * taperAt(t, d.taper / 100) * unit;
        color.set(tint(parent, luck, s.lock[parent]!, t, j), (i * N + j) * 3);
      }
    }
    return {
      name,
      points: N,
      pos: placed(pos, hair, d.up, o),
      width,
      color,
      group: new Int32Array(n),
      uv,
      guide,
    };
  };
  const out: CurveSet[] = [];
  /* 引導線：每一束一根。Unreal 用它做物理，所以整頭的檔案也附著 */
  if (o.strands === 'guides' || o.target === 'unreal') {
    const G = s.lead.length;
    const pos = new Float32Array(G * N * 3);
    s.lead.forEach((i, g) => {
      pos.set(s.pos.subarray(i * N * 3, (i + 1) * N * 3), g * N * 3);
    });
    out.push(set('Guides', G, pos, true, (g) => ({ parent: s.lead[g]!, luck: 0.5, thick: 1 })));
  }
  if (o.strands === 'all')
    out.push(
      set('RenderStrands', f.n, f.pos, false, (i) => ({
        parent: f.parent[i]!,
        luck: f.luck[i]!,
        thick: (0.75 + 0.5 * f.luck[i]!) * (f.stray[i] ? 0.8 : 1),
      })),
    );
  return out;
}
/** 檔案大約多大（MB） */
export const curvesSize = (n: number, points: number): number => (n * points * 28 + n * 24) / 1e6;

export function exportCurves(
  hair: Hair,
  f: Fibers,
  d: HairDoc,
  o: Place & { strands: 'all' | 'guides' },
): ExportOutput {
  return {
    blob: writeAlembic(curvesOf(hair, f, d, o)),
    fileName: `${nameOf(d)}${o.strands === 'guides' ? '_引導線' : ''}.abc`,
  };
}

export const shellCanvas = (shell: Shell, hair: Hair, f: Fibers, d: HairDoc, size: number) =>
  paintShell(shell, hair.strands, f, tintOf(hair.strands, paintOf(d)), size);

export async function exportShell(
  shell: Shell,
  hair: Hair,
  f: Fibers,
  d: HairDoc,
  o: { real: boolean; withHead: boolean; texture: number },
): Promise<ExportOutput> {
  const place: Place = { target: 'gltf', real: o.real };
  const map = new CanvasTexture(shellCanvas(shell, hair, f, d, o.texture));
  map.colorSpace = SRGBColorSpace;
  map.flipY = false;
  const root = new Group();
  root.name = nameOf(d);
  const mesh = (name: string, pos: Float32Array, idx: Uint32Array, m: MeshStandardMaterial) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(placed(pos, hair, d.up, place), 3));
    g.setIndex(new BufferAttribute(idx, 1));
    const out = new Mesh(g, m);
    out.name = name;
    m.name = name;
    root.add(out);
    return g;
  };
  const g = mesh(
    'Hair',
    shell.pos,
    shell.idx,
    new MeshStandardMaterial({
      map,
      roughness: 0.55,
      metalness: 0,
      side: DoubleSide,
      alphaTest: shell.kind === 'card' ? 0.35 : 0,
    }),
  );
  /* 方向只轉不搬：把「頭的中心＋方向」和「頭的中心」都換過去再相減 */
  const zero = placed(new Float32Array(3), hair, d.up, place);
  const nor = placed(shell.normal, hair, d.up, place).map((v, i) => v - zero[i % 3]!);
  for (let i = 0; i < nor.length; i += 3) {
    const l = Math.hypot(nor[i]!, nor[i + 1]!, nor[i + 2]!) || 1;
    nor[i]! /= l;
    nor[i + 1]! /= l;
    nor[i + 2]! /= l;
  }
  g.setAttribute('normal', new BufferAttribute(nor, 3));
  g.setAttribute('uv', new BufferAttribute(shell.uv, 2));
  if (o.withHead && hair.head)
    mesh(
      'Head',
      hair.head.pos,
      hair.head.idx,
      new MeshStandardMaterial({ color: new Color(d.headColor), roughness: 0.8, metalness: 0 }),
    ).computeVertexNormals();
  const bytes = await exportGlb(root);
  map.dispose();
  return {
    blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' }),
    fileName: `${nameOf(d)}_${shell.kind === 'card' ? '髮片' : '髮束'}.glb`,
  };
}

/** 長頭髮的那一塊頭皮（Unreal 綁定頭髮用） */
export function exportScalp(hair: Hair, d: HairDoc, o: Place): ExportOutput {
  const { head } = hair;
  if (!head?.scalp) throw new Error(S.noScalp);
  const pos = placed(head.pos, hair, d.up, o);
  const to = new Map<number, number>();
  const lines: string[] = ['# TRPG Toolkit'];
  const uvs: string[] = [];
  const faces: string[] = [];
  const point = (v: number): number => {
    const hit = to.get(v);
    if (hit) return hit;
    to.set(v, to.size + 1);
    lines.push(`v ${[0, 1, 2].map((k) => pos[v * 3 + k]!.toFixed(5)).join(' ')}`);
    const [x, y, z] = [head.pos[v * 3]!, head.pos[v * 3 + 1]!, head.pos[v * 3 + 2]!];
    uvs.push(
      `vt ${scalpUv(x, y, z)
        .map((n) => n.toFixed(5))
        .join(' ')}`,
    );
    return to.size;
  };
  for (let i = 0; i < head.idx.length; i += 3) {
    const f = [head.idx[i]!, head.idx[i + 1]!, head.idx[i + 2]!];
    if (Math.max(...f.map((v) => head.scalp![v]!)) < 0.15) continue;
    /* Unreal 是左手座標：面的方向要反過來 */
    if (o.target === 'unreal') f.reverse();
    faces.push(
      `f ${f
        .map((v) => point(v))
        .map((v) => `${v}/${v}`)
        .join(' ')}`,
    );
  }
  if (!faces.length) throw new Error(S.noScalp);
  return {
    blob: new Blob([[...lines, ...uvs, ...faces, ''].join('\n')], { type: 'text/plain' }),
    fileName: `${nameOf(d)}_頭皮.obj`,
  };
}
