import '@/ui/styles.css';
import './lore.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { tool } from './store';

/* 內容存在 IndexedDB：讀好再畫 */
void tool.ready.then(() =>
  createRoot(document.getElementById('root') as HTMLElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
