/** 變身與必殺技共通的：角色的樣子（立繪、髮型、服裝、武器、大小）、顏色與象徵（`linkParts`） */
import { copyAssetImage } from '@/core/assets';
import { linkParts } from '@/core/parts';
import type { HenshinDoc } from './model';

const LOOK = ['hair', 'hairColor', 'dress', 'weapon', 'main', 'sub', 'charm', 'scale'] as const;
type Hero = Pick<HenshinDoc, 'image' | (typeof LOOK)[number]>;

const pick = (d: Hero): Omit<Hero, 'image'> =>
  Object.fromEntries(LOOK.map((k) => [k, d[k]])) as Omit<Hero, 'image'>;
/** 有給的欄位才寫 */
const given = (c: Partial<Hero>): Partial<Hero> =>
  Object.fromEntries(LOOK.filter((k) => c[k] !== undefined).map((k) => [k, c[k]]));

const henshin = () => import('./model');
const finisher = () => import('./finisher/model');

export const LINKS = linkParts<Hero>({
  henshin: async () => {
    const m = await henshin();
    return {
      read: () => {
        const d = m.tool.now();
        return { ...pick(d), image: d.image };
      },
      write: async (c) => {
        const image =
          c.image === undefined
            ? undefined
            : await copyAssetImage(c.image, (await finisher()).assets, m.assets);
        m.tool.edit((d) => {
          Object.assign(d, given(c));
          if (image !== undefined) d.image = image;
        });
      },
    };
  },
  finisher: async () => {
    const m = await finisher();
    return {
      read: () => {
        const d = m.tool.now();
        /* 沒有選「自己的立繪」時，畫面上的不是這張圖：不帶 */
        return { ...pick(d), ...(d.caster === 'image' ? { image: d.image } : {}) };
      },
      write: async (c) => {
        const image =
          c.image === undefined
            ? undefined
            : await copyAssetImage(c.image, (await henshin()).assets, m.assets);
        m.tool.edit((d) => {
          Object.assign(d, given(c));
          if (image === undefined) return;
          d.image = image;
          if (image) d.caster = 'image';
          else if (d.caster === 'image') d.caster = 'builtin';
        });
      },
    };
  },
});
