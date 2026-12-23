/** 算聲音（Worker）與播放：不存檔、不列入復原的部分 */
import { create } from 'zustand';
import { type AudioPlayer, createAudioPlayer, type PcmAudio } from '@/core/audio';
import { canUseWorker, WorkerFailedError, wrapWorker } from '@/core/worker';
import type { BgmWorkerApi } from './bgm.worker';
import { mixOf, type Recipe, songOf } from './model';
import { renderSong } from './render';

export const player: AudioPlayer = createAudioPlayer();
export const useSession = create<{ busy: boolean; error: string | null; ready: boolean }>(() => ({
  busy: true,
  error: null,
  ready: false,
}));

let worker: ReturnType<typeof wrapWorker<BgmWorkerApi>> | null | undefined;
export async function renderRecipe(r: Recipe): Promise<PcmAudio> {
  const [song, mix] = [songOf(r), mixOf(r)];
  if (worker === undefined)
    try {
      worker = canUseWorker()
        ? wrapWorker<BgmWorkerApi>(
            new Worker(new URL('./bgm.worker.ts', import.meta.url), {
              type: 'module',
              name: '配樂產生器',
            }),
          )
        : null;
    } catch {
      worker = null;
    }
  if (worker)
    try {
      return (await worker.api.render(song, mix)) as PcmAudio;
    } catch (e) {
      if (!(e instanceof WorkerFailedError)) throw e;
      worker = null;
    }
  /* 開不起來就在主執行緒算，算一段讓一次 */
  return renderSong(song, mix, undefined, async () => {
    await new Promise((ok) => setTimeout(ok, 0));
    return true;
  });
}

let last: { key: string; pcm: PcmAudio } | null = null;
/** 有算好的就直接用 */
export async function audioOf(r: Recipe): Promise<PcmAudio> {
  const key = JSON.stringify(r);
  if (last?.key === key) return last.pcm;
  const pcm = await renderRecipe(r);
  return pcm;
}
const toBuffer = (pcm: PcmAudio): AudioBuffer => {
  const b = new AudioBuffer({
    length: pcm.channels[0]!.length,
    sampleRate: pcm.sampleRate,
    numberOfChannels: pcm.channels.length,
  });
  pcm.channels.forEach((c, i) => {
    b.copyToChannel(c as Float32Array<ArrayBuffer>, i);
  });
  return b;
};
let wanted: Recipe | null = null;
let playNext = false;
let working = false;
async function pump(): Promise<void> {
  while (wanted) {
    const r = wanted;
    const key = JSON.stringify(r);
    wanted = null;
    useSession.setState({ busy: true, error: null });
    try {
      const pcm = await audioOf(r);
      last = { key, pcm };
      if (wanted) continue;
      const was = player.playing;
      const at = player.duration ? player.time() / player.duration : 0;
      player.setLoop(r.kind === 'bgm' && r.end === 'loop');
      player.use(toBuffer(pcm));
      useSession.setState({ ready: true });
      if (playNext) void player.play(0);
      /* 播到一半改了設定：從差不多的地方接著播 */ else if (was)
        void player.play(at < 0.98 ? at * player.duration : 0);
      playNext = false;
    } catch (e) {
      console.warn('配樂產生器：算不出聲音', e);
      useSession.setState({ error: '聲音算不出來，請重新整理頁面再試一次。' });
    }
  }
  useSession.setState({ busy: false });
}
let timer = 0;
/** 設定變了：等一下再算（拖滑桿時只算最後一次） */
export function request(r: Recipe): void {
  wanted = r;
  useSession.setState({ busy: true });
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (working) return;
    working = true;
    void pump().finally(() => {
      working = false;
    });
  }, 180);
}
/** 算好之後從頭播（按「作一首新的」時） */
export const playWhenReady = (): void => {
  playNext = true;
};
