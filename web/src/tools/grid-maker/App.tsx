/** 格線、量尺與範圍：網格、距離量尺、範圍與狀態標記。每個部分的規格在 docs/refactor/specs/<部分的 id>.md */
import { lazyPart, ToolParts } from '@/ui/ToolParts';
import { LINKS } from './link';

const PARTS = {
  'grid-maker': lazyPart(() => import('./MainPart')),
  'range-ruler': lazyPart(() => import('./range-ruler/App')),
  'area-marker': lazyPart(() => import('./area-marker/App')),
};

export const App = () => <ToolParts tool="grid-maker" parts={PARTS} links={LINKS} />;
