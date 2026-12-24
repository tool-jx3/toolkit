/** 動作的縮圖：事先拍好的（thumbs/<編號>.webp，怎麼重拍見規格）；不併進程式，看得到的那幾張才下載 */
const THUMBS = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});
export const thumbUrl = (id: string): string | undefined => THUMBS[`./thumbs/${id}.webp`];
