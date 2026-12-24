/** 零件的縮圖選單。縮圖是事先拍好的（thumbs/<種類>-<編號>.webp），換了零件的形狀要重拍（規格第 4 節）。 */

const THUMBS = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
export const thumbUrl = (kind: string, id: string): string | undefined =>
  THUMBS[`./thumbs/${kind}-${id}.webp`];

export { ImageChoice as PartGrid } from '@/ui/ImageChoice';
