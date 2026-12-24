/** 系統清單：BCDice 的 336 個，加上常用系統的中文名字與按一下就能擲的指令 */
import list from 'bcdice/lib/bcdice/game_system_list.json';

export interface System {
  id: string;
  /** 顯示的名字（有中文名字就用中文） */
  name: string;
  /** BCDice 裡的名字 */
  native: string;
  locale: string;
}
/** 中文名字（只列有把握的；搜尋時和原名一起比對） */
const ZH: Readonly<Record<string, string>> = {
  DiceBot: '不分系統',
  'Cthulhu:ChineseTraditional': '克蘇魯神話 第六版',
  'Cthulhu7th:ChineseTraditional': '克蘇魯神話 第七版',
  Cthulhu: '克蘇魯神話 第六版（日文）',
  Cthulhu7th: '克蘇魯神話 第七版（日文）',
  PulpCthulhu: '通俗克蘇魯',
  TrailOfCthulhu: '克蘇魯的蹤跡',
  CthulhuTech: '克蘇魯科技',
  Emoklore: '共鳴怪談 Emoklore',
  DungeonsAndDragons: '龍與地下城',
  DungeonsAndDragons5: '龍與地下城 第五版',
  Pathfinder: '開拓者',
  'SwordWorld2.5': '劍世界 2.5',
  'SwordWorld2.0': '劍世界 2.0',
  SwordWorld: '劍世界',
  'SwordWorld2.5:SimplifiedChinese': '劍世界 2.5（簡體）',
  'SwordWorld2.0:SimplifiedChinese': '劍世界 2.0（簡體）',
  'SwordWorld:SimplifiedChinese': '劍世界（簡體）',
  ShinobiGami: '忍神',
  Insane: '狂氣 inSANe',
  MagicaLogia: '魔導書大戰',
  'MagicaLogia:SimplifiedChinese': '魔導書大戰（簡體）',
  DoubleCross: '雙重十字',
  Kamigakari: '神我狩',
  StellarKnights: '銀劍的群星騎士',
  Nechronica: '永遠的後日談 Nechronica',
  BeginningIdol: '起始偶像',
  BeginningIdol2022: '起始偶像（2022 年改訂版）',
  FutariSousa: '雙人搜查',
  BloodMoon: '血月',
  BloodCrusade: '鮮血十字軍',
  HuntersMoon: '獵人之月',
  MeikyuKingdom: '迷宮王國',
  MeikyuKingdomBasic: '迷宮王國 基本規則書',
  MonotoneMuseum: '單色美術館',
  Arianrhod: '阿里安羅德',
  GranCrest: '皇帝聖印戰記',
  LogHorizon: '記錄的地平線',
  GoblinSlayer: '哥布林殺手',
  DarkSouls: '黑暗靈魂',
  KanColle: '艦隊收藏',
  ArknightsFan: '明日方舟（同人）',
  FinalFantasyXIV: '太空戰士 XIV',
  'FinalFantasyXIV:English': '太空戰士 XIV（英文）',
  EtrianOdysseySRS: '世界樹的迷宮',
  NinjaSlayer: '忍者殺手',
  NinjaSlayer2: '忍者殺手 第二版',
  ShinMegamiTenseiKakuseihen: '真・女神轉生 覺醒篇',
  PersonaO: '女神異聞錄（同人）',
  HatsuneMiku: '初音未來',
  FullMetalPanic: '驚爆危機',
  GundamSentinel: '鋼彈前哨戰',
  NervWhitePaper: '新世紀福音戰士 NERV 白書',
  RecordOfLodossWar: '羅德斯島戰記',
  TheOneRing2nd: '魔戒 第二版',
  MarvelHeroicRoleplaying: '漫威英雄',
  JamesBond: '詹姆士・龐德 007',
  Paranoia: '偏執狂',
  ParanoiaRebooted: '偏執狂 重啟版',
  ParanoiaPerfect: '偏執狂 完全版',
  GURPS: '泛用無界角色扮演系統',
  WorldOfDarkness: '黑暗世界',
  ChroniclesOfDarkness2e: '黑暗編年史 第二版',
  VampireTheMasquerade5th: '吸血鬼：避世之夜 第五版',
  WerewolfTheApocalypse5th: '狼人：末日怒吼 第五版',
  HunterTheReckoning5th: '獵人：審判之日 第五版',
  ShadowRun: '暗影狂奔',
  ShadowRun4: '暗影狂奔 第四版',
  ShadowRun5: '暗影狂奔 第五版',
  CyberpunkRed: '電馭叛客 RED',
  Warhammer: '戰鎚',
  Warhammer4: '戰鎚 第四版',
  Fiasco: '慘劇 Fiasco',
  RuneQuest: '符文任務',
  FateCoreSystem: '命運核心',
  YearZeroEngine: '零年引擎',
  BattleTech: '暴戰機甲兵',
  NightWizard: '夜巫師 第二版',
  NightWizard3rd: '夜巫師 第三版',
  OneWayHeroics: '單程勇者',
  Amadeus: '阿瑪迪斯',
  KizunaBullet: '羈絆子彈',
};
export const LOCALE_LABEL: Readonly<Record<string, string>> = {
  ja_jp: '日文',
  ko_kr: '韓文',
  zh_hans: '簡體中文',
  zh_hant: '繁體中文',
  en_us: '英文',
};
/** 代號結尾寫了語言的以代號為準（清單裡有幾個標成日文） */
const SUFFIX: Readonly<Record<string, string>> = {
  ChineseTraditional: 'zh_hant',
  SimplifiedChinese: 'zh_hans',
  Korean: 'ko_kr',
  English: 'en_us',
};
const localeOf = (s: { id: string; locale: string }) =>
  SUFFIX[s.id.split(':')[1] ?? ''] ?? s.locale;
export const SYSTEMS: readonly System[] = [...list.gameSystems]
  .sort((a, b) => (a.sortKey < b.sortKey ? -1 : a.sortKey > b.sortKey ? 1 : 0))
  .map((s) => ({ id: s.id, name: ZH[s.id] ?? s.name, native: s.name, locale: localeOf(s) }));
const BY_ID = new Map(SYSTEMS.map((s) => [s.id, s]));
export const systemOf = (id: string): System => BY_ID.get(id) ?? BY_ID.get('DiceBot')!;
export const isSystem = (id: unknown): id is string => typeof id === 'string' && BY_ID.has(id);

const plain = (t: string) =>
  t
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s・:：_\-.]/g, '');
const KEYS = new Map(
  SYSTEMS.map((s) => [
    s.id,
    plain(`${s.name}|${s.native}|${s.id}|${LOCALE_LABEL[s.locale] ?? ''}`),
  ]),
);
/** 俗稱 */
const NICK: Readonly<Record<string, string>> = {
  coc: '克蘇魯神話',
  coc6: '克蘇魯神話第六版',
  coc7: '克蘇魯神話第七版',
  克蘇魯的呼喚: '克蘇魯神話',
  dnd: '龍與地下城',
  dnd5e: '龍與地下城第五版',
  '5e': '龍與地下城第五版',
  dx3: '雙重十字',
  sw25: '劍世界25',
  sw20: '劍世界20',
  pf: '開拓者',
  ff14: '太空戰士xiv',
  eva: '新世紀',
  エヴァ: '新世紀',
};
/** 找系統：中文名、原名、代號、俗稱都可以；中文與開頭符合的排前面 */
export function findSystems(query: string): System[] {
  const q = plain(query);
  if (!q) return [...SYSTEMS];
  const words = [...new Set([q, NICK[q]].filter((x): x is string => !!x))];
  const hit = SYSTEMS.filter((s) => words.some((w) => KEYS.get(s.id)!.includes(w)));
  const rank = (s: System) =>
    (words.some((w) => plain(s.name).startsWith(w)) ? 0 : 2) +
    (s.locale === 'zh_hant' ? 0 : s.locale === 'ko_kr' ? 2 : 1);
  return hit
    .map((s, i) => [s, rank(s), i] as const)
    .sort((a, b) => a[1] - b[1] || a[2] - b[2])
    .map(([s]) => s);
}

export type Quick = readonly [command: string, label: string];
/** 每個系統都能用的寫法 */
export const COMMON: readonly Quick[] = [
  ['1D100<=50', '百分骰，50 以下成功'],
  ['2D6+3>=9', '兩顆六面骰加 3，9 以上成功'],
  ['1D20+5', '二十面骰加 5'],
  ['D66', '兩顆六面骰排成兩位數'],
  ['5B6>=4', '五顆骰子，數有幾顆 4 以上'],
  ['4D6KH3', '四顆取最大的三顆'],
  ['2D20KL1', '兩顆取最小的'],
  ['CHOICE[去,不去,改天]', '從裡面抽一個'],
  ['C(12*3+4)', '只算數學'],
  ['S1D6', '祕密擲骰'],
  ['x3 2D6', '擲三次'],
];
const COC7: readonly Quick[] = [
  ['CC<=50', '技能 50'],
  ['CC1<=50', '技能 50，一顆獎勵骰'],
  ['CC-1<=50', '技能 50，一顆懲罰骰'],
  ['CC<=50h', '技能 50，要困難成功'],
  ['CBR(60,40)', '兩個技能一起過'],
  ['CCRT', '即時型瘋狂'],
  ['CCSU', '總結型瘋狂'],
  ['1D3', '理智損失'],
];
const COC6: readonly Quick[] = [
  ['CCB<=50', '技能 50（1～5 大成功）'],
  ['CC<=50', '技能 50（1 大成功）'],
  ['RESB(12-10)', '對抗表，12 對 10'],
  ['CBRB(60,40)', '兩個技能一起過'],
  ['1D6+1D4', '傷害'],
];
const SW: readonly Quick[] = [
  ['2D6+7>=12', '行為判定，目標 12'],
  ['K20+8@10', '威力 20 加 8，爆擊值 10'],
  ['K30+10@9$+1', '威力 30，第一次骰面加 1'],
  ['GR', '成長'],
  ['FT', '防禦大失敗表'],
];
/** 常用系統的指令（單元測試會逐個擲過，確認看得懂） */
export const QUICK: Readonly<Record<string, readonly Quick[]>> = {
  'Cthulhu7th:ChineseTraditional': COC7,
  Cthulhu7th: [
    ...COC7.filter(([c]) => c !== 'CCRT' && c !== 'CCSU'),
    ['BMR', '即時型瘋狂'],
    ['BMS', '總結型瘋狂'],
  ],
  'Cthulhu:ChineseTraditional': COC6,
  Cthulhu: COC6,
  Emoklore: [
    ['1DM<=6', '技能等級 1，判定值 6'],
    ['2DM<=6', '技能等級 2，判定值 6'],
    ['3DM<=7', '技能等級 3，判定值 7'],
    ['1D6', '共鳴、傷害'],
  ],
  DungeonsAndDragons5: [
    ['AT+5>=15', '攻擊，命中加 5，對方 AC 15'],
    ['ATA+5>=15', '攻擊，優勢'],
    ['ATD+5>=15', '攻擊，劣勢'],
    ['AR+3>=12', '能力檢定，加 3，難度 12'],
    ['1D8+3', '長劍的傷害'],
    ['8D6', '火球術'],
    ['4D6KH3', '擲屬性'],
  ],
  'SwordWorld2.5': SW,
  'SwordWorld2.0': SW,
  ShinobiGami: [
    ['SG>=5', '行為判定，目標 5'],
    ['ET', '感情表'],
    ['ST', '場景表'],
    ['FT', '大失敗表'],
    ['WT', '變調表'],
    ['RTT', '隨機特技'],
  ],
  Insane: [
    ['2D6>=5', '判定，目標 5'],
    ['ST', '場景表'],
    ['HJST', '現代日本的場景表'],
    ['FT', '感情表'],
    ['RTT', '隨機特技'],
  ],
  MagicaLogia: [
    ['2D6>=5', '判定，目標 5'],
    ['WT', '變調表'],
    ['FT', '大失敗表'],
    ['ST', '場景表'],
    ['RTT', '隨機特技'],
  ],
  DoubleCross: [
    ['5DX10+3', '五顆骰，臨界值 10，加 3'],
    ['8DX7', '八顆骰，臨界值 7'],
    ['ET', '感情表'],
    ['2D10', '侵蝕率、傷害'],
  ],
  Nechronica: [
    ['1NC', '行動判定'],
    ['2NC+1', '兩顆，加 1'],
    ['1NA', '攻擊判定'],
  ],
  StellarKnights: [
    ['4SK3', '四顆，對方防禦 3'],
    ['TT', '主題表'],
    ['STA', '場景表：時間'],
  ],
  Kamigakari: [
    ['2D6+5>=12', '判定，目標 12'],
    ['4D6', '靈力'],
  ],
  DiceBot: COMMON,
};
/** 結果裡常見的日文 → 中文（長的在前面） */
const WORDS: readonly [string, string][] = [
  ['決定的成功/スペシャル', '大成功／特殊成功'],
  ['決定的成功', '大成功'],
  ['致命的失敗', '大失敗'],
  ['自動的成功', '自動成功'],
  ['自動的失敗', '自動失敗'],
  ['イクストリーム成功', '極限成功'],
  ['エクストリーム成功', '極限成功'],
  ['レギュラー成功', '一般成功'],
  ['ハード成功', '困難成功'],
  ['ボーナス・ペナルティダイス', '獎勵・懲罰骰'],
  ['ファンブル', '大失敗'],
  ['クリティカル', '大成功'],
  ['スペシャル', '特殊成功'],
  ['カタストロフ', '災難'],
  ['ミラクル', '奇蹟'],
  ['トリプル', '三重成功'],
  ['ダブル', '雙重成功'],
  ['シーン表', '場景表'],
  ['ダメージ', '傷害'],
  ['達成値', '達成值'],
  ['成功数', '成功數'],
  ['回転', '回轉'],
  ['エラー', '錯誤'],
];
export const toChinese = (text: string): string =>
  WORDS.reduce((t, [a, b]) => t.replaceAll(a, b), text);
