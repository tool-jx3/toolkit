/** 消除：塗過的地方分成幾塊，一塊一塊補好，存成疊在原圖上的補丁 */
import { create } from 'zustand';
import { throwIfAborted } from '@/core/encode/cancel';
import { canvasToBlob, type Rect } from '@/core/image';
import { type HolePlan, planHoles } from '@/core/image/heal';
import { ModelError } from '@/core/models';
import {
  createOnnxClient,
  type OnnxBackend,
  type OnnxBackendChoice,
  type OnnxClient,
  OnnxError,
} from '@/core/onnx';
import { baseOf, pastePatch, rememberBase } from './base';
import { type Canvas, ctxOf, putPixels, sheet } from './canvas';
import { LAMA_INPUT, LAMA_OUTPUT, LAMA_SIZE, modelSpec } from './lama';
import { marksMask } from './marks';
import { assets, type Item, type Method, type Patch, step } from './model';
import type { Crop } from './pixelApi';
import { PixelWorker, StoppedError } from './pixels';

export interface EraseWork {
  itemId: string;
  method: Method;
  /** 正在補第幾塊（1 起） */
  index: number;
  total: number;
  /** 正在準備模型 */
  opening: boolean;
  startedAt: number;
}
export const useErase = create<{
  work: EraseWork | null;
  /** 這次用顯示卡還是處理器 */
  backend: OnnxBackend | null;
  note: { tone: 'info' | 'warning' | 'danger'; text: string } | null;
}>(() => ({
  work: null,
  note: null,
  backend: null,
}));

const mender = new PixelWorker();
let onnx: OnnxClient | null = null;
let abort: AbortController | null = null;

export function closeModel(): void {
  onnx?.terminate();
  onnx = null;
  useErase.setState({ backend: null });
}
export function cancelErase(): void {
  if (!abort) return;
  abort.abort();
  mender.stop();
  /* 推論沒辦法中途停：結束整個 Worker，下次再開 */
  if (useErase.getState().work?.method === 'ai') closeModel();
}

async function openModel(backend: OnnxBackendChoice): Promise<OnnxClient> {
  if (onnx) return onnx;
  const client = createOnnxClient({ name: 'AI 消除' });
  onnx = client;
  try {
    const info = await client.open({ model: modelSpec() }, { backend });
    if (!info.inputs.includes(LAMA_INPUT) || !info.outputs.includes(LAMA_OUTPUT))
      throw new Error('下載的模型不能用來消除，請刪掉再下載一次。');
    useErase.setState({ backend: info.backend });
    return client;
  } catch (e) {
    if (onnx === client) closeModel();
    throw e;
  }
}
async function runModel(crop: Crop, signal: AbortSignal) {
  const work = (patch: Partial<EraseWork>) =>
    useErase.setState((s) => ({ work: s.work ? { ...s.work, ...patch } : s.work }));
  const once = async (backend: OnnxBackendChoice) => {
    if (!onnx) work({ opening: true });
    const client = await openModel(backend);
    work({ opening: false });
    throwIfAborted(signal);
    const data = await mender.call('lamaInput', crop);
    const out = await client.run({
      [LAMA_INPUT]: { data, dims: [1, 4, LAMA_SIZE, LAMA_SIZE] },
    });
    const pred = out[LAMA_OUTPUT];
    if (!pred) throw new OnnxError('run', 'no output');
    return mender.call('lamaBlend', crop, pred.data);
  };
  try {
    return await once('auto');
  } catch (e) {
    /* 顯示卡跑到一半失敗、或算出不能用的數字：改用 CPU 再試一次 */
    if (signal.aborted || useErase.getState().backend !== 'webgpu') throw e;
    closeModel();
    return once('wasm');
  }
}

/** 一次最多拿多大的一塊去算；再大的縮小了算（快速補圖太大會很久） */
const QUICK_MAX = 720;

async function mend(
  base: Canvas,
  marks: Item['marks'],
  { hole, area }: HolePlan,
  method: Method,
  match: boolean,
  done: readonly Rect[],
  signal: AbortSignal,
): Promise<{ patch: Omit<Patch, 'asset'>; art: Canvas } | null> {
  /* 旁邊還沒補的洞也算看不到的地方（才不會把還沒消掉的東西抄過來）；已經補好的那幾塊當成原圖 */
  const mask = marksMask(marks, area.width, area.height, 1, area.x, area.y);
  for (const r of done) {
    const x0 = Math.max(0, r.x - area.x);
    const x1 = Math.min(area.width, r.x + r.width - area.x);
    for (
      let y = Math.max(0, r.y - area.y);
      x1 > x0 && y < Math.min(area.height, r.y + r.height - area.y);
      y++
    )
      mask.fill(0, y * area.width + x0, y * area.width + x1);
  }
  if (!mask.some((v) => v)) return null;
  const edge = Math.max(4, Math.min(24, Math.round(Math.max(area.width, area.height) / 85)));
  const rgba = ctxOf(base, true).getImageData(area.x, area.y, area.width, area.height).data;
  const crop: Crop = { rgba, mask, width: area.width, height: area.height, edge, match };
  const mended =
    method === 'ai' ? await runModel(crop, signal) : await mender.call('patch', crop, QUICK_MAX);
  throwIfAborted(signal);
  /* 只存有改到的那一塊 */
  const x0 = Math.max(area.x, hole.x - edge - 1);
  const y0 = Math.max(area.y, hole.y - edge - 1);
  const patch = {
    x: x0,
    y: y0,
    width: Math.min(area.x + area.width, hole.x + hole.width + edge + 1) - x0,
    height: Math.min(area.y + area.height, hole.y + hole.height + edge + 1) - y0,
  };
  const whole = putPixels(sheet(1, 1), mended, area.width, area.height);
  const art = sheet(patch.width, patch.height);
  ctxOf(art).drawImage(whole, area.x - x0, area.y - y0);
  return { patch, art };
}

export type EraseResult =
  | { ok: true; count: number; stored: boolean }
  | { ok: false; cancelled: true }
  | { ok: false; cancelled: false; error: string; modelGone: boolean };

/** 把這張塗過的地方消掉（算一步復原） */
export async function eraseMarks(
  item: Item,
  { method, match }: { method: Method; match: boolean },
): Promise<EraseResult> {
  if (abort) return { ok: false, cancelled: true };
  const ctl = new AbortController();
  abort = ctl;
  try {
    const small = Math.min(1, 1024 / Math.max(item.width, item.height));
    const mw = Math.max(1, Math.round(item.width * small));
    const mh = Math.max(1, Math.round(item.height * small));
    const plans = planHoles(marksMask(item.marks, mw, mh, small), mw, mh, item, {
      window: method === 'ai' ? LAMA_SIZE : 256,
      context: method === 'ai' ? 2.4 : 2.2,
    });
    if (!plans.length) return { ok: true, count: 0, stored: true };
    useErase.setState({
      work: {
        itemId: item.id,
        method,
        index: 1,
        total: plans.length,
        opening: false,
        startedAt: Date.now(),
      },
    });
    const old = await baseOf(item);
    const base = sheet(old.width, old.height);
    const g = ctxOf(base, true);
    g.drawImage(old, 0, 0);
    const added: Patch[] = [];
    let stored = true;
    for (const [i, plan] of plans.entries()) {
      throwIfAborted(ctl.signal);
      useErase.setState((s) => ({ work: s.work ? { ...s.work, index: i + 1 } : s.work }));
      const r = await mend(base, item.marks, plan, method, match, added, ctl.signal);
      if (!r) continue;
      pastePatch(g, r.patch, r.art);
      const file = await assets.add(await canvasToBlob(r.art, 'image/png'));
      if (!file.persisted) stored = false;
      added.push({ asset: file.id, ...r.patch });
    }
    throwIfAborted(ctl.signal);
    rememberBase({ ...item, patches: [...item.patches, ...added] }, base);
    step((d) => {
      const v = d.images.find((q) => q.id === item.id);
      if (!v) return;
      v.marks = [];
      v.patches.push(...added);
    });
    return { ok: true, count: added.length, stored };
  } catch (e) {
    if (ctl.signal.aborted || e instanceof StoppedError) return { ok: false, cancelled: true };
    if (method === 'ai' && !(e instanceof ModelError)) closeModel();
    return {
      ok: false,
      cancelled: false,
      error: e instanceof Error ? e.message : String(e),
      modelGone: e instanceof ModelError && (e.kind === 'missing' || e.kind === 'checksum'),
    };
  } finally {
    abort = null;
    useErase.setState({ work: null });
  }
}
