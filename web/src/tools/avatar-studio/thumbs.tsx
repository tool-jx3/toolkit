/** 縮圖：零件是事先拍好的（thumbs/<種類>-<編號>.webp，改了零件要重拍，見規格）；姿勢用另一個小的 3D 畫面畫。 */
import { type ComponentProps, useSyncExternalStore } from 'react';
import { DollStage } from '@/core/doll/stage';
import * as Pose from '@/ui/PoseThumbs';

const THUMBS = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?no-inline',
  import: 'default',
});
export const thumbUrl = (kind: string, id: string): string | undefined =>
  THUMBS[`./thumbs/${kind}-${id}.webp`];

let doll: DollStage | null = null;
let users = 0;
const watchers = new Set<() => void>();
/** 打開姿勢的分頁才開，離開就關掉：手機的 3D 畫面數量有限 */
const watch = (w: () => void) => {
  watchers.add(w);
  users++;
  if (!doll)
    queueMicrotask(() => {
      if (!users || doll) return;
      try {
        doll = new DollStage(document.createElement('canvas'));
      } catch {
        doll = null;
      }
      for (const f of watchers) f();
    });
  return () => {
    watchers.delete(w);
    users--;
    queueMicrotask(() => {
      if (users || !doll) return;
      doll.dispose();
      doll = null;
    });
  };
};
const useDoll = () =>
  useSyncExternalStore(
    watch,
    () => doll,
    () => null,
  );
export const EntryThumb = (p: Omit<ComponentProps<typeof Pose.EntryThumb>, 'stage'>) => (
  <Pose.EntryThumb stage={useDoll()} {...p} />
);
