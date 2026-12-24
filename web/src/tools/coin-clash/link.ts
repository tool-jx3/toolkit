/** 硬幣拼點與戰鬥書頁共通的：兩邊是誰（名字、顏色、紋樣、立繪）與標題（`linkParts`） */
import type { AssetImageRef, AssetStore } from '@/core/assets';
import { linkParts, type PartLink } from '@/core/parts';
import type { EmblemId } from '@/core/vector/emblems';

type Side = 'a' | 'b';
export interface Who {
  name: string;
  color: string;
  emblem: EmblemId;
  image: AssetImageRef | null;
}
/** 鍵是 `a.name`、`b.image`…：只帶改過的那幾項 */
export type Duel = { title: string } & {
  [K in `${Side}.${keyof Who}`]: K extends `${Side}.${infer F extends keyof Who}` ? Who[F] : never;
};
const SIDES = ['a', 'b'] as const;

/** 圖存在各自的資產庫裡，要一起搬過去 */
async function copyImage(
  image: AssetImageRef | null,
  from: AssetStore,
  to: AssetStore,
): Promise<AssetImageRef | null | undefined> {
  if (!image) return null;
  const blob = await from.get(image.id);
  if (!blob) return undefined;
  await to.put(image.id, blob);
  return { ...image };
}

type Doc<N extends string> = { title: string } & Record<
  Side,
  Omit<Who, 'name'> & Record<N, string>
>;
/** 兩份文件的型別不同，只用到共通的部分 */
interface DuelTool<N extends string> {
  now(): Doc<N>;
  edit(fn: (d: Doc<N>) => void): void;
}

/** `nameKey`：兩份文件裡「是誰」的欄位名稱不同 */
function duelLink<N extends string>(
  tool: DuelTool<N>,
  nameKey: N,
  nameMax: number,
  mine: AssetStore,
  other: () => Promise<AssetStore>,
): PartLink<Duel> {
  return {
    read: () => {
      const d = tool.now();
      return Object.fromEntries([
        ['title', d.title],
        ...SIDES.flatMap((s) => [
          [`${s}.name`, d[s][nameKey]],
          [`${s}.color`, d[s].color],
          [`${s}.emblem`, d[s].emblem],
          [`${s}.image`, d[s].image],
        ]),
      ]) as Duel;
    },
    write: async (c) => {
      const images = new Map<Side, AssetImageRef | null>();
      for (const s of SIDES) {
        const image = c[`${s}.image`];
        if (image === undefined) continue;
        const copied = await copyImage(image, await other(), mine);
        if (copied !== undefined) images.set(s, copied);
      }
      tool.edit((d) => {
        if (c.title !== undefined) d.title = c.title;
        for (const s of SIDES) {
          const who: Omit<Who, 'name'> & Record<string, unknown> = d[s];
          const name = c[`${s}.name`];
          if (name !== undefined)
            (who as Record<string, unknown>)[nameKey] = name.slice(0, nameMax);
          who.color = c[`${s}.color`] ?? who.color;
          who.emblem = c[`${s}.emblem`] ?? who.emblem;
          if (images.has(s)) who.image = images.get(s) ?? null;
        }
      });
    },
  };
}

const clash = () => import('./model');
const page = () => import('./combat-page/model');

export const LINKS = linkParts<Duel>({
  'coin-clash': async () => {
    const m = await clash();
    return duelLink(m.tool, 'name', 20, m.assets, async () => (await page()).assets);
  },
  'combat-page': async () => {
    const m = await page();
    return duelLink(m.tool, 'who', 16, m.assets, async () => (await clash()).assets);
  },
});
