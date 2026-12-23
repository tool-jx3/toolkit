/** 介面文字與範例 */
import { type Character, type Method, newCharacter, newWeapon, type SheetKind } from './model';
import type { Note } from './plan';

export const SHEET_LABEL: Record<SheetKind, string> = {
  chinese: 'CoC 7 版（繁體中文）',
  english: 'CoC 7 版（英文）',
  other: '其他角色卡',
};
export const SHEET_HINT: Record<SheetKind, string> = {
  chinese: 'Roll20 建立遊戲時選「Call of Cthulhu 7th Edition (Chinese Traditional)」的那一種。',
  english: 'Roll20 建立遊戲時選「Call of Cthulhu 7th Edition」的那一種。',
  other: '試算表的標題直接寫角色卡的屬性名稱（例：hp、strength），照原樣寫進去。',
};
export const METHOD_LABEL: Record<Method, string> = {
  json: '貼進角色卡',
  mod: '本站的指令碼',
  setattr: 'ChatSetAttr',
};
export const METHOD_NOTE: Record<Method, string> = {
  json: '免費帳號就能用，一次一個角色。',
  mod: '要 Pro 帳號開的遊戲。整批貼一次，角色自動建好，不用先放棋子。',
  setattr: '要 Pro 帳號開的遊戲。用 Roll20 內建清單裡的指令碼，角色要自己先建好。',
};
export const STEPS: Record<Method, readonly string[]> = {
  json: [
    '在 Roll20 的日誌（Journal）新增一個角色，打開角色卡。',
    '切到角色卡的「設定」那一頁，拉到最下面的「JSON快速匯入功能」。',
    '在下面按那個角色的「複製」，貼進那一欄，再點一下欄外。欄裡變成 Done 就好了。',
  ],
  mod: [
    '第一次用：按「複製指令碼」，到遊戲首頁的 Settings → Mod (API) Scripts → New Script 貼上，按 Save Script。',
    '進遊戲，把「複製全部」的內容貼進聊天欄送出。',
    '每個角色做好時，聊天欄會悄悄告訴你「已建立」或「已更新」。',
  ],
  setattr: [
    '第一次用：到遊戲首頁的 Settings → Mod (API) Scripts，從清單裡找 ChatSetAttr，按 Add Script。',
    '在日誌新增同名的角色（或放好連結角色的棋子並選取）。',
    '按那個角色的「複製」，貼進聊天欄送出。',
  ],
};

const NOTE_TEXT: Record<Note['code'], string> = {
  'bad-skill': '技能看不懂（要寫「名稱 數值」）',
  'skill-twice': '同一格寫了兩次，只用前面的',
  'skill-full': '自訂技能只有 6 格，放不下',
  'skill-other': '這種角色卡不知道技能要寫哪裡，沒有寫',
  'weapon-full': '武器的格子不夠，放不下',
  'weapon-skill': '武器的選單沒有這個技能，要自己選',
  'not-number': '不是數字，沒有寫',
  'json-skips': '這個方法寫不進去（角色卡會自己算，或要手動填）',
  'bad-extra': '其他屬性看不懂（要寫「屬性名稱=值」）',
  'no-memo': '這個方法沒有地方放，沒有寫',
};
/** 同一種提醒合成一行 */
export function noteLines(notes: readonly Note[]): string[] {
  const by = new Map<Note['code'], string[]>();
  for (const n of notes) by.set(n.code, [...(by.get(n.code) ?? []), n.text]);
  return [...by].map(([code, texts]) => `${NOTE_TEXT[code]}：${texts.join('、')}`);
}

export const nameOf = (c: Character): string => c.fields.name?.trim() || '沒有名字';

export const USAGE = [
  '從試算表複製一塊貼到「讀入」：一列一個角色，或一欄一個角色都可以，第一列（欄）是標題。不知道標題怎麼寫時，按「複製空白表格」貼到試算表裡填。',
  'CCFOLIA 的角色也能貼：在本站的 CoC 工具或角色卡網站按「輸出到 CCFOLIA」，貼到同一格，一次可以貼好幾個。',
  '在右邊選角色卡與方法，照步驟貼到 Roll20。「會寫進去的內容」列出每個值寫到哪個屬性。',
  'HP、MP、SAN 沒填時照能力值算；移動力、傷害加值、體格沒填時由角色卡自己算。',
  '繁體中文角色卡的「JSON快速匯入功能」會把整張卡換掉，沒填的格子變回預設值。其他兩個方法只改有填的格子；自訂技能與武器從第一格開始寫。',
  'Roll20 規定要由 Pro 帳號開的遊戲才能用 Mod（API）指令碼，玩家用免費帳號沒關係。',
];

/** 示範：三個自己編的 NPC */
export const samples = (): Character[] => [
  newCharacter({
    fields: {
      name: '沈雨青',
      occupation: '報社記者',
      age: '29',
      sex: '女',
      str: '45',
      con: '55',
      siz: '50',
      dex: '65',
      app: '60',
      int: '75',
      pow: '60',
      edu: '70',
      luck: '55',
      traits: '好奇心比膽子大。',
      memo: '知道倉庫的事，但要先贏得她的信任。',
    },
    skills: '偵查 60\n圖書館使用 65\n話術 55\n心理學 45\n閃避 32\n攝影 50',
  }),
  newCharacter({
    fields: {
      name: '羅巡佐',
      occupation: '警察',
      age: '41',
      sex: '男',
      str: '70',
      con: '65',
      siz: '75',
      dex: '50',
      app: '45',
      int: '55',
      pow: '50',
      edu: '55',
      luck: '40',
    },
    skills: '鬥毆 60\n手槍 55\n聆聽 45\n恐嚇 50\n汽車駕駛 45',
    weapons: [
      newWeapon({ name: '警棍', skill: '鬥毆', damage: '1D6+DB', attacks: '1' }),
      newWeapon({
        name: '.38 左輪手槍',
        skill: '手槍',
        damage: '1D10',
        range: '15',
        attacks: '1',
        ammo: '6',
        malf: '100',
      }),
    ],
  }),
  newCharacter({
    fields: {
      name: '碼頭的狂信者',
      str: '60',
      con: '60',
      siz: '65',
      dex: '55',
      app: '35',
      int: '45',
      pow: '65',
      edu: '30',
    },
    skills: '鬥毆 50\n潛行 40\n克蘇魯神話 10',
    weapons: [newWeapon({ name: '彎刀', skill: '鬥毆', damage: '1D4+2+DB' })],
  }),
];
