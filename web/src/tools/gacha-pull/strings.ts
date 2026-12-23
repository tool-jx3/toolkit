import type { GachaDoc, Look, Prize } from './model';
import { type NeedOdds, percent } from './rules';

export const LOOK_LABEL: Record<Look, string> = { gate: '鐵門', tunnel: '隧道', comet: '流星' };
export const S = {
  name: '抽取演出',
  usage: [
    '把道具、怪物、角色放進抽取池，分成四級，抽一張或十張，做成一張一張翻開的動畫。',
    '每一級多容易抽到在「機率」分頁調，加起來不必是 100；同一級裡面誰比較容易抽到，調那個獎項的「比重」。',
    '保底有兩道：例如「80 抽之內一定有傳說」與「10 抽之內一定有稀有以上」；填 0 就是沒有。',
    '「想抽到誰」會算出平均要幾抽、一半機會要幾抽，保底也算在裡面，不是抽樣。',
    '「換一次結果」換一組抽到的東西；要指定結果時，把不要的獎項比重先改成 0。',
    '玩家的 HTML 可以真的抽，也可以限制最多抽幾次；關掉重開就會重新算。',
  ],
  player: {
    one: '抽 1 次',
    ten: '抽 10 次',
    all: '全部翻開',
    left: '還能抽 {n} 次',
    total: '總共抽了 {n} 次',
    card: '第 {n} 張，還沒翻開',
    done: '這裡就是全部了。',
    empty: '機器是空的。',
    log: '抽到過的',
    times: '{x} × {n}',
    reset: '從頭再來',
  },
} as const;
export function pullLog(d: GachaDoc, got: readonly Prize[]): string {
  return [
    `${d.title.trim() || S.name}：抽 ${got.length} 次`,
    ...got.map((p, i) => {
      const note = p.note.trim();
      return `${i + 1}. 【${d.tiers[Number(p.tier)]!.name}】${p.name}${note ? `：${note}` : ''}`;
    }),
  ].join('\n');
}
export function needLine(name: string, o: NeedOdds | null): string {
  if (!o) return `「${name}」抽不到：機率或比重是 0。`;
  const mean = Math.round(o.mean * 10) / 10;
  const half = o.half === null ? '' : `，一半的機會在 ${o.half} 抽內`;
  const most = o.most === null ? '' : `，九成的機會在 ${o.most} 抽內`;
  return `要抽到「${name}」，平均 ${mean} 抽${half}${most}；10 抽內抽到的機率是 ${percent(o.curve[Math.min(10, o.curve.length - 1)]!)}。`;
}
