/** 事先拍好的小圖（scripts/sewing-pattern-thumbs.mjs） */
const files = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
export const thumbUrl = (kind: string, id: string): string | undefined =>
  files[`./thumbs/${kind}-${id}.webp`];
