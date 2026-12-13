/**
 * 玩家 HTML 的程式（規格 F100、F115、3.13）：地圖的縮放與拖曳、點牌看內容、UV 燈的切換、提示一段一段打開、
 * 號碼鎖與開鎖的演出。
 *
 * mountPlayer 會原樣放進 HTML（`fn.toString()`），所以**不可以用到函式外面的任何東西**（import、模組層的常數與函式）；
 * 型別可以放在外面（編譯時拿掉）。文字、加密的內容、設定都從 cfg 帶入；演出的函式（reveal.ts 的 playReveal）從參數帶入。
 * 畫面的骨架由 playerHtml.ts 產生，這裡用 data-ep 屬性找元素、掛上行為。使用者的文字一律用 textContent。
 *
 * 號碼鎖：號碼照答案欄的規則整理（全形轉半形、去空白、去掉數字之間的連字號），位數不對先擋下；
 * PBKDF2-SHA256 → AES-GCM 256 解開加密的結局（參數同 lock.ts）。這只是演出，不是保密。
 */
import type { EffectKind } from './model';
import type { RevealOptions } from './reveal';

export interface PlayerLabels {
  /** 縮放比例的顯示（參數是 %） */
  zoom: string;
  /** 位數不對 */
  length: string;
  /** 號碼不對 */
  wrong: string;
  /** 瀏覽器沒有 Web Crypto */
  noCrypto: string;
  checking: string;
  /** 開了（訊息列） */
  opened: string;
  /** 演出上面的一行 */
  revealHead: string;
  close: string;
}

export interface PlayerConfig {
  /** 號碼的位數 */
  n: number;
  /** 加密的結局（沒有號碼鎖時 null） */
  lock: { salt: string; iv: string; data: string; iterations: number } | null;
  effect: EffectKind;
  /** 縮放的上限（倍） */
  maxZoom: number;
  /** UV 燈（第三批；那一位沒有隱形訊息時 null）：開著時下面那一列寫 read，關掉時回到 idle */
  uv?: { read: string; idle: string } | null;
  labels: PlayerLabels;
}

export function mountPlayer(
  root: HTMLElement,
  cfg: PlayerConfig,
  reveal: (host: HTMLElement, o: RevealOptions) => HTMLElement,
): void {
  const part = (name: string): HTMLElement | null => root.querySelector(`[data-ep="${name}"]`);
  const fill = (tpl: string, v: string | number): string => tpl.replace('{0}', String(v));

  /* ---------- 地圖：縮放與拖曳 ---------- */
  const view = part('view') as HTMLElement;
  const layer = part('layer') as HTMLElement;
  const zval = part('zval');
  let z = 1;
  /* 平移量是 view 寬高的比例（視窗大小改變時位置不跑掉） */
  let rx = 0;
  let ry = 0;
  const within = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
  const apply = () => {
    const minR = 1 - z;
    rx = within(rx, minR, 0);
    ry = within(ry, minR, 0);
    const w = view.clientWidth;
    const h = view.clientHeight;
    layer.style.transform = `translate(${rx * w}px,${ry * h}px) scale(${z})`;
    view.classList.toggle('is-zoomed', z > 1.001);
    if (zval) zval.textContent = fill(cfg.labels.zoom, Math.round(z * 100));
  };
  /* 以 view 裡的 (px, py) 為中心縮放 */
  const zoomAt = (next: number, px: number, py: number) => {
    const w = view.clientWidth || 1;
    const h = view.clientHeight || 1;
    const nz = within(next, 1, cfg.maxZoom);
    rx = (px - ((px - rx * w) * nz) / z) / w;
    ry = (py - ((py - ry * h) * nz) / z) / h;
    z = nz;
    apply();
  };
  const center = (k: number) => {
    zoomAt(z * k, view.clientWidth / 2, view.clientHeight / 2);
  };
  const local = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = view.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const bind = (name: string, fn: () => void) => {
    const el = part(name);
    if (el) el.addEventListener('click', fn);
  };
  bind('zin', () => {
    center(1.5);
  });
  bind('zout', () => {
    center(1 / 1.5);
  });
  bind('zfit', () => {
    z = 1;
    rx = 0;
    ry = 0;
    apply();
  });
  /* 滾輪：放大之後才接管（或觸控板的捏合＝Ctrl＋滾輪）；整張時照常捲動頁面 */
  view.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && z <= 1.001) return;
      e.preventDefault();
      const p = local(e);
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? view.clientHeight : 1;
      zoomAt(z * Math.exp(within(-e.deltaY * unit * 0.002, -0.5, 0.5)), p[0], p[1]);
    },
    { passive: false },
  );
  const pointers: Record<string, [number, number]> = {};
  const count = () => Object.keys(pointers).length;
  let drag: { x: number; y: number; rx: number; ry: number; moved: boolean } | null = null;
  let pinch: { d: number; z: number; cx: number; cy: number } | null = null;
  let swallow = false;
  const gap = (): number => {
    const p = Object.keys(pointers).map((k) => pointers[k]);
    return Math.max(1, Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]));
  };
  view.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointers[String(e.pointerId)] = local(e);
    if (count() === 2) {
      const ks = Object.keys(pointers);
      const a = pointers[ks[0]];
      const b = pointers[ks[1]];
      pinch = { d: gap(), z: z, cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2 };
      drag = null;
      swallow = true;
      return;
    }
    if (z <= 1.001) return;
    const p = local(e);
    drag = { x: p[0], y: p[1], rx: rx, ry: ry, moved: false };
  });
  view.addEventListener('pointermove', (e) => {
    const key = String(e.pointerId);
    if (!(key in pointers)) return;
    pointers[key] = local(e);
    if (pinch && count() === 2) {
      const next = pinch.z * (gap() / pinch.d);
      const cz = z;
      zoomAt(next, pinch.cx, pinch.cy);
      if (cz !== z) view.classList.add('is-dragging');
      return;
    }
    if (!drag) return;
    const p = pointers[key];
    const dx = p[0] - drag.x;
    const dy = p[1] - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      swallow = true;
      try {
        view.setPointerCapture(e.pointerId);
      } catch (_) {
        /* 已經放開的指標 */
      }
      view.classList.add('is-dragging');
    }
    rx = drag.rx + dx / (view.clientWidth || 1);
    ry = drag.ry + dy / (view.clientHeight || 1);
    apply();
  });
  const release = (e: PointerEvent) => {
    delete pointers[String(e.pointerId)];
    if (count() < 2) pinch = null;
    if (!count()) {
      drag = null;
      view.classList.remove('is-dragging');
    }
  };
  view.addEventListener('pointerup', release);
  view.addEventListener('pointercancel', release);
  /* 拖曳、捏合之後的那一下 click 不算點牌 */
  view.addEventListener(
    'click',
    (e) => {
      if (!swallow) return;
      swallow = false;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
  view.addEventListener('dblclick', (e) => {
    if ((e.target as HTMLElement).closest('[data-ep-spot]')) return;
    const p = local(e);
    if (z > 1.001) {
      z = 1;
      rx = 0;
      ry = 0;
      apply();
    } else zoomAt(2.5, p[0], p[1]);
  });
  view.addEventListener('keydown', (e) => {
    if (e.target !== view || e.altKey || e.ctrlKey || e.metaKey) return;
    const step = 0.08;
    if (e.key === '+' || e.key === '=') center(1.25);
    else if (e.key === '-') center(0.8);
    else if (e.key === '0') {
      z = 1;
      rx = 0;
      ry = 0;
      apply();
    } else if (z > 1.001 && e.key === 'ArrowLeft') rx += step;
    else if (z > 1.001 && e.key === 'ArrowRight') rx -= step;
    else if (z > 1.001 && e.key === 'ArrowUp') ry += step;
    else if (z > 1.001 && e.key === 'ArrowDown') ry -= step;
    else return;
    e.preventDefault();
    apply();
  });
  if (typeof ResizeObserver === 'function') new ResizeObserver(apply).observe(view);
  apply();

  /* ---------- 點牌看內容 ---------- */
  const read = part('read');
  const spots = root.querySelectorAll('[data-ep-spot]');
  Array.prototype.forEach.call(spots, (spot: HTMLElement) => {
    spot.addEventListener('click', () => {
      Array.prototype.forEach.call(spots, (o: HTMLElement) => {
        o.setAttribute('aria-pressed', String(o === spot));
      });
      if (read) read.textContent = spot.getAttribute('aria-label') || '';
    });
    /* 鍵盤移到被放大藏起來的牌時，把它帶進畫面 */
    spot.addEventListener('focus', () => {
      if (z <= 1.001) return;
      const a = spot.getBoundingClientRect();
      const b = view.getBoundingClientRect();
      if (a.left < b.left || a.right > b.right)
        rx += (b.left + b.width / 2 - (a.left + a.width / 2)) / (b.width || 1);
      if (a.top < b.top || a.bottom > b.bottom)
        ry += (b.top + b.height / 2 - (a.top + a.height / 2)) / (b.height || 1);
      apply();
    });
  });

  /* ---------- UV 燈：疊上 UV 版的地圖（淡入淡出交給 CSS；減少動態時直接換） ---------- */
  const uvBtn = part('uvbtn');
  if (uvBtn && cfg.uv) {
    const uvText = cfg.uv;
    uvBtn.addEventListener('click', () => {
      const on = uvBtn.getAttribute('aria-pressed') !== 'true';
      uvBtn.setAttribute('aria-pressed', String(on));
      root.classList.toggle('is-uv', on);
      Array.prototype.forEach.call(spots, (o: HTMLElement) => {
        o.setAttribute('aria-pressed', 'false');
      });
      if (read) read.textContent = on ? uvText.read : uvText.idle;
    });
  }

  /* ---------- 提示：一段一段打開 ---------- */
  const hintButtons = root.querySelectorAll('[data-ep-hint]');
  Array.prototype.forEach.call(hintButtons, (btn: HTMLButtonElement, i: number) => {
    btn.addEventListener('click', () => {
      const body = document.getElementById(btn.getAttribute('aria-controls') || '');
      if (!body) return;
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      body.hidden = !open;
      const next = hintButtons[i + 1] as HTMLButtonElement | undefined;
      if (open && next) next.disabled = false;
    });
  });

  /* ---------- 號碼鎖 ---------- */
  const form = part('lock') as HTMLFormElement | null;
  const input = part('code') as HTMLInputElement | null;
  const go = part('go') as HTMLButtonElement | null;
  const msg = part('msg');
  const endBox = part('ending');
  const endingText = part('endingText');
  if (!form || !input || !msg || !cfg.lock) return;
  const lock = cfg.lock;
  const box = form;
  const codeField = input;
  const note = msg;
  const joiners = '-‐‑‒–—−ー';
  const tidy = (raw: string): string => {
    const chars = Array.from(raw.normalize('NFKC')).filter((c) => !/\s/.test(c));
    const out: string[] = [];
    chars.forEach((c, i) => {
      const between =
        joiners.indexOf(c) >= 0 &&
        /[0-9]/.test(out[out.length - 1] || '') &&
        /[0-9]/.test(chars[i + 1] || '');
      if (!between) out.push(c);
    });
    return out.join('');
  };
  const bytes = (b64: string): Uint8Array => {
    const s = atob(b64);
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  };
  const showEnding = (text: string) => {
    if (endingText) endingText.textContent = text;
    if (endBox) endBox.hidden = false;
    root.classList.add('is-open');
  };
  const focusEnding = () => {
    if (endBox) endBox.focus();
  };
  const play = (text: string) => {
    const Dlg = typeof HTMLDialogElement === 'function' ? document.createElement('dialog') : null;
    if (cfg.effect === 'none' || !Dlg || typeof Dlg.showModal !== 'function') {
      focusEnding();
      return;
    }
    const dlg = Dlg;
    const headId = `${root.id}-reveal`;
    dlg.className = `ep-dialog is-${cfg.effect}`;
    dlg.setAttribute('aria-labelledby', headId);
    reveal(dlg, {
      kind: cfg.effect,
      head: cfg.labels.revealHead,
      body: text,
      close: cfg.labels.close,
      headId: headId,
      onClose: () => {
        dlg.close();
      },
    });
    dlg.addEventListener('close', () => {
      dlg.remove();
      focusEnding();
    });
    root.appendChild(dlg);
    dlg.showModal();
  };
  box.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = tidy(codeField.value);
    codeField.value = code;
    if (!/^[0-9]+$/.test(code) || code.length !== cfg.n) {
      note.textContent = cfg.labels.length;
      return;
    }
    const subtle = window.crypto?.subtle;
    if (!subtle) {
      note.textContent = cfg.labels.noCrypto;
      return;
    }
    if (go) go.disabled = true;
    note.textContent = cfg.labels.checking;
    subtle
      .importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey'])
      .then((raw) =>
        subtle.deriveKey(
          {
            name: 'PBKDF2',
            hash: 'SHA-256',
            salt: bytes(lock.salt) as BufferSource,
            iterations: lock.iterations,
          },
          raw,
          { name: 'AES-GCM', length: 256 },
          false,
          ['decrypt'],
        ),
      )
      .then((key) =>
        subtle.decrypt(
          { name: 'AES-GCM', iv: bytes(lock.iv) as BufferSource },
          key,
          bytes(lock.data) as BufferSource,
        ),
      )
      .then((plain) => {
        const body = JSON.parse(new TextDecoder().decode(plain));
        const text = typeof body.text === 'string' ? body.text : '';
        box.hidden = true;
        note.textContent = cfg.labels.opened;
        showEnding(text);
        play(text);
      })
      .catch(() => {
        note.textContent = cfg.labels.wrong;
        codeField.select();
      })
      .then(() => {
        if (go) go.disabled = false;
      });
  });
}
