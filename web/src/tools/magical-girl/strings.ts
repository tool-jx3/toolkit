import { type CcfoliaCharacterData, serializeCharacterClipboard } from '@/ccfolia/characterData';
import { charmName } from '@/core/vector/charms';
import { WEAPON_LABEL } from '@/core/vector/heroine';
import { FIELDS, type FieldId, type Girl, type GirlDoc, type Tone } from './model';

export const TONE_LABEL: Record<Tone, string> = { bright: '閃亮', daily: '日常', dark: '黑暗' };
export const FIELD_LABEL: Record<FieldId, string> = {
  name: '本名',
  title: '稱號',
  trait: '個性',
  magic: '魔法',
  item: '變身道具',
  call: '變身台詞',
  move: '必殺技',
  wish: '願望',
  price: '代價',
};
export const S = {
  name: '魔法少女設定',
  usage: [
    '先選調性：閃亮是給小朋友看的那種，日常好笑一點，黑暗的願望都有代價。',
    '在「隊伍」按「抽一整隊」，每個人的顏色、象徵和武器都不一樣，還會附上彼此的關係。',
    '在「這一位」換人看、單獨重抽。喜歡的欄位按鎖頭留著，再抽時只換其他的；文字都可以自己改。',
    '給玩家看的版本，在「匯出」把「寫出願望和代價」關掉。',
    '「複製成棋子」後，到 CCFOLIA 房間按 Ctrl＋V 就會出現棋子，設定寫在備註裡。',
  ],
} as const;
const SECRET: readonly FieldId[] = ['wish', 'price'];
export const shownFields = (secrets: boolean): FieldId[] =>
  FIELDS.filter((f) => secrets || !SECRET.includes(f));
export const girlText = (g: Girl, secrets = true): string =>
  [
    `${g.title}（${g.name}）`,
    `象徵：${charmName(g.charm)}　武器：${WEAPON_LABEL[g.weapon]}`,
    ...shownFields(secrets)
      .filter((f) => f !== 'name' && f !== 'title' && g[f].trim())
      .map((f) => `${FIELD_LABEL[f]}：${g[f]}`),
  ].join('\n');
/** 第 i 條關係是誰對誰 */
export const bondPair = (d: Pick<GirlDoc, 'team'>, i: number): readonly [Girl, Girl] => [
  d.team[i]!,
  d.team[(i + 1) % d.team.length]!,
];
export const teamText = (d: GirlDoc): string =>
  [
    ...d.team.map((g) => girlText(g, d.secrets)),
    ...(d.bonds.length
      ? [
          d.bonds
            .map((b, i) => {
              const [p, q] = bondPair(d, i);
              return `${p.name} → ${q.name}：${b}`;
            })
            .join('\n'),
        ]
      : []),
  ].join('\n\n');
export function ccfoliaGirl(g: Girl, secrets = true): string {
  const data: CcfoliaCharacterData = {
    name: g.title.trim() || g.name.trim() || '魔法少女',
    memo: girlText(g, secrets),
    color: g.main,
    commands: [g.call, g.move]
      .filter((v) => v.trim())
      .map((v) => `「${v}」`)
      .join('\n'),
  };
  return serializeCharacterClipboard(data);
}
