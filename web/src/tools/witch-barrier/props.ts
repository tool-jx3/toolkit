import { artLabel } from '@/core/artlib/sources';
import { type Place, propName, propPlaces } from '@/core/vector/papercutCatalog';
import type { PropId } from '@/core/vector/papercuts';
import { type ArtPiece, artOf, artPlaces, type PieceId, THEME_ARTS } from './arts';
import type { Theme } from './model';

type Places<V = PieceId> = Record<Place, readonly V[]>;
export const pieceName = (id: PieceId): string => {
  const art = artOf(id);
  return art ? artLabel(art) : propName(id as PropId);
};
const placesOf = (id: PieceId): readonly Place[] =>
  artOf(id) ? artPlaces(id as ArtPiece) : propPlaces(id as PropId);
/** 最適合的位置 */
export const firstPlace = (id: PieceId): Place => placesOf(id)[0] ?? 'float';
/** 自己挑的東西分到三個位置；某個位置沒有適合的，就用全部挑的來填 */
export function placed(ids: readonly PieceId[]): Places {
  const at = (p: Place) => {
    const fit = ids.filter((id) => placesOf(id).includes(p));
    return fit.length ? fit : ids;
  };
  return { stand: at('stand'), hang: at('hang'), float: at('float') };
}
/** 主題的剪紙；mix＝再混進這個主題的館藏圖 */
export function themeSet(t: Theme, mix: boolean): Places {
  const p = THEME_PROPS[t];
  if (!mix) return p;
  const at = (k: Place) => [...p[k], ...THEME_ARTS[t].filter((id) => artPlaces(id).includes(k))];
  return { stand: at('stand'), hang: at('hang'), float: at('float') };
}
/** 一個主題用到的全部；mix＝連混進的館藏圖 */
export const themeProps = (t: Theme, mix: boolean): PieceId[] => {
  const p = themeSet(t, mix);
  return [...new Set([...p.stand, ...p.hang, ...p.float])];
};

/** 每個主題的東西 */
export const THEME_PROPS: Record<Theme, Places<PropId>> = {
  sweets: {
    stand: [
      'cupcake',
      'cake',
      'lolly',
      'chair',
      'minionBow',
      'teacup',
      'pudding',
      'candyJar',
      'gingerbread',
      'icecream',
    ],
    hang: ['candy', 'lolly', 'scissors', 'donut', 'cherry', 'gingerbread', 'fork'],
    float: [
      'donut',
      'candy',
      'teacup',
      'button',
      'eye',
      'cake',
      'cupcake',
      'macaron',
      'cherry',
      'icecream',
    ],
  },
  theater: {
    stand: ['chair', 'minionTop', 'tower', 'curtain', 'drum', 'violin', 'cat'],
    hang: ['chandelier', 'mask', 'mask2', 'curtain', 'spotlight', 'puppet', 'balletShoes'],
    float: ['mask', 'mask2', 'card', 'eye', 'rose', 'crown', 'hand', 'moth', 'musicNote', 'violin'],
  },
  garden: {
    stand: [
      'tulip',
      'mushroom',
      'fence',
      'minionLeaf',
      'gate',
      'sunflower',
      'cactus',
      'snail',
      'birdhouse',
    ],
    hang: ['cage', 'spider', 'scissors', 'rose', 'birdhouse'],
    float: [
      'butterfly',
      'moth',
      'rose',
      'eye',
      'key',
      'scissors',
      'tulip',
      'threadBird',
      'dandelion',
      'wateringCan',
    ],
  },
  clock: {
    stand: [
      'pendulum',
      'hourglass',
      'tower',
      'minionTop',
      'ladder',
      'rabbit',
      'weathervane',
      'train',
    ],
    hang: ['clockC', 'gearA', 'bell', 'key', 'pocketWatch', 'cuckoo'],
    float: [
      'clockA',
      'clockB',
      'clockC',
      'gearA',
      'gearB',
      'key',
      'eye',
      'hourglass',
      'pocketWatch',
    ],
  },
  library: {
    stand: ['shelf', 'ladder', 'lamp', 'chair', 'minionTop', 'globe', 'typewriter', 'owl'],
    hang: ['lamp', 'spider', 'key', 'letter', 'scroll'],
    float: [
      'book',
      'pen',
      'letter',
      'eye',
      'key',
      'skull',
      'moth',
      'scissors',
      'inkpot',
      'magnifier',
      'feather',
    ],
  },
  carnival: {
    stand: ['tent', 'wheel', 'minionBow', 'minionTop', 'gate', 'horse', 'jackBox', 'popcorn'],
    hang: ['ticket', 'starball', 'mask', 'balloon', 'horse'],
    float: [
      'balloon',
      'ticket',
      'starball',
      'card',
      'eye',
      'mask2',
      'crown',
      'candy',
      'firework',
      'popcorn',
    ],
  },
  ocean: {
    stand: ['coral', 'shell', 'octopus', 'minionBow', 'anchor', 'bottle', 'ship'],
    hang: ['jellyfish', 'anchor', 'fish', 'key'],
    float: [
      'fish',
      'anglerfish',
      'bubbles',
      'shell',
      'jellyfish',
      'octopus',
      'eye',
      'bottle',
      'key',
    ],
  },
  hospital: {
    stand: ['hospitalBed', 'drip', 'chair', 'mummyDoll', 'door', 'minionTop', 'mirror'],
    hang: ['mummyDoll', 'tooth', 'scissors', 'thermometer', 'brokenHeart'],
    float: [
      'syringe',
      'pills',
      'eye',
      'tooth',
      'thermometer',
      'hand',
      'safetyPin',
      'mouth',
      'brokenHeart',
      'button',
    ],
  },
  school: {
    stand: ['desk', 'blackboard', 'chair', 'globe', 'backpack', 'minionLeaf', 'stairs'],
    hang: ['crane', 'paperPlane', 'letter', 'umbrella'],
    float: [
      'pencil',
      'book',
      'paperPlane',
      'crane',
      'backpack',
      'eye',
      'magnifier',
      'card',
      'telephone',
      'scissors',
    ],
  },
  space: {
    stand: ['rocket', 'tower', 'minionTop', 'lampPost', 'stairs', 'rabbit'],
    hang: ['moonFace', 'starball', 'planet', 'sunFace'],
    float: [
      'planet',
      'ufo',
      'comet',
      'eye',
      'starball',
      'rocket',
      'lightning',
      'moonFace',
      'key',
      'musicNote',
    ],
  },
};
