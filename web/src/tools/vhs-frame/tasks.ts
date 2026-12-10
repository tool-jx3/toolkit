/** 讓出執行緒（一個新的工作；不像 setTimeout 連續呼叫時會被拉長到 4 ms）。主執行緒的分段畫與 Worker 的逐格算都用。 */
export const nextTask = (): Promise<void> =>
  new Promise((resolve) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = () => {
      ch.port1.close();
      resolve();
    };
    ch.port2.postMessage(null);
  });
