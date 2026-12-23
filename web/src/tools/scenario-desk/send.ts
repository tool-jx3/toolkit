/**
 * 送出卡片：複製到剪貼簿，或用 Webhook 送到 Discord。
 * CCFOLIA 沒有給網頁用的送出方法，所以是複製之後自己貼；要在 CCFOLIA 裡按一下就送，用匯出的「劇本文字」。
 * Webhook 網址等於那個頻道的發言權：只存在這個瀏覽器，不寫進劇本、不會跟著匯出。
 */
import { createToolStore } from '@/core/storage';
import { TOOL_ID } from './model';
import { type CardRef, cardText, splitMessage } from './text';

export interface Prefs {
  /** `<劇本>:<送出的地方>` → Webhook 網址 */
  hooks: Record<string, string>;
  /** 複製時在前面加說話者的名字 */
  nameInCopy: boolean;
  /** 複製時附上注音 */
  rubyInCopy: boolean;
  /** 主持模式的字級（px） */
  fontSize: number;
  /** null＝還沒按過：寬畫面打開、手機收起來 */
  flowOpen: boolean | null;
  /** 自己加的「同一個詞的不同寫法」，一行一組 */
  variants: string;
}

export const PREFS: Prefs = {
  hooks: {},
  nameInCopy: false,
  rubyInCopy: true,
  fontSize: 16,
  flowOpen: null,
  variants: '',
};

export const usePrefs = createToolStore<Prefs>(`${TOOL_ID}:prefs`, PREFS, { historyLimit: 1 });

const HOOK =
  /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\d+\/[\w-]+(?:\?thread_id=\d+)?$/;
export const isWebhook = (url: string): boolean => HOOK.test(url.trim());

/** 複製到剪貼簿的文字 */
export function copyTextOf(
  card: CardRef,
  speaker: string,
  o: Pick<Prefs, 'nameInCopy' | 'rubyInCopy'>,
): string {
  const text = cardText(card.node, { style: 'plain', ruby: o.rubyInCopy ? 'paren' : 'drop' });
  return o.nameInCopy && speaker && card.kind !== 'cmd' ? `【${speaker}】\n${text}` : text;
}

export type SendFailure = 'network' | 'gone' | 'busy' | 'refused';
export class SendError extends Error {
  constructor(readonly kind: SendFailure) {
    super(kind);
  }
}

export interface DiscordMessage {
  text: string;
  name?: string;
  avatar?: string;
}

/** Discord 不收這些名字；最多 80 字 */
const safeName = (name: string) =>
  name
    .replace(/discord/gi, 'D-iscord')
    .replace(/clyde/gi, 'C-lyde')
    .trim()
    .slice(0, 80);

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 送一段文字（太長時依序送好幾則）；被限制速度時等它說的時間再試一次 */
export async function postDiscord(hook: string, m: DiscordMessage): Promise<void> {
  const name = m.name ? safeName(m.name) : '';
  for (const content of splitMessage(m.text)) {
    const body = JSON.stringify({
      content,
      ...(name ? { username: name } : {}),
      ...(m.avatar && /^https:\/\//.test(m.avatar) ? { avatar_url: m.avatar } : {}),
      /* 劇本裡寫了 @everyone 也不會真的通知所有人 */
      allowed_mentions: { parse: [] },
    });
    for (let attempt = 0; ; attempt++) {
      let res: Response;
      try {
        res = await fetch(hook.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
          referrerPolicy: 'no-referrer',
        });
      } catch {
        throw new SendError('network');
      }
      if (res.ok) break;
      if (res.status === 429 && attempt === 0) {
        const after = Number(res.headers.get('retry-after')) || 1;
        if (after > 10) throw new SendError('busy');
        await wait(after * 1000);
        continue;
      }
      if (res.status === 429) throw new SendError('busy');
      throw new SendError([401, 403, 404].includes(res.status) ? 'gone' : 'refused');
    }
  }
}

export const SEND_ERRORS: Record<SendFailure, string> = {
  network: '連不到 Discord，請確認網路後再試一次。',
  gone: '這個 Webhook 已經失效或被刪除，請到「劇本設定」的「送出的地方」換一個。',
  busy: 'Discord 說送得太快了，等幾秒再試。',
  refused: 'Discord 沒有收下這一則。',
};
