/** 玩家自己點的賓果卡。整個函式會用 toString() 放進匯出的 HTML，所以不能用外面的東西 */
export interface BingoConfig {
  /** 存在瀏覽器裡的名字（內容改了就換，不會讀到舊的卡） */
  key: string;
  title: string;
  subtitle: string;
  items: string[];
  size: number;
  free: string | null;
  labels: Record<'line' | 'bingo' | 'fresh' | 'sure' | 'clear' | 'hint', string>;
}
export function mountBingo(root: HTMLElement, c: BingoConfig): { destroy(): void } {
  const n = c.size;
  const need = n * n - (c.free === null ? 0 : 1);
  const mid = c.free === null ? -1 : (n * n - 1) / 2;
  let state: { card: number[]; on: number[] } = { card: [], on: [] };
  const draw = () => {
    const pool = c.items.map((_, i) => i);
    for (let i = 0; i < need; i++) {
      const j = i + Math.floor(Math.random() * (pool.length - i));
      const t = pool[i]!;
      pool[i] = pool[j]!;
      pool[j] = t;
    }
    const card = pool.slice(0, need);
    if (mid >= 0) card.splice(mid, 0, -1);
    state = { card, on: mid >= 0 ? [mid] : [] };
  };
  const save = () => {
    try {
      localStorage.setItem(c.key, JSON.stringify(state));
    } catch {
      /* 不能存就只留在這一頁 */
    }
  };
  draw();
  try {
    const old = JSON.parse(localStorage.getItem(c.key) || 'null');
    if (
      old &&
      Array.isArray(old.card) &&
      Array.isArray(old.on) &&
      old.card.length === n * n &&
      old.card.every((v: unknown, i: number) =>
        i === mid ? v === -1 : typeof v === 'number' && !!c.items[v],
      )
    )
      state = {
        card: old.card,
        on: old.on.filter((v: unknown) => typeof v === 'number' && v >= 0 && v < n * n),
      };
  } catch {
    /* 讀不到就用新的卡 */
  }
  save();
  const el = (tag: string, cls: string, text?: string) => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  root.textContent = '';
  const box = el('div', 'bg-box');
  if (c.title) box.append(el('h1', 'bg-title', c.title));
  if (c.subtitle) box.append(el('p', 'bg-sub', c.subtitle));
  const grid = el('div', 'bg-grid');
  grid.style.gridTemplateColumns = `repeat(${n},minmax(0,1fr))`;
  const say = el('p', 'bg-say');
  say.setAttribute('role', 'status');
  const bar = el('div', 'bg-bar');
  const clear = el('button', 'bg-btn', c.labels.clear) as HTMLButtonElement;
  const fresh = el('button', 'bg-btn', c.labels.fresh) as HTMLButtonElement;
  clear.type = 'button';
  fresh.type = 'button';
  bar.append(clear, fresh);
  box.append(grid, say, bar);
  root.append(box);

  const lines: number[][] = [];
  const idx = Array.from({ length: n }, (_, i) => i);
  for (const i of idx) {
    lines.push(idx.map((j) => i * n + j));
    lines.push(idx.map((j) => j * n + i));
  }
  lines.push(idx.map((j) => j * n + j));
  lines.push(idx.map((j) => j * n + n - 1 - j));
  let cells: HTMLButtonElement[] = [];
  let had = 0;
  const update = (first?: boolean) => {
    const done = lines.filter((l) => l.every((i) => state.on.includes(i)));
    const lit = new Set(done.flat());
    cells.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(state.on.includes(i)));
      b.classList.toggle('bg-lit', lit.has(i));
    });
    say.textContent = done.length
      ? `${c.labels.bingo}　${done.length} ${c.labels.line}`
      : c.labels.hint;
    say.classList.toggle('bg-win', done.length > 0);
    if (
      !first &&
      done.length > had &&
      say.animate &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      say.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }],
        { duration: 450 },
      );
    had = done.length;
    save();
  };
  const build = () => {
    grid.textContent = '';
    cells = state.card.map((v, i) => {
      const b = el(
        'button',
        v < 0 ? 'bg-cell bg-free' : 'bg-cell',
        v < 0 ? c.free || '★' : c.items[v],
      ) as HTMLButtonElement;
      b.type = 'button';
      if (v < 0) b.disabled = true;
      b.onclick = () => {
        state.on = state.on.includes(i) ? state.on.filter((x) => x !== i) : [...state.on, i];
        update();
      };
      grid.append(b);
      return b;
    });
    update(true);
  };
  /* 換卡、清掉要按兩次，免得手滑 */
  let timer = 0;
  const twice = (b: HTMLButtonElement, label: string, run: () => void) => {
    b.onclick = () => {
      if (b.getAttribute('data-sure')) {
        b.removeAttribute('data-sure');
        b.textContent = label;
        run();
        return;
      }
      b.setAttribute('data-sure', '1');
      b.textContent = c.labels.sure;
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        for (const [x, t] of [
          [clear, c.labels.clear],
          [fresh, c.labels.fresh],
        ] as const) {
          x.removeAttribute('data-sure');
          x.textContent = t;
        }
      }, 3000);
    };
  };
  twice(fresh, c.labels.fresh, () => {
    draw();
    build();
  });
  clear.onclick = () => {
    state.on = mid >= 0 ? [mid] : [];
    update();
  };
  build();
  return {
    destroy() {
      clearTimeout(timer);
      root.textContent = '';
    },
  };
}
