/**
 * 等這個元件的下一次畫面更新（commit）：背景工作（例如加圖、存圖）改了內容之後，等父元件把新的 props 傳下來再讀。
 * 專案選單、匯出面板等完 `pageImageSaves()` 之後用（2026-12-10，沒有對話框的加圖）：工具常把 getData、getFiles、onExport
 * 寫成讀當下畫面的閉包（例如有圖時才給 getFiles），按下時那一份是加圖前的。
 *
 * ```ts
 * const nextCommit = useNextCommit();
 * const latest = useRef(props); latest.current = props;
 * await work.settled(); await nextCommit(); latest.current.getData();
 * ```
 * 在這次更新的 effect（useEffect）裡才結束：同一次與之前的更新裡別的元件的 effect（例如依新內容開始重畫、讀圖）都已經跑過。
 * 元件卸載時，還在等的也結束（不會一直等下去）。
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export function useNextCommit(): () => Promise<void> {
  const [, setTick] = useState(0);
  const waiters = useRef<(() => void)[]>([]);
  const release = () => {
    const list = waiters.current;
    waiters.current = [];
    for (const f of list) f();
  };
  /* 每次 commit 都檢查（沒有等的時候什麼都不做） */
  useEffect(() => {
    if (waiters.current.length) release();
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只在卸載時放掉還在等的
  useEffect(() => release, []);
  return useCallback(
    () =>
      new Promise<void>((resolve) => {
        waiters.current.push(resolve);
        setTick((t) => t + 1);
      }),
    [],
  );
}
