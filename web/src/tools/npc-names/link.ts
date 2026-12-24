/** 名字 → 整個人：名字與性別帶過去並留著，其他的欄位重抽一次 */
import { openPart } from '@/core/parts';
import type { NpcName } from './logic';

export async function sketchName(name: NpcName): Promise<void> {
  const { nextSeed, rollNpc, tool } = await import('./npc-sketch/model');
  const { nameSetOf } = await import('./npc-sketch/names');
  tool.edit((d) => {
    if (name.region === 'fantasy') d.era = 'fantasy';
    /* 中性的名字：性別照那邊選的 */
    const gender = name.gender === 'neutral' ? d.gender : name.gender;
    d.now = {
      ...rollNpc(d.era, gender, nextSeed(d), { npc: d.now, locks: [] }, nameSetOf(d.names, d.era)),
      name: name.text.slice(0, 80),
    };
    if (d.gender !== 'any') d.gender = gender;
    d.locks = ['name'];
  });
  openPart('npc-sketch');
}
