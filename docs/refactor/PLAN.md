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
| pixel-grove | 像素動畫素材庫 | goemon-labs/pixel-grove | CC0 | 外部連結（不收圖檔；2026-12-23 使用者要求加到首頁的「其他網站」） |
| sprite-pilot | 遊戲素材包（像素與音效） | SpritePilot（spritepilot.com/free-game-assets） | CC0（網站標示） | 外部連結（不收檔案；2026-12-23 使用者要求加入） |
| picrew | Picrew 捏角色 | Picrew（picrew.me/en） | 各製作器的作者自訂 | 外部連結（不收素材；2026-12-24 使用者貼了介紹這些網站的貼文） |
| charat | CHARAT 捏角色 | CHARAT（charat.me/zh-tw） | 網站條款（可以加工；不可以賣圖檔、接案、做 NFT） | 外部連結（不收素材；2026-12-24 使用者貼了介紹這些網站的貼文） |
| meiker | Meiker 換裝捏角色 | meiker.io（meiker.io） | 各製作器的作者自訂 | 外部連結（不收素材；2026-12-24 使用者貼了介紹這些網站的貼文） |
| doll-divine | Doll Divine 換裝娃娃 | Doll Divine（www.dolldivine.com） | 網站條款（分享要附遊戲連結；合作作品問原作者） | 外部連結（不收素材；2026-12-24 使用者貼了介紹這些網站的貼文） |
| hero-forge | Hero Forge 3D 角色模型 | Hero Forge（www.heroforge.com） | 網站條款（設計免費，STL 與實體模型付費） | 外部連結（不收素材；2026-12-24 使用者貼了介紹這些網站的貼文） |
| inkarnate | Inkarnate 手繪風地圖 | Inkarnate（inkarnate.com） | 網站條款（免費版只能個人使用，商用要最高的方案） | 外部連結（不收素材；2026-12-24 使用者貼了介紹這些網站的貼文） |
| aomaterial | AOmaterial 直播素材 | AOmaterial（青地図）（aomaterial.com） | 網站條款（商用可、不用標示；禁止再散布與 AI 學習） | 外部連結（不收素材；2026-12-24 使用者貼了介紹這些網站的貼文） |
| vtuber-nook | VTuber Nook 素材目錄 | VTuber Nook（vtuber-nook.com） | 各素材的作者自訂 | 外部連結（不收素材；2026-12-24 使用者貼了介紹這些網站的貼文） |
| vt-resources | VTResources 資源清單 | VTResources（Faf）（vtresources.carrd.co） | 各素材的作者自訂 | 外部連結（不收素材；2026-12-24 使用者貼了介紹這些網站的貼文） |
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
| pdf-reader | PDF 分欄閱讀器（2026-12-23 新收錄；兩欄的劇本、規則書照閱讀順序取出文字：點段落複製、拖曳選取、頁面與文字對照） | shiki365／2段組PDFリーダー（shiki365/pdf-column-reader） | MIT | G6 |

## 3. 群組（共用引擎＋同一套外框）

「合併」的做法是：同一群組的工具共用一個引擎與同一套介面外框，頁面上方有**群組分頁**可以互相切換；
**每個工具仍保留原本的網址**（`tools/<id>/`），使用者的書籤不會失效。

<!-- tools:groups:begin（npm run sync-docs 從 web/src/registry.ts 與 docs/tools.mjs 產生，不要直接改） -->
| 群組 | 共用引擎 | 工具 |
|---|---|---|
| G1 文字演出 | 文字排版（直書、禁則、自動縮小）、逐字動畫時間軸、字型 | textbox、text-fx、text-path、collage-letter、typewriter、cutin、discord-color、kaomoji、text-deco、speech-bubble、lyric-fx、rpg-screenshot、glyph-maker、hand-writing、graffiti-wall |
| G2 轉場與動態 | 時間軸、遮罩與轉場、圖片動態 | apng-wipe、scene-transition、loading-maker、motion-layers、bg-motion、screenshot-fx、char-cutin、henshin、finisher、verdict-cutin、anime-fx、number-fx、sakuga-fx、image-motion、pixel-moves、sort-reveal、spell-book |
| G3 立繪工作台 | 圖片匯入、批次處理、裁切、透明邊偵測、取色 | portrait-size、variant-manager、ccfolia-cropper、icon-maker、color-palette、height-board、emotion-maker、bg-remover、anime-rig、token-maker、line-boil、paper-mini、flat-avatar、mascot-maker、magic-outfit、cursor-maker、chibi-sticker、typing-pet、spot-color、pose-doll、chara-prompt、hand-prop |
| G4 OBS 疊加 | CCFOLIA／Discord 畫面模擬、CSS 產生器、預覽 | message-box、chat-window、obs-tachie、status-bar、ui-frame、stream-pack、countdown-clock |
| G5 CCFOLIA 資料 | 房間 ZIP、角色 JSON、聊天面板、日誌解析 | room-zip、character-editor、foreground-frame、log-converter、psd-studio、scenario-cards、scenario-text、ccfolia-batch、table-buttons、image-split、room-layout、retro-sign、collage-set、log-theater |
| G6 劇本與紀錄 | 富文本與分頁排版、列印／PDF、紀錄資料庫 | scenario-editor、rulebook-page、session-log、session-report、coc-typesetter、review-grid、session-calendar、pdf-compress、pdf-reader、scenario-timeline、plot-deck、card-print、time-poll、scenario-desk、book-shelf、loop-timeline、novel-book、quote-wall |
| G11 謎題與機關 | 謎題產生與自動解題、給玩家的互動 HTML、答案加密 | crossword、clue-map、era-map-puzzle、puzzle-sheet、three-view、cipher-maker、jigsaw、beam-puzzle、spectro-puzzle、lock-maker、logic-grid、bomb-puzzle、radio-puzzle、spirit-board、forensic-match、lockpick、stereogram、overlay-cipher、light-reveal、phone-puzzle、pipe-puzzle、slide-puzzle、tile-lights、melody-puzzle、board-game、balance-puzzle、truth-puzzle、hole-letter、potion-puzzle、elevator-panel、maze-walk、jug-puzzle、event-choice、panel-reveal、number-crest |
| G12 線索與道具 | 紙張與材質、向量圖、給玩家的互動 HTML | scratch-card、lock-screen、id-ticket、handout-maker、terminal-prop、seal-maker、clue-board、fortune-slip、bingo-card、secret-letter、certificate、medical-file、browser-page、notice-sign、calendar-prop、book-cover、ledger-prop、rule-notice、menu-prop、mail-prop、name-card、playing-cards、item-card、magic-gem、mineral-garden、magic-wand、toy-box、prescript-pager、anomaly-file、house-listing、letter-desk |
| G7 介紹圖與宣傳 | 版型畫布（Konva）、3D（three.js） | magic-circle、pair-maker、character-select、acrylic-goods、ai-fail、char-chart、rank-chart、polaroid、relation-chart、prose-card、captcha-card、social-post、family-tree、qr-maker、pl-profile、skill-card、crest-maker、coin-maker、flag-maker、news-screen、recruit-post、session-poster、tarot-deck、forum-thread、bottle-label、tier-list、title-screen、witch-file、anime-title、slash-logo、holo-card、cute-frame、crayon-art、hand-drawn、toile-maker、stained-glass、chara-theater |
| G8 影像與動圖 | 影片解碼、動圖編碼、程序生成 | video-anim、flash-player、gif-combiner、music-frame、geo-bloom、vhs-frame、ambience-mixer、voice-fx、instrument-screen、sound-board、weather-overlay、stain-maker、scene-backdrop、witch-barrier、chart-maker、bgm-maker、glyph-anime |
| G9 跑團輔助 | CoC 規則（骰子算式、成功等級、DB／體格、衍生值）、5e 的規則資料（`core/srd5`）、戰鬥追蹤 | coc-dice、coc-npc、roll20-import、coc-sheet、house-rules、npc-names、combat-tracker、5e-calc、fantasy-gen、floria-veins、yuyake-sheet、mystery-cast、explore-turns、coc-chase、world-calendar、progress-clock、dice-odds、log-stats、phase-timer、spin-wheel、solo-oracle、hex-flower、party-bag、sky-almanac、npc-sketch、divination、magical-girl、coin-clash、limbus-sheet、gacha-pull、work-shift、combat-page、status-stacks、skill-chain、pc-roster、magic-school |
| G10 地圖與網格 | 格子幾何（方格／六角格、座標、距離）、地圖畫布（Fabric） | battlemap、grid-maker、range-ruler、map-editor、floor-plan、map-fx、world-map、terrain-block、tile-map、cross-section、point-map、reveal-map、metro-map、star-map、constellation、treasure-map、train-timetable、area-marker、footprint-trail、branch-map、mini-room、voxel-walker |

<!-- tools:groups:end -->

上表的「工具」是各群組目前已上線的工具（registry 的順序）。以前寫在表裡的異動：

- G4：ui-frame 2026-10-27 另外加入。
- G6：session-calendar（2026-10-27）、pdf-compress（2026-10-28）、plot-deck（2026-11-15）、pdf-reader（2026-12-23）另外加入。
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

全部工具都已上線（目前的工具數與清單以 `web/src/registry.ts` 為準）。每個工具與每一批改動的紀錄在 [archive/progress.md](archive/progress.md)，新的一批加在那裡。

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
