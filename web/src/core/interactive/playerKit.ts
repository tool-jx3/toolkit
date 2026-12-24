/**
 * 玩家 HTML 的互動程式共用的小工具（2026-12-23，滑塊機關、石板機關、旋律謎題、棋局、秘匿信封、天平謎題）：建立元素、按鈕、
 * 開始與結束的畫面（可以有開場圖）、倒數。樣式用 `playerCss` 的 `pz-` 類別。
 *
 * 自給自足的函式：匯出時當 `mountedHtml` 的 `libs` 用 `toString()` 放進 HTML（`libs: { kit: playerKit }`），
 * 試玩時用 `withKit(mount)`。裡面不可以用到函式外面的東西。
 */
export function playerKit(
  root: HTMLElement,
  o: {
    title: string;
    accent: string;
    labels: Record<string, string>;
    /** 開場圖（`openingSvg`）；空字串或不給＝不放 */
    opening?: string;
  },
) {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const button = (cls: string, text: string, go: () => void) => {
    const b = make('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', go);
    return b;
  };
  /** 介面文字；{名稱} 換成值 */
  const say = (key: string, v: Record<string, string | number> = {}) =>
    (o.labels[key] ?? '').replace(/\{(\w+)\}/g, (_, n: string) => String(v[n] ?? ''));
  const live = (cls = 'pz-status') => {
    const p = make('p', cls);
    p.setAttribute('role', 'status');
    return p;
  };
  let timers: number[] = [];
  const later = (ms: number, fn: () => void) => {
    timers.push(window.setTimeout(fn, ms));
  };
  const clear = () => {
    for (const t of timers) {
      clearTimeout(t);
      clearInterval(t);
    }
    timers = [];
  };
  /** 清空、換一個畫面 */
  const fresh = () => {
    clear();
    root.replaceChildren();
    root.className = 'pz';
    root.style.setProperty('--pz-accent', o.accent);
  };
  /** 開始（kind 不給）或結束的畫面 */
  const cover = (text: string, actions: HTMLElement[], kind?: 'win' | 'lose') => {
    fresh();
    const box = make('div', o.opening ? 'pz-cover pz-scene' : 'pz-cover');
    if (o.opening) {
      const art = make('div', 'pz-art');
      art.innerHTML = o.opening;
      box.append(art);
    }
    if (!kind && o.title) box.append(make('h1', 'pz-title', o.title));
    if (text) {
      const p = make('p', 'pz-text', text);
      if (kind) p.setAttribute('role', 'status');
      box.append(p);
    }
    if (kind) box.dataset.result = kind;
    box.append(...actions);
    root.append(box);
    if (kind) actions[0]?.focus();
    return box;
  };
  /** 倒數（秒）：字寫進 el，時間到呼叫 end */
  const countdown = (el: HTMLElement, seconds: number, end: () => void) => {
    const stop = Date.now() + seconds * 1000;
    const tick = () => {
      const s = Math.max(0, Math.ceil((stop - Date.now()) / 1000));
      el.textContent = say('time', {
        t: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`,
      });
      if (!s) end();
    };
    timers.push(window.setInterval(tick, 250));
    tick();
  };
  return { make, button, say, live, later, clear, fresh, cover, countdown };
}
export type PlayerKit = typeof playerKit;
export interface PlayerLibs {
  kit: PlayerKit;
}

/** 試玩：把 kit 接給互動程式（`<MountedPlay mount={…}>`；放在模組最外層，不要每次重做） */
export const withKit =
  <C>(mount: (root: HTMLElement, config: C, libs: PlayerLibs) => { destroy(): void }) =>
  (root: HTMLElement, config: C): { destroy(): void } =>
    mount(root, config, { kit: playerKit });
