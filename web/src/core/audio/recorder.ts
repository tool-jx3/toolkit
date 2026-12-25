/** 用麥克風錄音（2026-12-24 從錄音道具搬來，和歌聲和聲產生器共用）。錄音只留在瀏覽器裡 */
import { keepFiles } from '@/core/mine/shelf';

export const canRecord = (): boolean =>
  typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

export interface RecordOptions {
  /** 到這個長度自動停（秒） */
  maxSeconds: number;
  /** 回音消除：可能開著喇叭時用；唱歌會把聲音弄怪，要關掉 */
  echoCancellation: boolean;
  /** 自動調音量：說話用；唱歌的強弱會被拉平，要關掉 */
  autoGainControl: boolean;
  /** 每 0.1 秒：錄了幾秒、現在多大聲（0～1） */
  onTick?: (now: { seconds: number; level: number }) => void;
  /** 麥克風開好、開始錄的那一刻（要跟著伴奏唱時在這裡放伴奏） */
  onStart?: () => void;
}
export interface Recording {
  stop(): void;
  /** 停了之後的檔案 */
  readonly done: Promise<Blob>;
}

const TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'];

/** 收進「我的聲音」時的名字：「錄音 12-25 0940.webm」 */
function recordingName(blob: Blob): string {
  const two = (n: number) => `${n}`.padStart(2, '0');
  const t = new Date();
  const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
  return `錄音 ${two(t.getMonth() + 1)}-${two(t.getDate())} ${two(t.getHours())}${two(t.getMinutes())}.${ext}`;
}

/** 問麥克風的權限並開始錄；使用者不給權限時丟出錯誤。錄好的也收進「我的聲音」（`@/core/mine`） */
export async function startRecording({
  maxSeconds,
  echoCancellation,
  autoGainControl,
  onTick,
  onStart,
}: RecordOptions): Promise<Recording> {
  /* 效果要自己加，瀏覽器的降噪會把聲音弄怪 */
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation, noiseSuppression: false, autoGainControl },
  });
  const close = () => {
    for (const t of stream.getTracks()) t.stop();
  };
  try {
    const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(
      stream,
      type ? { mimeType: type, audioBitsPerSecond: 128000 } : undefined,
    );
    const stop = () => {
      if (rec.state !== 'inactive') rec.stop();
    };
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const ctx = new AudioContext();
    const meter = ctx.createAnalyser();
    meter.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(meter);
    const buf = new Float32Array(meter.fftSize);
    let t0 = performance.now();
    const tick = window.setInterval(() => {
      meter.getFloatTimeDomainData(buf);
      let peak = 0;
      for (const v of buf) peak = Math.max(peak, Math.abs(v));
      const seconds = (performance.now() - t0) / 1000;
      onTick?.({ seconds, level: Math.min(1, peak * 1.6) });
      if (seconds >= maxSeconds) stop();
    }, 100);
    const done = new Promise<Blob>((resolve, reject) => {
      rec.onstart = () => {
        t0 = performance.now();
        onStart?.();
      };
      rec.onstop = () => resolve(new Blob(chunks, { type: rec.mimeType || type || 'audio/webm' }));
      rec.onerror = () => reject(new Error('錄音中斷了。'));
    }).finally(() => {
      window.clearInterval(tick);
      void ctx.close();
      close();
    });
    rec.start(500);
    done.then((blob) => keepFiles([{ blob, name: recordingName(blob) }], true)).catch(() => {});
    return { stop, done };
  } catch (e) {
    close();
    throw e;
  }
}
