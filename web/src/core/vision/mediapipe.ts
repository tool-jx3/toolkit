/**
 * MediaPipe tasks-vision 的共用部分：載入 WebAssembly、擋掉使用統計、整理它印出來的訊息。
 * 用到的工具各自以 import() 載入（WebAssembly 約 13 MB，建立偵測器時才下載）。
 */
import { FilesetResolver } from '@mediapipe/tasks-vision';
import wasmLoaderUrl from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasmBinaryUrl from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';

const abs = (u: string) => new URL(u, document.baseURI).href;

/* ---------- 使用統計 ---------- */

/**
 * tasks-vision 1.1.0 的使用統計：用 fetch 把任務名稱、版本、處理時間（不含影像）POST 到這個網址，
 * 每 60 秒一次、關閉偵測器時再送一次，沒有選項可以關（vision_bundle 的 usage logger）。
 * 本站不送：只攔下這個網址的 fetch，在瀏覽器裡回應 204（不是 200，它當作送不出去，
 * 之後不再送），其他請求照常交給原本的 fetch。
 */
export const TELEMETRY_URL_PREFIX = 'https://odml.pa.googleapis.com/';
let telemetryBlocked = false;

export function blockTelemetry(): void {
  if (telemetryBlocked || typeof globalThis.fetch !== 'function') return;
  telemetryBlocked = true;
  const original = globalThis.fetch;
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (url.startsWith(TELEMETRY_URL_PREFIX))
      return Promise.resolve(new Response(null, { status: 204 }));
    return original(input, init);
  }) as typeof fetch;
}

/* ---------- WebAssembly 的訊息 ---------- */

/**
 * WebAssembly（Emscripten）印到 stderr 的每一行預設用 console.error，連「INFO: Created TensorFlow Lite XNNPACK
 * delegate for CPU.」也算錯誤。tasks-vision 建立模組時沿用 `self.Module` 的設定（printErr），
 * 這裡依記錄的等級分流：INFO／I 開頭 → console.debug，WARNING／W 開頭 → console.warn，其他（E、F、沒有等級）照舊 console.error。
 */
export function wasmPrintErr(...args: unknown[]): void {
  const text = args.map(String).join(' ');
  if (/^(INFO:|I\d{4}\s)/.test(text)) console.debug(text);
  else if (/^(WARNING:|W\d{4}\s)/.test(text)) console.warn(text);
  else console.error(text);
}

type ModuleGlobal = { Module?: { printErr?: (...a: unknown[]) => void } };
type Fileset = Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>;

/** 這個瀏覽器跑不跑得動（要有 WebAssembly SIMD） */
export const visionSupported = (): Promise<boolean> => FilesetResolver.isSimdSupported();

/** 建立偵測器：`createVisionTask((files) => PoseLandmarker.createFromOptions(files, …))`。一次只建一個 */
export async function createVisionTask<T>(create: (files: Fileset) => Promise<T>): Promise<T> {
  blockTelemetry();
  const g = globalThis as unknown as ModuleGlobal;
  const moduleConfig = { printErr: wasmPrintErr };
  g.Module = moduleConfig;
  try {
    return await create({
      wasmLoaderPath: abs(wasmLoaderUrl),
      wasmBinaryPath: abs(wasmBinaryUrl),
    });
  } finally {
    /* tasks-vision 建立模組後會清掉；載入失敗時這裡清 */
    if (g.Module === moduleConfig) g.Module = undefined;
  }
}
