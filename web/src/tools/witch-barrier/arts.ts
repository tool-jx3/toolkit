/** 素材庫的館藏圖與景在結界裡怎麼用：代號、適合的位置、每個主題混進哪些 */
import { ARTS, findArt } from '@/core/artlib/arts';
import { PLATES, parsePlate } from '@/core/artlib/photo';
import { findPrint, PRINTS, type PrintRole } from '@/core/artlib/prints';
import type { Random } from '@/core/timeline/random';
import { shuffled } from '@/core/vector/kit';
import type { Place } from '@/core/vector/papercutCatalog';
import { PROP_IDS, type PropId } from '@/core/vector/papercuts';
import type { Theme } from './model';

/** `art:violin`、`art:print:stag`（館藏圖、古典版畫；剪紙也有 violin，所以加字首）或 `plate:peaks:1`（程式畫的景與第幾種長相） */
export type ArtPiece = `art:${string}` | `plate:${string}`;
/** 一張剪紙或一張館藏圖 */
export type PieceId = PropId | ArtPiece;

/** 素材庫的代號；是剪紙就回傳 null */
export const artOf = (id: PieceId): string | null =>
  id.startsWith('art:') ? id.slice(4) : id.startsWith('plate:') ? id : null;
export const pieceOfArt = (art: string): ArtPiece =>
  art.startsWith('plate:') ? (art as ArtPiece) : `art:${art}`;

/** 認得的代號（景的長相整理成 1～99）；認不得回傳 null */
export function asPieceId(v: unknown): PieceId | null {
  if (typeof v !== 'string') return null;
  const prop = PROP_IDS.find((id) => id === v);
  if (prop) return prop;
  const p = parsePlate(v);
  if (p) return `plate:${p.id}:${Math.min(99, Math.max(1, Math.round(p.seed)))}`;
  return v.startsWith('art:') && findArt(v.slice(4)) ? (v as ArtPiece) : null;
}
/** 可以挑的全部：剪紙、館藏圖、每種景一張 */
export const ART_PIECES: readonly ArtPiece[] = [
  ...ARTS.map((a) => pieceOfArt(a.id)),
  ...Object.keys(PLATES).map((id) => `plate:${id}:1` as const),
  ...PRINTS.map((a) => pieceOfArt(a.id)),
];
export const ALL_PIECES: readonly PieceId[] = [...PROP_IDS, ...ART_PIECES];
/** 隨機挑幾種。古典版畫的張數比其他的加起來還多，只讓三十張參加，不然每次都幾乎全是版畫 */
export function randomPieces(r: Random, count: number): PieceId[] {
  const isPrint = (id: PieceId) => id.startsWith('art:print:');
  const pool = [
    ...ALL_PIECES.filter((id) => !isPrint(id)),
    ...shuffled(ALL_PIECES.filter(isPrint), r).slice(0, 30),
  ];
  return shuffled(pool, r).slice(0, count);
}

/** 站在地上的、吊下來的；沒寫的飄在空中 */
const STAND = new Set(
  'irongate helmet chalice clock candelabrum lantern hourglass microscope violin bell cross reliquary piano doll octopus lilyfire lilywhite rose eagle dragon buddha marble veiled hand'.split(
    ' ',
  ),
);
const HANG = new Set(
  'mirroreagle maskwoman maskoni maskfox maskold watch keyfancy keyheart lantern parasol scissors chandelier rosary astrolabe bell doll goldfish cherub moon'.split(
    ' ',
  ),
);
const GROUND_PLATES = new Set(
  'peaks volcano ridges city towers nightCity roofs ruins factory mansion bridge graves forest deadwood sea'.split(
    ' ',
  ),
);
/** 古典版畫照分類站著或吊著，沒寫的飄著 */
const PRINT_PLACE: Partial<Record<PrintRole, Place>> = {
  scene: 'stand',
  flower: 'stand',
  beast: 'stand',
  myth: 'stand',
  solo: 'stand',
  drop: 'hang',
};
export function artPlaces(id: ArtPiece): readonly Place[] {
  const plate = parsePlate(id);
  if (plate) return GROUND_PLATES.has(plate.id) ? ['stand'] : ['float'];
  const art = id.slice(4);
  const print = findPrint(art);
  if (print) return [PRINT_PLACE[print.role] ?? 'float'];
  const stand = STAND.has(art);
  const hang = HANG.has(art);
  /* 又站又吊的不算飄著的：飄著的已經很多 */
  return [
    ...(stand ? (['stand'] as const) : []),
    ...(hang ? (['hang'] as const) : []),
    ...(stand && hang ? [] : (['float'] as const)),
  ];
}
/** 整張的照片（沒有透明的地方），要加白邊當成一張相片 */
export function isPhoto(id: ArtPiece): boolean {
  const plate = parsePlate(id);
  return plate
    ? !GROUND_PLATES.has(plate.id) && plate.id !== 'moon'
    : findArt(id.slice(4))?.kind === 'photo';
}
const arts = (list: string): ArtPiece[] => list.split(' ').map(pieceOfArt);
/** 主題混進哪些館藏圖 */
export const THEME_ARTS: Record<Theme, readonly ArtPiece[]> = {
  sweets: arts(
    'doll doily lacecollar laceborder fan parasol handmirror keyheart rose lilywhite cherub butterfly chalice framerococo scissors piano',
  ),
  theater: arts(
    'maskwoman maskoni maskfox maskold violin piano chandelier candelabrum fan doll framewide handmirror veiled marble nave eagle',
  ),
  garden: arts(
    'lilyfire lilywhite rose butterfly beetle raven irongate lantern parasol goldfish cherub dragon forest trees plate:deadwood:1',
  ),
  clock: arts(
    'watch clock hourglass astrolabe keyfancy keyheart microscope bell lantern hand plate:factory:1 plate:roofs:1 rail raven',
  ),
  library: arts(
    'book keyfancy candelabrum lantern microscope astrolabe hourglass marble veiled cloister beetle butterfly cross plate:mansion:1',
  ),
  carnival: arts(
    'maskfox maskoni maskold parasol fan doll keyheart goldfish eagle chandelier watch paris plate:nightCity:1 framerococo',
  ),
  ocean: arts(
    'octopus goldfish waves sea greatwave bell astrolabe chalice hand marble moon plate:sea:1 keyfancy framewide',
  ),
  hospital: arts(
    'microscope hand scissors veiled buddha marble beetle rosary cross angel watch window prison lantern',
  ),
  school: arts(
    'book scissors violin piano clock bell microscope butterfly fan window columns plate:city:1 doll keyheart',
  ),
  space: arts(
    'moon astrolabe crater citylights cloudsea angel eagle watch hourglass hand plate:peaks:1 plate:stars:1 helmet dragon',
  ),
};
