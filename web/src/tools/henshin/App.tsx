/** 變身與必殺技演出：變身、必殺技。每個部分的規格在 docs/refactor/specs/<部分的 id>.md */
import { lazyPart, ToolParts } from '@/ui/ToolParts';
import { LINKS } from './link';

const PARTS = {
  henshin: lazyPart(() => import('./MainPart')),
  finisher: lazyPart(() => import('./finisher/App')),
};

export const App = () => <ToolParts tool="henshin" parts={PARTS} links={LINKS} />;
