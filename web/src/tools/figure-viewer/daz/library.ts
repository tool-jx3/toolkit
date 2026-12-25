/**
 * DAZ 的素材庫：把使用者放進來的 ZIP、資料夾當成一個大資料夾來找檔案（規格 3.1）。
 *
 * duf、dsf 裡寫的都是「從素材庫的最上層算起」的路徑（/data/…、/Runtime/Textures/…），
 * 使用者放的可能是商品的 ZIP（外面多一層 Content）、整個素材庫，或中間的某一層。
 */
import { indexZip } from '@/core/files/zipIndex';

export interface LibraryFile {
  /** 從素材庫最上層算起，保留大小寫 */
  path: string;
  size: number;
  read(): Promise<Uint8Array<ArrayBuffer>>;
}
/** 使用者放進來的一個檔案；從資料夾來的帶著路徑 */
export interface Dropped {
  file: File;
  path: string;
}
/** 素材庫最上層會有的資料夾 */
const ROOTS = new Set([
  'data',
  'runtime',
  'people',
  'figures',
  'props',
  'environments',
  'environment',
  'scenes',
  'scene subsets',
  'presets',
  'light presets',
  'camera presets',
  'render presets',
  'render settings',
  'shader presets',
  'animals',
  'vehicles',
  'aniblocks',
  'poses',
  'general',
  'my library',
]);

export const safeDecode = (s: string): string => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};
/** 比對用：小寫、正斜線、沒有開頭的斜線 */
export const keyOf = (path: string): string =>
  path
    .replaceAll('\\', '/')
    .replace(/^\/+/, '')
    .replace(/\/{2,}/g, '/')
    .toLowerCase();

/** 拿掉素材庫外面的那幾層 */
export function trimRoot(path: string): string {
  const parts = path.replaceAll('\\', '/').split('/').filter(Boolean);
  const names = parts.slice(0, -1).map((p) => p.toLowerCase());
  const content = names.indexOf('content');
  if (content >= 0) return parts.slice(content + 1).join('/');
  /* data、runtime 最確定；「People/Genesis 8/Poses」這種裡面又有同名的，要取最外面的 */
  const sure = names.findIndex((n) => n === 'data' || n === 'runtime');
  const at = sure >= 0 && !names.slice(0, sure).includes('people') ? sure : -1;
  const first = at >= 0 ? at : names.findIndex((n) => ROOTS.has(n) && n !== 'my library');
  return parts.slice(Math.max(0, first)).join('/');
}

export class Library {
  private readonly files = new Map<string, LibraryFile>();
  /** 檔名 → 同名的檔案：路徑對不起來時用 */
  private readonly names = new Map<string, LibraryFile[]>();

  get size(): number {
    return this.files.size;
  }
  all(): IterableIterator<LibraryFile> {
    return this.files.values();
  }
  add(f: LibraryFile): void {
    const key = keyOf(f.path);
    if (!key) return;
    const old = this.files.get(key);
    this.files.set(key, f);
    const name = key.slice(key.lastIndexOf('/') + 1);
    const list = this.names.get(name) ?? [];
    if (old) list.splice(list.indexOf(old), 1);
    list.push(f);
    this.names.set(name, list);
  }
  async open(list: readonly Dropped[]): Promise<{ broken: string[] }> {
    const broken: string[] = [];
    for (const { file, path } of list) {
      if (/\.zip$/i.test(file.name)) {
        try {
          for (const item of await indexZip(file))
            this.add({ path: trimRoot(item.path), size: item.size, read: item.read });
        } catch {
          broken.push(file.name);
        }
      } else
        this.add({
          path: trimRoot(path || file.name),
          size: file.size,
          read: async () => new Uint8Array(await file.arrayBuffer()),
        });
    }
    return { broken };
  }
  /** 照 duf 裡寫的路徑找；資料夾對不起來時，找同名而且上面幾層最像的 */
  find(url: string): LibraryFile | null {
    const key = keyOf(safeDecode(url));
    const hit = this.files.get(key);
    if (hit) return hit;
    const parts = key.split('/');
    const list = this.names.get(parts.at(-1) ?? '');
    if (!list?.length) return null;
    const score = (f: LibraryFile) => {
      const other = keyOf(f.path).split('/');
      let n = 0;
      while (n < parts.length && n < other.length && parts.at(-1 - n) === other.at(-1 - n)) n++;
      return n;
    };
    const best = [...list].sort((a, b) => score(b) - score(a))[0]!;
    return list.length === 1 || score(best) >= 2 ? best : null;
  }
  /** 某個資料夾底下（含更裡面）的檔案 */
  under(folder: string): LibraryFile[] {
    const key = `${keyOf(safeDecode(folder)).replace(/\/$/, '')}/`;
    const out: LibraryFile[] = [];
    for (const [k, f] of this.files) if (k.startsWith(key)) out.push(f);
    return out;
  }
}
