import '@/ui/styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

/* `#player`：玩家視窗。兩邊分開載入：玩家視窗不會執行到 GM 的程式，也就不會把作業（備註、名字）讀進來 */
const load =
  location.hash === '#player'
    ? import('./PlayerApp').then((m) => m.PlayerApp)
    : import('./App').then((m) => m.App);

const root = document.getElementById('root')!;
load.then(
  (Page) =>
    createRoot(root).render(
      <StrictMode>
        <Page />
      </StrictMode>,
    ),
  () => {
    root.textContent = '頁面沒有載入完成，請檢查網路後重新整理。';
  },
);
