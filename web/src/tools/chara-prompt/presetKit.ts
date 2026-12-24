/** 現成角色的簡寫（規格 3.2）：顏色、衣服用短字寫，展開成完整的角色。純資料。 */
import type { AgeId, BackdropId, LightId, StuffId, ToneId } from './catalog';
import { EYE_TINTS, HAIR_TINTS, SKINS, TINTS } from './colors';
import type { Build, PatternId, Sex } from './figure/body';
import { GARMENT_BY_ID } from './figure/clothes';
import type { BangId, EyeId, MoodId } from './figure/head';
import { baseChara, type Chara, extra, noWear, piece, putOn } from './model';

export const THEMES = [
  '1920 年代',
  '現代',
  '日常穿搭',
  '上班',
  '學校',
  '街頭與運動',
  '甜美與歌德',
  '派對與禮服',
  '奇幻',
  '和風',
  '古裝與民國',
  '科幻',
  '怪談',
] as const;
export type Theme = (typeof THEMES)[number];
export interface Preset {
  id: string;
  theme: Theme;
  chara: Chara;
  pose: string;
  backdrop: BackdropId;
  light: LightId;
  tone: ToneId;
}

const keyed = (keys: string, list: readonly { hex: string }[]) =>
  Object.fromEntries(keys.split(' ').map((k, i) => [k, list[i]!.hex]));
/** 顏色的簡寫，順序和 colors.ts 的清單一樣 */
const CLOTH = keyed(
  'white cream beige khaki camel brown dbrown black coal gray lgray silver gold brass yellow pyellow orange terra red wine coral pink magenta lav purple dpurple navy blue dusty sky slate teal mint green dgreen sage olive taupe',
  TINTS,
);
const HAIR = keyed(
  'black dbrown brown lbrown blonde platinum silver gray auburn red orange pink lav purple navy sky teal green',
  HAIR_TINTS,
);
const IRIS = keyed('brown black amber gold green teal blue ice gray violet pink red', EYE_TINTS);
const SKIN = keyed('fair natural tan bronze brown dark dead moss green dusk ice red', SKINS);
const pick = (from: Record<string, string>, k: string): string => {
  const v = from[k];
  if (!v) throw new Error(`沒有這個顏色：${k}`);
  return v;
};

/** `shirt:white:gold/stripe~wool` → 衣服或配件、主色、第二色、花紋、布料 */
const WORD = /^([a-z-]+)(?::([a-z]+))?(?::([a-z]+))?(?:\/([a-z]+))?(?:~([a-z]+))?$/;
function dress(c: Chara, words: string): void {
  for (const w of words.split(' ').filter(Boolean)) {
    const m = WORD.exec(w);
    if (!m) throw new Error(`看不懂：${w}`);
    const [, id, a, b, pattern, stuff] = m;
    const color = {
      ...(a ? { c: pick(CLOTH, a) } : {}),
      ...(b ? { c2: pick(CLOTH, b) } : {}),
    };
    const g = GARMENT_BY_ID.get(id!);
    if (g)
      putOn(
        c,
        g.slot,
        piece(g.id, {
          ...color,
          ...(pattern ? { pattern: pattern as PatternId } : {}),
          ...(stuff ? { stuff: stuff as StuffId } : {}),
        }),
      );
    else c.extras.push(extra(id!, color));
  }
}
interface More {
  race?: string;
  skin?: string;
  eye2?: string;
  tip?: string;
  zh?: string;
  en?: string;
  tone?: ToneId;
}
let theme: Theme = THEMES[0];
/** who：性別 年紀 身材；head：髮型 瀏海 髮色；face：眼型 眼睛顏色 表情；place：背景/光線 */
export function p(
  id: string,
  name: string,
  who: string,
  head: string,
  face: string,
  words: string,
  pose: string,
  place: string,
  more: More = {},
): Preset {
  const [sex, age, build = 'standard'] = who.split(' ');
  const [hair, bangs, hairColor] = head.split(' ');
  const [eyeShape, eye, mood] = face.split(' ');
  const [backdrop, light = 'none'] = place.split('/');
  const c: Chara = {
    ...baseChara(),
    name,
    sex: sex as Sex,
    age: age as AgeId,
    build: build as Build,
    hair: hair!,
    bangs: bangs as BangId,
    hairColor: pick(HAIR, hairColor!),
    eyeShape: eyeShape as EyeId,
    eye: pick(IRIS, eye!),
    mood: mood as MoodId,
    race: more.race ?? 'human',
    skin: pick(SKIN, more.skin ?? 'natural'),
    hairTip: more.tip ? pick(HAIR, more.tip) : '',
    eye2: more.eye2 ? pick(IRIS, more.eye2) : '',
    wear: noWear(),
    extras: [],
    moreZh: more.zh ?? '',
    moreEn: more.en ?? '',
  };
  dress(c, words);
  return {
    id,
    theme,
    chara: c,
    pose,
    backdrop: backdrop as BackdropId,
    light: light as LightId,
    tone: more.tone ?? 'none',
  };
}
export const group = (t: Theme, make: () => Preset[]): Preset[] => {
  theme = t;
  return make();
};
