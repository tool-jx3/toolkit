import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import { asArray, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'item-card';
export const KINDS = ['item', 'weapon', 'spell', 'monster', 'clue', 'skill'] as const;
export type Kind = (typeof KINDS)[number];
export const FRAMES = ['plain', 'ornate', 'dark'] as const;
export type Frame = (typeof FRAMES)[number];
export interface Card {
  id: string;
  kind: Kind;
  name: string;
  /** 名字下面的小字：稀有度、屬性、環數 */
  type: string;
  icon: EmblemId;
  image: AssetImageRef | null;
  /** 一行一個：名稱｜數值 */
  stats: string;
  body: string;
  /** 最下面斜的一句話 */
  flavor: string;
  /** 可以打勾的格子 */
  boxes: number;
  /** 格子前面的字 */
  boxLabel: string;
  color: string;
  /** 印幾張 */
  copies: number;
}
export interface CardDoc {
  cards: Card[];
  frame: Frame;
  /** 沒有放圖片的卡，在標題下面畫一張插圖 */
  plate: boolean;
  /** 卡背的字 */
  back: string;
  backIcon: EmblemId;
  backColor: string;
}
export const MAX_CARDS = 60;
export const KIND: Record<Kind, { color: string; icon: EmblemId }> = {
  item: { color: '#8a5a2b', icon: 'key' },
  weapon: { color: '#7a2f2f', icon: 'swords' },
  spell: { color: '#4b3b8f', icon: 'flame' },
  monster: { color: '#2f5a3a', icon: 'wolf' },
  clue: { color: '#2f4f6b', icon: 'eye' },
  skill: { color: '#7a5a14', icon: 'star5' },
};
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const makeCard = (kind: Kind, over: Partial<Card> = {}): Card => ({
  id: uid(),
  kind,
  name: '',
  type: '',
  image: null,
  stats: '',
  body: '',
  flavor: '',
  boxes: 0,
  boxLabel: '次數',
  copies: 1,
  ...KIND[kind],
  ...over,
});
export const initialDoc = (): CardDoc => ({
  cards: [
    makeCard('weapon', {
      id: 'c1',
      name: '夜鳴短劍',
      type: '武器・稀有・需要同調',
      icon: 'sword',
      stats: '傷害｜1d6+1 穿刺\n重量｜0.5 公斤\n價值｜320 金',
      body: '在黑暗中攻擊時，傷害再加 1d4。\n劍身會在 9 公尺內有不死生物時發出低鳴。',
      flavor: '它不是在警告你，它是在打招呼。',
      boxes: 0,
    }),
    makeCard('item', {
      id: 'c2',
      name: '治療藥水',
      type: '消耗品・普通',
      icon: 'chalice',
      color: '#a23a3a',
      stats: '恢復｜2d4+2 HP\n使用｜一個動作',
      body: '喝下或餵給 1.5 公尺內的人。昏迷的人也可以餵。',
      flavor: '味道像生鏽的草莓。',
      boxes: 3,
      boxLabel: '還有幾瓶',
      copies: 2,
    }),
    makeCard('spell', {
      id: 'c3',
      name: '燃燒之手',
      type: '一環・塑能',
      stats: '施法｜一個動作\n範圍｜4.5 公尺錐形\n持續｜立即',
      body: '範圍內的生物做敏捷豁免，失敗受到 3d6 火焰傷害，成功減半。沒有人拿著的易燃物會燒起來。',
      flavor: '',
      boxes: 4,
      boxLabel: '法術位',
    }),
    makeCard('monster', {
      id: 'c4',
      name: '霧裡的狼',
      type: '中型野獸・中立邪惡',
      stats: 'HP｜26（4d8+8）\n護甲｜13\n移動｜15 公尺\n咬｜+5，2d4+3',
      body: '群體戰術：同伴在目標旁邊時，攻擊檢定有優勢。\n霧行：在霧裡視為隱形。',
      flavor: '數一數影子，再數一數狼。',
      boxes: 4,
      boxLabel: '第幾隻',
    }),
    makeCard('clue', {
      id: 'c5',
      name: '沒有寄出的信',
      type: '線索・在閣樓的鐵盒裡',
      icon: 'feather',
      body: '信上的日期是十月九日，也就是哥哥失蹤的那天晚上。\n「如果有人用我的聲音敲門，不要開。」',
      flavor: '翻到背面，還有一個電話號碼。',
      stats: '',
    }),
  ],
  frame: 'ornate',
  plate: true,
  back: '渡鴉港',
  backIcon: 'raven',
  backColor: '#22304a',
});
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: CardDoc) => d.cards.map((c) => c.image?.id);
export function normalize(raw: unknown): CardDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const ids = new Set<string>();
  const cards = asArray(d.cards)
    .slice(0, MAX_CARDS)
    .map((v, i): Card => {
      const c = asRecord(v);
      const kind = asOneOf(c.kind, KINDS, 'item');
      let id = asText(c.id, '', 40);
      for (let n = i + 1; !id || ids.has(id); n++) id = `c${n}`;
      ids.add(id);
      return {
        id,
        kind,
        name: asText(c.name, '', 30),
        type: asText(c.type, '', 40),
        icon: asOneOf(c.icon, EMBLEM_IDS, KIND[kind].icon),
        image: asImageRef(c.image),
        stats: asText(c.stats, '', 300),
        body: asText(c.body, '', 800),
        flavor: asText(c.flavor, '', 120),
        boxes: asInt(c.boxes, 0, 0, 20),
        boxLabel: asText(c.boxLabel, '次數', 12),
        color: asHex(c.color, KIND[kind].color),
        copies: asInt(c.copies, 1, 1, 20),
      };
    });
  return {
    cards: cards.length ? cards : f.cards,
    frame: asOneOf(d.frame, FRAMES, f.frame),
    /* 2026-12-25 之前的存檔沒有這個欄位：照原本的樣子，不加插圖 */
    plate: typeof d.plate === 'boolean' ? d.plate : !cards.length,
    back: asText(d.back, f.back, 20),
    backIcon: asOneOf(d.backIcon, EMBLEM_IDS, f.backIcon),
    backColor: asHex(d.backColor, f.backColor),
  };
}
export const tool = createDocTool(
  withPolish<CardDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
