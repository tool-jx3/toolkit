/** 玩家視窗的介面文字（和 GM 那一邊的 strings.ts 分開：玩家視窗不載入 GM 的程式） */
export const PLAYER_TEXT = {
  title: '玩家視窗',
  waiting: '等待 GM 的畫面……請在 GM 的分頁打開地圖揭露台。',
  closed: 'GM 的分頁關掉了，畫面停在最後的樣子。重新打開地圖揭露台就會接回來。',
  unsupported: '這個瀏覽器不能在視窗之間傳送畫面（BroadcastChannel），請換新版的瀏覽器。',
  fit: '看整張地圖',
  fullscreen: '全螢幕（F）',
  exitFullscreen: '離開全螢幕（F）',
} as const;
