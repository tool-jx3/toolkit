/**
 * 同時開了好幾個 GM 分頁時，由哪一個送畫面給玩家視窗：最後被操作（拿到焦點）的那一個。
 * 用 Web Locks：拿著鎖的分頁送；別的分頁拿到焦點時搶過去（steal），關掉時自動交給下一個。
 * 沒有 Web Locks 的瀏覽器：每個分頁都送（內容一樣，只是多送）。
 */

export function claimPlayerWindow(topic: string, onChange: (leading: boolean) => void): () => void {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  if (!locks?.request) {
    onChange(true);
    return () => onChange(false);
  }
  const name = `trpg-toolkit:${topic}:player`;
  let leading = false;
  let over = false;
  let release: (() => void) | null = null;
  const queue = new AbortController();
  const set = (on: boolean) => {
    if (leading === on) return;
    leading = on;
    onChange(on);
  };
  /** 已經在排隊（同時只排一個） */
  let waiting = false;
  const ask = (steal: boolean) => {
    if (over || (!steal && waiting)) return;
    if (!steal) waiting = true;
    const held = () => {
      if (!steal) waiting = false;
      if (over) return undefined;
      set(true);
      return new Promise<void>((done) => {
        release = done;
      });
    };
    const lost = () => {
      release = null;
      set(false);
      /* 被搶走：排隊，搶走的那個分頁關掉時再接手 */
      ask(false);
    };
    (steal
      ? locks.request(name, { steal: true }, held)
      : locks.request(name, { signal: queue.signal }, held)
    ).then(undefined, lost);
  };
  const onFocus = () => {
    if (!leading) ask(true);
  };
  window.addEventListener('focus', onFocus);
  ask(document.hasFocus());
  return () => {
    over = true;
    window.removeEventListener('focus', onFocus);
    queue.abort();
    release?.();
    set(false);
  };
}
