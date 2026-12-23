import { type ClashDoc, SIDES } from './model';
import { type Clash, type ClashOdds, type Op, percent, type Side } from './rules';

export const OP_LABEL: Record<Op, string> = { '+': '加', '-': '減', '×': '乘' };
export const SIDE_LABEL: Record<Side, string> = { a: '左邊', b: '右邊' };
export const S = {
  name: '硬幣拼點',
  usage: [
    '兩邊把硬幣全部丟出，威力是「基礎威力＋硬幣威力 × 正面的枚數」；大的贏，輸的碎一枚硬幣，平手重丟，直到有一邊沒有硬幣。',
    '理智決定正面的機率：0 是 50%，每 1 點多 1%，最高 95%、最低 5%。',
    '「加成」只在拼點時算，例如等級差；「減」的硬幣是正面越多越弱，「乘」是每一枚正面乘一次。',
    '勝率是算出來的，不是抽樣；拼完剩幾枚、平均幾回合、贏的人打出多少傷害也都有。',
    '「動畫」是照同樣的機率丟一次：按「再丟一次」換一次，或指定要哪邊贏。',
    '技能可以從技能卡產生器帶過來：在那邊做好卡，這裡選技能就填好了（同一個瀏覽器）。',
  ],
} as const;
const nameOf = (d: ClashDoc, s: Side) => d[s].name.trim() || SIDE_LABEL[s];
/** 一回合一行，貼進聊天 */
export function clashLog(d: ClashDoc, c: Clash): string {
  const [a, b] = [nameOf(d, 'a'), nameOf(d, 'b')];
  const face = (l: boolean[]) => l.map((x) => (x ? '●' : '○')).join('');
  const out = SIDES.map((s) => {
    const f = d[s];
    return `${nameOf(d, s)}：${f.skill.trim() ? `「${f.skill.trim()}」` : ''}${f.base}${f.op}${f.coin}，${f.coins} 枚硬幣`;
  });
  c.rounds.forEach((r, i) => {
    out.push(
      `第 ${i + 1} 回合　${a} ${face(r.a.coins)} ${r.a.power}　對　${b} ${face(r.b.coins)} ${r.b.power}　→　${
        r.winner === 'tie' ? '平手' : `${r.winner === 'a' ? b : a}碎一枚`
      }`,
    );
  });
  if (!c.winner) out.push('分不出勝負。');
  else {
    out.push(`${nameOf(d, c.winner)}獲勝，剩 ${c.left[c.winner]} 枚硬幣。`);
    if (d.attack) out.push(`攻擊：${c.hits.join('、')}（共 ${c.hits.reduce((x, y) => x + y, 0)}）`);
  }
  return out.join('\n');
}
export function oddsLine(d: ClashDoc, o: ClashOdds): string {
  const base = `${nameOf(d, 'a')} ${percent(o.a)}，${nameOf(d, 'b')} ${percent(o.b)}`;
  return o.stuck > 1e-9 ? `${base}，分不出勝負 ${percent(o.stuck)}。` : `${base}。`;
}
