/**
 * 文字輸出（規格 F44、3.7）：配對結果（純文字／Discord）與玩家的回覆（填寫頁複製給 GM 的那一段）。
 */
import type { CastResult } from './assign';
import type { CastData } from './model';
import { encodeReply, type FormData, type ReplyData } from './share';
import { S } from './strings';

export type TextStyle = 'plain' | 'discord';

/** 顯示用的名字：空白時「玩家 N」「角色 N」 */
export function playerLabel(d: Pick<CastData, 'players'>, id: string): string {
  const i = d.players.findIndex((p) => p.id === id);
  if (i < 0) return '';
  return d.players[i].name.trim() || S.players.namePlaceholder(i + 1);
}

export function roleLabel(
  d: { roles: readonly { id: string; name: string }[] },
  id: string,
): string {
  const i = d.roles.findIndex((r) => r.id === id);
  if (i < 0) return '';
  return d.roles[i].name.trim() || S.roles.namePlaceholder(i + 1);
}

/**
 * Discord 的 markdown：會改變顯示的符號前面加反斜線（粗體、斜體、底線、刪除線、程式碼、防雷、提及〈<@…>〉、連結〈[…](…)〉）；
 * 「@」後面插一個零寬空格（U+200B），`@everyone`、`@here`、`@名字` 都不會真的提及（看起來一樣）。
 * 名字都不在行首，所以不必處理行首的「#」「-」「>」。
 */
export function escapeDiscord(s: string): string {
  return s.replace(/[\\*_~`|<>[\]]/g, (c) => `\\${c}`).replace(/@/g, '@\u200b');
}

/** 摘要的一行：「第 1 希望 3／4 人｜平均名次 1.3」 */
export function summaryLine(r: CastResult): string {
  const s = r.summary;
  const parts = [S.result.first(s.first, s.playing)];
  if (s.average !== null) parts.push(S.result.average(s.average));
  if (s.unranked) parts.push(S.result.unrankedCount(s.unranked));
  if (s.ng) parts.push(S.result.ngCount(s.ng));
  return parts.join(S.text.summarySep);
}

export interface ResultTextOptions {
  style: TextStyle;
  /** 附上第幾希望與摘要 */
  showRank: boolean;
}

export function resultText(d: CastData, r: CastResult, o: ResultTextOptions): string {
  if (!d.roles.length || !d.players.length) return '';
  const md = o.style === 'discord';
  const esc = (s: string) => (md ? escapeDiscord(s) : s);
  const lines: string[] = [];
  const head = `${S.text.head}${d.title.trim()}`;
  lines.push(md ? `**${escapeDiscord(head)}**` : head);
  for (const row of r.rows) {
    const who = esc(playerLabel(d, row.playerId));
    let what: string;
    let wish = '';
    if (row.roleId === null) {
      what = S.text.audience;
    } else {
      const role = esc(roleLabel(d, row.roleId));
      what = md ? `**${role}**` : role;
      if (o.showRank)
        wish =
          row.status === 'ranked' && row.rank !== null
            ? S.text.rank(row.rank)
            : row.status === 'ng'
              ? S.text.ng
              : S.text.unranked;
    }
    lines.push(`${md ? '- ' : ''}${who}${S.text.arrow}${what}${wish ? `（${wish}）` : ''}`);
  }
  if (r.unplayed.length)
    lines.push(
      `${S.text.unplayed}${r.unplayed.map((id) => esc(roleLabel(d, id))).join(S.text.sep)}`,
    );
  if (o.showRank && r.summary.playing) lines.push(esc(summaryLine(r)));
  return lines.join('\n');
}

/** 回覆裡看得懂的那一段不能有反引號：會和包住回覆碼的反引號配錯對，Discord 的顯示錯位（換成全形的「｀」；回覆碼裡的原文不變） */
export const noBacktick = (s: string): string => s.replace(/`/g, '｀');

/** 填寫頁：玩家傳給 GM 的整段文字（看得懂的內容＋回覆碼；回覆碼用反引號包起來，Discord 不會改它） */
export function replyText(form: FormData, reply: ReplyData): string {
  const name = (id: string) => noBacktick(roleLabel(form, id));
  const lines: string[] = [`${S.replyText.head}${noBacktick(form.title.trim())}`];
  lines.push(`${S.replyText.name}${noBacktick(reply.name)}`);
  if (reply.prefs.length)
    for (const [i, id] of reply.prefs.entries())
      lines.push(`${S.replyText.rank(i + 1)}${name(id)}`);
  else lines.push(S.replyText.noPrefs);
  if (reply.ng.length) lines.push(`${S.replyText.ng}${reply.ng.map(name).join(S.text.sep)}`);
  const msg = reply.message.trim();
  if (msg) lines.push(`${S.replyText.message}${noBacktick(msg.replace(/\n+/g, ' '))}`);
  lines.push(`${S.replyText.code}\`${encodeReply(reply)}\``);
  return lines.join('\n');
}
