/**
 * 「帶入魔法少女」按鈕（2026-12-25）：別的魔法少女工具做好的髮型、顏色、象徵、名字直接拿來用。
 *
 *   <MagicPickButton tool={TOOL_ID} fills="顏色與象徵" onPick={(m) => tool.edit((d) => { wearMagic(d, m); })} />
 */
import { Sparkles } from 'lucide-react';
import { LazyPick } from './LazyPick';
import type { MagicPick } from './MagicPicker';

export const MagicPickButton = (p: MagicPick) => (
  <LazyPick
    label="帶入魔法少女"
    icon={<Sparkles />}
    load={() => import('./MagicPicker').then((m) => m.MagicPicker)}
    pass={p}
  />
);
