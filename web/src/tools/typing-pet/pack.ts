/** 匯出：Typing Pet 用的圖包、網頁版與 OBS 版（單一 HTML） */
import { formatBytes, readAsDataUrl, safeFileName, type ZipEntry, zipFiles } from '@/core/files';
import { mountedHtml } from '@/core/interactive';
import { exportAnimation } from '@/core/timeline';
import { pictureBlob } from '@/core/vector';
import { clipSource } from '@/ui/PictureMotion';
import { actClip, actPicture, type Bitmaps, moves } from './art';
import { CODES, keyLabel, VK } from './keys';
import { type Act, type PetDoc, reactionsOf, STATES, sameKeys } from './model';
import { mountPet, type PetConfig, petCss } from './player';
import { LABELS, S } from './strings';

/** Typing Pet 的上限（官方說明：一張 15 MB、300 格） */
export const PET_BYTES = 15 * 1024 * 1024;
export const PET_FRAMES = 300;

interface Run {
  signal?: AbortSignal;
  onProgress?: (done: number, total: number) => void;
}
export const petName = (d: Pick<PetDoc, 'name'>): string => d.name.trim() || S.name;
/** 圖包裡的檔名：前三張固定，反應是「反應_01_Enter_用力送出」 */
export function packNames(d: Pick<PetDoc, 'acts'>): string[] {
  const head = ['1_基本', '2_左手', '3_右手'];
  return d.acts.map((a, i) =>
    i < STATES.length
      ? head[i]!
      : safeFileName(
          [
            '反應',
            String(i - STATES.length + 1).padStart(2, '0'),
            a.trigger.replace(/\+/g, '＋'),
            a.name.trim(),
          ]
            .filter(Boolean)
            .join('_'),
          { maxLength: 60 },
        ),
  );
}
async function encode(
  d: PetDoc,
  act: Act,
  bitmaps: Bitmaps,
  colors: number,
  signal?: AbortSignal,
): Promise<{ blob: Blob; frames: number }> {
  if (!d.pack.moving || !moves(act)) {
    const { blob } = await pictureBlob(actPicture(d, act, bitmaps), 'png', 1);
    return { blob, frames: 1 };
  }
  const r = await exportAnimation(clipSource(actClip(d, act, bitmaps)), {
    format: 'apng',
    fps: d.pack.fps,
    colors,
    fileName: 'pet',
    signal,
  });
  return { blob: r.blob, frames: r.frames };
}

/** 放進圖包的說明 */
export function guideText(d: PetDoc): string {
  const names = packNames(d);
  const rows = reactionsOf(d).map((a, i) => {
    const file = names[i + STATES.length]!;
    const key =
      a.trigger === 'Idle'
        ? '（Typing Pet 沒有「一陣子沒打字」，自己挑一個鍵）'
        : a.trigger
          ? keyLabel(a.trigger)
          : '（自己挑一個鍵）';
    return `  ${file}.png：${key}`;
  });
  const twice = sameKeys(d);
  return [
    `${petName(d)}：Typing Pet 用的圖`,
    '',
    'Typing Pet 是免費的桌面小程式（Windows、Mac），請到作者的頁面下載：',
    'https://github.com/swoonqx/TypingPet',
    '',
    '怎麼放進去',
    '1. 打開 Typing Pet 的設定，切到「圖片」。',
    '2. 基本、左手、右手三格，分別換成 1_基本.png、2_左手.png、3_右手.png。',
    '3. 每一個反應：新增一個圖案，設定觸發的按鍵，再把圖換成下面那一張。',
    '4. 全部放好之後，在「預設組」存起來；它可以匯出成一個檔案，分享給別人就不用再放一次。',
    '',
    '反應與按鍵',
    ...(rows.length ? rows : ['  （沒有反應）']),
    ...(twice.length
      ? ['', `注意：${twice.map(keyLabel).join('、')} 用在兩張以上，Typing Pet 一個鍵只能設一次。`]
      : []),
    '',
    '每一張都是 800 × 500、透明底，會動的是 APNG（副檔名一樣是 .png）。',
    'Typing Pet 的圖一張最多 15 MB、300 格。',
    '桌寵按鍵時的跳動由 Typing Pet 自己做，在它的設定裡調。',
    '',
  ].join('\r\n');
}
export interface PetPack {
  blob: Blob;
  /** 超過 Typing Pet 上限的檔名 */
  heavy: string[];
}
export async function petPack(d: PetDoc, bitmaps: Bitmaps, run: Run = {}): Promise<PetPack> {
  const names = packNames(d);
  const entries: ZipEntry[] = [
    { name: '怎麼放進 Typing Pet.txt', data: new TextEncoder().encode(`\ufeff${guideText(d)}`) },
  ];
  const heavy: string[] = [];
  for (const [i, act] of d.acts.entries()) {
    run.signal?.throwIfAborted();
    run.onProgress?.(i, d.acts.length);
    const { blob, frames } = await encode(d, act, bitmaps, 256, run.signal);
    if (blob.size > PET_BYTES || frames > PET_FRAMES)
      heavy.push(`${names[i]}（${formatBytes(blob.size)}）`);
    entries.push({
      name: `${names[i]}.png`,
      data: new Uint8Array(await blob.arrayBuffer()),
      level: 0,
    });
  }
  run.onProgress?.(d.acts.length, d.acts.length);
  return { blob: new Blob([zipFiles(entries)], { type: 'application/zip' }), heavy };
}

export const petConfig = (d: PetDoc, mode: PetConfig['mode'], global: boolean): PetConfig => ({
  mode,
  global,
  acts: d.acts.map((a) => ({
    name: a.name,
    key: a.trigger ? keyLabel(a.trigger) : '',
    trigger: a.trigger,
  })),
  stay: d.play.stay * 100,
  hop: d.style.hop,
  count: d.play.count,
  auto: d.play.auto,
  port: d.play.port,
  back: d.style.back,
  codes: mode === 'page' ? CODES : {},
  vk: mode === 'obs' ? VK : {},
  labels: { ...LABELS },
});
const PAGE = {
  page: 'html,body{margin:0}body{box-sizing:border-box;min-height:100vh;padding:20px 16px;background:#fff;color:#23262e}@media (prefers-color-scheme:dark){body{background:#1d2026;color:#eceef2}}',
  obs: 'html,body{margin:0;height:100%;overflow:hidden;background:transparent}',
};
/** 一個檔案的網頁：圖都包在裡面 */
export async function petHtml(
  d: PetDoc,
  bitmaps: Bitmaps,
  mode: PetConfig['mode'],
  run: Run = {},
): Promise<Blob> {
  const config = petConfig(d, mode, true);
  for (const [i, act] of d.acts.entries()) {
    run.signal?.throwIfAborted();
    run.onProgress?.(i, d.acts.length);
    /* 平塗的圖減到 128 色看不出差別，比 WebP 還小 */
    const { blob } = await encode(d, act, bitmaps, 128, run.signal);
    config.acts[i]!.src = await readAsDataUrl(blob);
  }
  run.onProgress?.(d.acts.length, d.acts.length);
  const { standalone } = mountedHtml({
    name: S.name,
    prefix: 'tp',
    title: petName(d),
    page: PAGE[mode],
    css: petCss,
    mount: mountPet,
    config,
  });
  return new Blob([standalone], { type: 'text/html;charset=utf-8' });
}
