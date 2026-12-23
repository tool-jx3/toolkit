import type { PropId } from '@/core/vector/papercuts';
import type { Theme } from './model';

/** 每個主題的東西：stand 站在地上、hang 從上面吊下來、float 哪裡都可以 */
export const THEME_PROPS: Record<
  Theme,
  { stand: readonly PropId[]; hang: readonly PropId[]; float: readonly PropId[] }
> = {
  sweets: {
    stand: ['cupcake', 'cake', 'lolly', 'chair', 'minionBow', 'teacup'],
    hang: ['candy', 'lolly', 'scissors', 'donut'],
    float: ['donut', 'candy', 'teacup', 'button', 'eye', 'cake', 'cupcake'],
  },
  theater: {
    stand: ['chair', 'minionTop', 'tower', 'curtain'],
    hang: ['chandelier', 'mask', 'mask2', 'curtain'],
    float: ['mask', 'mask2', 'card', 'eye', 'rose', 'crown', 'hand', 'moth'],
  },
  garden: {
    stand: ['tulip', 'mushroom', 'fence', 'minionLeaf', 'gate'],
    hang: ['cage', 'spider', 'scissors', 'rose'],
    float: ['butterfly', 'moth', 'rose', 'eye', 'key', 'scissors', 'tulip'],
  },
  clock: {
    stand: ['pendulum', 'hourglass', 'tower', 'minionTop', 'ladder'],
    hang: ['clockC', 'gearA', 'bell', 'key'],
    float: ['clockA', 'clockB', 'clockC', 'gearA', 'gearB', 'key', 'eye', 'hourglass'],
  },
  library: {
    stand: ['shelf', 'ladder', 'lamp', 'chair', 'minionTop'],
    hang: ['lamp', 'spider', 'key', 'letter'],
    float: ['book', 'pen', 'letter', 'eye', 'key', 'skull', 'moth', 'scissors'],
  },
  carnival: {
    stand: ['tent', 'wheel', 'minionBow', 'minionTop', 'gate'],
    hang: ['ticket', 'starball', 'mask', 'balloon'],
    float: ['balloon', 'ticket', 'starball', 'card', 'eye', 'mask2', 'crown', 'candy'],
  },
};
