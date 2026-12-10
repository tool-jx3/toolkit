/**
 * 整形聊天面板（2026-12-10，規格 F89～F96、D44～D53）的文字：對話框的介面文字（PF）與寫進聊天面板的文字（PALETTE_TEXT）。
 * 和對話框、paletteFormat.ts 一起在按下「整形聊天面板…」時才載入（D44），所以不放在 strings.ts。
 */

/**
 * 整形聊天面板（2026-12-10，規格 F89～F96、D44）寫進聊天面板的文字：段落標題、分類、工具產生的行的標籤。
 * 輸入是いあきゃら（日文）時預設用日文（技能名稱照原文，標題與標籤也是日文才不會一行兩種語言），本站的 6 版角色卡（繁中）時用繁中。
 * 日文的標籤照いあきゃら的寫法放在【】裡，繁中照本站聊天面板的寫法（指令後面空一格直接寫名稱）。
 */
export const PALETTE_TEXT = {
  zh: {
    titles: {
      fixed: '固定項目',
      changed: '變更過的技能',
      combat: '戰鬥',
      stats: '能力值',
      initial: '初始值的技能',
      damage: '通用傷害',
      other: '其他',
    },
    categories: {
      combat: '戰鬥技能',
      explore: '探索技能',
      action: '行動技能',
      social: '交涉技能',
      knowledge: '知識技能',
    },
    read: '已讀',
    indefinite: '重設不定的狂氣的起點',
    opposed: '對抗擲骰',
    opposedArgs: '自己-對方',
    martial: { ma: '武術', budo: '武道' },
    label: (t: string) => t,
    damage: (t: string) => `${t}（傷害）`,
  },
  ja: {
    titles: {
      fixed: '固定',
      changed: '変更した技能',
      combat: '戦闘',
      stats: '能力値',
      initial: '初期値の技能',
      damage: '共通ダメージ',
      other: 'その他',
    },
    categories: {
      combat: '戦闘技能',
      explore: '探索技能',
      action: '行動技能',
      social: '交渉技能',
      knowledge: '知識技能',
    },
    read: '既読',
    indefinite: '不定の基準を更新',
    opposed: '対抗ロール',
    opposedArgs: '自分-相手',
    martial: { ma: 'MA', budo: '武道' },
    label: (t: string) => `【${t}】`,
    damage: (t: string) => `【${t}ダメージ】`,
  },
} as const;

/** 對話框的介面文字 */
export const PF = {
  title: '整形聊天面板',
  lead: '把 CoC 6 版的全技能聊天面板依固定項目、變更過的技能、戰鬥、能力值、初始值的技能分段，整理成 CCFOLIA 用的聊天面板。不會改到角色卡。',
  source: '來源',
  sourcePaste: '貼上的聊天面板',
  sourceSheet: '目前的角色卡',
  sourceSheet7: '目前的角色卡是 7 版；整形只支援 6 版的聊天面板。',
  paste: '聊天面板',
  pasteHint:
    'いあきゃら匯出的 CoC 6 版全技能聊天面板、本站 6 版角色卡的聊天面板，或 CCFOLIA 的角色資料（JSON）。技能名稱照原文。',
  pastePlaceholder: 'CCB<=75 【目星】\nCCB<=60 【聞き耳】\n…',
  clear: '清除',
  badJson: '這段 JSON 不是 CCFOLIA 的角色資料。',
  options: '選項',
  pinCommon: '偵查、聆聽、圖書館使用（目星、聞き耳、図書館）放在固定項目',
  changedOnly: '只列變更過的技能',
  cap99: '技能值 100 以上寫成 99',
  read: '已讀（【既読】）',
  sanLoss: 'SAN 減少的指令（:SAN-）',
  sanGain: 'SAN 回復的指令（:SAN+）',
  indefinite: '不定的狂氣（:SAN.max={SAN}）',
  hpLoss: 'HP 減少的指令（:HP-）',
  hpGain: 'HP 回復的指令（:HP+）',
  opposed: '對抗擲骰（RESB）',
  optionsHint:
    '「只列變更過的技能」不輸出初始值的技能（閃避、拳擊照樣放在戰鬥）。「不定的狂氣」把 CCFOLIA 的 SAN 上限改成目前的值，當作這一天的起點（一天內失去五分之一以上就是不定的狂氣）。',
  lang: '標題與指令的文字',
  langAuto: (detected: string) => `跟著輸入（${detected}）`,
  langZh: '繁中',
  langJa: '日文',
  langHint:
    '段落標題、分類與工具加的行（不定的狂氣、對抗擲骰、MA 的組合、武器）的文字；技能名稱照原文。',
  resetOptions: '選項回到預設',
  martial: 'MA／武道',
  martialHint: '和拳擊、踢擊、頭槌、擒抱組合的檢定（CBRB）與骰子加倍的傷害（DB 不加倍）放在戰鬥。',
  martialModes: {
    auto: '自動（有マーシャルアーツ時）',
    none: '不用',
    ma: '武術（マーシャルアーツ）',
    budoStand: '武道（立技：拳、踢、頭槌）',
    budoGrapple: '武道（組技：擒抱）',
  } as Record<'auto' | 'none' | 'ma' | 'budoStand' | 'budoGrapple', string>,
  martialValue: '技能值',
  martialValueHint: '空白＝用聊天面板裡的マーシャルアーツ（武道）。',
  weapons: (n: number) => `武器（${n}）`,
  weaponsHint: '選使用的技能與傷害，戰鬥多一行檢定與一行傷害；用到的技能不再另外列出。',
  addWeapon: '新增武器',
  weaponName: '名稱',
  weaponNamePlaceholder: '空白＝技能的名稱',
  weaponSkill: '使用的技能',
  weaponSkillNone: '（不用技能，只寫傷害）',
  weaponDamage: '傷害',
  weaponDamagePlaceholder: '例：1D10',
  weaponDb: '加上 DB',
  weaponMalfunction: '故障',
  removeWeapon: (name: string) => `刪除武器「${name}」`,
  weaponLabel: (i: number) => `武器 ${i}`,
  titles: '段落標題',
  titlesHint: '清空＝不輸出這一段的標題。',
  resetTitles: '標題回到預設',
  sectionNames: {
    fixed: '固定項目',
    changed: '變更過的技能',
    combat: '戰鬥',
    stats: '能力值',
    initial: '初始值的技能',
    damage: '通用傷害',
    other: '其他',
  } as Record<'fixed' | 'changed' | 'combat' | 'stats' | 'initial' | 'damage' | 'other', string>,
  output: '整形後的聊天面板',
  copy: '複製聊天面板',
  copied: '已複製聊天面板',
  copiedHint: '在 CCFOLIA 角色的編輯畫面貼進聊天面板。',
  outputHint: '在 CCFOLIA 角色的編輯畫面，把聊天面板的內容換成這些。',
  outputPlaceholder: '貼上聊天面板後，整形的結果會出現在這裡。',
  copyJson: '複製 CCFOLIA 角色資料（換成整形後的聊天面板）',
  copyJsonDone: '已複製 CCFOLIA 角色資料',
  warnings: {
    noChecks: '讀不到檢定的行（例：CCB<=75 【目星】）。',
    edition7: '這看起來是 7 版的聊天面板；初始值照 6 版判斷，分段可能不對。',
    noBase: (names: string) =>
      `聊天面板裡沒有 DEX 或 EDU 的值，看不出這些技能的初始值，當作變更過的技能：${names}。`,
    unresolved: (names: string) =>
      `這些技能的值是參照（{名稱}），讀不到數字，當作變更過的技能：${names}。貼上 CCFOLIA 的角色資料（JSON）就讀得到。`,
    duplicate: (names: string) => `有重複的技能，照原樣都留著：${names}。`,
    dbUnknown: '看不出傷害加值（DB），傷害沒有加上 DB。',
    martialLow: 'MA／武道的技能值沒填或是 1 以下，沒有產生組合的檢定。',
    martialNoTarget: '聊天面板裡沒有拳擊、踢擊、頭槌或擒抱，沒有產生 MA／武道的組合。',
    other: (n: number) => `有 ${n} 行看不懂，照原樣放在「其他」。`,
    capped: (n: number) => `${n} 個技能值由 100 以上寫成 99。`,
    toggled: (n: number) =>
      `聊天面板裡有 ${n} 行由開關（或 MA／武道）決定要不要輸出，這次沒有輸出（例：:SAN-、【既読】）。`,
  },
} as const;
