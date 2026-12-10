/** 探索回合與隨機遭遇的介面文字（用詞照 DESIGN.md 第 5 節；本工具的新詞見規格 D14） */
import type { Difficulty } from './xp';

const n = (v: number) => v.toLocaleString('en-US');
const pad = (v: number) => String(v).padStart(2, '0');

/** 遊戲時間的長度：「10 分」「1 小時 20 分」「2 天 4 小時」 */
export function duration(min: number): string {
  const m = Math.max(0, Math.round(min));
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const r = m % 60;
  const parts: string[] = [];
  if (d) parts.push(`${d} 天`);
  if (h) parts.push(`${h} 小時`);
  if (r || !parts.length) parts.push(`${r} 分`);
  return parts.join(' ');
}

/** 時刻：「第 1 天 08:30」 */
export function clockText(startDay: number, startMinute: number, elapsed: number): string {
  const total = startMinute + elapsed;
  const day = startDay + Math.floor(total / 1440);
  const m = total % 1440;
  return `第 ${day} 天 ${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

/** 只有時刻：「08:30」 */
export function hhmm(startMinute: number, elapsed: number): string {
  const m = (startMinute + elapsed) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

/** 真實時間的剩餘：「59:59」「1:00:00」 */
export function realText(ms: number): string {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
}

/** 時間軌的名稱：一段＝1 小時時「第 N 小時」、＝1 天時「第 N 天」，其他「第 N 段」 */
export function trackLabel(index: number, spanMin: number): string {
  if (spanMin === 60) return `第 ${index} 小時`;
  if (spanMin === 1440) return `第 ${index} 天`;
  return `第 ${index} 段`;
}

const percent = (p: number): string => {
  const v = p * 100;
  if (v > 0 && v < 1) return `${v.toFixed(1)}%`;
  return `${Math.round(v * 10) / 10}%`;
};

export const S = {
  usage: {
    intro:
      '跑團時推進時間、擲隨機遭遇的 GM 工具，不限系統：地城探索、荒野旅行、恐怖劇本的廢屋與山中都能用。每按一次「推進一回合」，遊戲時間就往前走一回合，到了檢定的回合就擲遭遇檢定，命中時從遭遇表抽一列、數量也先擲好。',
    steps: [
      '「回合與檢定」設定一回合多長、時間軌幾格一段、從幾點開始，以及遭遇檢定的骰子與門檻（也可以貼 BCDice 的寫法，例如 1D6<=2）；「範例情境」一鍵套用常見的組合。',
      '「遭遇表」可以有好幾張，依區域或深度切換；每張表自己設骰子（1D20、2D6、D66 或每列機率相同），數量可以寫骰子（2D4、1D4+2）。可以讀入 CSV／JSON（原作 Dungeon Tracker 的檔也讀得懂），匯出的 CSV 也是範本。',
      '空白鍵推進一回合；遭遇處理完畢之前下一回合會鎖住（可以關掉）。遭遇可以一鍵送到「先攻與戰鬥追蹤」。',
      '火把、提燈、法術這類計時器可以照真實時間（關掉頁面也照樣算）或遊戲時間（跟著回合倒數）。',
      '按錯了用復原（Ctrl＋Z）或紀錄裡的「撤回」；所有內容自動存在這個瀏覽器，也能存成專案檔帶到別台電腦。',
      '5e 的 XP 分配預設關掉：開了之後，擊敗遭遇時依挑戰等級（SRD 5.2.1）把經驗值平分給隊伍，並記錄升級。',
    ],
  },

  undo: '復原',
  redo: '重做',

  keys: {
    play: '進行',
    edit: '編輯',
    file: '檔案',
    advance: '推進一回合',
    save: '存成專案檔',
    space: '空白鍵',
  },

  project: {
    fileName: '探索回合與隨機遭遇',
    resetLabel: '全部重來',
    resetTitle: '全部重來？',
    resetDescription:
      '回合、紀錄、遭遇表、計時器、隊伍與設定都回到剛打開的樣子（範例的遭遇表）。可以復原。',
  },

  toast: {
    saved: '已存成專案檔',
    saveFailed: '存不了專案檔',
    locked: (name: string) => `先處理完「${name}」才能推進`,
    ended: (names: string[]) => `${names.map((x) => `「${x}」`).join('、')}結束了`,
    endedAway: (names: string[]) => `離開的時候，${names.map((x) => `「${x}」`).join('、')}結束了`,
    levelUp: (name: string, level: number) => `${name} 升到 ${level} 級！`,
    xp: (each: number) => `每人得到 ${n(each)} XP`,
    noCr: '這個遭遇沒有可以讀的挑戰等級（CR），沒有分配 XP。',
    copied: '已複製探索紀錄',
    copyFailed: '無法複製',
    scene: (name: string) => `已套用「${name}」`,
  },

  play: {
    turn: '回合',
    turnN: (t: number) => `第 ${t} 回合`,
    notStarted: '還沒開始',
    elapsed: (text: string) => `經過 ${text}`,
    encounters: (count: number) => `遭遇 ${count} 次`,
    tableView: (name: string, dice: string) => `遭遇表一覽：${name}（${dice || '每列機率相同'}）`,
    tableEmpty: '這張表還沒有任何一列。',
    rolledRow: '這次抽到的列',
    track: '時間軌',
    trackHint: (n: number, span: string) => `${n} 回合一段（${span}）`,
    trackCell: (i: number, done: boolean, enc: boolean) =>
      `第 ${i} 格${done ? (enc ? '：有遭遇' : '：走過了') : ''}`,
    table: '遭遇表',
    noTable: '還沒有遭遇表',
    advance: '推進一回合',
    checkNow: '只檢定',
    checkNowHint: '不推進時間，馬上擲一次遭遇檢定（例如隊伍弄出很大的聲響）。',
    lockedNote: '先處理完這個遭遇才能推進（「回合與檢定」裡可以關掉）。',
    every: (every: number, next: number) =>
      every === 1 ? '每回合檢定' : `每 ${every} 回合檢定（下次：第 ${next} 回合）`,
    chance: (p: number) => `命中 ${percent(p)}`,
    rolling: '擲骰中…',
    start: '按「推進一回合」（或空白鍵）開始探索。',
    quiet: '平安無事',
    noCheck: '這回合不檢定',
    noCheckMeta: (next: number) => `下次檢定在第 ${next} 回合。`,
    checkLine: (dice: string, value: number, op: 'le' | 'ge', target: number) =>
      `${dice} 擲出 ${value}（${op === 'le' ? `${target} 以下` : `${target} 以上`}有遭遇）`,
    resolved: (name: string) => `「${name}」處理完畢`,
    defeated: (name: string) => `擊敗了「${name}」`,
    defeatedXp: (name: string, each: number) => `擊敗了「${name}」，每人 +${n(each)} XP`,
    skipped: (name: string) => `沒處理完就推進了（「${name}」）`,
  },

  enc: {
    eyebrow: '遭遇！',
    roll: (table: string, dice: string, value: number) => `${table}・${dice}＝${value}`,
    uniform: (table: string) => `${table}・每列機率相同`,
    missed: (value: number) => `表裡沒有 ${value}，隨機選了一列。`,
    noRow: '遭遇表是空的：先到「遭遇表」加幾列。',
    count: '數量',
    countText: (count: number, expr: string | null) =>
      expr ? `${count}（${expr}）` : String(count),
    cr: '挑戰等級',
    xp: (one: number, total: number, count: number) =>
      count > 1 ? `${n(one)} XP × ${count} ＝ ${n(total)} XP` : `${n(total)} XP`,
    hp: 'HP',
    ac: 'AC',
    difficulty: (total: number) => `XP 總和 ${n(total)}：`,
    verdict: {
      none: '—',
      low: '低難度',
      moderate: '中難度',
      high: '高難度',
      over: '超過高難度',
    } satisfies Record<Difficulty, string>,
    budget: (low: number, mid: number, high: number) =>
      `隊伍的 XP 預算：低 ${n(low)}／中 ${n(mid)}／高 ${n(high)}（SRD 5.2.1）`,
    done: '處理完畢',
    defeat: '擊敗並分配 XP',
    defeatHint: '依挑戰等級的經驗值 × 數量，平分給隊伍（無條件捨去）。',
    reroll: '重擲遭遇表',
    send: '送到先攻與戰鬥追蹤',
    sendHint: '另開先攻與戰鬥追蹤並加入這些參戰者（敵方；有填的 HP、AC 一起帶過去）。',
  },

  send: {
    ok: (count: number) => `已送出 ${count} 隻到先攻與戰鬥追蹤`,
    capped: (count: number, max: number) =>
      `數量 ${count} 超過一次能送的 ${max} 隻，只送了 ${max} 隻。`,
    blocked: '瀏覽器擋住了新分頁',
    blockedHint: '資料已經存好：自己打開先攻與戰鬥追蹤就會問要不要加入。',
    open: '打開先攻與戰鬥追蹤',
    failed: '送不出去',
    failedHint: '這個瀏覽器不能在工具之間交接資料（例如無痕模式）。請到先攻與戰鬥追蹤手動加入。',
  },

  log: {
    title: '紀錄',
    empty: '還沒有紀錄。',
    turn: (t: number) => `第 ${t} 回合`,
    check: '只檢定',
    noCheck: '不檢定',
    quiet: '平安無事',
    enc: (name: string) => `遭遇：${name}`,
    noRow: '遭遇（表是空的）',
    state: {
      open: '處理中',
      done: '處理完畢',
      defeated: '擊敗',
      skipped: '沒處理完',
    },
    xp: (each: number) => `每人 +${n(each)} XP`,
    ended: (names: string[]) => `${names.map((x) => `「${x}」`).join('、')}結束`,
    undo: '撤回',
    undoHint: '撤回這一筆：回合、時間、這一筆分配的 XP 都退回。',
    showAll: (count: number) => `顯示全部（${count} 筆）`,
    showLess: '只顯示最近的',
    copy: '複製紀錄',
    newRun: '新的探索',
    newRunTitle: '開始新的探索？',
    newRunDesc: '回合、遊戲時間與紀錄歸零；遭遇表、計時器、隊伍與 XP 留著。可以復原。',
    newRunOk: '開始新的探索',
    textHead: (start: string) => `探索紀錄（${start} 起）`,
  },

  timers: {
    title: '計時器',
    add: '新增計時器',
    empty: '沒有計時器。火把、提燈、法術的持續時間都可以用計時器倒數。',
    real: '真實時間',
    game: '遊戲時間',
    start: '開始',
    resume: '繼續',
    pause: '暫停',
    restart: '重新開始',
    reset: '重來',
    resetHint: '回到滿的、停著',
    remove: '刪除',
    ended: '已結束',
    gameLeft: (left: string, turns: number) => `還有 ${left}（約 ${turns} 回合）`,
    nameOf: (name: string) => name || '（沒有名稱）',
    dialogTitle: '新增計時器',
    name: '名稱',
    namePlaceholder: '例：火把',
    presets: '常用',
    length: '長度',
    mode: '怎麼算',
    modeHint: {
      real: '照現實的時間倒數；關掉頁面也照樣算（原作的火把）。',
      game: '跟著推進的回合倒數；撤回或復原時跟著退回。',
    },
    units: { sec: '秒', min: '分', hour: '小時', day: '天' },
    addOnly: '加入',
    addStart: '加入並開始',
    full: (max: number) => `計時器最多 ${max} 個。`,
    removeTitle: (name: string) => `刪除計時器「${name}」？`,
    torch: '火把',
    lantern: '提燈',
    candle: '蠟燭',
    spell: '法術',
    defaultName: '計時器',
    unit: '長度的單位',
  },

  settings: {
    tabs: { turn: '回合與檢定', tables: '遭遇表', xp: '5e 的 XP' },
    aria: '設定分類',
    timeTitle: '回合與時間',
    turnLength: '回合長度',
    turnLengthHint: '每推進一回合，遊戲時間往前走這麼久。',
    units: { min: '分鐘', hour: '小時', day: '天' },
    track: '時間軌',
    trackUnit: '回合一段',
    trackHint: (span: string) => `一段＝${span}。走過的格子填滿，有遭遇的格子標出來。`,
    startDay: '開始：第幾天',
    startTime: '開始的時刻',
    checkTitle: '遭遇檢定',
    every: '每幾回合檢定一次',
    everyUnit: '回合',
    dice: '骰子',
    custom: '自訂',
    customLabel: '骰子算式',
    customPlaceholder: '例：2D6、1D8+1、1D6<=2',
    customHint:
      '寫 NdM±常數（可以多組相加減）；也可以貼 BCDice 的寫法「1D6<=2」，一起設定判定與門檻。',
    customError: '看不懂這個算式（骰子最多 20 顆、每顆最多 1000 面）。',
    op: '判定',
    ops: { le: '門檻以下', ge: '門檻以上' },
    target: '門檻',
    chance: (p: number, every: number) => {
      const per = p > 0 ? (every / p).toFixed(1).replace(/\.0$/, '') : '';
      return p > 0
        ? `每次檢定 ${percent(p)}，平均約每 ${per} 回合遇到一次。`
        : '每次檢定 0%：不會有遭遇。';
    },
    bcdice: 'BCDice 的寫法',
    presets: '機率',
    presetLabel: (pct: number) => `${pct}%`,
    presetHint: (pct: number) => `1D100 ≤ ${pct}`,
    playTitle: '進行',
    lock: '遭遇處理完畢之前，鎖住下一回合',
    lockHint: '關掉時，推進就當作那個遭遇結束了（紀錄寫「沒處理完」）。',
    anim: '擲骰的演出',
    animHint: '數字跳動約 0.65 秒；系統設定了「減少動態效果」時不跳。',
    sceneTitle: '範例情境',
    scene: '情境',
    sceneApply: '套用',
    sceneHint:
      '換掉回合長度、時間軌、開始的時刻、檢定，並改用對應的範例遭遇表（刪掉了會加回來）。可以復原。',
  },

  tables: {
    title: '遭遇表',
    lead: '可以有好幾張表，依區域或深度切換；推進時從目前的表抽。',
    rows: (dice: string, count: number) => `${dice || '每列機率相同'}・${count} 列`,
    active: '目前用這張',
    use: '用這張',
    edit: '編輯',
    copy: '複製',
    remove: '刪除',
    add: '新增遭遇表',
    newName: (i: number) => `遭遇表 ${i}`,
    copyName: (name: string) => `${name}（複製）`,
    untitled: '未命名的表',
    full: (max: number) => `遭遇表最多 ${max} 張。`,
    removeTitle: (name: string) => `刪除「${name}」？`,
    removeDesc: '這張表的所有列都會刪掉。可以復原。',
    importTitle: '讀入與匯出',
    import: '讀入 CSV／JSON…',
    drop: '把 CSV／JSON 拖到這裡',
    importHint:
      '照原作 Dungeon Tracker 的欄位：roll、name、cr、count、desc（也認中文標題「骰值、名稱、挑戰等級、數量、描述」），本站另加 detail、hp、ac。檔案 1 MB、100 列以內。',
    importHow: (name: string, rows: number) => `讀入「${name}」（${rows} 列）`,
    importNew: '加成新的表',
    importReplace: '取代目前這張的內容',
    imported: (name: string, rows: number) => `已讀入「${name}」（${rows} 列）`,
    importedDice: (dice: string) => `骰子設成 ${dice || '每列機率相同'}，可以在「編輯」裡改。`,
    unnamed: (count: number) => `有 ${count} 列沒有名稱，先叫「未命名」。`,
    importFailed: '無法讀入遭遇表',
    errors: {
      big: '檔案超過 1 MB。',
      read: '讀不到這個檔案。',
      empty: '檔案裡沒有任何一列。',
      'header-only': '只有標題列，沒有內容。',
      'bad-json': '這不是 JSON 檔（格式錯誤）。',
      'json-shape': 'JSON 要是一串列（[ { "roll": 1, "name": "…" }, … ]），或本站匯出的遭遇表。',
      'bad-row': (row: number) => `第 ${row} 列看不懂（每一列要是 { … }）。`,
      'too-many': (count: number, max: number) => `這張表有 ${count} 列，上限是 ${max} 列。`,
      'no-name-column': '找不到名稱的欄（name 或「名稱」）。',
    },
    exportCsv: '匯出 CSV（範本）',
    exportJson: '匯出 JSON',
    exportHint:
      'CSV 是目前這張表，也可以當範本：用試算表改好再讀入；原作也讀得進去。JSON 另外帶表名與骰子。',
    fileName: (name: string) => `遭遇表_${name}`,
    examples: '加回範例的表',
    examplesHint: '本站自己寫的五張範例表（地城、荒野、都市夜晚、廢屋、山中）；已經有的不重複加。',
    examplesNote: '範例的 CR、HP、AC 只是示範用的估計，不是官方數值。',
    examplesAdded: (count: number) => (count ? `加回了 ${count} 張範例表` : '範例表都還在'),
    unnamedRow: (roll: string) => `未命名 ${roll}`,
    tactics: '戰術：',
    habitat: '出沒：',
  },

  editor: {
    title: (name: string) => `編輯遭遇表「${name}」`,
    name: '表名',
    dice: '骰子',
    diceOptions: { uniform: '每列機率相同', custom: '自訂…' },
    diceCustom: '骰子算式',
    diceHint: '依骰值找列；表裡沒有的骰值會隨機選一列（照原作）。D66 是兩顆 D6 當十位與個位。',
    diceError: '看不懂這個算式。',
    rows: (count: number, max: number) => `${count}／${max} 列`,
    roll: '骰值',
    rollPlaceholder: '例：3-4',
    rowName: '名稱',
    count: '數量',
    countPlaceholder: '1、2D4…',
    note: '描述',
    more: '細節與數值',
    detail: '細節',
    detailPlaceholder: '戰術、出沒的地方、給 GM 的提示…',
    cr: '挑戰等級（CR）',
    crPlaceholder: '例：1/2',
    hp: 'HP',
    ac: 'AC',
    rowLabel: (i: number, name: string) => `第 ${i} 列${name ? `「${name}」` : ''}`,
    up: '上移',
    down: '下移',
    removeRow: '刪除這一列',
    addRow: '加一列',
    sort: '依骰值排序',
    full: (max: number) => `一張表最多 ${max} 列。`,
    issues: '檢查',
    ok: '沒有問題。',
    issue: {
      dice: '骰子看不懂。',
      empty: '這張表還沒有任何一列。',
      noName: (rows: string) => `第 ${rows} 列沒有名稱。`,
      noRoll: (rows: string) => `第 ${rows} 列沒有骰值。`,
      badRoll: (rows: string) => `第 ${rows} 列的骰值看不懂（寫「5」或「2-3」）。`,
      outside: (rows: string) => `第 ${rows} 列的骰值超出骰子擲得出來的範圍。`,
      overlap: (values: string) => `骰值 ${values} 對到不只一列（用最上面那一列）。`,
      missing: (values: string) => `骰值 ${values} 沒有對到任何一列（擲到時隨機選一列）。`,
      badCount: (rows: string) => `第 ${rows} 列的數量看不懂（寫整數或 2D4、1D4+2）。`,
      badCr: (rows: string) => `第 ${rows} 列的挑戰等級看不懂（寫 0、1/8、1/4、1/2、1～30）。`,
    },
    close: '完成',
  },

  xp: {
    section: '5e 的規則（選用）',
    toggle: '5e 的 XP 分配',
    toggleHint:
      '擊敗遭遇時，依挑戰等級（CR）的經驗值 × 數量平分給隊伍，並照等級的經驗值記錄升級（SRD 5.2.1）。遭遇表的列多「挑戰等級」欄。',
    off: '關掉時，遭遇只有「處理完畢」，不分配經驗值。',
    party: '隊伍',
    partyCount: (count: number, max: number) => `${count}／${max} 人`,
    name: (i: number) => `第 ${i} 位的名字`,
    level: '等級',
    levelN: (lv: number) => `${lv} 級`,
    levelDown: (name: string) => `${name}降一級`,
    levelUp: (name: string) => `${name}升一級`,
    xpLine: (xp: number) => `${n(xp)} XP`,
    toNext: (left: number, next: number) => `還差 ${n(left)} 升 ${next} 級`,
    max: '已經 20 級',
    add: '加一位',
    removePlayer: (name: string) => `移除${name}`,
    full: (max: number) => `隊伍最多 ${max} 人。`,
    total: '這次探索的 XP',
    each: '每人',
    defeated: '擊敗',
    times: (count: number) => `${count} 次`,
    history: 'XP 紀錄',
    historyEmpty: '還沒有擊敗過遭遇。',
    historyLine: (turn: number, name: string, count: number) =>
      `第 ${turn} 回合　${name}${count > 1 ? ` × ${count}` : ''}`,
    reset: '重設 XP',
    resetTitle: '重設隊伍的 XP？',
    resetDesc: '每個人回到 1 級、0 XP（名字留著）。可以復原。',
    cr0: 'CR 0 的經驗值原文是「0 或 10」，這裡用 10 計算。',
    defaultName: (i: number) => `角色 ${i}`,
  },

  about: {
    button: '關於規則內容',
    title: '關於規則內容',
    lead: '5e 的 XP 分配用到下面這份文件的數值（挑戰等級的經驗值、各等級需要的經驗值、遭遇的 XP 預算），本站翻譯並改成計算。',
    used: '挑戰等級的經驗值（Experience Points by Challenge Rating）、Character Advancement 表的經驗值、XP 預算（Combat Encounters）。',
    notUsed:
      '原作 Dungeon Tracker 用的遭遇倍率（依怪物數量把經驗值乘 1～4 倍）出自 2014 年的城主指南，不在 SRD 裡，本站不收：經驗值照原始的 XP 平分。',
    tool: '程式參考原作 Dungeon Tracker（MIT）改寫；原作內建的遭遇表（怪物、說明、數值卡）是原作者的，本站沒有使用，範例表都是本站自己寫的。',
  },
} as const;
