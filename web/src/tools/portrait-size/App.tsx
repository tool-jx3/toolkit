/** 立繪差分整理：統一尺寸、裁切、命名與打包。每個部分的規格在 docs/refactor/specs/<部分的 id>.md */
import { lazyPart, ToolParts } from '@/ui/ToolParts';

const PARTS = {
  'portrait-size': lazyPart(() => import('./MainPart')),
  'ccfolia-cropper': lazyPart(() => import('./ccfolia-cropper/App')),
  'variant-manager': lazyPart(() => import('./variant-manager/App')),
};

export const App = () => <ToolParts tool="portrait-size" parts={PARTS} />;
