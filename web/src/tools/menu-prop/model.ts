import { withPolish } from '@/core/polish';
import { asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';

export const TOOL_ID = 'menu-prop';
export const LOOKS = ['tavern', 'bistro', 'cafe', 'kissa', 'strips', 'shop'] as const;
export type Look = (typeof LOOKS)[number];
/** 店名的寫法：照樣子的字型、平頭粗線、粗線中間挖一條細線（`@/core/lettering`） */
export const LETTERINGS = ['font', 'bold', 'inline'] as const;
export type LetteringStyle = (typeof LETTERINGS)[number];
export interface MenuDoc {
  look: Look;
  title: string;
  sub: string;
  /** 「# 分類」一行；品項「名字｜價錢｜說明」；行首 * 推薦、- 賣完 */
  items: string;
  /** 價錢前後的字（G、元、¥…）；寫 @ 代表數字的位置 */
  money: string;
  footer: string;
  /** 用筆寫在旁邊的字 */
  note: string;
  emblem: EmblemId | null;
  lettering: LetteringStyle;
  columns: number;
  paper: string;
  ink: string;
  accent: string;
  wear: number;
  seed: number;
}
type Preset = Omit<MenuDoc, 'look' | 'seed'>;
export const PRESET: Record<Look, Preset> = {
  tavern: {
    title: '斷角鹿酒館',
    sub: '熱食、好酒、乾淨的床',
    items: [
      '# 吃的',
      '*燉野豬肉｜8｜附黑麵包，湯可以再添一次',
      '烤整隻松雞｜12｜',
      '今日的湯｜3｜不要問裡面有什麼',
      '起司與醃洋蔥｜4｜',
      '-龍尾排｜80｜等獵人回來',
      '# 喝的',
      '麥酒｜2｜',
      '*蜂蜜酒｜5｜老闆娘自己釀的',
      '矮人烈酒｜9｜喝完站得起來就不用錢',
      '熱羊奶｜1｜',
      '# 住宿',
      '大通鋪｜3｜',
      '單人房｜10｜含一桶熱水',
      '馬廄｜1｜一匹一晚',
    ].join('\n'),
    money: '@ 銀',
    footer: '武器請掛在門口。打破東西照價賠償。',
    note: '三樓不出租！',
    emblem: 'stag',
    lettering: 'font',
    columns: 2,
    paper: '#e3c78f',
    ink: '#2f1c0e',
    accent: '#8b2a1a',
    wear: 58,
  },
  bistro: {
    title: 'La Corneille',
    sub: '渡鴉餐廳　晚間套餐',
    items: [
      '# 前菜',
      '煙燻鱒魚佐蒔蘿｜420｜',
      '森林蘑菇濃湯｜280｜採自北谷，每日限量',
      '# 主菜',
      '*紅酒燉小羊膝｜980｜慢燉十二小時',
      '香煎鴨胸佐黑櫻桃｜860｜',
      '主廚的特製料理｜時價｜只提供給受邀的客人',
      '# 甜點與酒',
      '焦糖布丁｜220｜',
      '黑森林蛋糕｜260｜',
      '一九二八年份紅酒｜12,800｜最後一瓶',
    ].join('\n'),
    money: '$ @',
    footer: '另加一成服務費。請勿向其他桌的客人搭話。',
    note: '',
    emblem: 'raven',
    lettering: 'font',
    columns: 1,
    paper: '#fbf7ec',
    ink: '#24211c',
    accent: '#8a6a2c',
    wear: 6,
  },
  cafe: {
    title: '灰塔咖啡',
    sub: 'OPEN 08:00 – 20:00',
    items: [
      '# 咖啡',
      '黑咖啡｜60｜',
      '拿鐵｜90｜',
      '*海鹽焦糖拿鐵｜110｜',
      '# 茶與其他',
      '伯爵紅茶｜80｜',
      '熱可可｜95｜',
      '# 點心',
      '*蘋果派｜85｜下午三點出爐',
      '-司康｜65｜',
      '起司蛋糕｜95｜',
    ].join('\n'),
    money: '@',
    footer: '外帶自備杯子折 10 元',
    note: '靠窗的位子有人預約了',
    emblem: 'tower',
    lettering: 'font',
    columns: 2,
    paper: '#2a322e',
    ink: '#f3efe2',
    accent: '#f0c05a',
    wear: 40,
  },
  kissa: {
    title: '純喫茶 夕凪',
    sub: '珈琲と軽食　朝八時より',
    items: [
      '# 飲料',
      '*招牌綜合咖啡｜120｜虹吸式，一杯一杯煮',
      '維也納咖啡｜150｜',
      '冰淇淋蘇打｜160｜綠色、藍色、紅色',
      '檸檬紅茶｜110｜',
      '# 輕食',
      '*拿坡里義大利麵｜220｜鐵板上桌',
      '蛋沙拉三明治｜140｜',
      '厚片奶油吐司｜90｜上午附水煮蛋',
      '# 甜點',
      '*焦糖布丁｜110｜每日二十份',
      '熱蛋糕｜150｜',
      '-水果百匯｜260｜',
    ].join('\n'),
    money: '@ 元',
    footer: '店內可以點播唱片，請告訴櫃台',
    note: '',
    emblem: 'rose',
    lettering: 'inline',
    columns: 2,
    paper: '#f4e8d0',
    ink: '#4a2a20',
    accent: '#b04a35',
    wear: 12,
  },
  strips: {
    title: '居酒屋 夜鳴',
    sub: '',
    items: [
      '*串燒拼盤｜280｜',
      '烤秋刀魚｜160｜',
      '關東煮｜120｜',
      '炸雞塊｜140｜',
      '玉子燒｜90｜',
      '-馬肉刺身｜320｜',
      '冷豆腐｜60｜',
      '茶泡飯｜80｜',
      '生啤酒｜120｜',
      '清酒 一合｜150｜',
      '人魚肉｜時價｜',
    ].join('\n'),
    money: '@元',
    footer: '',
    note: '',
    emblem: null,
    lettering: 'font',
    columns: 1,
    paper: '#f1e3bf',
    ink: '#1f1a14',
    accent: '#b3272d',
    wear: 30,
  },
  shop: {
    title: '冒險者補給站',
    sub: '概不賒帳・售出不退',
    items: [
      '# 裝備',
      '短劍｜10｜輕便',
      '長弓｜50｜箭另計',
      '鎖子甲｜75｜',
      '# 工具',
      '*麻繩 15 公尺｜1｜承重兩人',
      '火把（十支）｜1｜一支亮一小時',
      '撬棍｜2｜',
      '開鎖工具｜25｜不問用途',
      '# 藥品',
      '*治療藥水｜50｜',
      '解毒劑｜50｜',
      '-復活卷軸｜500｜補貨日未定',
      '# 食物',
      '乾糧（一日份）｜5｜可以放一年',
    ].join('\n'),
    money: '@ 金',
    footer: '收購舊裝備與怪物材料，價錢好談。',
    note: '賒帳的人：葛雷',
    emblem: 'hammer',
    lettering: 'font',
    columns: 2,
    paper: '#e9dcc0',
    ink: '#25211c',
    accent: '#2f5d6b',
    wear: 36,
  },
};
export const MAX_ITEMS = 60;
export const initialDoc = (): MenuDoc => ({ look: 'tavern', seed: 1, ...PRESET.tavern });
export function normalize(raw: unknown): MenuDoc {
  const d = asRecord(raw);
  const look = asOneOf(d.look, LOOKS, 'tavern');
  const f = PRESET[look];
  return {
    look,
    title: asText(d.title, f.title, 30),
    sub: asText(d.sub, f.sub, 50),
    items: asText(d.items, f.items, 4000),
    money: asText(d.money, f.money, 10),
    footer: asText(d.footer, f.footer, 80),
    note: asText(d.note, f.note, 40),
    emblem: d.emblem === null ? null : asOneOf(d.emblem, EMBLEM_IDS, f.emblem ?? 'star5'),
    lettering: asOneOf(d.lettering, LETTERINGS, f.lettering),
    columns: asInt(d.columns, f.columns, 1, 3),
    paper: asHex(d.paper, f.paper),
    ink: asHex(d.ink, f.ink),
    accent: asHex(d.accent, f.accent),
    wear: asInt(d.wear, f.wear, 0, 100),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<MenuDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
