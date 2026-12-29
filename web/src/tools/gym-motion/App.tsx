/** 健身與運動動作：會動的立體動作、訓練表與紀錄。每個部分的規格在 docs/refactor/specs/<部分的 id>.md */
import { lazyPart, ToolParts } from '@/ui/ToolParts';

const PARTS = {
  'gym-motion': lazyPart(() => import('./MainPart')),
  'gym-plan': lazyPart(() => import('./gym-plan/App')),
};

export const App = () => <ToolParts tool="gym-motion" parts={PARTS} />;
