/** 範例（規格 F05；四種各一個，情境、文字與圖都是本站自己寫的） */
import { blankDoc, type Doc } from './model';

export type SampleId = 'library' | 'sewer' | 'crest' | 'safe';
export const SAMPLE_IDS: readonly SampleId[] = ['library', 'sewer', 'crest', 'safe'];

/** 燒剩的紋章：盾牌裡一把鑰匙（# 塗、. 空；一行一行推就解得開） */
const CREST = [
  '###############',
  '###############',
  '##...#####...##',
  '##..##...##..##',
  '##..##...##..##',
  '##..##...##..##',
  '##...#####...##',
  '##.....##....##',
  '##.....##....##',
  '##.....####..##',
  '.##....##...##.',
  '.###...####.##.',
  '..####.##.###..',
  '....#######....',
  '......###......',
];

const look = (theme: Doc['look']['theme'], more: Partial<Doc['look']> = {}): Doc['look'] => ({
  ...blankDoc().look,
  theme,
  ...more,
});

const base = blankDoc();

export const SAMPLES: Readonly<Record<SampleId, Doc>> = {
  library: {
    ...base,
    kind: 'words',
    seed: 1207,
    title: '舊借書證背面的字',
    note: '借書證夾在 1924 年的館藏目錄裡，背面密密麻麻寫滿了字。',
    ending: '第三排書架往旁邊滑開，後面是一扇沒有門把的鐵門。',
    words: {
      ...base.words,
      list: '圖書館：每週一休館的地方\n借書證：封面蓋了紅色的章\n煤油燈：停電時點的\n懷錶：停在三點十七分\n舊照片：五個人，少了一個\n管理員：從來不說自己的名字\n地下室：地圖上沒有畫\n日記本：最後一頁被撕掉\n銀鑰匙：插在書背裡\n鐘樓：半夜會多敲一下\n墨水瓶：墨水還沒有乾\n雨傘：放在門口，是溼的',
      message: '第三排書架後面有門',
    },
    look: look('ivory', { texture: 'fine', wear: 30, wearSeed: 11 }),
  },
  sewer: {
    ...base,
    kind: 'maze',
    seed: 312,
    title: '下水道配管圖',
    note: '水利局封存的圖，有人用鉛筆在管線上寫了字。走對的路，字才連得起來。',
    ending: '水聲越來越大，頭頂的格柵透進鐘樓的燈光。',
    maze: {
      ...base.maze,
      cols: 18,
      rows: 18,
      level: 2,
      message: '沿著水聲走到鐘樓下',
      startLabel: '人孔',
      goalLabel: '鐘樓',
    },
    look: look('blueprint', { texture: 'grid' }),
  },
  crest: {
    ...base,
    kind: 'nonogram',
    title: '燒剩的紋章',
    note: '信封上的蠟封燒掉了一半，只剩邊上的數字看得清楚。',
    ending: '是守墓人家族的鑰匙紋章。',
    nonogram: {
      ...base.nonogram,
      cols: 15,
      rows: 15,
      bits: CREST.join('').replace(/\./g, '0').replace(/#/g, '1'),
    },
    look: look('parchment', { texture: 'parchment', wear: 45, wearSeed: 4 }),
  },
  safe: {
    ...base,
    kind: 'sudoku',
    seed: 86,
    title: '保險箱旁的報紙',
    note: '館長把沒做完的數獨留在保險箱旁邊，四個格子用紅筆圈了起來。',
    ending: '轉到第四個數字，保險箱喀的一聲開了。',
    sudoku: { ...base.sudoku, level: 2, code: '1924' },
    look: look('white', { texture: 'noise' }),
  },
};

export const sampleDoc = (id: SampleId): Doc => structuredClone(SAMPLES[id]);
