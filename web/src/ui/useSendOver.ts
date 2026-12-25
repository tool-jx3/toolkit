/**
 * 把做好的東西直接在另一個工具打開（`@/core/handoff`，收的那一邊用 `HandoffInbox`）。
 *
 * ```ts
 * const { send, busy } = useSendOver(TOOL_ID);
 * send('figure-viewer', async () => ({ blob, name: '艾莉絲.vrm' }));   // 一定要直接在點擊裡呼叫
 * ```
 *
 * 新分頁在點擊的當下開（之後才跑 `make`），瀏覽器才不會擋；好了、被擋住、送不過去都會通知。
 */
import { useState } from 'react';
import { beginHandoff, failHandoff, handoffHref, sendHandoff } from '@/core/handoff';
import { getTool, hrefToToolId } from '@/registry';
import { useToast } from './Toast';

export interface SentOver {
  blob: Blob;
  name: string;
  meta?: Record<string, unknown>;
}
export function useSendOver(from: string) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const send = (to: string, make: () => SentOver | Promise<SentOver>): void => {
    const where = getTool(to)?.name ?? '';
    const id = beginHandoff(to);
    const tab = window.open(`${handoffHref(hrefToToolId(to), id)}&from=${from}`, '_blank');
    if (tab) tab.opener = null;
    setBusy(true);
    void (async () => {
      try {
        const ok = await sendHandoff({ ...(await make()), to, from, id });
        if (!ok)
          toast({
            title: '這個瀏覽器送不過去',
            description: `請先存成檔案，再到「${where}」放進去。`,
            tone: 'warning',
          });
        else if (!tab)
          toast({
            title: '新分頁被瀏覽器擋住了',
            description: `打開「${where}」就會收到。`,
            tone: 'warning',
          });
        else toast({ title: `已送到「${where}」`, tone: 'success' });
      } catch (e) {
        await failHandoff(to, id);
        toast({
          title: '送不出去',
          description:
            e instanceof Error && /[\u4e00-\u9fff]/.test(e.message) ? e.message : undefined,
          tone: 'danger',
        });
      } finally {
        setBusy(false);
      }
    })();
  };
  return { send, busy };
}
