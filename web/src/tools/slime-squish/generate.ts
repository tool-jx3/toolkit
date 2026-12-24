/** 隨機配一隻：造型、質感、顏色、表情都換；鏡頭、背景開關、匯出的設定不動 */
import { EYES, MOUTHS } from './face';
import type { SlimeDoc } from './model';
import type { MoveKind } from './play';
import { COLORS, SKIN_IDS, SKINS, type SkinId } from './samples';
import { BODIES, CORES, HATS } from './shapes';

const LOOPS: readonly MoveKind[] = ['breathe', 'sway', 'bounce', 'hops', 'jiggle', 'cheer'];
/** 裡面的東西看得見的質感 */
const CLEAR: readonly SkinId[] = SKIN_IDS.filter((k) => SKINS[k].clear >= 55);
const FIRST = [
  '膨膨',
  '黏黏',
  '咕嚕',
  '噗啾',
  '圓圓',
  '滑溜',
  '晃晃',
  '發呆的',
  '貪吃的',
  '害羞的',
];
const LAST = ['史萊姆', '凝膠', '果凍怪', '軟泥', '黏團', '小怪'];

export function randomDoc(now: SlimeDoc, random: () => number = Math.random): SlimeDoc {
  const pick = <T>(list: readonly T[]): T =>
    list[Math.min(list.length - 1, Math.floor(random() * list.length))];
  const between = (a: number, b: number) => Math.round(a + (b - a) * random());
  const inside = random() < 0.35;
  const skin = SKINS[pick(inside ? CLEAR : SKIN_IDS)];
  const [, colorA, colorB] = pick(COLORS);
  const kinds = CORES.filter((k) => k !== 'none' && k !== 'picture');
  return {
    ...now,
    title: `${pick(FIRST)}${pick(LAST)}`,
    look: {
      ...now.look,
      ...skin,
      body: pick(BODIES),
      wide: between(88, 116) / 100,
      tall: between(88, 116) / 100,
      colorA,
      colorB,
      pattern: pick(['plain', 'plain', 'fade', 'drip', 'swirl', 'spots', 'core'] as const),
      amount: between(24, 56),
      face: {
        ...now.look.face,
        eyes: pick(EYES.filter((k) => k !== 'none')),
        mouth: pick(MOUTHS),
        cheek: pick(['none', 'soft', 'soft', 'line', 'dot'] as const),
        gap: between(38, 62),
        size: between(42, 64),
        height: between(42, 58),
      },
      core: inside ? pick(kinds) : 'none',
      coreSize: 100,
      hat: random() < 0.4 ? pick(HATS.filter((k) => k !== 'none')) : 'none',
      hatSize: 100,
    },
    feel: { ...now.feel, firm: between(18, 62), damp: between(14, 42), sag: between(8, 38) },
    move: pick(LOOPS),
    take: null,
    from: 'move',
  };
}
