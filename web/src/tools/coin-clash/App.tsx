/** 拼點對決：硬幣拼點、戰鬥書頁。每個部分的規格在 docs/refactor/specs/<部分的 id>.md */
import { lazyPart, ToolParts } from '@/ui/ToolParts';
import { LINKS } from './link';

const PARTS = {
  'coin-clash': lazyPart(() => import('./MainPart')),
  'combat-page': lazyPart(() => import('./combat-page/App')),
};

export const App = () => <ToolParts tool="coin-clash" parts={PARTS} links={LINKS} />;
