/** 配料的種類 → 立體的形狀。同樣的設定只做一次。 */
import { imageCanvas, textCanvas } from './art';
import * as D from './forms-deco';
import * as F from './forms-food';
import type { Top } from './model';
import { type Form, rgb } from './mold';
import { BIT_COLOR, type BitKind, type ToppingKind } from './pantry';

const star = { turns: 2.6, r: 1.15, h: 1.55, thick: 0.78, teeth: 8, depth: 0.4 };
const SIMPLE: Partial<Record<ToppingKind, F.Maker>> = {
  scoop: F.scoop(2.25, 'plain'),
  scoopSmall: F.scoop(1.5, 'plain'),
  scoopChip: F.scoop(2.25, 'chips'),
  scoopRipple: F.scoop(2.25, 'ripple'),
  scoopSeed: F.scoop(2.25, 'dots'),
  bearScoop: F.animalScoop('bear'),
  catScoop: F.animalScoop('cat'),
  bunnyScoop: F.animalScoop('bunny'),
  ghostScoop: F.animalScoop('ghost'),
  softServe: F.softServe,
  shaved: F.shaved,
  popsicle: F.popsicle,
  creamStar: F.cream(star, 2.1, 1.35),
  creamTall: F.cream({ turns: 4, r: 1.35, h: 3.2, thick: 0.8, teeth: 7, depth: 0.45 }, 3.8, 1.6),
  creamRound: F.cream({ turns: 2.6, r: 0.98, h: 1.45, thick: 0.68, teeth: 0, depth: 0 }, 1.9, 1.2),
  creamDot: F.cream({ turns: 1.7, r: 0.5, h: 0.8, thick: 0.52, teeth: 6, depth: 0.42 }, 1.25, 0.85),
  creamRose: F.creamRose,
  quenelle: F.quenelle,
  cottonCandy: F.cottonCandy,
  marshmallow: F.marshmallow,
  strawberry: F.strawberry,
  strawberryHalf: F.strawberryHalf,
  cherry: F.cherry,
  cherryPair: F.cherryPair,
  blueberry: F.blueberry,
  berries: F.berries,
  raspberry: F.raspberry,
  blackberry: F.blackberry,
  currant: F.currant,
  grape: F.grape,
  orange: F.citrus(1.85),
  lemon: F.citrus(1.85),
  orangeHalf: F.citrus(1.95, [0, Math.PI]),
  kiwi: F.kiwi,
  banana: F.banana,
  peach: F.wedge(0.75),
  mango: F.wedge(0.1, 0.12),
  melonBall: F.melonBall,
  watermelon: F.melonWedge,
  fig: F.fig,
  appleBunny: F.appleBunny,
  macaron: F.macaron,
  cookie: F.cookie,
  sandwich: F.sandwich,
  wafer: F.wafer,
  pocky: F.pocky,
  cone: F.cone,
  waffle: F.waffle,
  pretzel: F.pretzel,
  donut: F.donut,
  pudding: F.pudding,
  mochi: F.mochi,
  dango: F.dango,
  pancake: F.pancake,
  popcorn: F.popcorn,
  croissant: F.croissant,
  cakeSlice: F.cakeSlice,
  bar: D.bar,
  curl: D.curl,
  ringChoco: D.ringChoco,
  shard: D.shard,
  truffle: D.truffle,
  catEars: D.catEars,
  bunnyEars: D.bunnyEars,
  horns: D.horns,
  batWings: D.batWings,
  angelWings: D.angelWings,
  butterfly: D.butterfly,
  circleRune: D.circleRune,
  d20: D.die('d20'),
  d12: D.die('d12'),
  d10: D.die('d10'),
  d8: D.die('d8'),
  d6: D.die('d6'),
  d4: D.die('d4'),
  skull: D.skull,
  eyeball: D.eyeball,
  tentacle: D.tentacle,
  ghost: D.ghost,
  slime: D.slime,
  potion: D.potion,
  gem: D.gem,
  amber: D.amber,
  mushroom: D.mushroom,
  pumpkin: D.pumpkin,
  spider: D.spider,
  paw: D.paw,
  bone: D.bone,
  coffin: D.coffin,
  book: D.book,
  parasol: D.parasol,
  planet: D.planet,
  goldfish: D.goldfish,
  jellyfish: D.jellyfish,
  mint: D.mint,
  rosemary: D.rosemary,
  pansy: D.pansy,
  sakura: D.sakura,
  rose: D.rose,
  spiderLily: D.spiderLily,
  maple: D.maple,
  plume: D.plume,
  ribbon: D.ribbon,
  goldLeaf: D.goldLeaf,
  lace: D.lace,
  pearls: D.pearls,
  konpeito: D.konpeito,
  heart: D.heartCandy,
  cube: D.cube,
  candle: D.candle,
  sparkler: D.sparkler,
};

export type Pictures = (id: string) => ImageBitmap | HTMLCanvasElement | null;
/** 形狀只看這幾項；大小、位置不算 */
export const formKey = (t: Top, fonts: number, picture: Pictures): string => {
  const pic = t.image ? `${t.image.id}${picture(t.image.id) ? 1 : 0}` : '';
  return JSON.stringify([
    t.kind,
    t.color,
    t.color2,
    t.seed % SEEDS,
    ...uses(t),
    pic,
    t.text && fonts,
  ]);
};
/** 同一種只做這幾個不同的樣子，圍一圈時形狀可以共用 */
export const SEEDS = 5;
const uses = (t: Top): unknown[] =>
  t.kind === 'drawn' ? [t.strokes] : [t.emblem, t.text, t.font.family, t.font.weight];

export function makeForm(t: Top, picture: Pictures): Form {
  const look: F.Look = { a: rgb(t.color), b: rgb(t.color2), seed: (t.seed % SEEDS) + 1 };
  const face = t.font;
  switch (t.kind) {
    case 'emblemCookie':
      return D.emblemCookie(t.emblem)(look);
    case 'emblemChoco':
      return D.emblemChoco(t.emblem)(look);
    case 'pick':
      return D.emblemPick(t.emblem)(look);
    case 'plaque': {
      const art = textCanvas(t.text, t.color2, face, 2.4);
      return D.printed(look, 'choco', art.canvas, art.ratio);
    }
    case 'picCookie': {
      const pic = t.image ? picture(t.image.id) : null;
      const art = pic ? imageCanvas(pic) : textCanvas(t.text, '#6a3a1e', face, 1.2);
      return D.printed(look, 'baked', art.canvas, art.ratio);
    }
    case 'flag': {
      const pic = t.image ? picture(t.image.id) : null;
      return D.flag(
        look,
        (pic ? imageCanvas(pic, 2) : textCanvas(t.text, t.color2, face, 2, t.color)).canvas,
      );
    }
    case 'tomb':
      return D.tomb(look, textCanvas(t.text, t.color2, face, 1).canvas);
    case 'drawn':
      return D.drawn(look, t.strokes);
    default: {
      const make = SIMPLE[t.kind];
      if (!make) throw new Error(`沒有這種配料：${t.kind}`);
      return make(look);
    }
  }
}

/** 浮在果凍裡的小東西：形狀與放大幾倍 */
const BIT_MAKER: Record<Exclude<BitKind, 'none'>, readonly [F.Maker, number]> = {
  blueberry: [F.blueberry, 0.8],
  cherry: [F.melonBall, 0.85],
  berrySlice: [F.strawberryHalf, 0.72],
  grape: [F.grape, 0.72],
  citrus: [F.citrus(1.4), 0.72],
  kiwi: [F.kiwi, 0.62],
  boba: [F.melonBall, 0.46],
  sakura: [D.sakura, 0.62],
  heart: [D.heartCandy, 0.42],
  star: [D.emblemChoco('star5'), 0.3],
  goldLeaf: [D.goldLeaf, 0.6],
  gem: [D.gem, 0.52],
  goldfish: [D.goldfish, 0.62],
  jellyfish: [D.jellyfish, 0.6],
  eyeball: [D.eyeball, 0.62],
  skull: [D.skull, 0.5],
  d20: [D.die('d20'), 0.58],
};
export function makeBit(
  kind: Exclude<BitKind, 'none'>,
  color?: string,
): { form: Form; scale: number } {
  const [make, scale] = BIT_MAKER[kind];
  const [a, b] = BIT_COLOR[kind];
  return { form: make({ a: rgb(color ?? a), b: rgb(b), seed: 2 }), scale };
}
