/** 縮圖：衣服、整套、練習是事先拍好的（thumbs/<種類>-<編號>.webp，怎麼重拍見規格）；姿勢用這一頁的 3D 畫面畫。 */
import type { ComponentProps } from 'react';
import * as Pose from '@/ui/PoseThumbs';
import { stageBox } from './session';

const THUMBS = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
export const thumbUrl = (kind: 'wear' | 'outfit' | 'scene', id: string): string | undefined =>
  THUMBS[`./thumbs/${kind}-${id}.webp`];
export const EntryThumb = (p: Omit<ComponentProps<typeof Pose.EntryThumb>, 'stage'>) => (
  <Pose.EntryThumb stage={stageBox.use()} {...p} />
);
