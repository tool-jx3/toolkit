/** 範例日誌（自己寫的；用固定的亂數，每次一樣） */
import { successLevel } from '@/core/coc';
import { createRandom } from '@/core/vector/kit';
import { OUTCOME_LABEL } from './strings';

const CAST: [name: string, skills: [string, number][]][] = [
  [
    '林曉雨',
    [
      ['偵查', 65],
      ['圖書館使用', 70],
      ['心理學', 45],
      ['理智', 58],
    ],
  ],
  [
    '陳志明',
    [
      ['鬥毆', 60],
      ['閃避', 42],
      ['駕駛汽車', 50],
      ['理智', 50],
    ],
  ],
  [
    '艾莉絲',
    [
      ['說服', 55],
      ['聆聽', 50],
      ['急救', 40],
      ['理智', 63],
    ],
  ],
  [
    '阿部',
    [
      ['機械維修', 55],
      ['潛行', 35],
      ['偵查', 30],
      ['理智', 44],
    ],
  ],
  [
    'KP',
    [
      ['聆聽', 40],
      ['鬥毆', 45],
    ],
  ],
];
export function sampleText(): string {
  const r = createRandom('log-stats-9');
  const out: string[] = [];
  for (let i = 0; i < 74; i++) {
    const [name, skills] = CAST[i % 9 === 8 ? 4 : r.int(0, 3)]!;
    const [skill, target] = skills[r.int(0, skills.length - 1)]!;
    const v = r.int(1, 100);
    const level = successLevel(v, target);
    const word = OUTCOME_LABEL[level === 'regular' ? 'success' : level].replace('／特殊', '');
    out.push(
      `[主要] ${name}：CC<=${target} 【${skill}】 (1D100<=${target}) 獎勵、懲罰骰[0] ＞ ${v} ＞ ${v} ＞ ${word}`,
    );
    if (skill === '鬥毆' && level !== 'failure' && level !== 'fumble')
      out.push(`[主要] ${name}：1D3+1 傷害 (1D3+1) ＞ ${r.int(1, 3)}[1]+1 ＞ ${r.int(2, 4)}`);
  }
  return out.join('\n');
}
