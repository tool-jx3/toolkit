/** 素材庫裡館藏圖與程式畫的景怎麼分類、小圖在 pics.webp 的哪一格 */
import { ARTS, findArt } from './arts';
import { PLATES, parsePlate } from './photo';
import atlas from './pics.webp';

export type ArtKind = 'item' | 'photo';
export interface ArtGroup {
  label: string;
  items: { art: string; label: string }[];
}
const COLS = 12;
const PLATE_IDS = Object.keys(PLATES);
const ROWS = Math.ceil((ARTS.length + PLATE_IDS.length) / COLS);
/** 整個畫面都有東西的（其他的天空是透明的） */
const FULL_PLATES = new Set(['corridor', 'moon', 'stars', 'abyss', 'bokeh']);
const SOLID_PLATES = new Set(['corridor', 'stars', 'abyss', 'bokeh']);

/** 小圖的背景樣式；沒有這張圖回傳 undefined */
export function artThumb(art: string): Record<string, string> | undefined {
  const p = parsePlate(art);
  const i = p ? ARTS.length + PLATE_IDS.indexOf(p.id) : ARTS.findIndex((a) => a.id === art);
  if (i < 0) return undefined;
  return {
    backgroundImage: `url(${atlas})`,
    backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
    backgroundPosition: `${((i % COLS) / (COLS - 1)) * 100}% ${(Math.floor(i / COLS) / (ROWS - 1)) * 100}%`,
  };
}
/** 有透明的地方（去背物品、天空透明的景） */
export function hasClear(art: string): boolean {
  const p = parsePlate(art);
  return p ? !SOLID_PLATES.has(p.id) : findArt(art)?.kind === 'item';
}
export function artGroups(kind: ArtKind): ArtGroup[] {
  const out: ArtGroup[] = [];
  const put = (label: string, item: { art: string; label: string }) => {
    const g = out.find((v) => v.label === label);
    if (g) g.items.push(item);
    else out.push({ label, items: [item] });
  };
  if (kind === 'photo')
    for (const id of PLATE_IDS)
      put(FULL_PLATES.has(id) ? '整張的景' : '天空透明的景', {
        art: `plate:${id}:1`,
        label: PLATES[id]![0],
      });
  for (const a of ARTS) if (a.kind === kind) put(a.group, { art: a.id, label: a.label });
  return out;
}
/** 程式畫的景換一種長相 */
export function nextPlate(art: string): string | null {
  const p = parsePlate(art);
  return p ? `plate:${p.id}:${(p.seed % 99) + 1}` : null;
}
