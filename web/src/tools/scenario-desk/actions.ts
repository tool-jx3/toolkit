/** 送出一張卡片：複製，或送到 Discord；送出過的打勾。 */
import { create } from 'zustand';
import { copyText } from '@/core/files';
import { copyTextOf, isWebhook, postDiscord, SEND_ERRORS, SendError, usePrefs } from './send';
import { setSent, useDesk, workNow } from './store';
import { type CardRef, cardText, speakerOf } from './text';

export const channelOf = (card: Pick<CardRef, 'channel'>) => {
  const { channels } = workNow();
  return channels.find((c) => c.id === card.channel) ?? channels[0];
};

/** 每份劇本各記各的：兩團在不同的伺服器時不會送錯地方 */
export const hookKey = (channel: string): string => `${useDesk.getState().id}:${channel}`;

/** 這張卡片可以直接送到 Discord 的網址 */
export function hookOf(card: Pick<CardRef, 'channel'>, hooks: Record<string, string>): string {
  const url = hooks[hookKey(channelOf(card)?.id ?? '')] ?? '';
  return isWebhook(url) ? url : '';
}

/** 正在送的卡片：按鈕轉圈，不會連按送兩次 */
export const useSending = create<Record<string, boolean>>(() => ({}));

export type Outcome = { ok: true; how: 'copy' | 'discord' } | { ok: false; why: string };

async function copyIn(win: Window, text: string): Promise<boolean> {
  /* 小視窗裡按的：剪貼簿要用有焦點的那個視窗的 */
  if (win !== window) {
    try {
      await win.navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* 改用這一頁的 */
    }
  }
  return copyText(text);
}

export async function copyCard(card: CardRef, win: Window = window): Promise<Outcome> {
  const speaker = speakerOf(workNow().speakers, card.speaker)?.name ?? '';
  const text = copyTextOf(card, speaker, usePrefs.getState().data);
  if (!text) return { ok: false, why: '這張卡片是空的。' };
  if (!(await copyIn(win, text)))
    return { ok: false, why: '瀏覽器不讓網頁寫入剪貼簿，請選取文字自己複製。' };
  setSent(card.id, true);
  return { ok: true, how: 'copy' };
}

export async function sendCard(card: CardRef): Promise<Outcome> {
  const hook = hookOf(card, usePrefs.getState().data.hooks);
  if (!hook) return { ok: false, why: '還沒有設定這個地方的 Discord Webhook。' };
  if (useSending.getState()[card.id]) return { ok: false, why: '這張卡片正在送。' };
  const speaker = speakerOf(workNow().speakers, card.speaker);
  const text = cardText(card.node, { style: 'discord', ruby: 'paren' });
  if (!text) return { ok: false, why: '這張卡片是空的。' };
  useSending.setState({ [card.id]: true });
  try {
    await postDiscord(hook, { text, name: speaker?.name, avatar: speaker?.avatar });
    setSent(card.id, true);
    return { ok: true, how: 'discord' };
  } catch (e) {
    return { ok: false, why: SEND_ERRORS[e instanceof SendError ? e.kind : 'refused'] };
  } finally {
    useSending.setState({ [card.id]: false });
  }
}
