/** 擲骰與機率：CoC 檢定與傷害、各種系統、機率。每個部分的規格在 docs/refactor/specs/<部分的 id>.md */
import { lazyPart, ToolParts } from '@/ui/ToolParts';
import { LINKS } from './link';

const PARTS = {
  'coc-dice': lazyPart(() => import('./MainPart')),
  'any-dice': lazyPart(() => import('./any-dice/App')),
  'dice-odds': lazyPart(() => import('./dice-odds/App')),
};

export const App = () => <ToolParts tool="coc-dice" parts={PARTS} links={LINKS} />;
