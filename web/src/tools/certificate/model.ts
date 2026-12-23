import { withPolish } from '@/core/polish';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';

export const TOOL_ID = 'certificate';
export const STYLES = ['award', 'diploma', 'western', 'contract', 'demon'] as const;
export type Style = (typeof STYLES)[number];
export interface CertDoc {
  style: Style;
  title: string;
  /** 編號 */
  number: string;
  /** 給誰 */
  to: string;
  body: string;
  /** 發的單位、立約的地方 */
  issuer: string;
  date: string;
  /** 一行一位：職稱｜姓名 */
  signs: string;
  /** 印章的字；空的不蓋 */
  seal: string;
  emblem: EmblemId | null;
  paper: string;
  ink: string;
  /** 花邊、印章的顏色 */
  accent: string;
  /** 按指印（契約）或手印（惡魔的契約） */
  print: boolean;
  folds: boolean;
  wear: number;
  seed: number;
}
type Preset = Omit<CertDoc, 'style' | 'seed'>;
export const PRESET: Record<Style, Preset> = {
  award: {
    title: '獎狀',
    number: '北谷鎮獎字第 0909 號',
    to: '林志明',
    body: '參加本校五十八年度夜間越野賽跑\n榮獲第一名\n特頒獎狀 以資鼓勵',
    issuer: '北谷國民小學',
    date: '中華民國五十八年十月九日',
    signs: '校長｜陳文德',
    seal: '北谷國民小學關防',
    emblem: 'wheat',
    paper: '#fbf3dc',
    ink: '#241c12',
    accent: '#b3272d',
    print: false,
    folds: false,
    wear: 12,
  },
  diploma: {
    title: '畢業證書',
    number: '灰塔院證字第三一七號',
    to: '學生 夏目澄',
    body: '於本院神祕學系修業期滿\n成績及格 准予畢業\n並授予導師資格 此證',
    issuer: '灰塔高等學院',
    date: '大正十二年三月二十日',
    signs: '院長｜九條宗一郎',
    seal: '灰塔高等學院之印',
    emblem: 'tower',
    paper: '#f6efdc',
    ink: '#1f1a14',
    accent: '#a8262c',
    print: false,
    folds: false,
    wear: 28,
  },
  western: {
    title: 'Certificate of Expedition',
    number: 'No. 1928-047',
    to: 'Dr. Eleanor Whitlock',
    body: 'in recognition of courage and endurance shown\nduring the Antarctic Survey of 1927–1928,\nfrom which she alone returned.',
    issuer: 'The Ravenmoor Geographical Society',
    date: 'October 9, 1928',
    signs: 'President｜Arthur Pell\nSecretary｜M. Crane',
    seal: 'RAVENMOOR',
    emblem: 'star8',
    paper: '#fdf8ea',
    ink: '#1d2436',
    accent: '#8a6a22',
    print: false,
    folds: false,
    wear: 15,
  },
  contract: {
    title: '立契約書',
    number: '',
    to: '林阿水（以下稱甲方）',
    body: '茲因甲方欠款無力償還，願將北谷坡地老屋一棟連同屋內一切物品，讓與乙方，雙方議定條件如下：\n一、交屋以前，甲方不得打開地下室的門。\n二、交屋以後，屋內若有聲響，概與甲方無關。\n三、本約自按印之日起生效，永不得反悔。',
    issuer: '北谷鎮公所見證',
    date: '民國三十八年七月十五日',
    signs: '甲方｜林阿水\n乙方｜黃金發\n見證人｜陳文德',
    seal: '黃金發印',
    emblem: null,
    paper: '#ead7ab',
    ink: '#241a10',
    accent: '#a82a22',
    print: true,
    folds: true,
    wear: 62,
  },
  demon: {
    title: '靈魂讓渡契約',
    number: '第六百六十六條',
    to: '夏目澄',
    body: '簽下此名者，將於七年之間得到所求的一切：\n其一，凡開口所求，必得應允。\n其二，凡所愛之人，不得知曉此約。\n其三，期滿之夜，我將親自前來收取。\n違背任何一條，此約立即到期。',
    issuer: '見證者：沒有名字的那一位',
    date: '月蝕之夜',
    signs: '立約人｜夏目澄',
    seal: '',
    emblem: 'skull',
    paper: '#c9a878',
    ink: '#2a130b',
    accent: '#8e1414',
    print: true,
    folds: false,
    wear: 78,
  },
};
export const initialDoc = (): CertDoc => ({ style: 'award', seed: 1, ...PRESET.award });
export function normalize(raw: unknown): CertDoc {
  const d = asRecord(raw);
  const style = asOneOf(d.style, STYLES, 'award');
  const f = PRESET[style];
  return {
    style,
    title: asText(d.title, f.title, 40),
    number: asText(d.number, f.number, 40),
    to: asText(d.to, f.to, 40),
    body: asText(d.body, f.body, 600),
    issuer: asText(d.issuer, f.issuer, 50),
    date: asText(d.date, f.date, 40),
    signs: asText(d.signs, f.signs, 160),
    seal: asText(d.seal, f.seal, 16),
    emblem: d.emblem === null ? null : asOneOf(d.emblem, EMBLEM_IDS, f.emblem ?? 'star5'),
    paper: asHex(d.paper, f.paper),
    ink: asHex(d.ink, f.ink),
    accent: asHex(d.accent, f.accent),
    print: asBool(d.print, f.print),
    folds: asBool(d.folds, f.folds),
    wear: asInt(d.wear, f.wear, 0, 100),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<CertDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
