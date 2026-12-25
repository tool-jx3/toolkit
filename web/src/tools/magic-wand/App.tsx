/** 變身道具與玩具包裝：道具、玩具包裝。每個部分的規格在 docs/refactor/specs/<部分的 id>.md */
import { lazyPart, ToolParts } from '@/ui/ToolParts';
import { LINKS } from './link';

const PARTS = {
  'magic-wand': lazyPart(() => import('./MainPart')),
  'toy-box': lazyPart(() => import('./toy-box/App')),
};

export const App = () => <ToolParts tool="magic-wand" parts={PARTS} links={LINKS} />;
