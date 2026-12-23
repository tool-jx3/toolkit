/** 在暗處用燈照（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
export interface LightConfig {
  title: string;
  intro: string;
  done: string;
  width: number;
  height: number;
  scene: string;
  marks: string;
  tint: string;
  radius: number;
  dim: number;
  count: boolean;
  flicker: boolean;
  /** 位置與大小：看有沒有照到 */
  spots: { x: number; y: number; r: number; note: string }[];
  labels: Record<string, string>;
}
export function mountLight(root: HTMLElement, cfg: LightConfig): { destroy(): void } {
  const T = cfg.labels;
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  root.replaceChildren();
  root.className = 'pz';
  const timers: number[] = [];
  const cover = make('div', 'pz-cover');
  if (cfg.title) cover.append(make('h1', 'pz-title', cfg.title));
  if (cfg.intro) cover.append(make('p', 'pz-text', cfg.intro));
  const go = make('button', 'pz-btn pz-go', T.start);
  go.type = 'button';
  cover.append(go);
  root.append(cover);
  go.addEventListener('click', () => {
    cover.remove();
    play();
  });
  const play = () => {
    const board = make('div', 'lr-board');
    board.tabIndex = 0;
    board.setAttribute('role', 'application');
    board.setAttribute('aria-label', T.board ?? '');
    board.style.aspectRatio = `${cfg.width} / ${cfg.height}`;
    const image = (src: string, cls: string) => {
      const i = make('img', cls);
      i.src = src;
      i.alt = '';
      i.draggable = false;
      return i;
    };
    const dark = image(cfg.scene, 'lr-dark');
    dark.style.opacity = String(cfg.dim / 100);
    const lit = make('div', 'lr-lit');
    const tint = make('div', 'lr-tint');
    tint.style.background = cfg.tint;
    lit.append(image(cfg.scene, ''), tint, image(cfg.marks, ''));
    board.append(dark, lit);
    const status = make('p', 'pz-status', T.hint);
    status.setAttribute('role', 'status');
    const list = make('ul', 'lr-list');
    const found = cfg.spots.map(() => false);
    const held = cfg.spots.map(() => 0);
    root.append(board, status, list);
    let x = cfg.width / 2;
    let y = cfg.height / 2;
    let size = cfg.radius;
    const place = () => {
      const k = board.clientWidth / cfg.width;
      const m = `radial-gradient(circle ${(size * k).toFixed(1)}px at ${(x * k).toFixed(1)}px ${(y * k).toFixed(1)}px, #000 45%, rgba(0,0,0,.55) 74%, transparent 100%)`;
      lit.style.maskImage = m;
      lit.style.setProperty('-webkit-mask-image', m);
    };
    const move = (nx: number, ny: number) => {
      x = Math.min(cfg.width, Math.max(0, nx));
      y = Math.min(cfg.height, Math.max(0, ny));
      place();
    };
    const follow = (e: PointerEvent) => {
      const b = board.getBoundingClientRect();
      move(
        ((e.clientX - b.left) / b.width) * cfg.width,
        ((e.clientY - b.top) / b.height) * cfg.height,
      );
    };
    board.addEventListener('pointermove', follow);
    board.addEventListener('pointerdown', follow);
    board.addEventListener('keydown', (e) => {
      const by = e.shiftKey ? 80 : 24;
      const d: Record<string, [number, number]> = {
        ArrowLeft: [-by, 0],
        ArrowRight: [by, 0],
        ArrowUp: [0, -by],
        ArrowDown: [0, by],
      };
      const m = d[e.key];
      if (!m) return;
      e.preventDefault();
      move(x + m[0], y + m[1]);
    });
    const tick = () => {
      if (cfg.flicker) {
        size = cfg.radius * (0.94 + Math.random() * 0.1);
        place();
      }
      let news = false;
      cfg.spots.forEach((s, i) => {
        if (found[i]) return;
        /* 燈停在上面半秒才算找到 */
        if (Math.hypot(s.x - x, s.y - y) < cfg.radius * 0.55 + s.r * 0.35) held[i] = held[i]! + 1;
        else held[i] = 0;
        if (held[i]! < 5) return;
        found[i] = true;
        news = true;
        if (s.note) list.append(make('li', '', s.note));
      });
      if (!news) return;
      const n = found.filter(Boolean).length;
      const all = n === found.length;
      const count = (T.found ?? '')
        .replace('{n}', String(n))
        .replace('{all}', String(found.length));
      status.textContent = all && cfg.done ? cfg.done : cfg.count ? count : '';
      if (all) root.dataset.done = '1';
    };
    timers.push(window.setInterval(tick, 100));
    window.addEventListener('resize', place);
    stop = () => window.removeEventListener('resize', place);
    place();
    board.focus({ preventScroll: true });
  };
  let stop = () => {};
  return {
    destroy() {
      for (const t of timers) clearInterval(t);
      stop();
    },
  };
}
