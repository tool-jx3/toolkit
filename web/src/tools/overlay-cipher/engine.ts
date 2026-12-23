/** 玩家拖著紙疊（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
export interface OverlayConfig {
  title: string;
  intro: string;
  done: string;
  paper: string;
  width: number;
  height: number;
  sheets: { name: string; src: string }[];
  labels: Record<string, string>;
}
export function mountOverlay(root: HTMLElement, cfg: OverlayConfig): { destroy(): void } {
  const T = cfg.labels;
  root.replaceChildren();
  root.className = 'pz';
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  if (cfg.title) root.append(make('h1', 'pz-title ov-center', cfg.title));
  if (cfg.intro) root.append(make('p', 'pz-text ov-center', cfg.intro));
  const table = make('div', 'ov-table');
  const status = make('p', 'pz-status', T.hint);
  status.setAttribute('role', 'status');
  /* 紙在桌上佔 58% 寬，位置記成桌子寬高的比例 */
  const size = 0.58;
  const ratio = (cfg.width / cfg.height) * 0.82;
  table.style.aspectRatio = String(ratio);
  const tall = (size * ratio * cfg.height) / cfg.width;
  let done = false;
  let top = 1;
  const at = cfg.sheets.map(() => ({ x: 0, y: 0 }));
  const els = cfg.sheets.map((s, i) => {
    const b = make('button', 'ov-sheet');
    b.type = 'button';
    b.setAttribute('aria-label', (T.sheet ?? '').replace('{name}', s.name));
    b.style.width = `${size * 100}%`;
    const img = make('img');
    img.src = s.src;
    img.alt = '';
    img.draggable = false;
    b.append(img);
    let grab: { dx: number; dy: number } | null = null;
    const raise = () => {
      top++;
      b.style.zIndex = String(top);
    };
    b.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      const box = table.getBoundingClientRect();
      const p = at[i]!;
      grab = { dx: p.x - e.clientX / box.width, dy: p.y - e.clientY / box.height };
      b.setPointerCapture(e.pointerId);
      raise();
    });
    b.addEventListener('pointermove', (e) => {
      if (!grab) return;
      const box = table.getBoundingClientRect();
      move(i, grab.dx + e.clientX / box.width, grab.dy + e.clientY / box.height);
    });
    const end = () => {
      if (!grab) return;
      grab = null;
      snap(i);
    };
    b.addEventListener('pointerup', end);
    b.addEventListener('pointercancel', end);
    b.addEventListener('keydown', (e) => {
      const by = e.shiftKey ? 0.05 : 0.006;
      const d: Record<string, [number, number]> = {
        ArrowLeft: [-by, 0],
        ArrowRight: [by, 0],
        ArrowUp: [0, -by],
        ArrowDown: [0, by],
      };
      const m = d[e.key];
      if (!m) return;
      e.preventDefault();
      raise();
      move(i, at[i]!.x + m[0], at[i]!.y + m[1]);
      snap(i);
    });
    table.append(b);
    return b;
  });
  function move(i: number, x: number, y: number) {
    const p = at[i]!;
    p.x = Math.min(1 - size, Math.max(0, x));
    p.y = Math.min(1 - tall, Math.max(0, y));
    els[i]!.style.left = `${p.x * 100}%`;
    els[i]!.style.top = `${p.y * 100}%`;
  }
  function snap(i: number) {
    const p = at[i]!;
    const near = at.find((q, k) => k !== i && Math.hypot(q.x - p.x, q.y - p.y) < 0.022);
    if (near) move(i, near.x, near.y);
    const all = at.every((q) => Math.hypot(q.x - at[0]!.x, q.y - at[0]!.y) < 0.0005);
    if (all && !done && at.length > 1) {
      done = true;
      root.dataset.done = '1';
      status.textContent = cfg.done;
    }
  }
  const scatter = () => {
    done = false;
    delete root.dataset.done;
    status.textContent = T.hint ?? '';
    const n = at.length;
    at.forEach((_, i) => {
      move(
        i,
        ((1 - size) * i) / Math.max(1, n - 1),
        (1 - tall) * (n === 3 && i === 1 ? 1 : i % 2 ? 0.8 : 0.08),
      );
    });
  };
  const again = make('button', 'pz-btn', T.again);
  again.type = 'button';
  again.addEventListener('click', scatter);
  const bar = make('div', 'pz-bar');
  bar.append(again);
  root.append(table, status, bar);
  scatter();
  return { destroy() {} };
}
