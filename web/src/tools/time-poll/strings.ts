import { dateLabel, encodeReply, type Form, type Mark, type Reply, type Score } from './rules';

export const S = {
  name: '約團時段',
  usage: [
    '在月曆上點可以開團的日子，寫好時段（下午、晚上…）。',
    '「給玩家填的連結」複製起來傳到群組。玩家打開就能勾，不用註冊。',
    '玩家填完會拿到一段文字，請他們貼回群組；你把那些訊息整段複製，貼到「收回覆」。可以一次貼好幾個人的。',
    '右邊顏色越深的格子，能來的人越多。主持人可以勾「少了他不開團」，他不行的時段會劃掉。',
    '沒有伺服器：填的內容只在那段文字裡，不會傳到別的地方。',
  ],
} as const;
export const MARK: Record<Mark, { label: string; sign: string }> = {
  2: { label: '可以', sign: '○' },
  1: { label: '也許', sign: '△' },
  0: { label: '不行', sign: '×' },
};
export const slotName = (n: string, i: number): string => n.trim() || `時段 ${i + 1}`;
export const slotLabel = (s: Score): string => `${dateLabel(s.date)} ${s.slot.name.trim()}`.trim();
const names = (list: readonly { name: string }[]) =>
  list.map((p) => p.name.trim() || '（沒有名字）').join('、');
export const scoreNote = (s: Score): string =>
  [
    s.can.length && `可以：${names(s.can)}`,
    s.maybe.length && `也許：${names(s.maybe)}`,
    s.no.length && `不行：${names(s.no)}`,
  ]
    .filter(Boolean)
    .join('；');
export const bestText = (title: string, list: readonly Score[], total: number): string =>
  list.length
    ? [
        `${title.trim() || S.name}：人最齊的時段（共 ${total} 人）`,
        ...list
          .slice(0, 5)
          .map(
            (s, i) =>
              `${i + 1}. ${slotLabel(s)}　${s.can.length} 人可以${s.maybe.length ? `、${s.maybe.length} 人也許` : ''}${
                s.no.length ? `（${names(s.no)}不行）` : ''
              }`,
          ),
      ].join('\n')
    : '還沒有人可以的時段。';
/** 玩家貼回去的文字：看得懂的摘要＋回覆碼 */
export function replyText(form: Form, r: Reply): string {
  const pick = (m: Mark) =>
    form.dates
      .map((d) => {
        const list = form.slots.filter((s) => r.marks[`${d}|${s.id}`] === m);
        return list.length
          ? `${dateLabel(d)}${form.slots.length > 1 ? list.map((s) => s.name).join('、') : ''}`
          : '';
      })
      .filter(Boolean)
      .join('、');
  return [
    `${r.name}的時間${form.title.trim() ? `（${form.title.trim()}）` : ''}`,
    `○ ${pick(2) || '沒有'}`,
    ...(pick(1) ? [`△ ${pick(1)}`] : []),
    ...(r.note ? [r.note] : []),
    encodeReply(r),
  ].join('\n');
}
