/** 直播畫面包產生器的介面文字（畫面上固定的字在 scene/words.ts） */
import type { Desktop } from './obs';
import type { LookId, PlanId, RatioId, SceneId } from './scene/spec';
import { LINK_NAMES } from './scene/words';

/** 說明.txt 要分開寫的情形 */
export interface ReadmeFacts {
  /** 有字型載不到 */
  fontsMissing: boolean;
  /** 匯出時填的資料夾（沒填時空字串） */
  folder: string;
  /** 場景群組裡有「接上」的網址 */
  hookup: boolean;
}

const SCENE_NAMES: Record<SceneId, string> = {
  opening: '開場',
  break: '休息',
  ending: '結尾',
  play: '跑團中',
  talk: '雜談',
};

export const S = {
  scenes: SCENE_NAMES,
  undo: '復原',
  redo: '重做',

  tabs: { aria: '設定分類', content: '內容', scenes: '場景', look: '風格', hookup: '接上' },

  usage: {
    intro:
      '填一次團名、劇本和名單，就有開場、休息、結尾、跑團中、雜談五個風格一致的直播畫面，在 OBS 匯入一個檔就全部建好。',
    steps: [
      '「內容」填團名、劇本、GM 與 PL、社群；「場景」選要哪幾個、改標題與倒數；「風格」選樣子與主色。',
      '匯出「OBS 場景群組」。在 OBS 選「場景群組 → 匯入場景群組」，把這個檔拖進視窗，按「匯入」，再從「場景群組」選單切過去。',
      '在「跑團中」與「雜談」把鏡頭、遊戲畫面（CCFOLIA）加在「畫面」的下面：這兩個場景是透明的，框會疊在上面。',
    ],
    notesTitle: '注意事項',
    notes: [
      '匯入場景群組不會動到你原本的場景：它是另外一份，從「場景群組」選單切換。',
      '切到開場、休息時倒數才開始（來源的「取得焦點時更新瀏覽器」已經勾好）。「到幾點」用跑 OBS 的電腦的時間。',
      '設定全部寫在網址裡，沒有伺服器：改了設定要重新複製網址，或重新匯出場景群組。',
      '用了自己的圖（背景圖、頭像）時網址裝不下，改用「離線包」：解壓縮到一個不會搬動的資料夾，再匯入裡面的「obs-scenes.json」。macOS、Linux 要填資料夾的路徑，或在 OBS 的「檔案遺失」視窗選那個資料夾。',
      '字型從 Google Fonts 載入；離線包把用到的字嵌進檔案裡，沒有網路也一樣。',
      '電腦的系統設定關掉動畫效果時，這裡的預覽是靜止的，給 OBS 的畫面照樣會動。要靜止就關掉「風格」的「動態」。',
      '本工具與 OBS、CCFOLIA、Discord 官方無關。',
    ],
  },

  examples: {
    button: '換成範例…',
    hint: '現在的內容會換掉，可以復原。',
    title: '範例',
    lead: '本站自己寫的虛構的團，套用後改成自己的。',
    confirm: '現在填的內容會換成這個範例（可以復原）。',
    applied: (name: string) => `已換成「${name}」`,
  },

  content: {
    basic: '團與劇本',
    name: '團名或頻道名',
    scenario: '劇本名',
    system: '系統',
    systemHint: '寫在劇本名旁邊，例如「CoC 7 版」。',
    cast: (n: number) => `名單（${n}）`,
    castHint: '順序就是鏡頭框的順序，最多 8 人。',
    castEmpty: '還沒有人。加上 GM 與 PL，名字會出現在開場、結尾和鏡頭框下面。',
    castList: '名單',
    addPerson: '加一個人',
    role: (i: number) => `第 ${i} 個人的身分`,
    person: (i: number) => `第 ${i} 個人的名字`,
    personPlaceholder: '名字',
    pc: (i: number) => `第 ${i} 個人的角色名`,
    pcPlaceholder: '角色名（選填）',
    face: (i: number) => `第 ${i} 個人的頭像`,
    faceRemove: (i: number) => `拿掉第 ${i} 個人的頭像`,
    moveHandle: '拖曳排序',
    up: (i: number) => `第 ${i} 個人往前`,
    down: (i: number) => `第 ${i} 個人往後`,
    remove: (i: number) => `刪除第 ${i} 個人`,
    links: (n: number) => `社群（${n}）`,
    linksHint: '整面的畫面全部列出，跑團中與雜談輪流顯示。最多 6 個。',
    linksEmpty: '還沒有社群帳號。',
    addLink: '加一個帳號',
    linkKind: (i: number) => `第 ${i} 個帳號的平台`,
    linkText: (i: number) => `第 ${i} 個帳號`,
    linkPlaceholder: '帳號或網址',
    linkRemove: (i: number) => `刪除第 ${i} 個帳號`,
    kinds: LINK_NAMES,
  },

  scene: {
    on: '要哪幾個場景',
    onHint: '沒勾的不會匯出。',
    lastOne: '至少要留一個場景。',
    title: '標題',
    titlePlay: '標籤',
    titleTalk: '標籤上的字',
    line: '一句話',
    showCast: '列出名單',
    count: '倒數',
    countModes: { off: '沒有', minutes: '幾分鐘', clock: '到幾點' },
    countHint: '切到這個場景才開始倒數。',
    clockHint: '用跑 OBS 的電腦的時間。',
    minutes: '分鐘',
    at: '幾點幾分',
    atBad: '寫成 20:00 這樣的時刻。',
    done: '時間到顯示',
    donePlaceholder: '00:00',
    cams: '鏡頭框',
    camsHint: '名字照名單的順序放在框下面。',
    plan: '排法',
    plans: { bottom: '下排', top: '上排', side: '側欄', grid: '大格' } satisfies Record<
      PlanId,
      string
    >,
    planHint: {
      bottom: '鏡頭在下面一排，上面留給盤面。',
      top: '鏡頭在上面一排，下面留給盤面。',
      side: '鏡頭疊在聊天區上面，盤面最大。',
      grid: '鏡頭佔滿畫面，沒有盤面。',
    } satisfies Record<PlanId, string>,
    ratio: '框的比例',
    ratios: { wide: '16:9', classic: '4:3', square: '1:1' } satisfies Record<RatioId, string>,
    side: '聊天區在',
    left: '左邊',
    right: '右邊',
    chat: '聊天區的框',
    topics: '話題條',
    clock: '時鐘',
    onAir: 'LIVE 標示',
    links: '社群輪播',
    board: '盤面的框',
    cover: '框外鋪滿背景',
    coverHint: '鏡頭與盤面是洞，其他地方鋪上風格的底。',
    shared: '話題與時鐘',
    sharedHint: '跑團中與雜談共用。',
    topicLabel: (i: number) => `第 ${i} 條的標籤`,
    topicText: (i: number) => `第 ${i} 條的話題`,
    topicLabelPlaceholder: '現在',
    topicTextPlaceholder: '第一幕・雨中的車站',
    topicList: '話題條（最多三條，空白的不顯示）',
    h12: '12 小時制',
    seconds: '顯示秒',
    date: '顯示日期',
  },

  look: {
    style: '樣子',
    names: {
      tome: '古書',
      abyss: '深海',
      terminal: '終端機',
      dossier: '調查檔案',
      neon: '霓虹',
      sunset: '夕陽',
      mono: '黑白',
      retro: '街機',
      glass: '柔光玻璃',
      magical: '魔法少女',
    } satisfies Record<LookId, string>,
    color: '顏色與字型',
    accent: '主色',
    accentReset: '用風格的主色',
    font: '字型',
    fontHint: '換掉標題與名字的字；倒數的數字照風格。',
    fontInherit: '照風格',
    fontInheritHint: '每種風格配好的字型。',
    fontLocal: '跑 OBS 的電腦也要安裝這套字型；離線包嵌不進電腦上的字型。',
    motion: '動態',
    motionHint: '關掉後畫面靜止，倒數與時鐘照常走。',
    photo: '自己的背景圖',
    photoHint: '用在開場、休息、結尾。放了圖之後網址停用，改用離線包。',
    photoDrop: '放一張背景圖',
    photoRemove: '拿掉背景圖',
    shade: '蓋上底色',
    facesInFrames: '鏡頭框裡放頭像',
    facesHint: '沒有開鏡頭的人用；頭像在「內容」的名單加。',
  },

  images: {
    notSaved: '這個瀏覽器存不下這張圖，重新整理後要再放一次。',
    failed: (name: string) => `「${name}」讀不了，請換一張 PNG、JPEG 或 WebP。`,
    missing: '有圖片讀不到（可能已從這個瀏覽器清除），請重新放一次。',
  },

  hookup: {
    lead: '選填。匯出場景群組時多一個瀏覽器來源，CSS 直接寫好、放在對的位置。',
    chat: {
      title: 'CCFOLIA 聊天視窗',
      url: '房間網址',
      urlPlaceholder: 'https://ccfolia.com/rooms/…',
      urlBad: '看不出房間網址，貼上 https://ccfolia.com/rooms/ 開頭的網址。',
      css: '聊天視窗產生器的 CSS',
      tool: '開啟聊天視窗產生器',
      area: '聊天區',
    },
    voice: {
      title: 'Discord 通話立繪',
      url: 'Streamkit 的語音網址',
      urlPlaceholder: 'https://streamkit.discord.com/overlay/voice/…',
      urlBad: '看不出語音網址，貼上 https://streamkit.discord.com/overlay/voice/ 開頭的網址。',
      css: 'Discord 通話立繪產生器的 CSS',
      tool: '開啟 Discord 通話立繪產生器',
      area: '鏡頭框',
    },
    cssPlaceholder: '貼上整段 CSS',
    where: '放在',
    size: (scene: string, w: number, h: number) => `${scene}：來源大小 寬 ${w} × 高 ${h}`,
    sizeHint: '在那個工具把來源大小設成一樣，字才不會被縮放或切到。',
    noArea: (scene: string, area: string) => `${scene}沒有${area}，不會放。`,
    ready: '會加進場景群組。',
    notReady: '填好網址才會加進場景群組。',
    login:
      '第一次要登入：在 OBS 的這個來源按右鍵選「互動」，先登入 CCFOLIA（登入之後所有來源共用）。',
    noCss: '還沒貼 CSS：聊天會是沒修飾過的整頁。',
    privacy: (what: string) =>
      `${what}不會放進畫面的網址，但下載的場景群組、離線包與專案檔裡都有。把這些檔給別人之前先清掉。`,
  },

  preview: {
    scene: '看哪個場景',
    label: (scene: string) => `${scene}的畫面`,
    off: '這個場景沒有勾選，不會匯出。',
    reduced: '電腦的系統設定關掉了動畫，預覽是靜止的；給 OBS 的畫面照樣會動。',
    count: '倒數',
    holds: { run: '照時間跑', start: '開始', mid: '進行中', end: '結束' },
    replay: '重新播放',
  },

  links: {
    title: '瀏覽器來源的網址',
    lead: '不匯入場景群組時一個一個加：來源 → 瀏覽器，寬 1920、高 1080，勾選「取得焦點時更新瀏覽器」。',
    copied: (scene: string) => `已複製「${scene}」的網址，貼到瀏覽器來源的「網址」欄。`,
    blocked: '用了自己的圖，網址裝不下；請用「離線包」。',
  },

  export: {
    title: '匯出',
    collection: 'OBS 場景群組（JSON）',
    collectionDesc: '在 OBS「場景群組 → 匯入場景群組」，一次建好勾選的場景。',
    offline: '離線包（ZIP）',
    offlineDesc: '每個場景一個 HTML，圖與字型都在檔案裡，附匯入用的場景群組。',
    png: '這個場景的 PNG',
    pngDesc: '預覽中的場景，1920 × 1080；倒數與時鐘停在匯出的當下。',
    pngs: '全部場景的 PNG',
    pngsDesc: '勾選的場景各一張，1920 × 1080。',
    folder: '解壓縮到哪個資料夾（選填）',
    folderHint:
      'Windows 留白就好。macOS、Linux 填完整的路徑，或匯入後在 OBS 的「檔案遺失」視窗按「搜尋目錄…」選這個資料夾。',
    folderPlaceholder: {
      windows: 'C:\\直播\\畫面包',
      macos: '/Users/你的名字/直播/畫面包',
      linux: '/home/你的名字/直播/畫面包',
    } satisfies Record<Desktop, string>,
    folderBad: '寫完整的路徑，例如 C:\\直播\\畫面包 或 /Users/你的名字/畫面包。',
    folderNeeded: (system: 'macos' | 'linux') =>
      `這台電腦是 ${system === 'macos' ? 'macOS' : 'Linux'}，資料夾還空著：匯入後 OBS 會找不到畫面的檔案，要在「檔案遺失」視窗自己指定。`,
  },
  progress: {
    fonts: '準備字型',
    pages: '產生畫面',
    png: (scene: string) => `畫「${scene}」`,
  },
  details: {
    scenes: '場景',
    sceneCount: (n: number) => `${n} 個`,
    sources: '瀏覽器來源',
    fonts: '字型',
    fontsIn: '已嵌入',
    fontsMissing: '有字型載不到，改用電腦上的字型',
  },
  offline: {
    badFolder: '資料夾要寫完整的路徑，例如 C:\\直播\\畫面包；不確定就留白。',
    readme: ({ fontsMissing, folder, hookup }: ReadmeFacts) =>
      [
        '直播畫面包（離線包）',
        '',
        folder
          ? `1. 把整個 ZIP 解壓縮到「${folder}」（匯出時填的資料夾）。`
          : '1. 把整個 ZIP 解壓縮到一個之後不會搬動、改名的資料夾。',
        '2. 在 OBS 選「場景群組」→「匯入場景群組」，把這個資料夾裡的 obs-scenes.json 拖進視窗，按「匯入」。',
        '3. 到「場景群組」選單切換過去。',
        folder
          ? '   放在別的資料夾時會跳出「檔案遺失」視窗：按「搜尋目錄…」選實際的資料夾，都找到之後按「套用」。'
          : '   macOS、Linux 會跳出「檔案遺失」視窗：按「搜尋目錄…」選這個資料夾，都找到之後按「套用」。Windows 不用。',
        '   沒有跳出來而畫面是空的：選單「場景群組」→「檢查遺失檔案」。',
        '4. 在「跑團中」與「雜談」把鏡頭、遊戲畫面加在「畫面」來源的下面。',
        '',
        '搬了資料夾之後 OBS 會找不到檔案：一樣在「檔案遺失」視窗選新的位置，或重新匯入一次。',
        '也可以自己加：來源 → 瀏覽器 → 勾選「本機檔案」選 HTML，寬 1920、高 1080，勾選「取得焦點時更新瀏覽器」。',
        fontsMissing
          ? '匯出時有字型載不到：有網路時從 Google Fonts 載入，沒有網路時用電腦上的字型（微軟正黑體等）。'
          : '用到的字型已經嵌在 HTML 裡，沒有網路也能用。',
        ...(hookup
          ? [
              'obs-scenes.json 裡有「接上」填的網址（CCFOLIA 房間、Discord 語音）：要把這包給別人時，先清掉網址再匯出。',
            ]
          : []),
        '',
        'TRPG Toolkit　直播畫面包產生器',
        '',
      ].join('\r\n'),
  },
  html: {
    title: (scene: string, name: string) => (name ? `${scene}｜${name}` : scene),
  },

  obs: {
    collection: (name: string) => (name ? `${name} 直播畫面包` : '直播畫面包'),
    source: (scene: string) => `${scene}・畫面`,
    extra: { chat: 'CCFOLIA 聊天視窗', voice: 'Discord 通話立繪' },
    extraIn: (source: string, scene: string) => `${source}（${scene}）`,
  },

  files: {
    collection: 'OBS場景群組',
    offline: '直播畫面包',
    offlineCollection: 'obs-scenes.json',
    readme: '說明.txt',
    pngs: '直播畫面',
  },

  project: {
    fileWord: '直播畫面包',
    bad: '這不是直播畫面包的專案檔。',
    saved: '已存成專案檔',
    failed: '存不了專案檔',
    notSaved: '有圖片存不進這個瀏覽器，重新整理後要再放一次。',
    saveFailed: '自動儲存失敗（瀏覽器空間不足或被封鎖）',
    resetTitle: '全部重來？',
    resetDesc: '內容、場景與風格都回到開頁時的範例（可以復原）。',
    resetConfirm: '全部重來',
  },
  keys: {
    edit: '編輯',
    view: '預覽',
    file: '檔案',
    save: '存成專案檔',
    replay: '重新播放',
    scene: (n: string) => `看「${n}」`,
  },
} as const;
