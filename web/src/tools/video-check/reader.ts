/**
 * 一格一格讀影片檔（mediabunny：拆檔案，解碼交給瀏覽器的 WebCodecs）。用到時才載入這個檔。
 * 用 <video> 跳著看會漏格，看不出少一格、閃一格這種問題，所以要自己讀。
 */
import {
  AudioSampleSink,
  BlobSource,
  Input,
  MATROSKA,
  MP4,
  QTFF,
  VideoSampleSink,
  WEBM,
} from 'mediabunny';
import type { SoundData } from './findings';
import { LoudnessMeter } from './loudness';

export interface ReadResult {
  /** 這個瀏覽器解不開影像時是 false（改用跳的看） */
  frames: boolean;
  codec: string;
  soundCodec: string;
  sound: SoundData | null;
  end: number;
}
const pause = () => new Promise<void>((r) => setTimeout(r, 0));

export async function readMovie(
  blob: Blob,
  onFrame: (draw: (ctx: CanvasRenderingContext2D) => void, time: number) => void,
  onProgress: (ratio: number) => void,
  signal: AbortSignal,
): Promise<ReadResult> {
  const input = new Input({
    formats: [MP4, QTFF, WEBM, MATROSKA],
    source: new BlobSource(blob),
  });
  const stop = () => input.dispose();
  signal.addEventListener('abort', stop, { once: true });
  try {
    const video = await input.getPrimaryVideoTrack();
    const audio = await input.getPrimaryAudioTrack();
    if (!video) throw new Error('這個檔案沒有影像。');
    const codec = (await video.getCodec()) ?? '';
    const soundCodec = audio ? ((await audio.getCodec()) ?? '不明') : '';
    const readable = typeof VideoDecoder === 'function' && (await video.canDecode());
    const total = Math.max(0.1, (await input.getDurationFromMetadata()) ?? 0.1);
    let end = 0;
    let last = performance.now();
    /** 每 24 毫秒讓一次，畫面才不會卡住 */
    const breathe = async () => {
      if (performance.now() - last < 24) return;
      await pause();
      last = performance.now();
      signal.throwIfAborted();
    };
    const pictureShare = audio ? 0.9 : 1;
    if (readable) {
      for await (const s of new VideoSampleSink(video).samples()) {
        const { timestamp, duration } = s;
        /* 開頭剪掉的部分時間是負的，播放時看不到 */
        if (timestamp + duration > 1e-4) {
          const t = Math.max(0, timestamp);
          onFrame((ctx) => s.draw(ctx, 0, 0, ctx.canvas.width, ctx.canvas.height), t);
          end = Math.max(end, timestamp + duration);
        }
        s.close();
        onProgress(Math.min(1, end / total) * pictureShare);
        await breathe();
      }
    }
    let sound: SoundData | null = null;
    if (audio && typeof AudioDecoder === 'function' && (await audio.canDecode())) {
      const rate = await audio.getSampleRate();
      const channels = Math.min(8, await audio.getNumberOfChannels());
      const meter = new LoudnessMeter(rate, channels);
      let planes = Array.from({ length: channels }, () => new Float32Array(0));
      for await (const s of new AudioSampleSink(audio).samples()) {
        const n = s.numberOfFrames;
        if (planes[0]!.length < n) planes = planes.map(() => new Float32Array(n));
        for (let c = 0; c < channels; c++)
          s.copyTo(planes[c]!, { planeIndex: c, format: 'f32-planar' });
        meter.add(planes, n);
        const at = s.timestamp + s.duration;
        s.close();
        onProgress(pictureShare + Math.min(1, at / total) * (1 - pictureShare));
        await breathe();
      }
      sound = meter.finish();
    }
    return { frames: readable && end > 0, codec, soundCodec, sound, end };
  } finally {
    signal.removeEventListener('abort', stop);
    input.dispose();
    signal.throwIfAborted();
  }
}
