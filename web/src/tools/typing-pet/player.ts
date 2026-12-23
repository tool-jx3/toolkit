/**
 * 會跟著打字的桌寵：網頁內的試玩、網頁版、OBS 版用同一份程式（`mountedHtml` 用 toString() 放進 HTML，
 * 所以這個函式裡不可以用到外面的東西；鍵名的對照表從 config 帶進來）。
 */
export interface PetConfig {
  mode: 'page' | 'obs';
  /** page：聽整頁的按鍵；試玩只聽自己裡面的 */
  global: boolean;
  /** 前三張是平常、左手、右手 */
  acts: { name: string; key: string; trigger: string; src?: string }[];
  /** 反應停多久（毫秒） */
  stay: number;
  /** 0～3 */
  hop: number;
  count: boolean;
  auto: boolean;
  port: number;
  back: string;
  /** KeyboardEvent.code → 鍵名 */
  codes: Record<string, string>;
  /** Windows 虛擬鍵碼 → 鍵名（OBS 版） */
  vk: Record<number, string>;
  labels: Record<string, string>;
  /** 試玩：直接畫在畫布上（匯出的用 src 的圖） */
  paint?: (canvas: HTMLCanvasElement, act: number, seconds: number) => void;
}
export interface PetHandle {
  destroy(): void;
}

export function mountPet(root: HTMLElement, o: PetConfig): PetHandle {
  const MODS = ['Ctrl', 'Alt', 'Shift'];
  const TYPE_MS = 140;
  const IDLE_MS = 30000;
  const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const obs = o.mode === 'obs';
  const make = (tag: string, cls: string, text = '') => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  root.replaceChildren();
  root.classList.add('tp');
  const stage = make('div', 'tp-stage');
  const pet = make('div', 'tp-pet');
  stage.append(pet);
  root.append(stage);
  let canvas: HTMLCanvasElement | null = null;
  const pics: HTMLElement[] = [];
  if (o.paint) {
    canvas = make('canvas', 'tp-pic tp-on') as HTMLCanvasElement;
    canvas.width = 1200;
    canvas.height = 750;
    pet.append(canvas);
  } else
    for (const a of o.acts) {
      const i = make('img', 'tp-pic') as HTMLImageElement;
      i.alt = '';
      i.src = a.src || '';
      pics.push(i);
      pet.append(i);
    }

  let now = 0;
  let since = performance.now();
  let count = 0;
  let side = 1;
  let back = 0;
  let idle = 0;
  let dead = false;
  const held = new Set<string>();
  const mods = new Set<string>();
  const total = make('p', 'tp-count');
  const show = (i: number) => {
    pics[now]?.classList.remove('tp-on');
    now = i;
    since = performance.now();
    pics[i]?.classList.add('tp-on');
    root.dataset.act = o.acts[i]?.name || '';
  };
  const hold = (ms: number) => {
    clearTimeout(back);
    back = window.setTimeout(() => show(0), ms);
  };
  const jump = () => {
    if (!o.hop || quiet || !pet.animate) return;
    const y = o.hop * 1.2;
    const s = o.hop * 0.012;
    pet.animate(
      [
        { transform: `scaleY(${1 - s})` },
        { transform: `translateY(-${y}%) scaleY(${1 + s})` },
        { transform: 'none' },
      ],
      { duration: 240, easing: 'ease-out' },
    );
  };
  const find = (t: string) => o.acts.findIndex((a, i) => i > 2 && !!t && a.trigger === t);
  const react = (i: number) => {
    show(i);
    hold(o.stay);
    jump();
  };
  /** 按下一個鍵；回傳觸發了哪一張（沒有就是 -1） */
  const down = (name: string, id: string): number => {
    if (held.has(id)) return -1;
    held.add(id);
    count++;
    if (o.count) total.textContent = (o.labels.count || '').replace('{n}', count.toLocaleString());
    clearTimeout(idle);
    idle = window.setTimeout(() => {
      const i = find('Idle');
      if (i > 0) {
        clearTimeout(back);
        show(i);
      }
    }, IDLE_MS);
    const chord = MODS.filter((m) => mods.has(m) && m !== name);
    if (MODS.includes(name)) mods.add(name);
    let i = find([...chord, name].join('+'));
    /* 按著 Shift 打字、按 Enter 也算 */
    if (i < 0 && chord.length === 1 && chord[0] === 'Shift') i = find(name);
    if (i > 0) react(i);
    else {
      jump();
      /* 反應剛出來時先讓它演一下 */
      const busy = now > 2 && o.acts[now]?.trigger !== 'Idle';
      if (busy && performance.now() - since < Math.min(500, o.stay * 0.5)) return -1;
      side = 1 - side;
      show(1 + side);
      hold(TYPE_MS);
    }
    return i;
  };
  const up = (name: string, id: string) => {
    held.delete(id);
    mods.delete(name);
  };
  const free = () => {
    held.clear();
    mods.clear();
  };

  /* 自己打字 */
  let self = 0;
  let running = false;
  const step = () => {
    if (!running || dead) return;
    const r = Math.random();
    const picks = o.acts.length - 3;
    if (r < 0.03 && picks > 0) react(3 + Math.floor(Math.random() * picks));
    else {
      down('', 'self');
      held.delete('self');
    }
    const wait = r < 0.03 ? o.stay + 400 : r < 0.12 ? 900 + Math.random() * 1400 : 90 + r * 190;
    self = window.setTimeout(step, wait);
  };
  const run = (on: boolean) => {
    if (on === running) return;
    running = on;
    clearTimeout(self);
    if (on) self = window.setTimeout(step, 400);
  };

  const offs: (() => void)[] = [];
  const on = (t: EventTarget, type: string, fn: (e: never) => void) => {
    t.addEventListener(type, fn as EventListener);
    offs.push(() => t.removeEventListener(type, fn as EventListener));
  };
  let ws: WebSocket | null = null;
  if (obs) {
    root.classList.add('tp-obs');
    const note = make('p', 'tp-note', o.labels.waiting);
    root.append(note);
    const hide = window.setTimeout(() => note.remove(), 10000);
    offs.push(() => clearTimeout(hide));
    let again = 0;
    const connect = () => {
      if (dead) return;
      try {
        ws = new WebSocket(`ws://localhost:${o.port}/`);
      } catch {
        return;
      }
      ws.onopen = () => {
        note.remove();
        root.dataset.linked = 'yes';
        run(false);
      };
      ws.onmessage = (e) => {
        let m: Record<string, unknown>;
        try {
          m = JSON.parse(String(e.data));
        } catch {
          return;
        }
        const type = m.event_type;
        const name = o.vk[Number(m.rawcode)] || '';
        if (type === 'key_pressed') down(name, `k${m.keycode}`);
        else if (type === 'key_released') up(name, `k${m.keycode}`);
        else if (type === 'mouse_pressed') down(`Mouse${m.button}`, `m${m.button}`);
        else if (type === 'mouse_released') up('', `m${m.button}`);
      };
      ws.onclose = () => {
        free();
        delete root.dataset.linked;
        if (dead) return;
        run(o.auto);
        again = window.setTimeout(connect, 2000);
      };
    };
    offs.push(() => clearTimeout(again));
    if (o.auto) run(true);
    connect();
  } else {
    if (o.back) stage.style.background = o.back;
    const box = make('textarea', 'tp-text') as HTMLTextAreaElement;
    box.rows = 2;
    box.placeholder = o.labels.type || '';
    box.setAttribute('aria-label', o.labels.type || '');
    const bar = make('div', 'tp-bar');
    const auto = make('button', 'tp-btn', o.labels.auto) as HTMLButtonElement;
    auto.type = 'button';
    auto.setAttribute('aria-pressed', 'false');
    on(auto, 'click', () => {
      run(!running);
      auto.setAttribute('aria-pressed', String(running));
    });
    bar.append(auto);
    if (o.count) {
      total.textContent = (o.labels.count || '').replace('{n}', '0');
      bar.append(total);
    }
    const list = make('div', 'tp-list');
    o.acts.forEach((a, i) => {
      if (i < 3) return;
      const b = make('button', 'tp-btn', a.name || String(i - 2)) as HTMLButtonElement;
      b.type = 'button';
      if (a.key) b.append(make('kbd', 'tp-key', a.key));
      on(b, 'click', () => react(i));
      list.append(b);
    });
    root.append(box, bar, list);
    const from = o.global ? document : root;
    on(from, 'keydown', (e: KeyboardEvent) => {
      if (e.repeat) return;
      const name = o.codes[e.code] || '';
      /* 用鍵盤按下面的按鈕不算打字 */
      if ((e.target as HTMLElement).tagName === 'BUTTON' && /^(Enter|Space|Tab)$/.test(name))
        return;
      const i = down(name, e.code || e.key);
      if (i > 0 && (/^F\d/.test(name) || (e.ctrlKey && /^[BDEFGHJKLOPRSU]$/.test(name))))
        e.preventDefault();
    });
    on(from, 'keyup', (e: KeyboardEvent) => up(o.codes[e.code] || '', e.code || e.key));
    on(window, 'blur', free);
    const mouse = [1, 3, 2];
    on(stage, 'pointerdown', (e: PointerEvent) =>
      down(`Mouse${mouse[e.button] || 1}`, `m${e.button}`),
    );
    on(window, 'pointerup', (e: PointerEvent) => up('', `m${e.button}`));
    on(stage, 'contextmenu', (e: Event) => e.preventDefault());
  }

  let raf = 0;
  const frame = (t: number) => {
    if (dead) return;
    if (canvas) o.paint?.(canvas, now, quiet ? -1 : (t - since) / 1000);
    raf = requestAnimationFrame(frame);
  };
  show(0);
  if (canvas) raf = requestAnimationFrame(frame);
  return {
    destroy() {
      dead = true;
      running = false;
      cancelAnimationFrame(raf);
      for (const t of [back, idle, self]) clearTimeout(t);
      for (const f of offs) f();
      ws?.close();
      root.replaceChildren();
    },
  };
}

export const petCss = (s: string): string =>
  [
    `${s}{box-sizing:border-box;width:100%;max-width:820px;margin:0 auto;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:15px;line-height:1.6}`,
    `${s} *{box-sizing:border-box}`,
    `${s} .tp-stage{overflow:hidden;border-radius:12px;background:#eef1f7;touch-action:manipulation;cursor:pointer}`,
    `${s} .tp-pet{position:relative;width:100%;aspect-ratio:8/5;transform-origin:50% 100%}`,
    `${s} .tp-pic{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;opacity:0;-webkit-user-drag:none;user-select:none}`,
    `${s} .tp-on{opacity:1}`,
    `${s} .tp-text{display:block;width:100%;margin:12px 0 0;padding:10px 12px;border:1px solid #8b92a0;border-radius:9px;background:transparent;color:inherit;font:inherit;font-size:16px;resize:vertical}`,
    `${s} .tp-bar,${s} .tp-list{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 0 0}`,
    `${s} .tp-count{margin:0;font-variant-numeric:tabular-nums}`,
    `${s} .tp-btn{display:inline-flex;min-height:36px;align-items:center;gap:8px;padding:4px 12px;border:1px solid #8b92a0;border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px;cursor:pointer}`,
    `${s} .tp-btn:hover{background:rgba(127,135,155,.18)}`,
    `${s} .tp-btn[aria-pressed=true]{border-color:#3b6fd6;background:#3b6fd6;color:#fff}`,
    `${s} .tp-key{padding:0 6px;border-radius:5px;background:rgba(127,135,155,.22);font:inherit;font-size:12px}`,
    `${s} :focus-visible{outline:3px solid #6f9bff;outline-offset:2px}`,
    `${s}.tp-obs{position:fixed;inset:0;max-width:none}`,
    `${s}.tp-obs .tp-stage,${s}.tp-obs .tp-pet{height:100%;border-radius:0;background:transparent;aspect-ratio:auto;cursor:default}`,
    `${s} .tp-note{position:fixed;top:8px;left:8px;margin:0;padding:6px 12px;border-radius:8px;background:rgba(20,22,28,.85);color:#fff;font-size:16px}`,
  ].join('\n');
