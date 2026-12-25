/** NPC 名字與速寫：只要名字、整個人。每個部分的規格在 docs/refactor/specs/<部分的 id>.md */
import { lazyPart, ToolParts } from '@/ui/ToolParts';

const PARTS = {
  'npc-names': lazyPart(() => import('./MainPart')),
  'npc-sketch': lazyPart(() => import('./npc-sketch/App')),
};

export const App = () => <ToolParts tool="npc-names" parts={PARTS} />;
