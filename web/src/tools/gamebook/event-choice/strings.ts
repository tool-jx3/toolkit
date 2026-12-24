import { BACK, type EventDoc, type Hint, type Look, nextOf } from './model';
import {
  bonusOf,
  type Check,
  type CheckKind,
  chanceBand,
  checkOdds,
  parsePeople,
  percent,
} from './rules';

export const LOOK_LABEL: Record<Look, string> = {
  ember: '餘燼',
  clinic: '診療室',
  story: '故事書',
};
export const CHECK_LABEL: Record<CheckKind, string> = {
  none: '不用檢定',
  coin: '丟硬幣',
  dice: '擲骰',
  percent: '百分比',
};
export const HINT_LABEL: Record<Hint, string> = { word: '高、低', number: '幾 %', none: '不寫' };
export const BANDS = ['很高', '高', '普通', '低', '很低'] as const;
export const S = {
  name: '抉擇事件',
  usage: [
    '一個場面有一張圖、一段文字和最多 5 個選項；選項可以直接發生，也可以先做一次檢定，成功和失敗各有各的結果。',
    '檢定有三種：丟硬幣（基礎＋正面的枚數 × 硬幣威力）、擲骰（像 2d6＋2）、百分比（擲 1～100，在數字以下就成功）。',
    '結果後面可以接到另一個場面、回到選項重選，或直接結束，所以能做成好幾段的事件。',
    '「誰去做」一行寫一個人，像「阿光：力氣 3、觀察 1」；選項填了「力氣」，派阿光去就加 3。',
    '玩家看到的圖可以把成功率寫成「高、低」、數字，或不寫；主持人的圖有全部的結果與每個人的成功率。',
    '玩家的 HTML 可以真的選、真的丟；結果寫在原始碼裡，請玩家不要偷看。',
    '想寫長一點時，在「事件」分頁按「接著寫成遊戲書」，場面和結果會變成一段一段的書。',
  ],
  player: {
    start: '開始',
    who: '誰去做？',
    chance: '成功率 {x}',
    back: '再想一下',
    heads: '正面',
    tails: '反面',
    sum: '{t}（要 {n} 以上）',
    under: '{t}（要 {n} 以下）',
    ok: '成功',
    bad: '失敗',
    next: '繼續',
    retry: '重新選擇',
    end: '事件結束',
    again: '從頭再來',
  },
} as const;
/** 檢定寫成一行 */
export function checkText(c: Check): string {
  if (c.kind === 'none') return CHECK_LABEL.none;
  if (c.kind === 'coin') return `${c.base}＋${c.coin} × ${c.coins} 枚硬幣，要 ${c.target} 以上`;
  if (c.kind === 'dice')
    return `${c.n}d${c.sides}${c.mod ? (c.mod > 0 ? `＋${c.mod}` : `−${-c.mod}`) : ''}，要 ${c.target} 以上`;
  return `d100 在 ${c.target} 以下`;
}
export const hintText = (p: number, hint: Hint): string =>
  hint === 'word' ? BANDS[chanceBand(p)]! : hint === 'number' ? percent(p) : '';
export function toText(d: EventDoc, to: string): string {
  const at = nextOf(d, to);
  if (!at) return '結束';
  if (at === BACK) return '回到選項';
  const i = d.scenes.findIndex((s) => s.id === at);
  return `到「${d.scenes[i]!.name.trim() || `場面 ${i + 1}`}」`;
}
/** 每個人的成功率：「阿光 72%、小夜 50%」 */
export function whoOdds(d: EventDoc, check: Check, skill: string): string {
  const people = parsePeople(d.people);
  if (!people.length || !skill.trim()) return percent(checkOdds(check));
  return people.map((p) => `${p.name} ${percent(checkOdds(check, bonusOf(p, skill)))}`).join('、');
}
/** 主持人的文字稿 */
export function hostText(d: EventDoc): string {
  const out = [d.title.trim() || S.name];
  if (d.intro.trim()) out.push(d.intro.trim());
  d.scenes.forEach((s, i) => {
    out.push('', `■ ${s.name.trim() || `場面 ${i + 1}`}`, s.text.trim());
    s.choices.forEach((c, k) => {
      const skill = c.skill.trim();
      out.push(
        `${k + 1}. ${c.text.trim()}${c.check.kind === 'none' ? '' : `【${skill ? `${skill}　` : ''}${checkText(c.check)}；${whoOdds(d, c.check, skill)}】`}`,
      );
      out.push(
        `　${c.check.kind === 'none' ? '' : '成功：'}${c.okText.trim() || '（沒寫）'}（${toText(d, c.okTo)}）`,
      );
      if (c.check.kind !== 'none')
        out.push(`　失敗：${c.badText.trim() || '（沒寫）'}（${toText(d, c.badTo)}）`);
    });
  });
  return out.join('\n');
}
