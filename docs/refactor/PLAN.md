# TRPG Toolkit 重構計畫

> 狀態：進行中。本文件是重構的總依據；每完成一個階段就更新「進度表」。
> 相關文件：[PROCESS.md](PROCESS.md)（重寫流程與對等驗證）、[DESIGN.md](DESIGN.md)（設計系統與元件）、
> [specs/](specs/)（各工具的行為規格與對等驗證紀錄）。

## 1. 目標

1. **一套框架、一套元件、一套設計**：所有工具改用同一個 Vite＋React＋TypeScript 專案，共用元件庫與核心模組，
   色系、版面、用詞、操作方式一致。
2. **全部改寫成本專案的程式**：收錄的工具一律參考原作的程式，改寫到 `web/` 框架、用本專案的共用元件（見 PROCESS.md 第 0 節）。
   開放授權原作的授權全文保留在 THIRD_PARTY_NOTICES；未授權原作的素材與範本文字不沿用。
   介面上不放作者標示，每個工具只保留一行「靈感來源」連結。
3. **只保留繁體中文介面**：重寫後拿掉 i18n 引擎與所有字典。字串集中在各工具的文字檔，日後要加語言不必大改。
4. **功能對等**：每個重寫的工具在上線前，必須逐項通過「對等驗證」——原有的每個功能都要做到，並與舊版並排比對。
5. **往後新增工具也走同一套流程**：讀原作程式 → 功能清單 → 用本專案元件改寫 → 對等驗證，不再「整份複製＋繁中化」。

## 2. 重構開始時的盤點（2026-09，之後不再補）

目前的工具清單以 registry（`web/src/registry.ts`）為準，見第 3 節與 README。這張表是重構開始時的 43 個工具；
最後 12 列（combat-tracker 以後）是 2026-11～12 新收錄時補的，之後新收錄的工具只記在 6.1。

| 工具 id | 名稱 | 靈感來源 | 原授權 | 群組 |
|---|---|---|---|---|
| text-fx | 文字演出產生器 | くま。/TRPG WEBツール観測所（文字画像APNGメーカー；無塵室開發） | 作者條款（本站程式 MIT） | G1 |
| typewriter | 打字機動畫產生器 | sotsotssi/Typewriter-apng | MIT | G1 |
| cutin | 切入素材產生器 | Taku-Taku-Taku/cutin-maker | MIT | G1 |
| text-path | 文字軌跡產生器 | sotsotssi/text-path-generator | MIT | G1 |
| collage-letter | 匿名拼貼信產生器 | sotsotssi/collage-letter | MIT | G1 |
| textbox | 文字方框產生器 | sotsotssi/TextBoxGen | MIT | G1 |
| scene-transition | 場景轉換素材產生器 | shiki365/scene-transition-maker | MIT | G2 |
| apng-wipe | 輕量轉場 APNG 產生器 | 來源不明 | 未授權 | G2 |
| bg-motion | 動態背景產生器 | くま。/TRPG WEBツール観測所 | 未授權 | G2 |
| loading-maker | 讀取動畫產生器 | sotsotssi/loading-maker | 未授權 | G2 |
| ccfolia-cropper | 立繪裁切器 | kimtaehee2018-maker/ccfolia-cropper | 未授權 | G3 |
| portrait-size | 立繪尺寸統一器 | woolwag3338/character-image-size | MIT | G3 |
| bg-remover | 立繪去背工具 | SkyTNT/anime-segmentation | Apache-2.0 | G3 |
| icon-maker | 簡易頭像產生器 | くま。/TRPG WEBツール観測所 | 未授權 | G3 |
| variant-manager | 角色差分管理器 | くま。/TRPG WEBツール観測所 | 未授權 | G3 |
| height-board | 立繪身高比較板 | woolwag3338/character-height-board | MIT | G3 |
| color-palette | 角色配色條產生器 | sotsotssi/CharColorPalette | MIT | G3 |
| emotion-maker | 表情產生器 | sotsotssi/emotion-maker | 未授權（含 39 張素材） | G3 |
| status-bar | 狀態條產生器 | shiki365/status-bar-maker | MIT | G4 |
| chat-window | 聊天視窗產生器 | shiki365/chat-window-maker | MIT | G4 |
| message-box | 訊息框產生器 | shiki365/message-box-maker | MIT | G4 |
| obs-tachie | Discord 通話立繪產生器 | max-enterme/obs-tachie-generator | MIT | G4 |
| character-editor | 角色資料編輯器 | organon-torah/ccfoliaCharacterEditor | 未授權 | G5 |
| room-zip | 房間 ZIP 產生器 | johnko00/ccfolia-room-zip-maker-demo | 未授權 | G5 |
| psd-studio | CCFOLIA & 圖片調色工作室 | fyam-hamu/F_Ccfolia-PSD-Studio | 作者條款 | G5 |
| foreground-frame | 前景框產生器 | shiki365/foreground-frame-maker | MIT | G5 |
| log-converter | CCFOLIA 日誌轉換器 | Eon-00/eon-ccfolia-log-converter | MIT | G5 |
| scenario-cards | 劇本資訊卡片產生器 | くま。/TRPG WEBツール観測所 | 未授權 | G5 |
| scenario-editor | 劇本排版台 | sedn14636361/trpg-scenario-editor | CC0 | G6 |
| coc-typesetter | CoC 劇本排版工具 | 來源不明 | 未授權 | G6 |
| session-log | 跑團紀錄簿 | くま。/TRPG WEBツール観測所 | 未授權 | G6 |
| session-report | 團報產生器 | くま。/TRPG WEBツール観測所 | 未授權 | G6 |
| pair-maker | 角色介紹圖產生器 | baegop157902/PairMaker | 未授權 | G7 |
| character-select | 選角畫面產生器 | sotsotssi/select-your-chara | 未授權 | G7 |
| magic-circle | 魔法陣製作器 | sotsotssi/magic-circle-maker | MIT | G7 |
| acrylic-goods | 壓克力周邊工房 | sotsotssi/acrylic-goods | MIT | G7 |
| video-anim | 影片轉動圖工具 | sotsotssi/video-to-pic | MIT | G8 |
| gif-combiner | GIF 接合器 | sotsotssi/GIF-Combiner | MIT | G8 |
| music-frame | 音樂播放畫面產生器 | zZnaptime/MVmaker（原 zznaptime/1007mv；2026-11 起不公開，頁尾連到作者的 GitHub） | 未授權 | G8 |
| battlemap | 戰鬥地圖產生器 | usagineko7865-debug/battlemap-generator（2026-10-30 起格局另參考 ondras/rot.js） | MIT（rot.js：BSD-3-Clause） | G10（原 G8） |
| trpg-lab | 違法建築的 TRPG 實驗室（9 個子工具＋地圖編輯器） | ihoukentiku | MIT | G9 |
| anime-rig | Anime2.5DRig | 852wa/Anime2.5DRig | MIT | G9 |
| jizura | JIZURA 字面 | 852wa/JIZURA | MIT | 外部連結（不重寫，維持轉址） |
| fantasy-map | 奇幻世界地圖產生器 | Azgaar/Fantasy-Map-Generator | MIT | 外部連結（不重寫；2026-10-29 使用者要求加到首頁的「其他網站」） |
| combat-tracker | 先攻與戰鬥追蹤（2026-11 新收錄；系統通用，5e 的死亡豁免與狀態可以關掉） | Sly Flourish／Lazy GM Tools（mshea/lazy_gm_tools 的 combat_tracker） | 程式 CC0；狀態等規則 SRD 5.2.1（CC BY 4.0，本站翻譯、頁面內署名） | G9 |
| 5e-calc | 5e 速查計算（2026-11 新收錄；遭遇預算、快速怪物數值、能力值點數購買） | Sly Flourish／Lazy GM Tools（encounter_calculator、quick_monster_stats、point_buy_calculator） | 程式 CC0（quick_monster_stats 沒寫，只參考功能）；規則與數值 SRD 5.2.1、SRD 5.1、Lazy GM's 5e Monster Builder Resource Document（都是 CC BY 4.0，本站翻譯、頁面內署名） | G9 |
| fantasy-gen | 奇幻隨機產生器（2026-11 新收錄；NPC、委託、陷阱、地點、地名、地標、遺物、法術捲軸、法術書、武器、護甲、寶藏、自訂產生器） | Sly Flourish／Lazy GM Tools（generators） | 引擎 CC0；名稱 SRD 5.1、SRD 5.2.1、BFRD 1.0、5e Artisanal Database 的共用詞（都是 CC BY 4.0，本站翻譯、頁面內署名）；其餘清單本站自己寫 | G9 |
| floria-veins | 魔法脈繪製工具（翠緑のフローリア）（2026-11-10 新收錄；同人 TRPG『翠緑のフローリア』的魔法脈繪圖板：直線、多角形、塗色、傷害格，好幾張畫布、全員一覽、PNG、讀寫原作的資料；只有繪圖功能，不含規則書的內容） | Nuts-ABCd／floria_canvas | MIT（作品的權利屬於猫憑／六畳間幻想空間，二次創作規定未讀：只做繪圖、頁面內註明非官方） | G9 |
| plot-deck | 劇本骨架抽卡（2026-11-15 新收錄；抽卡組出 TRPG 劇本的骨架，現代與奇幻兩套卡，卡全部本站自己寫） | Xelltis エノキ／Kadan（現代・奇幻 體驗版） | 未授權（作者條款：All rights reserved，只參考功能與數值） | G6 |
| ccfolia-batch | CCFOLIA 角色批次產生器（2026-11-20 新收錄；劇本的 NPC 一次做成一批帶立繪與差分的 CCFOLIA 棋子） | shiki365／キャラクター一括メーカー（shiki365/character-batch-maker） | MIT | G5 |
| char-cutin | 立繪切入產生器（2026-11-27 新收錄；放進立繪與名字做出跑團用的切入動畫：六種型、臉的自動對準、ROUND 編號、WebP／APNG〔640 × 360 自動調整到 1 MB 以下〕、影片、全員 ZIP、CCFOLIA 房間 ZIP） | あまやどり／カットインジェネレーター（BOOTH，v1.1.0 體驗版） | 未授權（條款禁止再散布與改作；只參考功能與數值） | G2 |
| cross-section | 斷面圖產生器（2026-11-27 新收錄；建築從側面切開的斷面圖，分兩批：第一批＝縱向的建築斷面，第二批＝橫向的連結車廂與 CCFOLIA 房間 ZIP） | KIIN／階層・連結マップ制作スタジオ Pro v1.0（BOOTH 販售的工具，使用者 2026-11-27 上傳） | 未授權（ZIP 裡沒有條款，照 KIIN 一貫的處理：條款禁止再散布程式與固有意匠） | G10 |
| yuyake-sheet | 夕色染空角色卡（2026-12-01 新收錄；TRPG『ゆうやけこやけ』〔使用者的規則翻譯『夕色染空』〕的角色卡與一桌的點數管理：緣分〔同桌的角色可以連結〕、奇妙・思念・夢・回憶的增減與紀錄、幕間結算、花費夢加強緣分、夢的分配、列印／PNG、CCFOLIA 棋子；規則書的特技、弱點與說明文不內建） | mrkb-fvtt-modules/fvtt-gss（另參考 Roll20 的 Golden Sky Stories 角色卡〔MIT，只對照欄位〕、ggg123124/Yuyake-Koyake-Card-Worker〔沒有授權，只參考功能〕） | MIT（作品：新紀元社〔TRPGライツ事務局〕，頁面內註明非官方） | G9 |
| skill-card | 技能卡產生器（2026-12-05 新收錄；不綁遊戲的「角色卡／奧義卡」技能卡：技能、被動、關鍵字〔[名字] 插入帶圖示的關鍵字〕、7 個可以改的屬性、PNG；可以載入使用者自己下載的 limbus-id-creator 圖片資料夾〔素材包〕改用那些圖畫，本站不打包、不轉存、不下載那些圖） | ggbb0711/limbus-id-creator（另讀舊版的重新上傳 AnataAria/limbus-id-creator） | 未授權（沒有 LICENSE：只參考功能、欄位與排版；前端附的遊戲圖不收、測試用本站產生的假素材包） | G7 |
| mystery-cast | 謀殺之謎配役（2026-12-06 新收錄；謀殺之謎與多角色劇本的配役：玩家依希望排序角色、標不想要，總名次最小〔匈牙利法〕或公平隨機〔隨機順序輪流挑〕、鎖定、配不出來時說明卡在哪裡；填寫連結與回覆碼收玩家的希望〔沒有後端〕；文字與 PNG） | azumay-ybk/Madamisu_haiyaku（只有一行 README 的點子，沒有程式） | 未授權（沒有 LICENSE；只有點子，功能、演算法與介面本站自己設計） | G9 |
| card-print | 卡牌與小冊子列印（2026-12-06 新收錄；卡片的圖排成在家印、裁的 PDF〔常見卡片尺寸、張數、共用或各自的背面、每頁張數自動算、間距、出血、裁切線與角落標記、長邊翻／短邊翻、雙面偏移校正與對位測試頁〕；PDF 拼成騎馬釘或分台的小冊子〔空白頁、中縫、爬移補償、預覽〕） | mephitrpg/rpg-cards＋lukaszlasek/imposition-imp | MIT／MIT（rpg-cards 的 game-icons 圖示〔CC BY 3.0〕不用） | G6 |

## 3. 群組（共用引擎＋同一套外框）

「合併」的做法是：同一群組的工具共用一個引擎與同一套介面外框，頁面上方有**群組分頁**可以互相切換；
**每個工具仍保留原本的網址**（`tools/<id>/`），使用者的書籤不會失效。

<!-- tools:groups:begin（npm run sync-docs 從 web/src/registry.ts 與 docs/tools.mjs 產生，不要直接改） -->
| 群組 | 共用引擎 | 工具 |
|---|---|---|
| G1 文字演出 | 文字排版（直書、禁則、自動縮小）、逐字動畫時間軸、字型 | textbox、text-fx、text-path、collage-letter、typewriter、cutin、discord-color、speech-bubble、lyric-fx、rpg-screenshot、glyph-maker |
| G2 轉場與動態 | 時間軸、遮罩與轉場、圖片動態 | apng-wipe、scene-transition、loading-maker、bg-motion、screenshot-fx、char-cutin |
| G3 立繪工作台 | 圖片匯入、批次處理、裁切、透明邊偵測、取色 | portrait-size、variant-manager、ccfolia-cropper、icon-maker、color-palette、height-board、emotion-maker、bg-remover、anime-rig、token-maker、line-boil、paper-mini |
| G4 OBS 疊加 | CCFOLIA／Discord 畫面模擬、CSS 產生器、預覽 | message-box、chat-window、obs-tachie、status-bar、ui-frame、stream-pack |
| G5 CCFOLIA 資料 | 房間 ZIP、角色 JSON、聊天面板、日誌解析 | room-zip、character-editor、foreground-frame、log-converter、psd-studio、scenario-cards、scenario-text、ccfolia-batch、table-buttons、image-split、room-layout、retro-sign |
| G6 劇本與紀錄 | 富文本與分頁排版、列印／PDF、紀錄資料庫 | scenario-editor、session-log、session-report、coc-typesetter、review-grid、session-calendar、pdf-compress、scenario-timeline、plot-deck、card-print |
| G11 謎題與機關 | 謎題產生與自動解題、給玩家的互動 HTML、答案加密 | crossword、clue-map、era-map-puzzle、puzzle-sheet、three-view、cipher-maker、jigsaw、beam-puzzle、spectro-puzzle、lock-maker、logic-grid、bomb-puzzle、radio-puzzle、spirit-board、forensic-match、lockpick、stereogram、overlay-cipher、light-reveal、phone-puzzle、pipe-puzzle、slide-puzzle、tile-lights、melody-puzzle、board-game、balance-puzzle |
| G12 線索與道具 | 紙張與材質、向量圖、給玩家的互動 HTML | scratch-card、lock-screen、id-ticket、handout-maker、terminal-prop、seal-maker、clue-board、fortune-slip、bingo-card、secret-letter、certificate、medical-file、browser-page、notice-sign、calendar-prop、book-cover |
| G7 介紹圖與宣傳 | 版型畫布（Konva）、3D（three.js） | magic-circle、pair-maker、character-select、acrylic-goods、ai-fail、char-chart、rank-chart、polaroid、relation-chart、prose-card、captcha-card、social-post、family-tree、qr-maker、pl-profile、skill-card、crest-maker、coin-maker、flag-maker、news-screen、recruit-post、tarot-deck、forum-thread、bottle-label、tier-list |
| G8 影像與動圖 | 影片解碼、動圖編碼、程序生成 | video-anim、gif-combiner、music-frame、geo-bloom、vhs-frame、ambience-mixer、voice-fx、instrument-screen、sound-board、weather-overlay、stain-maker |
| G9 跑團輔助 | CoC 規則（骰子算式、成功等級、DB／體格、衍生值）、5e 的規則資料（`core/srd5`）、戰鬥追蹤 | coc-dice、coc-npc、coc-sheet、house-rules、npc-names、combat-tracker、5e-calc、fantasy-gen、floria-veins、yuyake-sheet、mystery-cast、explore-turns、coc-chase、world-calendar、progress-clock、dice-odds、log-stats、phase-timer、spin-wheel、solo-oracle、hex-flower、party-bag、sky-almanac、npc-sketch |
| G10 地圖與網格 | 格子幾何（方格／六角格、座標、距離）、地圖畫布（Fabric） | battlemap、grid-maker、range-ruler、map-editor、floor-plan、map-fx、world-map、tile-map、cross-section、point-map、reveal-map、metro-map、star-map、constellation、treasure-map、train-timetable、area-marker |

<!-- tools:groups:end -->

上表的「工具」是各群組目前已上線的工具（registry 的順序）。以前寫在表裡的異動：

- G4：ui-frame 2026-10-27 另外加入。
- G6：session-calendar（2026-10-27）、pdf-compress（2026-10-28）、plot-deck（2026-11-15）另外加入。
- G9：2026-11-06 由「CoC 跑團輔助」改名（收錄不限 CoC）。coc-dice、coc-npc、coc-sheet 由 trpg-lab 拆出；combat-tracker、5e-calc、fantasy-gen 2026-11 另外加入（系統通用的先攻追蹤、5e 的速查與奇幻隨機產生器，共用 `core/srd5`、`core/combat`、`core/mirror`）；floria-veins 2026-11-10 另外加入（『翠緑のフローリア』的魔法脈繪圖板，用共用的 PanZoomViewport 盤面）；yuyake-sheet 2026-12-01 另外加入（『夕色染空』〔ゆうやけこやけ〕的角色卡，做法照 coc-sheet）。
- G10：map-editor、grid-maker、range-ruler 由 trpg-lab 拆出；battlemap 從 G8 移來；map-fx 2026-10-25 另外加入（和 screenshot-fx 共用 core/imagefx，進階 3D 用 three.js）；tile-map 2026-11-05 另外加入（點陣圖塊編輯器，共用 PanZoomViewport 盤面與 core/grid，不用 Fabric）。

G9 的決定（2026-10-08，使用者裁定）：trpg-lab 拆成 6 個工具（擲骰＋傷害計算合成 coc-dice、方格＋六角格合成 grid-maker、兩個量尺合成 range-ruler）、
實驗室首頁與共用頁首捨棄（舊網址轉址）；anime-rig 維持獨立工具、放 G3；地圖編輯器用 Fabric（從 npm 打包，舊地圖可以搬過來）；
anime-rig 的臉部追蹤用 npm 的 MediaPipe、模型第一次使用時下載；原作的 OBS 連動不移植（說明改寫成綠幕／透明 WebM 的用法）。

## 4. 技術架構

### 4.1 目錄

```
web/                        新框架（Vite 專案，有自己的 package.json）
  src/ui/                   設計 token 與共用元件（見 DESIGN.md）
  src/core/                 共用模組：storage、files、fonts、encode、timeline、typeset、image、worker
  src/ccfolia/              CCFOLIA 與 OBS 相關的資料格式與選擇器（CCFOLIA 改版只改這裡）
  src/tools/<id>/           各工具：頁面、範本、文字（strings.ts）
  src/tools/<id>/index.html 每個工具一頁（多頁輸出）
  src/index.html、src/home/ 首頁（建置到網站根目錄的 index.html；卡片從 registry 產生）
  tests/                    Vitest 單元測試、Playwright 端對端與視覺回歸
  dist/                     建置產物＝整個網站（不提交；CI 推到 gh-pages 分支）
docs/refactor/              本計畫、流程、設計、各工具規格
tools/<id>/                 舊網址的轉址頁（trpg-lab 的各頁、jizura；照原樣複製進網站）
.github/workflows/          CI：檢查、建置、部署到 gh-pages

網站（gh-pages 分支、web/dist/）：
index.html                  首頁
tools/<id>/                 對外網址：已上線的工具（新框架）與舊網址的轉址頁
next/<id>/                  重寫中的工具（不連到首頁，只供對等驗證）
assets/build/               共用程式與樣式、THIRD_PARTY_NOTICES.md
```

### 4.2 技術棧

| 用途 | 套件 | 授權 |
|---|---|---|
| 建置 | Vite、TypeScript | MIT、Apache-2.0 |
| 介面 | React 19、Radix UI primitives、lucide-react（圖示） | MIT、MIT、ISC |
| 樣式 | Tailwind CSS v4（主題對應到設計 token 的 CSS 變數） | MIT |
| 狀態 | Zustand（含 persist）、zundo（復原／重做）、Immer | MIT |
| 儲存 | idb-keyval（IndexedDB） | Apache-2.0 |
| 檔案 | fflate（ZIP、deflate） | MIT |
| 編碼 | APNG／PNG／減色：沿用 text-fx 自己寫的編碼器並移入 core；GIF：gifenc；MP4／WebM：Mediabunny（需要時） | MIT、MPL-2.0 |
| 背景執行 | Comlink（Web Worker） | Apache-2.0 |
| 2D 編輯 | Konva、react-konva（G5、G7 等需要時） | MIT |
| 3D | three.js、@react-three/fiber（G7、G9 需要時） | MIT |
| 其他（需要時） | ag-psd、pdf-lib＋@pdf-lib/fontkit、marked＋DOMPurify、zod | MIT 等 |
| 測試 | Vitest、Testing Library、Playwright | MIT、Apache-2.0 |
| 格式與檢查 | Biome | MIT |

原則：**所有程式相依都從 npm 打包**，不從 CDN 載入 JS（CDN 只保留 Google Fonts 的字型）。

### 4.3 建置與部署

- `web/` 建置成多頁輸出，`web/dist/` 就是整個網站：首頁 `index.html`、上線的工具在 `tools/<id>/`、重寫中的在 `next/<id>/`、
  共用的程式與樣式在 `assets/build/`，舊網址的轉址頁（`tools/trpg-lab/`、`tools/jizura/`）從 repo 照原樣複製進去。
- **建置產物不提交進 repo**（2026-10 起）：GitHub Actions 在 main 有新 commit 時檢查、建置，把 `web/dist/` 強制推到
  `gh-pages` 分支（orphan，只留最新一次部署）；GitHub Pages 從 `gh-pages` 的根目錄發布。
- 工具清單與上線狀態集中在 `web/src/registry.ts`，建置設定與首頁卡片都從這裡讀；README、ATTRIBUTION 的工具表與工具數、
  本文件第 3 節的群組表由 `scripts/sync-docs.mjs` 從 registry 與 `docs/tools.mjs`（文件才要的欄位）產生（2026-12-06）。
- CI 建置後開首頁與每一個工具頁（`web/scripts/page-smoke.mjs`）：沒有 pageerror 與 console.error、標題與靈感來源和 registry 相同。
- 打包的切分（2026-12）：每頁只打包它用到的元件與模組（`ui`、`core`、`ccfolia` 底下的 `index.ts` 標成沒有副作用；
  入口在 import 時不可以做事，建置時自動檢查），第一次載入的模組合成每一頁都用的 `shared`、多數頁用的小模組 `common`、
  lucide 圖示 `icons-common`／`icons`，其他照用到的頁切；建置時檢查入口與首頁第一次載入的 JS（上限 500 kB）
  （`web/build/chunks.ts`；DESIGN.md 4.0「每頁只載用到的元件」）。

## 5. 遷移階段

| 階段 | 內容 | 完成條件 |
|---|---|---|
| P0 地基 | `web/` 專案、設計 token、元件庫、core 模組、元件展示頁、測試與建置流程 | 元件展示頁可用；`npm run build`、`npm test` 通過 |
| P1 試點 | battlemap、textbox、apng-wipe、portrait-size（小工具，涵蓋畫布、文字、APNG、批次圖片）；text-fx 移入新框架 | 五個工具對等驗證通過並上線；元件與流程依試點經驗修正 |
| P2～P9 | 依群組 G4 → G3 → G1 → G2 → G5 → G6 → G8 → G7 → G9 逐組重寫 | 每個工具對等驗證通過才上線 |
| P10 收尾 | 首頁移入新框架（只有繁中）、移除 `assets/i18n.js` 與所有字典、`vendor/`、舊測試；ATTRIBUTION 改成「靈感來源」清單 | 全站只剩新框架的程式；所有測試通過 |

P10 進度：✅ 首頁移入新框架（`web/src/index.html`＋`web/src/home/`；舊的 `assets/home.*`、`assets/i18n.home.js` 已刪除）；
✅ `assets/i18n.js` 與所有字典、舊版的程式與素材、舊的靜態檢查已刪除（2026-10-09，G9／G10 全部上線後；`tools/` 只剩舊網址的轉址頁，`npm test` 改成檢查轉址頁、repo 的組成與文件）；✅ ATTRIBUTION 改成「靈感來源」清單。和舊版並排比對的單元測試從 git 歷史取回舊版（`web/tests/helpers/legacySource.ts`；CI 先 `git fetch --depth=1` 那兩個 commit）。

每個工具上線時：舊版的檔案、字典、vendor 原始碼一併刪除；舊版所在的 `main` commit 記在 ATTRIBUTION，日後要再對照時可以取回。

## 6. 進度表

狀態：⬜ 未開始　📝 規格中　🔨 實作中　🔍 對等驗證中　✅ 已上線

| 工具 | 規格 | 實作 | 對等驗證 | 上線 |
|---|---|---|---|---|
| （P0 地基） | — | ✅ | — | ✅（元件展示頁 `next/_gallery/`） |
| battlemap | ✅ | ✅ | ✅ | ✅ |
| textbox | ✅ | ✅ | ✅ | ✅ |
| apng-wipe | ✅ | ✅ | ✅ | ✅ |
| portrait-size | ✅ | ✅ | ✅ | ✅ |
| bg-remover | ✅ | ✅ | ✅ | ✅ |
| text-fx | —（無塵室開發，直接移植） | ✅ | ✅ | ✅ |
| status-bar | ✅ | ✅ | ✅ | ✅ |
| message-box | ✅ | ✅ | ✅ | ✅ |
| chat-window | ✅ | ✅ | ✅ | ✅ |
| obs-tachie | ✅ | ✅ | ✅ | ✅ |
| ccfolia-cropper | ✅ | ✅ | ✅ | ✅ |
| icon-maker | ✅ | ✅ | ✅ | ✅ |
| variant-manager | ✅ | ✅ | ✅ | ✅ |
| height-board | ✅ | ✅ | ✅ | ✅ |
| color-palette | ✅ | ✅ | ✅ | ✅ |
| emotion-maker | ✅ | ✅ | ✅ | ✅ |
| typewriter | ✅ | ✅ | ✅ | ✅ |
| text-path | ✅ | ✅ | ✅ | ✅ |
| cutin | ✅ | ✅ | ✅ | ✅ |
| collage-letter | ✅ | ✅ | ✅ | ✅ |
| scene-transition | ✅ | ✅ | ✅ | ✅ |
| bg-motion | ✅ | ✅ | ✅ | ✅ |
| loading-maker | ✅ | ✅ | ✅ | ✅ |
| foreground-frame | ✅ | ✅ | ✅ | ✅ |
| scenario-cards | ✅ | ✅ | ✅ | ✅ |
| character-editor | ✅ | ✅ | ✅ | ✅ |
| log-converter | ✅ | ✅ | ✅ | ✅ |
| room-zip | ✅ | ✅ | ✅ | ✅ |
| psd-studio | ✅ | ✅ | ✅ | ✅ |
| scenario-editor | ✅ | ✅ | ✅ | ✅ |
| session-log | ✅ | ✅ | ✅ | ✅ |
| session-report | ✅ | ✅ | ✅ | ✅ |
| coc-typesetter | ✅ | ✅ | ✅ | ✅ |
| video-anim | ✅ | ✅ | ✅ | ✅ |
| gif-combiner | ✅ | ✅ | ✅ | ✅ |
| music-frame | ✅ | ✅ | ✅ | ✅ |
| pair-maker | ✅ | ✅ | ✅ | ✅ |
| character-select | ✅ | ✅ | ✅ | ✅ |
| magic-circle | ✅ | ✅ | ✅ | ✅ |
| acrylic-goods | ✅ | ✅ | ✅ | ✅ |
| coc-dice（trpg-lab） | ✅ | ✅ | ✅ | ✅ |
| coc-npc（trpg-lab） | ✅ | ✅ | ✅ | ✅ |
| coc-sheet（trpg-lab） | ✅ | ✅ | ✅ | ✅ |
| grid-maker（trpg-lab） | ✅ | ✅ | ✅ | ✅ |
| range-ruler（trpg-lab） | ✅ | ✅ | ✅ | ✅ |
| map-editor（trpg-lab） | ✅ | ✅ | ✅ | ✅ |
| anime-rig | ✅ | ✅ | ✅ | ✅ |

（每個群組開始時把該組工具逐列展開到這張表。共用層：G4 ✅、G3 ✅、G1 ✅、G2 ✅、G5 ✅、G6 ✅、G8 ✅、G7 ✅（版型畫布、3D）。）

### 6.1 P11 新工具引入與上游跟進（2026-10-09 使用者選定）

上游檢查（2026-10-09）：31 個收錄過的上游裡 24 個沒有新 commit；shiki365 的五個工具只有英、韓文介面與說明（功能新版已有）；
zznaptime/1007mv 已經不公開（music-frame 不受影響）；JIZURA 只連到原站。新工具照 [PROCESS.md](PROCESS.md) 第 6 節引入；
未授權的原作只參考功能與做法，程式、文字、素材自己做。

上游檢查（2026-10-18）：60 多個上游裡有 9 個有新 commit（くま。的室内図メーカー v1.05～v1.13、trpg-scenario-editor v3.4～v3.9、character-height-board、4layout、tkmizGeo、dp-cardmaker 等），
另外找了各作者 10/09 之後的新工具與 10/15 之後才收錄的作者的全部 repo。使用者 2026-10-19 選了第一批：室內平面圖讀原作新版檔的相容、劇本排版台的情報／手冊／變數、
證件與票券產生器、錄影帶畫面產生器；另外評估 Maptsukuri（maptsukuri.pages.dev）有沒有值得併進室內平面圖的功能。

上游檢查（2026-10-24）：59 個 GitHub 上游裡 8 個有新 commit，另外找了已收錄作者的新工具與 GitHub 上新作者的跑團工具；結果整理在 [TODO.md](TODO.md)（之後的檢查都更新那份清單）。
music-frame 的原作搬到 zZnaptime/MVmaker（功能沒變），連結已修正。使用者 2026-10-25 選了：room-zip 讀入房間 ZIP 再編輯、scenario-editor 跟進 v3.26。

| 工具 id | 名稱 | 靈感來源 | 原授權 | 群組 | 規格 | 實作 | 對等驗證 | 上線 |
|---|---|---|---|---|---|---|---|---|
| ai-fail | AI 誤判梗圖產生器 | swoonqx/ai-fails-meme-maker | 未授權 | G7 | ✅ | ✅ | ✅ | ✅ |
| scenario-text | 劇本文字產生器（CCFOLIA シナリオテキスト） | shiki365/scenario-text-maker | MIT | G5 | ✅ | ✅ | ✅ | ✅ |
| floor-plan | 室內平面圖產生器 | くま。／TRPG室内図メーカー | 未授權 | G10 | ✅ | ✅ | ✅ | ✅ |
| house-rules | CoC 房規表產生器 | くま。／CoCハウスルール表メーカー | 未授權 | G9 | ✅ | ✅ | ✅ | ✅ |
| speech-bubble | 動態對話泡泡產生器 | sotsotssi/TextBubbleMaker-preview | 未授權 | G1 | ✅ | ✅ | ✅ | ✅ |
| rank-chart | 排行榜產生器（盲選排行） | sotsotssi/would-you-rank | MIT | G7 | ✅ | ✅ | ✅ | ✅ |
| char-chart | 角色分析圖產生器（性格四象限＋關係圖） | sotsotssi/char-quadrant、visual-coupling-map | 未授權 | G7 | ✅ | ✅ | ✅ | ✅ |
| review-grid | 劇本心得九宮格 | sotsotssi/scenario-review | 未授權 | G6 | ✅ | ✅ | ✅ | ✅ |
| polaroid | 拍立得相框產生器 | swoonqx/sw-polaroid | 未授權 | G7 | ✅ | ✅ | ✅ | ✅ |
| crossword | 填字遊戲產生器 | sotsotssi/text2crossword | MIT | G11 | ✅ | ✅ | ✅ | ✅ |
| scratch-card | 刮刮卡產生器 | sotsotssi/Scratchcard | 未授權 | G12 | ✅ | ✅ | ✅ | ✅ |
| discord-color | Discord 彩色文字產生器 | rebane2001（gist：discord-colored-text-generator） | 公有領域（Unlicense） | G1 | ✅ | ✅ | ✅ | ✅ |
| lock-screen | 鎖定畫面訊息產生器（2026-10-09 另外加入） | TEXTSCENE（textscene.netlify.app） | 未授權 | G12 | ✅ | ✅ | ✅ | ✅ |
| relation-chart | 角色關係圖產生器（2026-10-15 另外加入；分批，第一批＝核心） | PaiTei4234／Relationship Chart Maker（itch.io） | CC BY-NC-SA 4.0（繼承：工具目錄以同一授權釋出，見 LICENSE 的例外） | G7 | ✅ | ✅ | ✅ | ✅ |
| prose-card | 短文圖片產生器（2026-10-15 另外加入） | dan0030/writeediter2（문장 엽서 v2） | 未授權 | G7 | ✅ | ✅ | ✅ | ✅ |
| captcha-card | 驗證題梗圖產生器（2026-10-15 另外加入） | dearmysn1p3r/DearMySn1p3r_44（reCAPTCHA Maker） | 未授權 | G7 | ✅ | ✅ | ✅ | ✅ |
| social-post | 社群貼文產生器（2026-10-16 另外加入；通用的相片社群 App 樣式，不用 Instagram 的名稱與標誌） | s2ndrome/4layout（인스타 메이커） | 未授權 | G7 | ✅ | ✅ | ✅ | ✅ |
| geo-bloom | 幾何花紋產生器（2026-10-17 另外加入） | al1scut/tkmizGeo（Geometric Bloom） | 未授權 | G8 | ✅ | ✅ | ✅ | ✅ |
| id-ticket | 證件與票券產生器（2026-10-19 第一批） | dearmysn1p3r/DearMySn1p3r_20（ID Studio）＋DearMySn1p3r_36（Ticket Studio） | 未授權 | G12 | ✅ | ✅ | ✅ | ✅ |
| vhs-frame | 錄影帶畫面產生器（2026-10-19 第一批） | dearmysn1p3r/VHS_Maker | 未授權 | G8 | ✅ | ✅ | ✅ | ✅ |
| lyric-fx | 歌詞演出產生器（2026-10-21 另外加入；第一種風格「散落」，保留之後加其他風格與併入音樂播放畫面產生器的擴充性） | YouRanCoder/LimbusLyricSimulator | GPL-3.0（只參考效果與做法，程式自己寫） | G1 | ✅ | ✅ | ✅ | ✅ |
| rpg-screenshot | RPG 截圖產生器（2026-10-23 另外加入） | dearmysn1p3r/DearMySn1p3r_43（RPG Screenshot Maker） | 未授權 | G1 | ✅ | ✅ | ✅ | ✅ |
| family-tree | 家系圖產生器（2026-10-23 另外加入；分兩批：第一批＝樹的核心、第二批＝過繼、母系外孫、跨家系的婚姻連結、框選範圍匯出、狀態、GM 專用與 PL 版、頭像、SVG，都已上線） | 가계도 편집기（gagyedo.j-segrc.workers.dev） | 未授權 | G7 | ✅ | ✅ | ✅ | ✅ |
| clue-map | 調查熱點圖（2026-10-23 另外加入；本站自己的構想：場景圖上的熱點點開是線索、可以設「先找到某個線索才解鎖」，只借原作「熱區＋解鎖」的想法） | momo102938/MUNgs_click（콕콕） | 未授權 | G11 | ✅ | ✅ | ✅ | ✅ |
| screenshot-fx | 截圖演出產生器（2026-10-23 另外加入；分兩批：第一批＝截圖、畫面、放大框／螢光筆／塗黑、時間軸、PNG／APNG／影片、專案檔；第二批＝運鏡、塗黑的邊界演出、三種 ZIP、細部編輯） | KIIN／スクショ演出スタジオ（BOOTH 付費工具，只參考 Lite 版的頁面） | 未授權（條款禁止再散布程式、固有意匠與範例） | G2 | ✅ | ✅ | ✅ | ✅ |
| map-fx | 地圖演出產生器（2026-10-25 另外加入；分兩批：第一批＝2D 地圖演出〔區域放大、路線・地點、房間遮罩、時間軸、PNG／APNG／影片、X 用 MP4、房間遮罩 ZIP、逐步公開／圖層／連番 PNG 的 ZIP、專案檔〕；第二批＝進階 3D〔房間與走廊、入口、移動路線、沿路線走過去的預覽與 MP4〕；引入時把 screenshot-fx 的引擎抽成共用的 core/imagefx） | KIIN／マップ・見取り図 演出スタジオ（BOOTH 付費工具，只參考 Lite 版的頁面） | 未授權（條款禁止再散布程式、固有意匠與範例） | G10 | ✅ | ✅ | ✅ | ✅ |
| handout-maker | 線索道具產生器（2026-10-27 另外加入；11 種主題的 handout：報紙、通緝令、便條、便利貼、拍立得、系統視窗、遊戲的系統通知、終端機、簡訊、電子郵件，塗黑、印章、紙張質感、附圖濾鏡、清單與 ZIP） | KKumuu/trpgforkk（`D.html`） | 未授權 | G12 | ✅ | ✅ | ✅ | ✅ |
| session-calendar | 團期行事曆（2026-10-27 另外加入；合併兩個原作：場次＋準備事項、年曆＋月曆、多日預定與配色、空檔日期、PNG、JSON／iCal；台灣的國定假日〔新增共用模組 core/holidays〕；送到跑團紀錄簿〔session-log F117〕） | くま。／卓準備カレンダー v0.13、utiyoso/taku_calendar | 未授權 | G6 | ✅ | ✅ | ✅ | ✅ |
| ui-frame | UI 框素材產生器（2026-10-27 另外加入；TRPG・直播與文字冒險兩種用途的透明 UI 框 PNG、世界觀預設與主色配色、TyranoScript 配置程式碼、ZIP） | KIIN／ノベワク STUDIO（BOOTH 販售，只參考免費體驗版的頁面） | 未授權（條款禁止再散布程式） | G4 | ✅ | ✅ | ✅ | ✅ |
| pdf-compress | PDF 壓縮器（2026-10-28 另外加入；qpdf 的結構整理、影像重新壓縮與依解析度縮小、整頁轉圖，批次、前後比對、ZIP；共用模組 core/pdf） | mrflamingchad67/qcompress＋ECgear/wise-pdf | MIT | G6 | ✅ | ✅ | ✅ | ✅ |
| npc-names | NPC 名字產生器（2026-10-29 另外加入；本站原創：日本〔現代、昭和中後期、大正～昭和初期，附假名與羅馬拼音〕、台灣、1920 年代美國的名字，依人數加權抽、種子、鎖定、紀錄、TXT／CSV；共用模組 core/names，coc-npc 的隨機取名也用它） | 本站（名字資料：gimei、japanese-personal-name-dataset〔MIT〕、內政部姓名統計、SSA 與人口普查〔公有領域〕） | —（本站原創） | G9 | ✅ | ✅ | ✅ | ✅ |
| token-maker | VTT 棋子產生器（2026-10-29 另外加入；圓形外框 28 種〔TW 16＋ED 12〕與自訂外框、出框〔魔術棒、筆刷、自動、讀入遮罩〕、名單 60 個與編號組 ZIP、名字牌與弧形文字、徽章、色彩調整與效果、預設外觀、參考輪廓、嵌進 PNG 的設定；共用 core/encode 加 PNG 文字區塊） | arcana-hanna/token-workshop＋CyberDelaai/eidolon-ui＋Sectr99/TokenForge（開口偵測） | MIT | G3 | ✅ | ✅ | ✅ | ✅ |
| qr-maker | QR Code 產生器（2026-10-29 另外加入；點 6 種、角的外框與中心各 7 種、單色或漸層、背景、中間放圖、圓形、版本與錯誤更正等級與模式、讀得出來的檢查、外觀預設 8 組、PNG／JPEG／WebP／SVG；共用模組 core/qr，id-ticket 改用） | kozakdenys/qr-code-styling | MIT | G7 | ✅ | ✅ | ✅ | ✅ |
| pl-profile | PL 自介卡與地雷表（2026-10-29 另外加入；自介卡的欄位與眼睛開關、地雷表 7 類 59 題＋成人向 5 題 × 五級、自訂主題與分類、圖片〔6 種底色〕、純文字〔一般與 Discord〕、分享連結的唯讀檢視、KP 對照表；共用 Chips 加複選、Tabs 切分頁前先失焦） | sonata9x/trpg-profile-maker＋Jara03mofu/trpg-jirai-check＋Tetoriapot/sosaku-sheet-maker＋dearmysn1p3r/DearMySn1p3r_25＋OEC309/trpg-consensus | 未授權 | G7 | ✅ | ✅ | ✅ | ✅ |
| scenario-timeline | 劇本時間表（2026-10-29 另外加入；第一批：真實日期／第 N 天／架空年、事件三種、泳道與巢狀、縮放平移拖曳、年表與列印、GM／PL 檢視、PNG／SVG／文字年表／CSV／專案檔；第二批〔多選、搜尋與篩選、架空曆的月日、關聯線、讀入 vis-timeline 的資料〕2026-10-30 上線；第三批〔年表列出關聯線、架空曆寫到時刻〕2026-10-31 上線；共用 core/csv 加 quotes 與 guard） | visjs/vis-timeline | MIT（二選一） | G6 | ✅ | ✅ | ✅ | ✅ |
| ambience-mixer | 環境音混音器（2026-10-29 另外加入；程式合成的環境音 26 種、自己的音檔、各自的音量與參數、起伏、預設組合 12 個、隨機組合、我的組合、分享連結、定時停止、匯出可以無縫循環的 MP3（lamejs，LGPL-3.0）或 WAV；共用模組 core/audio/ambience、core/audio/mp3） | remvze/moodist（音效不收） | MIT | G8 | ✅ | ✅ | ✅ | ✅ |
| world-map | 世界地圖產生器（2026-11-05 另外加入；分兩批：第一批＝地形〔方格／自由筆刷、六種地形與地表、山林的排法與交界、雪〕、國〔城牆與內城〕、川・街道・航路・國界線・城牆、32 種素材、地名・備註、主題・字型・格線・外框、PNG（公開用／GM 用）、專案檔與原作作業檔、自動產生與地名提案、範本、小地圖、送到地圖演出產生器；第二批＝旅程概算〔和原作並排比對〕、地圖尺寸 16:9／正方形／直式） | KIIN／ワールドマップ制作スタジオ（BOOTH 販售的工具，使用者上傳的 v1.0） | 未授權（條款禁止再散布程式與固有意匠） | G10 | ✅ | ✅ | ✅ | ✅ |
| tile-map | 圖塊地圖編輯器（2026-11-05 另外加入；每格一張圖塊的戰鬥地圖：畫筆、橡皮擦、填滿、圖形 6 種、滴管、選取後跨圖層搬動與轉向、整張移動；圖層 12 層；內建簡易地形 16 種與 Kenney 兩包，匯入自己的圖塊表〔大圖塊〕；圖庫跨地圖共用與備份；PNG〔超過 iOS 上限時分段編碼〕、照實際尺寸分頁的列印 PDF、專案檔；送到地圖演出產生器） | deukrezia/trials（Trials — VTT Battlemap Maker） | 未授權（程式）；內建圖塊 Kenney 的 Scribble Dungeons、Tiny Dungeon 是 CC0 1.0 | G10 | ✅ | ✅ | ✅ | ✅ |
| combat-tracker | 先攻與戰鬥追蹤（2026-11 另外加入；系統通用：先攻、輪數、HP 與臨時 HP、狀態與持續回合〔5e 的 SRD 5.2.1 狀態可以關〕、5e 的死亡豁免、拖曳與鎖定順序、玩家視圖〔另開視窗，共用 core/mirror〕、原作的 JSON、專案檔；5e 速查計算送來的怪物〔共用 core/combat〕） | Sly Flourish／Lazy GM Tools | 程式 CC0；規則 SRD 5.2.1（CC BY 4.0） | G9 | ✅ | ✅ | ✅ | ✅ |
| 5e-calc | 5e 速查計算（2026-11 另外加入；遭遇預算〔SRD 5.2.1 的 XP 預算＋簡易遭遇基準〕、快速怪物數值〔CR 0～30、怪物的特色〕、能力值點數購買〔2024 背景／2014 種族〕；一鍵加進戰鬥追蹤；共用 core/srd5） | Sly Flourish／Lazy GM Tools | 程式 CC0；資料 SRD 5.2.1、SRD 5.1、LGMRD（CC BY 4.0） | G9 | ✅ | ✅ | ✅ | ✅ |
| fantasy-gen | 奇幻隨機產生器（2026-11-05 另外加入，batch-lazygm；NPC、委託、陷阱、地點、地名、地標、遺物、法術捲軸、法術書、獨特武器與護甲、三種寶藏〔Lazy 5e、SRD 5.2、Black Flag〕與自訂產生器；隨機表引擎照原作 generator.js 的語法改寫；名詞「繁中（英文）」） | Sly Flourish／Lazy GM Tools（mshea/lazy_gm_tools 的 5e Artisanal Database，generators） | 程式 CC0；資料：SRD 5.1、SRD 5.2、BFRD 1.0 與 5e Artisanal Database 的共用詞 CC BY 4.0（翻譯、頁面內署名）、location_names CC0；其他清單沒有寫明授權（本站自己寫）；Kobold 的 OGL 內容不收 | G9 | ✅ | ✅ | ✅ | ✅ |
| floria-veins | 魔法脈繪製工具（翠緑のフローリア）（2026-11-10 另外加入；直線、多角形、塗色〔吸附線的交點〕、傷害格；好幾張畫布〔角色 11×11、隨從 6×6〕與全員一覽；草稿的每一點都能復原、右鍵退一點、移動與反轉旋轉、我的圖形；PNG〔這張、全部排成一張、各一張〕；讀寫原作的資料；觸控；魔法植物等規則書的內容不收） | Nuts-ABCd／floria_canvas | MIT（作品：猫憑／六畳間幻想空間，頁面內註明非官方） | G9 | ✅ | ✅ | ✅ | ✅ |
| plot-deck | 劇本骨架抽卡（2026-11-15 另外加入；餘韻、導入、障礙、真相、結局、舞台、焦點、線索、NPC、PC 的關係與秘密；題材 × 氣氛、餘韻、舞台的種類、真相的相性的抽卡偏好；一次抽齊與先挑餘韻、重抽／鎖定／自己挑、放大看；填答（改寫、給個例子）；推理與場景（一道推理題 3 條的檢查）；成品〔列印／PDF、HTML、純文字、送去劇本排版台〕；我的劇本、卡庫；現代 191 張、奇幻 180 張〔2026-12-10 補卡，見 6.1〕，修正第 1 輪全部重寫並和原作比對） | Xelltis エノキ／Kadan（現代・奇幻 體驗版） | 未授權（作者條款，只參考功能） | G6 | ✅ | ✅ | ✅ | ✅ |
| ccfolia-batch | CCFOLIA 角色批次產生器（2026-11-20 另外加入；速記・從劇本貼上〔日文、繁中、簡中的劇本 NPC 資料：黏在一起的寫法、括號、另一版的值、成對的標籤、傷害、小標、PDF 斷行〕、試算表、角色卡網站的 CCFOLIA 輸出 → 棋子清單〔逐行的讀法、改讀法並記住〕；×N、6／7 版與判定的寫法、秘密骰；圖片庫的立繪與差分〔名稱對應，接得上角色差分管理器的檔名〕；只有角色的房間 ZIP〔共用 @/ccfolia；500 個、8 個一列〕、素材 ZIP、角色剪貼簿 JSON；自動儲存、專案檔〔也讀原作的〕、復原 150 步） | shiki365／キャラクター一括メーカー（MIT） | MIT | G5 | ✅ | ✅ | ✅ | ✅ |
| char-cutin | 立繪切入產生器（2026-11-27 另外加入；斬入、橫掠、眼部特寫、升起、重擊〔重擊字〕、VS〔對手或謎之剪影〕六種型，每種型各自的顏色、字型、速度、立繪放大；演員清單〔多張立繪、檔名變名字、臉的自動對準、代表色、ROUND 編號〕記在瀏覽器；WebP／APNG〔640 × 360 照原作的 7 級降畫質→降 fps 放進 1 MB〕、重複／一次、透明／單色、MP4〔不行時 WebM〕、選取的一人或全員 ZIP、CCFOLIA 房間 ZIP〔每人一個切入，名稱預設「@名字」〕；專案檔、復原） | あまやどり／カットインジェネレーター（BOOTH，v1.1.0 體驗版） | 未授權（條款禁止再散布與改作） | G2 | ✅ | ✅ | ⬜ | ⬜ |
| cross-section | 斷面圖產生器（2026-11-27 另外加入；分兩批：第一批＝縱向的建築斷面〔地上與地下最多 12 層、每層最多 5 間的區域與拖曳的隔間、用途 13 種、內牆 7 種、祕密區域；電梯・折返樓梯・直樓梯・梯子・祕密通風管；30 種側面的設備與出現時機〔事件前／事件後〕、事件後倒下・破損；備註與編號；四種環境〔白天・平常、夜・雨、停電・緊急照明、事件後〕與淹水；GM 用／PL 用〔祕密區域偽裝成牆或地層〕；六種圖面樣式、紙的老舊、GL 標高；PNG〔整張／地圖本體／對齊 VTT 的格子、PL 用／公開差分用／GM 用、事件前後兩張〕；自動儲存、專案檔、原作的作業 JSON〕；第二批＝橫向的連結車廂、列車專用的 6 種設備、CCFOLIA 房間 ZIP；共用 core/paperWear 加 canvas 的畫法 drawPaperWear〔從 floor-plan 搬來，輸出逐指令相同〕） | KIIN／階層・連結マップ制作スタジオ Pro v1.0（BOOTH 販售的工具，使用者上傳） | 未授權（條款禁止再散布程式與固有意匠） | G10 | ✅ | ✅（第一批） | ⬜ | ⬜ |
| yuyake-sheet | 夕色染空角色卡（2026-12-01 另外加入；一桌＝一份專案檔、好幾個角色；角色卡〔名字、真身、年齡、性別、PL、四個能力值、基本特技〔花費是數字時「使用」扣奇妙〕、追加特技與弱點、介紹、備忘〕；緣分〔小鎮固定第一列、內容 10 種的建議與提醒〔譯名照規則翻譯的本文：好感、家人、戀慕〕、連結同桌的角色時兩邊一起改、花費夢加強〔花費的表照 fvtt-gss、可以改〕〕；奇妙・思念・夢・回憶的 ±1、直接修改、照原因增減與紀錄；幕間結算〔緊密的緣分 +10；算不算小鎮與 NPC 在規則設定選，預設小鎮不算〕、夢的分配〔一次給予〕、全員幕間結算、同伴之間的緣分、新的場次、規則設定；A4 寬的角色卡〔列印／PNG〕、CCFOLIA 剪貼簿 JSON〔不做房間 ZIP〕；讀 fvtt-gss 的角色 JSON；範例自己編；用詞照使用者的 glossary.json） | mrkb-fvtt-modules/fvtt-gss | MIT（作品：新紀元社，頁面內註明非官方） | G9 | ✅ | ✅ | ✅ | ✅ |
| skill-card | 技能卡產生器（2026-12-05 另外加入；第一批：角色卡〔立繪的位置、稱號、稀有度、特徵、速度・HP・防禦等級・失衡門檻、三種攻擊類型的抗性〕與奧義卡〔等級 I～V、精神消耗、7 個屬性的消耗與抗性〕；攻擊・防禦技能〔屬性、攻擊／防禦類型、技能框 1～3、硬幣、基礎威力與硬幣威力、技能等級、攻擊權重、數量、技能圖〕、被動〔兩列條件〕、關鍵字說明、說明；說明裡的 [名字] 與 [硬幣1]～[硬幣9]、插入關鍵字的對話框；關鍵字清單〔名字、顏色、內建圖形 16 種／上傳／我的圖示／素材包的圖示、說明〕、7 個屬性；橫式／直式；素材包〔ZIP 或資料夾、依資料夾結構與檔名對到卡上的位置、狀態效果依檔名成為關鍵字的圖示、存在這個瀏覽器、不放進專案檔〕與「我的圖示」；卡片清單、PNG〔這張 50／100／200%、全部的卡 ZIP〕、自動儲存、專案檔、復原；沒做的〔文字格式、特殊硬幣、打字時的建議〕見規格 1.8） | ggbb0711/limbus-id-creator | 未授權（只參考功能） | G7 | ✅ | ✅ | ✅ | ✅ |
| mystery-cast | 謀殺之謎配役（2026-12-06 另外加入；角色〔名字、一句介紹、性別、難度、必選、GM 備註、貼上清單〕；玩家與希望〔希望順位：拖曳、↑↓ 按鈕、Alt＋↑／↓，依序點「排進希望」、不想要、鎖定〕；配對〔總名次最小＝匈牙利法，同分依種子、說明是不是唯一；公平隨機＝隨機順序輪流挑，限「挑了還配得完」；沒排的角色算剩下名次的平均；玩家多時觀眾、角色多時沒人演與必選；配不出來時最少的不想要並用 Hall 定理的反例說明卡在哪裡〕；結果表的鎖頭、滿意度摘要、希望一覽；收集希望〔填寫連結只有公開的資訊、填寫頁與草稿、回覆碼〔Discord 不會改的字母〕、貼上回覆碼新加或更新〕；文字〔純文字／Discord〕、PNG、專案檔；共用層沒有改） | azumay-ybk/Madamisu_haiyaku | 未授權（只有點子） | G9 | ✅ | ✅ | ✅ | ✅ |
| card-print | 卡牌與小冊子列印（2026-12-06 另外加入；卡牌：圖片與 ZIP、張數、共用與各自的背面、27 種尺寸與自訂、填滿／完整放進／拉伸與自動轉向、7 種紙與自訂、留白、間距、出血〔延伸邊緣／圖片已含出血〕、自動或自訂每頁張數、直放／橫放、頁邊短線／整條細線／角落標記、長邊翻／短邊翻／只印正面、偏移校正與對位測試頁、預覽、PDF〔原圖直接嵌入〕；小冊子：騎馬釘／分台、空白頁〔最後／封底之前〕、放進半張／實際大小、中縫、爬移、短邊翻／長邊翻、偏移、預覽與頁序表、PDF〔原稿的頁向量嵌入〕；頁序照摺紙的順序更正原作 8 頁以上的錯誤；自動儲存、專案檔〔附圖與 PDF〕、復原） | mephitrpg/rpg-cards＋lukaszlasek/imposition-imp | MIT | G6 | ✅ | ✅ | ✅ | ✅ |
| table-buttons | 隨機表按鈕產生器（2026-12-09 另外加入；CCFOLIA 的螢幕面板＋點擊動作送出 `/roll-table`：隨機表〔表名、骰子算式 NDM／D66、骰值可寫範圍、缺少／重複／超出的檢查、補上缺的骰值、讀入指令／TXT／choice〕、試擲與機率、指令與 TXT；按鈕圖〔8 組範本、大小〔格〕、字型、文字外框、39 個圖示、純色／漸層／透明、實線／雙線／虛線邊框、圓角、底圖〕、PNG 與 ZIP；盤面〔拖曳吸附、方向鍵、對齊、等間隔、自動排列〕；只有面板的房間 ZIP、加進既有的房間 ZIP〔房間資料只插入、其他原本的檔逐位元組相同、原本沒有 `.token` 時加一個〕；自動儲存、專案檔、復原） | Tetoriapot/scenebutton-maker | 未授權 | G5 | ✅ | ✅ | ✅ | ✅ |
| image-split | 大圖分割器（2026-12-09 另外加入；切法〔均分、對齊整格〔1 格＝N px〕、右下補邊到整格〕、每塊的上限〔寬高、檔案大小未滿，預設照原作 README〕、依實際編出來的大小整張圖換更細的格子〔最多 400 塊〕；縮放〔比例、指定寬度〕；格式〔照原檔、PNG〔≤ 256 色自動調色盤，逐像素無損〕、JPG〔品質、底色〕、WebP〔無損／品質〕〕；動圖〔APNG、動態 WebP、GIF：每一塊同樣格數、延遲、播放次數〕；位置清單〔每塊左上角的格座標、相鄰的塊相差幾格〕、ZIP、單塊下載；CCFOLIA 房間 ZIP〔只追加：新的場景〔共用標記、盤面大小配合〕或螢幕面板〕；解碼與編碼在 Worker；自動儲存、專案檔〔附原圖〕、復原；共用層沒有改） | chirorutyoco／ココフォリア用 分割圧縮ツール | 未授權（只參考 README） | G5 | ✅ | ✅ | ✅ | ✅ |
| explore-turns | 探索回合與隨機遭遇（2026-12-09 另外加入；系統通用的時間經過＋隨機事件：推進回合〔回合長度、時間軌、遊戲內的時刻〕、遭遇檢定〔每 N 回合、1D100／1D20／1D12／1D6 或自訂算式、門檻以下／以上、BCDice 風的寫法、逐值算的機率〕、鎖住、只檢定、撤回、新的探索；遭遇表〔好幾張、骰子＋範圍／D66／每列機率相同、數量的骰子、檢查、讀入原作的 CSV／JSON、匯出〕、本站自己寫的五張範例表與五個範例情境；計時器〔真實時間關頁照算、遊戲時間跟著回合〕；5e 的 XP〔SRD 5.2.1，不收 2014 DMG 的遭遇倍率〕；送到先攻與戰鬥追蹤；共用 core/srd5/srd52 加 advancement.ts） | Sectr99/DungeonTracker | 程式 MIT（內建遭遇表等非 SRD 內容不沿用）；規則 SRD 5.2.1（CC BY 4.0） | G9 | ✅ | ✅ | ✅ | ✅ |
| coc-chase | CoC 追逐面板（2026-12-10 另外加入；標準規則〔速度檢定與開始前的逃脫、地點軌與朗讀文字、地點之間的險境與障礙、隨機險境、依 DEX 的順序與對抗 DEX、移動行動與欠下的行動、延後、謹慎的獎勵骰、衝突、載具的全速前進・衝撞・乘客導航、中途加入、突發險境〕與簡易規則〔《Keeper Companion》的移動點數：失去 1D6、花幸運、孤注一擲、幫忙同伴、重傷〕；擲骰盒〔面板內擲／複製 CCFOLIA 指令＋填入外部的骰值〕、日誌、卡庫〔MOV 自動算、貼上 CCFOLIA 的角色資料〕、準備檔與隊伍名單〔讀得懂 coc-chase-manager 第 1～3 版〕；規則速查與範例本站自己寫） | mkapornaky/coc-chase-manager＋ModifyGG-cyber/coc7-mvp-chase | MIT＋MIT | G9 | ✅ | ✅ | ✅ | ✅ |
| room-layout | 房間版面設計（2026-12-12 另外加入；分兩批：第一批＝4 種骨架與窗〔格數照原作〕、參加人數〔一對一／2 人／4 人與先隱藏待機／不限人數〕、7 個配色主題與強調色、從前景圖自動配色三組〔對比 ≥ 4.5〕、背景與前景窗〔照片自動壓到 1 MB 以下〕、時間帶的預覽〔黃昏、深夜、停電、驚悚、回想；core/image 的濾鏡〕、9 種內建部件與 9 種外框、圖片與 APNG〔原樣保留〕、挖洞〔一鍵挖出和前景窗 0 px 對齊的洞，翻轉也算〕、圖層、CCFOLIA 介面遮擋的預覽〔7 種畫面 × 1～4 人，標「估計」；共用 ccfolia/uiGeometry〕、格線與吸附與安全範圍、PNG〔全解析度〕、自動儲存、專案檔、原作的作業檔；第二批＝房間 ZIP〔一個部件一張螢幕面板、規則帶一項一張、透明備忘、每張圖壓到 1 MB 以下、文字與介面部件 2 倍、匯出前的檢查；只用本站驗證過的 CCFOLIA 欄位值，原作的 `plane`、`contain` 等等使用者核對〕、時間帶的場景組〔一開始的場景〕、探索地圖場景〔封面的裝飾用共用標記，切到地圖就消失；部件的「出現的場景」〕） | KIIN／Room Atelier（Web 體驗版 LITE v1.0.0，使用者 2026-12-12 上傳） | 未授權（沒有授權條款，禁止再散布程式；照 KIIN 一貫的處理只參考功能） | G5 | ✅ | ✅ | ✅ | ✅ |
| line-boil | 線條抖動產生器（2026-12-12 另外加入；插圖、立繪、文字的圖做成手繪動畫的線條抖動〔line boil〕：讀圖〔選檔、拖放、貼上；長邊上限 512／800／1200／1600／原尺寸；去背的圖四周留白〕、四種模式〔輪廓優先、全體抖動、手繪色偏、線稿化〕、張數與每秒張數、抖動幅度・起伏的週期・筆尖的粗糙・筆壓・紙的晃動・輪廓集中度・色偏幅度・墨色・線稿門檻・保留原色、預設集 6 組與換一組亂數、固定筆刷〔塗、擦、粗細、柔邊〕、預覽〔一張一張看、洋蔥皮、按住看原圖〕、背景、匯出 GIF／APNG／WebP／影片／連番 PNG／精靈圖、專案檔；分析與每一張在 Worker 裡算；共用層：simplex 雜訊搬進 core/timeline、core/image 的方框模糊） | Midori Tatsuta／LINE BOIL STUDIO（使用者上傳） | 未授權（All rights reserved：只參考功能、演算法與數值） | G3 | ✅ | ✅ | ✅ | ✅ |
| era-map-puzzle | 雙時代地圖謎題（2026-12-13 另外加入；分三批：第一批＝答案〔3～6 位數，全形與連字號自動整理〕、先開口的人、三種線索〔同一個紋章：本站自己畫的 6 個紋章／時之痕跡／只看位置〕、標題與兩個時代名、6 組地點、路線〔輪流放在 A、B 的牌上、假的數字與「下一個」、重新洗牌、手動指定〕、照名字實際解一遍的檢算與提醒、本站自己畫的內建平面圖三種〔洋樓、學校、車站〕與自己的圖〔1 張共用、2 張各一、疊色〕、地點牌〔大小、拖曳、連動或各自移動、吸附原位與 Alt、原位、配合圖片排列、方向鍵、重設〕、三組紙的配色與對調、單人試玩、A、B 的全尺寸 PNG、解答圖、GM 台本、GM 整組 ZIP、專案檔、本站自己寫的範例 3 個；第二批＝玩家的 HTML〔號碼鎖（Web Crypto，只是演出）、本站自己設計的開鎖演出 6 種、各自的結局〕、給玩家的 ZIP、GM 整組加 HTML、帶團進行與診斷、兩圖比較、對照頁、演出範例；第三批＝紙質與老化〔handout-maker 的紙張質感、老化、UV 燈搬進 core 共用〕、跨時代的記號與痕跡〔6 種，本站自己畫〕、UV 隱形墨水〔UV 版地圖、玩家 HTML 的 UV 燈〕、CCFOLIA 每人一個房間〔本站自己設計，等使用者核對〕、從 floor-plan 帶事件前後兩張圖過來〔自動擺牌〕；規格 D1～D54） | KIIN／ふたりの異時図（LITE v1.2.6，使用者 2026-12-13 上傳） | 未授權（檔內沒有授權或規約；照 KIIN 一貫的處理只參考功能） | G11 | ✅ | ✅ | ✅ | ✅ |
| stream-pack | 直播畫面包產生器（2026-12-22 另外加入；使用者看過候選清單後說「修問題跟加新工具」；團名・劇本・系統・名單〔身分、名字、角色名、頭像〕・社群、開場〔倒數幾分鐘或到幾點〕・休息・結尾三個整面的畫面與跑團中・雜談兩個透明的畫面〔鏡頭框 0～6 格、下排／上排／側欄／大格、三種比例、名牌、聊天區、話題條、時鐘、LIVE、社群輪播、盤面的框、框外鋪滿背景〕、9 種風格〔原作 5 種的顏色＋本站設計 4 種〕、主色、字型、動態、背景圖；OBS 場景群組 JSON、瀏覽器來源的網址〔設定在「#」後面，有版本號〕、離線包 ZIP〔單檔 HTML、字型嵌入、`./` 相對路徑〕、PNG、接上聊天視窗與通話立繪、專案檔；給 OBS 開的輕量頁 `scene.html`；共用層：`googleFontSubsetCss` 的 `space`、建置的附加頁；規格 D1～D17；等使用者在 OBS 匯入實測） | z00mggwp/obs-overlay-wizard（`5bb4004`） | MIT | G4 | ✅ | ✅ | ✅ | ✅ |
| puzzle-sheet | 謎題紙產生器（2026-12-22 另外加入；四種謎題共用標題、說明、外觀與輸出：找字〔詞表與提示、中文、注音、英文、數字，三級方向，自動或指定大小，填充字三種來源，每個詞只有一處，沒圈到的字讀得出一句話，放不下時加大到多少〕、迷宮〔5～40 格、三級難度、四種入口出口，只有一條路，走對的路讀得出一句話〕、數織〔手繪、像素字、圖片與門檻，5～40 格，唯一解與要不要猜的檢查，改一格就好的建議，先給幾格〕、數獨〔四級難度、唯一解，答案格讀出指定的數字，文字數獨〕；題號可以重現；8 組配色、共用的紙質與污漬；題目與解答的 PNG〔透明或紙底〕、A4／A3 列印（長詞表換到下一張）、玩家在瀏覽器裡解的單檔 HTML〔解對了顯示加密的一段文字〕、GM 說明、整組 ZIP、專案檔、本站自己寫的範例 4 個；規格 D1～D15） | monitacodes/large-print-word-search-generator、muse-gs32/printable-puzzle-generator、kartarioofficial-cmd/sudoku-engine；數織只參考 20leunam/Nonogram-book-generator 的 README | MIT／MIT／MIT；GPL-3.0（只參考功能） | G11 | ✅ | ✅ | ✅ | ✅ |
| point-map | 地點關係圖產生器（2026-12-22 另外加入；使用者看過候選清單後說「修問題跟加新工具」；不畫平面圖，只畫有哪些地點、怎麼去：地點〔7 種外形含多邊形、名字、給玩家的描述、GM 備註、出沒、標籤、未公開〕、路線〔走路、門、上鎖的門、祕道、樓梯、車程，標示文字、單向、彎折；自動接到外框的邊上、繞開擋路的地點、同一對並排〕、樓層與區域〔連續編號、跨頁的連結〕、符號 22 個與塗鴉、背景圖；剪紙、手繪筆記、地鐵路線圖、黑板、線稿五種風格共 16 組配色；自動排列；GM 版與玩家版〔公開的資料只做一次，編號重新數〕；檢查；PNG、整組 ZIP、列印、地點清單〔純文字、Markdown、劇本排版台〕、專案檔；範例兩個；沒有做的寫在規格 1.7） | ilkkahanninen/mapmaker（`1da0441`） | 未授權（只參考 README 寫的功能；程式、畫法、符號、配色、範例、文字本站自己做） | G10 | ✅ | ✅ | ✅ | ✅ |
| three-view | 三視錯視立體產生器（2026-12-22 另外加入；一個立體，正面、側面、上面看是三個不同的圖，當解謎道具：三個面各放文字〔橫排、直排、共用字型〕、本站自己畫的 18 個符號、圖片〔照透明或照明暗、門檻自動算、反過來〕、手繪的格子〔16～32 格〕，或只用兩面；撐滿／保持比例、加粗；解析度 16～128、自動補正與優先照顧、丟掉沒有貢獻的碎塊、接成一塊〔至少 2 格粗〕、表面一定封閉、方形／圓形底座、方塊／圓滑；每一面的一致率、看得到連接時提醒、怎麼改；單色或各面不同色、6 種材質、光、背景；自動找三面都讀不出來的謎面角度或自己設、GM 的備註、選填的答案；匯出 APNG／GIF／WebP／影片〔一面一面看、轉一圈、搖擺、在答案的角度停一下〕、各角度的 PNG、解答圖、玩家自己轉的單檔 HTML〔約 25 KB、離線可開、可以選靠近時吸住與顯示角度〕、GLB、STL；Worker 裡算、可以取消；共用層：號碼鎖搬到 core/interactive/seal） | chihaya369/voxmitsu | MIT（參考做法，程式、符號、範本本站自己做） | G11 | ✅ | ✅ | ✅ | ✅ |
| reveal-map | 地圖揭露台（2026-12-22 另外加入；面對面與直播用：GM 的頁面看得到整張地圖，另開的玩家視窗只收得到揭開的像素〔送之前擦掉，不是蓋住〕；揭開與蓋住〔格子＋周圍幾圈、圓刷、方塊、多邊形、從平面圖帶來的房間、整張；Alt 反過來、貼齊格子、鍵盤〕、邊緣柔化〔只往揭開的一側〕與淡入；方格與六角格的對齊〔大小、橫向幾格、拖曳格線、框格子〕；隊伍的棋子〔移動時自動揭開、拖曳經過的也揭開、方向鍵〕、地點標記〔10 種本站自己畫的圖示、GM 備註、揭開後玩家看得到什麼〕、量距離；好幾張地圖、黑畫面、玩家視窗停在哪裡〔整張、跟著 GM、框起來的範圍、自己移動〕、重新整理與關掉再開都接得回來、兩個 GM 分頁不會互相蓋掉；匯出玩家看到的 PNG 與遮罩；自動儲存、專案檔、復原、範例；室內平面圖產生器加「在地圖揭露台開啟」〔F345〕；共用層：core/mirror 一段一段送〔選填〕；規格 D1～D22） | jkfrydendahl/Hex-Atlas（另外只參考 winddramon/TMW、the-lich-king/TRPG-Map-Helper 的功能） | MIT（另外兩個未授權） | G10 | ✅ | ✅ | ✅ | ✅ |
| cipher-maker | 密碼與符號謎題（2026-12-22 另外加入；16 種密碼與符號、解答、對照表、三層提示、檢算） | puzztool/puzzle-lib、puzztool/puzztool | MIT | G11 | ✅ | ✅ | ✅ | ✅ |
| jigsaw | 拼圖線索（2026-12-22 另外加入；圖或文字切成拼片、先不給的片、玩家自己拼的 HTML、單片透明 PNG、切線 SVG） | weevilgenius/puzzle-generator | MIT | G11 | ✅ | ✅ | ✅ | ✅ |
| metro-map | 路線圖（2026-12-22 另外加入；放站、接線、45 度自動走線、不存在的車站、玩家版與主持人版、車廂路線條、站名牌） | fibo3090-code/transit-diagram-studio、tnf-inc/metro-map-maker | MIT | G10 | ✅ | ✅ | ✅ | ✅ |
| voice-fx | 錄音道具（2026-12-22 另外加入；17 種聲音、剪、消音、底噪與環境音、提示音、MP3／WAV） | Inkesk-Dozing/Awaaz | Apache-2.0 | G8 | ✅ | ✅ | ✅ | ✅ |
| beam-puzzle | 光束機關（2026-12-22 另外加入；推鏡子、轉鏡子的機關房：出題時確認解得開、解答圖、步驟、玩家自己推的 HTML） | jl9937/ttrpg-mirror-puzzle-generator | 未授權 | G11 | ✅ | ✅ | ✅ | ✅ |
| star-map | 星域圖（2026-12-22 另外加入；六角格星圖、星系與行星、勢力、航線、玩家版與主持人版、星系檔案、航程） | satoru-suzukii/swn-sector-forge | MIT | G10 | ✅ | ✅ | ✅ | ✅ |
| spectro-puzzle | 聲音頻譜謎題（2026-12-22 第二批；文字、圖案或圖片藏進聲音、蓋上環境音、看得清不清楚的檢查、玩家自己打開頻譜圖的 HTML） | alexadam/img-encode | MIT | G11 | ✅ | ✅ | ✅ | ✅ |
| lock-maker | 密碼鎖（2026-12-22 第二批；六種鎖一道接一道、提示與等待、答案加密的玩家 HTML、主持人的答案表） | jhcp/escape-the-room-js | CC0-1.0 | G11 | ✅ | ✅ | ✅ | ✅ |
| terminal-prop | 復古終端機（2026-12-22 第二批；檔案、信件、自訂指令、密碼與登入、玩家自己操作的 HTML、畫面圖片） | flippelt/Immersive-Terminal-for-RPGs | MIT | G12 | ✅ | ✅ | ✅ | ✅ |
| seal-maker | 印章產生器（2026-12-22 第二批；圓章、方印、長條章、日期章、郵戳、火漆；缺墨與暈開；一次蓋 6 次） | fisher0627/DrawStamp_Studio、pansyjs/seal、uetchy/hankogen | Apache-2.0、MIT | G12 | ✅ | ✅ | ✅ | ✅ |
| crest-maker | 紋章產生器（2026-12-22 第二批；盾形、分割、條帶、圖案、冠冕與格言、顏色規則、隨機、一次 12 面） | TiltTek/heraldry | MIT | G7 | ✅ | ✅ | ✅ | ✅ |
| world-calendar | 架空曆法（2026-12-22 第二批；月份、插入的節日、閏年、月亮、紀元、事件、今天往前走、月曆與年曆） | TiltTek/fantasy-calendar | MIT | G9 | ✅ | ✅ | ✅ | ✅ |
| retro-sign | 懷舊招牌產生器（2026-12-22 另外加入；使用者說「我想增加一個懷舊招牌產生器，用來產生昭和時代的店家招牌圖案」；八種招牌各有自己的外形、材質與老化〔琺瑯、燈箱、側掛〔左右、燈箱面或鐵板面〕、霓虹〔玻璃管沿著字的中心線〕、木招牌〔刻字或寫字、金箔〕、布簾〔字跟著每一片走〕、燈籠〔筒形、圓形、一字一個〕、遮雨棚〕；店名、副標、小字、24 個本站自己畫的圖案、直書橫書、字型〔沒有的字換字型並說明〕；舊的程度與種子、個別關掉的痕跡；霓虹、燈箱、燈籠逐字不亮或忽明忽暗；白天、黃昏、晚上與上照的燈；六種牆或透明；角度；18 個範本；PNG、三個時間的 ZIP、閃爍的 APNG／WebP／GIF〔一秒內最多三次、減少閃爍〕、複製圖片、專案檔；共用層：`core/fonts` 的 `missingGlyphs`；規格 D1～D10；驗證三輪，規格 6、7） | kanade0525/showa-retro-css（`2f6e713`）、pauljcoles/neon-sign（`8827280`）、QuQuLa89/neon-through-glass（`ab47fcc`） | MIT／MIT／MIT | G5 | ✅ | ✅ | ✅ | ✅ |
| logic-grid | 推理邏輯題（2026-12-23 第三批；自己填位置與類別、只有一個答案的線索、三種難度、刪去表、解答） | tuchandra/zebra | MIT | G11 | ✅ | ✅ | ✅ | ✅ |
| clue-board | 線索板（2026-12-23 第三批；六種卡片、紅線與關係、分次公開、每個階段一張圖） | Wired-Square/Conspiracy-Board | MIT | G12 | ✅ | ✅ | ✅ | ✅ |
| bomb-puzzle | 拆彈謎題（2026-12-23 第三批；四種機關、手冊編號與炸彈編號分開、玩家的 HTML、解答） | ChallengeSY/katane-blitz | MIT | G11 | ✅ | ✅ | ✅ | ✅ |
| radio-puzzle | 收音機謎題（2026-12-23 第三批；三種波段、語音與摩斯電碼與數字電台、越近越清楚、玩家的 HTML、頻率表） | —（本站自己做） | — | G11 | ✅ | ✅ | ✅ | ✅ |
| spirit-board | 通靈板（2026-12-23 第三批；英文、注音、自己排的字盤、發抖與猶豫、動圖、可以印的板子） | pibulus/ouija | MIT | G11 | ✅ | ✅ | ✅ | ✅ |
| forensic-match | 鑑識比對（2026-12-23 第三批；指紋、DNA 條帶、彈頭紋路、三種難度、都不是、解答） | —（本站自己做） | — | G11 | ✅ | ✅ | ✅ | ✅ |
| coin-maker | 架空貨幣（2026-12-23 第四批；硬幣與鈔票、浮雕與磨損、花紋、整套面額、流水號） | stabla/guillocheJS | MIT | G7 | ✅ | ✅ | ✅ | ✅ |
| flag-maker | 旗幟產生器（2026-12-23 第四批；19 種分割、54 種圖案、隨機、一次 12 面、含意、飄動） | —（本站自己做） | — | G7 | ✅ | ✅ | ✅ | ✅ |
| glyph-maker | 架空文字（2026-12-23 第四批；五種筆觸、銘文、完整與殘缺的對照表） | —（本站自己做） | — | G1 | ✅ | ✅ | ✅ | ✅ |
| fortune-slip | 籤詩與符咒（2026-12-23 第四批；籤詩、御神籤、符咒；20 支籤、一整筒） | —（本站自己做） | — | G12 | ✅ | ✅ | ✅ | ✅ |
| news-screen | 電視新聞畫面（2026-12-23 第四批；三種年代、跑馬燈、直播、收訊不良、動圖） | —（本站自己做） | — | G7 | ✅ | ✅ | ✅ | ✅ |
| constellation | 架空星座圖（2026-12-23 第四批；隨機或自己連、名字與傳說、玩家版） | TreeLizarde/night_sky_generator | MIT | G10 | ✅ | ✅ | ✅ | ✅ |
| progress-clock | 進度鐘（2026-12-23 第五批；圓鐘、進度條、點數；玩家視窗、主持人專用、每一格一張） | CarlosFdez/global-progress-clocks | MIT | G9 | ✅ | ✅ | ✅ | ✅ |
| recruit-post | 招團貼產生器（2026-12-23 第五批；五種風格、三種大小、主視覺、Discord 與 X 的文字） | —（本站自己做） | — | G7 | ✅ | ✅ | ✅ | ✅ |
| dice-odds | 骰子機率（2026-12-23 第五批；精確的分布、四個算式比較、CoC 7 版的獎勵骰與對抗） | Shiroko7/dice-slop | MIT | G9 | ✅ | ✅ | ✅ | ✅ |
| bingo-card | 賓果卡產生器（2026-12-23 第五批；四組題庫、最多 60 張、PDF、玩家自己點的 HTML） | townsean/bingo-card-generator | MIT | G12 | ✅ | ✅ | ✅ | ✅ |
| paper-mini | 紙立牌（2026-12-23 第五批；公釐的高度、背面、三種底座、自動排頁、校正尺、PDF） | cookie-rain/ttrpg-paper-mini-tool | MIT | G3 | ✅ | ✅ | ✅ | ✅ |
| log-stats | 日誌擲骰統計（2026-12-23 第五批；讀 CCFOLIA 的日誌、戰績圖、骰運、成長名單、CSV） | bi9dri/coc-growing-checker | MIT | G9 | ✅ | ✅ | ✅ | ✅ |
| lockpick | 開鎖小遊戲（2026-12-23 第六批；三種金屬、五級難度、檢定結果換難度、限時、解答圖） | pierretusseau/lockpick-minigame | MIT | G11 | ✅ | ✅ | ✅ | ✅ |
| stereogram | 立體視謎圖（2026-12-23 第六批；四種花紋、平行視與鬥雞眼、斜坡、對焦點、解答圖） | KilledByAPixel/stereogram、dgtized/autostereogram | MIT | G11 | ✅ | ✅ | ✅ | ✅ |
| overlay-cipher | 疊圖密碼（2026-12-23 第六批；兩張或三張、對齊記號、透明底、拖著疊的 HTML） | coduri/VisualCrypto | MIT | G11 | ✅ | ✅ | ✅ | ✅ |
| light-reveal | 手電筒線索（2026-12-23 第六批；三種燈、三種場景、字與腳印、照到的說明、玩家的 HTML） | —（本站自己做） | — | G11 | ✅ | ✅ | ✅ | ✅ |
| phone-puzzle | 電話謎題（2026-12-23 第六批；三種電話、語音選單、忙線與傳真、電話簿、號碼表） | —（本站自己做） | — | G11 | ✅ | ✅ | ✅ | ✅ |
| pipe-puzzle | 管線機關（2026-12-23 第六批；三種樣子、自動出題、固定的格子、限時、玩家的 HTML） | HidayetDurandurdu/the-water-lines-of-farawayland | MIT | G11 | ✅ | ✅ | ✅ | ✅ |
| tarot-deck | 塔羅牌製作（2026-12-23 第七批；22 張自畫、三種風格、四種牌陣、翻牌動圖、整副 ZIP） | —（本站自己做） | — | G7 | ✅ | ✅ | ✅ | ✅ |
| forum-thread | 匿名論壇產生器（2026-12-23 第七批；三種版面、代號、時間、一次貼上、逐樓公開） | —（本站自己做） | — | G7 | ✅ | ✅ | ✅ | ✅ |
| instrument-screen | 儀器畫面產生器（2026-12-23 第七批；生命徵象、雷達、測謊機與地震儀、時間表、GIF） | smappaa/live-canvas-ecg-display、junisan/RadarJS | MIT | G8 | ✅ | ✅ | ✅ | ✅ |
| treasure-map | 藏寶圖製作（2026-12-23 第七批；自動的島、15 種地標、路線、三種紙、撕成幾片） | —（本站自己做） | — | G10 | ✅ | ✅ | ✅ | ✅ |
| bottle-label | 瓶身標籤產生器（2026-12-23 第七批；五種標籤、六種瓶子、液體、做舊、手寫的字） | —（本站自己做） | — | G7 | ✅ | ✅ | ✅ | ✅ |
| train-timetable | 列車時刻表（2026-12-23 第七批；四種圖、誤點與停駛、最快的車、換車） | seanyih/TrainDiagramMaker | MIT | G10 | ✅ | ✅ | ✅ | ✅ |
| tier-list | 分級表製作（2026-12-23 第八批；拖曳與鍵盤、級別自訂、文字與圖片、文字版） | joeseesun/hangbang、SuperFola/TierListMaker | MIT | G7 | ✅ | ✅ | ✅ | ✅ |
| phase-timer | 階段計時器（2026-12-23 第八批；分段倒數、玩家視窗、備忘、自動進下一段、時程表） | —（本站自己做） | — | G9 | ✅ | ✅ | ✅ | ✅ |
| spin-wheel | 命運輪盤（2026-12-23 第八批；權重、抽中就拿掉、停在指定結果的 GIF、玩家的 HTML） | CrazyTim/spin-wheel | MIT | G9 | ✅ | ✅ | ✅ | ✅ |
| solo-oracle | 單人神諭（2026-12-23 第八批；是非題、緊張程度、場景檢查、靈感詞、隨機表、日誌） | WickedCreativeSystems/solo-oracle | MIT | G9 | ✅ | ✅ | ✅ | ✅ |
| hex-flower | 六角花隨機表（2026-12-23 第八批；2d6 走一格、三組範例、兩種邊緣、紀錄） | wmudge/hex-flower | MIT | G9 | ✅ | ✅ | ✅ | ✅ |
| party-bag | 隊伍背包（2026-12-23 第八批；誰拿著什麼、重量、錢幣自訂、兩種平分、清單圖） | —（本站自己做） | — | G9 | ✅ | ✅ | ✅ | ✅ |
| slide-puzzle | 滑塊機關（2026-12-23 第九批；自動出題、四種難度照最少步數分、三種樣子、柱子、玩家的 HTML） | —（本站自己做） | — | G11 | ✅ | ✅ | ✅ | ✅ |
| tile-lights | 石板機關（2026-12-23 第九批；四種連動、最少步數、缺格、三種樣子、玩家的 HTML） | —（本站自己做） | — | G11 | ✅ | ✅ | ✅ | ✅ |
| melody-puzzle | 旋律謎題（2026-12-23 第九批；簡譜輸入、五線譜／簡譜／符號譜、四種音色與音檔、彈對才解開的玩家 HTML） | —（本站自己做） | — | G11 | ✅ | ✅ | ✅ | ✅ |
| board-game | 棋局道具（2026-12-23 第九批；四種棋、FEN／SFEN、記號、錄走法、玩家走對才開的 HTML） | —（本站自己做） | — | G11 | ✅ | ✅ | ✅ | ✅ |
| secret-letter | 秘匿信封（2026-12-23 第九批；最多 12 封、各自加密、兩種拆法、密碼表、信封圖） | —（本站自己做） | — | G12 | ✅ | ✅ | ✅ | ✅ |
| balance-puzzle | 天平謎題（2026-12-23 第九批；3～13 枚、三種假法、最少次數、秤法、不能靠運氣、玩家的 HTML） | —（本站自己做） | — | G11 | ✅ | ✅ | ✅ | ✅ |
| certificate | 證書與契約（2026-12-23 第十批；五種樣子、關防與簽名、指印與手印、做舊） | —（本站自己做） | — | G12 | ✅ | ✅ | ✅ | ✅ |
| medical-file | 醫療與驗屍文件（2026-12-23 第十批；四種文件、人體圖標傷痕、超標的檢驗值、藥袋、做舊） | —（本站自己做） | — | G12 | ✅ | ✅ | ✅ | ✅ |
| browser-page | 網頁道具（2026-12-23 第十批；五種頁面、電腦與手機、深色、分頁與網址） | —（本站自己做） | — | G12 | ✅ | ✅ | ✅ | ✅ |
| notice-sign | 告示牌（2026-12-23 第十批；六種牌子、內建圖示、鏽與彈孔、噴漆） | —（本站自己做） | — | G12 | ✅ | ✅ | ✅ | ✅ |
| calendar-prop | 日曆道具（2026-12-23 第十批；月曆與日曆紙、農曆與年號、記號與手寫字、三種紙） | —（本站自己做） | — | G12 | ✅ | ✅ | ✅ | ✅ |
| book-cover | 書封製作（2026-12-23 第十批；六種書、立體／封面／書脊／展開、自己的圖、列印包書的 PDF） | —（本站自己做） | — | G12 | ✅ | ✅ | ✅ | ✅ |
| sound-board | 音效板（2026-12-23 第十一批；20 種合成音效、鍵盤觸發、自己的音檔、下載 MP3／WAV） | —（本站自己做） | — | G8 | ✅ | ✅ | ✅ | ✅ |
| weather-overlay | 天氣粒子（2026-12-23 第十一批；12 種、無接縫循環、透明的 WebP／APNG／GIF） | —（本站自己做） | — | G8 | ✅ | ✅ | ✅ | ✅ |
| stain-maker | 污漬與破損（2026-12-23 第十一批；12 種、六種變化、拖著蓋在自己的圖上） | —（本站自己做） | — | G8 | ✅ | ✅ | ✅ | ✅ |
| sky-almanac | 那一天的天空（2026-12-23 第十一批；日出日落、月相與位置、內建城市與時區、整個月） | mourner/suncalc | BSD-2-Clause | G9 | ✅ | ✅ | ✅ | ✅ |
| npc-sketch | NPC 速寫（2026-12-23 第十一批；十個欄位、四個年代、留著再抽、卡片圖、複製成 CCFOLIA 棋子） | —（本站自己做） | — | G9 | ✅ | ✅ | ✅ | ✅ |
| area-marker | 範圍與狀態標記（2026-12-23 第十一批；五種形狀、照格子算、七種效果、狀態標記與 A4 列印） | —（本站自己做） | — | G10 | ✅ | ✅ | ✅ | ✅ |

上游更新的跟進（已上線的工具加功能，照一般的規格修訂與驗證）：

| 工具 | 內容 | 來源 | 狀態 |
|---|---|---|---|
| text-fx | 自訂範本（存、讀、用檔案分享）、批次匯出、理智檢定（SAN）範本 | くま。／文字画像APNGメーカー v1.05～1.12 | ✅ |
| anime-rig | 相容 see-through 的輸出：左右分割的圖層名稱（`irides-r` 等，依位置判斷左右）、讀深度 PSD／`.psd.json` 做轉頭視差、使用說明附連結（2026-10-27） | shitagaki-lab/see-through（Apache-2.0；只對應輸出格式，沒有用它的程式） | ✅ |
| color-palette | 併入「色票櫃」與「配色卡」，三種呈現共用同一份角色清單（名字、立繪、圓形頭像、各部位的顏色與「無」、代表色）：色票櫃的依亮度／色系排序、點色塊複製色碼、整櫃 PNG 與個人色碼表；配色卡的 k-means 自動取色（共用 `core/image/kmeans`）、繁中色名（`core/colornames`）、混色帶、PNG／GIF；配色條的取色視窗加「依顏色分群」；自動儲存與專案檔（2026-10-28） | saturn97v/Color-shelf、dearmysn1p3r/Colorpalettecard_Maker（都未授權） | ✅ |
| text-fx | 第四個模式「SF 標題」：8 種 HUD 範本、代碼與編號、解碼登場、光暈、顆粒雜訊、掃描線、故障、三種播放方式、APNG／WebP（2026-10-26） | Mellow Noise／SF 타이틀 메이커（未授權） | ✅ |
| pair-maker | 背景改成單色或圖片（可模糊）、段落標題可以改（雙人資料卡）；多人資料卡每列 2～5 張 | baegop157902/PairMaker 2026-10-01 | ✅ |
| log-converter | 新增匯出 EPUB 電子書 | sotsotssi/CcfoliaLogConverter（未授權） | ✅ |
| session-log、session-report | 跑團紀錄簿的 SKP 角色；團報產生器用括號包住選取的文字、裝飾面板分頁 | くま。 session-log-tool v1.100、session-report-generator v1.73～1.76 | ✅ |
| floor-plan | 再補範本：學校、警局、寺廟、洞窟等（目前 8 個，見規格 7. D10）→ 2026-10 補 7 個（學校、警察局、圖書館、寺廟、洞窟、山中小屋、地下教團據點），分類改成四類 | 本站 | ✅ |
| char-chart | 關係圖的頭像可以調整範圍（目前固定取圖片中央；可用共用的 ImageFrameDialog） | 本站 |✅ |
| char-chart、review-grid | 兩個工具的 `images.ts`（縮到長邊 1024、存資產庫、讀回圖片的 hook）幾乎相同，合併成 `core/assets` 的共用函式 | 本站 |✅ |
| bg-remover | 去背方式加「AI＋背景色」（AI 漏掉的深色細部用背景色補回、AI 留下的背景色去掉）、純色背景可以有多個背景色（含兩色之間的混色）、去掉孤島、AI 結果完全不透明（原作捨去到 254） | 本站（使用者 2026-10-10） | ✅ |
| speech-bubble | 靜態的對話卡片長圖（整合 aokmri/dp-cardmaker 的功能）：整段貼上拆成泡泡、左右兩側的預設樣式、說話者＋日期、卡片底（紋理、背景圖）、比例、自由拖曳、樣式預設檔；泡泡裡的部分文字格式（粗體、斜體、刪除線、底線、顏色、螢光筆） | aokmri/dp-cardmaker（未授權，2026-10-15 使用者決定整合） | ✅ |
| relation-chart | 第二批「標籤與群體」：標籤庫、陣營框／標籤網／群組收合、標籤與陣營框的顯示設定、標籤圖例、群體關係（F181、F182、F173、F123、F093）＋檔案庫的外框（F193a～e） | PaiTei4234／Relationship Chart Maker（2026-10-16 使用者：「把角色關係圖做完」） | ✅ |
| relation-chart | 第三批「角色與關係的資料」：角色庫與變體、關係庫、連線總表、角色資訊／看法／角色卡、數值圖表、頭像框、角色字型與匯入字型、交換位置模式（F057、F092、F094、F060、F192a～e、F058、F059、F061；圖表節點移到第四批） | 同上 | ✅ |
| relation-chart | 第四批「畫布、檢視與分享」：便利貼、世界觀與備忘錄、遠近簡化（LOD）、唯讀瀏覽模式、統計與尋路、設定集、嵌入模式與壓縮頭像、再次匯出（F190、F191、F116、F117、F118、F174、F146、F147）＋圖表節點（F192f、F192g） | 同上 | ✅ |
| relation-chart | 第五批「版本與動畫」：版本快照、分頁庫、檔案庫、時間軸分頁、GIF／影片匯出（F015、F027、F193、F028、F148） | 同上 | ✅ |
| 全站 GIF | 全不透明的 GIF 打開共用編碼器的 `cropFrames`（第 2 格起只寫變化的矩形，檔案小很多；lock-screen 引入時加的選項，見其規格 D7）→ 2026-10 改成預設開（DESIGN.md 4.2「GIF 只寫變化的範圍」） | 本站 | ✅ |
| 全站 | 介面文字的「保存」改成「儲存」（28 個工具 60 處；「方便保存、分享」這類「留著」的意思不改；DESIGN.md 第 5 節，scenario-text 對等驗證時發現） | 本站 | ✅ |
| floor-plan | 讀原作 v1.05 以後的地圖檔：新的門窗、房間、牆種類對應到最接近的既有種類並通知（目前不認得的門窗會被直接丟掉） | くま。／TRPG室内図メーカー v1.05～v1.13（使用者 2026-10-19） | ✅ |
| scenario-editor | 情報區塊、手冊（HO）、變數（`{HO1}` 等，匯出的 HTML 填 PC 名後全文替換、點一下複製）；讀原作 v3.8 以後的原稿 | sedn14636361/trpg-scenario-editor v3.8.0～v3.9.0（CC0，使用者 2026-10-19） | ✅ |
| floor-plan | 分享連結（地圖放進網址；另有拿掉 GM 資訊的 PL 用連結，打開時可以復原）、房間編號圓標（文字的圓標樣式、一鍵依序替房間編號） | GMW／Maptsukuri（maptsukuri.pages.dev，未授權，功能參考；使用者 2026-10-19 選 2、3） | ✅ |
| bg-motion | 「圖片切換」模式：每張圖各自的顯示秒數與切到下一張的效果（約 25 種）、頭尾的出現／消失演出、尺寸預設與放法、緩急曲線、超過容量上限時自動降畫質→fps→尺寸 | utiyoso／きりかえメーカー（utiyoso/kirikae-maker，未授權，功能參考；使用者 2026-10-20） | ✅ |
| floor-plan | 第一批（原作 v1.05～v1.13 的小功能）：棋子用方格（0.5～3 m，匯出對齊）、沿牆拖曳放門窗與開口、刪除房間時一起刪裡面的東西、範本的後台類房間預設 GM 專用 | くま。／TRPG室内図メーカー v1.05～v1.14（使用者 2026-10-22「3批都做」） | ✅ |
| floor-plan | 第二批：新的門窗 7 種、牆 3 種與每個房間的牆種類、房間 14 種、外觀樓層（屋頂）與「顯示內部」；讀原作新版檔時保留這些種類 | 同上 | ✅ |
| floor-plan | 第三批：家具擴充（約 230 種、含貼在牆上的素材，圖形自己畫）、家具與範本的標籤搜尋、更多自己設計的範本（分批） | 同上 | ✅ |
| lyric-fx | 逐句手動調整：在預覽上點選一句拖曳位置、旋轉角度，逐句改文字顏色、發光顏色、大小、透明度與字型；調整過的句固定不動、其他句照樣避開它 | 本站（使用者 2026-10-23 要求） | ✅ |
| scenario-editor | 跟進原作 v3.10～v3.26（三批）：儲存選單（存到瀏覽器的命名版本／JSON）、每頁紙色與背景花紋、浮動視窗、「→ 附錄」「↩ 回到」與場景轉換連到標題、文字以 pt 設定大小；頁面圖片（圖層、外框、陰影、％／px）、markdown 輸入與 `::`／`#` 候選、不分頁的 HTML 與章目錄；段落裡的段落、特殊區塊與範本、按一下複製、變數清單直接改、作品清單讀入 JSON、↑↓ 跨段、Esc 一次取消、在下面新增 | sedn14636361/trpg-scenario-editor v3.10.0～v3.26.0（CC0，使用者 2026-10-25） | ✅ |
| room-zip | 讀入 CCFOLIA 匯出的房間 ZIP 再編輯、再匯出：圖片變素材、房間設定、場景、面板、棋子、切入、劇本文字都帶進來，不能編輯的資料原樣寫回（不改直接匯出與原檔逐欄相同） | 756y/ccfolia_scene_maker（未授權，功能參考；使用者 2026-10-25） | ✅ |
| social-post | 跟進原作到 `beb5ef1`：首頁動態（限時動態列、朋友的貼文、未讀與紅點）、朋友身分與看過的灰框、私訊列表與對話（泡泡色、附圖、已讀）、多則我的限時動態與接著看、限時動態列與貼文照片滑動、進度條預設 1 段、PNG 失敗時降解析度；資料版本 3 | s2ndrome/4layout 2026-10-17～10-26（未授權） | ✅ |
| height-board | 跟進原作到 `2407161`：頭頂／腳底線拖到圖外、練習人形的操作導覽、手機與平板版面（分頁、收合）、兩指縮放、清單長按排序、設定欄寬度拖曳、讀原作的 `.hboard`、讀不到的圖先保留；共用層新增 GuidedTour、useMediaQuery、長按排序、兩指縮放，並修正通知按過動作鈕後不會消失 | woolwag3338/character-height-board 2026-10-16～10-24（MIT） | ✅ |
| pdf-compress | 大檔省記憶體模式（100 MB 以上：Worker 直接讀檔、候選減少、結果存成 Blob），依實測把上限從 200 MB 提高到 900 MB（整頁轉圖 600 MB；裝置記憶體小於 8 GB 時依比例降低） | 本站（使用者 2026-10-28） | ✅ |
| 全站播放列 | 共用的 Transport 加「回到開頭」（暫停並停在第一格）；有空白鍵播放的工具加 Home 快捷鍵（18 個工具） | 本站（使用者 2026-10-28） | ✅ |
| floor-plan | 跟進原作 v1.15：雙開拉門、8 種家具（健身器材、澡堂洗身區、小便斗、蹲式馬桶、長型洗手台）、健身房範本（格局與器材配置自己設計）、讀原作 v1.15 的地圖檔；專案檔版本 6 | くま。（未授權，只參考功能） | ✅ |
| npc-names | 導入弄墨 Inknomu 的姓名語料：8 個地區（日本、台灣、韓國、英國、美國、俄羅斯、北歐、奇幻）29 個年代與種族的包（姓 2,148、名 6,600，附涵義；CC BY 4.0），和依人數的名單並存；中性、階級、國家、原文／拼音、涵義的顯示、「關於這份語料」與資料來源、輸出（全名／只有名／只有姓）、查名字（在語料裡搜尋姓名）；共用 core/names/corpus、Segmented 的 `columns` | 弄墨 Inknomu《角色姓名產生器》（CC BY 4.0；程式沒有授權，只參考規則）；使用者 2026-10-29 | ✅ |
| npc-names | 依真實人數的名單也附涵義（F57）：日本、台灣、美國的人數名單抽出的姓或名，考據語料裡有同一個時附上那一筆的涵義與出處一行（日本要寫法與讀音都相同；依人數名單的年代決定包的順序；只顯示涵義、不顯示備註）；CSV 的涵義欄；共用 core/names/corpus 的 `countNameMeanings` | 本站（使用者 2026-10-29；涵義是弄墨 Inknomu 的語料，CC BY 4.0） | ✅ |
| geo-bloom | 跟進原作到 `edb6828`：三角心與三角環、摩斯環（自訂文字）與摩斯橋、放射線的起點、貼著放、線的丟失、線不跨線、把種子刻進圖形與從圖片讀回（和原作互相讀得出來）、範本 8 組；資料版本 2 | al1scut/tkmizGeo（未授權，只參考功能） | ✅ |
| floor-plan | 參考 KIIN「マップ制作スタジオ」：打通兩間房（共用牆放門或自動走廊）、自動擺放家具、家具跟著房間縮放、桌上小物跟著桌子、L 形房間、黑色電影與監視終端兩種顯示樣式、紙的污漬與摺痕、座標標示（A1、B2）、VTT 用的整格匯出（每格 50／70／100 px）、在地圖演出產生器開啟（共用 core/handoff）；專案檔版本 6 → 7 | KIIN／マップ制作スタジオ v1.0（未授權，只參考功能）；使用者 2026-10-29 | ✅ |
| floor-plan | 範本的 L 形走廊（山中小屋 2F、大學社團大樓 1F／2F、博物館 1F／B1）與 L 形的「門廳」（魔法師之塔 1F）；「在地圖演出產生器開啟」帶有名字的房間範圍（含 L 形、GM 專用；共用 core/handoff 加房間） | 本站（KIIN 那一批沒做的，使用者 2026-10-29 要求做完） | ✅ |
| map-fx | 平面圖帶來的房間範圍一次做成房間遮罩、L 形的房間遮罩（四種樣式、邊界演出、ZIP、進階 3D 拆成兩間；共用 core/imagefx 加 `redactShape`） | 同上 | ✅ |
| ambience-mixer | MP3 匯出（lamejs，LGPL-3.0；只在匯出 MP3 時載入、Worker 裡編碼、自己寫 LAME 的 Info 標頭讓循環無縫，共用 core/audio/mp3）；再合成「雨打在帳篷／傘上」「房間底噪」與兩個預設組合 | 本站（使用者 2026-10-29 選 MP3） | ✅ |
| id-ticket | 第三個類別「SF 證件」：活動證、公民 ID（機讀區照 ICAO 9303 TD2）、執照卡、操作員 ID、通行證；照片的單色化／網點／抖色（既有 7 款也能用）、浮水印與裝飾圖；所有證件的掛繩四種選擇（只在預覽／不要／掛繩孔／掛繩孔＋掛繩，匯出照選擇；打孔時上緣的字避開孔）；資料版本 2 | CyberDelaai/sinforge-ui（MIT）；使用者 2026-10-30 | ✅ |
| battlemap | 格局：挖掘式、均勻房間、格狀房間、天然洞窟、三種迷宮（參考 rot.js 改寫，用本站的種子亂數）；地圖尺寸 10～60 格、每格 50／70／100 px；大地圖在 Worker 裡畫、只畫最新的一筆；預設設定與改版前逐位元組相同 | ondras/rot.js（BSD-3-Clause）；使用者 2026-10-30 | ✅ |
| scenario-timeline | 第三批：年表與文字年表列出關聯線（GM 專用的不給 PL）、架空曆寫到時刻（24／60）；專案檔版本 3 | 本站（第二批沒做的 D28、D29） | ✅ |
| scenario-timeline | 參考 KIIN「事件タイムライン・アリバイ図面スタジオ」第一批：證詞與真相、公開範圍（公開／偽裝／伏字／完全保密）與調查後公開、人物別的視角與匯出、退場時刻、進行表、時刻／日程／倒數／階段的標示與固定吸附、插入與縮短、推理劇本範例「紅幕劇場的首演之夜」；專案檔版本 4 | KIIN（未授權，只參考功能；使用者 2026-11-11 上傳，選併進 scenario-timeline、分兩批） | ✅ |
| scenario-timeline | 參考 KIIN「事件タイムライン・アリバイ図面スタジオ」第二批：「推理」分頁（不在場證明空白、同席調書、時間切片、聚光、段階公開）、紙的樣式 7 種與老舊、標題字體、圖下方的調書、A4 自動分頁的 PNG；專案檔版本 5；共用 `core/paperWear`（從 floor-plan 搬來）；floor-plan 範本對話框的點擊修正 | KIIN（未授權，只參考功能） | ✅ |
| 共用 ui | 只有少數工具用的 36 個元件改成各自的入口（`@/ui/<檔名>`）：共用區塊 870 → 651 kB，每頁少 190～271 kB，沒有工具變大（DESIGN.md 4.0「分開的入口」） | 本站（內部改善，2026-10-25 記下） | ✅ |
| token-maker | 跟進 token-workshop `ce4c62b`：rle8 軟遮罩與 TW 的 WebP、自動改成軟的邊緣、一鍵修邊、去光暈、去掉小縫隙、去雜點與填洞、套索、檢視遮罩、鍵盤操作、桌面尺寸預覽、漸層的色彩平衡；資料版本 2 | arcana-hanna/token-workshop（MIT；使用者 2026-11-05） | ✅ |
| vhs-frame | 跟進 VHS_Maker `e5d589e`：多個場景、開場雪花與關機、日期戳記、頻道、左右反轉、字幕的樣子、色調與亮度飽和度、弧面暗角圓角、效果開關、PAUSE 雜訊帶、PNG 大小、GIF 色數；新功能預設關；資料版本 2 | dearmysn1p3r/VHS_Maker（未授權，只參考功能與數值；使用者 2026-11-05） | ✅ |
| vhs-frame | 參考 NTSCRT：映像管的螢光粉遮罩與光暈、比較原圖、數位攝影（網路攝影機、視訊通話、MiniDV、早期網路影片、datamosh）、Screen Loop（攝影機拍電視的畫面隧道）、六組樣子；參考 ntsc-rs 移植 NTSC 訊號；新功能預設關；資料版本 3 | finnmckenty/NTSCRT（那時未授權，只參考功能；2026-11-10 稍後改 MIT）、ntsc-rs（crates/ntscrs，MIT）；使用者 2026-11-10 選「1～4、6」 | ✅ |
| id-ticket | 補收 sinforge-ui 剩下的功能：條碼與晶片各 6 種、日期格式、光暈／顆粒／掃描線、數位證件、名字產生器（離線、Inknomu 語料）、複製圖片、預設集、既有 7 款的浮水印與裝飾圖、自組底版；資料版本 3 | CyberDelaai/sinforge-ui（MIT；使用者 2026-11-05） | ✅ |
| floor-plan | 參考 KIIN「マップ制作スタジオ」v2.0 第一批：夜的暗度與光源、7 種內裝預設、整張地圖轉 90° 與反轉、家具的細角度與倍率、圓形配置、船的家具與逆時針螺旋梯、地板 3 種、下繪圖、揭露用的匯出、自由線；專案檔版本 8（第二批的曲線房間、甲板在 TODO） | KIIN（未授權，只參考功能；使用者 2026-11-05 上傳） | ✅ |
| floor-plan | 參考 KIIN「マップ制作スタジオ」v2.0 第二批：曲線的房間 15 種（圓、橢圓、半圓、圓頂、八角形、圓角、倒角、船首、船體…）與形狀的切換、沿著曲線的自動牆與門窗、家具的碰撞與內裝預設照外形、整張變形帶形狀、甲板的欄杆與段差線（只對新畫的甲板，舊地圖不變）、甲板上打通兩間船室、客輪範本；送到地圖演出產生器的曲線範圍（共用 core/handoff 的 `poly`、map-fx 的曲線遮罩）；專案檔版本 9 | KIIN（未授權，只參考功能；使用者 2026-11-05 選「第二批現在做」） | ✅ |
| floor-plan | 參考 KIIN「立体フロアガイド制作スタジオ」第一批：立體樓層圖（所有樓層疊起來的斜俯瞰圖、立體視角）、樓層總覽、快速建立樓層與把外框複製到上一層、祕密樓層（PL 看到「？？？」）、立體樓層圖與樓層總覽的匯出、三層樓範本「鐘錶行」；專案檔版本 10 | KIIN（未授權，只參考功能；使用者 2026-11-09「加入這個」，選併進 floor-plan、分兩批） | ✅ |
| floor-plan | 參考 KIIN「立体フロアガイド制作スタジオ」第二批——演出：房間與樓層藏成「？？？」再一步步公開、移動路線（依序點房間、跨樓層經過樓梯、自由箭頭）、時間軸與公開時機、自動產生演出、播放與鏡頭跟隨、WebM／MP4、逐步公開 ZIP；打開演出時才載入；專案檔版本 11 | KIIN（未授權，只參考功能；使用者 2026-11-09「第二批也做」） | ✅ |
| floor-plan | 參考 KIIN「マップ制作スタジオ」v3.0：事件前／事件後兩種狀態（家具、文字、自由線、手畫的牆、門窗的出現時機，家具倒下・翻亂、門窗破損、事件後才停電，匯出選狀態或兩張一起存、PL 用連結只帶一個狀態）、和家具・日本庭園・事件痕跡 15 種、榻榻米的三種鋪法與地板「榻榻米」、房間分頁「日式宅邸」7 張、範本「老鋪町家（事件前後）」（自己設計）、Z／X 縮放、重疊的家具換選、旋轉按鈕；專案檔版本 12 | KIIN（未授權，只參考功能；使用者 2026-11-12 上傳 v3.0，選一批全做） | ✅ |
| vhs-frame | 跟進 NTSCRT `352b4dc`（改 MIT 之後）：數位攝影的方塊色（Microsoft Video 1）與 CD-ROM 格式、CCD 的反應、彩虹鋸齒、低光雜訊、銳利化的寬度、單場的掃描線、壓縮優先的順序、Screen Loop 的亮度鍵反過來、照 NTSCRT 預設集的六組新樣子；新設定預設等於以前；資料版本 4 | finnmckenty/NTSCRT（MIT；使用者 2026-11-12「1 和 2 都做」） | ✅ |
| token-maker | 跟進 token-workshop `70f1503`：預覽的畫布邊界、畫布貼合、讓出框配合畫布邊界（縮小到剛好、往上下左右推）、外緣淡出、配合外框調整圖片的顏色；新設定預設關；資料版本 3 | arcana-hanna/token-workshop（MIT；使用者 2026-11-12「1 和 2 都做」） | ✅ |
| chat-window | 跟進 chat-window-maker v1.12、v1.14（`157fcb6`）：訊息消失後視窗也消失（要先開「過一段時間後消失」，OBS 31；秘匿分頁用範本先開著）、長訊息捲動的「名字固定、只捲本文」（新的預設開，舊的存檔與專案檔照以前的捲法）；v1.13 只改原作介面，不跟；專案檔與自動存檔版本 2 | shiki365/chat-window-maker（MIT；使用者 2026-11-20「小改進一批」） | ✅ |
| chat-window | 「隱藏介面」分頁：OBS 開 CCFOLIA 房間網址時隱藏介面的自訂 CSS（22 個部分、一鍵勾選、可以接上聊天視窗的 CSS）、模擬房間畫面的預覽；選擇器照 ccfoliaCSS（1.36.2）與 ngo1009db-hub（1.36.4）比較新的，放在共用的 `@/ccfolia`（`roomPage.ts`、`mock/roomUi.ts`） | yudukiak/ccfoliaCSS（`a3e1365`，MIT；同上） | ✅ |
| coc-sheet、coc-npc | 參照式聊天面板：技能寫進 CCFOLIA 的參數、聊天面板用 `{技能名}` 參照（屬性、DB、傷害裡的屬性名稱也參照，不寫「//名稱=值」）；coc-sheet 可以只放有點數的技能；預設關、沒開時輸出逐字相同；專案檔版本 2；共用 `core/coc` 加 `palette` | 65256619ko-sudo/TRPG_Char_Maker（`57d61bf`，MIT；同上） | ✅ |
| scene-transition | 參考くま。「演出APNGメーカー」：剪影轉場 4 種（花瓣飛舞、羽毛飄落、眨眼、蝙蝠群；新的「剪影」類，E54～E57；揭開＝最先蓋上的先飛走、蓋滿保證、程式自己點陣化）、預覽的立繪（背景 → 立繪 → 轉場，拖曳、拖角、方向鍵、大小）、背景圖與立繪記在瀏覽器（不匯出、不進復原）；既有 53 種的輸出逐位元組相同、自動儲存版本不變 | くま。（未授權，只參考功能與數值，圖形自己畫；使用者 2026-11-20「先做小的部分」） | ✅ |
| cross-section | 第二批（2026-11-27）：橫向的連結車廂（縱向與橫向隨時切換、同一個專案檔；最多 10 節、機關車〔蒸氣／電氣〕與 8 種車廂、4 節以上自動折成兩段、車廂裡的區域〔最多 4 間〕、連結器 4 種、車頂的移動路線與艙口、床下的祕密空間、車外的景色 5 種、兩個自己做的範例、讀原作的橫向作業檔）、列車專用的 6 種設備、CCFOLIA 房間 ZIP（每個區域的遮罩 3 種、無記名、祕密區域零色差的偽裝、4＋1 個場景、本站自己畫的切入 APNG、自動結束用的無聲 MP3、KP 操作說明圖、KP 準備包與 CSV 對照表、大棋子）；共用層沒有改 | KIIN／階層・連結マップ制作スタジオ Pro v1.0（未授權，只參考功能） | ✅ |
| vhs-frame | 照 NTSCRT `d90284c` 的新預設集加三組樣子：CRT 光柵（EP 錄影帶）、DV 攝影機（4:1:1）、掉資料的網路攝影機（本站沒有的錄放影機、數位攝影以外的縮小、單片感測器以既有的設定近似；靠 Glitch 階段與時間軸的 snappy jerks 不做）；樣子的按鈕在窄畫面折行；既有的專案、五種格式、十二組樣子的輸出逐位元組不變，資料版本照舊 4 | finnmckenty/NTSCRT（MIT；使用者 2026-12-01） | ✅ |
| token-maker | 讀 token-workshop `b922955`（11-25 起）存的棋子：只嵌外框附近的裁過的圖、WebP（存不了 WebP 的瀏覽器是 PNG／JPEG）、擺放換成裁過的圖的值（擺放的縮放讀入下限 10% → 0.5%，手動仍是 10%～800%）；本站沒有的 Hide a side 略過並說明、編輯紀錄不讀；樣本用原作的程式在瀏覽器裡做（`web/tests/parity/token-maker/`）；既有的匯出與存檔不變 | arcana-hanna/token-workshop（MIT；使用者 2026-12-01） | ✅ |
| chat-window | 跟進 chat-window-maker v1.15（`78f19ff`）：「隱藏擲骰訊息」（OBS 31；只列擲骰關著時出現、可以和隱藏系統訊息一起開；別人的秘密擲骰照樣顯示）、測試訊息的說明；範本都關，沒開時 CSS 逐位元組相同；篩選和原作同一組設定比對過；專案檔與自動存檔版本不變（2） | shiki365/chat-window-maker（MIT；使用者 2026-12-01） | ✅ |
| map-editor | 隨機產生村鎮與城市（F200～F209）：種子與換一個種子、預覽、村鎮（道路與廣場、7 種建築依用途隔間與擺家具、門窗、二樓與屋頂〔隱藏的群組〕、屋外、街燈、圍牆與城門、田、河與橋、樹）、城市平面圖（1 格 5 m：區與區名、街道、沿街的房子、大教堂、城堡、城牆與城門、河與橋、周圍的田園）；產生後是一般的物件（地面、牆壁、格子圖層、裝飾、文字、群組），照常編輯與匯出；本站畫的平面擺設圖章 42 個（裝飾 56 → 98）；比例尺；地圖資料的版本不變 | AlexisRodenas/eugea-map-maker（`a46c068`，MIT；使用者 2026-12-01） | ✅ |
| anime-rig | 跟進 still2rig-psd `2537dfc`（12-05）：認得它的圖層名稱（分開的手臂與隱藏的「手放在身前」、笑眼、6 種畫好的眼睛、臉紅、眼淚、汗、生氣符號、成對的嘴、袖子、髮帶、領結）；手臂以肩膀為軸轉、平常收回一點、跟著身體慢半拍再回彈、「手放在身前」換圖（不會同時出現）；姿勢待機（停住再緩進緩出換姿勢，有分開的手臂時預設開）；「表情圖層」區塊（9 種畫好的表情、各圖層的強度）；成對的嘴依強度選畫、攝影機的笑臉選笑嘴；設定 JSON 加 `extra`、`auto.act`（用到時才寫）；沒有這些圖層的 PSD 綁定、畫面與匯出逐位元組不變 | shinshin86/still2rig-psd（MIT；使用者 2026-12-05） | ✅（2026-12-06；規格 1.16、6.4、7.2） |
| coc-sheet | 跟進 TRPG_Char_Maker `5115b47`：6 版模式（每張角色卡選 7 版／6 版；能力值表〔基本、增加分、其他〕、6 版的 HP／MP／SAN／DB／技能點數、原作的 65 個基本技能、6 版的紙面、CCFOLIA 的 CC／CCB）、成長紀錄（套用到角色卡／取消套用）、一把武器好幾個有名稱的傷害式、PNG 嵌入角色資料與「讀入」、讀回 CCFOLIA 的角色資料（JSON、貼上、聊天面板；原作輸出的也讀得進來）、分享連結；沒用到時 7 版的輸出逐位元組不變；資料版本 3；共用 `core/coc` 加 `skillPointBudgets6`；工具改名「CoC 調查員角色卡」（使用者 2026-12-06） | 65256619ko-sudo/TRPG_Char_Maker（`5115b47`，MIT；使用者 2026-12-05「加 TRPG_Char_Maker」） | ✅（2026-12-06；規格 1.13、6.x、7.x） |
| scene-transition | 參考くま。「演出APNGメーカー」v0.57 第二批：新的「碎裂與燃燒」類 7 種（E58～E64：紙張燒盡、燒穿畫面、玻璃裂開、玻璃粉碎、白幕碎開、牆面龜裂、牆面崩塌；火線與火星、三段裂開與震動、碎片飛散、牆的縫與崩落、煙；程式自己點陣化）、玻璃粉碎的裂痕顏色、紙張燃燒與玻璃粉碎可以放一張圖（存在瀏覽器的資產庫、記復原、一起匯出）、只有一種轉場方式的效果不顯示轉場方式；既有 57 種的輸出逐位元組相同，自動儲存版本不變（多兩個欄位） | くま。（未授權，只參考行為與數值；在瀏覽器裡用 file:// 開原作操作觀察，程式與圖形自己做；使用者 2026-12-05「加 くま。的演出 APNG」） | ✅（2026-12-06；規格 6.2、7.4） |
| 工具清單與文件 | 工具清單單一來源：README 開頭的作者清單與工具數、README 的兩個工具表、ATTRIBUTION 的靈感來源表、本文件第 3 節的群組表由 `scripts/sync-docs.mjs` 從 registry 與 `docs/tools.mjs`（文件才要的欄位）產生，第一次產生的 README、ATTRIBUTION 除了標記之外逐字相同；README 與 ATTRIBUTION 開頭的作者清單改成從 registry 的靈感來源推出（41 → 49 位）、作者不明的工具數從資料算（ATTRIBUTION 的「兩個」→「三個」）；第 2 節標題改成「重構開始時的盤點」；根目錄的 `npm test` 跑 `--check`；CI 建置後開首頁與每一個工具頁（`web/scripts/page-smoke.mjs`，96 頁本機約 50 秒）；網站的建置產物逐位元組不變（PROCESS.md 第 5 節、`docs/refactor/internal/2026-12-docs.md`） | 本站（內部改善，使用者 2026-12-05 選） | ✅（2026-12-06） |
| 共用層 | 小修一批（重構 4）：專案檔的版本檢查（較新版本的專案檔在開啟的確認之前就不開並說明，所有用專案檔的工具接上；`ProjectMenu` 的 `maxVersion`、`core/storage` 的 `ProjectNewerError`）、`NumberInput` 吸附後夾回範圍、`MenuButton` 轉交 aria 屬性、`ImageFrameDialog` 與「說明」對話框關閉後焦點回到按鈕、大小的單位統一成 1 MB＝10⁶ 位元組、匯出的取消與進度的小工具（`core/encode/cancel`；scene-transition 取消後寫「已取消匯出。」）、`Button` 的 `wrap`、`ExportPanel` 換格式時的倍率（紀錄 [internal/2026-12-shared.md](internal/2026-12-shared.md)；DESIGN.md 4.1、4.2） | 本站（盤點 2026-12-05 與 12-06 驗證時發現；使用者 2026-12-05 選「共用層的小修一批」） | ✅（2026-12-06） |
| 共用層（打包） | 每頁只載用到的元件：`ui`、`core`、`ccfolia` 的 63 個 `index.ts`（`@/ui`、`@/ccfolia` 等總入口與有自己程式的模組入口）標成沒有副作用——入口在 import 時不可以做事（頂層只有 re-export、import、宣告，初值只有字面值、函式、類別、`new Map／Set／RegExp`、zustand 的 `create()`），建置時自動檢查，不符就建置失敗；第一次載入的模組合成 `shared`、`common`、`icons-common`、`icons` 四類區塊；首頁的 JS 上限 500 kB。每頁平均 928.6 → 758.5 kB（gzip 317.8 → 269.2）、首頁 799.6 → 427.0 kB，每一頁都變小（少 52.0～372.6 kB；gzip 只有 speech-bubble 多 20 bytes），每頁平均 25.3 → 39.0 個檔；`@/ccfolia` 的 `OBS_SELECTORS`、`CcfoliaRoomZipEntry` 搬出總入口（import 寫法不變）；新元件改放總入口（DESIGN.md 4.0「每頁只載用到的元件」、[internal/2026-12-bundle.md](internal/2026-12-bundle.md)） | 本站（內部改善，使用者 2026-12-05；方案 B 主控 2026-12-06 裁定） | ✅（2026-12-06） |
| 共用 ui（播放） | 動畫預覽不要每格重繪：`usePlayback` 的 `renderEachFrame: false`（時間放在時鐘 `clock`、不進 React 的 state）、`usePlaybackFrame`（畫布自己畫）、`usePlaybackTime`（小元件訂閱）、Transport 自己訂閱；18 個工具與元件展示頁改用：播放時每次 commit render 的元件從數百個降到約 2 個，主執行緒忙的時間多數工具降 5～40 個百分點（畫圖本來就重的差不多），拖時間軸到開始重畫多數快約一倍；預覽畫面與匯出和改版前逐像素、逐位元組相同（DESIGN.md 4.1「預覽、播放、匯出」，紀錄 `internal/2026-12-play.md`） | 本站（內部改善；使用者 2026-12-05 從盤點選的重構四項之一） | ✅（2026-12-06） |
| 共用 ui（播放） | 動畫預覽不要每格重繪的後續：`usePlayback` 拿掉「時間進 state、每格重新 render」的舊寫法（選項 `renderEachFrame`、回傳的 `time`、型別 `ClockPlayback`／`PlaybackControls`；已經沒有工具用），Transport 的 `time` 一併拿掉、`clock` 必填；`useAudioPlayback`（music-frame、lyric-fx 有音樂時）與 `useVideoPlayback`（video-anim）改用同一種時鐘（共用的 `createPlaybackClock`），播放中整個預覽不再每格重新 render（每次 commit render 的元件 62～188 個 → 1～5 個；Script 時間 lyric-fx 19.9 → 7.3 %、video-anim 27.1 → 5.9 %），音畫同步的時間來源照舊（`player.time()`、`video.currentTime`）；預覽畫面與匯出和改版前相同（有聲影片的 H.264 本身不固定，比送進編碼器的每一格與聲音軌）（DESIGN.md 4.1「預覽、播放、匯出」，紀錄 `internal/2026-12-play.md` 7.2） | 本站（內部改善；使用者 2026-12-09 選「播放元件」） | ✅（2026-12-09；紀錄 7.2） |
| obs-tachie | 跟進 obs-tachie-generator `c485811`：嘴型（預設集加一張張嘴的圖，說話時前半週期立繪、後半張嘴的圖，每個週期 1～4 次〔預設 2〕，週期跟著說話效果、最短 50ms；長寬比差 1% 以上提醒；量不到立繪尺寸時不輸出並警告）；席位（第 3 步的「輸出方式」切到「席位（輪替）」：一個瀏覽器來源當一個席位，候選人〔使用者 × 預設集〕排順序，通話中排最上面的一位畫在席位的位置、沒人時不顯示，效果與名字只跟著顯示中的那位；預覽可以切換每位候選人在不在頻道、說不說話）；切圖框的把手與使用說明頁不另做（本站已有，規格 D12、D14）；輸出欄顯示 CSS 的大小、超過 2 MB 時提醒用「嵌入時的最大寬度」縮小；沒用新功能時 CSS、自動存檔、專案檔逐位元組相同，資料版本不變（規格 1.13、1.14、3.8、D1～D19） | max-enterme/obs-tachie-generator（MIT；使用者 2026-12-06） | ✅（2026-12-06；規格 6.1、7.2） |
| coc-typesetter | 6 版 → 7 版的數值換算（F85～F89）：格式按鈕列最後的「6→7 版」，選取的行或整份內文；屬性 ×5（表格依表頭換欄、行內的「STR 12」「力量：12」）、DB 的 −1D6／−1D4 換成 −2／−1，HP、MP、理智、技能照舊；7 版的 DB、體格、移動力列出來當參考（`core/coc`）；「屬性 ×N」的檢定、對抗表列出來自己確認；先列出、再換算，一步復原；沒按時內文與輸出不變 | G909G09/Cocofolia-Setter（`08e1358`，未授權，只參考功能；規則照 7 版規則書的換算方式；使用者 2026-12-06「小改進一批」） | ✅（2026-12-06；規格 6.1、7.2） |
| review-grid | 「TRPG 人生全餐」的排列（F49～F53）：前 8 格依序放進 8 道（開胃菜、沙拉、湯品、海鮮料理、冰沙、肉類主菜、甜點、餐後飲品），排成 1200 × 1600 的菜單（紙色、雙線外框、圓盤的圖、劇本名稱、規則與作者、心得標籤），下載「TRPG人生全餐.png」；九宮格、清單的輸出與存檔不變 | futakad/trpg-fullcourse（`08c7c76`，作者條款，只取點子；版面、分類名、文字本站自己做；使用者 2026-12-06「小改進一批」） | ✅（2026-12-06；規格 6.1、7.2） |
| handout-maker、lock-screen | 造型 QR 碼（handout-maker F33～F38、lock-screen F65～F70）：直接用 `core/qr`——qr-maker 的 8 組外觀預設（搬進 `core/qr/look.ts`，qr-maker 的輸出不變）、點的形狀、中間的圖示，依輸出的像素另外畫、畫好之後讀一次（`core/qr/embed.ts`）；共用的設定欄 `QrEmbedFields`（`@/ui`）。線索道具疊在一角（四個角、大小）、鎖定畫面在通知卡片下面一層（下方、正中央、左下、右下、大小）；讀不出來時提醒；沒打開時存檔與輸出逐位元組不變 | 本站（TODO 第三節；使用者 2026-12-06「小改進一批」） | ✅（2026-12-06；兩份規格的 6.1、7.2） |
| skill-card | 說明欄打 `[` 時的關鍵字建議（F45；規格 D7、D10 修訂）：自己的關鍵字、硬幣1～9、素材包的狀態效果，↑↓ 選、Enter 插入、Esc 關閉，照 combobox 的無障礙寫法；「插入關鍵字」對話框照留 | 本站（TODO 第三節；使用者 2026-12-06「小改進一批」） | ✅（2026-12-06；規格 6.1、7.1） |
| scratch-card | 分享連結頁的卡片那一列左右裁切：視窗剛變窄、等比縮小（ResizeObserver）還沒跟上時不會橫向捲動（e2e F50、F51 約三成失敗的原因；不是彩帶） | 本站（TODO 內部改善；使用者 2026-12-06「小改進一批」） | ✅（2026-12-06；規格 6.1、7.2） |
| 測試環境 | Playwright 1.56.1 → 1.63.0（內建的 Chromium 1243 就是這個容器預裝的那一版，`/opt/pw-browsers` 直接用、不必 symlink；1.61 起支援 Ubuntu 26.04）、CI 改回 `ubuntu-latest`；這個環境一直失敗的 e2e 9 項查清楚：都是瀏覽器版本（Chromium 153／158 的陀螺儀權限、H.264 有而 AAC 沒有、`flex-start` 的寫法、V8 的計算與最佳化後的排序；Playwright 1.56 在新版 Chromium 上讀不到新分頁的網址）或依賴字型的寫法；測試改成不依賴這些、檢查的意思不變（沒有 skip、刪除、放寬）；geo-bloom 的摩斯橋在新版 Chromium 同一個種子不固定（原作也是），改成本站確定性的排序（每次相同、等於原作在 Chromium 141 的值；規格 D26）；room-zip 的批次面板蓋住按鈕記在 TODO（紀錄 [internal/2026-12-playwright.md](internal/2026-12-playwright.md)） | 本站（內部改善，使用者 2026-12-06 選） | ✅（2026-12-06；紀錄 6、7） |
| token-maker | 跟進 token-workshop `b922955` 的新功能：「自動」一律給 4 個選項（11 種方法各出全身與只有頭與頭髮、沿真的邊緣貼齊、重疊 90% 以上算同一個、不夠時做變化與圓形；大對話框四選一、點了才套用；本站原本的自動的結果一定是其中之一、什麼都沒選到時說明；計算切成小段、每約 12 ms 讓出主執行緒）、磁性套索（E，live-wire，按住拖曳或一下一下點）、把一段出框藏到外框後面（下／左／右／上、拖外框上的把手；每個棋子、可以復原、存進專案檔與嵌入的 PNG；讀原作的 Hide a side）；沒用到時匯出、專案檔、自動儲存逐位元組相同，資料版本不變（3） | arcana-hanna/token-workshop（MIT；使用者 2026-12-06） | ✅（2026-12-06；規格 6、7.5） |
| room-zip | 素材頁的批次操作面板不再蓋住上方的按鈕（F057 修訂、D38）：剛選取時收成一列（已選數量；寬畫面另有「建成場景」「建成立繪」；展開、結束），面板高 1280 × 900 從 430 px 變成 54 px，頁面在最上面時「淡入淡出動態圖」點得到；展開後操作區最高 30dvh、裡面捲動；收起／展開在這次開頁之內記住（換頁、結束再選照最後一次，重新整理回到收起）；面板接在素材清單後面、顯示時頁面的 scroll-padding 讓鍵盤焦點與捲動停在面板上方；展開鈕 `aria-expanded`、焦點留在鈕上；e2e 不再需要先捲到頁首下面（`clickBelowHeader` 拿掉）；頁首在 360、320 寬的橫向捲動（D39）：寬 640 px 以下儲存、另存新檔、讀取收進「儲存與讀取」選單，390／360／320 寬每一頁都沒有橫向捲動；房間 ZIP 與專案檔不變；共用層沒有改 | 本站（TODO 內部改善；使用者 2026-12-06「排進下一批」） | ✅（2026-12-07；規格 6.2、7.3） |
| handout-maker | 證據資料（F39～F75）：發現時／UV・魯米諾／解讀後三種狀態與左右比較（預覽）、證據小物 11 種（共用的 `LayoutCanvas` 拖曳、縮放、旋轉、方向鍵；屬性欄；塗黑條各自決定解讀後拿不拿掉）、紙張老化（焦邊、污漬、邊緣破損、墨水剝落、捲曲、摺痕、種子；只用在紙類主題）、第 12 種主題「古文書・手記」與直書（共用層 `core/richtext` 的 `layoutVertical`，台灣的直排規則；報紙的直書三段）、質感加和紙與打字報告紙、簡訊的演出（狀態列、逐則編輯、損壞與收回、外框、裂痕、液晶雜訊、三種畫面主題）、撕碎與碎紙機拼圖（碎片 ZIP 逐像素拼得回去）、現場桌面（偵探桌、鑑識墊、調查檔案夾＋小物）、證據包 ZIP 與 GM 用文字、範例多 4 張；沒用新功能時的輸出、自動儲存、專案檔逐位元組不變；SVG 匯出不做（D46） | KIIN「探索ハンドアウト・証拠資料制作スタジオ」Pro v1.0.0（BOOTH 的付費工具，使用者 2026-12-07 上傳；作者條款，只參考功能） | ✅（2026-12-07；規格 1.8～1.16、D30～D48、6.2、7.3） |
| handout-maker | KIIN 證據資料剩下的七個小功能（F76～F80；F44、F45、F26、F71、F72 與 D31、D34、D43、D45 修訂，D49～D56）：證據小物四邊的控點（只改寬或高；共用 `LayoutCanvas` 的選擇性 `stickerEdges`、`core/scene` 的 `resizeFromEdge`，其他工具不變）、散開時拖曳單片碎片與「排回原位」（存在 `tear.moved`；散開的 PNG 照位置、碎片 ZIP 不變）、預覽的手形與空白鍵平移、0 看全部（共用 `Stage` 的 dragPan）、「證據」分頁的資料摘要、證據包的內容勾選（存在預覽設定）、1.5 倍（整塊貼上的東西對齊輸出的像素）、報紙的號數・版面與沒有附圖時的剪影；沒用新功能時的輸出、自動儲存、預覽設定、專案檔逐位元組不變 | KIIN「探索ハンドアウト・証拠資料制作スタジオ」Pro v1.0.0（使用者 2026-12-07「全部補上」；作者條款，只參考功能） | ✅（2026-12-07；規格 1.17、3.19、D49～D56、6.3、7.4） |
| map-editor | 地圖圖片與 VTT 的牆與光源（F210～F227）：讀進戰鬥地圖圖片、兩個參考點（兩個格子的角／框一格）求格線、自動偵測與對準、微調、重取樣成每格整數 px 放在格子上（一覽的「從地圖圖片」建立新地圖）；「VTT 牆與光源」工具：畫牆、黑白地城的自動牆、點房間地板的牆、牆／門／窗一鍵切換與拖曳開門、光源、拖試光的視線預覽、找縫與補縫；匯出 `.dd2vtt`（Universal VTT）；演算法是共用的 `core/vtt`；沒用時地圖資料與輸出不變 | Santoro-Capital-UG/gridwallvtt（`42e9119`，MIT）、CyberDelaai/gridmap-ui（`a26c788`，MIT；格線的自動偵測）；使用者 2026-12-09 | ✅（2026-12-09） |
| 共用層（儲存） | 離開頁面時寫 IndexedDB 不丟：`core/storage` 加寫完就提交的 `idbWriteNow({ set, del }, store)`、`idbSetNow`（一個交易、排好馬上 `commit()`；不支援 `commit()` 的瀏覽器照舊等自動提交）；盤點 `pagehide`／`visibilitychange`／`beforeunload` 時動作的 16 處（寫 IndexedDB 的是 tile-map、map-editor、psd-studio，其餘寫 localStorage〔同步，不必改〕或不寫）；tile-map 改用共用的（平常的存檔也提交；有還沒寫的時候也在 `beforeunload` 寫）、map-editor 的地圖資料與一覽資訊同一個交易並且離開時不等進行中的儲存、psd-studio 離開時一個交易並接手還沒寫完的存檔；改了馬上關分頁、重新整理、換網址再開：改版前 map-editor 最多 13／20、psd-studio 最多 3／20 丟掉，拿掉 `commit()` 時 tile-map 20／20 丟，改版後留著（e2e `leave-save.spec.ts`）；資料格式、鍵、版本不變，改版前後寫進去的內容逐位元組相同（紀錄 [internal/2026-12-idb.md](internal/2026-12-idb.md)；DESIGN.md 4.2） | 本站（TODO 內部改善；使用者 2026-12-09 選） | ✅（2026-12-09） |
| status-bar、共用 ui、acrylic-goods、scratch-card、clue-map、pl-profile、npc-names | 小毛病一批：status-bar 的頁首寬 640 px 以下「全部重來」收進「專案」選單（按鈕區 342 → 246 px，320 寬不再多 34 px 的橫向捲動；640 px 以上不變；規格 F117）；共用 `LayoutCanvas` 的浮動工具列（複製、刪除）夾在舞台裡面，開不開 `stickerEdges` 都是（貼紙拖到邊緣時以前切掉 80～128 px，現在 0；不在邊緣時 transform 逐字不變）；acrylic-goods 的陀螺儀權限 `'prompt'` 時說「沒有取得陀螺儀的權限」（規格 F27）；scratch-card 互動 HTML 的元件左右裁切（縮窄視窗時立刻量的 scrollWidth 15 次有 10 次 620 → 都是 300；獨立 HTML 的畫面不變；規格 F49、3.7、D21）；分享連結與互動 HTML 對話框關閉後焦點回到按鈕（scratch-card、clue-map、pl-profile；共用 `InteractiveHtmlDialog` 加選填的 `returnFocus`）；npc-names 的 CSV 防公式注入（規格 F32；匯出 CSV 的工具盤點，session-log 只有固定範本）；scenario-editor 的 roll-table 輸出把骰值的範圍（`1-3`）展開成每個骰值一行（CCFOLIA 的 BCDice 自訂表要每個骰值一行，以前寫成範圍的表擲了沒有結果；結果裡 BCDice 會切行的字元〔U+2028、U+2029、FF、VT、NEL、CR〕也寫成 `\n`、表名裡的換成空白；骰子算式空白時預設「1D 最大的骰值」、單一骰值拿掉補零；沒有範圍、補零與這些字元且骰值是 1～n 的表逐字不變；規格 3.6.4、D48） | 本站（TODO 內部改善；使用者 2026-12-09 選） | ✅（2026-12-09；各規格 6、7 節的「小毛病一批」） |
| relation-chart、map-fx、pair-maker、scenario-editor、text-fx | e2e 偶發失敗一批：五項裡四項是工具本身的錯——relation-chart 點完角色瀏覽器補發的 pointerover 不再當成滑進、方向鍵連按還沒停時先結束再復原（D83、D84）；map-fx 進階 3D 的方向鍵連按看按鍵的時間（D30）；pair-maker 下載 PNG／PDF 前先等剛套用的圖寫進內容（D26）；scenario-editor 晚到的「已自動儲存」不蓋掉操作結果、操作結果至少留 2 秒（D49）；text-fx 的 APNG 決定性重現不出來，測試失敗時附上兩個檔與逐格差異 | 本站（內部改善，使用者 2026-12-09 選） | ✅（2026-12-09；各規格 6、7 節的「e2e 偶發失敗一批」） |
| ccfolia-cropper | 臉部對齊（F44～F62）：裁切方式多一個「臉部對齊」——輸出尺寸的預設集 8 個與自訂尺寸、臉部導引（頭頂、眼睛、下巴的線與橢圓；頭頂、下巴、橫向位置、臉寬的滑桿，依尺寸自動記住）、拖曳、滾輪（以游標／框的中心）、兩指捏合、倍率（對數滑桿與數字欄）、標出臉的位置（點頭頂與下巴）、整張放進框、同尺寸的圖都用這個位置、超出原圖的地方透明或填色、放大的提醒、下載並到下一張與全部下載、描邊效果也能用；每張記住臉的位置（改導引、換尺寸時一起重新對準，批次的臉一樣大、位置一致）；縮放用新的共用 `core/image` 的 Lanczos-3（和 Pillow 的 LANCZOS 逐值相同）；設定另存一個鍵，依角色高度的預覽、下載與設定不變 | retzrs-ops/portrait-cutter `c198848`（MIT；TODO 第三節；使用者 2026-12-09 第二批） | ✅（2026-12-10；規格 6.1、7.3） |
| floor-plan | 小毛病四件：PL 用分享連結裡 GM 專用房間（牆框）的種類換成同一類的中性種類（室內、戶外、甲板類、岩壁、建物外觀；PL 看到的牆與畫面不變，D146）；匯出對話框「對象」的選項放不下時換行（D147）；e2e「圓標樣式、依序編號、匯出 PNG」偶發卡住 90 秒是工具的錯——放下文字後文字欄等下一個畫面才拿到焦點，畫面比 Esc 晚到時 Esc 變成取消選取，改成焦點到之前的鍵照「已經在文字欄」處理（F93、F62 修訂，D148） | 本站（內部改善，使用者 2026-12-09 選） | ✅（2026-12-10；規格 6.15、7.30） |
| 共用層（儲存）、coc-sheet、height-board、relation-chart、rank-chart、obs-tachie、map-editor、pair-maker | 套用後馬上匯出的同類問題：盤點全站「裁切、加圖的對話框按下就關、圖還在背景存」的地方（2.1 的 7 處會壞、2.2 的 13 處套用時同步寫進內容不會壞）；共用的 `createPendingWork`（`core/storage`：登記背景工作、輸出前 `settled()`、`usePendingBusy`）與 `ProjectMenu` 的 `pending`；coc-sheet 的列印與 PNG 也等預覽換上新的頭像（調整裁切是同步寫進角色卡、預覽的頭像晚一步換）、height-board 的匯出 PNG、relation-chart 的存檔與每一種匯出、rank-chart 與 obs-tachie 的存專案檔（obs-tachie 第 3 步的輸出在處理中停用）都先等，map-editor 的地圖圖片放好才關對話框，pair-maker（D26）改用共用的、存專案檔與存檔槽也等；加負載的重現改版前最多 10／10（relation-chart 的 Ctrl＋S、height-board 與 coc-sheet 的 PNG）、改版後 0；e2e `apply-save.spec.ts`（讓存圖變慢 1.5 秒，改版前 8 項全部失敗）；沒有在存的圖時輸出和改版前逐位元組相同（紀錄 [internal/2026-12-apply-save.md](internal/2026-12-apply-save.md)；DESIGN.md 4.1、4.2；沒有對話框的加圖留在 TODO） | 本站（TODO 內部改善；使用者 2026-12-09 選） | ✅（2026-12-10；internal/2026-12-apply-save.md 6、7） |
| vhs-frame | 數位攝影不卡主執行緒：方塊雜訊與方塊色的相機、壓縮與預測影格改在 Worker 裡一格一格算（新的要求取代舊的、在格與格之間停下；暫停的預覽等算好再換上、左下角「數位攝影處理中」，播放中與拖曳時先用最近算好的格；算好的格快取 64 MB），匯出也在 Worker 算；Worker 不能用時照舊在主執行緒算。輸出逐位元組不變（規格 1.23、3.22，F114、F115、D55） | 本站（TODO 內部改善；使用者 2026-12-09 選） | ✅（2026-12-09） |
| 共用層（儲存、ui、imagefx）與 19 個工具 | 方向鍵連按併成一步改看按鍵的時間：`createToolStore` 的 `repeatStep`／`endRepeat`（和上一下相隔間隔以內、同一個對象、中間沒有別的變更才併；不是鍵盤的呼叫照舊），fx store、`LayoutEditor`、`LayoutCanvas`、`ImageFxEditLayer` 往下傳 `at`；screenshot-fx、map-fx、char-chart、ai-fail、polaroid、token-maker、relation-chart、floor-plan、height-board、map-editor、clue-map、gif-combiner、loading-maker、pair-maker、social-post、rpg-screenshot、vhs-frame、lyric-fx、color-palette 拿掉計時器與處理時間的判斷（間隔照原值）；重畫慢時按住 12 下從 12 步變 1 步，順便修掉 gif-combiner、color-palette、screenshot-fx 復原後馬上按住會退不回去的瑕疵 | 本站（內部改善，使用者 2026-12-09 選） | ✅（2026-12-10；各規格 6、7 節的「方向鍵連按」） |
| coc-sheet | 整形聊天面板（F89～F96）：輸出區（「技能寫進參數」旁邊的連結）的對話框（按下才載入），貼上いあきゃら的 CoC 6 版全技能聊天面板（或本站 6 版角色卡的、CCFOLIA 的角色 JSON；來源也能選目前的角色卡）→ 依固定項目、變更過的技能、戰鬥、能力值、初始值的技能（依規則書的分類）、通用傷害、其他分段；技能的初始值用本站 6 版的技能表；開關 10 個（常用三技能、只列變更過的、100 以上寫成 99、已讀、SAN／HP 的增減指令、不定的狂氣、對抗擲骰）、標題的語言跟著輸入、可以改的段落標題、MA／武道的組合（骰子加倍）、加的武器；複製聊天面板，或複製換了聊天面板的 CCFOLIA 角色資料；不改角色卡，角色卡與所有既有的輸出逐位元組不變（規格 1.14、3.18、D44～D53） | curryudondon/trpg-palette-format（`f7cd770`）、Ndo-trpg/CoC6-（`333aa3f`，v1.0）（都未授權，只參考功能；TODO 第三節，使用者 2026-12-10 選） | ✅（2026-12-10；規格 1.14、6.x、7.x） |
| 共用層（儲存）、polaroid、token-maker、rpg-screenshot、vhs-frame、color-palette、psd-studio | 滾輪的連續縮放旋轉與 psd-studio 曲線控制點的連按改看輸入事件的時間：共用 `repeatStep` 多 `from`（同一個畫面更新裡合成一次套用時用）、第一下真的記成一步才開始一串；polaroid、token-maker 拿掉計時器，rpg-screenshot、vhs-frame、color-palette 配色卡照片、psd-studio 改看事件時間；間隔照原值 0.4 秒（[internal/2026-12-wheel.md](internal/2026-12-wheel.md)） | 本站（內部改善，使用者 2026-12-10 選） | ✅（2026-12-10；internal/2026-12-wheel.md 6、7 節，各規格 6、7 節的「滾輪」） |
| 共用層（ui、core、ccfolia）與 25 個工具 | 小修第二批：頁首的自動存檔狀態用等寬數字（後備字型時復原／重做不再跟著時間左右移 11.3 px）；工具自己寫的 1024 進位的大小統一成 1 MB＝10⁶（顯示走 `formatBytes`／`formatLimitBytes`，說明寫「N MB」的上限改成 N × 10⁶；CCFOLIA 的圖片上限 `CCFOLIA_IMAGE_MAX_BYTES`＝5,000,000、`formatEmbedBytes`、`VIDEO_MAX_BYTES` 跟著改）；relation-chart「複製關係表」防公式注入（貼上時拿掉）；PL 檢視的專案選單一條規則（不能改資料的 PL 檢視停用開啟、重設、載入範例：family-tree、cross-section、world-map 跟 scenario-timeline 一致）（紀錄 [internal/2026-12-shared.md](internal/2026-12-shared.md) 第二批；DESIGN.md 4.1、4.2） | 本站（TODO 內部改善；使用者 2026-12-10 選） | ✅（2026-12-10；internal/2026-12-shared.md 第二批 6、7 節） |
| 共用 ui（`ImageFrameDialog`；用到它的 12 個工具與元件展示頁） | 圖片放進框的兩指縮放換成共用的 `createPointerGesture`：算法與數值不變（以開始時的兩指中點縮放、跟著中點平移、放開一指接著拖），同樣的操作（滑鼠、滾輪、鍵盤、按鈕、兩指）算出的位置與輸出和改版前逐位元組相同（pair-maker、lock-screen、pl-profile 抽樣）；第三指以後完全不理（以前放開第三指會結束捏合）、兩指碰在一起時倍率不再變成 0、框的邊角拖曳獨立出來；`createPointerGesture` 多給起點與現在的位置（原本的欄位不變，其他用到它的工具不受影響）；e2e `image-frame-pinch.spec.ts`（DESIGN.md 4.1） | 本站（TODO 內部改善；使用者 2026-12-10 選） | ✅（2026-12-10；[internal/2026-12-frame-pinch.md](internal/2026-12-frame-pinch.md)） |
| 共用層（儲存、ui、imagefx）與約 50 個工具 | 沒有對話框的加圖也先等再輸出（套用後馬上匯出的第二批）：盤點全站選檔、拖放、貼上、網址加圖的地方（`ImageDrop`、`FileDrop`、`WindowDrop`、`<input type=file>`、工具自己接的貼上、`pickFiles`），把存圖拉長之後馬上存專案檔，改版前 29 個工具的 67 個入口少那張圖；共用的 `pageImageSaves()`（這一頁一份；第一批的 `imageSaves` 併進來）、共用拖放區自動登記讀檔與回呼回傳的 promise、`ProjectMenu`／`ExportPanel`／`InteractiveHtmlDialog` 一律先等（等完用下一次畫面更新的 props）、工具自己的輸出用 `imageSavesToWait()` 或新的 `useAfterImageSaves`；ai-fail、bg-motion、color-palette、icon-maker、obs-tachie、polaroid、table-buttons、token-maker 的規格各加一項；匯出面板等圖時按取消立刻回到原狀 | 本站（TODO 內部改善；使用者 2026-12-10 選） | ✅（2026-12-10；internal/2026-12-apply-save.md 6.1、7.1、8） |
| family-tree | 滾輪依位移量連續縮放、SVG 嵌字改用共用的 `googleFontSubsetCss`：滑鼠滾輪與 Ctrl＋滾輪以指標為中心照位移量算（100 px＝3 行＝一格 × 1.1，一次 ≥ 50 px 的至少一格，所以一般滑鼠一格和以前一樣；以「頁」計一頁一格；一個事件最多 1.1³），觸控板捏合（Ctrl＋小位移）一個事件最多一格、每 px × e^0.01 跟著手指（每次 −2 px：以前 × 1.1、現在 × 1.0202；十次以前 × 2.594、現在 × 1.221）；沒有直向位移的 Ctrl＋滾輪不再縮小；上下限 12%～250% 不變、縮放不進復原也不存（e2e 確認）；SVG 的字型子集改用 `@/core/fonts` 的 `googleFontSubsetCss`（工具自己寫的那一段拿掉），改版前後的建置版用假的字型服務比：範例 3 種設定、分批的大圖板、連不到字型服務時的 SVG 與 PNG 逐位元組相同（規格 F52、F88、第 4 節、D37、D38） | 本站（TODO 內部改善；使用者 2026-12-10 選） | ✅（2026-12-10；規格 6.2、7.6） |
| vhs-frame | 錄影帶暫停的預覽＝匯出的 PNG（螢光粉遮罩開著、數位攝影關著時以前差 1～12 階：乾淨的 CRT 4.9 秒約 8 萬個值）：量出原因是看得到的畫布填過上一格的暗角、玻璃反光（漸層）之後，Chromium 的圖樣相乘（遮罩）差 1 階、再被亮度補償與光暈帶開（不是推測的「光暈把它整張畫到別張」；只有光暈時本來就相同）；暫停的預覽改成在新的畫布上畫好再整張換上（多一次 1:1 複製），播放中與 GIF 動畫模式照舊直接畫（動畫的匯出重用畫布，直接畫才和匯出的格相同）；匯出逐位元組不變，遮罩開著的兩組樣子暫停的預覽改變、其他 13 組不變（規格 1.24、3.23，F116、F117、D58；動畫匯出重用畫布的差留在 TODO） | 本站（TODO 內部改善；使用者 2026-12-10 選） | ✅（2026-12-10；規格 F116、F117、D58、7.10） |
| pdf-compress、共用層（files） | 大檔的「全部下載（ZIP）」不再把結果讀進記憶體：共用的 `zipBlobs`（`core/files`）直接接上各列的結果、只讀一遍算 CRC，輸出和以前逐位元組相同、4 GB 以上用 ZIP64；打包 441 MB 時瀏覽器多用的記憶體 1.0～1.6 GB → 十幾 MB（規格 D24、§8.7）。Helvetica 的後備（Liberation Sans 1.07）換成 2.x 或 Arimo：查好了、等主控決定字型檔的來源（規格 §9） | 本站（TODO 內部改善；使用者 2026-12-10） | ✅（2026-12-10；規格 6.1、7.2；Helvetica 的後備字型使用者 2026-12-12 決定維持 1.07） |
| map-editor | 屬性欄的連續修改改成放開才記一步（規格 F186 修訂、D73、D74）：拿掉停 0.5 秒才記的計時器（`pushDebounced`），`History` 加手勢（`beginGesture`／`pushLive`／`endGesture`）；屬性欄包在 `PropScope`——滑鼠、觸控按下到放開一步（同共用 `GestureScope` 的做法，另外認 pointerId；中間有別的步驟插進來時後半段照樣放開才記），輸入欄與滑桿上的鍵盤到離開或 Enter 一步（X、Y 欄的 ↑↓ 也是），其他一下一步；內容沒變不記、還沒放開就按復原一次回到按下之前；拖滑桿每一下晚 0.6 秒才送到時復原 8 次 → 1 次、按著停 1 秒 2 → 1、CPU 降速 20 倍 5～10 → 1、色盤 9 → 1、打字中途停 2 → 1；不拖、不連續打字時地圖資料、匯出、復原的步驟與名稱和改版前相同 | 本站（TODO 內部改善；使用者 2026-12-10） | ✅（2026-12-10；規格 6.6、7.5） |
| cross-section | 拖曳設備時把不動的部分快取起來（規格 D26 修訂、3.15）：拖曳開始畫「畫到那件之前的底圖」與「沒有那件的整張」，之後每一格只在那件碰得到的範圍（區域往外 2 格＋光照得到的圓）裡從底圖照整張的順序接著畫、整塊搬到畫面上，放開整張重畫；拖曳中每一格和整張重畫逐像素相同（e2e；5 棟 × 四種環境 × 淹水 × 每一件設備，GM 用與拖曳中切 PL 用各 4140 步，六種樣式再一輪，全部 0）；Chromium 的畫布同一批累積 6 條有轉角的折線後換一種反鋸齒，編輯畫面每一批開頭先畫 12 條看不見的折線（D46）；12 層 191 件主執行緒每一格 43～54 → 18～23 ms（降速 4 倍 215～237 → 82～95 ms；其中約 12 ms 是資料更新與屬性欄的 render）；匯出 PNG、房間 ZIP 逐位元組不變（指令雜湊 470 組＋實際的檔）；D28（房間遮罩搬進共用層）查過條件還沒成立，不改 | 本站（TODO 內部改善；使用者 2026-12-10 選） | ✅（2026-12-10；規格 D26、D46、6、7） |
| 共用層（儲存、ui、files）、color-palette 與範例圖按鈕的 7 個工具、上傳字型的 5 個工具、card-print | 套用後馬上匯出的第三批：color-palette 配色卡換照片時在同一次畫面更新裡取色（以前 0.15 秒防抖，等完馬上存的 PNG／GIF 是新照片、舊顏色；規格 D34），「選擇照片」選好之後的讀檔也登記；盤點全站的範例、示範按鈕，先畫圖、轉檔才呼叫加圖函式的 7 個工具 10 個入口（bg-motion 兩個、bg-remover、map-fx 兩個、screenshot-fx 兩個、rpg-screenshot、color-palette「載入範例」、room-zip「載入範例專案」〔忙碌遮罩擋不住 Ctrl＋S〕）整段登記，改版前按下馬上存專案檔（或靜態 PNG）全部少範例圖、改版後和等好再存的相同；登記的工作帶種類（圖片、字型、音檔、其他檔案；共用拖放區看 MIME、副檔名、accept 自己判斷），等到 30 秒上限的提示與匯出面板等的時候的字照種類寫，只有圖片時和以前完全相同；共用的 `pickFiles` 選好之後的讀檔也登記（112 處呼叫不用改，只登記讀檔；ai-fail、token-maker、pl-profile 選圖之後馬上存專案檔，改版前少那張圖），`pending.ts` 不再 import React（Worker 的建置產物不變）；用 `pickFiles` 上傳字型的 5 個工具（loading-maker、relation-chart、scenario-editor、foreground-frame、prose-card）存進字型庫、註冊、寫進設定整段登記成「字型」（紀錄 [internal/2026-12-apply-save.md](internal/2026-12-apply-save.md) 第 9 節；DESIGN.md 4.1、4.2） | 本站（TODO 內部改善；使用者 2026-12-10「把那些都處理完」） | ✅（2026-12-10；internal/2026-12-apply-save.md 6.2、7.2、9） |
| plot-deck | 卡再補：焦點每種 3 → 6 張，導入、障礙、真相、結局、舞台、線索、NPC 各 8～10 → 15 張，關係與秘密 6 → 10 張（現代 118 → 191、奇幻 110 → 180；餘韻照 D13 每種 5 張不補）；先寫主題清單、照清單寫，全部本站自己寫，沒有看原作；既有的卡 id、文字、序號不變，餘韻與真相的連結只加不刪；固定種子抽 1,000 副時新卡的比例和張數比最多差 4.2 個百分點（2 萬副的期望值最多 3.7），每個題材 × 氣氛 × 舞台的種類都抽得到（規格 3.1、D3、D13、D17、D27）；寫完和原作製品版的全部資料（現代 381、奇幻 402 張，就在兩個體驗版的 HTML 裡）逐張比對：143 張裡太近的 68 張換掉、2 張改寫、3 張改提問，換上的再比一次沒有太近的，改完重跑抽卡統計照樣不偏（D27） | 本站（TODO 內部改善；使用者 2026-12-10 選） | ✅（2026-12-13；規格 6、7 的「補卡」） |
| psd-studio、共用層（files、ccfolia） | 房間模式加「壓小」（F120～F130、3.11、D2～D15）：「壓小」分頁——刪掉沒被引用的圖、靜態圖轉成 WebP（全部／300 KB 以上／1 MB 以上／不轉，轉了沒變小就保留）、長邊上限（不限／2400／1920 px）、動態圖（APNG、GIF 動畫、動態 WebP）與圖片欄位以外提到的圖不動、可以刪掉存檔與快照（`initialSavedata` 指到刪掉的那筆時改成 null）、`.token` 原封不動；每個檔一列的前後對照表與摘要，先試算再下載（`<原名>_slim.zip`，共用 `zipBlobs`）；有調色的圖先套用調色。BOOTH 的雙層 ZIP（好幾個房間時選一個）。ZIP 裡的 Shift_JIS 檔名（沒有 UTF-8 旗標）讀得出來：素材名稱、清單、引用比對、「下載成品」與壓小都用解讀後的名字，寫回時 UTF-8 加旗標（D14，主控 2026-12-13 裁定；以前房間資料用這種檔名引用的圖對不上）。共用層：`core/files` 的 `readZipNames`／`zipNameFixes`（中央目錄的檔名重新解讀）、`zipBlobs` 每個檔的壓縮等級，`ccfolia` 的 `readRoomZipDecoded`、`findNestedRoomZips`；有 UTF-8 旗標或全部 ASCII 的 ZIP，沒用壓小時圖片、PSD、房間模式的輸出、專案檔、設定和改版前相同 | KIIN「Room Atelier」Web 體驗版 v1.0.0（未授權，只參考功能與數值；使用者 2026-12-12「新工具＋壓小併進 psd-studio」） | ✅（2026-12-13；規格 1.10、3.11、6.2、7.3） |
| 共用層（ui：token、輸入欄、對話框、通知、按鈕、卡片；主題初始化） | 介面質感第一批（不動視覺基準圖；參考 KIIN 三個工具的做法，不搬 CSS 與數值）：淺色模式的輸入框、文字區、選單觸發鈕、數字欄改白底（新 token `--input-bg`，深色＝`--surface-2` 不變）；第一次造訪照系統的深淺色（`THEME_INIT` 在 `<head>` 裡決定、不閃，系統改了而使用者沒選過時即時跟著，按過切換就記住）；對話框遮罩帶底色的紫調、寬 768 px 以上模糊 3 px，對話框淡入＋上移約 160 ms、通知從右邊滑入 200 ms（`motion-safe:`，減少動態時沒有動畫）；範本卡、ThumbChoice、首頁的工具卡滑鼠移上去浮起 1 px 加陰影（`LIFT_ON_HOVER`）；按鈕按下底色深一階（`press:`；danger 用實色的 `--danger-active`）、主要按鈕的主色陰影只在淺色；Field 標籤右邊的值用等寬數字、新的 `SizeBadge`；DESIGN.md 加「說明的寫法」；工具自己寫的 8 個輸入欄（house-rules、scenario-cards、scenario-editor、room-zip）也改白底；視覺基準圖深色 223 張不變、淺色的元件展示頁 1 張照新的外觀更新，抽樣的匯出和改版前逐位元組相同（DESIGN.md 第 1、2 節與 4.1，紀錄 [internal/2026-12-ui-polish.md](internal/2026-12-ui-polish.md)） | 本站（內部改善；使用者 2026-12-13「質感細節＋跟隨系統」，四批的第一批） | ✅（2026-12-13；internal/2026-12-ui-polish.md 6.1、7.1） |
| 共用層（ui：token、分段選擇、九宮格位置、按鈕、區塊標題、小標、群組分頁、專案選單）、height-board 與 34 個工具的切換鈕 | 介面質感第二批（視覺基準圖一次重產）：分段選擇、九宮格位置（AnchorPicker、AnchorGrid）的選取中改成軌道上浮起的按鈕（新 token `--surface-raised`：深色比軌道亮一階、淺色白；1 px 主色框、主色粗體字、淡陰影；`RAISED_SELECTED`），文字選項先佔粗體的寬度、換選取時不左右跳；ItemListEditor 的「編輯中」改成切換鈕（`Button` 新的 `pressed`）；34 個工具自己寫的切換鈕（66 處 `variant={on ? 'primary' : 'secondary'}` 與實心主色的選項）改成按下的樣子（`pressed`、`pressedLook`、`PRESSED_CLASS`；house-rules 的 ○×※ 與 scenario-cards 的類型色是浮起的按鈕保留顏色），實心主色只留給主要動作；區塊標題 14 px、700（`SECTION_TITLE_CLASS`，含 ExportPanel、TextOutputPanel、PostEditor 的卡片標題），新的小標 `Eyebrow`；頁首的群組分頁開頁時左端對齊到完整的分頁（不再露出半個字）、自動儲存改成「點＋短字」的膠囊（height-board 給點的顏色；量過頁首，放不下時照舊一行字，任何寬度的頁首高度和改版前一樣）；DESIGN.md 第 1、2 節與 4.1（紀錄 [internal/2026-12-ui-polish.md](internal/2026-12-ui-polish.md) 第二批） | 本站（內部改善；使用者 2026-12-13「質感細節＋跟隨系統」，四批的第二批） | ✅（2026-12-13；internal/2026-12-ui-polish.md 6.2、7.2） |
| 共用層（ui：token、Stage、PanZoomViewport）、handout-maker、room-layout、world-map | 介面質感第三批（工作台與作品陰影；只學 KIIN 的做法，不搬 CSS 與數值）：新 token `--desk`（比面板深一階）、`--desk-dot`（很淡的點格，對工作台約 1.37～1.39:1，固定不跟著平移縮放）、`--sheet-shadow`（兩層、帶主色的色調；深色另有比桌面亮的外圈），class `tk-desk`／`tk-sheet`；Stage 選填 `surface="desk"`（作品沒有外框線只有陰影，棋盤格與背景只在作品裡）、PanZoomViewport 選填 `surface="desk"`＋`sheet`（陰影和畫布同一格更新）；高對比時不畫點格、作品的邊用 `--border-strong`，強制色彩模式畫 1 px 外框；先在三個工具試用：handout-maker 用 Stage 的工作台、room-layout 的工作台多一個「跟著介面」當新的預設（存過的值意思不變；格線只畫在房間上）、world-map 自己的畫布用同一組 class；不改成預設（建議見紀錄 3.3）；元件展示頁「圖片」分頁的示範；視覺基準圖只重產 handout-maker、world-map 各 2 張，新增工作台示範深淺色 2 張，其他不變；三個工具的匯出和改版前相同（DESIGN.md 第 1、2、5 節與 4.1，紀錄 [internal/2026-12-ui-polish.md](internal/2026-12-ui-polish.md) 第三批） | 本站（內部改善；使用者 2026-12-13「質感細節＋跟隨系統」，四批的第三批） | ✅（2026-12-14；internal/2026-12-ui-polish.md 6.3、7.3） |
| 共用層（ui：Section、Tabs、Stepper、ExportPanel、ToolHeader、UiProvider、ProjectMenu，新的 StepNumber、StatGrid、TemplateStart、exportShortcut；core/storage 的 createStartScreen）、vhs-frame、character-select、era-map-puzzle、magic-circle、geo-bloom、loading-maker、world-map、cross-section | 介面質感第四批（選填的新元件，工具逐步採用；只學 KIIN 的做法，不搬 CSS、數值與文案）：Section 的 `summary`（收起來時標題列右邊寫目前的值，標題優先、全文在描述與滑鼠提示）；Tabs 的 `steps`（照順序做的分頁加步驟號碼，細框、目前的分頁主色）與 Stepper 的號碼圓不再實心（完成的綠勾細框）；頁首的「匯出」捷徑（ExportPanel 的 `headerShortcut`，按了捲到匯出區、焦點在第一個控制項；量過頁首，放不下時只有圖示或不顯示，600～1280 每 10 px 與 390／360／320 頁首高度和改版前差 0）；`StatGrid`（world-map 的統計小格做成共用的，畫面逐像素相同）；開頁的範本畫面 `TemplateStart`（預覽區的空狀態，不自動彈出對話框；第一次造訪與清空之後出現，有「上次的作業」，新的 localStorage 鍵 `trpg-toolkit:start:<id>`）；匯出面板可以放沒有像素尺寸的檔（`sized: false`，era 的 GM 台本放進匯出區，規格 D12 修訂）；不給新 prop 時標記與 class 不變（元件測試鎖住）；視覺基準圖只重產試用工具的 17 張、新增元件展示頁 4 張；試用工具的匯出與專案檔和改版前相同（DESIGN.md 第 1、5 節與 4.1、4.2，紀錄 [internal/2026-12-ui-polish.md](internal/2026-12-ui-polish.md) 第四批） | 本站（內部改善；使用者 2026-12-13「質感細節＋跟隨系統」，四批的第四批） | ✅（2026-12-14；internal/2026-12-ui-polish.md 6.4、7.4） |
| 共用層（ui：Stage、ImageFxPreview）、用到 Stage 的 53 個工具與元件展示頁、lock-screen、token-maker | 介面質感第五批：工作台推廣（使用者選「推廣到建議的 27 個」）：Stage 的 `surface` 預設改成 `'desk'`（工作台），`'plain'`＝以前的樣子（class、背景、DOM 一字不差）；紙、卡、圖檔類的 27 個工具（G6 的 card-print、clue-map、crossword、id-ticket、lock-screen、review-grid、scratch-card，G7 的 ai-fail、captcha-card、char-chart、character-select、pair-maker、polaroid、qr-maker、rank-chart、skill-card、social-post，G3 的 icon-maker、token-maker、color-palette，G1 的 collage-letter、rpg-screenshot，G5 的 scenario-text、image-split，G10 的 battlemap、grid-maker、range-ruler）預覽是工作台；疊在畫面上的 17 個、逐個看的 8 個（map-fx、screenshot-fx 經 `ImageFxPreview` 的新 `surface`）、map-fx 的移動路線平面圖、元件展示頁的動畫與裁切示範明寫 `surface="plain"` 並寫理由，畫面不變（計算樣式逐元素比對 21 頁相同）；PanZoomViewport 的預設不改；「符合畫面」的倍率小一點（1280 寬少 0～6 個百分點、放不下時 1～6，390 寬少 0～2），點選、拖曳、縮放的座標兩版逐步相同；一起做：lock-screen 頁首的「匯出」捷徑（頁首高度掃描差 0）、token-maker 預設收起來的三個區塊寫目前的值（Section 的 `summary`）；視覺基準圖重產 59 張，其他不變；16 個工具的匯出和改版前逐位元組相同（DESIGN.md 第 1、5 節與 4.1，紀錄 [internal/2026-12-ui-polish.md](internal/2026-12-ui-polish.md) 第五批） | 本站（內部改善；使用者 2026-12-14「推廣到建議的 27 個」，介面質感的推廣 A） | ✅（2026-12-14；internal/2026-12-ui-polish.md 6.5、7.5） |
| 共用層（ui：ImageFxExportArea、StatGrid）、prose-card、scene-transition、floria-veins、vhs-frame、map-fx、screenshot-fx、bg-motion、map-editor、scenario-timeline、room-zip、session-log | 介面質感第六批：選填元件推廣（第四批的元件加到建議的工具，使用者 2026-12-14 選）：頁首的「匯出」捷徑加到匯出區常在畫面外的 7 個工具（prose-card、scene-transition、floria-veins、vhs-frame、map-fx、screenshot-fx、bg-motion 兩種模式；lock-screen 歸第五批），每個工具重新掃描頁首（600～1280 每 10 px 與 390／360／320，改過設定之後頁首高度和改版前差 0、沒有橫向凸出），匯出區掛著但藏起來時不登記（prose-card 窄畫面的「編輯」、map-fx 離開分頁的 3D 匯出區）；區塊標題的值加到 map-editor（陰影：「關閉」或模糊與偏移；這張地圖：網格的種類）、scenario-timeline（分頁（PNG）：一張或 A4 與頁數），好幾個值的區塊不加；StatGrid 換掉 room-zip 首頁、session-log 的統計（樣子照共用的，數字 20 → 14 px；session-log 的數字照舊從 0 跑到終值、testid 照舊）；共用層只多兩個選填的 prop（`ImageFxExportArea` 的 `headerShortcut`、`StatGrid` 的 `testId`，不給時標記不變）；開頁的範本畫面先不擴大；改到的工具的匯出與專案檔和改版前相同（DESIGN.md 第 1 節與 4.1，紀錄 [internal/2026-12-ui-polish.md](internal/2026-12-ui-polish.md) 第六批） | 本站（內部改善；使用者 2026-12-14「擴大到約 8 個工具」「加到建議的工具」） | ✅（2026-12-14；internal/2026-12-ui-polish.md 6.6、7.6） |
| bg-remover、line-boil、variant-manager、ccfolia-cropper | 介面質感第七批：逐個看的 4 個改成工作台（使用者看過第五批的建議 D62 後選「改建議的 4 個」）：bg-remover、line-boil、variant-manager 拿掉 `surface="plain"`，用 Stage 的預設；ccfolia-cropper 看過臉部對齊模式後兩種模式都改，≥ 1280 px 上下的桌面只留 12 px（直立的圖高度先碰到上限時，規格 7.1「預覽區的大小」的顯示比例和以前相同，1440 × 900 0.623）；anime-rig、table-buttons、map-fx、screenshot-fx 維持素色（程式沒動，6 個素色的工具逐元素的計算樣式相同）；「符合畫面」的倍率 1280 寬少 0～5 個百分點、390 寬少 0.8～1.9；筆刷、裁切框、臉部對齊的座標與匯出（含 bg-remover 手動修邊之後）和改版前逐位元組相同；共用層沒改；視覺基準圖重產 10 張，其他不變；e2e 新增 ui-polish-7、改 2 處（DESIGN.md 第 1 節與 4.1，紀錄 [internal/2026-12-ui-polish.md](internal/2026-12-ui-polish.md) 第七批） | 本站（內部改善；使用者 2026-12-14「改建議的 4 個」，介面質感的推廣） | ✅（2026-12-14；internal/2026-12-ui-polish.md 6.7、7.7） |
| chat-window、char-cutin、共用層（ccfolia：roomPage、characterData、jsonRepair）、character-editor、ccfolia-batch、coc-sheet、coc-chase、scenario-editor、ai-fail、polaroid、vhs-frame | 小問題一批：①chat-window 在 OBS「互動」時的分頁列回到來源最上端（視窗只有幾 px 高時被切掉、選不到秘匿分頁；跟進 chat-window-maker v1.16；其他 CSS 逐位元組相同）；②「隱藏介面」的選擇器從 CCFOLIA 1.36 對到 1.38（1.38 換了 styled-components 的版本，`sc-` class 全部改名；背景改用不靠 `sc-` class 的寫法，是推論；等使用者在 CCFOLIA 實測）；③char-cutin 的「閃光範圍」（透明背景時預設只亮在有圖案的地方，以前的存檔與專案檔照舊整個畫面、輸出逐位元組相同）；④試算表公式拼出來的壞角色 JSON 先修補再讀、告訴使用者修了什麼（共用層一處，5 個工具；正常的 JSON 結果不變）；⑤ai-fail、polaroid 失效的靈感來源改連作者的 GitHub；⑥vhs-frame 註明 NTSCRT 2026-12-19 起改 GPL-3.0（本站用的在 MIT 範圍內）（[internal/2026-12-fixes22.md](internal/2026-12-fixes22.md)） | 上游檢查與新 repo 搜尋（使用者 2026-12-22「修問題跟加新工具」） | 🔨 |

## 7. 往後新增工具

一律照 [PROCESS.md](PROCESS.md) 的流程：評估（含授權） → 讀原作程式寫功能清單 → 差距分析（缺的元件先補進元件庫） →
用本專案元件改寫 → 對等驗證 → 上線（首頁卡片與工具頁尾只放「靈感來源」連結）。未授權原作的素材與範本文字不沿用。
收錄不限 CoC（使用者 2026-11-05）：其他系統的工具也可以，系統的規則內容（技能、特技表、法術、怪物、各種表）另看權利人的授權——整理在 [TODO.md](TODO.md) 的「其他系統的內容授權」。

## 8. 注意事項

- **作者標示**：介面上只留靈感來源連結。參考開放授權原作改寫的工具，依原作授權把著作權聲明與授權全文保留在
  `THIRD_PARTY_NOTICES.md`（建置時從 `web/src/tools/<id>/UPSTREAM_LICENSE` 產生）；npm 套件也照其授權列在同一檔。
- **素材**：開放授權原作的範本、預設集、範例可以沿用（翻成繁中）；未授權原作的圖片、範本文字、範例資料、預設集一律不沿用。
- **還原度**：靠行為規格＋並排比對控制；無法完全一致的地方要在規格的對等紀錄裡寫明理由並經確認。
- **語言**：重寫後只有繁體中文；日、韓文使用者會失去原文介面（已確認）。
- **授權特別注意**：くま。的工具等明文禁止複製工具本體：只參考功能與做法，程式用本專案的元件自己寫，素材與文字不沿用。
  くま。的利用規約 2026-11-19 加了「請不要用 AI 或其他工具複製本站的程式」：使用者 2026-11-20 決定做法照舊（只參考功能、用本站的結構與元件自己改寫，不複製），已上線的 10 個工具不另外處理。
