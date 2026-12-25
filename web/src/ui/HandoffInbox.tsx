/**
 * 收別的工具送來的東西（`@/core/handoff`；2026-12-24，人物姿勢參考與角色提示詞）：
 * - 網址的 # 帶 `handoff=<id>`：顯示「正在接收」，拿到就交給 `onReceive`，並把 # 拿掉。
 * - 直接打開而且還有一天內沒收的（新分頁被擋住）：先問 `ask`，好了才交給 `onReceive`。
 *
 *   <HandoffInbox tool={TOOL_ID} ask="…" onReceive={async (text) => '收到了什麼' | null} />
 *
 * `onReceive` 回傳通知的文字；看不懂的內容回傳 null（不通知）。送來的是圖時改用 `onHandoff`，拿到整份交接資料。
 */
import { useEffect, useRef, useState } from 'react';
import { type Handoff, readHandoffId, takeHandoff, waitHandoff } from '@/core/handoff';
import { getTool } from '@/registry';
import { useConfirm } from './Dialog';
import { Notice } from './Notice';
import { useToast } from './Toast';

/** 開發模式會跑兩次 effect，一個工具一次就好 */
const started = new Set<string>();

export function HandoffInbox({
  tool,
  ask,
  onReceive,
  onHandoff,
}: {
  tool: string;
  ask: string;
  /** 送來的是文字 */
  onReceive?: (text: string) => string | null;
  /** 送來的是圖這一類的檔案 */
  onHandoff?: (h: Handoff) => string | null | Promise<string | null>;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const [waiting, setWaiting] = useState(false);
  const receive = useRef({ onReceive, onHandoff });
  receive.current = { onReceive, onHandoff };
  useEffect(() => {
    if (started.has(tool)) return;
    started.add(tool);
    const apply = async (h: Handoff, first: boolean) => {
      const from = getTool(h.from)?.name ?? '別的工具';
      if (
        first &&
        !(await confirm({
          title: `「${from}」送來了東西，要接收嗎？`,
          description: ask,
          confirmLabel: '接收',
          cancelLabel: '不用',
        }))
      )
        return;
      const { onReceive: asText, onHandoff: asFile } = receive.current;
      let title: string | null = null;
      try {
        title = asFile ? await asFile(h) : (asText?.(await h.blob.text()) ?? null);
      } catch {
        toast({ title: `「${from}」送來的東西讀不了`, tone: 'danger' });
      }
      if (title) toast({ title, tone: 'success' });
    };
    void (async () => {
      const id = readHandoffId(location.hash);
      if (!id) {
        const h = await takeHandoff(tool);
        if (h) await apply(h, true);
        return;
      }
      try {
        history.replaceState(history.state, '', `${location.pathname}${location.search}`);
      } catch {
        /* 改不了網址就算了 */
      }
      setWaiting(true);
      const r = await waitHandoff(tool, id);
      setWaiting(false);
      if (r.status === 'ok') await apply(r.handoff, false);
      else
        toast({
          title: '沒有收到送來的東西',
          description: '請回到原本的分頁再送一次。',
          tone: 'warning',
          duration: 10_000,
        });
    })();
  }, [tool, ask, confirm, toast]);
  return waiting ? <Notice tone="progress">正在接收…</Notice> : null;
}
