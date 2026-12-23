import { type CcfoliaCharacterData, serializeCharacterClipboard } from '@/ccfolia/characterData';
import { type Era, FIELDS, type FieldId, type Npc } from './model';

export const ERA_LABEL: Record<Era, string> = {
  modern: '現代',
  twenties: '1920 年代',
  fantasy: '中世紀奇幻',
  scifi: '科幻',
};
export const FIELD_LABEL: Record<FieldId, string> = {
  name: '名字',
  age: '性別與年紀',
  job: '做什麼的',
  look: '長相',
  voice: '口氣',
  habit: '習慣',
  want: '想要',
  secret: '瞞著',
  item: '身上帶著',
  line: '第一句話',
};
export const S = {
  name: 'NPC 速寫',
  usage: [
    '玩家突然跑去跟路人說話時，按「再抽一個」就有一個人可以演。',
    '喜歡的那一項按鎖頭留著，再抽時只換其他的；每一項都可以單獨重抽，也可以直接改字。',
    '「留下來」會收進清單，之後點名字就叫得回來；清單可以整份複製到劇本筆記。',
    '卡片可以關掉「想要」和「瞞著」，變成給玩家看的版本。',
    '「複製成 CCFOLIA 棋子」後，到房間裡按 Ctrl＋V 就會出現一個棋子，內容寫在備註裡。',
  ],
} as const;
const SECRET: readonly FieldId[] = ['want', 'secret'];
export const shownFields = (secrets: boolean): FieldId[] =>
  FIELDS.filter((f) => secrets || !SECRET.includes(f));
export const npcText = (n: Npc, secrets = true): string =>
  [
    `${n.name}（${n.age}）${n.job}`,
    ...shownFields(secrets)
      .filter((f) => !['name', 'age', 'job'].includes(f) && n[f].trim())
      .map((f) => `${FIELD_LABEL[f]}：${n[f]}`),
  ].join('\n');
export function ccfoliaNpc(n: Npc, secrets = true): string {
  const data: CcfoliaCharacterData = { name: n.name.trim() || 'NPC', memo: npcText(n, secrets) };
  return serializeCharacterClipboard(data);
}
