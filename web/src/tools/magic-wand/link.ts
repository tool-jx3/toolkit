/** 道具的樣子與名字：在「道具」設計好，切到「玩具包裝」就在盒子裡（`linkParts`） */
import { linkParts, type PartLink } from '@/core/parts';
import type { DocTool } from '@/core/storage';
import type { ItemLook } from '@/core/vector/magicItems';

export type Item = Omit<ItemLook, 'lit'> & { name: string };
const LOOK = [
  'kind',
  'frame',
  'main',
  'sub',
  'gem',
  'metal',
  'charm',
  'wings',
  'crown',
  'ribbon',
] as const satisfies readonly (keyof ItemLook)[];

function itemLink<T extends Item>(tool: DocTool<T>, nameMax: number): PartLink<Item> {
  return {
    read: () => {
      const d = tool.now();
      return { ...(Object.fromEntries(LOOK.map((k) => [k, d[k]])) as Item), name: d.name };
    },
    write: (c) =>
      tool.edit((d) => {
        Object.assign(d, c);
        d.name = d.name.slice(0, nameMax);
      }),
  };
}

export const LINKS = linkParts<Item>({
  'magic-wand': async () => itemLink((await import('./model')).tool, 16),
  'toy-box': async () => itemLink((await import('./toy-box/model')).tool, 12),
});
