/**
 * 工具的圖示（src/home/icons.tsx 的 lucide 圖示）在建置時畫成 SVG：
 * - `virtual:home-icons`：首頁卡片用的 `{ 工具 id: SVG 的內容 }`。首頁不必載 lucide 的程式與一百多個圖示模組，
 *   也不會因為工具頁用了同一個圖示而切成幾十個小檔。
 * - `faviconHref`：瀏覽器分頁的圖示（每個工具不同，同時開好幾個工具時分得出來），直接寫在頁面的 `<head>` 裡。
 */
import { Dices } from 'lucide-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Plugin } from 'vite';
import { ICONS, toolIcon } from '../src/home/icons.tsx';

const VIRTUAL = 'virtual:home-icons';
const RESOLVED = `\0${VIRTUAL}`;

/** `<svg>` 裡面的內容（不含外層；線條的粗細、顏色由外層決定） */
const inner = (icon: typeof Dices): string =>
  renderToStaticMarkup(createElement(icon))
    .replace(/^<svg[^>]*>/, '')
    .replace(/<\/svg>$/, '');

export const homeIcons = (): Record<string, string> =>
  Object.fromEntries(Object.entries(ICONS).map(([id, icon]) => [id, inner(icon)]));

/** 圓角的底色加白色圖示；`id` 不給時是整個網站的（骰子） */
export function faviconSvg(id?: string): string {
  const icon = id ? toolIcon(id) : Dices;
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
    '<rect width="32" height="32" rx="7" fill="#6b4a9e"/>' +
    '<g transform="translate(5 5) scale(.9167)" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
    `${inner(icon)}</g></svg>`
  );
}

export const faviconHref = (id?: string): string =>
  `data:image/svg+xml,${encodeURIComponent(faviconSvg(id))}`;

export function homeIconsPlugin(): Plugin {
  return {
    name: 'toolkit-home-icons',
    resolveId: (id) => (id === VIRTUAL ? RESOLVED : null),
    load: (id) => (id === RESOLVED ? `export default ${JSON.stringify(homeIcons())}` : null),
  };
}
