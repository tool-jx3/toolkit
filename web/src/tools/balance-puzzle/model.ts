import { asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';
import { FAKES, type Fake, MAX_COINS, MIN_COINS } from './rules';

export const TOOL_ID = 'balance-puzzle';
export const THINGS = ['coin', 'gem', 'egg', 'vial'] as const;
export type Thing = (typeof THINGS)[number];
/** random：每次開始隨機一枚；worst：每次都給最不利的結果，不能靠運氣 */
export const MODES = ['random', 'worst'] as const;
export type Mode = (typeof MODES)[number];
export interface BalanceDoc {
  title: string;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
  win: string;
  lose: string;
  thing: Thing;
  count: number;
  fake: Fake;
  mode: Mode;
  /** 比最少的次數多給幾次 */
  spare: number;
}
export const initialDoc = (): BalanceDoc => ({
  title: '守門人的天平',
  intro:
    '桌上有九枚一模一樣的金幣，其中一枚是假的，比真的重一點點。\n「只能秤兩次。」守門人說，「把假的給我，門就為你打開。」',
  opening: 'scales',
  win: '守門人咬了一口金幣，滿意地點點頭，側身讓開。',
  lose: '「這一枚是真的。」守門人搖搖頭，把天平收進斗篷裡。',
  thing: 'coin',
  count: 9,
  fake: 'heavy',
  mode: 'worst',
  spare: 0,
});
export function normalize(raw: unknown): BalanceDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    opening: asOneOf(d.opening, OPENING_PICKS, f.opening),
    win: asText(d.win, f.win, 300),
    lose: asText(d.lose, f.lose, 300),
    thing: asOneOf(d.thing, THINGS, f.thing),
    count: asInt(d.count, f.count, MIN_COINS, MAX_COINS),
    fake: asOneOf(d.fake, FAKES, f.fake),
    mode: asOneOf(d.mode, MODES, f.mode),
    spare: asInt(d.spare, f.spare, 0, 5),
  };
}
export const tool = createDocTool<BalanceDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
