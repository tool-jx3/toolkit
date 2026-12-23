/** 隨機配一個角色：零件隨便挑，顏色從幾組配好的裡面拿，才不會太亂。 */
import { BACKS, BOTTOMS, BUILDS, EARS, FACES, HAIRS, HATS, HOLDS, type Look, TOPS } from './look';
import { lookOf } from './model';

const SKIN = ['#fbe0cc', '#f4cfae', '#e5b48c', '#c98f66', '#8f5f42', '#6a4430'];
const HAIR = [
  '#2b2a33',
  '#4a3226',
  '#7a4a34',
  '#c9803c',
  '#e9cf7a',
  '#e8e6e0',
  '#ff9ac0',
  '#6ac8d8',
  '#9a7ad0',
  '#c0392b',
  '#5fa86a',
];
/** 衣服、配色、下半身、鞋子 */
const SETS = [
  ['#3f6fb0', '#f0c04c', '#565d70', '#7a4a2c'],
  ['#c8504a', '#f6e7c8', '#4a4653', '#3a2c28'],
  ['#4f8f62', '#e6d08a', '#7a6248', '#5a4030'],
  ['#f6f3ec', '#e07a98', '#5a7ab0', '#e07a98'],
  ['#6a4fa0', '#f0c04c', '#3f3858', '#2b2a33'],
  ['#33363f', '#d8433e', '#33363f', '#1f1f26'],
  ['#f0a04a', '#fff4dc', '#5f7a8a', '#6a4a38'],
  ['#8ac8d8', '#ffffff', '#f3efe6', '#4a7a9a'],
];
export function randomLook(rnd: () => number = Math.random): Look {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)];
  /** 有 p 的機會戴，不然就沒有 */
  const maybe = <T extends string>(list: readonly T[], p: number) =>
    rnd() < p ? pick(list.slice(1)) : list[0];
  const [top, trim, bottom, shoe] = pick(SETS);
  const flesh = <T extends string>(list: readonly T[]) => list.filter((v) => v !== 'bone');
  return lookOf({
    build: pick(BUILDS),
    hair: rnd() < 0.96 ? pick(HAIRS.slice(1)) : 'none',
    hat: maybe(HATS, 0.5),
    ears: maybe(EARS, 0.25),
    face: pick(FACES.filter((v) => v !== 'skull')),
    top: pick(flesh(TOPS)),
    bottom: pick(flesh(BOTTOMS)),
    back: maybe(BACKS, 0.45),
    right: maybe(HOLDS, 0.6),
    left: maybe(HOLDS, 0.3),
    colors: {
      skin: pick(SKIN),
      hair: pick(HAIR),
      eye: pick(['#2b2a33', '#3a5a8a', '#3f7a4a', '#7a3a5a']),
      top,
      trim,
      bottom,
      shoe,
      hat: pick([top, trim, '#b03a3a', '#33363f']),
      back: pick([top, trim, '#b03a3a', '#f3efe6']),
      item: pick(['#5ac8e8', '#ffd25a', '#ff8ab4', '#8ae07a', '#c0392b']),
    },
  });
}
