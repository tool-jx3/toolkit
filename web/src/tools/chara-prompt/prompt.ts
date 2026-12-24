/** 把選好的角色寫成提示詞：中文、英文、標籤、不要的東西（規格 3.4）。純計算。 */
import { angleOf } from '@/core/doll/angles';
import type { DollDoc } from '@/core/doll/doc';
import { castEntry, poseOf, thingsOf } from '@/core/doll/library';
import type { Crop, Look } from '@/core/doll/stage';
import {
  CROP_WORDS,
  heightWords,
  holdWords,
  poseWords,
  sideWords,
  thingWords,
} from '@/core/doll/words';
import {
  AGE,
  AIM_POSED,
  BACKDROP,
  BANG,
  BUILD,
  EYE,
  LIGHT,
  MOOD,
  PATTERN,
  PLAIN_BACKDROPS,
  RACE_SAY,
  RATIO,
  SEX,
  STUFF,
  STYLE,
  said,
  type Term,
  TONE,
} from './catalog';
import { EYE_TINTS, HAIR_TINTS, nearest, SKINS, TINTS } from './colors';
import { GARMENT_BY_ID, SLOTS } from './figure/clothes';
import { EXTRA_BY_ID } from './figure/extras';
import { HAIR_BY_ID, RACE_BY_ID } from './figure/head';
import type { Chara, Extra, Piece, Shot } from './model';
import { swatchesOf } from './swatches';

export type Lang = 'zh' | 'en' | 'tags';
type Pair = readonly [zh: string, en: string];

const clean = (s: string) => s.trim().replace(/[。．.，,；;\s]+$/u, '');
const capital = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

/* ---------- 英文的冠詞 ---------- */

const MASS = /\b(armor|stubble|hair)$/;
const PLURAL = /[^s]s$|\b(knickerbockers|trousers)$/;
/** 主要的那個名詞：with、over、tied…以前 */
const headNoun = (s: string) =>
  s
    .split(
      / (?:with|over|under|tied|worn (?:on|over)|wrapped|pulled|pushed|hanging|sheathed|strapped|at|on|around|across|in|full|to|and|of)(?= )|[,(]/,
    )[0]!
    .trim();
export function article(s: string): string {
  const n = headNoun(s);
  if (MASS.test(n) || PLURAL.test(n)) return s;
  return /^[aeiou]/i.test(s) && !/^(uni|one)/i.test(s) ? `an ${s}` : `a ${s}`;
}

/* ---------- 一件一件 ---------- */

/** 第二色只是鈕扣、縫線、鞋帶的：使用者改過才寫 */
const QUIET = new Set(
  'shirt rolled-shirt short-shirt band-shirt wing-shirt round-blouse henley tee print-tee long-tee tank camisole crop sweatshirt cable plate leather-armor chainmail tactical jeans denim-shorts flared denim jumpsuit overalls maid pinafore nun nurse patient mamian naval steampunk tuxedo cardigan peasant jogger greaves cargo pleated pleated-knee pleated-long box-pleat flare-skirt circle long-skirt wrap-skirt petal tulle knee-socks thigh-highs oxford sneaker combat work knee-boots armored runner cloud-boots cloth-shoes vest-shirt knit-vest slip mermaid'.split(
    ' ',
  ),
);
/** 中文接在英文字母前面空一格 */
const join = (a: string, b: string) => (a && /^[A-Za-z]/.test(b) ? `${a} ${b}` : a + b);
const trimOf = (c: string, c2: string) => {
  const a = nearest(TINTS, c);
  const b = nearest(TINTS, c2);
  return a.hex === b.hex ? null : b;
};
export function pieceWords(p: Piece): Pair {
  const g = GARMENT_BY_ID.get(p.id)!;
  const main = nearest(TINTS, p.c);
  const second = trimOf(p.c, p.c2);
  const plain = p.pattern === 'plain';
  const pattern = PATTERN[p.pattern];
  const stuff = STUFF[p.stuff];
  /* 花紋的線是第二色；素色的寫成點綴（本來就有兩色的衣服才寫） */
  const trim =
    second && plain && g.c !== g.c2 && (!QUIET.has(g.id) || p.c2 !== g.c2) ? second : null;
  const zh = [
    plain ? main.zh : `${main.zh}${second ? `底、${second.zh}` : ''}${pattern.zh}的`,
    p.stuff === 'none' ? '' : said(stuff),
    g.zh.replace(/（.*?）/gu, ''),
    trim ? `，${trim.zh}點綴` : '',
  ].reduce(join, '');
  const en = [
    main.en,
    plain ? '' : second ? `and ${second.en} ${pattern.en}` : pattern.en,
    stuff.en,
    g.en,
  ]
    .filter(Boolean)
    .join(' ');
  return [zh, `${article(en)}${trim ? `, ${trim.en} accents` : ''}`];
}
/** 顏色沒有意義、或名稱已經說完的配件 */
export const COLORLESS: ReadonlySet<string> = new Set([
  'mole',
  'freckles',
  'scar',
  'bandage',
  'head-bandage',
  'wrist-bandage',
  'medical-patch',
  'stubble',
  'half-glasses',
  'id-badge',
  'stethoscope',
  'talisman',
]);
export function extraWords(e: Extra): Pair {
  const x = EXTRA_BY_ID.get(e.id)!;
  if (COLORLESS.has(e.id)) return [x.zh, article(x.en)];
  /* 鬍子照頭髮的顏色說 */
  const list = /beard|mustache|goatee/.test(e.id) ? HAIR_TINTS : TINTS;
  const main = nearest(list, e.c);
  /* 「臉上的疤」這種寫法，顏色放在名詞前面 */
  const at = x.zh.lastIndexOf('的');
  const zh =
    at > 0 ? `${x.zh.slice(0, at + 1)}${main.zh}${x.zh.slice(at + 1)}` : `${main.zh}${x.zh}`;
  return [zh, article(`${main.en} ${x.en}`)];
}
export function hairWords(c: Chara): Pair {
  const h = HAIR_BY_ID.get(c.hair)!;
  if (h.id === 'bald') return [h.zh, h.en];
  const main = nearest(HAIR_TINTS, c.hairColor);
  const tip = c.hairTip ? nearest(HAIR_TINTS, c.hairTip) : null;
  const bangs = h.bare ? null : BANG[c.bangs];
  const name = h.zh.replace(/（.*?）/gu, '');
  return [
    [
      `${main.zh}${name}`,
      bangs ? said(bangs) : '',
      tip && tip.hex !== main.hex ? `髮尾漸層成${tip.zh}` : '',
    ]
      .filter(Boolean)
      .join('，'),
    [
      `${main.en} ${h.en}`,
      bangs?.en,
      tip && tip.hex !== main.hex ? `fading to ${tip.en} at the tips` : '',
    ]
      .filter(Boolean)
      .join(', '),
  ];
}
export function eyeWords(c: Chara): Pair {
  const a = nearest(EYE_TINTS, c.eye);
  const b = c.eye2 ? nearest(EYE_TINTS, c.eye2) : a;
  const shape = EYE[c.eyeShape];
  if (a.hex === b.hex) return [`${a.zh}${shape.zh}`, `${a.en} ${shape.en}`];
  /* 圖上看過去的左邊是角色的右眼 */
  return [
    `異色瞳的${shape.zh}（右眼${a.zh}、左眼${b.zh}）`,
    `${shape.en}, heterochromia with a ${a.en} right eye and a ${b.en} left eye`,
  ];
}
export function whoWords(c: Chara): Pair {
  const person = SEX[c.sex];
  const race = RACE_BY_ID.get(c.race)!;
  const kid = c.age === 'child' || c.age === 'teen';
  const noun: Pair =
    c.sex === 'n'
      ? [said(person), 'androgynous person']
      : kid
        ? c.sex === 'f'
          ? ['女孩', 'girl']
          : ['男孩', 'boy']
        : [person.zh, person.en];
  const age: Pair =
    c.age === 'child'
      ? ['年紀很小的', 'young']
      : c.age === 'teen'
        ? ['十幾歲的', 'teenage']
        : c.age === 'young' && c.sex === 'n'
          ? ['年輕、', 'young']
          : [
              { young: '年輕', adult: '成年', middle: '中年', old: '年老的' }[c.age],
              c.age === 'young' ? 'young' : AGE[c.age].en,
            ];
  const what = RACE_SAY[c.race];
  return [
    `${age[0]}${noun[0]}${what ? `（${what}）` : ''}`,
    `${article(`${age[1]} ${noun[1]}`)}${c.race === 'human' ? '' : `, ${article(race.en)}`}`,
  ];
}

/* ---------- 姿勢與鏡頭 ---------- */

type Scene = Pick<DollDoc, 'figures' | 'things' | 'props'>;
/** 目前的姿勢（送來的優先）；沒有就是 null */
export function sceneOf(s: Pick<Shot, 'pose' | 'staged'>): Scene | null {
  if (s.staged) return { figures: s.staged.figures, things: s.staged.things, props: true };
  const e = poseOf(s.pose);
  return e ? { figures: castEntry(e), things: thingsOf(e), props: true } : null;
}
export function lookOf(
  s: Pick<Shot, 'pose' | 'staged' | 'angle' | 'flip'>,
): Pick<Look, 'yaw' | 'pitch'> {
  if (s.angle !== 'pose') return angleOf(s.angle, s.flip)!;
  if (s.staged) return { yaw: s.staged.yaw, pitch: s.staged.pitch };
  const e = poseOf(s.pose);
  const yaw = e?.yaw ?? 25;
  return { yaw: s.flip && yaw !== 180 ? -yaw || 0 : yaw, pitch: e?.pitch ?? 6 };
}
export function cropOf(s: Pick<Shot, 'pose' | 'staged' | 'crop' | 'aim'>): Crop {
  if (s.crop !== 'auto') return s.crop;
  if (s.aim === 'icon') return 'bust';
  return s.staged?.crop ?? poseOf(s.pose)?.crop ?? 'full';
}

const OPEN: Record<Exclude<Shot['aim'], 'swap' | 'dress'>, Pair> = {
  sprite: [
    '畫一張跑團用的角色立繪：只有一個人，構圖置中，四周留白，不要裁到頭和腳。',
    'A full tabletop RPG character sprite: a single character, centered, with margin on all sides, nothing cropped.',
  ],
  sheet: [
    '畫一張角色三視圖設定圖：同一個角色的正面、側面、背面全身，並排站直，手自然放在兩側，三個角度的臉、髮型、服裝細節要一致。',
    'A character turnaround sheet: full-body front, side and back views of the same character standing upright side by side in a neutral pose, with identical face, hair and outfit details in every view.',
  ],
  card: [
    '畫一張橫式的角色設定卡，全部排在同一張圖上：左半邊是同一個角色的正面、側面、背面全身，站直、手自然垂下，三個人一樣高、腳底對齊；右半邊把身上的每一件衣服平放拆開，每件都畫正面和背面，旁邊加上領口、袖口、下襬、布料的放大圖，鞋子畫側面，配件另外排；最下面是一排配色色票。每一格的臉、髮型、款式和顏色都要一致，排列整齊，留白乾淨，像動畫公司的設定稿。',
    'A landscape character design card with everything on one sheet. Left half: full-body front, side and back views of the same character, standing straight with relaxed arms, equal in height with the feet on one line. Right half: every garment laid flat on its own, each drawn front and back, with close-up insets of the collar, cuffs, hem and fabric, the shoes in profile, and the accessories in their own row. Bottom: one row of color swatches. Keep the face, hair, garment shapes and colors identical across all panels, tidy spacing, like an animation studio model sheet.',
  ],
  items: [
    '畫一張服裝拆解圖：左邊是角色的全身，右邊把每一件衣服、鞋子和配件分開平放，整齊排列，旁邊附上配色的色票。',
    'An outfit breakdown sheet: the full-body character on the left, and every garment, shoe and accessory laid out separately in a tidy grid on the right, with color swatches.',
  ],
  icon: [
    '畫一張角色頭像：只有一個人，臉清楚，構圖置中。',
    'A character portrait icon: a single character, face clearly visible, centered composition.',
  ],
  moods: [
    '畫一張表情差分表：同一個角色的六個半身像，排成兩列三欄，表情分別是平靜、微笑、生氣、難過、驚訝、害羞。臉、髮型、服裝、大小和位置都要一樣，只換表情。',
    'An expression sheet: six bust portraits of the same character in a 3x2 grid showing neutral, smiling, angry, sad, surprised and shy expressions. Keep the face, hair, outfit, scale and position identical; change only the expression.',
  ],
  scene: ['畫一張角色在場景裡的插圖。', 'An illustration of a character in a scene.'],
};
const AIM_TAG: Record<Shot['aim'], string> = {
  sprite: 'solo, centered',
  sheet:
    'character turnaround, reference sheet, multiple views, front view, side view, back view, full body',
  card: 'character design sheet, character turnaround, multiple views, front view, side view, back view, full body, clothing laid out, detail insets, color palette',
  items: 'character reference sheet, outfit breakdown, clothing laid out, color palette, full body',
  icon: 'solo, portrait, centered',
  moods: 'expression sheet, multiple expressions, same character, upper body, grid',
  scene: 'solo',
  swap: 'solo',
  dress: 'solo',
};

export interface Lines {
  /** [標題, 內容]；標題空的是整句 */
  zh: (readonly [string, string])[];
  en: (readonly [string, string])[];
  tags: string[];
}
const listZh = (v: readonly string[]) => v.join('、');
const term = (t: Term): Pair => [t.en ? said(t) : '', t.en];

export function linesOf(c: Chara, s: Shot): Lines {
  const zh: [string, string][] = [];
  const en: [string, string][] = [];
  const tags: string[] = [];
  const put = (labels: Pair, text: Pair, tag = text[1]) => {
    if (text[0]) zh.push([labels[0], text[0]]);
    if (text[1]) en.push([labels[1], text[1]]);
    if (tag) tags.push(tag);
  };
  const who = whoWords(c);
  const wear = SLOTS.flatMap((k) => (c.wear[k] ? [pieceWords(c.wear[k])] : []));
  const extras = c.extras.map(extraWords);
  const more: Pair = [clean(c.moreZh), clean(c.moreEn)];
  const mood = MOOD[c.mood];
  const skin = nearest(SKINS, c.skin);

  /* 第一句 */
  if (s.aim === 'swap')
    put(
      ['', ''],
      [
        '請把第一張圖的角色，照第二張圖的姿勢重新畫一張。第二張圖只用來看姿勢、手腳的位置、頭的方向和鏡頭，不要畫出人偶本身。角色的臉、髮型、服裝、配色和畫風都和第一張圖一樣。',
        'Redraw the character from the first image in the pose shown in the second image. Use the second image only for the pose, the limb positions, the direction of the head and the camera; do not draw the mannequin itself. Keep the face, hairstyle, outfit, colors and art style exactly as in the first image.',
      ],
      AIM_TAG.swap,
    );
  else if (s.aim === 'dress')
    put(
      ['', ''],
      [
        '請把圖上的角色換成下面這套衣服。臉、髮型、體型、姿勢、背景和畫風都維持原樣，只換衣服和配件。',
        'Change the outfit of the character in the image to the one described below. Keep the face, hairstyle, body, pose, background and art style unchanged; replace only the clothes and accessories.',
      ],
      AIM_TAG.dress,
    );
  else put(['', ''], OPEN[s.aim], AIM_TAG[s.aim]);

  /* 角色 */
  if (s.aim !== 'dress') {
    const build = BUILD[c.build];
    put(
      ['角色', 'Character'],
      [
        `${who[0]}，${said(build)}${c.height ? `，身高約 ${c.height} 公分` : ''}，${skin.zh}`,
        `${who[1]}, ${build.en}${c.height ? `, about ${c.height} cm tall` : ''}, ${skin.en}`,
      ],
    );
    put(['頭髮', 'Hair'], hairWords(c));
    const eyes = eyeWords(c);
    const showMood = s.aim !== 'moods';
    put(
      ['臉', 'Face'],
      [
        `${eyes[0]}${showMood ? `，${said(mood)}` : ''}`,
        `${eyes[1]}${showMood ? `, ${mood.en}` : ''}`,
      ],
    );
  }
  if (wear.length)
    put(
      ['服裝', 'Outfit'],
      [wear.map((v) => v[0]).join('；'), wear.map((v) => v[1]).join('; ')],
      wear.map((v) => v[1]).join(', '),
    );
  if (extras.length)
    put(
      ['配件', 'Accessories'],
      [listZh(extras.map((v) => v[0])), extras.map((v) => v[1]).join(', ')],
    );
  put(['其他', 'Details'], [more[0], more[1]]);
  /* 要畫色票的才寫色碼 */
  if (s.aim === 'card' || s.aim === 'items') {
    const list = swatchesOf(c);
    put(
      ['配色', 'Palette'],
      [
        listZh(list.map((v) => `${v.name}${v.hex}`)),
        list.map((v) => `${v.en} ${v.hex}`).join(', '),
      ],
      '',
    );
  }

  /* 姿勢與鏡頭 */
  if (AIM_POSED.includes(s.aim)) {
    const scene = sceneOf(s);
    const look = lookOf(s);
    const crop = CROP_WORDS[cropOf(s)];
    if (scene) {
      const pose = poseWords(scene, look.yaw);
      if (pose) put(['姿勢', 'Pose'], pose);
      const hold = holdWords(scene);
      if (hold) put(['手上的東西', 'Props'], hold);
      const things = thingWords(scene);
      if (things && s.aim !== 'icon') put(['旁邊有', 'Set pieces'], things);
    }
    const turn = scene?.figures.length === 1 ? scene.figures[0]!.turn : 0;
    const angle =
      look.pitch > 65
        ? [heightWords(look.pitch)]
        : [sideWords(look.yaw - turn), heightWords(look.pitch)];
    put(
      ['鏡頭', 'Camera'],
      [
        `${angle.map((a) => a.zh).join('，')}，${crop.zh}`,
        `${angle.map((a) => a.en).join(', ')}, ${crop.en}`,
      ],
      [...angle.map((a) => a.tag), crop.tag].filter(Boolean).join(', '),
    );
  }
  if (s.aim !== 'dress') {
    put(['背景', 'Background'], term(BACKDROP[s.backdrop]));
    put(['光線', 'Lighting'], term(LIGHT[s.light]));
    put(['氣氛', 'Mood'], term(TONE[s.tone]));
    if (s.aim !== 'swap') put(['畫風', 'Style'], term(STYLE[s.style]));
  }
  put(['比例', 'Aspect ratio'], term(RATIO[s.ratio]), '');
  put(['要求', 'Notes'], [clean(s.keep), clean(s.keep)]);
  return { zh, en, tags };
}

/** 不要的東西 */
export function avoidOf(s: Pick<Shot, 'aim' | 'backdrop' | 'style'>): {
  zh: string[];
  en: string[];
} {
  const many = s.aim === 'sheet' || s.aim === 'card' || s.aim === 'items' || s.aim === 'moods';
  const zh = ['文字', '浮水印', '簽名', '多出來的手指', '多出來的手腳', '變形的手', '模糊'];
  const en = [
    'text',
    'watermark',
    'signature',
    'extra fingers',
    'extra limbs',
    'deformed hands',
    'blurry',
    'low quality',
    'nsfw',
  ];
  if (!many && s.aim !== 'swap') {
    zh.push('其他人', '同一個人重複出現');
    en.push('extra people', 'duplicate character');
  }
  if (PLAIN_BACKDROPS.includes(s.backdrop) && s.aim !== 'scene') {
    zh.push('背景裡的東西');
    en.push('background objects');
  }
  if (s.aim === 'sprite' || s.aim === 'sheet' || s.aim === 'card') {
    zh.push('裁掉的頭或腳');
    en.push('cropped head', 'cropped feet');
  }
  if (s.style === 'manga' || s.style === 'engraving' || s.style === 'sketch') {
    zh.push('彩色');
    en.push('color');
  }
  return { zh, en };
}

export function promptOf(c: Chara, s: Shot, lang: Lang): string {
  const l = linesOf(c, s);
  if (lang === 'tags') {
    const all = l.tags
      .flatMap((t) => t.split(/[,;] /))
      .map((t) => t.trim().replace(/^an? /i, ''))
      .filter(Boolean);
    return [...new Set(all)].join(', ');
  }
  const avoid = avoidOf(s);
  const zh = lang === 'zh';
  const rows = zh ? l.zh : l.en;
  const out = rows.map(([k, v]) => {
    if (!k) return v;
    return zh ? `${k}：${v}。` : `${k}: ${capital(v)}.`;
  });
  if (s.avoid) out.push(zh ? `不要出現：${listZh(avoid.zh)}。` : `Avoid: ${avoid.en.join(', ')}.`);
  return out.join('\n');
}
/** 給 Stable Diffusion 的負面提示詞那一欄 */
export const negativeOf = (s: Shot): string => avoidOf(s).en.join(', ');
/** 送去人物姿勢參考的「角色的樣子」 */
export function shortWho(c: Chara): string {
  const wear = SLOTS.flatMap((k) => (c.wear[k] ? [pieceWords(c.wear[k])[0]] : []));
  return Array.from(
    [whoWords(c)[0], hairWords(c)[0], ...wear, ...c.extras.map((e) => extraWords(e)[0])].join('，'),
  )
    .slice(0, 200)
    .join('');
}
