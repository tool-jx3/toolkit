/**
 * 效果 Worker：剪影效果（距離場＋模糊）在大圖上要幾百毫秒，放在 Worker 裡算，拖曳裁切框時畫面不卡。
 * 臉部對齊（2026-12-09）的讀原圖、Lanczos 縮放也在這裡做（大圖讀那一塊的像素要幾百毫秒，不卡主執行緒）。
 * 呼叫依序排隊處理；結果的像素以 transfer 傳回。
 */
import { exposeApi, transfer } from '@/core/worker';
import type { RgbaBuffer } from './logic';
import {
  applyEffects,
  type EffectParams,
  encodeFaceOutput,
  encodeOutput,
  type FaceRequest,
  faceJobFrom,
  renderFaceOutput,
} from './process';

/** 臉部對齊交給 Worker 的資料：原圖要讀的那一塊已經裁成 ImageBitmap（轉移過來，用完關掉） */
export interface FaceMessage {
  req: FaceRequest;
  bitmap: ImageBitmap | null;
}

/** 讀 ImageBitmap 的像素（OffscreenCanvas，和主執行緒用畫布讀的值相同） */
function readBitmap(bitmap: ImageBitmap | null): Uint8ClampedArray<ArrayBuffer> | null {
  if (!bitmap) return null;
  try {
    const c = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('無法建立畫布');
    ctx.drawImage(bitmap, 0, 0);
    return ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
  } finally {
    bitmap.close();
  }
}

const api = {
  apply(rgba: RgbaBuffer, p: EffectParams): RgbaBuffer {
    const out = applyEffects(rgba, p);
    return transfer(out, [out.data.buffer]);
  },
  async encode(rgba: RgbaBuffer, p: EffectParams | null): Promise<Uint8Array<ArrayBuffer>> {
    const bytes = await encodeOutput(rgba, p);
    return transfer(bytes, [bytes.buffer]);
  },
  /** 臉部對齊（2026-12-09）：在這裡讀原圖那一塊的像素，再縮放、效果與空白處的顏色 */
  face(msg: FaceMessage): RgbaBuffer {
    const out = renderFaceOutput(faceJobFrom(msg.req, readBitmap(msg.bitmap)));
    return transfer(out, [out.data.buffer]);
  },
  async faceEncode(msg: FaceMessage): Promise<Uint8Array<ArrayBuffer>> {
    const bytes = await encodeFaceOutput(faceJobFrom(msg.req, readBitmap(msg.bitmap)));
    return transfer(bytes, [bytes.buffer]);
  },
};

export type EffectsWorkerApi = typeof api;

exposeApi(api);
