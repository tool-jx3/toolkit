/** 兩種藏法共通的：藏的那句話、玩家網頁的標題與說明（`linkParts`） */
import { linkParts } from '@/core/parts';

export interface Hidden {
  secret: string;
  title: string;
  intro: string;
  win: string;
}

export const LINKS = linkParts<Hidden>({
  'hole-letter': async () => {
    const { tool } = await import('./model');
    return {
      read: () => {
        const { secret, title, intro, win } = tool.now();
        return { secret, title, intro, win };
      },
      write: (c) =>
        tool.edit((d) => {
          Object.assign(d, c);
          if (c.secret !== undefined) d.secret = c.secret.replace(/\s+/g, '').slice(0, 60);
        }),
    };
  },
  'overlay-cipher': async () => {
    const { tool } = await import('./overlay-cipher/model');
    return {
      read: () => {
        const { secret, title, intro, done } = tool.now();
        return {
          secret: secret.kind === 'text' ? secret.text : undefined,
          title,
          intro,
          win: done,
        };
      },
      write: ({ secret, title, intro, win }) =>
        tool.edit((d) => {
          if (secret !== undefined) {
            d.secret.kind = 'text';
            d.secret.text = secret;
          }
          d.title = title ?? d.title;
          d.intro = intro ?? d.intro;
          d.done = win ?? d.done;
        }),
    };
  },
});
