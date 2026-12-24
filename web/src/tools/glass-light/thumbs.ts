/** 事先拍好的縮圖（thumbs/<種類>-<編號>.webp）；怎麼重拍見規格。 */
const THUMBS = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});
export type ThumbKind = 'sample' | 'shape' | 'glass' | 'drink' | 'extra' | 'table' | 'studio';
export const thumbUrl = (kind: ThumbKind, id: string): string | undefined =>
  THUMBS[`./thumbs/${kind}-${id}.webp`];
