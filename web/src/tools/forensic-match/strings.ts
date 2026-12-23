import type { ForensicDoc } from './model';

export const KIND_LABEL: Record<ForensicDoc['kind'], string> = {
  print: '指紋',
  dna: 'DNA 條帶',
  bullet: '彈頭紋路',
};
export const LEVEL_LABEL: Record<ForensicDoc['level'], string> = {
  easy: '簡單',
  normal: '普通',
  hard: '困難',
};
export const LEVEL_HINT: Record<ForensicDoc['kind'], string> = {
  print: '簡單：每個人的紋型不同；困難：全部是同一種紋型。',
  dna: '越難，其他人的條帶和犯人越像。',
  bullet: '越難，其他人的紋路和犯人越像。',
};
export const EVIDENCE_LABEL: Record<ForensicDoc['kind'], string> = {
  print: '現場採到的指紋',
  dna: '現場檢體',
  bullet: '現場的彈頭',
};
export const S = {
  name: '鑑識比對',
  usage: [
    '選要比對的東西，填嫌疑人的名字，選誰是犯人。',
    '現場的證據一定和犯人的樣本來自同一份；殘缺、髒污、歪斜調高就更難認。',
    '也可以選「都不是」：現場的證據不屬於任何一位嫌疑人。',
    '「換一組樣本」會重新產生每個人的樣本。',
    '匯出 ZIP 有給玩家的圖和主持人的解答。',
    '全部是電腦畫的，不是真人的資料，也不能用來做真的鑑定。',
  ],
} as const;
