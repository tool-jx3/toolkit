/**
 * CoC 追逐面板的介面文字與日誌的寫法（繁中；用詞照 DESIGN.md 第 5 節與規格 D 項）。
 * 規則速查、說明與範例都是本站自己寫的，沒有照規則書或原作的文字翻譯。
 */
import type {
  Caller,
  Difficulty,
  Member,
  MvpStatus,
  Obstacle,
  Side,
  SpeedResult,
  Tier,
} from './model';

const LEVEL_NAME: Readonly<Record<Difficulty, string>> = {
  regular: '一般',
  hard: '困難',
  extreme: '極限',
};
const SIDE: Readonly<Record<Side, string>> = { pursuer: '追的一方', fleeing: '逃的一方' };
const SPEED_NAME: Readonly<Record<SpeedResult, string>> = {
  extreme: '極限成功',
  success: '成功',
  fail: '失敗',
};
const STATUS: Readonly<Record<MvpStatus, string>> = {
  active: '追逐中',
  caught: '被抓',
  out: '退出',
  escaped: '逃脫',
};
const KIND: Readonly<Record<Obstacle['kind'], string>> = { hazard: '險境', barrier: '障礙' };
const TIER: Readonly<Record<Tier, string>> = {
  full: 'DEX 全部',
  half: 'DEX 的一半',
  fifth: 'DEX 的五分之一',
};

const list = (names: readonly string[]) => names.join('、');
const diceText = (bonus: number) =>
  bonus > 0 ? `${bonus} 顆獎勵骰` : bonus < 0 ? `${-bonus} 顆懲罰骰` : '';
const rollText = (total: number | null, target: number | null) =>
  total === null
    ? ''
    : target === null
      ? `（擲出 ${total}）`
      : `（擲出 ${total}，要 ${target} 以下）`;

/** 編輯參與者時寫進日誌的欄位名稱 */
const FIELD: Readonly<Record<string, string>> = {
  name: '名字',
  side: '陣營',
  pc: '調查員',
  dex: 'DEX',
  mov: 'MOV',
  movAuto: 'MOV 自動算',
  speed: '速度檢定的值',
  chars: '屬性',
  age: '年齡',
  hp: 'HP',
  hpMax: 'HP 上限',
  build: '體格',
  buildMax: '體格上限',
  luck: '幸運',
  skills: '技能',
  tier: '沒有技能時',
  notes: '備註',
  rider: '搭乘',
  at: '地點',
  actions: '剩下的移動行動',
  debt: '欠下的行動',
  mvp: '移動點數',
  status: '狀態',
  wounded: '開始時重傷',
};

function fieldValue(k: string, m: Member, spot: string): string {
  switch (k) {
    case 'side':
      return SIDE[m.side];
    case 'pc':
      return m.pc ? '是' : '否';
    case 'movAuto':
    case 'wounded':
      return (m as unknown as Record<string, boolean>)[k] ? '開' : '關';
    case 'at':
      return spot;
    case 'tier':
      return TIER[m.tier];
    case 'status':
      return STATUS[m.status];
    case 'skills':
      return m.skills.map((s) => `${s.name} ${s.value}`).join('、') || '（無）';
    case 'chars':
      return (
        Object.entries(m.chars)
          .map(([a, b]) => `${a} ${b}`)
          .join('、') || '（無）'
      );
    case 'rider':
      return m.rider ? '有' : '不搭乘';
    default: {
      const v = (m as unknown as Record<string, unknown>)[k];
      return v === null || v === undefined || v === '' ? '（空白）' : String(v);
    }
  }
}

export const S = {
  title: 'CoC 追逐面板',
  undo: '復原',
  redo: '重做',
  level: LEVEL_NAME,
  side: SIDE,
  sideShort: { pursuer: '追', fleeing: '逃' } as Readonly<Record<Side, string>>,
  speed: SPEED_NAME,
  mvpStatus: STATUS,
  kind: KIND,
  tier: TIER,
  tabs: { files: '準備檔', rules: '速查' },
  mode: {
    standard: '標準規則',
    simple: '簡易規則',
    label: '規則',
    standardHint:
      '7 版規則書的追逐：速度檢定、依 DEX 的順序、移動行動、地點之間的險境與障礙、載具。',
    simpleHint:
      '《Keeper Companion》的選用規則：移動點數＝MOV，每個地點一個挑戰，失敗時失去 1D6 點、花幸運或孤注一擲。',
    locked: '追逐開始之後不能換規則（「重新開始」或「新的追逐」之後可以換）。',
  },
  usage: {
    intro:
      '這是《克蘇魯的呼喚》（Call of Cthulhu）7 版的追逐規則的輔助工具：KP 一邊跑團一邊記帳——誰在哪個地點、還有幾個行動、欠了幾個、前面有什麼險境。每一步都寫進日誌，都能復原。',
    steps: [
      '選規則：「標準規則」照規則書第 7 章，「簡易規則」是《Keeper Companion》的移動點數規則。',
      '加入參與者：調查員與 NPC、追的一方與逃的一方；常用的人物與載具存進卡庫，下次直接加。也可以貼上 CCFOLIA 的角色資料、讀入隊伍名單。',
      '排地點：每個地點可以寫朗讀文字；標準規則在地點之間放險境或障礙（也可以擲隨機險境），簡易規則在地點上寫挑戰。',
      '擲骰：每個檢定都可以「面板內擲」，或「複製指令」讓玩家在 CCFOLIA 擲、再把骰值填回來；KP 也可以直接按「通過」「失敗」。',
      '標準規則：填好速度檢定 → 開始追逐 → 輪到的人移動、通過險境、攻擊或使用戰技 → 大家都行動過了就「結束這一輪」。',
      '準備檔：地點、險境與 NPC 存成 JSON 下次再用；也讀得懂 coc-chase-manager 的檔案（第 1～3 版）。',
    ],
    note: '本工具是玩家自製的非官方工具；《克蘇魯的呼喚》是 Chaosium Inc. 的註冊商標。規則的正式內容請以手邊的規則書為準。',
  },
  keys: {
    play: '進行',
    edit: '編輯',
    file: '檔案',
    move: '移動（輪到的人）',
    endRound: '結束這一輪',
    save: '存成專案檔',
  },
  project: {
    fileName: 'CoC追逐面板',
    resetLabel: '全部重來',
    resetTitle: '全部重來？',
    resetDescription:
      '回到剛打開的樣子：範例的追逐「夜市巷弄的追逐」，卡庫也變回範例的三張卡（目前的參與者、地點、日誌與卡庫都會換掉；可以復原）。',
  },
  toast: {
    saved: '已存成專案檔',
    saveFailed: '存檔失敗',
    copied: '已複製',
    copyFailed: '複製失敗：瀏覽器不允許存取剪貼簿',
    cmdCopied: (cmd: string) => `已複製指令：${cmd}`,
    logCopied: '已複製日誌',
    cantLaunch: '要有追的一方與逃的一方，而且每個人（乘客除外）都要有速度檢定的結果。',
    cantBegin: '要有追的一方與逃的一方，而且移動點數都要大於 0。',
    escaped: (names: string[]) => `${list(names)} 直接逃掉了：不跑追逐`,
    tooSlow: (name: string) => `${name} 太慢，加入不了追逐`,
    noChallenge: '這個地點還沒有挑戰：先寫要擲什麼（例如「攀爬」「DEX」「幸運」）。',
    noTarget: '先填技能值（或屬性值）。',
    helpFailed: '沒辦法幫忙',
    removed: (name: string) => `已移除 ${name}`,
    addedToLibrary: (name: string) => `已把 ${name} 存進卡庫`,
    libraryFull: (n: number) => `卡庫最多 ${n} 張`,
    membersFull: (n: number) => `參與者最多 ${n} 人`,
    spotsFull: (n: number) => `地點最多 ${n} 個`,
    added: (names: string[], side: Side) => `${list(names)} 加入${SIDE[side]}`,
    example: '已載入範例追逐',
    newChase: '已開始新的追逐（卡庫留著）',
    noNpcTies: '沒有只由 NPC 組成的 DEX 同值',
  },
  spot: {
    defaultName: (n: number) => `地點 ${n}`,
    lastOne: '只剩一個地點，不能刪。',
    occupied: (names: string[]) => `${list(names)} 還在這個地點，先把人移開。`,
    title: '地點軌',
    add: '加一個地點',
    edit: (n: number, name: string) => `編輯地點 ${n}. ${name}`,
    dialogTitle: (n: number) => `地點 ${n}`,
    name: '名字',
    namePlaceholder: (n: number) => `空白＝地點 ${n}`,
    text: '朗讀文字',
    textHint: '跑到這裡時唸給玩家聽的描述（自己寫）。',
    check: '挑戰',
    checkHint: '技能名稱、屬性（DEX、STR…）或「幸運」。',
    alt: '或者（另一個挑戰）',
    altHint: '空白＝只有一個挑戰；填了時讓角色選擇要擲哪一個。',
    level: '難度',
    insertBefore: '在前面插入',
    insertAfter: '在後面插入',
    remove: '刪除這個地點',
    save: '儲存',
    empty: '還沒有地點：加一個，或開始追逐時自動補上。',
    here: '這裡的人',
    contact: '同一地點',
    gapAdd: (n: number) => `在地點 ${n} 之後放險境或障礙`,
    obstacleEdit: (n: number) => `地點 ${n} 之後：`,
    challengeShort: (check: string, level: Difficulty) =>
      check
        ? `挑戰：${check}${level === 'regular' ? '' : `（${LEVEL_NAME[level]}）`}`
        : '挑戰：還沒寫',
    removeConfirm: (label: string) => `刪除「${label}」？`,
    removeDesc:
      '這個地點與它之後的險境、障礙都會刪掉；站在上面的人留在同一個位置（也就是下一個地點）。',
    removeDescSimple: '這個地點與它的挑戰都會刪掉，後面的地點往前補。',
  },
  obstacle: {
    randomName: '隨機險境',
    dialogTitle: (label: string) => `「${label}」之後的險境或障礙`,
    kind: '種類',
    kindHint:
      '險境：擲過去就過了（失敗也會過，但要付出代價）；障礙：擋住去路，通過或打破才能前進。',
    name: '名字',
    namePlaceholder: '例：擁擠的人潮、上鎖的鐵門',
    skill: '要擲的技能',
    skillPlaceholder: '例：閃避、跳躍或攀爬',
    level: '難度',
    hp: '障礙的 HP',
    notes: '備註',
    place: '放置',
    remove: '拿掉',
    randomTitle: '隨機險境',
    randomHint:
      'D100：01～59 沒事、60 以上一般、85 以上困難、96 以上極限。原本的險境在「沒事」時留著。',
    env: '環境',
    envs: { normal: '一般', quiet: '安靜（1 顆獎勵骰）', danger: '特別危險（1 顆懲罰骰）' },
    roll: '擲隨機險境',
    chip: (ob: Obstacle) =>
      `${KIND[ob.kind]}：${ob.name || KIND[ob.kind]}${ob.kind === 'barrier' ? `（${ob.hp ?? 0}／${ob.hpMax ?? 0}）` : ob.level === 'regular' ? '' : `（${LEVEL_NAME[ob.level]}）`}`,
  },
  member: {
    unnamed: '無名氏',
    add: '加入參與者',
    join: '中途加入',
    edit: (name: string) => `編輯 ${name}`,
    addTitle: '加入參與者',
    joinTitle: '中途加入',
    name: '名字',
    side: '陣營',
    pc: '調查員（玩家的角色）',
    pcHint: '調查員的骰子通常由玩家在房間擲；NPC 的骰子由面板代擲。',
    type: '種類',
    person: '人物',
    vehicle: '載具',
    dex: 'DEX',
    mov: 'MOV',
    movAuto: '由屬性與年齡自動算',
    movAutoHint: (v: number | null) =>
      v === null ? '填了 STR、DEX、SIZ 才算得出來。' : `算出來是 ${v}。`,
    speed: '速度檢定的值',
    speedHint: '通常是 CON；載具是駕駛的技能值。',
    speedVehicle: '駕駛的技能值（速度檢定）',
    dexVehicle: '駕駛的 DEX',
    hp: 'HP',
    hpMax: 'HP 上限',
    build: '體格',
    buildMax: '體格上限',
    luck: '幸運',
    age: '年齡',
    chars: '屬性（選填）',
    charsHint: '算 MOV、擲屬性挑戰時用。',
    rider: '搭乘的載具',
    riderNone: '不搭乘',
    riderHint: '乘客不擲速度檢定，跟著載具移動，每輪有一個行動。',
    skills: '技能',
    skillsHint: '閃避、攀爬、跳躍、駕駛等由 KP 填；險境與挑戰會照名稱找。',
    skillName: '技能名稱',
    skillValue: '技能值',
    skillAdd: '加一項技能',
    skillRemove: (name: string) => `移除技能 ${name || '（未命名）'}`,
    quickSkills: ['閃避', '攀爬', '跳躍', '游泳', '投擲', '潛行', '汽車駕駛', '導航', '偵查'],
    tier: '沒有這項技能時（NPC）',
    tierHint: '怪物、NPC 沒有要擲的技能（險境、挑戰）時用 DEX 代替。',
    notes: '備註',
    notesPlaceholder: '例：小刀 40%、跛腳',
    wounded: '開始時就有重傷（移動點數減半）',
    overrides: 'KP 直接改（進行中）',
    at: '地點',
    actions: '這一輪剩下的移動行動',
    debt: '欠下的行動',
    mvp: '移動點數',
    status: '狀態',
    joinAt: '從哪個地點加入',
    joinResult: '速度檢定',
    joinRoll: 'NPC：面板代擲',
    saveToLibrary: '同時存進卡庫',
    ok: '加入',
    save: '儲存',
    cancel: '取消',
    menu: (name: string) => `${name} 的選單`,
    moveUp: '往前一位',
    moveDown: '往後一位',
    remove: '移除…',
    removeTitle: (name: string) => `移除 ${name}？`,
    removeDesc: '這個人離開追逐（移動行動不重算）。可以復原。',
    toLibrary: '存進卡庫',
    wound: '重傷（移動點數減半）',
    help: '幫忙倒下的同伴…',
    adjust: '調整…',
    now: '▶ 現在',
    acted: '行動過了',
    investigator: '調查員',
    npc: 'NPC',
    stat: {
      dex: 'DEX',
      mov: 'MOV',
      actions: '行動',
      debt: '欠',
      hp: 'HP',
      build: '體格',
      speed: '速度檢定',
      mvp: '移動點數',
      at: '地點',
      luck: '幸運',
      penalty: '下一個挑戰',
    },
    tags: {
      rider: (car: string, ready: boolean | null) =>
        `搭乘 ${car}${ready === null ? '' : ready ? '（行動還沒用）' : '（行動用掉了）'}`,
      contact: '同一地點',
      delayed: '延後',
      maybe: '可能逃掉',
      wrecked: '無法駕駛',
      impaired: '受損：1 顆懲罰骰',
      pedal: (n: number) => `全速前進中：險境 ${n} 顆懲罰骰`,
    },
    benched: '開始時被甩開的追的一方',
    tooSlow: '太慢、加入不了的',
    escaped: '直接逃掉的',
    nudgeBack: (name: string) => `${name} 往後一個地點`,
    nudgeForward: (name: string) => `${name} 往前一個地點`,
    penaltyNext: (n: number) => `${n} 顆懲罰骰`,
  },
  order: {
    title: '行動順序',
    titleSimple: '參與者',
    empty: '還沒有參與者：加入參與者、從卡庫加入，或載入範例。',
    fromLibrary: '從卡庫加入',
  },
  setup: {
    title: '開始前',
    speedTitle: '速度檢定',
    speedHint:
      '每個人（乘客除外）擲速度檢定（通常是 CON，載具用駕駛）：極限成功 MOV＋1、失敗 MOV－1。',
    rider: (car: string) => `搭乘 ${car}，不擲速度檢定`,
    noCar: '搭乘的載具不在名單裡',
    range: '開始的距離',
    ranges: { 2: '2 個地點（一般）', 1: '1 個地點（很近）' },
    startAt: '最後面的追的人從地點幾出發',
    launch: '開始追逐',
    launchHint: '比逃的一方最慢的人還慢的追的人會被甩開；一對一而逃的人比較快時直接逃掉。',
    headStart: '逃的一方先跑了一段',
    headStartHint: '追的一方第一個挑戰 1 顆懲罰骰。',
    hardFrom: '從地點幾起，新的地點預設困難',
    hardFromHint: '0＝不用（每個地點預設一般，KP 自己調）。',
    begin: '開始追逐',
    beginHint: '大家從地點 1 出發，移動點數＝MOV（開始時重傷減半）。',
    needBoth: '還要有追的一方與逃的一方。',
    needSpeed: (names: string[]) => `還沒有速度檢定的結果：${list(names)}`,
  },
  status: {
    setup: '準備中',
    round: (n: number) => `第 ${n} 輪`,
    turn: (name: string) => `輪到：${name}`,
    allActed: '這一輪大家都行動過了',
    over: '追逐結束',
    endRound: '結束這一輪',
    endChase: '結束追逐',
    endTitle: '結束追逐？',
    endDesc: '之後不能再移動或結束這一輪（可以復原）。',
    restart: '重新開始',
    restartTitle: '重新開始？',
    restartDesc: '同樣的人與地點，大家回到地點 1、移動點數回滿，回到準備中（日誌留著，可以復原）。',
    restartStd: '回到準備中',
    restartStdTitle: '回到準備中？',
    restartStdDesc:
      '同樣的人與地點，速度檢定的結果、行動與欠下的行動都清掉，被甩開的追的人回到名單（日誌留著，可以復原）。',
    sudden: '突發險境',
    suddenNext: (c: Caller | null) =>
      `下一個由${c === null ? '誰都可以' : c === 'keeper' ? ' KP ' : '玩家'}提出`,
    keeperCalls: 'KP 提出',
    playersCalls: '玩家提出',
    suddenHint: '突發險境由兩邊輪流提出（一開始誰都可以）。',
    mode: (m: string) => `規則：${m}`,
  },
  alerts: {
    tie: (names: string[]) => `DEX 同值：${list(names)}`,
    tieHint: '只有 NPC 時可以擲對抗 DEX；有調查員時由玩家擲、KP 排順序，或保持目前的順序。',
    rollTie: '擲對抗 DEX',
    keepTie: '保持這個順序',
    maybe: (names: string[]) => `可能逃掉：${list(names)}（比追的一方最快的人還快）`,
    tooSlow: (names: string[]) => `太慢、加入不了：${list(names)}`,
    escaped: (names: string[]) => `直接逃掉了：${list(names)}——不跑追逐。`,
  },
  turn: {
    title: (name: string) => `▶ ${name} 的回合`,
    actions: (left: number, total: number) => `移動行動：剩 ${left}／每輪 ${total}`,
    debt: (n: number) => `欠 ${n} 個行動（下一輪先還）`,
    move: '移動',
    moveHint: '1 個移動行動，到下一個地點。',
    floorIt: (n: number) => `全速 ${n}`,
    floorItTitle: '全速前進',
    floorItHint:
      '1 個移動行動走 2～5 個地點：2～3 個險境 1 顆懲罰骰、4～5 個 2 顆（乘客導航成功少 1 顆）；碰到險境停下。',
    ahead: (ob: Obstacle) => `前面的${KIND[ob.kind]}：${ob.name || KIND[ob.kind]}`,
    aheadInfo: (ob: Obstacle) =>
      `技能：${ob.skill || '—'}・難度：${LEVEL_NAME[ob.level]}${ob.kind === 'barrier' ? `・HP ${ob.hp ?? 0}／${ob.hpMax ?? 0}` : ''}`,
    cautious: '謹慎通過（每顆獎勵骰 1 個行動）',
    cautiousOptions: ['不用', '1 顆', '2 顆'],
    pedalNote: (n: number) => `全速前進中：這個險境 ${n} 顆懲罰骰，通過時不另外花行動、繼續走完。`,
    impairedNote: '載具受損：1 顆懲罰骰。',
    lost: '失敗時失去的行動',
    lostHint: '空白＝擲 1D3（障礙失敗預設不失去行動，停在原地）。',
    damage: '失敗時的傷害',
    damageHint: '載具扣體格，其他扣 HP。',
    pass: '通過',
    fail: '失敗',
    suggested: '照擲骰的結果',
    smashTitle: '打破障礙',
    smashDamage: '對障礙的傷害',
    smash: '打破',
    ram: (build: number) => `衝撞（${build}D10）`,
    ramHint: '載具每 1 點體格擲 1D10，1 個移動行動。',
    conflict: '衝突',
    target: '對象',
    noTarget: '沒有對象',
    attack: '攻擊',
    attackHint: '1 個移動行動；命中與傷害照戰鬥規則擲。',
    maneuverTitle: '戰技成功',
    maneuverLost: '對象失去的行動',
    maneuverLostHint: '空白＝擲 1D3。',
    maneuverDamage: '對象受到的傷害',
    maneuver: '戰技成功',
    other: '其他行動',
    otherPlaceholder: '例：開槍、開鎖、施法',
    otherDo: '執行',
    delay: '延後行動',
    delayHint: '這一輪排到最後再行動。',
    navigateTitle: (car: string) => `幫 ${car} 導航（偵查或導航）`,
    navigateHint: '成功時載具下一次全速前進少 1 顆懲罰骰；用掉這一輪的行動。',
    navOk: '導航成功',
    navFail: '導航失敗',
    riderUsed: '這一輪的行動用掉了。',
    allActed: '這一輪大家都行動過了：準備好就按「結束這一輪」。',
    over: '追逐結束了。',
  },
  roll: {
    target: '技能值',
    bonus: '獎勵骰／懲罰骰',
    bonusOptions: {
      '-2': '懲罰 2',
      '-1': '懲罰 1',
      '0': '無',
      '1': '獎勵 1',
      '2': '獎勵 2',
    } as Record<string, string>,
    roll: '面板內擲',
    copy: '複製指令',
    copyAria: (cmd: string) => `複製指令 ${cmd}`,
    external: '外部的骰值',
    externalHint: '玩家在 CCFOLIA 擲出的值（1～100）',
    fill: '填入',
    result: (value: number, level: string, pass: boolean | null) =>
      `${value}：${level}${pass === null ? '' : pass ? ' → 通過' : ' → 失敗'}`,
    standIn: (tier: string) => `沒有這項技能：用 ${tier}`,
    noValue: '找不到技能值：自己填。',
    pcHint: '調查員：通常複製指令讓玩家擲，再填入骰值。',
  },
  mvp: {
    status: STATUS,
    allEscaped: (names: string[]) => `追的一方都退出了：${list(names)} 逃脫。`,
    over: (caught: string[], escaped: string[]) => {
      const parts = [
        caught.length ? `${list(caught)} 被抓` : '',
        escaped.length ? `${list(escaped)} 逃脫` : '',
      ].filter(Boolean);
      return `追逐結束：${parts.join('；') || '逃的一方都不在了'}。`;
    },
    endedByKeeper: 'KP 結束了追逐。',
    helpErrors: {
      missing: '找不到這兩個人。',
      helperOut: (n: string) => `${n} 已經不在追逐中。`,
      otherSide: '只能幫同一邊的人。',
      fine: (n: string) => `${n} 還有移動點數，不用幫。`,
      escaped: (n: string) => `${n} 已經逃脫了。`,
      tooFew: (n: string) => `${n} 的移動點數不夠（要 2 點：付 1 點、自己留 1 點）。`,
    },
    challenge: '這個地點的挑戰',
    useAlt: '改擲另一個',
    which: '要擲哪一個',
    shooting: '邊跑邊開槍（1 顆懲罰骰）',
    extraBonus: '另外的獎勵骰／懲罰骰',
    nextPenalty: (n: number) => `這次有 ${n} 顆懲罰骰（先跑了一段或幫過同伴）。`,
    pushedTitle: (label: string) => `孤注一擲：再擲一次${label}`,
    pushedHint: '失敗就退出追逐（逃的人被抓）。',
    failedTitle: (name: string, label: string) => `${name} 沒通過${label}`,
    failedRoll: (total: number | null, target: number | null) => rollText(total, target),
    loseRoll: '失去 1D6 移動點數（擲骰）',
    loseValue: '外部擲的 1D6',
    loseFill: '失去這麼多',
    luck: (n: number) => `花 ${n} 點幸運通過`,
    luckHave: (n: number | null) => (n === null ? '（幸運沒填：不扣）' : `（目前 ${n}）`),
    luckShort: '幸運不夠',
    noLuck: '這次不能花幸運（幸運檢定、孤注一擲、或沒有骰值）。',
    push: '孤注一擲',
    pushHint: '只有技能可以；再失敗就退出追逐。',
    skip: '這一回合不移動',
    skipPlaceholder: '理由（例：躲起來、回頭打）',
    helpTitle: '幫忙倒下的同伴',
    helpDesc:
      '幫忙的人付 1 點移動點數（至少要有 2 點），下一個挑戰 1 顆懲罰骰；同伴以 1 點回到追逐。',
    helper: '幫忙的人',
    ally: '倒下的同伴',
    helpOk: '幫忙',
    adjustTitle: (name: string) => `調整 ${name}`,
    outcome: '結果',
  },
  files: {
    title: '準備檔與隊伍名單',
    prepName: (title: string) => `CoC追逐準備檔_${title || '未命名'}`,
    partyName: 'CoC追逐隊伍名單',
    savePrep: '存成準備檔',
    savePrepHint: '地點、朗讀文字、險境與障礙、挑戰與 NPC（不存位置、輪數與日誌，可以一直重用）。',
    saveParty: '存成隊伍名單',
    savePartyHint: '目前的調查員（不存陣營，讀入時選）。',
    open: '讀入準備檔或隊伍名單…',
    openHint: '本站存的 JSON，或 coc-chase-manager 的檔案（第 1～3 版）；最大 1 MB。',
    saved: (name: string) => `已下載 ${name}`,
    importFailed: '讀不進來',
    errors: {
      json: '不是 JSON 檔。',
      shape: '看不懂這個檔：不是準備檔或隊伍名單。',
      newer: (v: string) => `這個檔是比較新的版本（${v}），這一版的面板讀不了。`,
      version: (v: string) => `不認得的版本：${v}`,
      'bad-member': (detail: string) =>
        `參與者的資料不完整（名字；DEX、MOV、速度檢定的值要是整數；陣營只能是追或逃）${detail ? `：${detail}` : ''}`,
      'bad-spot': (detail: string) => `地點或險境的資料不對${detail ? `：${detail}` : ''}`,
      'too-many': (n: string) => `項目太多（${n}）。`,
      big: '檔案超過 1 MB。',
      read: '讀檔失敗。',
      emptyParty: '名單裡沒有人。',
    },
    partyHow: (n: number) => `${n} 位調查員加入哪一邊？`,
    partyHowDesc: '隊伍名單不存陣營，每次讀入時選。',
    partyRunning: '追逐進行中：用「中途加入」一位一位加。',
    partyAdded: (n: number, side: Side) => `加入了 ${n} 位（${SIDE[side]}）`,
    prepConfirm: (t: string) => `讀入「${t}」？`,
    prepConfirmDesc: (spots: number, people: number, source: 'toolkit' | 'manager') =>
      `目前的參與者、地點與日誌會換掉（卡庫留著，可以復原）。檔案裡有 ${spots} 個地點、${people} 位參與者${source === 'manager' ? '（coc-chase-manager 的檔案）' : ''}。`,
    prepOk: '讀入',
    prepLoaded: (spots: number, people: number) => `讀入了 ${spots} 個地點、${people} 位參與者`,
    exampleTitle: '範例',
    example: '載入範例追逐',
    exampleHint: '夜市巷弄的追逐：六個地點、兩位調查員與三個追的人（本站自己寫的）。',
    exampleConfirm: '載入範例追逐？',
    exampleDesc: '目前的參與者、地點與日誌會換掉（卡庫留著，可以復原）。',
    newChase: '新的追逐',
    newChaseHint: '清空參與者、地點與日誌，卡庫留著。',
    newChaseConfirm: '開始新的追逐？',
    newChaseDesc: '參與者、地點與日誌清空（卡庫留著，可以復原）。',
    titleLabel: '追逐的名稱',
    titlePlaceholder: '例：夜市巷弄的追逐',
  },
  library: {
    title: '卡庫',
    hint: '常用的人物與載具存在這裡，下次直接加進追逐（存在瀏覽器與專案檔裡）。',
    empty: '卡庫是空的。',
    newPerson: '新增人物',
    newVehicle: '新增載具',
    paste: '貼上 CCFOLIA 的角色資料…',
    addPursuer: '追',
    addFleeing: '逃',
    addAria: (name: string, side: Side) => `${name} 加入${SIDE[side]}`,
    join: '中途加入…',
    edit: '編輯…',
    duplicate: '複製一張',
    remove: '刪除',
    removeTitle: (name: string) => `從卡庫刪除 ${name}？`,
    removeDesc: '只刪卡庫的卡，追逐裡的人不受影響（可以復原）。',
    menu: (name: string) => `${name} 的選單`,
    summary: (dex: number, mov: number, speed: number) =>
      `DEX ${dex}・MOV ${mov}・速度檢定 ${speed}`,
    vehicleSummary: (mov: number, build: number | null) => `MOV ${mov}・體格 ${build ?? '—'}`,
    cardTitle: (name: string | null, vehicle: boolean) =>
      name ? `編輯卡：${name}` : vehicle ? '新增載具' : '新增人物',
    copySuffix: '（複製）',
    ccfoliaTitle: '貼上 CCFOLIA 的角色資料',
    ccfoliaDesc:
      '在本站的「CoC 角色卡」或「CoC NPC 產生器」按「複製 CCFOLIA 角色」（或在 CCFOLIA 複製角色），貼在下面：名字、HP、幸運、屬性、MOV 與聊天面板的技能會讀進卡庫。',
    ccfoliaLabel: '角色資料（JSON）',
    ccfoliaOk: '讀進卡庫',
    ccfoliaErrors: {
      syntax: '不是 JSON：請貼上整段複製的內容。',
      empty: '讀不到角色：名字、狀態、參數與聊天面板都是空的。',
      root: '看不懂：不是 CCFOLIA 的角色資料。',
      kind: '看不懂：不是 CCFOLIA 的角色資料（kind 不是 character）。',
      data: '看不懂：角色資料是空的。',
    } as Record<string, string>,
    ccfoliaDone: (name: string, skills: number) => `已把 ${name} 存進卡庫（技能 ${skills} 項）`,
    ccfoliaCut: (total: number, kept: number) =>
      `技能共 ${total} 項，讀了 ${kept} 項（追逐常用的優先，其餘依技能值高到低）。`,
  },
  rules: {
    title: '規則速查',
    note: '本站自己整理的要點，不是規則書的原文；細節與例外請看手邊的 7 版規則書（第 7 章）與《Keeper Companion》。',
    standard: [
      {
        title: '速度檢定與開始',
        items: [
          '每個人（乘客除外）擲速度檢定：通常是 CON，開車的人擲駕駛。極限成功（含大成功）MOV＋1，一般或困難成功不變，失敗 MOV－1。',
          '一對一而逃的人調整後的 MOV 比追的人高：直接甩掉，不用跑追逐。',
          '一群人時，比追的一方最快的人還快的逃的人「可能逃掉」，由 KP 判斷；比逃的一方最慢的人還慢的追的人跟不上，被甩開。',
          '站位：最慢的追的人在起點，其他追的人照 MOV 差往前；逃的一方最慢的人在追的一方最前面那個人前方 2 個地點（很近時 1 個），其他逃的人照 MOV 差往前。',
        ],
      },
      {
        title: '每一輪',
        items: [
          '移動行動：每輪 1 個，再加上「自己的 MOV − 開始時最慢的 MOV」。中途有人離開不重算。',
          '順序：DEX 高的先。DEX 一樣時擲對抗 DEX（或由 KP 排）；可以延後到這一輪的最後。',
          '移動 1 個地點花 1 個移動行動。行動不夠付時欠下來，下一輪先還。',
          '大家都行動過了，這一輪結束；下一輪移動行動重新算。',
        ],
      },
      {
        title: '險境與障礙',
        items: [
          '險境：擲 KP 指定的技能（例如閃避、攀爬、跳躍）。想小心一點時，每多花 1 個行動得 1 顆獎勵骰（最多 2 顆）。',
          '險境失敗照樣通過，但失去 1D3 個行動（KP 可以改）、可能受傷；不夠的行動欠下來。',
          '障礙：失敗就過不去，停在原地。可以花 1 個行動攻擊障礙，HP 歸零就打破；載具衝撞時每 1 點體格擲 1D10。',
          '隨機險境：D100，01～59 沒事、60～84 一般、85～95 困難、96～100 極限；安靜的環境 1 顆獎勵骰、特別危險的 1 顆懲罰骰。',
          '突發險境：KP 與玩家輪流提出，讓追逐多一點變化。',
        ],
      },
      {
        title: '衝突',
        items: [
          '攻擊與戰技都要花 1 個移動行動；近戰要在同一個地點，射擊看武器的射程。',
          '戰技成功時，對象像險境失敗一樣失去行動（預設 1D3）或受傷，不用移動。',
          '其他事（開鎖、施法、停下來開槍）也是 1 個移動行動。',
        ],
      },
      {
        title: '載具',
        items: [
          '載具有自己的 MOV 與體格；速度檢定擲駕駛。',
          '全速前進：1 個移動行動走 2～5 個地點；走 2～3 個時這一路的險境 1 顆懲罰骰、4～5 個 2 顆；碰到險境先停下來處理。',
          '體格剩一半以下時駕駛 1 顆懲罰骰；歸零就無法駕駛。險境失敗的傷害扣體格。',
          '乘客不擲速度檢定、跟著載具移動，每輪有 1 個行動（例如幫忙導航：成功時下一次全速前進少 1 顆懲罰骰）。',
        ],
      },
      {
        title: '中途加入',
        items: [
          '晚到的人擲速度檢定，從 KP 指定的地點加入。',
          '比逃的一方最慢的人還慢的追的人跟不上。',
          '成為新的最慢的人時，每個人的移動行動跟著增加（已經用掉的照樣用掉）。',
        ],
      },
    ],
    simple: [
      {
        title: '簡易規則（移動點數）',
        items: [
          '每人的移動點數＝MOV；開始時有重傷的減半。',
          '大家從地點 1 出發。每一輪逃的一方先、追的一方後，各自 DEX 高的先。',
          '每個地點一個挑戰：技能、屬性或幸運，難度由 KP 定（一般、困難、極限）。',
          '成功：前進到下一個地點。',
          '失敗：三選一——失去 1D6 移動點數（還有點數就照樣前進）、花幸運補到成功、孤注一擲（只有技能可以；再失敗就退出）。',
          '移動點數歸零：逃的人被抓，追的人退出。追的一方都退出時，還在跑的逃的人逃脫。',
        ],
      },
      {
        title: '選用的做法',
        items: [
          '逃的一方先跑了一段：追的一方第一個挑戰 1 顆懲罰骰。',
          '邊跑邊開槍：這個挑戰 1 顆懲罰骰。',
          '幫忙倒下的同伴：付 1 點移動點數，同伴以 1 點回到追逐；幫忙的人下一個挑戰 1 顆懲罰骰。',
          '追逐中受了重傷：移動點數減半。',
          '怪物沒有挑戰的技能時，用 DEX 的全部、一半或五分之一。',
        ],
      },
    ],
  },
  check: {
    speedLabel: '速度檢定',
    opposedDex: '對抗 DEX',
    lostActions: (name: string) => `${name} 失去的行動`,
    ram: (name: string) => `${name} 衝撞障礙`,
    mvpLabel: (check: string, level: Difficulty) =>
      level === 'regular' ? `「${check}」` : `「${check}」（${LEVEL_NAME[level]}）`,
    mvpLoss: (name: string) => `${name} 失去的移動點數`,
  },
  dice: {
    title: '擲骰',
    d100Title: '百分骰',
    label: '名稱',
    labelPlaceholder: '例：Peter 的跳躍',
    target: '目標值',
    roll: '擲 D100',
    standInTitle: '用屬性代替（怪物沒有技能時）',
    standIn: '屬性值',
    full: '全部',
    half: '一半',
    fifth: '五分之一',
    sumTitle: 'NdM',
    count: '骰子數',
    sides: '面數',
    rollSum: '擲骰',
    hint: '結果寫進日誌。',
  },
  log: {
    title: '日誌',
    copy: '複製日誌',
    empty: '還沒有紀錄。',
    showAll: (n: number) => `顯示全部（${n} 行）`,
    showLess: '只顯示最近的',
    roundLabel: (n: number) => (n ? `第 ${n} 輪` : '準備'),
    textHead: (title: string, mode: string) => `【${title || 'CoC 追逐'}】${mode}`,
    check: (c: {
      who: string;
      label: string;
      need: Difficulty | null;
      target: number;
      bonus: number;
      value: number;
      detail: string;
      level: string;
      pass: boolean | null;
      external: boolean;
    }) =>
      `${c.who}：${c.label}${c.need && c.need !== 'regular' ? `（${LEVEL_NAME[c.need]}）` : ''} D100 對 ${c.target}${c.bonus ? `（${diceText(c.bonus)}）` : ''}：${c.value}${c.detail ? `［${c.detail}］` : ''} ${c.level}${c.pass === null ? '' : c.pass ? ' → 通過' : ' → 失敗'}${c.external ? '（外部的骰值）' : ''}`,
    sum: (label: string, n: number, s: number, total: number, each: number[]) =>
      `${label ? `${label}：` : ''}${n}D${s}＝${total}${n > 1 ? `（${each.join('＋')}）` : ''}`,
    spotAdded: (label: string) => `加了地點「${label}」`,
    spotEdited: (no: number, label: string) => `地點 ${no} 改成「${label}」`,
    spotRemoved: (label: string) => `刪掉地點「${label}」`,
    obstaclePlaced: (ob: Obstacle, label: string) =>
      `在「${label}」之後放了${KIND[ob.kind]}「${ob.name || KIND[ob.kind]}」`,
    obstacleRemoved: (ob: Obstacle, label: string) =>
      `拿掉「${label}」之後的${KIND[ob.kind]}「${ob.name || KIND[ob.kind]}」`,
    randomObstacle: (label: string, bonus: number, value: number, level: Difficulty | null) =>
      `「${label}」之後的隨機險境${bonus ? `（${diceText(bonus)}）` : ''}：D100＝${value}，${level ? `${LEVEL_NAME[level]}的險境` : '沒事'}`,
    joined: (name: string, side: Side) => `${name}（${SIDE[side]}）加入`,
    left: (name: string) => `${name} 離開追逐`,
    getOff: (name: string, car: string) => `${name} 離開 ${car}（不再是乘客）`,
    speed: (name: string, r: SpeedResult, mov: number) =>
      `${name} 的速度檢定：${SPEED_NAME[r]}，MOV ${mov}`,
    escapedAtStart: (names: string[]) => `${list(names)} 比追的人快，直接逃掉了（不跑追逐）`,
    mayEscape: (names: string[]) => `${list(names)} 可能逃掉`,
    leftBehind: (name: string) => `${name} 太慢，被甩開了`,
    launched: (range: number) => `追逐開始（距離 ${range} 個地點）`,
    tooSlow: (name: string) => `${name} 太慢，加入不了`,
    newSlowest: (name: string) => `${name} 是新的最慢的人：每個人的移動行動跟著加`,
    placed: (name: string, label: string) => `${name} 放到「${label}」`,
    actionsSet: (name: string, n: number) => `${name} 這一輪剩下的移動行動改成 ${n}`,
    debtSet: (name: string, n: number) => `${name} 欠下的行動改成 ${n}`,
    buildSet: (name: string, n: number) => `${name} 的體格改成 ${n}`,
    edited: (name: string, keys: string[], m: Member, spot: string) =>
      `${name} 的資料改了：${keys.map((k) => `${FIELD[k] ?? k} ${fieldValue(k, m, spot)}`).join('、')}`,
    order: (names: string[]) => `行動順序：${list(names)}`,
    tieKept: (names: string[]) => `DEX 同值照目前的順序：${list(names)}`,
    noNpcTies: '沒有只由 NPC 組成的 DEX 同值可以擲',
    delay: (name: string) => `${name} 延後行動`,
    owe: (n: number) => `，欠 ${n} 個行動`,
    moved: (name: string, label: string) => `${name} 移動 → ${label}`,
    floorIt: (name: string, dist: number, penalty: number, owe: string, label: string) =>
      `${name} 全速前進 ${dist} 個地點（險境 ${penalty} 顆懲罰骰）${owe} → ${label}`,
    navigate: (name: string, car: string, ok: boolean) =>
      ok
        ? `${name} 幫 ${car} 導航成功：下一次全速前進少 1 顆懲罰骰`
        : `${name} 幫 ${car} 導航，沒幫上忙`,
    lose: (n: number) => `，失去 ${n} 個行動`,
    buildHit: (dmg: number, left: number) => `，體格 −${dmg}（剩 ${left}）`,
    hpHit: (dmg: number, left: number) => `，HP −${dmg}（剩 ${left}）`,
    cross: (name: string, ob: Obstacle, ok: boolean, bonus: number) =>
      `${name} ${ok ? '通過' : '沒通過'}${KIND[ob.kind]}「${ob.name || KIND[ob.kind]}」${bonus ? `（謹慎：${bonus} 顆獎勵骰）` : ''}`,
    smash: (name: string, dmg: number, bar: Obstacle, broken: boolean) =>
      `${name} 對障礙「${bar.name || KIND.barrier}」造成 ${dmg} 點傷害（剩 ${bar.hp ?? 0}／${bar.hpMax ?? 0}）${broken ? '，打破了' : ''}`,
    attack: (name: string, target: string) => `${name} 攻擊 ${target}`,
    other: (name: string, note: string) => `${name}：${note}`,
    maneuver: (name: string, target: string) => `${name} 對 ${target} 的戰技成功`,
    sudden: (c: Caller) => `${c === 'keeper' ? 'KP' : '玩家'}提出突發險境`,
    round: (n: number) => `第 ${n} 輪開始`,
    over: '追逐結束',
    backToSetup: '回到準備中：同樣的人與地點重新開始',
    mode: (m: string) => `規則改成${m}`,
    mvpJoined: (name: string, side: Side, mvp: number, wounded: boolean) =>
      `${name}（${SIDE[side]}）加入，移動點數 ${mvp}${wounded ? '（重傷減半）' : ''}`,
    mvpBegin: (label: string, headStart: boolean) =>
      `第 1 輪在「${label}」開始${headStart ? '；逃的一方先跑了一段：追的一方第一個挑戰 1 顆懲罰骰' : ''}`,
    mvpPass: (name: string, label: string, total: number | null, target: number | null) =>
      `${name} 通過${label}${rollText(total, target)}`,
    mvpFail: (name: string, label: string, total: number | null, target: number | null) =>
      `${name} 沒通過${label}${rollText(total, target)}`,
    mvpPushFail: (name: string, label: string, total: number | null, target: number | null) =>
      `${name} 孤注一擲又沒通過${label}${rollText(total, target)}`,
    mvpLose: (name: string, n: number, before: number, after: number) =>
      `${name} 失去 ${n} 點移動點數（${before} → ${after}）${after > 0 ? '，照樣前進' : ''}`,
    caught: (name: string) => `${name} 被抓到了！`,
    dropOut: (name: string) => `${name} 退出追逐`,
    mvpLuck: (name: string, n: number, left: number | null) =>
      `${name} 花 ${n} 點幸運通過${left === null ? '' : `（幸運剩 ${left}）`}`,
    mvpPush: (name: string, label: string) =>
      `${name} 孤注一擲：再擲一次${label}（失敗就退出追逐）`,
    mvpSkip: (name: string, reason: string) =>
      `${name} 這一回合不移動${reason ? `：${reason}` : ''}`,
    mvpHelp: (h: string, a: string) =>
      `${h} 幫忙 ${a}：${a} 以 1 點移動點數回到追逐；${h} 付 1 點，下一個挑戰 1 顆懲罰骰`,
    mvpWound: (name: string, before: number, after: number) =>
      `${name} 受了重傷：移動點數 ${before} → ${after}`,
    mvpAdjust: (name: string, mvp: number, label: string, st: MvpStatus) =>
      `KP 調整 ${name}：移動點數 ${mvp}、${label}、${STATUS[st]}`,
    mvpNudge: (name: string, delta: number, label: string) =>
      `KP 把 ${name} 往${delta > 0 ? '前' : '後'}挪到「${label}」`,
    mvpRestart: '重新開始：大家回到地點 1，移動點數回滿',
    loaded: (title: string) => `讀入準備檔「${title}」`,
    party: (names: string[], side: Side) => `讀入隊伍名單：${list(names)}（${SIDE[side]}）`,
    fromCcfolia: (name: string) => `從 CCFOLIA 的角色資料加入 ${name}`,
  },
} as const;
