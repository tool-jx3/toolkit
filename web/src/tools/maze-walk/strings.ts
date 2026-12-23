import type { MapKind, Theme } from './model';

export const THEME_LABEL: Record<Theme, string> = {
  dungeon: '地牢',
  hedge: '樹籬',
  hospital: '病院',
  ship: '太空船',
};
export const MAP_LABEL: Record<MapKind, string> = {
  auto: '走過才畫',
  full: '整張都有',
  none: '沒有地圖',
};
export const S = {
  name: '第一人稱迷宮',
  usage: [
    '玩家用第一人稱在迷宮裡走：方向鍵或畫面上的按鈕，前進、後退、轉身。走到出口的門前再往前一步就出去了。',
    '「撿得到的東西」一行一張紙條，走到就會看到；要先找到鑰匙，門才會開。',
    '迷宮照題號產生，換一題就是另一座；「打通死路」越多，繞得出去的路越多，越不容易卡住。',
    '「主持人的地圖」有路線、紙條和鑰匙的位置，「空白地圖」可以印給玩家自己畫。',
    '匯出玩家的 HTML，一個檔案就能玩，手機也可以。',
  ],
  player: {
    start: '走進去',
    left: '左轉',
    right: '右轉',
    forward: '前進',
    back: '後退',
    view: '眼前的樣子',
    map: '地圖',
    compass: '面向{d}',
    dirs: '北東南西',
    keys: '鑰匙 {n} / {all}',
    steps: '走了 {n} 步',
    time: '剩下 {t}',
    wall: '前面是牆。',
    ahead: '前面有路。',
    door: '前面是出口的門。',
    locked: '門鎖著，還少 {n} 把鑰匙。',
    gotKey: '撿到一把鑰匙。',
    lastKey: '撿到鑰匙，這應該是出口的。',
    again: '再走一次',
    steps2: '一共走了 {n} 步。',
    how: '用方向鍵或下面的按鈕走。',
  },
} as const;
