import { withPolish } from '@/core/polish';
import { asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';

export const TOOL_ID = 'name-card';
export const LOOKS = ['modern', 'classic', 'japanese', 'dark', 'victorian'] as const;
export type Look = (typeof LOOKS)[number];
export interface CardDoc {
  look: Look;
  org: string;
  /** 公司名稱下面的小字、口號 */
  slogan: string;
  /** 一行一個人：姓名｜職稱｜電話｜信箱 */
  people: string;
  address: string;
  /** 看第幾個人（從 1 開始） */
  who: number;
  /** 背面印的字 */
  back: string;
  /** 背面手寫的字 */
  note: string;
  emblem: EmblemId | null;
  paper: string;
  ink: string;
  accent: string;
  wear: number;
  seed: number;
}
type Preset = Omit<CardDoc, 'look' | 'seed' | 'who'>;
export const PRESET: Record<Look, Preset> = {
  modern: {
    org: '灰塔生技股份有限公司',
    slogan: 'GREY TOWER BIOTECH',
    people:
      '九條薰｜研究開發部 主任｜07-0417-0099 轉 210｜kaoru@greytower.example\n陳文德｜公共關係室 經理｜07-0417-0099 轉 105｜wende@greytower.example',
    address: '北谷市渡鴉路 17 號 9 樓',
    back: '我們陪您走到最後。',
    note: '地下三樓，凌晨兩點',
    emblem: 'tower',
    paper: '#ffffff',
    ink: '#22262e',
    accent: '#1f6f78',
    wear: 0,
  },
  classic: {
    org: '夜鳴偵探事務所',
    slogan: '尋人・徵信・其他不便明說的事',
    people: '夏目湊｜偵探｜北谷 0417｜',
    address: '北谷鎮渡鴉街 17 號 二樓（麵店樓上）',
    back: '',
    note: '有人跟蹤你，就打這支電話。',
    emblem: 'eye',
    paper: '#f4ead2',
    ink: '#2a2119',
    accent: '#8a3a22',
    wear: 38,
  },
  japanese: {
    org: '鴉組',
    slogan: '三代目',
    people: '九條宗一郎｜若頭｜03-0417-0099｜',
    address: '東京都台東區 鴉會館',
    back: '',
    note: '借據在保險箱裡',
    emblem: 'raven',
    paper: '#fdfcf7',
    ink: '#16161a',
    accent: '#a8862f',
    wear: 6,
  },
  dark: {
    org: 'CLUB HOLLOW',
    slogan: 'MEMBERS ONLY',
    people: 'NO. 0099｜特別會員｜｜',
    address: '門上沒有招牌，敲三下。',
    back: '',
    note: '',
    emblem: 'moth',
    paper: '#17151c',
    ink: '#e9dfc4',
    accent: '#c9a24a',
    wear: 4,
  },
  victorian: {
    org: 'The Ravenmoor Society',
    slogan: '',
    people: 'Dr. Eleanor Whitlock｜Geologist & Explorer｜｜\nMr. Arthur Pell｜President｜｜',
    address: '12 Harbor Street, Ravenmoor',
    back: '',
    note: 'Tonight. Come alone.\n　　　— E.W.',
    emblem: null,
    paper: '#fbf5e4',
    ink: '#2b231c',
    accent: '#6b5230',
    wear: 24,
  },
};
export const MAX_PEOPLE = 20;
export const initialDoc = (): CardDoc => ({ look: 'modern', seed: 1, who: 1, ...PRESET.modern });
export function normalize(raw: unknown): CardDoc {
  const d = asRecord(raw);
  const look = asOneOf(d.look, LOOKS, 'modern');
  const f = PRESET[look];
  return {
    look,
    org: asText(d.org, f.org, 40),
    slogan: asText(d.slogan, f.slogan, 50),
    people: asText(d.people, f.people, 1600),
    address: asText(d.address, f.address, 80),
    who: asInt(d.who, 1, 1, MAX_PEOPLE),
    back: asText(d.back, f.back, 80),
    note: asText(d.note, f.note, 120),
    emblem: d.emblem === null ? null : asOneOf(d.emblem, EMBLEM_IDS, f.emblem ?? 'star5'),
    paper: asHex(d.paper, f.paper),
    ink: asHex(d.ink, f.ink),
    accent: asHex(d.accent, f.accent),
    wear: asInt(d.wear, f.wear, 0, 100),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<CardDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
