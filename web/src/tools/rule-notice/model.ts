import { withPolish } from '@/core/polish';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'rule-notice';
export const LOOKS = ['office', 'hotel', 'school', 'note', 'board'] as const;
export type Look = (typeof LOOKS)[number];
export const NUMBERS = ['dot', 'han', 'article', 'none'] as const;
export type Numbering = (typeof NUMBERS)[number];
export interface NoticeDoc {
  look: Look;
  title: string;
  intro: string;
  /** 一行一條；行首 - 劃掉、+ 是別人用筆加的；[[塗黑]]、((紅字))；空一行會跳一個號碼 */
  rules: string;
  outro: string;
  issuer: string;
  date: string;
  /** 最後用筆寫在下面的字；空的沒有 */
  scrawl: string;
  numbering: Numbering;
  seal: boolean;
  print: boolean;
  paper: string;
  ink: string;
  accent: string;
  wear: number;
  seed: number;
}
type Preset = Omit<NoticeDoc, 'look' | 'seed'>;
export const PRESET: Record<Look, Preset> = {
  office: {
    title: '夜班保全須知',
    intro: '歡迎加入灰塔大樓夜間保全。為了您的安全，請務必遵守以下規定：',
    rules: [
      '值班時間為晚上十點到早上六點，請準時交班。',
      '每兩小時巡邏一次。巡邏時請隨手關上看到的每一扇門。',
      '本大樓只有九層。如果電梯停在十樓，請不要走出去，也不要[[回應叫你名字的人]]。',
      '監視器第七台故障，畫面裡的人不用理會。',
      '',
      '凌晨三點如果有清潔人員向您打招呼，請點頭，不要說話。本大樓沒有夜間清潔人員。',
      '-遇到緊急狀況，請撥打分機 404。',
      '((不要))相信穿制服、但沒有別名牌的同事。',
      '+如果你讀到這一條，看看自己的名牌還在不在。',
    ].join('\n'),
    outro: '違反規定造成的後果，本公司概不負責。',
    issuer: '灰塔物業管理部',
    date: '民國 98 年 10 月 1 日修訂',
    scrawl: '第五條呢？',
    numbering: 'dot',
    seal: true,
    print: false,
    paper: '#fbfaf4',
    ink: '#23262c',
    accent: '#b0302a',
    wear: 30,
  },
  hotel: {
    title: '住宿須知',
    intro: '親愛的旅客您好，為了讓您有一個平靜的夜晚，請留意以下事項。',
    rules: [
      '早餐時間為七點到九點，請憑房卡入場。',
      '本旅館沒有四樓。如果您的房卡寫著 404，請到櫃檯更換。',
      '晚上十一點以後，請不要應門。客房服務不會敲[[三]]下。',
      '浴室的鏡子請保持用毛巾蓋著。',
      '如果房間裡的電話響了，請讓它響完。',
      '離開時請數一數同行的人數，((多出來的))請留在房間裡。',
      '+櫃檯的那個人不是員工',
    ].join('\n'),
    outro: '祝您一夜好眠。',
    issuer: '渡鴉旅館　敬上',
    date: '',
    scrawl: '',
    numbering: 'none',
    seal: false,
    print: false,
    paper: '#f4ead6',
    ink: '#3a2c20',
    accent: '#8a6a2c',
    wear: 24,
  },
  school: {
    title: '宿舍生活公約',
    intro: '為維護住宿品質，全體住宿生應遵守下列規定：',
    rules: [
      '晚上十點準時熄燈，熄燈後不得離開寢室。',
      '每間寢室住四人。點名時如果有五個人答「有」，請舍監重新點名。',
      '不得進入三樓東側的廁所。',
      '聽到走廊有拍皮球的聲音時，不要[[數它拍了幾下]]。',
      '-有問題可以找舍監。',
      '-有問題可以找樓長。',
      '畢業以前，不可以忘記室友的名字。',
      '+我的室友叫什麼名字',
    ].join('\n'),
    outro: '違者依校規處分。',
    issuer: '北谷高中學務處',
    date: '五十八學年度',
    scrawl: '',
    numbering: 'article',
    seal: true,
    print: false,
    paper: '#f3e9c9',
    ink: '#26221c',
    accent: '#a8332c',
    wear: 52,
  },
  note: {
    title: '給下一個住進來的人',
    intro: '我不知道你是誰，但是我希望你能活得比我久。',
    rules: [
      '天黑以前把窗簾全部拉上。',
      '冰箱裡的東西可以吃，((紅色蓋子的不行))。',
      '牆壁裡的聲音是水管。告訴自己那是水管。',
      '每天早上看一下門上的刻痕，多一條就要搬走。',
      '-不要相信房東。',
      '房東人很好，可以相信他。',
      '[[不要相信第六條]]',
    ].join('\n'),
    outro: '對不起。',
    issuer: '',
    date: '10 月 9 日',
    scrawl: '來不及了',
    numbering: 'dot',
    seal: false,
    print: true,
    paper: '#f1e6c8',
    ink: '#27304a',
    accent: '#9c1f1a',
    wear: 66,
  },
  board: {
    title: '遊客注意事項',
    intro: '北谷森林遊樂區歡迎您。',
    rules: [
      '請沿著步道行走，步道的欄杆是白色的。',
      '如果欄杆變成紅色的，請閉上眼睛往回走一百步。',
      '本園區沒有飼養任何動物，請勿餵食。',
      '下午四點以後，請不要理會廣播。',
      '看到第二個入口時，請不要進去。您只有[[經過一個入口]]。',
      '迷路時請待在原地，會有人去找您。((不要跟他走。))',
    ].join('\n'),
    outro: '服務專線：07-0417-0099',
    issuer: '北谷森林遊樂區管理處',
    date: '',
    scrawl: '',
    numbering: 'han',
    seal: false,
    print: false,
    paper: '#24513c',
    ink: '#f4f1e4',
    accent: '#f0b429',
    wear: 38,
  },
};
export const MAX_RULES = 30;
export const initialDoc = (): NoticeDoc => ({ look: 'office', seed: 1, ...PRESET.office });
export function normalize(raw: unknown): NoticeDoc {
  const d = asRecord(raw);
  const look = asOneOf(d.look, LOOKS, 'office');
  const f = PRESET[look];
  return {
    look,
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 200),
    rules: asText(d.rules, f.rules, 3000),
    outro: asText(d.outro, f.outro, 200),
    issuer: asText(d.issuer, f.issuer, 40),
    date: asText(d.date, f.date, 40),
    scrawl: asText(d.scrawl, f.scrawl, 40),
    numbering: asOneOf(d.numbering, NUMBERS, f.numbering),
    seal: asBool(d.seal, f.seal),
    print: asBool(d.print, f.print),
    paper: asHex(d.paper, f.paper),
    ink: asHex(d.ink, f.ink),
    accent: asHex(d.accent, f.accent),
    wear: asInt(d.wear, f.wear, 0, 100),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<NoticeDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
