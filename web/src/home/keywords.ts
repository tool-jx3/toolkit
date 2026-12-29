/**
 * 首頁搜尋用的同義詞（以工具 id 對應，空白分開）：名稱與說明裡沒有、但使用者可能會打的說法——
 * 口語、別名、英文縮寫、用途（2026-12-23）。名稱與說明已經有的詞不用再寫。
 * 每個工具都要有一筆（`tests/unit/home-entries.test.ts` 會檢查）。和說明一起動態載入，不算進首頁第一次載入的 JS。
 */
export const KEYWORDS: Readonly<Record<string, string>> = {
  textbox: '文字框 對話框 邊框 表格 ascii 排版 對齊 框線',
  'text-fx': '字卡 標題動畫 文字動畫 特效字 字幕 開場 演出字 title',
  'text-path': '文字圖案 弧形文字 環形文字 曲線文字 顏文字 ascii art',
  typewriter: '逐字 打字效果 亂碼 片尾 credits 工作人員名單 karaoke',
  cutin: 'cut in cut-in 切入動畫 大成功 大失敗 成功 失敗 貼圖 插入圖 擲骰結果 critical fumble',
  'collage-letter': '勒索信 恐嚇信 綁架信 剪報 威脅信 預告信',
  'discord-color': 'dc 變色 彩色字 ansi 文字顏色 上色 聊天',
  kaomoji: '表情符號 表情文字 顏文字 kaomoji 顔文字 emoticon 可愛 兔子 貓 聊天 特殊符號 翻桌',
  'text-deco':
    '特殊符號 分隔線 花邊 裝飾 符號 花體字 特殊字體 標題 公告 可愛 星星 愛心 unicode 線 邊框',
  'speech-bubble': '對話框 氣泡 漫畫 台詞框 講話 說話',
  'lyric-fx': '歌詞動畫 mv 字幕 歌曲 lrc 動態歌詞 pv',
  'rpg-screenshot':
    '像素 復古遊戲 紅白機 對話視窗 點陣 pixel 勇者鬥惡龍 jrpg 劇情 對話 立繪 視覺小說 galgame limbus 台本',
  'glyph-maker':
    '外星文 異世界文字 精靈文 符文 自創文字 造字 字母 語言 盧恩 魔女文字 魔法少女小圓 魔女之夜',

  'bg-motion': '背景動畫 動圖 搖晃 晃動 震動 天氣 下雨 下雪 起霧 幻燈片',
  'char-cutin': 'cut in cut-in 登場 必殺技 出場 角色切入 vs 對決 閃電 雷 撕紙',
  'verdict-cutin':
    '判定 cut in cut-in カットイン 切入 成功 失敗 大成功 大失敗 クリティカル ファンブル critical fumble 擲骰 骰子 骰 劇本名 標題 演出 動圖 透明 星球 行星 月亮 日蝕 理智檢定 san ccfolia ココフォリア 컷인 판정',
  'loading-maker':
    'loading 載入 等待畫面 進度條 讀取中 載入圖示 轉圈 spinner loader 骨架畫面 skeleton 骰子',
  'rulebook-page':
    '規則書 職業 流派 種族 技能表 技能 特技 自創職業 房規 擴充 同人誌 排版 手冊 圖鑑 印刷 出血 pdf ネクロニカ ポジション クラス スキル ルールブック サプリ class sourcebook homebrew rulebook',
  'motion-layers':
    '動態圖形 motion graphics 圖層 時間軸 時間表 關鍵影格 keyframe after effects ae lottie 動畫 標題 片頭 字卡 變形 morph 描線 流光 玻璃 液態 極光 霓虹 大成功 警告 倒數 雷達 魔法陣 apng gif webp 透明',
  'scene-transition':
    '場景轉換素材產生器 輕量轉場 APNG 產生器 轉場 過場 換場 淡入 淡出 fade transition 過渡 擦除 黑幕',
  'screenshot-fx': '螢光筆 重點 圈起來 放大鏡 馬賽克 塗黑 標註 劃線 截圖',

  'anime-rig': 'live2d vtuber 皮套 會動的立繪 眨眼 嘴型 骨架',
  'bg-remover': '去背 摳圖 退地 移除背景 透明背景 去除背景 remove background',
  'illust-touchup':
    '修圖 調色 調整 補正 亮度 對比 飽和度 清晰 銳利 柔光 濾鏡 lightroom 消除 去除 擦掉 橡皮擦 魔法橡皮擦 魔術橡皮擦 補圖 修補 去浮水印 去文字 inpaint lama 多餘的手指 ai繪圖 簽名 署名 浮水印 批次 資料夾 調整屋 補正 消しゴム サイン',
  'color-palette': '色票 配色 代表色 調色盤 髮色 瞳色 取色 色卡',
  'emotion-maker': '表情差分 顏藝 emoji 臉 貼圖 q版 情緒',
  'height-board': '身高差 身高表 比身高 身高圖 角色比例',
  'icon-maker': '大頭貼 頭貼 頭像 個人圖示 avatar icon ho牌',
  'line-boil': '手繪動畫 抖動 逐格 線條動畫 手抖 wiggle',
  'paper-mini': '紙模型 紙娃娃 立牌 列印 桌上棋子 棋子 miniature 迷你模型 站立',
  'portrait-size':
    '立繪尺寸統一器 立繪裁切器 角色差分管理器 立繪大小 對齊 縮放 補邊 透明邊 裁邊 統一尺寸 棋子大小 大頭貼 頭像 裁圖 裁切 剪裁 證件照 頭部 胸像 棋子圖 差分 表情差分 改檔名 重新命名 批次改名 打包 排序 裁成一樣大 同位置 crop',
  'token-maker': 'token 頭像 大頭貼 圓形頭像 圓框 怪物 棋子 標記 foundry roll20',

  'chat-window': '聊天框 聊天室 直播 css 對話紀錄 聊天欄',
  'message-box': '對話框 直播 css 台詞 字幕框 訊息視窗',
  'obs-tachie': '語音立繪 直播立繪 streamkit 說話 discord dc 通話 頭像 反應立繪',
  'status-bar': '血條 血量 魔力 生命值 hp條 san 理智 狀態欄 直播 css',
  'countdown-clock':
    '跨年 新年 倒數 時鐘 計時 直播 開台 開團 農曆新年 過年 聖誕節 萬聖節 日出 煙火 天燈 鞭炮 魔法陣 齒輪 觸手 obs overlay countdown clock new year カウントダウン 年越し',
  'stream-pack': '實況 直播版面 開台 倒數 等待畫面 overlay 實況版面 名牌 聊天室 魔法少女 可愛',
  'ui-frame': '對話框 介面 按鈕 邊框 外框 遊戲介面 文字框 面板',

  'ccfolia-batch': 'npc 棋子 批次 大量 角色卡 token json 剪貼簿 駒',
  'character-editor': '角色卡 棋子 json 剪貼簿 聊天面板 狀態 參數 駒 差分',
  'foreground-frame': '外框 邊框 窗框 前景 房間框 裝飾框 相框',
  'image-split': '切圖 切割 裁切 拼接 大圖 檔案太大 上傳限制 分割圖片',
  'log-converter': '聊天紀錄 log 團錄 小說 replay 日誌 對話紀錄 epub 電子書 匯出紀錄 rp',
  'psd-studio': '調色 改顏色 色調 濾鏡 亮度 夜晚版 圖層 批次調色 差分',
  'retro-sign': '霓虹燈 看板 店招 路牌 廣告 招牌 昭和 neon 復古 喫茶店 空心字',
  'room-layout': '排版 盤面 房間配置 介面設計 背景 前景 版型',
  'room-zip': '開房間 盤面 素材包 匯入房間 場景 房間備份',
  'scenario-text': '台本 描述文 旁白 朗讀 台詞 劇情文字 シナリオテキスト',
  'table-buttons': '隨機表 骰表 抽選 抽籤 亂數表 按鈕 d100',

  'card-print': '印卡片 列印 小書 摺頁 pdf 桌遊 撲克牌 雙面列印 裝訂 booklet',
  'coc-typesetter': '克蘇魯 排版 劇本 模組 書 pdf 排書 homebrew 同人誌',
  'pdf-reader':
    '兩欄 雙欄 分欄 複製文字 取出文字 劇本 規則書 對照 2段組 column reader extract text',
  'pdf-compress': '壓縮 縮小 檔案太大 瘦身 pdf變小',
  'plot-deck': '劇本發想 靈感 寫劇本 構思 大綱 創作 抽牌 點子',
  'review-grid': '感想 評價 心得 九宮格 通關紀錄 推薦 玩過',
  'scenario-editor': '寫劇本 編輯器 文書 模組 排版 pdf word 劇本書',
  'scenario-timeline': '年表 時間軸 事件表 行程 時刻 timeline 日程',
  'session-calendar': '月曆 日曆 行程 約團 排團 時間 空檔 揪團 日程',
  'session-log': '團錄 紀錄 統計 玩過的團 場次 時數 跑團記錄',
  'session-report': '團報 推特 twitter x 發文 後記 感想 完團 通關',

  'bomb-puzzle': '炸彈 剪線 密室 逃脫 倒數 keep talking 解謎',
  'beam-puzzle': '雷射 鏡子 反射 密室 解謎 機關 光線',
  'cipher-maker': '暗號 解碼 編碼 加密 密碼 摩斯 凱撒 解謎 密室 cipher',
  'clue-map': '搜查 點擊 找線索 探索 互動圖 密室 現場 調查',
  crossword: '填字 縱橫字謎 字謎 解謎 猜字',
  'era-map-puzzle': '合作 雙人 過去 現在 密室 時空 解謎 地圖',
  'forensic-match': '指紋 鞋印 筆跡 比對 證據 搜查 刑偵 彈道 偵探',
  jigsaw: '拼圖 碎片 撕碎 puzzle 解謎 密室',
  'light-reveal': '手電筒 黑暗 照亮 探索 找線索 uv 密室 隱藏',
  lockpick: '撬鎖 開鎖 盜賊 解鎖 小遊戲 密室 鎖頭',
  'lock-maker': '保險箱 密碼 鎖頭 密室 逃脫 解鎖 解謎 上鎖',
  'logic-grid': '邏輯 推理 兇手 不在場證明 愛因斯坦 解謎 誰是',
  'phone-puzzle': '撥號 打電話 語音信箱 電話號碼 按鍵 解謎 密室',
  'pipe-puzzle': '水管 接水管 機關 密室 解謎 管道',
  'puzzle-sheet': '找字 迷宮 數獨 數織 單字搜尋 解謎 密室 謎題 nonogram',
  'radio-puzzle': '收音機 頻率 調頻 廣播 雜音 解謎 密室',
  'spectro-puzzle': '頻譜 隱藏訊息 聲音密碼 怪聲 解謎 音檔',
  'spirit-board': '碟仙 筆仙 錢仙 狐狗狸 靈異 恐怖 降靈 ouija 通靈',
  stereogram: '3d圖 魔術眼 鬥雞眼 magic eye 隱藏圖 解謎',
  'three-view': '3d列印 立體 投影 影子 stl 解謎 雕像',

  'bingo-card': 'bingo 賓果 連線 團建 小遊戲 遊戲卡',
  'clue-board': '偵探牆 紅線 軟木板 案情 關係圖 調查板 證據牆 推理',
  'fortune-slip': '抽籤 御神籤 求籤 神社 廟 運勢 符紙 靈符 籤',
  'handout-maker':
    '報紙 新聞 信件 書信 便條 海報 通緝令 手札 日記 簡訊 文件 證物 handout 道具 信紙 羊皮紙',
  'id-ticket':
    '身分證 識別證 名片 票 門票 車票 機票 收據 發票 執照 工作證 證件 條碼 架空條碼 barcode',
  'lock-screen': '手機 簡訊 通知 line 訊息 待機畫面 桌布',
  'scratch-card': '刮刮樂 抽獎 彩券 刮開 抽籤',
  'seal-maker': '蓋章 圖章 橡皮章 封蠟 火漆 簽名章 公章 印鑑 章',
  'terminal-prop': '電腦 駭客 命令列 cmd dos 登入 資料庫 hacker 黑底綠字',

  'acrylic-goods': '立牌 吊飾 鑰匙圈 周邊 3d 搖搖樂 壓克力',
  'ai-fail': '梗圖 迷因 meme 辨識 貓 搞笑 yolo 偵測框',
  'bottle-label': '藥水 酒標 藥瓶 毒藥 標籤 貼紙 potion 藥品',
  'captcha-card': '梗圖 迷因 meme 機器人驗證 我不是機器人 搞笑 recaptcha',
  'character-select': '選角 格鬥遊戲 角色選擇 快打旋風 動畫 選人',
  'char-chart': '性格 象限 座標 關係圖 契合度 分布圖 角色表',
  'coin-maker': '硬幣 金幣 錢 鈔票 紙鈔 銅板 貨幣',
  'crest-maker': '家徽 徽章 盾牌 貴族 紋章 騎士團 徽記 logo',
  'family-tree': '族譜 家譜 家族 血緣 親戚 祖先 家族樹',
  'flag-maker': '國旗 旗子 隊旗 國家 陣營 海盜旗',
  'forum-thread': 'ptt dcard 2ch 5ch 討論串 鄉民 留言板 論壇 貼文 都市傳說',
  'magic-circle': '魔法陣 召喚陣 鍊成陣 法陣 符文 召喚 術式',
  'news-screen': '新聞 電視台 跑馬燈 快報 主播 直播 記者',
  'pair-maker': 'cp 雙人 角色卡 自介 人設 配對 hopc 設定卡 角色設定',
  'pl-profile': '自我介紹 雷區 地雷 喜好 偏好 禁忌 安全工具 x卡 自介 玩家卡',
  polaroid: '拍立得 照片 相片 相框 塗鴉 貼紙 合照',
  'prose-card': '文字圖 語錄 小說 長文 ss 文章轉圖片 句子 名言',
  'qr-maker': 'qrcode 二維碼 條碼 掃描 網址 連結',
  'rank-chart': '排名 盲選 名次 top10 排序 人氣投票',
  'recruit-post': '招募 揪團 找人 缺人 徵人 徵pl 海報 開團 募集',
  'session-poster':
    '海報 主視覺 封面 宣傳 傳單 招募 開團 平面設計 設計感 風格 排版 poster flyer key visual ig 限動 包浩斯 孟菲斯 賽博龐克 蒸氣波 復古 維多利亞 哥德 蒸汽龐克 像素 塔羅',
  'relation-chart': '人物關係 相關圖 人物圖 關係表 相關図 心智圖 陣營',
  'skill-card': '技能 卡牌 招式 必殺技 角色卡 卡片 數值',
  'social-post': 'ig instagram 限動 貼文 社群 私訊 fb 臉書 threads',
  'tarot-deck': '塔羅 占卜 牌卡 大阿爾克那 算命 卡牌',
  'tier-list': 'tier 排名 評比 排行 夯到拉 從夯到拉 分級',

  'ambience-mixer': 'bgm 音效 白噪音 背景音 雨聲 環境聲 音樂 氣氛',
  'geo-bloom': '花紋 圖騰 圖案 曼陀羅 裝飾 背景 科幻 種子',
  'flash-player':
    'flash swf ruffle 老遊戲 小遊戲 網頁遊戲 懷舊 播放器 模擬器 轉檔 轉gif 透明 apng webm mp4 素材 取出 解包 閃客',
  'gif-combiner': '合併 拼接 動圖 gif 組合 多張',
  'instrument-screen': '心電圖 雷達 聲納 示波器 監視器 儀表 科幻 醫院 hud',
  'music-frame': '播放器 歌曲 音樂 主題曲 專輯 正在播放 spotify 音波 視覺化',
  'vhs-frame': '復古 錄影帶 vhs 老電視 雜訊 故障 glitch crt 監視器 偽紀錄片',
  'video-anim': '影片轉gif 轉檔 mp4 動圖 剪片 影片 推特 twitter x 下載gif 存gif',
  'voice-fx': '變聲 錄音 電話音 語音 留言 音效 恐怖 廣播 機器人聲',

  '5e-calc': 'dnd d&d 龍與地下城 遭遇 怪物 cr xp 經驗值 dm',
  'coc-chase': '克蘇魯 追車 逃跑 追逐戰 逃脫 kp 追趕',
  'coc-dice':
    'CoC 擲骰工具 萬用擲骰 骰子機率 克蘇魯 骰子 擲骰 d100 技能檢定 丟骰 傷害 骰 骰娘 bcdice ダイス ダイスボット coc dx3 雙重十字 忍神 シノビガミ インセイン sw2.5 劍世界 emoklore 指令 判定 成功率 機率 表格 隨機表 dice roller roll 주사위 期望值 統計 優勢 平均',
  'coc-npc': '克蘇魯 神話生物 怪物 敵人 數值 kp 角色卡',
  'roll20-import':
    '克蘇魯 roll 20 角色卡 人物卡 npc 批次 整批 試算表 excel google 試算表 匯入 json mod api 指令碼 chatsetattr token 跑團平台',
  'coc-sheet': '克蘇魯 人物卡 角色卡 創角 車卡 pc 調查員 探索者',
  'combat-tracker': '先攻表 行動順序 回合 血量 怪物 initiative 戰鬥輪',
  'explore-turns': '地城 地下城 火把 遭遇表 osr 時間 隨機遭遇 回合',
  'fantasy-gen': 'dnd d&d 寶藏 任務 委託 陷阱 地名 魔法物品 隨機表 靈感',
  'floria-veins': '翠緑のフローリア floria 魔法 同人 trpg 盤面 線圖',
  'hex-flower': 'hexflower 天氣 隨機表 六角 狀態 旅行',
  'house-rules': '克蘇魯 房規 村規 自訂規則 規則表 大成功 大失敗 kp',
  'log-stats': '擲骰統計 骰運 手氣 大成功 大失敗 聊天紀錄 log 次數 運氣',
  'mystery-cast': '劇本殺 選角 分角 分配角色 配對 謀殺 志願序',
  'npc-names':
    'NPC 名字產生器 速寫 取名 人名 姓名 名字 姓氏 日本人名 中文名 隨機名字 命名 路人 角色產生 隨機 npc 村民 店員 臨時角色 人設 性格',
  'scenario-desk':
    '劇本主持台 劇本資訊卡片產生器 劇本 編輯器 主持 GM KP 送出 台詞 描寫 朗讀 discord webhook 流程圖 分頁 word pdf 匯入 cuedit 線索卡 情報卡 筆記 ho 秘匿 地點 整理 資訊',
  'book-shelf': '書櫃 書架 藏書 規則書 買過 重複 ISBN 條碼 缺集 待購 願望清單 借書 書單 圖書館',
  'party-bag': '物品 行李 裝備 金錢 戰利品 負重 庫存 分錢 道具欄',
  'phase-timer': '倒數 計時 時間 碼表 討論時間 劇本殺 timer 鬧鐘',
  'progress-clock': '進度條 倒數 clock bitd 威脅 計數 血條 進度',
  'solo-oracle': 'solo 單人跑團 神諭 是非 mythic 沒有gm 一個人 抽牌',
  'spin-wheel': '轉盤 抽籤 抽獎 隨機 選擇 決定 輪盤 俄羅斯輪盤',
  'world-calendar': '月曆 日曆 曆法 節日 月相 紀年 世界觀 奇幻',
  'yuyake-sheet': 'ゆうやけこやけ 夕燒小燒 妖怪 變化 人物卡 角色卡',

  battlemap: '地城 地下城 迷宮 洞窟 隨機地圖 dungeon 戰鬥 盤面',
  constellation: '星座 星星 星圖 夜空 占星 神話 天文',
  'cross-section': '剖面圖 大樓 列車 電車 建築 樓層 側面 房屋',
  'floor-plan': '格局圖 房間 房屋 樓層 公寓 洋館 家具 室內 地圖 平面',
  'grid-maker':
    '網格產生器 距離量尺產生器 範圍與狀態標記 方格 六角格 格線 棋盤 座標 hex 格子 網格 射程 移動力 範圍 測距 距離 格數 法術範圍 aoe 火球 半徑 扇形 狀態 中毒 倒地 buff token 圓圈 模板',
  'map-editor': '畫地圖 戰鬥地圖 平面圖 城鎮 dungeondraft 城市 村莊 地城 編輯',
  'map-fx': '地圖動畫 迷霧 移動路線 探索 開場 演出 路線動畫',
  'metro-map': '捷運 地鐵 鐵路 車站 交通圖 電車 路網',
  'point-map': '地點 節點圖 pointcrawl 城市 探索 流程圖 地城 關係',
  'reveal-map': '戰爭迷霧 迷霧 fog of war 投影 遮罩 探索 揭開',
  'star-map': '宇宙 太空 科幻 行星 星系 銀河 traveller 航線',
  'terrain-block':
    '3d 地圖 地形圖 等高線 立體模型 山 島 河 海 火山 峽谷 浮空島 沙盤 diorama terrain topography 地貌 世界觀 場景 村莊 城堡 stl glb 3d 列印',
  'tile-map': '像素地圖 rpg maker 圖塊 tileset 地磚 像素 瓦片',
  'train-timetable': '火車 電車 車站 班次 時刻 發車 列車 看板',
  'treasure-map': '寶藏 海盜 羊皮紙 藏寶 古地圖 島嶼 尋寶',
  'world-map': '大陸 奇幻地圖 世界觀 國家 地理 島嶼 架空 藏寶圖 藍曬圖 手繪地圖 水墨 fantasy map',

  jizura: '歌詞 mv pv 文字動畫 歌曲 影片',
  'fantasy-map': '大陸 世界觀 國家 azgaar 世界地圖 架空',
  'pixel-grove':
    '點陣圖 像素畫 像素風 素材 免費素材 圖示 icon 棋子 怪物 武器 角色 動物 食物 sprite sheet pixel art 8bit 16bit 復古 ドット絵 スプライト',
  'sprite-pilot':
    '音效 効果音 sound effect sfx wav mp3 像素 免費素材 圖塊 tileset sprite 遊戲素材 道具 特效 背景 parallax spritepilot',

  /* 第九～十一批（2026-12-23） */
  'slide-puzzle': '華容道 車子 停車 推箱子 移動方塊 rush hour 密室 機關 解謎 倉庫番',
  'tile-lights': '點燈 關燈 lights out 踩地板 開關 密室 機關 解謎 符文',
  'melody-puzzle': '音樂 鋼琴 樂譜 琴鍵 音符 彈琴 音樂盒 解謎 密室 五線譜',
  'board-game': '西洋棋 象棋 圍棋 將棋 日本將棋 殘局 棋盤 下棋 chess shogi fen 詰棋',
  'secret-letter': '秘密 祕密 秘匿 ho 個別資訊 角色本 密碼 加密 暗盤 信件 分發 謀殺之謎 劇本殺',
  'balance-puzzle': '秤重 假幣 偽幣 天秤 硬幣 邏輯 解謎 密室',
  certificate: '獎狀 畢業證書 合約 契約書 惡魔 獎牌 證明 簽名 印章 感謝狀 賣身契',
  'medical-file': '病歷 驗屍 法醫 解剖 醫院 藥袋 體檢 屍體 傷口 抽血 診斷書 死亡證明',
  'browser-page': 'google 維基 wiki 百科 網站 截圖 搜尋 瀏覽器 歷史紀錄 404 新聞網頁 假網頁',
  'notice-sign': '禁止進入 警告 標誌 看板 路標 告示 招牌 立牌 危險 公告',
  'calendar-prop': '月曆 行事曆 農曆 民國 昭和 日期 撕日曆 黃曆 宜忌',
  'book-cover': '書 封面 魔法書 魔導書 小說 雜誌 筆記本 書本 古書 死靈之書 期刊',
  'sound-board': '音效 se 效果音 敲門 打雷 槍聲 尖叫 罐頭音效 音樂 bgm 聲音 dj',
  'weather-overlay':
    '下雨 下雪 櫻花 花瓣 落葉 起霧 螢火蟲 特效 粒子 前景 particle obs 流星 稜鏡 彩虹 色散 玻璃碎片 碎玻璃 金粉 鑽石塵 光斑 散景 bokeh 星芒 閃光 prism glitter パーティクル プリズム 素材 濾色 screen webm mp4 mv 剪片',
  'stain-maker': '血跡 血 血手印 彈孔 裂痕 咖啡 墨水 髒 素材 抓痕 燒焦 指紋',
  'sky-almanac': '月相 滿月 新月 日出 日落 月亮 太陽 星象 天文 農曆 幾點天黑 moon',

  /* 第十二～十四批（2026-12-23） */
  'truth-puzzle': '真話 謊話 騎士 無賴 說謊者 邏輯 推理 犯人 證詞 兇手 解謎 knights knaves',
  'hole-letter':
    '挖洞密信 疊圖密碼 格柵密碼 卡爾達諾 cardan grille 藏頭 密碼 暗號 信件 挖孔 遮罩 解謎 投影片 透明片 重疊 視覺密碼 密室',
  'potion-puzzle': '煉金術 藥水 魔藥 鍊金 混合 顏色 配方 推理 解謎 女巫 alchemy potion',
  'elevator-panel': '電梯 樓層 按鈕 異世界 都市傳說 怪談 醫院 大樓 密室 機關 4樓',
  'maze-walk': '迷宮 3d 地下城 走迷宮 dungeon maze 探索 逃脫 密室 小地圖 fps',
  'jug-puzzle': '量水 水壺 水桶 終極警探 三公升 五公升 倒水 解謎 密室 機關 water jug',
  'ledger-prop': '借書卡 圖書館 旅館 住宿 訪客 簽到 打卡 船客 名單 名冊 登記 帳本 線索',
  'rule-notice': '規則類怪談 守則 須知 員工守則 夜班 注意事項 恐怖 都市傳說 告示 塗改',
  'menu-prop':
    '菜單 menu 酒館 餐廳 咖啡 價目表 商店 裝備 價格 料理 酒單 旅店 食堂 喫茶店 昭和 復古',
  'mail-prop': '明信片 信封 郵票 郵戳 電報 postcard telegram 信件 旅行 寄件 地址 線索',
  'name-card': '名片 business card 偵探 公司 記者 律師 聯絡方式 地址 訪客卡 調查員',
  'playing-cards': '撲克 樸克 牌 手牌 賭場 賭博 梭哈 鬼牌 joker 黑傑克 21點 poker 發牌 牌組',
  'scene-backdrop':
    '背景 風景 山 森林 城市 海 天空 夜景 夕陽 免費素材 ccfolia 背景圖 landscape 場景',
  'footprint-trail': '腳印 足跡 追蹤 腳步 鞋印 獸爪 蹄印 血腳印 拖行 雪地 沙地 地圖 線索',
  'item-card': '道具卡 裝備卡 法術卡 怪物卡 卡片 物品 武器 魔法 數值 列印 item card spell',
  'collage-set':
    '맵시트 맵세팅 地圖組 場景組 場景設定 房間 裝飾 拼貼 collage 美編 排版 黑白 和風 霓虹 賽博龐克 hud 哥德 蕾絲 深海 占星 愛心 氣球 全像 雷射 光碟 票券 緞帶 膠囊 燒瓶 氣球字 剪貼字 超寬 橫長 團務卡 立繪框 角色框 判定 大成功 大失敗 切入 cutin 前景 背景 下雪 煙霧 素材 ココフォリア',
  'title-screen': '標題 開始畫面 主選單 存檔 讀檔 結局 end game over 遊戲 rpg galgame 黑畫面 片尾',
  divination: '擲筊 博杯 易經 卜卦 占卜 算命 廟 神明 符文 盧恩 rune 銅錢 籤 聖筊',
  'time-poll': '約時間 投票 時間調查 調整 日程 行程 喬時間 when2meet 調整さん 開團 跑團時間',
  'flat-avatar':
    '捏臉 大頭貼 頭貼 圓形頭像 q版 avatar maker picrew 星引擎 貼紙 棋子 立繪 角色產生 翅膀 獸耳 面具 耳環',

  /* 魔法少女題材（2026-12-23） */
  henshin:
    '變身演出 必殺技演出 魔法少女 變身橋段 transformation 光之美少女 美少女戰士 緞帶 剪影 切入 cutin 大招 奧義 特效 光束砲 魔法陣 招式 演出 攻擊 finisher special move',
  'magic-gem': '魔法少女 靈魂寶石 胸針 變身器 污濁 理智 san 差分 gem 小圓 契約 頭像 icon 抽',
  'magical-girl':
    '角色產生 隨機 人設 契約 必殺技 隊伍 光之美少女 小圓 magical girl generator 吉祥物',
  'witch-barrier':
    '魔法少女 小圓 迷宮 剪貼 詭異 場景 collage labyrinth 夢境 恐怖 背景圖 前景圖 圖層 拖曳',
  'witch-file': '魔法少女 小圓 怪物 圖鑑 怪異 使魔 敵人 情報 bestiary boss',
  'x-banner':
    'twitter 推特 橫幅 封面 首圖 header banner ヘッダー ヘッダー画像 個人頁面 尺寸 5:2 3:1 1500 500 3000 1200 裁切 安全範圍 參考線 頭像 vtuber プロフィール',
  'block-title':
    'minecraft 麥塊 麦块 當個創世神 我的世界 方塊 像素 立體字 3d 字 3d title logo 標題 片名 體素 voxel mctitle mc 材質 石頭字 金屬字 透明 svg glb gif 去背',
  'slash-logo':
    'logo 標題 片名 標誌 標準字 劇本標題 團名 斜體 斜切 漸層 切字 svg 向量 透明 タイトルロゴ ロゴメーカー ロゴ title logo maker 登場動畫 去背',
  'anime-title': '魔法少女 logo 片頭 eyecatch 次回預告 第一話 anime title 片尾 集數',
  'anime-fx':
    '愛心 心 星星 特效 粒子 爆開 煙火 心動 告白 失戀 心碎 好感度 音符 驚嘆號 生氣 閃光 素材 普普 色塊 手繪 爆炸 煙霧 煙 水花 液體 黏液 毒霧 血 轉場 漫符 情緒 表情 怒筋 青筋 冷汗 流汗 燈泡 靈光 睡覺 zzz 臉紅 哭 眼淚 頭暈 靈魂出竅 閃亮 星芒 集中線 速度線 爆炸框 狀聲詞 碎裂 buff debuff 補血 恢復 升級 防護罩 結界 鬥氣 結冰 中毒 落雷 鎖鏈 眼睛 觸手 裂縫 催眠 手印 恐怖 克蘇魯 particle effect heart pop smoke splash liquid エフェクト ハート ポップ 煙 連番 png キラキラ トランジション',
  'number-fx':
    '數字 滾動 翻牌 倒數 計時 拉霸 老虎機 里程表 七段 點陣 san 值 hp 扣血 傷害 骰子結果 回合數 比分 好感度 進度條 正字 蠟燭 counter countdown flip clock odometer slot',
  'sakuga-fx':
    '特效 爆炸 火焰 火柱 水花 閃電 落雷 閃光 斬擊 刀光 煙 集氣 光束 龍捲風 地裂 煙火 結冰 帶電 血 飛濺 奔跑 煙塵 集中線 閃亮 魔法陣 轉場 場面轉換 火焰轉場 火焰漩渦 餘燼 手繪 作画 sakuga fx effect エフェクト 連番 png 精靈圖 sprite sheet 綠幕 漫畫',
  'skill-fx':
    '技能 特效 招式 魔法 立體 3D 粒子 魔法陣 傳送門 火球 閃電 雷 冰 光束 雷射 斬擊 刀光 爆炸 衝擊波 煙霧 火焰 漩渦 黑洞 岩石 護盾 蓄力 發射 命中 音效 配音 遊戲 精靈圖 sprite sheet vfx effect particle spell magic skill エフェクト 技 必殺技 スキル 魔法陣 tsubunova シェーダー shader glsl',
  'game-vfx':
    '遊戲特效 大招 特效 招式 技能 立體 3D 必殺技 火球 隕石 流星 黑洞 龍捲風 雷射 光束 閃電 落雷 雷雨 護盾 結界 斬擊 劍雨 箭雨 冰柱 冰霜 煙霧 地面霧 爆炸 煙火 玫瑰 魔法陣 法陣 範圍指示 傳送門 衝擊幀 衝擊格 刀光 精靈圖 sprite sheet vfx effect three.js threejs skill ultimate meteor tornado laser shield explosion エフェクト 必殺技 00gamedevs',
  'mascot-maker': '魔法少女 使魔 丘比 妖精 寵物 動物 角色產生 差分 表情 捏臉 mascot familiar 契約',
  'magic-wand':
    '魔杖與變身道具 變身玩具包裝 魔法少女 權杖 法杖 粉餅盒 胸針 手鏡 懷錶 變身器 道具 武器 wand compact 玩具 盒子 包裝 吊卡 周邊 商品 食玩 toy package 廣告 線索',
  'magic-outfit':
    '魔法少女 衣服 服裝 設定圖 三視圖 制服 裙子 配色 色票 costume outfit 換裝 委託 繪師',
  'loop-timeline': '輪迴 迴圈 時間迴圈 時間循環 重來 loop 穿越 分歧 時間軸 平行世界 懷錶 魔法少女',
  'prescript-pager':
    '邊獄巴士 limbus 食指 指令 呼叫器 bb call 傳呼機 亂碼 解碼 命令 pager prescript',
  'coin-clash':
    '硬幣拼點 戰鬥書頁 邊獄巴士 limbus 拼點 clash 勝率 計算 硬幣 威力 理智 對決 戰鬥 san 廢墟圖書館 library of ruina 骰子 卡片 斬擊 突刺 打擊 防禦 迴避 混亂',
  'anomaly-file':
    '異想體 幻想體 邊獄巴士 limbus 腦葉公司 lobotomy scp 怪物 收容 機密 塗黑 解鎖 觀察紀錄',
  'branch-map':
    '鏡牢 鏡像地牢 邊獄巴士 limbus roguelike 肉鴿 殺戮尖塔 slay the spire 節點 路線 地城 迷宮',
  'limbus-sheet': '邊獄巴士 limbus trpg 人格 ego 角色卡 角色紙 戰術 罪人 ココフォリア 棋子',
  'limbus-mirror':
    '鏡牢 鏡像迷宮 鏡像地牢 鏡鏡 鏡迷宮 邊獄公司 邊獄巴士 limbus company 都市零 攻略 查詢 資料 飾品 ego 禮物 gift 卡包 主題卡包 事件 選項 判定 合成 配方 星芒 星之恩惠 苦難 經費 薛西弗斯 平行疊加 極限 燒傷 流血 震顫 破裂 沉淪 呼吸法 充能 mirror dungeon md theme pack wiki guide 鏡ダンジョン ギフト テーマパック 攻略 거울 던전 림버스 기프트 테마팩',
  'gacha-pull':
    '抽卡 轉蛋 扭蛋 gacha 十連 單抽 保底 機率 卡池 邊獄巴士 limbus 提取 ガチャ 福袋 抽獎',
  'work-shift':
    '腦葉公司 lobotomy 異想體 幻想體 邊獄巴士 limbus scp 收容 工作 暴走 熔毀 能源 管理 怪物 計數器',
  'status-stacks':
    '燒傷 流血 破裂 沉淪 震顫 呼吸法 充能 中毒 dot buff debuff 層數 疊層 異常狀態 邊獄巴士 limbus 圖示 狀態異常 バフ デバフ',
  'skill-chain':
    '共鳴 罪孽 七罪 憤怒 色慾 怠惰 暴食 憂鬱 傲慢 嫉妒 ego 資源 技能 牌堆 抽牌 邊獄巴士 limbus 大招 隊伍 resonance',
  'chibi-sticker':
    '捏臉 表情貼圖 表情包 梗圖 sticker 貼圖包 discord line 差分 表情差分 二頭身 chibi sd 動態貼圖 emoji 大成功 大失敗 ちびキャラ スタンプ',
  'typing-pet':
    '桌寵 桌面寵物 打字 鍵盤 打字員 typing pet bongo cat 邦哥貓 桌面角色 桌面精靈 直播 obs 疊加 input-overlay 反應 按鍵 立繪 差分 小動物 貓 デスクトップマスコット タイピング キーボード 타이핑펫 apng gif',
  'novel-book':
    '小說 同人誌 同人本 文庫本 直書 直排 縦書き 組版 排版 PDF 印刷 出血 入稿 注音 振假名 ルビ 目錄 版權頁 奥付 書眉 頁碼 自費出版 PNG',
  'image-motion':
    'apng 動圖 動態圖 動畫 圖片動畫 透明 道具 棋子 立繪 素材 漂浮 搖晃 發光 旋轉 翻牌 硬幣 淡入 淡出 登場 退場 殘影 故障 全像 特效 火焰 氣場 錄影帶 熱浪 彩虹 煙霧 結冰 路線 移動 float gif webp',
  'chart-maker':
    '長條圖 直條圖 折線圖 圓餅圖 甜甜圈 雷達圖 面積圖 熱力圖 統計 數據 圖表動畫 bar chart race 票數 選舉 民調 新聞 簡報 儀表板 dashboard グラフ',
  'pixel-moves':
    '像素 點陣 復古 8bit 掌機 寶可夢 技能 必殺技 按鈕 特效 光束 打雷 閃電 毒 睡眠 冰凍 麻痺 替身 結界 衝浪 挖洞 幽靈 動圖 互動 網頁 pixel art moveset ui button pokemon',
  'game-feel':
    '遊戲開發 做遊戲 遊戲設計 獨立遊戲 手感 打擊感 跳躍 土狼時間 頓幀 命中停頓 畫面震動 鏡頭 粒子 輝光 bloom 緩動 easing 敵人 ai 尋路 保底 機率 骰子 難度 平衡 unity godot unreal rpg maker 教學 圖解 game feel juice coyote time hit stop screen shake gamedev ゲーム制作 手触り',
  'quote-wall':
    '名言 語錄 發言 爆言 迷言 金句 台詞 拼貼 整理 回顧 團後 感想 発言まとめ quote 日誌 紀錄 ログ',
  'panel-reveal':
    '揭曉 翻開 掀開 立繪公開 真相 線索圖 遮住 蓋住 拼圖 九宮格 猜圖 パネルオープナー パネル 立ち絵公開 panel 破片 猜猜看',
  'house-listing':
    '租房 房子 房屋 租金 房仲 凶宅 事故物件 平面圖 格局圖 公寓 套房 角色的家 住處 間取り 賃貸 不動産 物件 floor plan',
  'number-crest':
    '家紋 紋章 紋樣 圖案 暗號 密碼 數字 對稱 十二手紋 徽章 模様 pattern crest 解謎 護符',
  'sort-reveal':
    '排序 演算法 轉場 切片 還原 拼回 洗牌 雜訊 故障 氣泡排序 快速排序 sort sorting algorithm 登場 揭曉',
  'pc-roster':
    '探索者一覽 角色列表 一覽表 比較 身高 能力值 排行 平均 自創角色 探索者一覧 HP CoC 調查員 名簿 roster',
  'magic-school':
    '分院 分類帽 入學 測驗 心理測驗 魔法學校 錄取通知書 學院 入学 診断 組分け 寮 quiz 性格 問卷',
  'holo-card':
    '卡片 收藏卡 集換式 閃卡 亮面 全像 雷射 SSR SR 稀有度 推し トレカ ホロ holographic card 交換卡 燙金 金屬 foil 箔押し 亮粉 glitter 珍珠 局部上光 UV 鐳射 鍍膜 metal 打凸',
  'spell-book':
    '魔法書 魔導書 書本 翻頁 翻開 打開 咒文 詠唱 法術 魔法 演出 素材 透明 specialeffects グリモワール 本 開く',
  'cursor-maker':
    '滑鼠 游標 鼠標 指標 鼠標指針 箭頭 漏斗 沙漏 忙碌 cursor pointer mouse cur ani inf windows 桌面 主題 theme linux xcursor css stylus 像素 點陣 pixel chibi q版 小人 マウスカーソル カーソル',
  'cute-frame':
    '相框 邊框 外框 花邊 蕾絲 緞帶 蝴蝶結 愛心 珍珠 玫瑰 櫻花 少女 可愛 量產型 地雷系 透明框 png 限時動態 ig 頭像框 裝飾 フレーム 飾り枠 リボン レース frame lace',
  'crayon-art':
    '蠟筆 色鉛筆 粉彩 水彩 手繪 手帳 貼紙 插畫 插圖 繪本 可愛 小動物 熊 貓 兔 企鵝 角色 吉祥物 塗鴉 畫圖 繪圖 筆刷 聖誕 倒數 生日 卡片 透明 クレヨン 水彩 ゆるい イラスト ブラシ crayon watercolor doodle drawing sticker',
  'hand-drawn':
    '手繪 水彩 色鉛筆 炭筆 墨線 插圖 花 花束 花圈 花圈框 樂器 音樂 唱片 票券 入場券 郵票 數字棋 駒 立繪框 房間 素材 透明 png 霓虹 剪影 筆刷 手描き 水彩 花 素材 ルーム watercolor sketch flower bouquet doodle',
  'icon-ring':
    '頭像 外框 頭像框 圓框 光環 花環 圓形 大頭貼 套框 合成 疊圖 去背 挖空 裁圓 回禮 贈禮 配布 直播 vtuber discord 推特 twitter x line 棘 荊棘 蕾絲 花圈 聖誕 魔法陣 鐘面 齒輪 珍珠 應援 角色 pc avatar frame profile picture pfp icon ring border overlay wreath アイコンリング アイコンフレーム アイコン 返礼品 リング 프로필 테두리',
  'chara-totem':
    '圖騰 徽記 徽章 紋章 標誌 角色 幾何 幾何主義 符號化 平塗 剪影 線條 立繪 頭像 半身像 海報 貼紙 圓徽 胸章 刺青 圖章 棋子 代幣 token 向量 svg 透明 女巫 騎士 偵探 惡魔 海盜 oc pc npc kp logo mark emblem badge totem sigil geometric character symbolic flat minimal poster 提示詞 prompt シンボル エンブレム 紋章 キャラ 幾何学 캐릭터 엠블럼',
  'y2k-kit':
    'y2k 千禧 千禧年 2000 復古未來 酸性 酸性設計 金屬 鉻 液態金屬 銀色 鍍鉻 閃光 星星 星芒 十字星 軌道 地球 網格 刺青 尖刺 箭頭 分隔線 裝飾 素材 圖形 向量 svg png 透明 標題 海報 立繪框 棋子框 光碟 霓虹 果凍 貼紙 底紋 acid graphics chrome cyber cybercore frutiger aero sparkle shapes assets y2k 素材 キラキラ メタリック クローム 크롬',
  'pixel-icon':
    '像素 點陣 圖示 圖標 icon 小圖 素材 可愛 甜點 食物 動物 道具 裝備 藥水 武器 物品欄 背包 圖鑑 狀態 骰子 怪物 節日 像素畫 編輯器 畫像素 改格子 調色 花紋 貼紙 svg png 免費 ドット絵 アイコン pixel art icons sprite item inventory 도트 아이콘',
  'letter-desk':
    '寫信 書信 信件 信紙 信封 封蠟 火漆 打字機 打字聲 白噪音 環境音 聖誕 卡片 邀請函 遺書 密令 委託 線索 letterfield typewriter letter mail envelope 手紙 封筒',
  'mineral-garden':
    '礦石 礦物 寶石 水晶 晶簇 晶體 原石 結晶 魔石 魔晶石 培育 種寶石 種子 養成 圖鑑 收集 立體 3d 模型 stl glb 3d列印 素材 採集 戰利品 寶物 道具卡 螢光 宝石の種 宝石 鉱石 鉱物 水晶 crystal garden gem mineral',
  'parfait-maker':
    '芭菲 百匯 帕菲 聖代 甜點 甜品 冰淇淋 冰品 飲料 咖啡廳 咖啡館 下午茶 菜單 食物 料理 蛋糕 水果 鮮奶油 布丁 巧克力 角色特調 應援 聯名 生日 留言 小紙條 展示架 立體 3d glb 素材 道具 パフェ カフェ スイーツ コラボカフェ parfait sundae dessert cafe',
  'glass-light':
    '玻璃 杯子 酒杯 瓶子 酒瓶 藥水 藥水瓶 魔藥 毒藥 飲料 調酒 雞尾酒 啤酒 威士忌 紅酒 酒館 香水 寶石 鑽石 水晶球 三稜鏡 彩虹 光紋 焦散 折射 透光 影子 標籤 燙金 立體 3d 素材 道具 透明 去背 ガラス ポーション カクテル 薬瓶 宝石 コースティクス glass potion bottle drink cocktail caustics gem prism crystal ball blender prismforge',
  'birthstone-roll':
    '誕生石 生日石 寶石 鑽石 紅寶石 藍寶石 水晶 生日 慶生 壽星 角色生日 月份 登場 出場 滾動 翻滾 旋轉 骰子 光斑 焦散 折射 信紙 動畫 動圖 影片 立體 3d glb 素材 直播 obs 透明 去背 誕生日 宝石 登場演出 birthstone birthday gem diamond ruby sapphire roll tumble entrance dice caustics tumblelight',
  'spot-color':
    '限定色 雙色 單色 少色 留白 藍白 分色 線稿 插圖 海報 封面 設計感 立繪加工 照片變插畫 版畫 垂直線 幾何 裝飾 配色 二色 リミテッドカラー 限定色 イラスト風 余白 limited color duotone illustration poster',
  'pose-doll':
    '姿勢 動作 人體 人偶 素體 模特兒 作畫 參考 立繪 骨架 openpose controlnet depth canny 深度圖 線稿 comfyui stable diffusion ai 提示詞 prompt chatgpt gemini 3d 擺姿勢 手勢 照片轉姿勢 姿勢辨識 動作捕捉 鏡頭 自拍 體型 肌肉 胖瘦 動畫 動態 走路 奔跑 跳舞 動圖 影格 舞蹈 芭蕾 瑜伽 運動 時尚 走秀 躺 情侶 擁抱 三視角 ポーズ ポージング デッサン人形 pose reference mannequin',
  'motion-capture':
    '動作捕捉 動捕 動態捕捉 影片轉動作 影片 跳舞 舞蹈 編舞 骨架 骨骼 動畫 全身 手指 表情 vrm vroid vtuber 虛擬主播 3d 角色 模型 套動作 mmd bvh vrma blender unity 動圖 立繪 走路 待機 揮手 obs ccfolia controlnet openpose 深度圖 モーションキャプチャ モーキャプ ダンス motion capture mocap pose estimation animation',
  'chara-prompt':
    '提示詞 咒語 prompt 角色設定 設定圖 三視圖 人設 立繪 服裝 衣服 髮型 髮色 穿搭 換裝 配件 種族 調查員 隨機角色 ai 繪圖 chatgpt gemini midjourney novelai stable diffusion tag 標籤 キャラ設定 プロンプト 呪文 衣装 character sheet outfit hairstyle',
  'toile-maker':
    '桌布 壁紙 手機桌布 鎖定畫面 花紋 印花布 布料 復古 古典 田園 朱伊 toile de jouy 大馬士革 damask 銅版畫 版畫 木刻 龍 獨角獸 星星 金色 無縫 底紋 紋理 卡背 背景 wallpaper pattern seamless vintage engraving 壁紙 ヴィンテージ トワルドジュイ',
  'bgm-maker':
    'bgm 音樂 作曲 背景音樂 配樂 短曲 音效 jingle 循環 免費音樂 戰鬥曲 恐怖 酒館 mp3 wav midi ジングル 作曲 音楽',
  'music-box':
    '八音盒 音樂盒 音樂 作曲 旋律 紙帶 打洞 發條 手搖 音梳 搖籃曲 安眠曲 平安夜 給愛麗絲 芭蕾 珠寶盒 遺物 詭異 恐怖 bgm 配樂 簡譜 midi 鍵盤 錄音 mp3 影片 3d 立體 道具 謎題 玩家 網頁 禮物 告白 オルゴール 手回し オルゴールカード 譜面 speldosa wintergatan music box musicbox punch strip crank lullaby 오르골',
  'hand-writing':
    '手寫 寫字 筆順 書法 筆跡 簽名 血字 黑板 粉筆 遺書 信 動畫 handwriting stroke 手書き 書き順 霓虹 咒語',
  'stained-glass':
    '彩繪玻璃 花窗 教堂 教會 玫瑰窗 哥德 邪教 祭壇 stained glass rose window ステンドグラス 馬賽克 廢墟 場景 魔女結界',
  'graffiti-wall':
    '塗鴉 噴漆 牆 街頭 後巷 幫派 地盤 暗號 線索 藏字 graffiti spray wall グラフィティ 落書き 血字 告示 磚牆 鐵捲門 電車',
  'glyph-anime':
    'ascii 字元畫 文字藝術 駭客 終端機 點字 ascii art アスキーアート AA 動畫 矩陣 程式碼雨 復古 螢幕 donut 影片轉文字',
  'chara-theater':
    '角色圖鑑 角色介紹 手遊 角色卡 立繪 語音 好感度 換裝 造型 差分 檔案 character profile キャラ紹介 立ち絵 ボイス 陣營 名冊 自創角色 OC',
  'hand-prop':
    '手 手勢 道具 小物 立繪 差分 拿東西 杯子 珍珠奶茶 雨傘 花束 貓耳 眼鏡 帽子 頭飾 武器 立ち絵 小物 手 差分 持ち物 prop hand',
  'evidence-cards':
    '線索卡 證物卡 證詞 調查 卡片 盤面 桌面 版面 謀殺 謎案 劇本殺 推理 murder mystery マーダーミステリー マダミス 情報カード 手がかり 証拠 カード 盤面 デザイナー 花邊 外框 邊框 花飾 底紋 主題 背面 秘密 handout ho 卡背 牌組 一次很多張 批次 ccfolia 螢幕面板 房間 zip 列印 a4 雪山 山莊 洋館 哥德 和風 塔羅 賽博 card board designer evidence clue 단서 카드 머더 미스터리',
  'holo-popup':
    '科幻 彈出 視窗 面板 投影 全像 全息 hud ui 介面 賽博龐克 駭客 終端機 系統 警報 警告 通報 任務 簡報 秘密 handout ho 身分 檔案 掃描 雷達 故障 雜訊 掃描線 光線 展開 切入 cut-in ccfolia 螢幕面板 動圖 webp apng 無聲 mp3 ポップアップ ホログラム サイバー sf ハンドアウト カットイン 팝업 핸드아웃 홀로그램 hologram popup sci-fi cyberpunk glitch overlay',
  'focus-zoom':
    '集中線 放大 拉近 特寫 鏡頭 推近 臉 眼睛 震驚 衝擊 咚 迷因 梗圖 吐槽 反應圖 效果線 速度線 漫畫 漫畫線 閃光 大失敗 大成功 兇手 動圖 gif 影片 音效 立繪 角色 cut-in 切入 ズーム ドン 集中線ズーム 効果線 ドアップ zoom punch in focus lines speed lines meme reaction 집중선 줌',
  cinemagraph:
    '動態插圖 動態背景 動態桌布 會動的圖 局部 只有一部分動 循環 無縫 雨 下雨 窗戶 雪 花瓣 熱氣 蒸氣 煙 眨眼 水面 湖 海 雲 火 壁爐 蠟燭 燈光 霓虹 星星 頭髮 搖擺 呼吸 電視 螢幕 影片 直播 待機畫面 背景 シネマグラフ 雨 湯気 瞬き ループ lofi cinemagraph live2d 微動 wallpaper loop',
  'video-check':
    '影片 動畫 短片 短影音 ai 影片 ai 動畫 漫畫動畫 動態漫畫 交件 納品 交稿 檢查 檢查表 清單 品管 校對 修正 重做 退件 鏡頭 分鏡 切點 場景偵測 掉格 重複 黑畫面 閃爍 閃光 停格 爆音 無聲 響度 lufs 安全範圍 字幕 檔名 規格 尺寸 fps 報告 srt csv チェックリスト リテイク ショート動画 video qc quality check',
  'picker-maker':
    '捏臉 捏人 捏他 紙娃娃 換裝 角色產生 頭像 大頭貼 oc 原創角色 npc picrew meiker psd 分層 圖層 零件 製作器 dress up avatar maker 立繪',
  'talk-sprite':
    'pngtuber vtuber png 立繪 說話 張嘴 對嘴 口型 嘴型 麥克風 聲音 音量 直播 實況 obs 眨眼 表情 差分 veadotube 口パク ずんだもん 影片 台詞',
  'online-table':
    '線上 線上團 連線 多人 即時 同步 房間 開房 邀請 虛擬桌面 桌面 vtt virtual tabletop 戰鬥地圖 棋盤 格子 座標 棋子 立繪 聊天 擲骰 骰子 骰子機器人 bcdice 先攻 牌組 塔羅 撲克牌 切入 cut-in bgm 投票 點名 遮罩 戰爭迷霧 量距離 ccfolia roll20 foundry どどんとふ dodontof ユドナリウム udonarium オンセ オンラインセッション 온라인 세션',
  'stream-goods':
    '直播 實況 開台 vtuber twitch youtube 時間表 行程表 週表 課表 公告 追隨 訂閱 贊助 通知 提示 alert 動畫 streamelements streamlabs obs 面板 panel 頻道 徽章 badge 會員 配信 スケジュール 配信予定 アラート パネル バッジ schedule',
  'full-figure':
    '捏人 捏他 捏角色 紙娃娃 換裝 全身 立繪 半身 角色產生 角色產生器 oc 原創角色 npc 人物 衣服 服裝 制服 和服 鎧甲 武器 體型 姿勢 差分 表情 棋子 token 分層 psd 扁平風 avatar maker character creator dress up charat picrew 立ち絵 キャラメーカー 스탠딩',
  'hero-mini':
    '3D 立體 棋子 公仔 模型 迷你 miniature mini token 列印 3D列印 stl glb 光固化 樹脂 切片 底座 磁鐵 戰棋 dnd 5e 冒險者 角色產生 角色產生器 捏人 捏角色 種族 精靈 矮人 獸人 盔甲 武器 heroforge hero forge eldritch foundry figure フィギュア ミニチュア 3Dプリント 駒 피규어 미니어처',
  'sewing-pattern':
    '紙型 紙樣 版型 打版 製版 型紙 裁縫 縫紉 縫製 做衣服 手作 手工 布料 服裝 衣服 襯衫 洋裝 裙子 百褶裙 圓裙 蛋糕裙 褲子 披風 斗篷 長袍 水手服 女僕 領子 袖子 泡泡袖 抽皺 縫份 尺寸 量身 胸圍 cosplay cos服 角色扮演 娃衣 娃娃 娃娃衣服 bjd 棉花娃娃 布偶 玩偶 絨毛 實際大小 列印 A4 PDF svg sewing pattern dressmaking costume doll plush cloak 型紙 洋裁 コスプレ ドール服 ぬい服 패턴 옷본 재봉 코스프레',
  'slime-squish':
    '史萊姆 史莱姆 凝膠 果凍 布丁 麻糬 軟糖 軟體 軟泥怪 黏液 怪物 怪獸 魔物 寶箱 眼球 幽靈 捏捏 捏捏樂 戳 戳戳 拉扯 彈跳 解壓 紓壓 療癒 Q彈 物理 模擬 3D 立體 棋子 token 待機 動圖 透明 gif webp apng obs 直播 互動 スライム ぷにぷに ゼリー プリン もち つつく モンスター 슬라임 젤리 말랑 slime jelly pudding mochi squish squishy squeeze poke soft body softbody physics toy stress relief ooze gelatinous cube blob monster',
  'hand-motion':
    '手 手部 手勢 手指 手掌 手背 手腕 手形 手姿 畫手 動作 參考 資料 作畫資料 練習 握劍 持劍 握刀 持槍 手槍 拿法 施法 結印 忍術 手印 擲骰 骰子 比讚 剪刀石頭布 數字 比心 指 握拳 牽手 握手 機械手 義肢 3D 立體 模型 線稿 lineart 深度圖 depth 骨架 openpose controlnet AI 崩手 手指數量 參考圖 glb hand hands gesture finger fingers grip fist pointing mudra robot reference drawing handcraft 手の資料 ハンドサイン 手 指 印 持ち方 손 손가락 제스처 자료',
  'gym-motion':
    '健身 運動 動作 健身房 重訓 重量訓練 訓練 深蹲 硬舉 臥推 肩推 划船 引體向上 伏地挺身 仰臥起坐 棒式 弓箭步 啞鈴 槓鈴 壺鈴 滑輪 機器 彈力帶 TRX 懸吊 有氧 跑步 腳踏車 游泳 跳繩 伸展 拉筋 瑜伽 肌肉 肌群 解剖 胸肌 背肌 腹肌 二頭肌 三頭肌 臀 腿 姿勢 錯誤 正確 課表 訓練表 菜單 健身計畫 運動計畫 一週 居家 徒手 暖身 收操 教練 啞鈴重量 重量 組數 次數 紀錄 記錄 進步 1RM 參考 作畫資料 練習 3D 立體 線稿 lineart 深度圖 depth 骨架 openpose controlnet AI 參考圖 動圖 glb bvh gym workout plan routine log tracker warm up free trainer fitness exercise workout squat deadlift bench press pull up push up lunge plank stretch cardio muscle muscles anatomy form mistake dumbbell barbell kettlebell talktofit pose reference 筋トレ 運動 筋肉 トレーニング フォーム ポーズ 資料 스쿼트 운동 헬스 근육 자세 자료',
  'hair-strands':
    '頭髮 髮絲 髮型 毛髮 毛 鬍子 鬍鬚 髮片 髮束 引導線 長髮 馬尾 捲髮 波浪 雙馬尾 飄 飄動 風吹 甩頭 寫實 渲染 光澤 染髮 髮色 3D 立體 模型 轉換 曲線 網格 雕刻 glb vrm fbx obj alembic abc blender unreal ue5 metahuman maya xgen groom grooming strand strands hair cards card fur beard curves mesh to hair any-hair anyhair 髪 髪の毛 ヘア ヘアカード 毛束 グルーミング ひげ 머리카락 헤어 가닥 수염',
  'cloth-folds':
    '布料 布 皺褶 褶子 皺摺 摺痕 衣褶 衣服 衣紋 衣摺 裙子 百褶裙 和服 披風 斗篷 洋裝 窗簾 旗子 模擬 物理 素描 繪畫 參考 資料 作畫資料 練習 姿勢 人偶 3D 立體 線稿 lineart 法線圖 normal map 深度圖 depth controlnet AI 參考圖 cloth fabric fold folds wrinkle wrinkles drapery drape simulation reference marvelous designer threadfit 布 しわ シワ 皺 ひだ 服のシワ 資料 옷주름 주름 천',
  'modeling-terms':
    '3D 建模 模型 造型 用語 術語 名詞 詞彙 字典 辭典 圖解 教學 學習 入門 測驗 練習 指令 提示詞 prompt AI claude chatgpt gemini blender maya three.js threejs mcp 倒角 bevel 擠出 extrude 布林 boolean 拓撲 topology 細分 uv 法線 normal 骨架 rig 權重 著色器 shader 材質 貼圖 低面數 low poly 雕刻 sculpt lod 3D列印 モデリング 用語 用語集 コトカタ 言葉 3D用語 모델링 용어 glossary modeling modelling vocabulary',
  'figure-viewer':
    '3D 角色 模型 檢視 檢視器 看模型 打開 daz daz3d daz studio duf dsf genesis victoria michael vrm vroid glb gltf fbx obj stl ply mixamo bvh 裝骨架 自動裝骨架 自動綁骨 綁骨 骨架 骨骼 蒙皮 權重 auto rig autorig rigging rig 轉 VRM AI 生成模型 換裝 換衣服 髮型 姿勢 動作 走路 跳舞 物理 重力 布娃娃 ragdoll 肌力 頭髮 裙子 搖晃 立繪 去背 動圖 光影 viewer model poser ビューア モデルビューア ダズ 3Dモデル 着せ替え 揺れもの ラグドール 뷰어 3D 모델',
  'avatar-studio':
    '捏角色 捏臉 捏人 換裝 角色製作 角色建立 立體 3D 模型 虛擬人偶 紙娃娃 立繪 差分 表情差分 VRM VRoid VTuber 皮套 vroid studio 髮型 剪頭髮 染髮 梳頭髮 綁頭髮 編髮 辮子 三股辮 魚骨辮 馬尾 丸子頭 公主頭 反穿 挑染 內層染 髮飾 美容院 日本髮 桃割 勝山髻 ヘアアレンジ 美容室 くるりんぱ 三つ編み 日本髪 鬍子 山羊鬍 衣服 服裝 制服 女僕 獸耳 翅膀 異色瞳 姿勢 GLB blender 動漫 二次元 character creator avatar maker humanoit anime-body 動漫人體 寫實 寫實人體 真人 人體模型 照片捏臉 照片轉 3D 臉 像自己 體重 肌肉 老人 MakeHuman MPFB MetaHuman 低面數 減面 low poly 線框 wireframe 建模過程 making of 載入髮型 載入服裝 載入衣服 AnyHair 整套服裝 整頂髮型 大衣 洋裝 禮服 帽T 貓耳 雙馬尾 素體 素体 VRoid 素體 Siroino SiroinoSotai しろいの素体 男素體 女素體 base body anime 3d キャラクリ キャラメイク アバター 着せ替え 立ち絵 表情差分 髪型 캐릭터 커스터마이징 아바타',
  'sheet-model':
    '設定圖 三視圖 四視圖 八面圖 三面図 キャラシート 設定画 3D 建模 模型 立體 草模 灰模 白模 比對 對照 對齊 疊圖 剪影 輪廓 穿模 破洞 法線 骨架 裝骨架 權重 姿勢 blender glb vrm fbx obj stl 轉一圈 turnaround character sheet model sheet reference silhouette overlay clay turntable dollkit 캐릭터 시트 모델링',
  'log-theater':
    '日誌 log 回放 重播 リプレイ replay 視覺小說 ギャルゲ ADV galgame 對話 劇場 台本 立繪 字幕 團後 戰報 紀念 자막 로그',
  'mini-room':
    '房間 室內 3D 立體 模型 娃娃屋 dollhouse diorama isometric 等角 切面 家具 裝潢 場景 地圖 battlemap 酒館 地牢 教室 書房 ジオラマ ミニチュア 部屋 room',
  'pixel-walk':
    '像素 角色 小人 走路 跑步 動畫 待機 攻擊 受傷 Q版 二頭身 獸耳 貓耳 尾巴 武器 換裝 捏角色 棋子 token 精靈圖 行走圖 連續圖 素材 遊戲 橫向 側面 obs 直播 桌寵 掛件 走來走去 rpg maker godot unity ドット絵 歩行 ドットキャラ チビ sprite sheet walk cycle idle chibi pixel art character 도트 캐릭터',
  'voxel-walker':
    '像素 小人 角色 走路 動畫 sprite 精靈圖 行走圖 走路圖 rpg maker 方塊 voxel 體素 棋子 token 八方向 轉身 ドット絵 歩行グラフィック walk cycle',
  'planet-system':
    '恆星系 星系 太陽系 行星 星球 衛星 月亮 月相 太陽 恆星 黑洞 彗星 小行星 星環 軌道 宇宙 太空 天文 天空 星空 世界觀 設定 架空世界 異世界 科幻 行星儀 模擬 3D 立體 惑星 恒星系 天体 宇宙探索 太陽系シミュレーター worldbuilding planet solar system orrery space sci-fi universe sandbox',
  gamebook:
    '遊戲書製作 抉擇事件 選擇 分支 冒險 互動小說 互動故事 結局 多重結局 單人 solo 自己玩 選項 AVG CYOA choose your own adventure gamebook ゲームブック twine ink 문자 게임북 死路 流程圖 段落 事件 檢定 文字冒險 遊戲書 cyoa 邊獄巴士 limbus 異想體 遭遇 選択肢 イベント',
  'pixel-planet':
    '行星 星球 恆星 太陽 月球 黑洞 星系 銀河 小行星 氣態巨行星 熔岩 宇宙 太空 科幻 像素 點陣 自轉 動圖 sprite ドット絵 惑星 planet star galaxy black hole asteroid 스프라이트 행성',
  'vocal-harmony': '和聲 合音 合唱 ハモリ 唱歌 翻唱 歌聲 混音 伴奏 音樂 影片 harmony 人聲',
  'memory-reel':
    '跑馬燈 走馬燈 走馬灯 回憶 瀕死 死亡 退場 角色死亡 追悼 紀念 影片 幻燈片 相片 照片 彈幕 底片 膠卷 配樂 mp4 slideshow flashback memorial 회상 주마등',
  'chara-qa':
    '問答 訪談 角色 題目 十問 百問 自介 自我介紹 設定 深掘 角色設定 創作 oc 調查員 pc pl 一問一答 質問 バトン q&a interview 문답 백문백답',
  photofit:
    '畫像 肖像 嫌犯 目擊 證人 證詞 警察 通緝 素描 鉛筆 臉 五官 拼臉 犯人 失蹤 模擬畫 モンタージュ 似顔絵 facial composite identikit sketch 몽타주',
  'spin-viewer':
    '旋轉 轉圈 轉身 回転 360 360度 三視圖 三面図 設定圖 立繪 立ち絵 3D 立體 模型 檢視器 展示 角色展示 手辦 公仔 轉盤 turntable turnaround viewer 疑似3D 2.5D 正面 側面 背面 影片 gif 差分 表情 obs 壓克力盒 亞克力 透明盒 展示盒 展示架 收藏櫃 公仔盒 玻璃罩 鐘罩 轉台 底座 名牌 figure フィギュア アクリルケース 展示ケース コレクション棚 acrylic case display shelf mawari 스탠딩 회전 피규어 아크릴',
  'map-grow':
    'wfc wave function collapse 波函數坍縮 隨機地圖 自動生成 程序生成 procedural 地城 洞窟 村莊 島嶼 迷宮 battlemap 戰鬥地圖 花紋 pattern 自動マップ生成 ダンジョン 던전 맵',
  'texture-maker':
    '材質 貼圖 紋理 texture material seamless 無縫 底紋 背景 石頭 木頭 金屬 磚牆 地板 法線 normal map 粗糙度 roughness 3D 貼図 テクスチャ シームレス 재질 텍스처',
  'ink-story':
    'ink inky inkle 分支 劇情 腳本 對話 選項 多重結局 互動小說 互動故事 變數 條件 遊戲劇本 視覺小說 avg unity godot json ゲームブック ノベルゲーム 분기 스토리',
  'iso-pixel':
    '等距 等角 isometric 像素 點陣 pixel art 場景 背景 小島 小鎮 酒館 瀑布 海 水面 動圖 星露谷 2.5D ドット絵 クォータービュー 마을 도트',
  'era-check':
    '時代考證 年代 歷史 穿幫 時代錯誤 考據 考証 時代考証 那個時代有沒有 發明 什麼時候 大正 昭和 明治 民國 日治 清朝 維多利亞 1920 1890 coc 克蘇魯 劇本檢查 電話 手槍 指紋 台灣 日本 美國 英國 anachronism period accuracy それもうあった 고증 시대',
  'lore-wiki':
    '維基 wiki 百科 設定集 設定書 世界觀 角色 人設 oc 創作 原創 角色設定 資料庫 名鑑 圖鑑 年表 關係圖 種族 組織 國家 連結 筆記 fandom worldbuilding lore world anvil obsidian 創作キャラウィキ キャラ設定 世界観 위키 세계관 설정집',
  'animal-booth':
    '拍貼 大頭貼 四格 人生四格 拍貼機 玩偶 娃娃 布偶 絨毛 動物 換裝 捏娃 可愛 貓 狗 兔子 熊 照相館 塗鴉 貼紙 相框 紀念照 手機桌布 plush photo booth 인생네컷 네컷사진 プリクラ ぬいぐるみ 着せ替え',
};
