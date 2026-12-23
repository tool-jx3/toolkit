import { type CcfoliaCharacterData, serializeCharacterClipboard } from '@/ccfolia/characterData';
import { type Cut, type FrameId, type GemDoc, type Scene, stageLevels } from './model';

export const CUT_LABEL: Record<Cut, string> = {
  egg: '蛋形',
  round: '圓形',
  heart: '愛心',
  star: '星形',
  drop: '水滴',
  diamond: '鑽石',
  hex: '六角',
};
export const FRAME_LABEL: Record<FrameId, string> = {
  ring: '素框',
  wings: '羽翼',
  crown: '王冠',
  claw: '爪托',
  ribbon: '蝴蝶結',
  vine: '捲草',
};
export const BACK_LABEL: Record<GemDoc['back'], string> = {
  none: '透明',
  velvet: '絨布',
  dark: '黑',
};
export const SCENE_LABEL: Record<Scene, string> = {
  rays: '光芒',
  sky: '星空',
  charms: '象徵花紋',
  lace: '蕾絲',
  plain: '素色',
};
export const gaugeName = (d: GemDoc): string => d.gauge.trim() || '混濁';
/** 差分的名字：混濁0、混濁20…（在 CCFOLIA 打「@混濁20」切換） */
export const faceLabel = (d: GemDoc, level: number): string => `${gaugeName(d)}${level}`;
export function ccfoliaGem(d: GemDoc): string {
  const data: CcfoliaCharacterData = {
    name: d.name.trim() || S.name,
    memo: `「:${gaugeName(d)}+10」增加，「:${gaugeName(d)}-10」減少。\n差分：${stageLevels(d.stages)
      .map((v) => `@${faceLabel(d, v)}`)
      .join(' ')}`,
    status: [{ label: gaugeName(d), value: d.taint, max: 100 }],
  };
  return serializeCharacterClipboard(data);
}
export const S = {
  name: '變身寶石',
  usage: [
    '在「寶石」選形狀、顏色和象徵，在「外框」選金屬與裝飾。',
    '不知道選什麼就按「隨機抽一顆」；不喜歡可以復原。「頭像」是 1:1 的圖，裁成圓形也看得清楚。',
    '在「混濁」拉滑桿，看寶石慢慢染黑；過了七成會開始裂。',
    '「分成幾階」決定差分有幾張。匯出分頁的 ZIP 會把每一階各存成一張。',
    '「複製成棋子」後到 CCFOLIA 房間按 Ctrl＋V，會有一個帶狀態條的棋子；再把每一階的圖加進差分，名稱照檔名打。',
    '數值不一定要叫混濁，可以改成侵蝕、理智、魔力等等。',
  ],
} as const;
