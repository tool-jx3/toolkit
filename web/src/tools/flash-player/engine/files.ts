/** 動畫自己要讀的檔案（分成好幾個檔的老遊戲）：只從使用者放進來的檔案找，不連到外面（純函式）。 */

const clean = (path: string): string => {
  let p = path;
  try {
    p = decodeURIComponent(p);
  } catch {
    /* 照原樣比 */
  }
  return p.replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase();
};

const baseName = (path: string) => path.slice(path.lastIndexOf('/') + 1);

export interface FileRequest {
  /** 相對路徑或檔名；連到外面的是整個網址 */
  name: string;
  /** 想連到外面的網站 */
  outside: boolean;
}

/** 動畫要求的網址 → 檔名（和這一頁同一個資料夾的算自己的檔案，其他都是外面的） */
export function describeRequest(url: string, pageUrl: string): FileRequest {
  const page = new URL(pageUrl);
  const u = new URL(url, page);
  const folder = page.pathname.slice(0, page.pathname.lastIndexOf('/') + 1);
  if (u.protocol === 'file:') return { name: baseName(clean(u.pathname)), outside: false };
  if (u.origin === page.origin) {
    const path = u.pathname.startsWith(folder) ? u.pathname.slice(folder.length) : u.pathname;
    return { name: clean(path), outside: false };
  }
  return { name: u.href, outside: true };
}

/** 路徑整個相同的優先，再來是路徑結尾相同，最後只比檔名；大小寫不分 */
export function findFile<T extends { name: string }>(
  files: readonly T[],
  { name, outside }: FileRequest,
): T | null {
  const want = outside ? clean(new URL(name).pathname) : name;
  if (!want) return null;
  const list = files.map((f) => ({ f, path: clean(f.name) }));
  return (
    list.find((x) => x.path === want)?.f ??
    list.find((x) => x.path.endsWith(`/${want}`))?.f ??
    list.find((x) => baseName(x.path) === baseName(want))?.f ??
    null
  );
}
