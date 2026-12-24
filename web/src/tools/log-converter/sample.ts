/** 還沒選日誌時給人看的範例：一段自己寫的 CCFOLIA 日誌（舊的匯出格式），選好之後直接轉換 */
import { convert, loadFiles } from './actions';
import { useSession } from './store';

const COLOR: Record<string, string> = {
  KP: '#888888',
  林曉雨: '#c2185b',
  陳志明: '#1565c0',
  艾莉絲: '#2e7d32',
};
const LINES: readonly [tab: string, who: string, text: string][] = [
  ['main', 'KP', '晚上九點十五分，三個人從後門走進廢棄的診所。'],
  ['main', 'KP', '候診室積滿灰塵，掛號櫃檯上的登記簿卻是新的。'],
  ['main', '林曉雨', '「有人比我們早到。」我翻開登記簿，看最後一筆寫了什麼。'],
  ['main', '林曉雨', 'CC&lt;=65 【偵查】 (1D100&lt;=65) 獎勵、懲罰骰[0] ＞ 23 ＞ 23 ＞ 困難成功'],
  ['main', 'KP', '最後一筆寫著「沈曉雯」，日期是她失蹤的那一天。墨水還沒有全乾。'],
  ['main', '陳志明', '「那是昨天的事。」我壓低聲音，把手電筒往樓梯上照。'],
  ['other', '艾莉絲', '等一下，墨水沒乾代表她剛剛還在？'],
  ['other', '林曉雨', '我不想知道答案。'],
  ['main', '艾莉絲', '「上面有聲音。」我按住兩個人的肩膀，仔細聽。'],
  ['main', '艾莉絲', 'CC&lt;=50 【聆聽】 (1D100&lt;=50) 獎勵、懲罰骰[0] ＞ 47 ＞ 47 ＞ 一般成功'],
  ['main', 'KP', '樓上傳來很輕的鐘聲，一下、兩下，像有人在數著什麼。'],
  ['main', '陳志明', '「走吧，趁它還沒數完。」'],
  ['main', 'KP', '二樓走廊盡頭的門上，有三道很深的抓痕。'],
  ['main', '陳志明', 'CC&lt;=50 【理智】 (1D100&lt;=50) 獎勵、懲罰骰[0] ＞ 71 ＞ 71 ＞ 失敗'],
  ['main', '陳志明', '「……這不是人抓的。」我往後退了一步，撞到了林曉雨。'],
  ['main', '林曉雨', '「門是從裡面鎖上的。」'],
];
const html = (): string =>
  `<!DOCTYPE html><html><head><title>舊診所</title></head><body>${LINES.map(
    ([tab, who, text]) =>
      `<p style="color:${COLOR[who]};"><span> [${tab}]</span><span>${who}</span> : <span>${text}</span></p>`,
  ).join('')}</body></html>`;

export async function loadSample(): Promise<void> {
  await loadFiles([new File([html()], '舊診所（範例）.html', { type: 'text/html' })]);
  if (useSession.getState().source) await convert(async () => true);
}
