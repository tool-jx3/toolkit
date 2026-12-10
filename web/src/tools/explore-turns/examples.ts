/**
 * 範例的遭遇表與情境（規格 F08、F45）：內容全部是本站自己寫的（原作內建的三組遭遇表是作者的，不沿用；
 * 也不放任何出版社的怪物資料）。CR、HP、AC 只是給 5e 的 XP 與戰鬥追蹤示範用的本站估計值。
 */
import type { CompareOp } from './dice';

export interface ExampleRow {
  roll: string;
  name: string;
  count?: string;
  note: string;
  detail?: string;
  cr?: string;
  hp?: number;
  ac?: number;
}

export interface ExampleTable {
  id: string;
  name: string;
  dice: string;
  rows: ExampleRow[];
}

export const EXAMPLE_TABLES: readonly ExampleTable[] = [
  {
    id: 'ex-dungeon',
    name: '地城（淺層）',
    dice: '1D12',
    rows: [
      { roll: '1', name: '落石', note: '天花板的碎石嘩啦落下，來時的路被擋住一半。' },
      {
        roll: '2',
        name: '拾荒者',
        count: '1D3',
        note: '背著空麻袋的人，比你們更熟這一層的路。',
        detail: '願意拿情報換乾糧；被逼急了會丟下煙霧逃跑。',
        cr: '1/8',
        hp: 9,
        ac: 11,
      },
      {
        roll: '3-4',
        name: '苔光鼠',
        count: '2D4',
        note: '背上長滿發光苔蘚的老鼠，成群經過時整條走道都亮了起來。',
        detail: '怕火；搶到食物就散開。',
        cr: '1/8',
        hp: 5,
        ac: 11,
      },
      { roll: '5', name: '冷霧', note: '地面冒出冰冷的霧，視線只剩一臂遠，一回合後才散。' },
      {
        roll: '6',
        name: '骨窩蜘蛛',
        count: '1D2',
        note: '用獸骨搭窩的大蜘蛛，網上掛著前人遺落的鑰匙串。',
        cr: '1/2',
        hp: 18,
        ac: 13,
      },
      {
        roll: '7',
        name: '提燈的影子',
        note: '提著燈的半透明人影，沿著固定的路線來回走。',
        detail: '不會主動攻擊，但看到活人會大聲呼喊，引來別的東西。',
        cr: '1/4',
        hp: 10,
        ac: 12,
      },
      {
        roll: '8',
        name: '生鏽的機關',
        note: '走道中央的石板鬆動了，底下的機關早就生鏽，踩下去只會發出很大的聲響。',
      },
      {
        roll: '9',
        name: '地底商人',
        note: '騎著大蜥蜴的商人，賣火把、繩子和來路不明的地圖。',
      },
      {
        roll: '10',
        name: '黑甲蟲',
        count: '1D4+2',
        note: '拳頭大的黑甲蟲，專啃皮革與繩子。',
        cr: '1/4',
        hp: 7,
        ac: 14,
      },
      {
        roll: '11',
        name: '問答的石像',
        note: '守在門前的石像開口問了一個問題。',
        detail: '答對就讓路；答錯或硬闖時動手。',
        cr: '2',
        hp: 45,
        ac: 15,
      },
      {
        roll: '12',
        name: '另一支冒險隊',
        count: '1D4+1',
        note: '和你們一樣來找寶物的隊伍，可能合作，也可能翻臉。',
        cr: '1/2',
        hp: 16,
        ac: 13,
      },
    ],
  },
  {
    id: 'ex-wild',
    name: '荒野（森林與丘陵）',
    dice: '2D6',
    rows: [
      { roll: '2', name: '受傷的獵鷹', note: '翅膀卡在荊棘裡的獵鷹，腳上綁著寫了一半的信。' },
      { roll: '3', name: '倒下的大樹', note: '擋住去路的大樹，繞過去要多花一回合。' },
      { roll: '4', name: '採藥的老人', note: '背著竹簍的老人，知道附近哪裡有乾淨的水。' },
      {
        roll: '5-6',
        name: '野豬',
        count: '1D2',
        note: '正在翻土找食物的野豬，受到驚嚇就會衝過來。',
        cr: '1/4',
        hp: 13,
        ac: 10,
      },
      { roll: '7', name: '清澈的溪流', note: '適合補水休息的小溪；水面映著奇怪的影子。' },
      { roll: '8', name: '新鮮的爪痕', note: '樹幹上新鮮的爪痕和凌亂的足跡，至少有五隻。' },
      {
        roll: '9',
        name: '收過路費的盜匪',
        count: '1D4+1',
        note: '埋伏在路邊的盜匪，要你們交出「過路費」。',
        cr: '1/8',
        hp: 11,
        ac: 12,
      },
      { roll: '10', name: '迷途的旅人', note: '自稱在找失蹤的弟弟，地圖上畫著一個不存在的村子。' },
      { roll: '11', name: '突來的雷雨', note: '天色一下子暗了，得找地方躲雨，不然整隊都會濕透。' },
      {
        roll: '12',
        name: '長著鹿角的守林人',
        note: '高大的身影靜靜看著你們，要你們證明沒有惡意。',
        cr: '3',
        hp: 60,
        ac: 14,
      },
    ],
  },
  {
    id: 'ex-city',
    name: '都市夜晚',
    dice: '1D10',
    rows: [
      { roll: '1', name: '纏人的醉漢', note: '搖搖晃晃地湊過來，硬要請你們喝一杯。' },
      { roll: '2', name: '巡夜的守衛', count: '1D4+1', note: '盤問深夜還在外面走動的人。' },
      { roll: '3', name: '扒手', note: '撞了一下就跑，錢包好像輕了一點。' },
      { roll: '4', name: '屋頂上的人影', note: '有人在屋頂上跟著你們，一回頭就不見了。' },
      { roll: '5', name: '宵夜攤', note: '熱湯的香味；老闆知道不少街頭消息。' },
      { roll: '6', name: '野狗', count: '1D4', note: '在巷子裡翻垃圾的野狗，對陌生人很兇。' },
      { roll: '7', name: '吵架的兩個人', note: '一個人拉著另一個人的袖子，說他「不能去那裡」。' },
      { roll: '8', name: '遠處失火', note: '另一個街區冒出火光，人群往那裡跑。' },
      { roll: '9', name: '地下室的吟唱', note: '腳下的格柵傳出低沉、整齊的吟唱聲。' },
      { roll: '10', name: '熟面孔', note: '某個你們認識的人，出現在不該出現的地方。' },
    ],
  },
  {
    id: 'ex-house',
    name: '廢屋（現代恐怖）',
    dice: '1D10',
    rows: [
      { roll: '1', name: '門自己關上', note: '身後的門「砰」一聲關上，怎麼推都推不開。' },
      {
        roll: '2',
        name: '走廊盡頭的腳步聲',
        note: '有人在走廊盡頭來回踱步，手電筒照過去卻沒有人。',
      },
      { roll: '3', name: '收音機', note: '積灰的收音機突然響起，播著幾十年前的天氣預報。' },
      { roll: '4', name: '刮掉的臉', note: '牆上的全家福，其中一個人的臉被刮掉了。' },
      { roll: '5', name: '冷點', note: '房間的一角特別冷，吐氣會變成白霧。' },
      { roll: '6', name: '老鼠', count: '2D6', note: '一群老鼠從天花板的破洞掉下來，四散逃竄。' },
      { roll: '7', name: '慢半拍的鏡子', note: '鏡子裡的你，慢了半拍才跟著動。' },
      {
        roll: '8',
        name: '借住的流浪漢',
        note: '躲在這裡過夜的流浪漢嚇了一大跳。',
        detail: '他只說了一句：「晚上不要上二樓。」',
      },
      { roll: '9', name: '拖行聲', note: '樓上傳來重物被拖過地板的聲音，然後停在你們頭頂。' },
      { roll: '10', name: '手電筒熄滅', note: '手電筒閃了兩下就熄了；要花一回合才能重新點亮。' },
    ],
  },
  {
    id: 'ex-mountain',
    name: '山中（遇難與求生）',
    dice: '1D8',
    rows: [
      { roll: '1', name: '起霧', note: '濃霧籠罩山路，接下來迷路的機會變高。' },
      { roll: '2', name: '落石', note: '上方的斜坡滾下石頭，得馬上找地方閃避。' },
      {
        roll: '3',
        name: '無人的山屋',
        note: '屋裡有乾柴和一本登山日誌。',
        detail: '最後一頁寫著：「它在跟著我們。」',
      },
      { roll: '4', name: '黑熊', note: '不遠處的灌木叢裡，一頭黑熊正在翻找東西。' },
      { roll: '5', name: '無線電', note: '撿到的無線電傳來斷斷續續的呼叫聲。' },
      { roll: '6', name: '氣溫驟降', note: '風突然變冷，沒有保暖的人開始發抖。' },
      {
        roll: '7',
        name: '另一群登山客',
        count: '1D4+1',
        note: '他們說三天前就該下山了，卻一直繞回同一個地方。',
      },
      { roll: '8', name: '只往前的足跡', note: '雪地上的足跡只有往前、沒有回頭，而且越來越大。' },
    ],
  },
];

export interface Scene {
  id: string;
  name: string;
  description: string;
  /** 用哪一張範例表（id） */
  table: string;
  settings: {
    turnMinutes: number;
    turnUnit: 'min' | 'hour' | 'day';
    track: number;
    startDay: number;
    startMinute: number;
    every: number;
    checkDice: string;
    op: CompareOp;
    target: number;
  };
}

/** 範例情境：回合長度、時間軌、開始時刻、檢定，與用哪一張範例表 */
export const SCENES: readonly Scene[] = [
  {
    id: 'dungeon',
    name: '地城探索',
    description: '10 分鐘一回合、6 回合＝1 小時；每回合 1D100 ≤ 35。',
    table: 'ex-dungeon',
    settings: {
      turnMinutes: 10,
      turnUnit: 'min',
      track: 6,
      startDay: 1,
      startMinute: 8 * 60,
      every: 1,
      checkDice: '1D100',
      op: 'le',
      target: 35,
    },
  },
  {
    id: 'wild',
    name: '荒野旅行',
    description: '4 小時一段路程、6 段＝1 天；每段 1D6 擲出 1 就有遭遇。',
    table: 'ex-wild',
    settings: {
      turnMinutes: 240,
      turnUnit: 'hour',
      track: 6,
      startDay: 1,
      startMinute: 6 * 60,
      every: 1,
      checkDice: '1D6',
      op: 'le',
      target: 1,
    },
  },
  {
    id: 'city',
    name: '都市夜晚',
    description: '30 分鐘一回合、2 回合＝1 小時；每回合 1D6 ≤ 2。',
    table: 'ex-city',
    settings: {
      turnMinutes: 30,
      turnUnit: 'min',
      track: 2,
      startDay: 1,
      startMinute: 20 * 60,
      every: 1,
      checkDice: '1D6',
      op: 'le',
      target: 2,
    },
  },
  {
    id: 'house',
    name: '廢屋探索（現代恐怖）',
    description: '10 分鐘一回合、6 回合＝1 小時；每回合 1D100 ≤ 30。',
    table: 'ex-house',
    settings: {
      turnMinutes: 10,
      turnUnit: 'min',
      track: 6,
      startDay: 1,
      startMinute: 23 * 60,
      every: 1,
      checkDice: '1D100',
      op: 'le',
      target: 30,
    },
  },
  {
    id: 'mountain',
    name: '山中求生（現代恐怖）',
    description: '1 小時一回合、6 回合一段；每 2 回合 1D100 ≤ 40。',
    table: 'ex-mountain',
    settings: {
      turnMinutes: 60,
      turnUnit: 'hour',
      track: 6,
      startDay: 1,
      startMinute: 14 * 60,
      every: 2,
      checkDice: '1D100',
      op: 'le',
      target: 40,
    },
  },
];
