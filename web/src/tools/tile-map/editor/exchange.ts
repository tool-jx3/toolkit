/** 讀入別的地圖編輯器的地圖：整理選進來的檔案、把圖塊表切進圖庫、換上地圖（一步復原） */
import { readAsBytes, unzipFiles } from '@/core/files';
import { detectImageType, loadImage } from '@/core/image';
import { baseName, buildMap, type Incoming, mapKind } from '../model/exchange';
import { libraryTiles, MAX_LIBRARY_TILES } from '../model/library';
import { MAX_IMAGE_SIDE } from '../model/sheet';
import { DEFAULT_BACKGROUND, LIMITS, type Rect, type TileDef } from '../model/types';
import { S } from '../strings';
import { notify, syncLayers } from './actions';
import { freshSetName, importTiles, newSet } from './libraryActions';
import { fitView } from './MapCanvas';
import { commitMap, libraryNow, setEditor, usePrefs } from './store';
import { assets, preloadImages } from './tiles';
import { visibility } from './visible';

export interface Bag {
  /** 小寫檔名 → 內容 */
  files: ReadonlyMap<string, { name: string; bytes: Uint8Array }>;
  /** 是地圖的檔案 */
  maps: { name: string; kind: 'tiled' | 'ldtk' }[];
}
export const EMPTY_BAG: Bag = { files: new Map(), maps: [] };
/** 選進來的檔案（ZIP 拆開）加進袋子 */
export async function addFiles(bag: Bag, files: readonly File[]): Promise<Bag> {
  const next = new Map(bag.files);
  for (const f of files) {
    const bytes = await readAsBytes(f);
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
      for (const e of unzipFiles(bytes)) {
        const name = baseName(e.name);
        if (name && !name.startsWith('.')) next.set(name.toLowerCase(), { name, bytes: e.data });
      }
    } else next.set(f.name.toLowerCase(), { name: f.name, bytes });
  }
  const maps: Bag['maps'] = [];
  for (const { name, bytes } of next.values()) {
    if (!/\.(tmx|tmj|json|ldtk)$/i.test(name)) continue;
    const kind = mapKind(bytes);
    if (kind) maps.push({ name, kind });
  }
  return { files: next, maps };
}
export const fileIn =
  (bag: Bag) =>
  (name: string): Uint8Array | undefined =>
    bag.files.get(name.toLowerCase())?.bytes;

/** 圖片：名字一樣的，或存成同名的 PNG、WebP（LDtk 可以直接用 .aseprite，瀏覽器讀不了） */
export const imageIn =
  (bag: Bag) =>
  (name: string): Uint8Array | undefined => {
    const find = fileIn(bag);
    const stem = name.replace(/\.[^.]+$/, '');
    const own = /\.(png|jpe?g|webp)$/i.test(name) ? find(name) : undefined;
    return own ?? find(`${stem}.png`) ?? find(`${stem}.webp`);
  };

type Cut = Omit<TileDef, 'id' | 'set' | 'src'>;
/** 換成讀入的地圖；圖塊加進圖庫（同一張圖切過的直接用原本的） */
export async function takeMap(m: Incoming, bag: Bag): Promise<boolean> {
  const find = imageIn(bag);
  const known = new Map(libraryTiles(libraryNow()).map((t) => [`${t.src}|${t.rect.join()}`, t]));
  const defs = new Map<string, TileDef>();
  let added = 0;
  let tight = false;
  for (const [s, set] of m.tilesets.entries()) {
    const used = new Set<number>();
    for (const l of m.layers) for (const c of l.cells) if (c?.s === s) used.add(c.n);
    if (!used.size) continue;
    /* 每張圖：切出來的圖塊與它們的編號 */
    const sheets: { blob: Blob; src: string; tiles: Cut[]; ids: number[] }[] = [];
    const open = async (name: string, cut: (w: number, h: number) => [number, Rect][]) => {
      const bytes = find(name);
      const kind = bytes && detectImageType(bytes.subarray(0, 64));
      if (!bytes || !kind || !['png', 'apng', 'jpeg', 'webp'].includes(kind)) return;
      const blob = new Blob([bytes as Uint8Array<ArrayBuffer>]);
      const img = await loadImage(blob).catch(() => null);
      if (!img) return;
      if (img.width <= MAX_IMAGE_SIDE && img.height <= MAX_IMAGE_SIDE) {
        const seen = visibility(img);
        const list = cut(img.width, img.height).filter(([, r]) => seen(r));
        const [w, h] = set.span;
        const { id: src } = await assets.add(blob);
        const fresh: Cut[] = [];
        const ids: number[] = [];
        for (const [n, rect] of list) {
          const had = known.get(`${src}|${rect.join()}`);
          if (had) defs.set(`${s},${n}`, had);
          else {
            ids.push(n);
            fresh.push({
              name: `${set.name} ${n + 1}`,
              rect,
              ...(w > 1 || h > 1 ? { span: [w, h] as const } : {}),
              pixel: true,
            });
          }
        }
        if (fresh.length) sheets.push({ blob, src, tiles: fresh, ids });
      }
      img.close();
    };
    if (set.image)
      await open(set.image, (w, h) => {
        const { cw, ch, gap, margin } = set;
        const cols = set.cols || Math.floor((w - 2 * margin + gap) / (cw + gap));
        const rows = Math.floor((h - margin + gap) / (ch + gap));
        if (cols < 1 || rows < 1) return [];
        const out: [number, Rect][] = [];
        for (let n = 0; n < cols * rows; n++) {
          const x = margin + (n % cols) * (cw + gap);
          const y = margin + Math.floor(n / cols) * (ch + gap);
          if (x + cw <= w && y + ch <= h) out.push([n, [x, y, cw, ch]]);
        }
        return out;
      });
    else
      for (const n of used)
        if (set.singles[n]) await open(set.singles[n], (w, h) => [[n, [0, 0, w, h]]]);
    /* 圖庫放不下整組時，只收用到的 */
    const room = MAX_LIBRARY_TILES - libraryTiles(libraryNow()).length;
    if (sheets.reduce((n, v) => n + v.tiles.length, 0) > room) {
      tight = true;
      for (const v of sheets) {
        v.tiles = v.tiles.filter((_, i) => used.has(v.ids[i]!));
        v.ids = v.ids.filter((n) => used.has(n));
      }
    }
    const list = sheets.filter((v) => v.tiles.length);
    if (!list.length) continue;
    const name = Array.from(set.name.trim() || S.sets.newName)
      .slice(0, LIMITS.maxName - 4)
      .join('');
    const setId = newSet(freshSetName(name));
    const made = setId && (await importTiles(setId, name, list));
    if (!made) return false;
    list
      .flatMap((v) => v.ids)
      .forEach((n, i) => {
        defs.set(`${s},${n}`, made[i]!);
      });
    added += made.length;
    usePrefs.getState().patch({ set: setId, cat: 'all' });
  }
  const map = buildMap(m, (s, n) => defs.get(`${s},${n}`), {
    name: S.defaultMapName,
    background: DEFAULT_BACKGROUND,
  });
  commitMap(map);
  const first = [...defs.values()][0];
  setEditor({ selection: [], dialog: null, importFiles: [], ...(first ? { tile: first.id } : {}) });
  syncLayers();
  await preloadImages(Object.values(map.defs).map((d) => d.src));
  requestAnimationFrame(() => fitView());
  const notes = m.notes.map((n) => S.maps.notes[n]);
  if (tight) notes.push(S.maps.tooMany);
  notify(S.maps.done(added), notes.length ? 'warning' : 'success', {
    description: notes.join('\n') || undefined,
    duration: notes.length ? 9000 : undefined,
  });
  return true;
}
