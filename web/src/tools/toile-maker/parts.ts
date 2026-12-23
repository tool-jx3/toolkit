/** 花紋裡的東西：預設的組合、哪一些當主圖、哪一些填空 */
import { findPrint, PRINTS, type PrintRole } from '@/core/artlib/prints';

/** 畫風景、畫框、奇獸、花束的當主圖；動物、鳥、小景、雕花排在主圖之間；枝葉與花綵填空 */
export type Rank = 'major' | 'minor' | 'filler' | 'drop';
const RANK: Record<PrintRole, Rank> = {
  scene: 'major',
  frame: 'major',
  flower: 'major',
  myth: 'major',
  oval: 'minor',
  beast: 'minor',
  bird: 'minor',
  orn: 'minor',
  solo: 'minor',
  filler: 'filler',
  drop: 'drop',
};
/** 自己的圖是 `own:<資產代號>` */
export const isOwn = (id: string): boolean => id.startsWith('own:');
export const rankOf = (id: string): Rank =>
  isOwn(id) ? 'major' : RANK[findPrint(id)?.role ?? 'filler'];
export const roleOf = (id: string): PrintRole | 'own' =>
  isOwn(id) ? 'own' : (findPrint(id)?.role ?? 'filler');

const ids = (list: string): string[] => list.split(' ').map((v) => `print:${v}`);
export const PART_SETS = {
  pastoral: [
    '田園',
    ids(
      'tea cottage shepherds farmwife frame-flower fountain stag hare goldfinch leaf-peony leaf-leafy leaf-bush leaf-branch leaf-oak3 leaf-ivy leaf-cascade',
    ),
  ],
  forest: [
    '鹿林',
    ids(
      'stag deer oldoak ruin castle fox hare owl squirrel goldfinch oval-stag leaf-oak leaf-oak3 leaf-ivy leaf-branch leaf-bush leaf-berry leaf-fernrose leaf-reeds',
    ),
  ],
  chinois: [
    '中國風',
    ids(
      'pavilion tower waterhouse heron tea cndragon qilin peacock pheasant leaf-plum leaf-bamboo leaf-palm leaf-isle leaf-rockplant leaf-bigpeony leaf-leafy leaf-fly1',
    ),
  ],
  aviary: [
    '鳥園',
    ids(
      'peacocks parrotvase frame-reed peacock swan paradise waxwing goldfinch swallow magpie doves flying feathers leaf-peony leaf-berry leaf-wisteria leaf-leafy leaf-ivy leaf-fly2',
    ),
  ],
  rose: [
    '玫瑰與花束',
    ids(
      'roses lilies carnations flowerbasket flowervase columbine leaf-peony leaf-peony2 leaf-bud leaf-twin leaf-bigpeony leaf-fernrose leaf-leafy leaf-bush leaf-fly1 leaf-fly2',
    ),
  ],
  romance: [
    '騎士傳奇',
    ids(
      'quixote players windmill ruinbridge frame-plume unicorn griffin castle horse falcon oval-knight leaf-branch leaf-bush leaf-oak3 leaf-ivy leaf-cascade leaf-leafy',
    ),
  ],
  beasts: [
    '奇獸圖鑑',
    ids(
      'griffin unicorn manticore chimera wyvern harpy dragon sphinx scalelion wheelcat pelican lambplant leaf-plume leaf-corn leaf-shellflower leaf-leafy leaf-ivy leaf-berry leaf-cascade',
    ),
  ],
  dragons: [
    '龍',
    ids(
      'dragon dragonfire wyvern cndragon dragonbird snakedragon pterosaur hydra salamander leaf-oak leaf-cascade leaf-ivy leaf-branch leaf-shellflower leaf-berry leaf-leafy',
    ),
  ],
  sea: [
    '深海',
    ids(
      'mermaids merman hippocamp leviathan seaunicorn kraken ship lobsterfish serpent frame-shell oval-ship leaf-reeds leaf-isle leaf-wisteria leaf-shellflower leaf-cascade leaf-leafy leaf-rockplant',
    ),
  ],
  death: [
    '死亡之舞',
    ids(
      'frame-grim oval-time oval-guest oval-astro oval-knight oval-boat oval-miser raven bat ruin leaf-cascade leaf-ivy leaf-berry leaf-branch leaf-fernrose leaf-poplar',
    ),
  ],
  witch: [
    '魔女庭園',
    ids(
      'lambplant frame-snake cat owl raven bat goat pan satyr serpent urn oldoak leaf-shellflower leaf-berry leaf-wisteria leaf-cascade leaf-ivy leaf-fly1 leaf-fly3 leaf-fernrose',
    ),
  ],
  ruins: [
    '廢墟與神殿',
    ids(
      'temple arch ruinbridge ruin castle fountain urn sphinx oval-steps oval-dome eagle leaf-ivy leaf-oak leaf-cascade leaf-bush leaf-poplar leaf-branch',
    ),
  ],
  rococo: [
    '洛可可雕花',
    ids(
      'frame-leaf frame-plume frame-nymph frame-eagle rococotree urn mask orn1 orn2 dropmusic doves leaf-plume leaf-corn leaf-wreath leaf-peony leaf-leafy leaf-cascade',
    ),
  ],
  farm: [
    '農莊',
    ids(
      'cattle cowtree gardeners cottage farmwife rooster ram goat horse hare greyhound swag squirrels leaf-oak3 leaf-bush leaf-branch leaf-leafy leaf-corn leaf-berry',
    ),
  ],
  voyage: [
    '旅人與船',
    ids(
      'ship caravan windmill castle oval-ship oval-storm oval-hill swallow flying falcon frame-shell leaf-palm leaf-isle leaf-reeds leaf-branch leaf-leafy leaf-bamboo',
    ),
  ],
  fable: [
    '寓言',
    ids(
      'oval-crow oval-crowfox oval-wolf oval-lion oval-eagle oval-tree fox wolf raven hare stump leaf-oak leaf-berry leaf-branch leaf-ivy leaf-bush leaf-leafy leaf-fly2',
    ),
  ],
} as const satisfies Record<string, readonly [string, string[]]>;
export type PartSetId = keyof typeof PART_SETS;
export const PART_SET_IDS = Object.keys(PART_SETS) as PartSetId[];
/** 照素材庫的順序放，挑過的次序不影響排法 */
export const sorted = (list: readonly string[]): string[] => [
  ...PRINTS.filter((p) => list.includes(p.id)).map((p) => p.id),
  ...list.filter(isOwn),
];
export const partSet = (id: PartSetId): string[] => sorted(PART_SETS[id][1]);
export const partSetOf = (parts: readonly string[]): PartSetId | 'custom' =>
  PART_SET_IDS.find((id) => partSet(id).join() === parts.filter((p) => !isOwn(p)).join()) ??
  'custom';
/** 花綵沒有挑時，直條用這幾條 */
export const DEFAULT_DROPS = ids('dropribbon droprose dropmusic');
