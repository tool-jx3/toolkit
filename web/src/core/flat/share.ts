/**
 * 扁平風頭像與全身立繪互相帶臉（2026-12-25）：頭的零件本來就是同一套，五官、髮型、頭飾和顏色直接換過去。
 * 只讀對方的自動存檔；收的工具要再過一次自己的 `normalize`，不認得的零件才不會進去。
 */
import type { Look } from './parts';

export interface SharedHead {
  id: string;
  name: string;
  look: Look;
  colors: Record<string, string>;
  eyeSize: number;
  /** 全身立繪的長髮（垂到腰、膝蓋……）；沒有是 `none` */
  hairLength: string;
}
/** 頭用到的；衣服與背後的東西是各工具自己的 */
const HEAD_KEYS = [
  'face',
  'ear',
  'lash',
  'eyeL',
  'eyeR',
  'pupil',
  'brow',
  'mouth',
  'marks',
  'bangs',
  'side',
  'backHair',
  'top',
  'streak',
  'hat',
  'horn',
  'gear',
  'wear',
  'neck',
  'earring',
] as const satisfies readonly (keyof Look)[];
const HEAD_COLORS = [
  'skin',
  'hair',
  'shade',
  'streak',
  'line',
  'eyeL',
  'eyeR',
  'pupil',
  'mouth',
] as const;

/** 對方現在的這一個，和留下來的 */
export function readHeads(tool: 'flat-avatar' | 'full-figure'): SharedHead[] {
  try {
    const d = JSON.parse(localStorage.getItem(`trpg-toolkit:${tool}`) ?? 'null')?.state?.data;
    return [d?.now, ...(Array.isArray(d?.kept) ? d.kept : [])].flatMap((a, i) =>
      a?.look && a.colors
        ? [
            {
              id: `${i}`,
              name: typeof a.name === 'string' ? a.name : '',
              look: a.look,
              colors: a.colors,
              eyeSize: a.eyeSize ?? a.frame?.eyeSize ?? 100,
              hairLength: a.wear?.hairLength ?? 'none',
            },
          ]
        : [],
    );
  } catch {
    return [];
  }
}
const pick = (from: object, keys: readonly string[]) =>
  Object.fromEntries(
    keys.flatMap((k) => {
      const v = (from as Record<string, unknown>)[k];
      return v === undefined ? [] : [[k, v]];
    }),
  );
/** 換上那一顆頭，其他照舊（回傳新的，還沒檢查過） */
export const withHead = <T extends { name: string; look: Look; colors: object }>(
  a: T,
  h: SharedHead,
): T => ({
  ...a,
  name: h.name || a.name,
  look: { ...a.look, ...pick(h.look, HEAD_KEYS) },
  colors: { ...a.colors, ...pick(h.colors, HEAD_COLORS) },
});
