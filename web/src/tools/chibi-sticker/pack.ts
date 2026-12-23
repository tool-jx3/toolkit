/** 整組打包：檔名、Discord 貼圖的大小（320 × 320、512 KB 以內、動態最長 5 秒） */
import { safeFileName, type ZipEntry, zipFiles } from '@/core/files';
import { exportAnimation } from '@/core/timeline';
import { pictureBlob } from '@/core/vector';
import { clipSource } from '@/ui/PictureMotion';
import { cardClip, cardPicture } from './art';
import { type ChibiDoc, SIZE } from './model';
import { S } from './strings';

export const DISCORD_SIDE = 320;
export const DISCORD_BYTES = 512 * 1024;
/** 每一張的檔名：「角色_表情」，重複的加號碼 */
export function cardNames(d: Pick<ChibiDoc, 'name' | 'cards'>): string[] {
  const used = new Set<string>();
  return d.cards.map((c, i) => {
    const base = safeFileName(`${d.name.trim() || S.name}_${c.name.trim() || i + 1}`);
    let name = base;
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base}_${n}`;
    used.add(name.toLowerCase());
    return name;
  });
}
export interface PackResult {
  blob: Blob;
  /** 超過 Discord 上限的檔名 */
  heavy: string[];
}
export async function discordPack(
  d: ChibiDoc,
  moving: boolean,
  {
    signal,
    onProgress,
  }: { signal?: AbortSignal; onProgress?: (done: number, total: number) => void } = {},
): Promise<PackResult> {
  const names = cardNames(d);
  const entries: ZipEntry[] = [];
  const heavy: string[] = [];
  const scale = DISCORD_SIDE / SIZE;
  for (const [i, card] of d.cards.entries()) {
    signal?.throwIfAborted();
    onProgress?.(i, d.cards.length);
    const still = !moving || card.motion === 'none';
    let data: Uint8Array<ArrayBuffer>;
    if (still)
      data = new Uint8Array(
        await (await pictureBlob(cardPicture(d, card, d.style), 'png', scale)).blob.arrayBuffer(),
      );
    else {
      /* 色塊少，減到 128 色看不出差別，檔案小很多；還是太大就降影格率 */
      let bytes = new Uint8Array();
      for (const fps of [15, 10, 8]) {
        const r = await exportAnimation(clipSource(cardClip(d, card, d.style)), {
          format: 'apng',
          fps,
          scale,
          colors: 128,
          fileName: names[i],
          signal,
        });
        bytes = new Uint8Array(await r.blob.arrayBuffer());
        if (bytes.length <= DISCORD_BYTES) break;
      }
      data = bytes;
    }
    if (data.length > DISCORD_BYTES) heavy.push(names[i]!);
    entries.push({ name: `${names[i]}.png`, data, level: 0 });
  }
  onProgress?.(d.cards.length, d.cards.length);
  return { blob: new Blob([zipFiles(entries)], { type: 'application/zip' }), heavy };
}
