/** 姿勢的縮圖，用這一頁的 3D 畫面畫 */
import type { ComponentProps } from 'react';
import * as Pose from '@/ui/PoseThumbs';
import { useStage } from './session';

export { holdThumbs } from '@/ui/PoseThumbs';
export const EntryThumb = (p: Omit<ComponentProps<typeof Pose.EntryThumb>, 'stage'>) => (
  <Pose.EntryThumb stage={useStage()} {...p} />
);
export const SavedThumb = (p: Omit<ComponentProps<typeof Pose.SavedThumb>, 'stage'>) => (
  <Pose.SavedThumb stage={useStage()} {...p} />
);
