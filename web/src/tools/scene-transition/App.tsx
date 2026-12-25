/** 場景轉換素材：場景轉換、輕量小圖。每個部分的規格在 docs/refactor/specs/<部分的 id>.md */
import { lazyPart, ToolParts } from '@/ui/ToolParts';
import { LINKS } from './link';

const PARTS = {
  'scene-transition': lazyPart(() => import('./MainPart')),
  'apng-wipe': lazyPart(() => import('./apng-wipe/App')),
};

export const App = () => <ToolParts tool="scene-transition" parts={PARTS} links={LINKS} />;
