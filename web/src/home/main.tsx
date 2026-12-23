import '@/ui/styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { UiProvider } from '@/ui';
import { App } from './App';

/* 說明與搜尋同義詞的文字另外放（只有首頁用），讀好了才畫，卡片不會先空著再跳動；讀不到時照樣列出工具 */
const summaries = import('@/summaries').then((m) => m.SUMMARIES).catch(() => ({}));
const keywords = import('./keywords').then((m) => m.KEYWORDS).catch(() => ({}));
void Promise.all([summaries, keywords]).then(([summaries, keywords]) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <UiProvider>
        <App summaries={summaries} keywords={keywords} />
      </UiProvider>
    </StrictMode>,
  );
});
