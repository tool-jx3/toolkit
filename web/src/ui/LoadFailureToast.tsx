/**
 * 用到才載入的程式檔載不到時（多半是頁面開著的時候網站更新了），說明原因並給「重新整理」按鈕。ToolShell 已放好。
 * 見 `@/core/loadFailure`。
 */
import { useEffect, useRef } from 'react';
import { type LoadFailureCause, loadFailureCause, watchLoadFailures } from '@/core/loadFailure';
import { useAnySaveError } from '@/core/storage';
import { useToast } from './Toast';

const TITLE: Record<LoadFailureCause, string> = {
  updated: '網站更新了，要重新整理才能用這個功能',
  offline: '沒有連上網路，這個功能載入不了',
  unknown: '這個功能載入失敗',
};
const KEPT = '自動儲存的內容會留著。';
const DESCRIPTION: Record<LoadFailureCause, string> = {
  updated: KEPT,
  offline: `連上網路之後重新整理再試一次，${KEPT}`,
  unknown: `請重新整理再試一次，${KEPT}`,
};
const NOT_SAVED = '剛才的修改還沒存進瀏覽器，請先用「專案」存成檔案，再重新整理。';

export function LoadFailureToast({ toolId }: { toolId: string }) {
  const toast = useToast();
  const unsaved = useRef(false);
  unsaved.current = useAnySaveError(toolId);
  useEffect(() => {
    let close = () => {};
    let checking = false;
    const stop = watchLoadFailures(() => {
      if (checking) return;
      checking = true;
      void loadFailureCause().then((cause) => {
        checking = false;
        /* 一次只留一則 */
        close();
        close = toast({
          title: TITLE[cause],
          description: unsaved.current ? NOT_SAVED : DESCRIPTION[cause],
          tone: 'warning',
          duration: 60_000,
          action: { label: '重新整理', onClick: () => location.reload() },
        });
      });
    });
    return stop;
  }, [toast]);
  return null;
}
