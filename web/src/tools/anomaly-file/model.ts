import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { asArray, asBool, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';
import { asImageRef } from '@/ui/DocImage';
import { tidyCode } from './rules';

export const TOOL_ID = 'anomaly-file';
export const assets = createAssetStore(TOOL_ID);
export const MAX_STAGES = 5;
export const MAX_SECTIONS = 14;
export const LOOKS = ['archive', 'terminal', 'lab'] as const;
export type Look = (typeof LOOKS)[number];
export const TIERS = ['1', '2', '3', '4', '5'] as const;
export type Tier = (typeof TIERS)[number];
/** 解開一階的授權碼；第 0 階（一開始就看得到）不在裡面 */
export interface Stage {
  id: string;
  code: string;
  /** 提醒主持人：玩家怎麼拿到 */
  note: string;
}
export interface Part {
  id: string;
  title: string;
  text: string;
  /** 第幾階看得到；0 是一開始 */
  stage: number;
}
export interface FileDoc {
  org: string;
  code: string;
  name: string;
  nameStage: number;
  tier: Tier;
  /** 自己寫的等級名稱；空的用預設的 */
  tierText: string;
  facts: string;
  factsStage: number;
  image: AssetImageRef | null;
  emblem: EmblemId;
  imageStage: number;
  parts: Part[];
  stages: Stage[];
  /** 還沒解開的段落看得到標題 */
  titles: boolean;
  look: Look;
  stamp: string;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newPart = (): Part => ({ id: uid(), title: '新的段落', text: '', stage: 0 });
export const newStage = (): Stage => ({ id: uid(), code: '', note: '' });
export const initialDoc = (): FileDoc => ({
  org: '灰河市 特異現象收容局',
  code: 'G-03-117',
  name: '晚歸的燈',
  nameStage: 1,
  tier: '3',
  tierText: '',
  facts:
    '發現地點：舊港區第七棧橋\n形態：提著煤油燈的人形，臉的位置是空的\n活動時間：日落後到第一班渡輪\n傷害類型：精神\n應對人數：至少 ||三|| 人',
  factsStage: 0,
  image: null,
  emblem: 'candle',
  imageStage: 1,
  parts: [
    {
      id: 'p1',
      title: '外觀紀錄',
      text: '它站在棧橋的盡頭，燈一直亮著，但是燈油的存量從來沒有減少。走近的人都說聞到剛煮好的飯菜香。',
      stage: 0,
    },
    {
      id: 'p2',
      title: '處置方式一',
      text: '進入收容室之前先說「我回來了」。沒有說的人，會在離開後的三小時內忘記自己住在哪裡。',
      stage: 1,
    },
    {
      id: 'p3',
      title: '觀察紀錄 #1',
      text: '職員 ||陳某|| 對它說了自己的地址。隔天早上，那間公寓的門口多了一雙濕的鞋子。',
      stage: 1,
    },
    {
      id: 'p4',
      title: '處置方式二',
      text: '燈光變成藍色時，所有人停止交談。這時候它在聽有沒有人提到「家」。',
      stage: 2,
    },
    {
      id: 'p5',
      title: '失控時的樣子',
      text: '燈熄滅之後，它會走向最近一個說過謊的人，並且用那個人家人的聲音敲門。不要開門。',
      stage: 2,
    },
    {
      id: 'p6',
      title: '壓制方法',
      text: '把它的燈重新點亮，並且告訴它渡輪已經停駛。它會坐下來等，直到下一個天亮。',
      stage: 3,
    },
  ],
  stages: [
    { id: 's1', code: '0717', note: '問到第一個失蹤者的門牌號碼' },
    { id: 's2', code: 'FERRY', note: '在值班室的日誌裡找到渡輪的名字' },
    { id: 's3', code: '回家', note: '玩家說出它在等什麼' },
  ],
  titles: true,
  look: 'archive',
  stamp: '機密',
  intro: '你的權限只能閱讀一部分。取得授權碼之後，再回來輸入。',
  opening: 'archive',
});
export function normalize(raw: unknown): FileDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const idOf = (v: unknown) => {
    let id = asText(v, '', 40);
    if (!id || seen.has(id)) id = uid();
    seen.add(id);
    return id;
  };
  const stages = Array.isArray(d.stages)
    ? asArray(d.stages)
        .slice(0, MAX_STAGES)
        .map((v): Stage => {
          const s = asRecord(v);
          return { id: idOf(s.id), code: asText(s.code, '', 24), note: asText(s.note, '', 80) };
        })
    : f.stages;
  const parts = Array.isArray(d.parts)
    ? asArray(d.parts)
        .slice(0, MAX_SECTIONS)
        .map((v): Part => {
          const p = asRecord(v);
          return {
            id: idOf(p.id),
            title: asText(p.title, '', 24),
            text: asText(p.text, '', 800),
            stage: asInt(p.stage, 0, 0, MAX_STAGES),
          };
        })
    : f.parts;
  return {
    org: asText(d.org, f.org, 40),
    code: asText(d.code, f.code, 20),
    name: asText(d.name, f.name, 24),
    nameStage: asInt(d.nameStage, f.nameStage, 0, MAX_STAGES),
    tier: asOneOf(d.tier, TIERS, f.tier),
    tierText: asText(d.tierText, f.tierText, 10),
    facts: asText(d.facts, f.facts, 800),
    factsStage: asInt(d.factsStage, f.factsStage, 0, MAX_STAGES),
    image: asImageRef(d.image),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    imageStage: asInt(d.imageStage, f.imageStage, 0, MAX_STAGES),
    parts,
    stages,
    titles: asBool(d.titles, f.titles),
    look: asOneOf(d.look, LOOKS, f.look),
    stamp: asText(d.stamp, f.stamp, 6),
    intro: asText(d.intro, f.intro, 300),
    opening: asOneOf(d.opening, OPENING_PICKS, f.opening),
  };
}
export const tool = createDocTool<FileDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const imageIds = (d: FileDoc) => [d.image?.id];
/** 階段被刪掉時，原本更後面的內容歸到最後一階 */
export const stageOf = (d: FileDoc, stage: number): number => Math.min(stage, d.stages.length);
/** 授權碼的問題：空的、兩階一樣 */
export function codeProblem(d: FileDoc, i: number): string | null {
  const code = tidyCode(d.stages[i]?.code ?? '');
  if (!code) return '還沒寫授權碼，玩家解不開這一階。';
  const same = d.stages.findIndex((s, k) => k !== i && tidyCode(s.code) === code);
  return same >= 0 ? `和第 ${same + 1} 階一樣，玩家會一次解開兩階。` : null;
}
