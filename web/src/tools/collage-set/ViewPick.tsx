/** 看哪一層（整張匯出的也是這個） */
import { Segmented } from '@/ui';
import type { ViewId } from './draw/board';
import { VIEW_LABEL } from './strings';
import { tool } from './themes';

const VIEWS: readonly ViewId[] = ['all', 'base', 'mid', 'front'];
export function ViewPick({
  label,
  view,
  onView,
}: {
  label: string;
  view: ViewId;
  onView: (v: ViewId) => void;
}) {
  const bare = tool.use((d) => d.bare);
  return (
    <Segmented<ViewId>
      size="sm"
      aria-label={label}
      value={view}
      onValueChange={onView}
      options={VIEWS.map((v) => ({
        value: v,
        label: VIEW_LABEL[v],
        disabled: v === 'base' && bare,
      }))}
    />
  );
}
