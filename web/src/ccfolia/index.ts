/**
 * ccfolia/：CCFOLIA、Discord Streamkit 與 OBS 相關的外部事實（資料格式、DOM 選擇器、網址、擲骰分類）。
 *
 * CCFOLIA 或 Streamkit 改版時集中修改這裡（以及 mock/ 的模擬頁）。外部資料格式屬於事實規格
 * （PROCESS.md 第 2 節），可以完整描述。
 *
 * - urls：房間／聊天頁／角色狀態頁網址的解析與組合、Streamkit 網址、Discord ID、圖片網址分類
 * - dom：三種 CCFOLIA 頁面與 Streamkit 的選擇器與結構常數（附觀察日期）
 * - character：角色狀態頁的填充寬度字串、紅字屬性、「剩餘比例低於門檻」的屬性選擇器
 * - dice：擲骰結果的分類與配色 class、訊息框只放最後一段的規則
 * - targets：匯出用途（CCFOLIA 切入、Discord 貼圖、Discord 附件）的容量上限、格式、尺寸與檢查
 * - characterData（G5）：角色資料（剪貼簿 JSON）的型別、讀取（四種錯誤）、型別修正、輸出、檔名
 * - jsonRepair（G5，2026-12-22）：壞掉的角色 JSON（試算表公式拼出來的）的修補與說明
 * - editScreen（G5）：「キャラクター編集」對話框整頁複製文字的解析
 * - room（G5）：房間資料 `__data.json` 的型別、預設值（room、scene、marker、item、character、effect、note）、ID 與權杖
 * - roomPage（G4，2026-11-20）：房間畫面的介面部分與選擇器（chat-window 的「隱藏介面」；2026-12-22 對到 CCFOLIA 1.38）
 * - roomZip（G5）：房間 ZIP 的圖片檔名（SHA-256）、寫入與自我檢查、讀取與引用清單、改名重寫
 * - roomBundle（2026-12-12）：雙層的房間 ZIP（BOOTH 配布的 ZIP 裡又包著房間 ZIP）
 * - board（G5）：盤面的格（24 px）、中心 ↔ 左上角、取整、前景的建議格數
 * - uiGeometry（G5，2026-12-12）：房間畫面的介面會蓋住盤面的哪裡（7 種畫面、安全範圍、立繪假人；原作 KIIN Room Atelier 的估計值，標「估計」）
 * - log（G5）：聊天日誌 HTML（舊格式／新格式）的解析與多檔合併
 * - mock/：依上述事實自己寫的模擬頁（預覽與測試用）
 *
 * 這個檔是總入口（barrel）：只放 re-export。建置時當成沒有副作用，每頁只打包它真正用到的檔案
 * （DESIGN.md 4.0「每頁只載用到的元件」）；常數、函式、型別一律放在各自的檔案。
 */
export * from './board';
export * from './character';
export * from './characterData';
export * from './dice';
export * from './dom';
export * from './editScreen';
export * from './jsonRepair';
export * from './log';
export * from './room';
export * from './roomBundle';
export * from './roomPage';
export * from './roomZip';
export * from './targets';
export * from './uiGeometry';
export * from './urls';
