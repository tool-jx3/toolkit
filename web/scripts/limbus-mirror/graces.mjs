/** 星之恩惠三個等級的效果；句子照使用者的譯文範本（DungeonStartBuffs_MD7），數值照遊戲資料。 */
const line = {
  cost: (n) => `初始經費 +${n}`,
  pack: '主題卡包出現數量 +1',
  slot: '商店裡展出的飾品數 +1',
  refresh: (n) => `商店普通刷新免費 ${n} 次`,
  keyRefresh: (n) => `商店關鍵字刷新免費 ${n} 次`,
  floorCost: (p, max) => `進入下個階層時，使當前持有經費增加 ${p}%（最多 ${max}）`,
  sell: (p) => `賣出飾品時所得經費增加 ${p}%（每個商店 1 次）`,
  packRefresh: (n) => `主題卡包刷新次數 +${n}`,
  newPack: '選擇未記錄的主題卡包時，所有罪人的人格等級 +3（最多 9 級）',
  unlocked: (n) => `已記錄 45 個以上的主題卡包時，獲得 ${n} 層拚點威力提升`,
  startGift: '初始飾品可選擇數 +1',
  starCard: (n) => `從遭遇戰獎勵卡獲得星芒時，經費 +${n}`,
  winCost: (p) => `戰鬥勝利時獲得的經費 +${p}%`,
  highTier: '提升商店裡更高等級飾品的展出機率',
  tierCost: (max) => `進入商店時，獲得等於持有飾品等級總和的經費（最多 ${max}）`,
  floor1: (n) => `進入第 1 層時，獲得 ${n} 件隨機 1 級飾品`,
  superShop: (p) => `特殊商店出現機率 +${p}%`,
  level1: '進入第 1 層時，所有罪人的人格等級 +3',
  level6: '進入第 6 層時，所有罪人的人格等級 +3',
  levelClear: (max) => `通過階層時，所有罪人的人格等級 +1（最多 +${max}）`,
  speed: (n) => `速度最大值 +${n}`,
  buffs: (clash, dmg) => `獲得 ${clash} 層拚點威力提升、${dmg} 層傷害強化、${dmg} 層守護`,
  fuse: (n) => `合成時，額外獲得 1 件比合成產物（3 級以上）低 ${n} 級的隨機飾品（每個商店 1 次）`,
  pick3: (n) => `進入時，可選擇獲得所選關鍵字的 ${n} 件 3 級飾品（沒有剩下的就換成更低等級）`,
};

export const GRACE_LINES = [
  [
    [line.cost(150), line.pack, line.slot, line.refresh(1)],
    [line.cost(250), line.pack, line.slot, line.refresh(1)],
    [line.cost(250), line.pack, line.slot, line.refresh(2)],
  ],
  [
    [line.floorCost(10, 100), line.sell(50)],
    [line.floorCost(20, 125), line.sell(75)],
    [line.floorCost(30, 150), line.sell(100)],
  ],
  [
    [line.pack, line.packRefresh(2), line.newPack],
    [line.pack, line.packRefresh(3), line.newPack, line.unlocked(1)],
    [line.pack, line.packRefresh(4), line.newPack, line.unlocked(2)],
  ],
  [
    [line.cost(400), line.startGift],
    [line.cost(500), line.startGift, line.starCard(75)],
    [line.cost(700), line.startGift, line.starCard(150)],
  ],
  [
    [line.slot, line.winCost(20), line.highTier],
    [line.slot, line.winCost(30), line.highTier, line.tierCost(75)],
    [line.slot, line.winCost(40), line.highTier, line.tierCost(150)],
  ],
  [
    [line.keyRefresh(1), line.floor1(1)],
    [line.keyRefresh(1), line.floor1(2), line.superShop(10)],
    [line.keyRefresh(2), line.floor1(3), line.superShop(25)],
  ],
  [
    [line.level1, line.levelClear(5)],
    [line.level1, line.levelClear(9)],
    [line.level1, line.level6, line.levelClear(9)],
  ],
  [
    [line.speed(2), line.buffs(1, 1)],
    [line.speed(3), line.buffs(2, 1)],
    [line.speed(3), line.buffs(2, 2)],
  ],
  [
    [
      '進入商店時，獲得 1 件 3 級以下的合成．出售專用飾品',
      '進入第 3 層時，獲得 1 件隨機 3 級飾品',
      line.fuse(2),
    ],
    [
      '進入商店時，獲得 1 件合成．出售專用飾品（第 5 層以下 1～3 級，第 6 層以上 2～3 級）',
      '進入第 3、5 層時，獲得 1 件所選關鍵字的隨機 3 級飾品',
      line.fuse(2),
    ],
    [
      '進入商店時，獲得 1 件合成．出售專用飾品（第 5 層以下 2～3 級，第 6 層以上 3～4 級）',
      '進入第 3、5、7 層時，獲得 1 件所選關鍵字的隨機 4 級飾品',
      line.fuse(1),
    ],
  ],
  [
    [line.pack, line.startGift, line.pick3(1), '進入時，獲得{g:9991}'],
    [line.pack, line.startGift, line.pick3(2), '進入時，獲得{g:9991}與{g:9992}'],
    [line.pack, line.startGift, line.pick3(3), '進入時，獲得{g:9991}、{g:9992}與{g:9993}'],
  ],
];
