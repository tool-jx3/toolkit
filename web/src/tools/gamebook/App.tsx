/** 遊戲書與抉擇事件：遊戲書、抉擇事件。每個部分的規格在 docs/refactor/specs/<部分的 id>.md */
import { lazyPart, ToolParts } from '@/ui/ToolParts';

const PARTS = {
  gamebook: lazyPart(() => import('./MainPart')),
  'event-choice': lazyPart(() => import('./event-choice/App')),
};

export const App = () => <ToolParts tool="gamebook" parts={PARTS} />;
