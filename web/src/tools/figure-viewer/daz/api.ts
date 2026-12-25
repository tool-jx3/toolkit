/** Worker 裡的素材庫：放檔案、列清單、讀角色。畫面這邊用 client.ts 呼叫 */
import type { DazMorph, Offsets } from './dson';
import { type Dropped, Library } from './library';
import { type DazPose, type Entry, type Loaded, Pack } from './pack';
import type { SurfaceChange } from './surface';

export interface DazApi {
  open(
    files: readonly Dropped[],
    onProgress: (done: number, all: number) => void,
  ): Promise<{ entries: Entry[]; files: number; broken: string[] }>;
  load(path: string): Promise<Loaded>;
  bytes(url: string): Promise<Uint8Array<ArrayBuffer> | null>;
  morphFiles(folder: string): Promise<string[]>;
  morphs(paths: readonly string[]): Promise<DazMorph[]>;
  offsets(file: string, id: string): Promise<Offsets | null>;
  pose(path: string): Promise<DazPose | null>;
  look(path: string): Promise<{ changes: SurfaceChange[]; missing: string[] }>;
}
export function makeApi(): DazApi {
  const library = new Library();
  const pack = new Pack(library);
  return {
    async open(files, onProgress) {
      const { broken } = await library.open(files);
      let last = 0;
      const entries = await pack.entries((done, all) => {
        /* 不用每讀一個就報一次 */
        const now = Date.now();
        if (now - last < 80 && done < all) return;
        last = now;
        onProgress(done, all);
      });
      return { entries, files: library.size, broken };
    },
    load: (path) => pack.load(path),
    bytes: (url) => pack.bytes(url),
    morphFiles: async (folder) => pack.morphFiles(folder),
    morphs: (paths) => pack.morphs(paths),
    offsets: (file, id) => pack.offsets(file, id),
    pose: (path) => pack.pose(path),
    look: (path) => pack.look(path),
  };
}
