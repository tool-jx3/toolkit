/** 整組游標打包：Windows（ZIP）、Linux（tar.gz）、網頁（CSS＋PNG）、每個游標一張 PNG */
import { gzipSync } from 'fflate';
import type { ZipEntry } from '@/core/files';
import { FRAMES } from './compose';
import {
  aniFile,
  cssFile,
  curFile,
  FILE_NAME,
  folderName,
  infFile,
  packFrames,
  schemeName,
  type TarEntry,
  tarFile,
  X_NAMES,
  xcursorFile,
} from './formats';
import type { FrameSet } from './frames';
import { type CursorDoc, titleOf } from './model';
import { ROLES, type Role } from './parts';
import type { Bitmap } from './raster';
import { ROLE } from './strings';

/** 讓畫面有空檔更新進度 */
const breathe = () => new Promise<void>((r) => setTimeout(r, 0));
export type Progress = (done: number, total: number) => void;

/** 一個游標的 Windows 檔：會動的是 .ani，不動的是 .cur */
export function windowsCursor(
  set: FrameSet,
  role: Role,
  sizes: readonly number[],
  pace: number,
): { name: string; data: Uint8Array<ArrayBuffer> } {
  const at = (t: number) => curFile(sizes.map((s) => set.bitmap(role, t, s)));
  if (!set.moving(role)) return { name: `${FILE_NAME[role]}.cur`, data: at(0) };
  return {
    name: `${FILE_NAME[role]}.ani`,
    data: aniFile(
      Array.from({ length: FRAMES }, (_, t) => at(t)),
      pace,
    ),
  };
}
export function readme(d: CursorDoc): string {
  const name = schemeName(titleOf(d));
  return `\ufeff${[
    `${name}`,
    '',
    '【安裝】',
    '1. 先把整個 ZIP 解壓縮（不要直接在 ZIP 裡面開）。',
    '2. 在 install.inf 按右鍵，選「安裝」。Windows 11 要先選「顯示其他選項」。問要不要允許變更時選「是」。',
    '3. 打開「設定 → 藍牙與裝置 → 滑鼠 → 其他滑鼠設定」，到「指標」分頁，在「配置」選這一組，按「套用」。',
    '',
    '【看不清楚小人】',
    '「設定 → 協助工具 → 滑鼠指標與觸控」把大小調到 3，就會照原本的 64 × 64 顯示。',
    '',
    '【不想用安裝檔】',
    '在「指標」分頁選一個項目，按「瀏覽」，選下面對應的檔案。',
    ...ROLES.map((r) => `　${ROLE[r]}：${FILE_NAME[r]}`),
    '',
    '【換回來、移除】',
    '在「配置」選「Windows 預設值」就換回原本的。要移除時先換回預設，再選這一組按「刪除」，',
    `然後刪掉 C:\\Windows\\Cursors\\${folderName(titleOf(d))} 這個資料夾。`,
    ...(d.author.trim() ? ['', `製作：${d.author.trim()}`] : []),
    '',
  ].join('\r\n')}`;
}
export async function windowsPack(
  d: CursorDoc,
  set: FrameSet,
  sizes: readonly number[],
  onProgress?: Progress,
): Promise<ZipEntry[]> {
  const files = {} as Record<Role, string>;
  const out: ZipEntry[] = [];
  for (const [i, role] of ROLES.entries()) {
    const f = windowsCursor(set, role, sizes, d.pace);
    files[role] = f.name;
    out.push(f);
    onProgress?.(i + 1, ROLES.length);
    await breathe();
  }
  return [
    { name: 'install.inf', data: infFile(titleOf(d), files) },
    { name: '使用說明.txt', data: readme(d) },
    ...out,
  ];
}

export async function linuxPack(
  d: CursorDoc,
  set: FrameSet,
  sizes: readonly number[],
  onProgress?: Progress,
): Promise<Uint8Array<ArrayBuffer>> {
  const dir = folderName(titleOf(d));
  const ms = Math.round((d.pace * 1000) / 60);
  const enc = new TextEncoder();
  const out: TarEntry[] = [
    {
      name: `${dir}/index.theme`,
      data: enc.encode(`[Icon Theme]\nName=${schemeName(titleOf(d))}\nComment=TRPG Toolkit\n`),
    },
    {
      name: `${dir}/cursor.theme`,
      data: enc.encode(`[Icon Theme]\nName=${schemeName(titleOf(d))}\nInherits=${dir}\n`),
    },
  ];
  for (const [i, role] of ROLES.entries()) {
    const n = set.moving(role) ? FRAMES : 1;
    const all = Array.from({ length: n }, (_, t) => sizes.map((s) => set.bitmap(role, t, s)));
    /* 連續一樣的格子併起來，停久一點 */
    const { steps } = packFrames(all.map((f) => curFile(f)));
    let at = 0;
    const frames = steps.map((s) => {
      const f = { images: all[at]!, ms: n > 1 ? s.ticks * ms : 0 };
      at += s.ticks;
      return f;
    });
    const [main, ...links] = X_NAMES[role];
    out.push({ name: `${dir}/cursors/${main}`, data: xcursorFile(frames) });
    for (const l of links) out.push({ name: `${dir}/cursors/${l}`, link: main });
    onProgress?.(i + 1, ROLES.length);
    await breathe();
  }
  return gzipSync(tarFile(out)) as Uint8Array<ArrayBuffer>;
}

export function bitmapCanvas(b: Bitmap): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = b.size;
  c.height = b.size;
  c.getContext('2d')?.putImageData(
    new ImageData(new Uint8ClampedArray(b.data.slice().buffer), b.size, b.size),
    0,
    0,
  );
  return c;
}
/** 網頁用的 CSS：圖直接寫在裡面 */
export function webCss(d: CursorDoc, set: FrameSet, size: number, force: boolean): string {
  const images = Object.fromEntries(
    ROLES.map((r) => {
      const b = set.bitmap(r, 0, size);
      return [r, { url: bitmapCanvas(b).toDataURL('image/png'), hot: b.hot }];
    }),
  ) as Record<Role, { url: string; hot: readonly [number, number] }>;
  return `/* ${titleOf(d).replace(/\*\//g, '')}（TRPG Toolkit 滑鼠游標產生器） */\n${cssFile(images, force)}`;
}
export function pngEntries(set: FrameSet, size: number): ZipEntry[] {
  return ROLES.map((r) => {
    const url = bitmapCanvas(set.bitmap(r, 0, size)).toDataURL('image/png');
    return {
      name: `${ROLE[r]}.png`,
      data: Uint8Array.from(atob(url.split(',')[1]!), (c) => c.charCodeAt(0)),
      level: 0,
    };
  });
}
