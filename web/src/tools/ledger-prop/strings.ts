import type { Kind } from './model';

export const KIND_LABEL: Record<Kind, string> = {
  library: '借書卡',
  hotel: '旅館住客登記',
  visitor: '訪客登記',
  punch: '出勤卡（打卡單）',
  passenger: '船客名單',
};
export const S = {
  name: '登記簿與借書卡',
  usage: [
    '選一種就會換上整份範例，再把字改成你的；換種類之前想留著，先用右上角的「專案」存起來。',
    '一行一筆，格子之間用「｜」分開（也可以用鍵盤的 |）；空著的格子就是沒有填。',
    '行首加「-」整行劃掉，加「*」用筆圈起來；格子開頭加「!」是紅字。',
    '手寫的每一行筆跡、墨色都有一點不一樣；同一個名字會是同一種筆跡，可以拿來當線索。',
    '下面沒寫到的格線會留空，列數多了紙會自動變長。',
  ],
} as const;

export interface Row {
  cells: { text: string; red: boolean }[];
  struck: boolean;
  ringed: boolean;
}
const split = (l: string): string[] => l.split(/[｜|]/).map((c) => c.trim());
export const parseColumns = (t: string): string[] => split(t).slice(0, 8);
export function parseRows(t: string, columns: number, max: number): Row[] {
  const lines = t.replace(/\s+$/, '').split('\n').slice(0, max);
  return (lines.length === 1 && !lines[0]!.trim() ? [] : lines).map((raw) => {
    const l = raw.trimStart();
    const mark = /^[-－*＊]/.exec(l)?.[0] ?? '';
    const cells = split(l.slice(mark.length));
    return {
      struck: '-－'.includes(mark) && !!mark,
      ringed: '*＊'.includes(mark) && !!mark,
      cells: Array.from({ length: columns }, (_, i) => {
        const c = cells[i] ?? '';
        return { text: c.replace(/^[!！]\s*/, ''), red: /^[!！]/.test(c) };
      }),
    };
  });
}
