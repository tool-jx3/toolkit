/** 劇本主持台：主持台、資訊卡片。每個部分的規格在 docs/refactor/specs/<部分的 id>.md */
import { lazyPart, ToolParts } from '@/ui/ToolParts';

const PARTS = {
  'scenario-desk': lazyPart(() => import('./MainPart')),
  'scenario-cards': lazyPart(() => import('./scenario-cards/App')),
};

export const App = () => <ToolParts tool="scenario-desk" parts={PARTS} />;
