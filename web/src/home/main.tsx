import '@/ui/styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { UiProvider } from '@/ui';
import { App } from './App';

/* 說明的文字另外一個檔（只有首頁用），讀好了才畫，卡片不會先空著再跳動；讀不到時照樣列出工具 */
void import('@/summaries')
  .then((m) => m.SUMMARIES)
  .catch(() => ({}))
  .then((summaries) => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <UiProvider>
          <App summaries={summaries} />
        </UiProvider>
      </StrictMode>,
    );
  });
