import { asArray, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';

export const TOOL_ID = 'secret-letter';
export const MAX_LETTERS = 12;
/** pick：桌上看得到每一封、挑自己的拆；code：只有一個輸入框，輸入誰的密碼就打開誰的 */
export const WAYS = ['pick', 'code'] as const;
export type Way = (typeof WAYS)[number];
export const PAPERS = ['cream', 'white', 'black', 'kraft'] as const;
export type Paper = (typeof PAPERS)[number];
export interface Letter {
  id: string;
  /** 信封上的名字 */
  name: string;
  code: string;
  text: string;
}
export interface LettersDoc {
  title: string;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
  way: Way;
  letters: Letter[];
  paper: Paper;
  wax: string;
  emblem: EmblemId;
  /** 信封右下角的字 */
  mark: string;
  /** 產生密碼用 */
  seed: number;
}
export const initialDoc = (): LettersDoc => ({
  title: '桌上的信',
  intro: '燭台旁整整齊齊排著幾封信，每一封都寫著名字。只能拆自己的那一封。',
  opening: 'letters',
  way: 'pick',
  letters: [
    {
      id: 'l1',
      name: '林美惠',
      code: 'K7RM',
      text: '你昨晚聽見的腳步聲，是你自己的。\n\n在別人發現之前，把樓梯上的泥腳印擦乾淨。',
    },
    {
      id: 'l2',
      name: '陳志明',
      code: 'W3XP',
      text: '你認得牆上那張照片裡的孩子。\n\n那是你四十年前失蹤的弟弟，他一點也沒有長大。不要讓別人看到你的表情。',
    },
    {
      id: 'l3',
      name: '山本醫師',
      code: 'H9TD',
      text: '死亡證明是你簽的，但棺材裡沒有人。\n\n如果有人提議開棺，請想辦法阻止。',
    },
  ],
  paper: 'cream',
  wax: '#9c2b2b',
  emblem: 'moth',
  mark: '限本人拆閱',
  seed: 1,
});
export function normalize(raw: unknown): LettersDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const list = Array.isArray(d.letters)
    ? asArray(d.letters)
        .slice(0, MAX_LETTERS)
        .map((v, i) => {
          const l = asRecord(v);
          return {
            id: asText(l.id, '', 40) || `l${i + 1}`,
            name: asText(l.name, '', 24),
            code: asText(l.code, '', 24),
            text: asText(l.text, '', 2000),
          };
        })
    : f.letters;
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    opening: asOneOf(d.opening, OPENING_PICKS, f.opening),
    way: asOneOf(d.way, WAYS, f.way),
    letters: list.length ? list : f.letters,
    paper: asOneOf(d.paper, PAPERS, f.paper),
    wax: asHex(d.wax, f.wax),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    mark: asText(d.mark, f.mark, 20),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<LettersDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
