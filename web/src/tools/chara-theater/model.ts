import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import type { HeroineLook } from '@/core/vector/heroine';
import { SCENES, type SceneKind, type SceneTime, TIMES } from '@/core/vector/scenery';
import { asImageRef } from '@/ui/DocImage';

export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const THEMES = ['night', 'paper', 'tech', 'gothic', 'candy'] as const;
export type ThemeId = (typeof THEMES)[number];
export const BACKS = ['theme', ...SCENES, 'image'] as const;
export type BackId = 'theme' | 'image' | SceneKind;

export interface SoundRef {
  id: string;
  name: string;
}
export interface Pose {
  id: string;
  name: string;
  note: string;
  image: AssetImageRef | null;
}
export interface Fact {
  label: string;
  value: string;
}
export interface Stat {
  label: string;
  value: number;
}
export interface Skill {
  id: string;
  name: string;
  kind: string;
  text: string;
  icon: EmblemId;
}
/** 故事與語音：好感度到了才看得到 */
export interface Story {
  id: string;
  title: string;
  text: string;
  need: number;
}
export interface Line {
  id: string;
  title: string;
  text: string;
  need: number;
  sound: SoundRef | null;
}
export interface Chara {
  id: string;
  name: string;
  latin: string;
  title: string;
  voice: string;
  stars: number;
  color: string;
  mark: EmblemId;
  quote: string;
  poses: Pose[];
  scale: number;
  dx: number;
  dy: number;
  mirror: boolean;
  /** 一覽的小圖往上移多少（圖高的 %） */
  face: number;
  /** 一行一項：「年齡：17 歲」 */
  facts: string;
  /** 一行一項：「體能：62」 */
  stats: string;
  skills: Skill[];
  stories: Story[];
  lines: Line[];
  /** 沒有立繪時的範例小人 */
  sample: number;
}
export interface TheaterDoc {
  title: string;
  sub: string;
  theme: ThemeId;
  back: BackId;
  time: SceneTime;
  backImage: AssetImageRef | null;
  dim: number;
  statMax: number;
  /** 點一下角色加多少好感度；0＝不用好感度（全部看得到） */
  love: number;
  loveName: string;
  bgm: SoundRef | null;
  charas: Chara[];
}
export const MAX = {
  charas: 16,
  poses: 8,
  facts: 14,
  stats: 8,
  text: 1200,
  skills: 6,
  stories: 10,
  lines: 24,
};

export const newPose = (n = 1): Pose => ({
  id: uid(),
  name: n === 1 ? '平常' : `造型 ${n}`,
  note: '',
  image: null,
});
/** 「欄位：內容」一行一項；沒有冒號的整行當成欄位 */
const rows = (text: string, max: number): [string, string][] =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, max)
    .map((l) => {
      const m = /^(.*?)\s*[：:]\s*(.*)$/.exec(l);
      return m ? [m[1]!.trim(), m[2]!.trim()] : [l, ''];
    });
export const factsOf = (c: Pick<Chara, 'facts'>): Fact[] =>
  rows(c.facts, MAX.facts).map(([label, value]) => ({ label, value }));
/** 全形數字也認得；沒有寫數字＝0 */
export const statsOf = (c: Pick<Chara, 'stats'>): Stat[] =>
  rows(c.stats, MAX.stats).map(([label, v]) => ({
    label,
    value: Math.min(999, Number.parseInt(v.normalize('NFKC'), 10) || 0),
  }));
export const newSkill = (): Skill => ({
  id: uid(),
  name: '新的技能',
  kind: '主動',
  text: '',
  icon: 'star5',
});
export const newStory = (n = 1): Story => ({ id: uid(), title: `檔案 ${n}`, text: '', need: 0 });
export const newLine = (title = '新的語音', text = '', need = 0): Line => ({
  id: uid(),
  title,
  text,
  need,
  sound: null,
});
/** 常用的語音欄位，一次加進去 */
export const COMMON_LINES = [
  '初次見面',
  '打招呼',
  '早上',
  '晚上',
  '閒聊 1',
  '閒聊 2',
  '被摸頭',
  '等你很久了',
  '出發',
  '戰鬥開始',
  '攻擊',
  '受傷',
  '倒下',
  '勝利',
  '升級',
  '關於自己',
  '關於隊友',
  '討厭的東西',
  '喜歡的東西',
  '生日',
];
const COLORS = [
  '#e2596e',
  '#4f8fe8',
  '#d9a520',
  '#5fb37a',
  '#a06be0',
  '#e8803a',
  '#3bb5b5',
  '#c9568f',
];
export const newChara = (n = 0): Chara => ({
  id: uid(),
  name: '新的角色',
  latin: 'NEW CHARACTER',
  title: '',
  voice: '',
  stars: 4,
  color: COLORS[n % COLORS.length]!,
  mark: 'star5',
  quote: '',
  poses: [newPose()],
  scale: 100,
  dx: 0,
  dy: 0,
  mirror: false,
  face: 0,
  facts: '年齡：\n身高：\n職業：\n喜歡：',
  stats: '體能：50\n敏捷：50\n智力：50\n魅力：50\n意志：50',
  skills: [],
  stories: [newStory()],
  lines: [newLine('初次見面')],
  sample: n % 6,
});
/** 範例小人的樣子（沒有放立繪時） */
export const SAMPLES: readonly HeroineLook[] = [
  {
    hair: 'twin',
    hairColor: '#e58aa8',
    main: '#d94c73',
    sub: '#ffe3ec',
    charm: 'heart',
    weapon: 'staff',
  },
  {
    hair: 'long',
    hairColor: '#3c3f63',
    main: '#3a62b8',
    sub: '#dfe9ff',
    charm: 'star',
    weapon: 'sword',
  },
  {
    hair: 'bob',
    hairColor: '#e3b352',
    main: '#c98a1b',
    sub: '#fff2cf',
    charm: 'star',
    weapon: 'bow',
  },
  {
    hair: 'pony',
    hairColor: '#6a9e6c',
    main: '#2f8059',
    sub: '#def3e4',
    charm: 'heart',
    weapon: 'book',
  },
  {
    hair: 'curl',
    hairColor: '#8b6bd0',
    main: '#6b3fb0',
    sub: '#ece2ff',
    charm: 'star',
    weapon: 'parasol',
  },
  {
    hair: 'long',
    hairColor: '#c9ccd6',
    main: '#50586c',
    sub: '#eef1f7',
    charm: 'heart',
    weapon: 'none',
  },
];

type Seed = Partial<Omit<Chara, 'facts' | 'stats' | 'skills' | 'stories' | 'lines' | 'poses'>> & {
  facts: [string, string][];
  stats: number[];
  skills: [string, string, string, EmblemId][];
  stories: [string, string, number][];
  lines: [string, string, number][];
  poses?: string[];
};
const STAT_NAMES = ['體能', '敏捷', '智力', '魅力', '意志'];
const from = (s: Seed): Chara => ({
  ...newChara(),
  ...s,
  poses: (s.poses ?? ['平常']).map((name) => ({ ...newPose(), name })),
  facts: s.facts.map((f) => f.join('：')).join('\n'),
  stats: s.stats.map((v, i) => `${STAT_NAMES[i]}：${v}`).join('\n'),
  skills: s.skills.map(([name, kind, text, icon]) => ({ id: uid(), name, kind, text, icon })),
  stories: s.stories.map(([title, text, need]) => ({ id: uid(), title, text, need })),
  lines: s.lines.map(([t, x, n]) => newLine(t, x, n)),
});
const CAST: Seed[] = [
  {
    name: '緋村 茜',
    latin: 'AKANE HIMURA',
    title: '黃昏的守門人',
    voice: '',
    stars: 6,
    color: '#e2596e',
    mark: 'flame',
    quote: '門我會守著。你只要記得回來。',
    sample: 0,
    facts: [
      ['年齡', '17 歲'],
      ['身高', '156 cm'],
      ['生日', '10 月 31 日'],
      ['所屬', '黃昏圖書館 夜間部'],
      ['喜歡', '熱可可、舊車票'],
      ['討厭', '沒有鎖好的門'],
    ],
    stats: [62, 74, 55, 81, 90],
    skills: [
      ['守門', '被動', '站在同一個地方時，隊友受到的傷害減少一半。', 'gate'],
      ['餘燼', '主動', '點燃一條走廊。看不見的東西，會在火光裡留下影子。', 'flame'],
      ['最後一班', '必殺', '把所有人送到門的另一邊。使用後，本場不能再行動。', 'key'],
    ],
    stories: [
      [
        '檔案一：夜間部',
        '圖書館閉館之後，還有一班工作人員。\n名冊上只有她一個人的名字，班表卻總是排滿兩個人。',
        0,
      ],
      [
        '檔案二：第二個人',
        '她每天會泡兩杯熱可可。\n一杯自己喝，另一杯放到涼，再倒掉。\n問起來，她說：「等人的時候，手邊總要有點事情做。」',
        30,
      ],
      [
        '檔案三：門的另一邊',
        '十月三十一日，她把鑰匙交給了調查員。\n「如果我開口叫你開門，」她說，「千萬不要開。」',
        70,
      ],
    ],
    lines: [
      ['初次見面', '閉館了喔。……啊，你是來值班的？那，請多指教。', 0],
      ['打招呼', '你來了。今天的門，都還好好的。', 0],
      ['閒聊', '書會自己換位置，這很正常。書架會換位置，就要跟我說。', 0],
      ['被摸頭', '……你的手好冰。是活人的手吧？', 20],
      ['關於自己', '我不是勇敢。只是，總要有人最後一個走。', 50],
      ['十月三十一日', '謝謝你記得。那扇門，今天就讓它開著吧。', 90],
    ],
    poses: ['制服', '出勤'],
  },
  {
    name: '藍川 澪',
    latin: 'MIO AIKAWA',
    title: '沉在水底的偵探',
    stars: 5,
    color: '#4f8fe8',
    mark: 'drop',
    quote: '真相會浮上來的。屍體也是。',
    sample: 1,
    facts: [
      ['年齡', '19 歲'],
      ['身高', '168 cm'],
      ['職業', '偵探'],
      ['喜歡', '下雨天、沒有解開的謎'],
      ['討厭', '游泳池'],
    ],
    stats: [48, 66, 95, 58, 71],
    skills: [
      ['退潮', '主動', '指定一個房間，看見一小時前地上的痕跡。', 'drop'],
      ['憋氣', '被動', '在水裡可以行動十分鐘。原因她不肯說。', 'fish'],
    ],
    stories: [
      [
        '檔案一：委託',
        '事務所在河邊的地下室，一年淹水三次。她說這樣很好，會把沒有誠意的委託人沖走。',
        0,
      ],
      [
        '檔案二：第十一分鐘',
        '能憋氣十分鐘是因為練過。\n第十一分鐘發生的事，她從來沒有寫進報告裡。',
        60,
      ],
    ],
    lines: [
      ['初次見面', '坐。鞋子脫掉，地板是濕的。', 0],
      ['打招呼', '又有案子？……還是只是來躲雨？', 0],
      ['推理', '兇手說謊的時候，不會看著水。', 0],
      ['晚上', '睡不著的話，可以數雨聲。我都數到有人叫我為止。', 40],
    ],
  },
  {
    name: '白石 小鈴',
    latin: 'KOSUZU SHIRAISHI',
    title: '借來的星星',
    stars: 4,
    color: '#d9a520',
    mark: 'star8',
    quote: '願望要說得很小聲，才不會被別人聽走！',
    sample: 2,
    facts: [
      ['年齡', '14 歲'],
      ['身高', '149 cm'],
      ['職業', '魔法少女（見習）'],
      ['喜歡', '炸蝦、流星雨'],
    ],
    stats: [70, 88, 42, 93, 60],
    skills: [['流星箭', '主動', '射出一顆星星。命中時，許一個今天之內會實現的小願望。', 'comet']],
    stories: [['檔案一：借據', '星星是借來的，要還。\n借據上的日期被她用貼紙蓋住了。', 0]],
    lines: [
      ['初次見面', '你好！我是見習的！請、請不要太期待！', 0],
      ['打招呼', '今天也有好好變身喔！褲襪也沒有破！', 0],
      ['生日', '蛋糕上的蠟燭，可以讓我也許一個願望嗎？', 50],
    ],
  },
];
export const initialDoc = (): TheaterDoc => ({
  title: '黃昏圖書館',
  sub: 'CHARACTER FILE',
  theme: 'night',
  back: 'theme',
  time: 'night',
  backImage: null,
  dim: 35,
  statMax: 100,
  love: 10,
  loveName: '好感度',
  bgm: null,
  charas: CAST.map(from),
});
const id = (v: unknown, seen: Set<string>) => {
  let s = asText(v, '', 40);
  if (!s || seen.has(s)) s = uid();
  seen.add(s);
  return s;
};
const asSound = (v: unknown): SoundRef | null => {
  const r = asRecord(v);
  return typeof r.id === 'string' && r.id
    ? { id: r.id.slice(0, 80), name: asText(r.name, '聲音', 200) }
    : null;
};
function asChara(raw: unknown, seen: Set<string>): Chara {
  const r = asRecord(raw);
  const f = newChara();
  const list = <T>(v: unknown, max: number, make: (x: Record<string, unknown>) => T): T[] =>
    asArray(v)
      .slice(0, max)
      .map((x) => make(asRecord(x)));
  const poses = list(
    r.poses,
    MAX.poses,
    (x): Pose => ({
      id: id(x.id, seen),
      name: asText(x.name, '造型', 20),
      note: asText(x.note, '', 200),
      image: asImageRef(x.image),
    }),
  );
  return {
    id: id(r.id, seen),
    name: asText(r.name, f.name, 24),
    latin: asText(r.latin, '', 40),
    title: asText(r.title, '', 30),
    voice: asText(r.voice, '', 30),
    stars: asInt(r.stars, f.stars, 0, 6),
    color: asHex(r.color, f.color),
    mark: asOneOf(r.mark, EMBLEM_IDS, f.mark),
    quote: asText(r.quote, '', 80),
    poses: poses.length ? poses : f.poses,
    scale: asInt(r.scale, 100, 30, 300),
    dx: asInt(r.dx, 0, -50, 50),
    dy: asInt(r.dy, 0, -60, 60),
    mirror: asBool(r.mirror, false),
    face: asInt(r.face, 0, -10, 60),
    facts: asText(r.facts, '', MAX.text),
    stats: asText(r.stats, '', MAX.text),
    skills: list(
      r.skills,
      MAX.skills,
      (x): Skill => ({
        id: id(x.id, seen),
        name: asText(x.name, '', 20),
        kind: asText(x.kind, '', 10),
        text: asText(x.text, '', 240),
        icon: asOneOf(x.icon, EMBLEM_IDS, 'star5'),
      }),
    ),
    stories: list(
      r.stories,
      MAX.stories,
      (x): Story => ({
        id: id(x.id, seen),
        title: asText(x.title, '', 30),
        text: asText(x.text, '', 2000),
        need: asInt(x.need, 0, 0, 100),
      }),
    ),
    lines: list(
      r.lines,
      MAX.lines,
      (x): Line => ({
        id: id(x.id, seen),
        title: asText(x.title, '', 20),
        text: asText(x.text, '', 200),
        need: asInt(x.need, 0, 0, 100),
        sound: asSound(x.sound),
      }),
    ),
    sample: asInt(r.sample, 0, 0, SAMPLES.length - 1),
  };
}
export function normalize(raw: unknown): TheaterDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const charas = asArray(d.charas)
    .slice(0, MAX.charas)
    .map((c) => asChara(c, seen));
  return {
    title: asText(d.title, f.title, 30),
    sub: asText(d.sub, f.sub, 40),
    theme: asOneOf(d.theme, THEMES, f.theme),
    back: asOneOf(d.back, BACKS, f.back),
    time: asOneOf(d.time, TIMES, f.time),
    backImage: asImageRef(d.backImage),
    dim: asInt(d.dim, f.dim, 0, 90),
    statMax: asInt(d.statMax, f.statMax, 5, 999),
    love: asInt(d.love, f.love, 0, 100),
    loveName: asText(d.loveName, f.loveName, 8) || f.loveName,
    bgm: asSound(d.bgm),
    charas: charas.length ? charas : f.charas,
  };
}
export const assets = createAssetStore('chara-theater');
export const imagesOf = (d: TheaterDoc) => [
  d.back === 'image' ? d.backImage?.id : null,
  ...d.charas.flatMap((c) => c.poses.map((p) => p.image?.id)),
];
export const soundsOf = (d: TheaterDoc) => [
  d.bgm?.id,
  ...d.charas.flatMap((c) => c.lines.map((l) => l.sound?.id)),
];
export const assetIds = (d: TheaterDoc) => [d.backImage?.id, ...imagesOf(d), ...soundsOf(d)];
export const tool = createDocTool({ id: 'chara-theater', initial: initialDoc, normalize });
