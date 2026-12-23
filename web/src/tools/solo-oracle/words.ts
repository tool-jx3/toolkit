/** 靈感詞與轉折（本站自己寫的） */
export const VERBS =
  '守住 背叛 交換 遺忘 尋找 掩蓋 點燃 拒絕 模仿 跟隨 打破 歸還 等待 收買 揭開 囚禁 哀悼 偽造 逃離 獻上 修補 誤認 召喚 分開 偷走 承認 威脅 保護 重複 餵養 埋葬 質問 迷路 承諾 毀掉 結盟 監視 吞下 放手 清償'.split(
    ' ',
  );
export const NOUNS =
  '舊債 名字 門檻 火焰 家族 水聲 王冠 影子 信件 傷口 誓言 陌生人 鑰匙 收成 鏡子 孩子 謊言 屋頂 道路 骨頭 市集 夢境 武器 疾病 暴風 神像 船 秘密 節慶 鎖鏈 地圖 鳥群 血緣 墓碑 錢袋 歌謠 圍牆 飢餓 證人 黎明'.split(
    ' ',
  );
export interface TwistKind {
  text: string;
  /** 從哪一份名單挑一個來講 */
  about?: 'people' | 'threads';
}
export const TWISTS: readonly TwistKind[] = [
  { text: '一個沒見過的人插了進來' },
  { text: '認識的人搶先一步行動', about: 'people' },
  { text: '認識的人有事相求', about: 'people' },
  { text: '認識的人出事了', about: 'people' },
  { text: '這件事忽然近在眼前', about: 'threads' },
  { text: '這件事離你更遠了', about: 'threads' },
  { text: '以為結束的事又冒出來', about: 'threads' },
  { text: '藏著的東西露了出來' },
  { text: '這個地方本身起了變化' },
  { text: '運氣站在你這邊，暫時' },
  { text: '情況變得更糟' },
  { text: '之前做的決定找上門來' },
];
