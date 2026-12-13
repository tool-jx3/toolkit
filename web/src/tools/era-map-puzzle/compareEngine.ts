/**
 * 兩圖比較（規格 F107、F108、3.15）：A、B 兩張地圖疊在一起看。
 * - 滑桿對照：左邊是 A、右邊是 B，分界線跟著滑桿或在圖上拖曳；
 * - 半透明疊合：B 疊在 A 上，滑桿調 B 的濃度；
 * - 並排：兩張並排（窄畫面上下排）。
 * 另有「標出路線」：換成解答圖（路線上的牌加框、標順序）。
 *
 * 工具裡的「兩圖比較」與匯出的對照頁（解開之後的 HTML）用同一份：mountCompare 原樣放進 HTML（`fn.toString()`），
 * 所以**不可以用到函式外面的任何東西**；圖片網址與文字從 cfg 帶入。回傳拆掉事件的函式（工具的對話框關掉時用）。
 */

export interface CompareLabels {
  /** 滑桿的無障礙名稱：滑桿對照、半透明疊合 */
  rangeWipe: string;
  rangeFade: string;
  /** 滑桿旁的數值（參數是 %） */
  value: string;
}

export interface CompareConfig {
  /** 一般的地圖 A、B 與解答圖 A、B 的網址 */
  sheets: [string, string];
  keys: [string, string] | null;
  labels: CompareLabels;
}

export function mountCompare(root: HTMLElement, cfg: CompareConfig): () => void {
  const partOf = (name: string): HTMLElement | null => root.querySelector(`[data-ec="${name}"]`);
  const stage = partOf('stage') as HTMLElement;
  const imgA = partOf('a') as HTMLImageElement;
  const imgB = partOf('b') as HTMLImageElement;
  const slider = partOf('range') as HTMLInputElement;
  const out = partOf('val');
  const route = partOf('route') as HTMLInputElement | null;
  const modes = root.querySelectorAll('[data-ec-mode]');
  let mode = 'wipe';
  let off: (() => void)[] = [];
  const on = (
    el: EventTarget,
    type: string,
    fn: (e: Event) => void,
    opt?: AddEventListenerOptions,
  ) => {
    el.addEventListener(type, fn, opt);
    off.push(() => {
      el.removeEventListener(type, fn, opt);
    });
  };
  const paint = () => {
    const v = Number(slider.value);
    stage.setAttribute('data-mode', mode);
    imgB.style.clipPath = mode === 'wipe' ? `inset(0 0 0 ${v}%)` : '';
    imgB.style.opacity = mode === 'fade' ? String(v / 100) : '';
    stage.style.setProperty('--ec-cut', `${v}%`);
    slider.setAttribute(
      'aria-label',
      mode === 'fade' ? cfg.labels.rangeFade : cfg.labels.rangeWipe,
    );
    if (out) out.textContent = cfg.labels.value.replace('{0}', String(v));
    Array.prototype.forEach.call(modes, (b: HTMLElement) => {
      b.setAttribute('aria-checked', String(b.getAttribute('data-ec-mode') === mode));
      b.tabIndex = b.getAttribute('data-ec-mode') === mode ? 0 : -1;
    });
  };
  const pick = (m: string) => {
    mode = m;
    paint();
  };
  Array.prototype.forEach.call(modes, (b: HTMLElement, i: number) => {
    on(b, 'click', () => {
      pick(b.getAttribute('data-ec-mode') || 'wipe');
    });
    /* 單選鈕群組：方向鍵換選項 */
    on(b, 'keydown', (ev) => {
      const e = ev as KeyboardEvent;
      const d =
        e.key === 'ArrowRight' || e.key === 'ArrowDown'
          ? 1
          : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
            ? -1
            : 0;
      if (!d) return;
      e.preventDefault();
      const next = modes[(i + d + modes.length) % modes.length] as HTMLElement;
      pick(next.getAttribute('data-ec-mode') || 'wipe');
      next.focus();
    });
  });
  on(slider, 'input', paint);
  /* 在圖上拖曳：換分界線（或 B 的濃度） */
  let dragging = -1;
  const at = (e: PointerEvent) => {
    const r = stage.getBoundingClientRect();
    const u = Math.min(1, Math.max(0, (e.clientX - r.left) / (r.width || 1)));
    slider.value = String(Math.round(u * 100));
    paint();
  };
  on(stage, 'pointerdown', (ev) => {
    const e = ev as PointerEvent;
    if (mode === 'side' || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    dragging = e.pointerId;
    try {
      stage.setPointerCapture(e.pointerId);
    } catch (_) {
      /* 已經放開 */
    }
    at(e);
  });
  on(stage, 'pointermove', (ev) => {
    const e = ev as PointerEvent;
    if (e.pointerId === dragging) at(e);
  });
  const stop = (ev: Event) => {
    if ((ev as PointerEvent).pointerId === dragging) dragging = -1;
  };
  on(stage, 'pointerup', stop);
  on(stage, 'pointercancel', stop);
  const setImages = () => {
    const keyed = !!(route?.checked && cfg.keys);
    const list = keyed && cfg.keys ? cfg.keys : cfg.sheets;
    imgA.src = list[0];
    imgB.src = list[1];
  };
  if (route) on(route, 'change', setImages);
  setImages();
  paint();
  return () => {
    off.forEach((f) => {
      f();
    });
    off = [];
  };
}
