import '@/ui/styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

/* 說明、搜尋同義詞與圖示另外放（只有首頁用），讀好了才畫，卡片不會先空著再跳動；讀不到時照樣列出工具 */
const summaries = import('@/summaries').then((m) => m.SUMMARIES).catch(() => ({}));
const keywords = import('./keywords').then((m) => m.KEYWORDS).catch(() => ({}));
const icons = import('virtual:home-icons').then((m) => m.default).catch(() => ({}));
void Promise.all([summaries, keywords, icons]).then(([summaries, keywords, icons]) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App summaries={summaries} keywords={keywords} icons={icons} />
    </StrictMode>,
  );
});
