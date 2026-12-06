/**
 * 謀殺之謎配役的介面文字（用詞照 DESIGN.md 第 5 節；本工具新登記的詞見規格 D 項）。
 */
import type { RoleDifficulty, RoleGender } from './model';

const nf = (n: number) => n.toLocaleString('en-US');

export const S = {
  undo: '復原',
  redo: '重做',
  keys: { edit: '編輯' },

  usage: {
    intro:
      '謀殺之謎、多角色劇本的配役：玩家把角色依想演的順序排好，按一下就得到配對結果——可以讓大家拿到的名次加起來最小，也可以公平地隨機輪流挑。',
    steps: [
      '「角色」分頁：寫劇本名、加角色（名字、一句介紹，可以標性別、難度、必選）。',
      '「玩家」分頁：加玩家，替每一位排希望（第 1 希望在最上面），不想演的標「不想要」；也可以到「收集希望」產生填寫連結，讓玩家自己排、把回覆碼傳回來。',
      '右邊（窄畫面在上面）就是配對結果：選配對方式，結果有問題時會說明卡在哪裡；表格裡的鎖頭可以把某人固定在某個角色。',
      '結果可以複製成文字（貼到 Discord）或下載圖片。',
    ],
    notesTitle: '規則',
    notes: [
      '玩家比角色多時，多的人當觀眾；角色比玩家多時，沒人演的角色會列出來，標「必選」的角色一定有人演。',
      '「不想要」的角色不會配給那位玩家；只有怎麼配都配不出來時才會用到，並說明是哪裡卡住。',
      '沒排的角色算排在希望之後、不想要之前，彼此一樣。',
      '同樣的種子＋同樣的希望，結果一樣；按「重抽」換種子。',
    ],
  },

  tabs: {
    aria: '設定分類',
    roles: '角色',
    players: '玩家',
    collect: '收集希望',
  },

  roles: {
    scenario: '劇本',
    title: '劇本名',
    titlePlaceholder: '例：霧雨山莊的晚餐會',
    titleHint: '顯示在填寫頁、結果的文字與圖片上。',
    section: (n: number, max: number) => `角色（${n}／${max}）`,
    listAria: '角色清單',
    add: '新增角色',
    paste: '貼上清單',
    example: '載入範例',
    empty: '還沒有角色。按「新增角色」，或用「貼上清單」一次加好幾個。',
    full: (max: number) => `最多 ${max} 個角色。`,
    namePlaceholder: (i: number) => `角色 ${i}`,
    nameAria: (i: number) => `角色名字（第 ${i} 個）`,
    intro: '一句介紹',
    introPlaceholder: '一句介紹（玩家會看到）',
    gender: '性別',
    difficulty: '難度',
    required: '必選',
    requiredHint:
      '必選：角色比玩家多時，這個角色也一定要有人演。玩家和角色一樣多或比較多時，每個角色本來就都有人演。',
    note: 'GM 備註',
    notePlaceholder: 'GM 備註（玩家看不到，不會放進填寫連結）',
    drag: (name: string) => `拖曳排序：${name}`,
    up: (name: string) => `上移「${name}」`,
    down: (name: string) => `下移「${name}」`,
    remove: (name: string) => `刪除「${name}」`,
    removeTitle: (name: string) => `刪除角色「${name}」？`,
    removeDesc: (n: number) => `有 ${n} 位玩家排了或鎖定這個角色，會一起拿掉（可以復原）。`,
    removeConfirm: '刪除',
    exampleTitle: '載入範例？',
    exampleDesc: '目前的劇本名、角色與玩家會換成範例（可以復原）。',
    exampleConfirm: '載入範例',
  },

  genders: {
    '': '未填',
    male: '男性',
    female: '女性',
    any: '不限性別',
  } satisfies Record<RoleGender, string>,
  genderOptions: {
    '': '性別：未填',
    male: '性別：男性',
    female: '性別：女性',
    any: '性別：不限',
  } satisfies Record<RoleGender, string>,
  difficulties: {
    '': '未填',
    easy: '簡單',
    normal: '普通',
    hard: '困難',
  } satisfies Record<RoleDifficulty, string>,
  difficultyOptions: {
    '': '難度：未填',
    easy: '難度：簡單',
    normal: '難度：普通',
    hard: '難度：困難',
  } satisfies Record<RoleDifficulty, string>,

  bulk: {
    rolesTitle: '貼上角色清單',
    rolesLead: '一行一個角色。名字後面接「｜」或「：」再寫一句介紹（可以不寫）。',
    rolesPlaceholder: '管家｜在山莊服侍了三十年\n女主人：晚餐會的主辦人\n年輕記者',
    playersTitle: '貼上玩家名單',
    playersLead: '一行一位，或用「、」「,」隔開。',
    playersPlaceholder: '小林\n阿哲\n小雨',
    field: '清單',
    add: (n: number) => (n ? `加入 ${n} 個` : '加入'),
    cancel: '取消',
    over: (n: number) => `超過上限，只會加入前 ${n} 個。`,
  },

  players: {
    section: (n: number, max: number) => `玩家（${n}／${max}）`,
    listAria: '玩家清單',
    add: '新增玩家',
    paste: '貼上名單',
    empty: '還沒有玩家。按「新增玩家」自己填，或到「收集希望」產生填寫連結，讓玩家自己排。',
    full: (max: number) => `最多 ${max} 位玩家。`,
    namePlaceholder: (i: number) => `玩家 ${i}`,
    nameAria: (i: number) => `玩家名字（第 ${i} 位）`,
    replied: '已回覆',
    repliedHint: '這位玩家的希望來自回覆碼；再貼一次新的回覆碼會更新。',
    remove: (name: string) => `刪除「${name}」`,
    prefs: '希望',
    ngList: '不想要',
    noPrefs: '還沒排希望（每個角色都一樣）',
    message: '給 GM 的話',
    lock: '鎖定',
    lockNone: '不鎖定',
    lockTaken: (role: string, by: string) => `${role}（已鎖定給 ${by}）`,
    edit: '編輯希望',
    editDone: '收起',
  },

  rank: {
    ranked: '希望順位',
    rankedHint: '第 1 希望在最上面。拖曳左邊的把手、按 ↑↓，或在列上按 Alt＋↑／↓ 調整順序。',
    rankedAria: (who: string) => `${who}的希望順位`,
    rankedEmpty: '還沒有希望。照想演的順序點下面的「排進希望」。',
    unranked: '還沒排的角色',
    unrankedHint:
      '照想演的順序點「排進希望」，不想演的標「不想要」。沒排的角色都算一樣，排在希望之後。',
    unrankedEmpty: '全部都排好了。',
    ng: '不想要',
    ngHint: '除非怎麼配都配不出來，不會配到這些角色。',
    ngEmpty: '沒有。',
    nth: (n: number) => `第 ${n} 希望`,
    addAria: (name: string, n: number) => `把「${name}」排進第 ${n} 希望`,
    markNg: '不想要',
    markNgAria: (name: string) => `「${name}」不想要`,
    unmarkNg: '取消不想要',
    unmarkNgAria: (name: string) => `取消「${name}」的不想要`,
    up: (name: string) => `上移「${name}」`,
    down: (name: string) => `下移「${name}」`,
    out: (name: string) => `把「${name}」移出希望`,
    drag: (name: string) => `拖曳排序：${name}`,
  },

  collect: {
    linkSection: '填寫連結',
    steps: [
      '按「產生填寫連結」，把連結貼到 Discord 等地方給玩家。',
      '玩家打開連結、排好希望，把得到的回覆碼傳給你。',
      '把回覆碼貼到下面的「貼上回覆碼」，就會加進玩家清單（同一位再傳一次會更新）。',
    ],
    formNote: '填寫說明',
    formNoteHint: '顯示在填寫頁的最上面，例：「週五晚上前回覆」「角色的詳細介紹在置頂訊息」。',
    make: '產生填寫連結',
    needRoles: '先到「角色」加角色。',
    contains:
      '連結裡只有：劇本名、填寫說明、角色的名字、一句介紹、性別與難度。GM 備註、必選、玩家與他們的希望不會放進去。',
    changed: '改了角色之後要重新產生連結；舊連結填的回覆照樣能貼（不在清單裡的角色會略過）。',
    pasteSection: '貼上回覆碼',
    pasteLabel: '回覆碼',
    pastePlaceholder: '把玩家傳來的訊息整段貼上，可以一次貼好幾則。',
    pasteHint: '只會讀「MCR1-」開頭的回覆碼，其他文字不影響。',
    apply: '加進玩家清單',
    none: '沒有找到回覆碼（「MCR1-」開頭的一串英數字）。',
  },

  share: {
    title: '填寫連結',
    lead: '把這個連結傳給玩家。玩家打開後排好希望，會得到一段回覆碼傳回給你。',
    note: '連結裡只有劇本名、填寫說明與角色的公開資訊。改了角色之後要重新產生。',
    generating: '產生中…',
    tooLong: '角色的介紹太長，連結放不下：縮短一句介紹或填寫說明再試。',
    link: '填寫連結',
    copy: '複製連結',
    copied: '已複製',
    count: (n: number, max: number) => `內容 ${nf(n)} 字（上限 ${nf(max)} 字）`,
    open: '開啟填寫頁',
    discord: (n: number, max: number) =>
      `連結共 ${nf(n)} 字，超過 Discord 一則訊息的 ${nf(max)} 字：縮短角色的一句介紹，或分開貼。`,
  },

  merge: {
    added: (names: string[]) => `新加 ${names.length} 位：${names.join('、')}`,
    updated: (names: string[]) => `更新 ${names.length} 位：${names.join('、')}`,
    unchanged: (names: string[]) => `沒有變動：${names.join('、')}`,
    otherForm: (n: number) =>
      `${n} 個回覆碼不是這份配役的（別的劇本，或重設之前的填寫連結），沒有讀入。`,
    broken: (n: number) => `${n} 個回覆碼讀不出來（可能少複製了一段）。`,
    full: (names: string[], max: number) => `玩家已經 ${max} 位，沒有加入：${names.join('、')}`,
    dropped: (n: number) => `有 ${n} 個角色已經不在角色清單裡，略過。`,
    skipped: (n: number) => `一次最多讀 ${n} 個回覆碼，其餘的沒有讀。`,
    nothing: '沒有讀入任何回覆。',
    noName: '（沒有名字）',
  },

  result: {
    title: '配對結果',
    method: '配對方式',
    methods: { optimal: '總名次最小', random: '公平隨機' },
    methodHints: {
      optimal:
        '讓每個人拿到的名次加起來最小（匈牙利法）。總名次一樣的配法有好幾種時，由種子決定用哪一種。',
      random:
        '隨機排出挑選順序，輪到的人挑自己最想要、還沒被挑走的角色。每個人排在前面的機會一樣。',
    },
    seed: '種子',
    seedHint: '同樣的種子＋同樣的希望，結果一樣。',
    reroll: '重抽',
    rerollAria: '重抽種子',
    needRoles: '先到「角色」加角色。',
    needPlayers: '先到「玩家」加玩家，或用「收集希望」收玩家的回覆。',
    alternative: '還有其他總名次一樣的配法：按「重抽」可能換一種。',
    unique: '這是唯一總名次最小的配法。',
    caption: '配對結果：每位玩家演的角色與第幾希望',
    colOrder: '順序',
    colPlayer: '玩家',
    colRole: '角色',
    colWish: '希望',
    colLock: '鎖定',
    audience: '觀眾',
    unranked: '沒排',
    ng: '不想要',
    lockOn: (who: string, role: string) => `鎖定「${who}」演「${role}」`,
    lockOff: (who: string, role: string) => `解除鎖定「${who}」演「${role}」`,
    lockedTag: '鎖定',
    unplayed: '沒人演',
    requiredTag: '必選',
    bad: '照規則配不出來，下面是最接近的結果：',
    badNg: (n: number) => `用了 ${n} 個「不想要」`,
    badRequired: (n: number) => `${n} 個必選的角色沒人演`,
    summaryAria: '滿意度摘要',
    first: (n: number, of: number) => `第 1 希望 ${n}／${of} 人`,
    average: (v: number) => `平均名次 ${v.toFixed(1)}`,
    averageNote: (n: number) => `（沒排的 ${n} 人不算）`,
    byRank: (rank: number, n: number) => `第 ${rank} 希望 ${n} 人`,
    unrankedCount: (n: number) => `沒排 ${n} 人`,
    ngCount: (n: number) => `不想要 ${n} 人`,
    audienceCount: (n: number) => `觀眾 ${n} 人`,
    unplayedCount: (n: number) => `沒人演 ${n} 個`,
    order: (names: string[]) => `挑選順序：${names.join(' → ')}`,
  },

  issues: {
    playersStuck: (players: string[], roles: string[]) =>
      roles.length
        ? `${quote(players)} 能演的（沒標不想要的）只有 ${quote(roles)}：${players.length} 個人、${roles.length} 個角色。`
        : `${quote(players)} 把剩下的角色都標了不想要。`,
    rolesStuck: (roles: string[], players: string[], every: boolean) =>
      (players.length
        ? `${quote(roles)} 只有 ${quote(players)} 沒標不想要：${roles.length} 個角色、${players.length} 個人。`
        : `${quote(roles)}：每一位玩家都標了不想要。`) +
      (every ? '玩家夠多時每個角色都要有人演。' : ''),
    tooManyRequired: (roles: string[], players: number) =>
      `必選的角色有 ${roles.length} 個（${quote(roles)}），${players ? `能配的玩家只有 ${players} 位` : '已經沒有能配的玩家'}。`,
    lockNg: (player: string, role: string) => `「${player}」鎖定在自己標了不想要的「${role}」。`,
    lockedNote: '（鎖定的玩家與角色不算在內。）',
  },

  matrix: {
    title: '希望一覽',
    aria: '希望一覽：每位玩家對每個角色的希望',
    hint: '數字是第幾希望，✕ 是不想要；框起來的是配到的角色。',
    ngMark: '✕',
    ngAria: '不想要',
    assigned: '配到',
  },

  output: {
    title: '輸出',
    formatAria: '輸出的形式',
    formats: { text: '文字', image: '圖片' },
    textStyle: '格式',
    textStyles: { plain: '純文字', discord: 'Discord' },
    discordHint: 'Discord 會把 **粗體** 顯示成粗體；名字裡的符號會自動跳脫。',
    showRank: '附上第幾希望與摘要',
    chars: (n: number) => `${nf(n)} 字`,
    textEmpty: '還沒有結果。',
    download: '下載 PNG',
    copyImage: '複製圖片',
    previewAria: '配對結果的圖片預覽',
    size: (w: number, h: number) => `${w} × ${h} px`,
    fileWord: '配役',
  },

  text: {
    head: '【配役結果】',
    arrow: ' → ',
    rank: (n: number) => `第 ${n} 希望`,
    unranked: '沒排',
    ng: '不想要',
    audience: '觀眾',
    unplayed: '沒人演：',
    sep: '、',
    /** 摘要裡各項之間（輸出的文字與圖片） */
    summarySep: '｜',
  },

  image: {
    head: '配役結果',
    methods: { optimal: '總名次最小', random: '公平隨機' },
  },

  form: {
    badge: '配役希望',
    lead: '排好之後把回覆碼傳給 GM。這個頁面不會把你的回答傳到任何地方。',
    titleFallback: '配役希望',
    roleCount: (n: number) => `角色 ${n} 個`,
    gmNote: 'GM 的說明',
    name: '你的名字',
    nameHint: 'GM 用這個名字認你（跑團用的暱稱就好）。',
    message: '給 GM 的話（可以不填）',
    messagePlaceholder: '例：哪個角色都可以，但不太會演反派。',
    reply: '回覆',
    replyNeedName: '先填你的名字，才會產生回覆碼。',
    replyHint:
      '整段複製，傳給 GM（Discord 的私訊或跑團的頻道都可以）。想改的話改好再傳一次，GM 那邊會更新。',
    copy: '複製回覆',
    copied: '已複製回覆，傳給 GM 吧',
    draftNote: '你填的內容存在這個瀏覽器，下次打開同一個連結會接著填。',
    clear: '清除我的填寫',
    clearTitle: '清除你的填寫？',
    clearDesc: '名字、希望與給 GM 的話都會清掉。',
    exit: '我是 GM：回到配役',
    broken: '填寫連結讀不出來',
    brokenHint: '連結可能少複製了一段，或已經損壞。請向 GM 要一次新的連結。',
    you: '你',
  },

  replyText: {
    head: '【配役希望】',
    name: '名字：',
    rank: (n: number) => `第 ${n} 希望：`,
    noPrefs: '希望：沒有排（哪個角色都可以）',
    ng: '不想要：',
    message: '給 GM 的話：',
    code: '回覆碼：',
  },

  toast: {
    reroll: (seed: string) => `已換種子：${seed}`,
    downloaded: '已下載圖片',
    exportFailed: '無法匯出圖片',
    copiedImage: '已複製圖片',
    copyImageFailed: '無法複製圖片',
    copyImageHint: '這個瀏覽器不能把圖片放進剪貼簿，請改用「下載 PNG」。',
  },

  project: {
    fileWord: '配役',
    openTitle: '開啟專案檔？',
    openDesc: '目前的劇本、角色與玩家會換成專案檔的內容（可以復原）。',
    openConfirm: '開啟',
    resetLabel: '重設…',
    resetTitle: '全部重設？',
    resetDesc: '劇本名、角色與玩家全部清空，填寫連結也會換一個新的（舊連結填的回覆碼就不能貼了）。',
    resetConfirm: '重設',
    bad: '專案檔的內容無法使用。',
    saveFailed: '自動儲存無法使用',
  },
};

/** 「A」「B」「C」 */
export function quote(names: readonly string[]): string {
  return names.map((n) => `「${n}」`).join('');
}
