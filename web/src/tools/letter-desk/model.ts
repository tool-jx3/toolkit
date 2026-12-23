import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { asArray, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'letter-desk';
export const TEXT_MAX = 2000;
export const LETTERS_MAX = 40;

/** 會動的背景：名稱、環境音 */
export const SCENES = {
  postbox: ['雪夜的郵筒', 'wind'],
  cabin: ['流星下的小屋', 'fireplace'],
  climb: ['雪山的稜線', 'wind'],
  tree: ['雪原的聖誕樹', 'bell'],
  aurora: ['極光', 'wind'],
  hearth: ['壁爐前', 'fireplace'],
  window: ['雨夜的窗邊', 'rain-window'],
  forest: ['螢火蟲的森林', 'crickets'],
  lighthouse: ['燈塔', 'waves'],
  sakura: ['櫻花河岸', 'stream'],
  city: ['深夜的城市', 'room-tone'],
  ruins: ['血月下的廢墟', 'drone'],
  abyss: ['海底', 'underwater'],
  desk: ['燭光下的書桌', 'clock'],
} as const satisfies Record<string, readonly [name: string, sound: string]>;
export type SceneId = keyof typeof SCENES;
export const SCENE_IDS = Object.keys(SCENES) as SceneId[];

export const ORNAMENTS = {
  none: '沒有',
  holly: '冬青',
  rose: '玫瑰',
  ivy: '藤蔓',
  sakura: '櫻花',
  scroll: '卷草',
  star: '星月',
  mushroom: '蘑菇',
  shell: '貝殼海草',
  feather: '羽毛',
  gear: '齒輪',
  web: '蜘蛛網',
} as const;
export type OrnamentId = keyof typeof ORNAMENTS;
export const ORNAMENT_IDS = Object.keys(ORNAMENTS) as OrnamentId[];

export const LINERS = {
  plain: '素色',
  stars: '星星',
  stripes: '斜紋',
  check: '格子',
  dots: '圓點',
  flowers: '小花',
  waves: '波浪',
} as const;
export type LinerId = keyof typeof LINERS;
export const LINER_IDS = Object.keys(LINERS) as LinerId[];

/** 名稱、字型（英數、中文）、粗細 */
export const FONTS = {
  type: ['打字機', 'Special Elite', 'Noto Serif TC', 600],
  clean: ['電報機', 'Share Tech Mono', 'Noto Sans TC', 400],
  classic: ['鉛字', 'IM Fell English', 'Cactus Classical Serif', 400],
  kai: ['楷書', 'LXGW WenKai TC', 'LXGW WenKai TC', 400],
  hand: ['手寫', 'Iansui', 'Iansui', 400],
} as const satisfies Record<string, readonly [string, string, string, number]>;
export type FontId = keyof typeof FONTS;
export const FONT_IDS = Object.keys(FONTS) as FontId[];
export const fontFamily = (id: FontId): string => {
  const [, latin, cjk] = FONTS[id];
  return `"${latin}", "${cjk}", ${id === 'clean' ? 'sans-serif' : 'serif'}`;
};

export interface Look {
  scene: SceneId;
  ornament: OrnamentId;
  paper: string;
  ink: string;
  font: FontId;
  size: number;
  /** 紙多舊 */
  wear: number;
  /** 打字機多舊 */
  rough: number;
  envelope: string;
  liner: LinerId;
  linerColor: string;
  seal: EmblemId;
  sealColor: string;
}
export interface Letter extends Look {
  id: string;
  text: string;
  /** 背面的字 */
  back: string;
  to: string;
  from: string;
  date: string;
  /** 自己的背景圖 */
  photo: AssetImageRef | null;
  reveal: 'type' | 'all';
  /** 一秒幾個字 */
  speed: number;
  clip: 'open' | 'type';
  seed: number;
}
export interface DeskDoc {
  letters: Letter[];
  current: string;
  /** 打字聲、環境音的大小，0 是沒有 */
  keys: number;
  ambience: number;
}

export const LOOK: Look = {
  scene: 'postbox',
  ornament: 'holly',
  paper: '#f2ecdd',
  ink: '#2b2a28',
  font: 'type',
  size: 38,
  wear: 22,
  rough: 45,
  envelope: '#ead9b5',
  liner: 'stars',
  linerColor: '#24523f',
  seal: 'crescent',
  sealColor: '#9c1f22',
};
/** 換一種風格：只動樣子，不動信的內容 */
export const lookOf = (l: Look): Look => ({
  scene: l.scene,
  ornament: l.ornament,
  paper: l.paper,
  ink: l.ink,
  font: l.font,
  size: l.size,
  wear: l.wear,
  rough: l.rough,
  envelope: l.envelope,
  liner: l.liner,
  linerColor: l.linerColor,
  seal: l.seal,
  sealColor: l.sealColor,
});
export const blankLetter = (id: string, look: Look = LOOK): Letter => ({
  ...lookOf(look),
  id,
  text: '',
  back: '',
  to: '',
  from: '',
  date: '',
  photo: null,
  reveal: 'type',
  speed: 14,
  clip: 'open',
  seed: 1,
});

export function normalizeLetter(raw: unknown, id: string): Letter {
  const d = asRecord(raw);
  const f = LOOK;
  const pick = <K extends string>(v: unknown, list: readonly K[], or: K) => asOneOf(v, list, or);
  return {
    id: asText(d.id, id, 24) || id,
    text: asText(d.text, '', TEXT_MAX).replace(/\r\n?/g, '\n'),
    back: asText(d.back, '', TEXT_MAX).replace(/\r\n?/g, '\n'),
    to: asText(d.to, '', 30),
    from: asText(d.from, '', 30),
    date: asText(d.date, '', 40),
    photo: asImageRef(d.photo),
    reveal: pick(d.reveal, ['type', 'all'], 'type'),
    speed: asInt(d.speed, 14, 4, 40),
    clip: pick(d.clip, ['open', 'type'], 'open'),
    seed: asInt(d.seed, 1, 1, 99999),
    scene: pick(d.scene, SCENE_IDS, f.scene),
    ornament: pick(d.ornament, ORNAMENT_IDS, f.ornament),
    paper: asHex(d.paper, f.paper),
    ink: asHex(d.ink, f.ink),
    font: pick(d.font, FONT_IDS, f.font),
    size: asInt(d.size, f.size, 26, 60),
    wear: asInt(d.wear, f.wear, 0, 100),
    rough: asInt(d.rough, f.rough, 0, 100),
    envelope: asHex(d.envelope, f.envelope),
    liner: pick(d.liner, LINER_IDS, f.liner),
    linerColor: asHex(d.linerColor, f.linerColor),
    seal: pick(d.seal, EMBLEM_IDS, f.seal),
    sealColor: asHex(d.sealColor, f.sealColor),
  };
}
export const currentOf = (d: DeskDoc): Letter =>
  d.letters.find((l) => l.id === d.current) ?? d.letters[0]!;
export const nextId = (d: DeskDoc): string => {
  const used = new Set(d.letters.map((l) => l.id));
  let n = used.size + 1;
  while (used.has(`l${n}`)) n++;
  return `l${n}`;
};

export const initialDoc = (): DeskDoc => ({
  letters: [blankLetter('l1')],
  current: 'l1',
  keys: 60,
  ambience: 45,
});
export function normalize(raw: unknown): DeskDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const used = new Set<string>();
  const letters = asArray(d.letters)
    .slice(0, LETTERS_MAX)
    .map((l, i) => {
      const out = normalizeLetter(l, `l${i + 1}`);
      while (used.has(out.id)) out.id += 'x';
      used.add(out.id);
      return out;
    });
  if (!letters.length) letters.push(...f.letters);
  const current = asText(d.current, '', 60);
  return {
    letters,
    current: letters.some((l) => l.id === current) ? current : letters[0]!.id,
    keys: asInt(d.keys, f.keys, 0, 100),
    ambience: asInt(d.ambience, f.ambience, 0, 100),
  };
}
export const tool = createDocTool<DeskDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: DeskDoc) => d.letters.map((l) => l.photo?.id);

/** 清單、檔名用的名字 */
export const letterName = (l: Letter): string => {
  const first = l.text
    .split('\n')
    .map((t) => t.replace(/~~|==/g, '').trim())
    .find(Boolean);
  return l.to.trim() ? `給${l.to.trim()}的信` : (first?.slice(0, 14) ?? '還沒寫的信');
};
