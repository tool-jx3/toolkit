/** 疊起來才看得到：挖洞的紙板、疊起來的透明片。每個部分的規格在 docs/refactor/specs/<部分的 id>.md */
import { lazyPart, ToolParts } from '@/ui/ToolParts';
import { LINKS } from './link';

const PARTS = {
  'hole-letter': lazyPart(() => import('./MainPart')),
  'overlay-cipher': lazyPart(() => import('./overlay-cipher/App')),
};

export const App = () => <ToolParts tool="hole-letter" parts={PARTS} links={LINKS} />;
