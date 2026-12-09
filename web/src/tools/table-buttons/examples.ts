/**
 * 範例（規格 F05）：本站自己寫的四張隨機表（天氣、路上的遭遇、NPC 的心情、受到驚嚇時的反應），
 * 各套一個範本、排成兩欄放在盤面中央。
 */
import { arrangeBoxes } from './board';
import type { IconId } from './icons';
import { type Doc, defaultStyle, initialDoc, type RollTable, uniqueId } from './model';
import { applyPreset, STYLE_PRESETS } from './presets';

interface ExampleTable {
  name: string;
  dice: string;
  sub: string;
  icon: IconId;
  preset: string;
  rows: [string, string][];
}

const EXAMPLES: ExampleTable[] = [
  {
    name: '今天的天氣',
    dice: '1D6',
    sub: '天氣',
    icon: 'cloud-sun',
    preset: 'plain',
    rows: [
      ['1', '晴朗無雲，視野很好。'],
      ['2', '薄雲，偶爾露出陽光。'],
      ['3', '起霧，十公尺外就看不清楚。'],
      ['4', '細雨綿綿，地面濕滑。'],
      ['5', '雷雨。遠方不時傳來雷聲。'],
      ['6', '天空泛著不自然的紅色，\n周圍安靜得異常。'],
    ],
  },
  {
    name: '路上的遭遇',
    dice: '2D6',
    sub: '移動時',
    icon: 'footprints',
    preset: 'parchment',
    rows: [
      ['2', '倒在路邊的傷者，行李被翻過。'],
      ['3-4', '迷路的孩子，正在找家人。'],
      ['5-6', '推著貨車的商人，願意便宜交易。'],
      ['7', '什麼也沒遇到，只有風聲。'],
      ['8-9', '巡邏的衛兵，要求查看身分。'],
      ['10-11', '樹叢裡傳來野獸的低吼。'],
      ['12', '自稱預言家的老人擋在路中間。'],
    ],
  },
  {
    name: 'NPC 的心情',
    dice: '1D10',
    sub: '對話前',
    icon: 'smile',
    preset: 'night',
    rows: [
      ['1-2', '不耐煩，回答很簡短。'],
      ['3-5', '普通，照常應對。'],
      ['6-7', '心情不錯，願意多聊幾句。'],
      ['8', '很緊張，一直看向門口。'],
      ['9', '剛哭過，眼睛還紅紅的。'],
      ['10', '異常興奮，說話很快。'],
    ],
  },
  {
    name: '受到驚嚇時的反應',
    dice: '1D100',
    sub: '驚嚇',
    icon: 'ghost',
    preset: 'blood',
    rows: [
      ['1-30', '忍不住尖叫出聲。'],
      ['31-50', '僵在原地，這一輪不能行動。'],
      ['51-70', '轉身拔腿就跑。'],
      ['71-85', '雙腿發軟，跌坐在地上。'],
      ['86-95', '歇斯底里地笑了起來。'],
      ['96-100', '冷靜得異常，讓同伴都害怕。'],
    ],
  },
];

export function exampleDoc(base: Doc = initialDoc()): Doc {
  const used = new Set<string>();
  const tables: RollTable[] = EXAMPLES.map((e) => {
    const preset = STYLE_PRESETS.find((p) => p.id === e.preset) ?? STYLE_PRESETS[0];
    const rowIds = new Set<string>();
    return {
      id: uniqueId(used),
      name: e.name,
      dice: e.dice,
      rows: e.rows.map(([range, text]) => ({ id: uniqueId(rowIds), range, text })),
      label: '',
      sub: e.sub,
      showDice: true,
      icon: e.icon,
      style: applyPreset(defaultStyle(), preset),
    };
  });
  const panelIds = new Set<string>();
  const panels = tables.map((t) => ({ id: uniqueId(panelIds), tableId: t.id, x: 0, y: 0 }));
  const placed = arrangeBoxes(
    panels.map((p, i) => ({ id: p.id, x: 0, y: 0, w: tables[i].style.w, h: tables[i].style.h })),
    2,
    1,
  );
  for (const p of panels) Object.assign(p, placed.get(p.id));
  return {
    ...base,
    tables,
    panels,
    board: { ...base.board, columns: 2, gap: 1 },
  };
}
