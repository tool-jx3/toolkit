# 各工具沒有做成共用的東西（DESIGN.md 4.3）

做工具時決定「先放在工具目錄」的東西與理由；要做第二個類似的功能時，先來這裡看有沒有可以搬進共用層的。

- three.js：已加（`@/core/three`＋`@/ui/Viewport3D`、`@/ui/DirectionPad`，acrylic-goods 移植時新增；見 4.1「3D」、4.2）。沒有共用的：由透明度算外框（`web/src/tools/acrylic-goods/contour.ts`：縮圖、外擴、描邊、平滑；別的工具要做貼紙裁切線時可以搬進 `core/image`）、壓克力的材質與組法（`scene.ts`）、搖搖樂的物理（`physics.ts`，cannon-es）。不用 @react-three/fiber（命令式的 `OrbitView` 就夠，React 只管外框）。不用 Konva：G3 的版面編輯層與 G7 的版型畫布都是 canvas 繪圖＋DOM 疊加層（見 4.1「立繪工作台」「版型畫布」）。影片的讀取與抽影格由 `core/video` 提供（瀏覽器的 `<video>`，G8 video-anim）；影片編碼也由 `core/video` 提供 MP4（WebCodecs H.264）與 AVI（MJPEG）的逐格編碼（character-select），沒有用 Mediabunny（WebM 輸出之後需要時再加）。有聲音的 MP4／MOV（H.264／VP9＋AAC／Opus／PCM，關鍵影格間隔可調）與即時錄影一張畫布＋聲音由 music-frame 移植時補上（`core/video` 的 `encodeMovie`、`startCanvasRecording`）；即時錄影的 WebM 錄完補上總長（`core/video` 的 `withWebmDuration`，relation-chart 第五批 7.13 補上）。
- G2：動態 WebP 的拆格要瀏覽器解碼每一格（`createImageBitmap`），Node 只能 `parseWebpInfo`；轉場與濾鏡在主執行緒算（之後若太慢再搬進 Worker，模組本身已是純函式）。
  scene-transition 的剪影轉場（2026-11-20）另有工具專屬的多邊形點陣化（`web/src/tools/scene-transition/raster.ts`：每列 4 條次掃描線的反鋸齒覆蓋率、
  方框模糊；純 TypeScript，各瀏覽器與 Node 逐位元組相同）與剪影的外形（`outlines.ts`）；別的工具要「不經 canvas、可測試」的填多邊形時可以搬進 `core/image`。
  碎裂與燃燒（2026-12-05）也是工具專屬：Float32 的 RGBA 畫布（`fxlayer.ts`：多邊形〔可貼圖〕、粗線、圓點、透明疊合，用上面的 raster.ts）、
  玻璃與牆的裂痕和碎片（`cracks.ts`：放射＋環狀、Voronoi、把凸多邊形切細）、紙張燃燒（`burn.ts`）、玻璃與牆的動畫（`breakage.ts`）；共用層沒有改。
  效果用的圖用既有的 `@/core/assets`（同預覽的背景圖與立繪的資產庫）與 `@/core/image` 的 `makeCanvas`、`coverScale`。
- G5（CCFOLIA 資料）已提供角色 JSON、房間 ZIP、盤面、日誌、PSD 讀取（見 4.2）。沒有共用的：台本的解析（說話者、差分、引號、小標；`web/src/tools/scenario-text/parse.ts`）、劇本文字的標題與圖片規則、從圖片名稱建立差分、效果差分（`scenario-text/resolve.ts`、`effects.ts`）、訊息框的靜態預覽（`scenario-text/Preview.tsx`，尺寸取自 `MESSAGE_BOX_LAYOUT`）；PSD 依混合模式與遮色片的合成（psd-studio 的配置檢視自己畫，`web/src/tools/psd-studio/LayoutView.tsx`）、調色（色相／飽和度／亮度／對比／曝光、RGB 折線曲線、漸層對應六種混合，`psd-studio/adjust.ts`）、面積平均縮小（`psd-studio/process.ts` 的 `resizeRgba`，純 JavaScript、預乘透明度，Worker 可用；別的工具要縮小 RGBA 時可以搬進 `core/image`）、日誌的訊息分類（log-converter 2.5）、角色差異比較與套用（character-editor 3.2、3.3）——都屬各工具的規則。G4 的頁面選擇器與模擬頁在 `@/ccfolia`、`@/ccfolia/mock`。

- AI 模型（G3 bg-remover）：模型的下載與快取（`@/core/models`、`@/ui/ModelDownload` 的 `ModelDownloadPanel`）、ONNX 推論 Worker（`@/core/onnx`）、
  遮罩處理與純色去背（`@/core/image`）已加。沒有共用的：anime-segmentation 的前後處理（等比縮放、補成正方形、裁回、縮回；
  `web/src/tools/bg-remover/animeSeg.ts`，別的分割模型的前處理多半不同）、去背的處理流程與像素 Worker（`pipeline.ts`、`pixelApi.ts`）。
  onnxruntime-web 的 npm 套件沒有附授權檔，`THIRD_PARTY_NOTICES.md` 只有一行（bg-remover 規格 5. D11）。
- anime-rig（G3，2.5D 動態立繪）：WebGL1 的網格變形繪製（`web/src/tools/anime-rig/renderer.ts`：預乘透明度、眼白遮罩貼圖裁切瞳孔）、
  自動綁定（`rigger.ts`）、網格與物理（`pose.ts`）、臉部特徵點 → 參數（`faceFeatures.ts`）都是工具專屬，沒有放共用層。
  MediaPipe tasks-vision（FaceLandmarker）的載入方式可以照抄：`faceLandmarker.ts` 以 `import()` 載入（獨立的 chunk），
  WebAssembly 的 loader 與 wasm 以 `?url` 打包進 `assets/build/`（只有建立偵測器時才下載），模型用 `@/core/models` 下載與驗證後以 `modelAssetBuffer` 交給它。
  `@mediapipe/tasks-vision` 的 npm 套件沒有附授權檔，Apache-2.0 全文補在 `web/build/licenses/@mediapipe__tasks-vision.txt`。
- G9 floria-veins（魔法脈繪製工具，2026-11-10）：沒有新增共用元件。編輯畫面是 `PanZoomViewport`（`baseScale="fit"`、`pinch`；世界座標＝格）＋工具自己的 canvas 繪圖
  （匯出、一覽與編輯畫面共用 `web/src/tools/floria-veins/render.ts`）；按下就回傳拖曳處理（觸控時「按著看吸附的位置、放開才加點」），格子外按下＝平移。
  草稿放在 `createToolStore` 的資料裡（`coalesceMs: 0`，每一點一步復原；傷害格的拖曳用 `beginGesture`／`endGesture` 合成一步），復原後依資料的差異切回改到的畫布與畫法。
  沒有共用的：格點與交點的吸附、整數的線段交點、以格為單位的移動／反轉／旋轉（`model/geometry.ts`）、草稿的規則（`model/draft.ts`）、原作的字串格式（`model/legacy.ts`）、
  好幾張畫布排成一張（`render.ts` 的 `tileCanvases`）——別的工具要「在方格上點格點畫線、吸附交點」時可以搬進 `core/grid`。
- G7 magic-circle（向量編輯器）沒有用 Konva：編輯畫面是 `PanZoomViewport`（`baseScale={1}`，倍率＝每畫布單位幾個螢幕 px）＋工具自己的 canvas 繪圖，
  每次以螢幕解析度重畫（作品用與匯出相同的 `render.ts`，控制點、輔助線另外畫在同一張 canvas 上）；點選、拖曳、控制點由 `onPointerDown` 回傳的拖曳處理負責。
  沒有共用的：貝茲路徑的折線化與截斷、對稱複本的轉換、吸附、對齊與分佈（`web/src/tools/magic-circle/geometry.ts`、`layout.ts`）、多軌動態長條的時間軸
  （`magic-circle/Timeline.tsx`）——別的工具需要時可以搬進 `core/path`、`ui`。
- G7 polaroid（拍立得相框產生器）的貼紙用共用的 `LayoutCanvas` 控點，筆畫圖層畫在疊在 Stage 上的繪圖層。沒有共用的：貼紙的白邊以「顯示大小」計寬度
  （`core/scene` 的 `outlineCanvas` 以原圖像素計；`web/src/tools/polaroid/render.ts` 的 `stickerOutlineMask`：三圈位移疊成剪影、以最多 2 倍的解析度算好快取）、
  壓克力筆的筆畫（整條用平均壓力的線寬、經過中點的二次曲線、白色亮線；每個圖層各自一張透明畫布，橡皮擦只擦自己的圖層；`render.ts`、預覽的快取在 `Preview.tsx`）——
  別的工具要手繪時可以搬進 `core/image`。
- G6 lock-screen（鎖定畫面訊息產生器）：圖片放進框的蓋滿模式與位置（`ImageFrameDialog` 的 `cover`／`initialPlacement`／`onApply`、`@/core/image` 的 `FramePlacement`）、
  GIF 的 `cropFrames` 與 `dither: 'luma'` 已補進共用層。沒有共用的：手機鎖定畫面的畫法（狀態列、鎖頭、通知卡片、通用的手機外框與前鏡頭、預設的夜景桌布；
  `web/src/tools/lock-screen/render.ts`）、通知卡片的堆疊與彈簧動畫、GIF 的影格表（`model.ts`）——別的工具要做手機畫面類的 handout 時可以搬進共用層。
- G7 social-post（社群貼文產生器）：畫面的畫法是工具專屬的「畫面描述」（`web/src/tools/social-post/render/`：版面計算產生一串指令〔矩形、圓、文字、圖示、圖片、群組〕，`paint.ts` 照著畫；預覽、PNG、HTML 共用），文字的基線用字型的上下高度置中在行框裡（同 CSS 的半行距）。沒有共用的：相片社群 App 的六種畫面（貼文、留言、限時動態、個人頁、首頁動態、私訊；2026-10 加了後兩種）、本站自己畫的線條圖示（`render/icons.ts`）、HTML 檢視（每個畫面先畫成圖片＋透明按鈕；輪播是可以左右滑的 scroll-snap 照片列、可以橫向捲動的一層、撐滿畫面高的三段〔私訊的對話〕、限時動態的接著看，`viewer.ts`）、照片的拖曳／捏合區（`PanZone.tsx`）——別的工具要做手機 App 類的畫面或圖片版的互動網頁時可以搬進共用層。
- G6 id-ticket（證件與票券產生器）：印刷尺寸（`@/core/paged` 的 `printPixels`）與 PNG 的解析度（`@/core/encode` 的 `setPngDpi`）已補進共用層；
  QR code 的 `qr.ts` 在 qr-maker 引入時搬進 `@/core/qr`（`qrMatrix`，輸出不變）。
  沒有共用的：Code 128 條碼（`web/src/tools/id-ticket/code128.ts`：B／C 字集自動切換、檢查碼，約 80 行）、畫證件與票券的小工具（`kit.ts`：字距、自動縮小與「…」、欄位的點選範圍、照片格、印章），
  別的工具要條碼時可以把 `code128.ts` 搬進 `core/`。
  2026-10-30 加 SF 證件（參考 CyberDelaai/sinforge-ui，MIT）時也都放在工具目錄、沒有動共用層：照片效果（`photofx.ts`：門檻單色化、網點、Floyd–Steinberg 抖色，
  墨色＋透明）、掛繩孔與掛繩的幾何與畫法（`lanyard.ts`）、SF 證件的外形、版面、機讀區（ICAO 9303 TD2＋檢查碼）、DNA 條、照片框、執照圖示、
  浮水印與裝飾圖（`sf/`）。裝飾圖的拖曳用共用的 `LayoutEditor`、裁切用 `CropDialog`、縮圖清單用 `ThumbnailList`。
  別的工具要照片效果或機讀區時可以把 `photofx.ts`、`sf/mrz.ts` 搬進 `core/`。
- G7 qr-maker（QR Code 產生器，2026-10）：編碼、有樣式的畫法、SVG、解碼與讀得出來的檢查在 `@/core/qr`（見 4.2），元件展示頁「模組」分頁有示範（`QrDemo.tsx`）。
  沒有共用的：樣式選項的縮圖（`thumbs.ts`）、檢查結果的文字與門檻（`check.ts`：對比 1.5／3／4.5、留白 2 格、每格 4 px、容錯 50%）。
  外觀預設的資料 2026-12-06 搬進 `@/core/qr` 的 `look.ts`（`QR_LOOKS`；`presets.ts` 只剩套用與比對），handout-maker、lock-screen 的造型 QR 碼也用（`embed.ts`、`@/ui` 的 `QrEmbedFields`）。
- G7 family-tree（家系圖產生器）：畫布是 DOM 卡片＋SVG 連線、整張以 transform 平移縮放（卡片要能聚焦、雙擊就地編輯，所以不用畫在 canvas 上的 `PanZoomViewport`；
  `Stage` 的高度跟著內容比例、沒有以指標為中心的縮放與兩指捏合，也不合用）。沒有共用的：平移縮放的計算（`web/src/tools/family-tree/editor/view.ts`：以指標為中心縮放、全覽、
  滑鼠滾輪與觸控板的分辨、依位移量的滾輪倍率 `wheelZoomFactor`〔2026-12-10；劇本時間表的 `model/window.ts` 有類似的一份，第三個工具要時再搬進共用層〕）與畫布元件（`editor/Canvas.tsx`：拖曳、捏合、邊緣自動捲動），一代一列的家系排版（`model/layout.ts`，每一代各自的左右輪廓）——
  別的工具要做「DOM 物件可以平移縮放的大畫布」或樹狀圖時可以搬進 `ui`／`core/layout`。

- G3 color-palette（色票櫃、配色卡，2026-10）：k-means 取色（`@/core/image` 的 `kmeansPalette`）、繁中色名與色系（`@/core/colornames`）、明度、Oklab 與 OKLCH（`@/core/color`）、框裡的點換算回原圖（`placedPointToImage`）、`ImageFrameDialog` 的 `placementPresets`／`extraActions`、一指拖曳／兩指捏合（`createPointerGesture`）、`useSortable` 的 `cancelOnGap`／`escapeCancels` 已補進共用層。
  沒有共用的：圓形頭像上的滴管與像素格放大鏡（`web/src/tools/color-palette/CirclePicker.tsx`：取原圖的 3 × 3 平均、放大時不平滑、放大鏡下面寫色碼）、髮色／瞳色的格子（`RoleSlots.tsx`）、
  頭像的主色（`characters.ts` 的 `dominantInCircle`）、沒有圖時的剪影與色塊的畫法（`paint.ts`）、配色卡的版型與 GIF（`card.ts`、`cardRender.ts`）——別的工具要做「從圖片取一組顏色」「角色的色票」時可以搬進共用層。
- G7 pl-profile（PL 自介卡與地雷表，2026-10）：分享連結（`@/core/share`）、`ShareLinkDialog`、`Chips` 的複選（`values`）用共用層。沒有共用的：
  五級量表的選擇（`web/src/tools/pl-profile/LevelPicker.tsx`：radiogroup、再點一次清掉、Delete 清掉）、自介卡與地雷表的圖片版型（`render.ts`：先排版成畫圖指令、量字寬由外面給）、
  KP 對照表的合併與判定（`compare.ts`）——別的工具要做「題目 × 量表」的問卷或多人對照時可以搬進共用層。

- G6 scenario-timeline（劇本時間表，2026-10-29 引入）：互動的時間軸是 DOM（事件是可以聚焦的按鈕）＋window 的指標監聽（不捕捉指標，雙擊照常收得到），
  匯出是同一份「畫面描述」（`export/picture.ts`：矩形、線、圓、文字、剪裁）畫成 canvas 或寫成 SVG；`printPages` 的 `pageMargin`、`@/core/fonts` 的
  `googleFontSubsetCss` 已補進共用層。沒有共用的：三種時間寫法（日期時間〔不經過 Date 的公曆日序，1～9999 年，只到年／月／日／分〕、第 N 天、架空年）的解讀、
  顯示與換算（`model/time.ts`）、時間軸刻度的階梯與吸附單位（`model/axis.ts`，參考 vis-timeline 的 TimeStep）、泳道的列與堆疊（`model/layout.ts`：一層巢狀、收合、
  第一個放得下的層）、畫面範圍的縮放與全覽（`model/window.ts`）、標記列的旗子（`model/flags.ts`）、GM／PL 版（`model/visible.ts`）、年表的文字與列印（`model/chronicle.ts`）——
  別的工具要時間軸（例如跑團紀錄的年表、角色的生平）時可以把 time／axis／layout／window 搬進 `core/`。
  第二批（2026-10-29）沒有改共用層，新的都在工具目錄：架空曆的月份與日（`model/calendar.ts`：每年相同的月份、位置＝年＋年裡的第幾天÷一年的天數；
  改月份時換算存檔的時間在 `calendarEdit.ts`）、搜尋與篩選（`filter.ts`）、事件之間的關聯線（`links.ts`：資料整理與三次貝茲曲線的幾何，互動的時間軸與匯出共用）、
  多選的框選／範圍／一起移動（`selection.ts`）、讀入 vis-timeline 的 items／groups（`vis.ts`：HTML 轉純文字 `htmlToText`、時間 `visTime`）。
  時間的函式多收一個「曆名與架空曆」（`EraArg`：字串＝只有曆名，物件 `{ era, calendar }`＝曆名＋月份；專案資料本身就符合），沒給月份時和第一批完全相同。
  別的工具要「從 HTML 取純文字」時可以把 `htmlToText` 搬進 `core/`（不經過 DOM，script／style 整段拿掉、實體字元換回來）。
  第三批（2026-10-30）也沒有改共用層：架空曆寫到時刻（`calendar.ts` 的 `clock`、`CAL_DAY_MINUTES`、`minuteOfValue`／`valueOfMinute`：位置換回時刻一律經過「第幾分」的整數；
  `axis.ts` 的分、時階梯，`window.ts` 的最短 60 分）、年表列出關聯線（`chronicle.ts` 的 `ChronLink`、`linkText`、`chroniclePrintCss`）。
  有 GM／PL 檢視又會列印的工具注意：`@/core/paged` 的 `printPages` 把 iframe 留到下一次列印（`srcdoc` 是印過的內容），切到 PL 檢視時用 `clearPrintFrames()` 拿掉。
  第四批（2026-11-11，參考 KIIN「事件タイムライン・アリバイ図面スタジオ」）也沒有改共用層：公開範圍與人物別在 `visible.ts`（`visibleDoc(doc, audience, pov?)`：
  PL 版的偽裝把公開範圍的欄位整個拿掉、伏字只留時間與泳道；看得到的真相另外放在 `truths`，排版、畫圖、時間軸畫它，選取、篩選的 id 不算它）、
  第 N 天的標示（時刻、日程、倒數、階段）的讀寫在 `session.ts`（存檔照舊是第 N 天；`time.ts` 的脈絡多 `session`、`snap`，`SnapUnit` 的分多一個起點 `o`）、
  時間的插入與縮短在 `shift.ts`、人物・地點別的進行表在 `chronicle.ts`（`laneReport`）、推理劇本的範例在 `exampleMystery.ts`。
  別的工具要「GM 版／PL 版／某個角色看到的版本」時可以參考 `visibleDoc` 的做法（PL 版的資料不留藏起來的欄位，連空字串也不留）。
  第五批（2026-11-11，參考 KIIN 的第二批）共用層只加了 `@/core/paperWear`（紙的污漬與摺痕的配置，從 floor-plan 搬來，4.2）；其他在工具目錄：
  推理的分析（`alibi.ts`：不在場證明空白、同席調書〔證詞與真相分開；真相只取代真相的那一段時間〕、時間切片；`alibiReport.ts`：寫成文字）、聚光（`spotlight.ts`）、
  遊戲中的段階公開（`stage.ts`：`unlocked` 和準備時的 `revealed` 分開存）、A4 自動分頁（`paging.ts`）、紙的樣式（`export/paper.ts`）。
  匯出的「畫面描述」多了 `group`（位移、淡化）、`shape`（路徑＋徑向／線性漸層、落影；canvas 的落影要乘上目前的倍率）與文字的 `family`，`buildPicture` 的 `style` 不給時畫法和以前相同。
  **分析一律用 `visibleDoc` 的結果**：PL 用的空白、同席、切片、聚光的選項推不出藏起來的東西（範圍也只算看得到的）；會把藏起來的標題寫進通知的操作，通知不寫名稱（切換檢視時通知還在頁面上）。

- G6 plot-deck（劇本骨架抽卡，2026-11-15 引入、修正第 1 輪改寫）：沒有新增或改動共用元件。用到 `ToolShell` 的 `body`（分頁：做劇本／我的劇本／卡庫）、`@/ui/Stepper` 的
  `Stepper`（≥ 640 px）與 `StepNav`（窄畫面）、`Dialog`（放大看、自己挑、改題材與氣氛；關閉後焦點用 `returnFocus` 還給打開它的按鈕，按鈕不在了就找頁面上同一欄的按鈕）、
  `useConfirm`、`ProjectMenu`（`confirmOpen={false}`：開啟＝加進清單；`onLoad` 回傳 `{ warnings }` 通知這一版的卡組找不到的卡；重設用共用的「重設…」）、`@/core/paged` 的 `printPages`（`pageMargin: '12mm'`）、`@/core/names` 的 `seededRandom`
  （測試用的種子 `window.__plotDeckSeed`）、`@/core/html` 的 `escapeHtml`、`@/core/files` 的 `safeFileName`、`@/core/storage` 的手勢（`beginGesture`／`endGesture`）。
  沒有共用的：卡的權重與抽法（`model/draw.ts`：`themeWeight`、`drawWeight`、`drawStory`、`resolveTruthConflicts`、`offerCores`）、劇本與角色的資料（`model/scenario.ts`）、
  推理題與場景的標號、檢查與草稿（`model/plot.ts`：`plotLabels`、`reviewPlot`、`draftPlot`）、故事梗概與文件／純文字／送去劇本排版台的 markdown（`model/document.ts`：
  `briefOf`、`documentHtml` 與它的樣式 `PRINT_STYLE`〔只用 `.pdk-` 的類別、一欄的「標籤＋內容」列、`min-width: 640px` 一個斷點、顏色取本站淺色主題的 token 值〕、`editorMarkdown`）、
  多份劇本的清單（放在同一個 `createToolStore` 裡，復原涵蓋清單的操作）——別的工具要「抽卡＋偏好的權重」時可以把 `draw.ts` 的權重與 `weightedPick` 搬進 `core/`。
  **一次性的動作各記一步復原**：共用層把 0.4 秒內的變更合併成一步，抽完馬上重抽會被併在一起；`actions.ts` 的 `oneStep` 用共用層的手勢把一次性的動作包起來
  （動作裡又呼叫動作時只算外面那一步、正在打字的手勢先結束），打字照共用層合併——別的工具有「連按的按鈕要一步一步退」的需求時可以照這個做法（不用改共用層）。
  劇本排版台的原稿欄照 markdown 讀（scenario-editor 規格 F289），所以「送去劇本排版台」做成一段 markdown（`editorMarkdown`），沒有改劇本排版台；
  使用者寫的字照劇本排版台 `mdParse` 實際認得的寫法跳脫（會被當成寫法的行首加零寬空格、段落第一行會被猜成別的書式時前面接標籤，plot-deck 規格 3.10），
  單元測試直接用劇本排版台的 `mdParse` 確認（`tests/unit/plot-deck-model.test.ts`）。

- G10 battlemap（戰鬥地圖產生器，2026-10-30 加 ondras/rot.js 的生成法與地圖尺寸）：沒有改共用層（大地圖的 Worker 用 `@/core/worker`，種子亂數用 `@/core/timeline` 的 `createRandom`）。
  沒有共用的：格局的生成法（`web/src/tools/battlemap/gen/`：房間＋走道、挖掘式〔rot.js Digger〕、均勻房間〔Uniform〕、格狀房間〔Rogue〕、天然洞窟〔Cellular〕、迷宮〔分割法、Eller、蜿蜒〕、
  把分開的地板接起來的隧道 `connect.ts`、散布火光的交點 `lights.ts`）、分階段快取的繪圖器（`mapRenderer.ts`，主執行緒與 `render.worker.ts` 共用）、大地圖的繪製排程（`renderQueue.ts`：Worker 一次畫一張，畫的途中又換了設定時只保留最新的一筆、過期的結果丟掉；2026-10-30 驗證後）——別的工具把重的繪製丟給 Worker、使用者又會連續換設定時可以照這個做法（或搬進 `core/worker`）。
  別的工具（map-editor 的隨機地城、grid-maker 的底圖）要程序生成的格局時可以把 `gen/` 搬進 `core/`——rot.js 是 BSD-3-Clause，搬的時候著作權聲明要跟著（目前在工具的 `UPSTREAM_LICENSE`）。

- G8 vhs-frame（錄影帶畫面產生器，2026-12-09 數位攝影在 Worker 裡算）：沒有改共用層（Worker 用 `@/core/worker` 的 `wrapWorker`、`exposeApi`、`proxy`、`transfer`）。
  沒有共用的：一格一格算、可以停在中間的 Worker 排程（`web/src/tools/vhs-frame/digitalEngine.ts`：編碼器的 `walk` 每算好一格交出一格、格與格之間讓出執行緒，新的要求取代舊的、
  編碼器停在算好的那一格接著算；算好的格以 proxy 的回呼一格一格送回來）與主執行緒那一端（`digitalClient.ts`：有上限的快取〔目前要的、正在等的不丟〕、
  正在算的已經包含要的格時不再送、`fetch`／`wait` 可以取消、Worker 出錯時改在主執行緒算）——別的工具有「依序算、使用者會跳著要」的重工作（例如影格依賴前一格的模擬）時可以照這個做法（或搬進 `core/worker`）。

- G10 floor-plan（室內平面圖產生器，2026-10-29 參考 KIIN マップ制作スタジオ）：交接用的 `@/core/handoff` 已補進共用層（見 4.2）。沒有共用的：L 形房間的幾何（外框＋缺角、格子、包含、多邊形；`web/src/tools/floor-plan/model/shape.ts`）、連接兩個房間（共用的牆放門、直的或 L 形的走廊；`connect.ts`）、整理家具（`arrange.ts`）、家具跟著房間縮放（`follow.ts`）、桌上的小物（`tabletop.ts`）、格局的規則（門的開門範圍與門前、窗前；`layoutRules.ts`，範本的測試輔助也用它）、座標標示（`coords.ts`：欄名 A～Z、AA… 的 `columnName`）、樣式的畫面效果與紙的污漬與摺痕（`draw/effects.ts`：雜訊圖、掃描線、暗角、水漬、摺痕）——別的地圖類工具（battlemap、map-fx）要座標標示、紙的質感時可以把 `columnName`、`drawWear`、`drawThemeEffect` 搬進 `core/`。
  2026-11-05（跟進 KIIN v2.0 第二批）：曲線的房間的外形（`web/src/tools/floor-plan/model/curve.ts`：15 種形狀的折線、凸多邊形的包含與分離軸、最大的內接長方形）、照點算的自動牆與放在曲線上的門窗（`model/walls.ts` 的 `curvedWalls`、`openingPoses`、`curveSnapLines`）、家具的「在房間裡」（`model/region.ts`）都留在工具裡；共用層只改 `@/core/handoff` 的選填 `HandoffRoom.poly`（4.2）。map-fx 的曲線遮罩（`poly`：外框的比例、`normalizePoly`／`polyFromPx`／`polyMainRect`）在 `web/src/tools/map-fx/model.ts`，引擎照舊用 `RenderKit.redactShape`（`core/imagefx` 不改，截圖演出產生器的建置檔逐位元組相同）。
  2026-10-29（之後）：範本的組裝工具（`templates/builder.ts` 的 `RoomExtra.cut`、`fillYard`、`Frame` 翻轉）、找線索的空位、弄舊的處理認得 L 形；送給 map-fx 的房間範圍是 `handoffRoomsOf`（`model/exportPlan.ts`，第 i 層在圖上的位置 `floorOffset` 和畫圖共用），資料格式是共用的 `HandoffRooms`（4.2 `@/core/handoff`）。map-fx 的 L 形房間遮罩（缺角存外框的比例、`maskPolygon`／`maskMainRect`／`maskPieces`）在 `web/src/tools/map-fx/model.ts`，引擎的剪裁用 `RenderKit.redactShape`。
  2026-11-09（參考 KIIN「立体フロアガイド制作スタジオ」第一批）：沒有改共用層（只用既有的 `@/core/color` 的 `parseColor`、`@/core/image` 的 `limitResolution`／`deviceResolutionLimits`）。沒有共用的：立體樓層圖的視角、投影、樓層的位置、總覽的版面、上下樓層的連接與點選（`web/src/tools/floor-plan/model/stack.ts`：純函式，第二批的演出〔跨樓層的箭頭、鏡頭跟隨〕也用它）、外框與樓梯的複製（`model/floorCopy.ts`）、立體圖與總覽的畫法與匯出（`draw/stack.ts`：canvas 的仿射變換畫每一層的平面圖＋樓板、3D 樓梯、名牌）——別的地圖工具要「多層疊起來的斜俯瞰圖」時可以把 `model/stack.ts` 的投影搬進 `core/`。
  2026-11-09（參考 KIIN「立体フロアガイド制作スタジオ」第二批：演出）：共用層只加選填的不透明 WebM（`@/core/video` 的 `findAlphaWebmPlan` 的 `opaque`、`@/core/imagefx` 的 `detectVideoMode` 的 `{ opaque }`，驗證後修訂；不給時行為不變，見 4.2）。演出的程式打開演出時才載入（`editor/stageModule.ts`，`import()`；同 map-fx 的進階 3D）。用既有的 `@/ui` 的 `Transport`（含預覽速度欄）、`usePlayback`、`playbackShortcuts`、`REWIND_LABEL`、`ExportPanel`、`UsageSection`，`@/core/imagefx` 的 `detectVideoMode`、`encodeFxVideo`、`zipOutput`、`pngBytes`、`ctx2d`（演出的影片、逐步公開 ZIP；用到時才載入，和 map-fx 同一套），`@/core/image` 的 `canvasToBlob`。沒有共用的：房間之間的導航（門與沒有牆的邊的通過點、區域裡的點、Dijkstra）、上下樓層的連接點與經過樓梯、跨樓層的路線（`web/src/tools/floor-plan/model/route.ts`）、演出的資料、公開的時機、時間軸、鏡頭、自動產生（`model/stage.ts`）、演出的畫法（`draw/stage.ts`）——別的地圖工具（map-fx、battlemap）要「照門與走廊自動畫移動路線」時可以把 `model/route.ts` 的導航搬進 `core/`。

- G10 world-map（世界地圖產生器，2026-11-05 參考 KIIN ワールドマップ制作スタジオ）：沒有新增或修改共用元件與模組（版面照 floor-plan 的編輯器：ToolShell 的 body、
  `createToolStore`＋手勢、`createPreviewStore`、ProjectMenu、Dialog、Tabs、Segmented、Slider、Toggle、ColorField＋GestureScope、WindowDrop；六角格線用 `@/core/grid` 的 `hexGridPolylines`，
  弧形文字用 `@/core/typeset/onpath` 的 `layoutOnPath`，地名的亂數用 `@/core/timeline/random` 的 `createRandom`，交給 map-fx 用 `@/core/handoff`）。
  `@/core/handoff` 多了一個寄件的工具：world-map → map-fx（網址的 # 另外帶 `from=world-map`，map-fx 的 `handoff.tsx` 依寄件的工具改介面上的稱呼；平面圖照舊）。
  沒有共用的（`web/src/tools/world-map/`）：12 px 格子的地形與地表（字串存檔、方格／自由筆刷、格子的外框接成迴圈與兩種海岸線修飾；`model/terrain.ts`）、
  山林的排法（離邊界的距離、森林的深度、山與森林的交界；`model/relief.ts`）、氣候與積雪（`model/climate.ts`）、自動產生（值雜訊的六種構成、町與道路的最短路；`model/generate.ts`）、
  繁中的地名提案（`model/names.ts`）、內側城牆的縮放與檢查（`model/geometry.ts` 的 `innerWallPoints`）、canvas 的地圖繪製（地表與山林的圖層快取、樹與山的小圖、川的漸寬、城牆、32 種素材；`draw/`）。
  第二批（2026-11-05）也沒有改共用層：旅程概算（`model/travel.ts`：山地的深度、難所素材的密集、橋與川的渡河、港口、街道的據點；和原作並排比對的測試讀使用者上傳的原作檔，不在 repo 裡時略過）、四種地圖尺寸（`MAP_SIZES`）。
  別的地圖類工具要「格子的外框接成迴圈＋修圓／平滑」或「值雜訊的陸地產生」時可以把 `traceOutlines`、`roundedOutline`、`smoothOutline`、`generateTerrain` 搬進 `core/`。

- G9 mystery-cast（謀殺之謎配役，2026-12-06 引入）：沒有新增或改動共用元件與模組。用到 `ToolShell`（編輯畫面的設定／預覽兩欄；填寫頁用 `body`）、
  `SortableList`（`handleOnly`；角色清單與希望順位，Alt＋↑／↓、整次拖曳以 `beginGesture`／`endGesture` 算一步）、`ShareLinkDialog`、`TextOutputPanel`、
  `ProjectMenu`、`Select`、`Checkbox`、`Segmented`、`@/core/share`（填寫連結與回覆碼：`encodeShareHash`／`readShareHash` 的 `maxLength`、`maxBytes`）、
  `@/core/share/react` 的 `useShareHash`、`@/core/names` 的 `seededRandom`、`@/core/fonts` 的 `ensureFont`、`@/core/storage` 的手勢與 `createPreviewStore`。
  沒有共用的：指派問題的匈牙利法（`web/src/tools/mystery-cast/hungarian.ts`：方陣、整數成本、O(n³)，單元測試和暴力法比對）、
  配對的規則與說明（`assign.ts`：三層權重〔沒人演的必選、不想要、名次〕、「沒人」與「觀眾」的虛擬列行、隨機順序輪流挑、
  Hall 定理的反例〔`hallGroups`，二部圖的最大配對＋交錯路徑，互不相干的群組分開〕）、排希望的元件（`RankEditor.tsx`：希望順位／還沒排／不想要三區、動作後焦點交給同一區的按鈕）——
  別的工具要「依希望分配」（分組、分房、分 HO）時可以把 `hungarian.ts` 與 `assign.ts` 的規則搬進 `core/`，`RankEditor` 搬進 `ui/`。
- G4 stream-pack（直播畫面包，2026-12-22 引入）：共用層只加了 `googleFontSubsetCss` 的 `space` 與建置的附加頁（4.0）。用到 `Stage`（`surface="plain"`）、`Tabs` 的 `steps`、
  `SortableList`、`FontPicker`（`mode="css"`、`inherit`）、`ExportPanel`（`headerShortcut`、`sized: false`）、`SourceUrlField`、`TemplateGallery`、`@/core/assets`、`@/core/interactive` 的單檔 HTML、`@/core/paged/raster`（PNG）。
  沒有共用的：給 OBS 開的畫面（`web/src/tools/stream-pack/scene/`：DOM、樣式、倒數與時鐘，不靠 React 與 `@/core`；給觀眾看的，不跟系統設定的「減少動態」〔規格 D16〕）、OBS 場景群組的 JSON（`obs.ts`：來源、場景、項目、穩定的 UUID、`./` 相對路徑〔只有 Windows 的 OBS 會換成完整路徑〕）、量實際寬高把字縮小的 `scene/fit.ts`、
  把一塊 DOM 放在 Shadow DOM 裡預覽並只換有變的層（`SceneView.tsx`、`scene/markup.ts` 的 `updateStage`）。別的工具要匯出 OBS 場景群組時可以把 `obs.ts` 搬進 `core/`。

- G10 point-map（地點關係圖產生器，2026-12-22 引入）：共用層只加了 `@/core/scenarioMarkdown`（從 plot-deck 搬出來的）。用到 `PanZoomViewport`（工作台、`pinch`、
  按下時由工具決定拖什麼）、`ContextMenu`（右鍵、長按、選單鍵同一份項目）、`TemplateStart`＋`createStartScreen`（背景圖在資產庫：開頁的整理把「上次的作業」用到的圖也算進去）、
  `ExportPanel` 的 `headerShortcut`、`printPages`（`pageMargin`）、`SortableList`、`ThumbChoice`、`LoopThumb`、`FileDrop`、`FontPicker`、`@/core/path`、`@/core/shapes`。
  沒有共用的：GM 版與玩家版的 `edition.ts`（公開的資料只做一次，所有輸出都吃它；別的有兩種版本的工具可以學這個做法）、地點外形的交點與路線的繞法（`geometry.ts`、`routing.ts`：
  切到外框邊上、並排、Dijkstra 繞路、只走 45 度，單元測試鎖住）、照連線的自動排列（`arrange.ts`）、手抖的線與粉筆的顆粒（`draw/pen.ts`）、符號（`draw/symbols.ts`）。
  別的工具要「方框之間連線」時可以把 `routing.ts` 搬進 `core/`（relation-chart 是 CC BY-NC-SA，它的走法不能搬過來用，這一份是另外寫的）。
