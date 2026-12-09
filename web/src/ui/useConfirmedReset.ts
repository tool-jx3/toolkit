/**
 * 需要確認的重設（「全部重來」）：先用共用的確認對話框詢問，同意才執行。
 *
 * ```ts
 * const confirmReset = useConfirmedReset();
 * <Button onClick={() => confirmReset(() => { resetToolStore(useSettings); usePreview.getState().reset(); })}>全部重來</Button>
 * ```
 * 回傳 true 表示已重設。第二個參數（選填，2026-12-09）是這一次的確認對話框另外的選項，例如 `{ returnFocus }`
 * （從選單項目問的時候傳選單鈕，關閉後焦點回到它）。
 */
import { type ConfirmOptions, useConfirm } from './Dialog';

export function useConfirmedReset(options: Partial<ConfirmOptions> = {}) {
  const confirm = useConfirm();
  return async (onReset: () => void, extra: Partial<ConfirmOptions> = {}): Promise<boolean> => {
    const ok = await confirm({
      title: '全部重來？',
      description: '所有設定會回到一開始的樣子，這個動作無法復原。',
      confirmLabel: '全部重來',
      danger: true,
      ...options,
      ...extra,
    });
    if (ok) onReset();
    return ok;
  };
}
