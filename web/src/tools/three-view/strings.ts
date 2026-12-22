/** 介面文字（用詞照 DESIGN.md 第 5 節）。 */
import type { EmptyReason } from './raster';
import type { FaceId } from './views';

const FACE: Record<FaceId, string> = { front: '正面', side: '側面', top: '上面' };

/**
 * 角度的說法：「右 45°・上 30°」（從正面往右走 45°、往上 30°）；0° 時只寫「正前方」「平視」。
 * 自給自足：玩家的 HTML 也用 `toString()` 放進去，不可以用到函式外面的東西。
 */
export function angleText(yaw: number, pitch: number): string {
  const y = Math.round(yaw);
  const p = Math.round(pitch);
  const across = y === 0 ? '正前方' : y > 0 ? `右 ${y}°` : `左 ${-y}°`;
  const rise = p === 0 ? '平視' : p > 0 ? `上 ${p}°` : `下 ${-p}°`;
  return `${across}・${rise}`;
}

export const S = {
  face: FACE,
  undo: '復原',
  redo: '重做',

  usage: {
    lead: '一個立體，從正面、側面、上面看是三個不同的圖。做成解謎道具：玩家要自己轉到對的角度，才看得到密碼、符號或名字。',
    steps: [
      '「圖案」：三個面各放文字、符號、圖片或自己畫的格子；也可以只用兩面。',
      '「立體」：決定解析度。看預覽下面三個方向的一致率，太低時照提示改圖案。',
      '「外觀」：顏色、材質、光與背景。',
      '「謎題」：決定開頭的角度（謎面）、寫 GM 的備註，要的話加上答案。',
      '匯出：貼到 CCFOLIA 用動圖，讓玩家自己轉用「玩家的 HTML」，GM 自己留「解答圖」。',
    ],
    notesTitle: '怎麼做得像',
    notes: [
      '粗的筆畫、實心的圖最好做；細的字、很多字擠在一起會互相擋到。',
      '三個圖都「撐滿」時最容易湊起來：正面和側面一樣高、正面和上面一樣寬。',
      '側面是從右邊看：把立體往左轉 90° 看到的那一面。',
      '答案鎖在玩家的 HTML 裡只是演出，不是保密：短的答案一個一個試就試得出來。',
    ],
    source: '圖片只在這個瀏覽器裡處理，不會上傳。',
  },

  keys: {
    edit: '編輯',
    view: '預覽',
    file: '檔案',
    riddle: '看謎面角度',
    face: (f: FaceId) => `看${FACE[f]}`,
    play: '播放／停止動作',
    orbit: '（點預覽後）換看的位置，Shift 加快',
    zoom: '（點預覽後）放大、縮小',
    home: '（點預覽後）回到謎面角度',
    save: '存成專案檔',
  },

  project: {
    name: '三視錯視立體',
    invalid: '這個專案檔的內容讀不出來。',
    notSaved: '圖片存不進這個瀏覽器：現在可以用，重新整理之後就不見了。',
    missing: (n: number) => `有 ${n} 張圖片不在專案檔裡，要重新放。`,
    settingsNotSaved: '設定存不進這個瀏覽器，離開前請先存成專案檔。',
    saved: '已存成專案檔',
    failed: '存不成專案檔',
    resetTitle: '全部重來？',
    resetText: '回到一開始的內容；開頭的畫面上可以回到現在這份作業。',
    resetLabel: '全部重來…',
  },

  start: {
    eyebrow: '三視錯視立體',
    title: '要藏什麼在立體裡？',
    lead: '選一個範本再換成自己的字，或從兩個字一個符號開始。',
    steps: ['選範本', '換圖案', '匯出'],
    blank: '從「真、相、眼睛」開始',
    gallery: '範本',
  },

  tabsLabel: '設定分類',
  tabs: { faces: '圖案', solid: '立體', look: '外觀', riddle: '謎題' },

  faces: {
    pick: '要改哪一面',
    off: '不用',
    use: '用這一面',
    useHint: '至少要用兩面；不用的那一面隨便長什麼樣子。',
    kind: '放什麼',
    kinds: { text: '文字', glyph: '符號', image: '圖片', draw: '手繪' },
    text: '文字',
    textHint: '1～2 個字最清楚。',
    layout: '排法',
    layouts: { row: '橫排', column: '直排' },
    font: '字型',
    glyph: '符號',
    image: '圖片',
    imageDrop: '把圖片拖到這裡',
    imageHint: 'PNG、JPEG、WebP；去背或黑白分明的圖最好。',
    imagePick: '選擇圖片',
    imageSwap: '換一張',
    imageRemove: '拿掉圖片',
    imageUnnamed: '放進來的圖片',
    imageBad: (name: string) => `「${name}」不是讀得到的圖片。`,
    channel: '怎麼變成剪影',
    channels: { alpha: '照透明', tone: '照明暗' },
    level: '門檻',
    levelHint: { alpha: '比門檻不透明的地方是圖案。', tone: '比門檻暗的地方是圖案。' },
    invert: '反過來',
    fit: '大小',
    fits: { fill: '撐滿', contain: '保持比例' },
    fitHint: '撐滿最容易湊起來；保持比例不會變形。',
    bold: '加粗',
    draw: {
      size: '格子',
      sizeOf: (n: number) => `${n} × ${n}`,
      pen: '畫',
      eraser: '擦掉',
      brush: '筆的大小',
      mirror: '左右對稱',
      clear: '清空',
      invert: '黑白對調',
      take: '帶入目前的圖案',
      takeFrom: (kind: string) => `把「${kind}」的剪影變成格子再改`,
      canvas: '手繪的格子',
      help: '拖曳畫；方向鍵移動、空白鍵畫或擦。',
      at: (x: number, y: number, on: boolean) => `第 ${y} 列第 ${x} 格，${on ? '有' : '沒有'}`,
    },
  },

  solid: {
    size: '解析度',
    sizeHint: '每邊幾格。越大越細、算得越久；64 左右就很清楚。',
    repair: '自動補正',
    repairHint: '補上被另外兩面擋掉的地方。',
    favour: '優先照顧',
    favourHint: '湊不齊的時候，先讓這一面像。',
    favours: { even: '三面一樣', ...FACE },
    join: '接起離開的零件',
    joinHint: '用最不顯眼的地方連成一塊，印出來才不會散掉；接不划算的小零件會拿掉。',
    base: '底座',
    baseHint: '墊在最下面；從上面看會在圖案後面。',
    bases: { none: '沒有', square: '方形', round: '圓形' },
    surface: '表面',
    surfaces: { block: '方塊', smooth: '圓滑' },
    surfaceHint: '圓滑只改外表，一致率照方塊算。',
    stats: '立體的資料',
    blocks: '方塊',
    pieces: '零件',
    time: '計算',
    seconds: '秒',
  },

  look: {
    color: '顏色',
    split: '上色',
    splits: { one: '單色', three: '各面不同色' },
    one: '立體',
    base: '底座',
    finish: '材質',
    finishes: {
      matte: '霧面',
      gloss: '亮面',
      metal: '金屬',
      stone: '石頭',
      wood: '木頭',
      glow: '發光',
    },
    light: '光',
    lightFrom: '光從哪裡來',
    lightValue: (x: number, y: number) =>
      `左右 ${Math.round(x * 100)}、上下 ${Math.round(-y * 100)}`,
    shade: '明暗',
    backdrop: '背景',
    backdropKind: '鋪什麼',
    backdrops: { desk: '工作台', clear: '透明', color: '顏色' },
    backdropHint: {
      desk: '預覽放在桌面上；匯出是透明的。',
      clear: '匯出是透明的。',
      color: '匯出會鋪上這個顏色。',
    },
    backdropColor: '背景顏色',
  },

  riddle: {
    start: '謎面',
    startHint: '動圖、玩家的 HTML 從這個角度開始。',
    mode: '開頭的角度',
    modes: { auto: '自動找', own: '自己決定' },
    autoNote: (yaw: number, pitch: number, like: number) =>
      `${angleText(yaw, pitch)}：最容易認出來的一面也只有 ${Math.round(like * 100)}%。`,
    ownNote: (yaw: number, pitch: number) => `${angleText(yaw, pitch)}。`,
    set: '把現在的角度設成謎面',
    setDone: (yaw: number, pitch: number) => `謎面從這裡開始：${angleText(yaw, pitch)}`,
    notes: 'GM 的備註',
    notesHint: '寫在解答圖上，不會放進玩家的 HTML。',
    notePlaceholder: '這一面是什麼、給什麼線索',
    player: '玩家的 HTML',
    playerHint: '一個檔，點開就能轉；沒有網路也能用。',
    title: '標題',
    titlePlaceholder: '轉轉看',
    lead: '給玩家的一句話',
    snap: '靠近時吸住',
    snapHint: '轉到接近答案的角度放開，會自動對正。',
    showAngle: '顯示目前角度',
    showAngleHint: '寫出「右 45°・上 30°」，可以用說的告訴別人怎麼轉；也比較好猜。',
    answer: '答案（選填）',
    answerHint:
      '一行一個都算對，最多 5 個；全形半形、大小寫、空白不分。空白時玩家的 HTML 沒有輸入欄。',
    answerMany: (extra: number) => `最多 5 個答案，後面 ${extra} 個不算。`,
    answerLong: '答案欄滿了（200 字），後面的打不進去。',
    reveal: '答對時出現',
    lock: '只是演出，不是保密：短的答案一個一個試就試得出來。',
    lockOff: '這個瀏覽器沒有加密的功能，做不出有答案的 HTML；答案留空就可以。',
  },

  preview: {
    label: '立體的預覽',
    canvas: '立體的預覽：拖曳轉動、滾輪放大縮小、方向鍵換看的位置',
    riddle: '謎面',
    views: '看哪個角度',
    play: '播放',
    stop: '停止',
    tip: '拖曳轉動，滾輪或兩指縮放。',
    working: '做立體中…',
    cancel: '取消',
    exporting: '匯出中…',
    noWebgl:
      '這個瀏覽器沒有開 WebGL，看不到立體。三個方向的剪影與一致率照樣算，STL 也能匯出；要看立體請換一個瀏覽器，或打開瀏覽器的硬體加速。',
  },

  result: {
    title: '三個方向',
    lead: '從那一面看過去的樣子。',
    legend: { same: '一樣', missing: '缺的', extra: '多出來的' },
    match: '一致率',
    look: (f: FaceId) => `看${FACE[f]}`,
    tile: (f: FaceId, percent: string) => `${FACE[f]}：一致率 ${percent}%`,
    shows: '看得到連接的部分',
    corners: (faces: readonly FaceId[], total: number) =>
      `${faces.map((f) => FACE[f]).join('、')}有角碰角的地方，補了 ${total} 格才封閉。`,
  },

  advice: {
    low: (f: FaceId, percent: string) => `${FACE[f]}只有 ${percent}%，可能認不出來。`,
    shows: (faces: readonly FaceId[]) =>
      `${faces.map((f) => FACE[f]).join('、')}看得到連接的部分：不這樣接就湊不起來。`,
    ways: '可以試試：',
    bolder: '加粗筆畫，可能會好一點。',
    swap: '圖案對調位置，或換一個，可能會好一點。',
    repair: '打開「自動補正」。',
    fill: (f: FaceId) => `把${FACE[f]}的大小改成「撐滿」。`,
    thin: (f: FaceId) => `${FACE[f]}的筆畫太細：加粗，或換粗一點的字型。`,
    long: (f: FaceId) => `${FACE[f]}的字太多：換短的，或改成直排。`,
    size: '把解析度調高。',
    favour: (f: FaceId) => `把「優先照顧」改成${FACE[f]}。`,
    fewer: '只用兩面：兩面一定湊得起來。',
    pieces: (n: number) => `立體分成 ${n} 塊，印出來會散掉；打開「接起離開的零件」。`,
  },

  trouble: {
    empty: {
      text: '還沒有字。',
      image: '還沒有放圖片。',
      missing: '找不到這張圖片，請重新放一次。',
      blank: '照現在的設定沒有圖案：調整門檻，或把「反過來」切換看看。',
      draw: '格子還是空的，畫點東西。',
    } satisfies Record<EmptyReason, string>,
    at: (f: FaceId, text: string) => `${FACE[f]}：${text}`,
    nothing: '三個圖案完全湊不起來，做不出立體。換成粗一點、撐滿的圖案，或打開「自動補正」。',
    cancelled: '已經停下來了。',
    failed: (why: string) => `做不出立體：${why}`,
    again: '再做一次',
  },

  motion: {
    label: '動作',
    kinds: { tour: '一面一面看', spin: '轉一圈', sway: '搖擺' },
    hint: {
      tour: '謎面 → 用到的每一面 → 回到謎面。',
      spin: '平著轉一圈，經過正面與側面（看不到上面）。',
      sway: '在謎面附近輕輕搖，不會露出答案。',
    },
    seconds: '一圈幾秒',
    hold: '在答案的角度停一下',
  },

  exp: {
    formats: {
      video: '影片',
      videoHint: 'MP4；瀏覽器不支援時是 WebM。影片沒有透明，背景透明時鋪深色。',
      png: 'PNG（每個角度一張）',
      pngHint: '謎面和用到的每一面。',
      sheet: '解答圖（GM 用）',
      sheetHint: '每個角度、備註與答案排在一張圖上，別給玩家。',
      html: '玩家的 HTML',
      htmlHint: '一個檔，玩家自己轉；備註不放進去。',
      glb: 'GLB（3D 模型）',
      glbHint: '有顏色，放進 Blender 或 3D 檢視器。',
      stl: 'STL（3D 列印）',
      stlHint: '沒有顏色，單位是 mm，底部平貼在 0。',
    },
    needWebgl: '要有 WebGL 才能匯出。',
    longest: '最長邊',
    longestHint: '3D 檔的實際大小：立體最長的一邊，有底座時連底座一起算。',
    thin: (mm: string, longest: number) =>
      `最薄的地方約 ${mm} mm，可能印不出來；把成品加大到 ${longest} mm 以上，或把解析度調低。`,
    try: '開新視窗試玩',
    tryNote: '和匯出的檔案一樣。',
    popup: '新視窗被瀏覽器擋下來了，請允許這個網站開新視窗。',
    notReady: '立體還沒做好。',
    noVideo: '這個瀏覽器不能編影片，請改用 Chrome 或 Edge，或匯出 APNG。',
    done: (name: string) => `已匯出 ${name}`,
    cancelled: '已取消匯出',
    drawing: (i: number, n: number) => `畫第 ${i}／${n} 格`,
    sealing: '鎖上答案',
    details: {
      motion: '動作',
      triangles: '三角形',
      size: '成品',
      sizeBase: '成品（含底座）',
      mm: (x: number, y: number, z: number) =>
        `${x.toFixed(1)} × ${y.toFixed(1)} × ${z.toFixed(1)} mm`,
      answers: '答案',
      answersValue: (n: number) => (n ? `${n} 個` : '沒有'),
    },
    budget: '這個大小和格數太多了：縮小尺寸、降低 FPS 或縮短秒數。',
    base: '三視錯視立體',
    parts: { riddle: '謎面', sheet: '解答圖', player: '玩家', zip: '各角度' },
  },

  sheet: {
    title: '三視錯視立體',
    gm: 'GM 用，不要給玩家',
    riddle: '謎面（開頭的角度）',
    match: (percent: string) => `一致率 ${percent}%`,
    answer: '答案',
    reveal: '答對時出現',
    how: {
      front: '正對著看',
      side: '從右邊看（往左轉 90°）',
      top: '從正上方看',
    } satisfies Record<FaceId, string>,
  },

  player: {
    title: '轉轉看',
    canvas: '可以轉動的立體：拖曳，或用方向鍵換看的位置',
    tip: '拖曳轉動，兩指縮放；鍵盤用方向鍵、＋、－。',
    reset: '回到開頭的角度',
    closer: '放大',
    farther: '縮小',
    ask: '你看到了什麼？',
    go: '回答',
    solved: '答對了。',
    words: {
      wrong: '不對，再轉轉看。',
      checking: '看看對不對…',
      empty: '先寫下答案。',
      noCrypto: '這個瀏覽器不能核對答案，請換一個瀏覽器打開。',
      noWebgl: '這個瀏覽器顯示不出立體，請換一個瀏覽器，或請 GM 給你動圖。',
    },
  },
};
