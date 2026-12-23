/** 首頁卡片的圖示（建置時從 icons.tsx 產生，build/toolIcons.ts）：工具 id → `<svg>` 的內容 */
declare module 'virtual:home-icons' {
  const icons: Readonly<Record<string, string>>;
  export default icons;
}
