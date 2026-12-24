/** 動作的縮圖：事先拍好的（thumbs/<編號>.webp，怎麼重拍見規格） */
const THUMBS = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
export const thumbUrl = (id: string): string | undefined => THUMBS[`./thumbs/${id}.webp`];
