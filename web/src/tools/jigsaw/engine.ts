/**
 * 玩家拼的畫面（規格第 3 節）：打散、拖曳、吸附、整塊一起動、旋轉、看原圖、記住進度、拼好時顯示文字。
 * 工具的試玩與匯出的 HTML 用**同一份**：匯出時 `mountJigsaw.toString()` 原樣放進 `<script>`，
 * 所以這個函式不可以用到函式外面的任何東西（型別除外）。使用者的文字一律用 `textContent`。
 */
export interface PlayPiece {
  d: string;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  /** 相鄰的片（索引） */
  n: number[];
}
export interface JigsawConfig {
  title: string;
  intro: string;
  image: string;
  width: number;
  height: number;
  pieces: PlayPiece[];
  /** 沒有放進來的片數（缺片） */
  missing: number;
  rotate: boolean;
  /** 畫出外框，放到正確的位置會固定 */
  guide: boolean;
  peek: boolean;
  /** 拼好時顯示的文字 */
  reveal: string;
  seed: number;
  storageKey: string | null;
  accent: string;
  labels: {
    board: string;
    progress: string;
    done: string;
    missing: string;
    peek: string;
    shuffle: string;
    shuffleConfirm: string;
    hint: string;
    hintRotate: string;
    failed: string;
  };
}
export interface JigsawHandle {
  /** 目前分成幾塊 */
  groups(): number;
  /** 直接拼好（工具的「拼好的樣子」與測試用） */
  solve(): void;
  shuffle(): void;
  destroy(): void;
}

export function mountJigsaw(root: HTMLElement, cfg: JigsawConfig): JigsawHandle {
  const doc = root.ownerDocument;
  const L = cfg.labels;
  const P = cfg.pieces;
  const W = cfg.width;
  const H = cfg.height;
  const mean = Math.sqrt((W * H) / Math.max(1, P.length + cfg.missing));
  let alive = true;
  /* 缺片可能把剩下的分成互不相連的幾塊：那就一定要有外框，才知道每塊該放哪裡 */
  const seenPiece: Record<number, boolean> = {};
  let parts = 0;
  for (let i = 0; i < P.length; i++) {
    if (seenPiece[i]) continue;
    parts++;
    const todo = [i];
    seenPiece[i] = true;
    while (todo.length)
      for (const j of P[todo.pop() as number].n)
        if (!seenPiece[j]) {
          seenPiece[j] = true;
          todo.push(j);
        }
  }
  const guide = cfg.guide || parts > 1;

  /* ---------- 畫面 ---------- */
  const el = (tag: string, cls: string, text?: string): HTMLElement => {
    const e = doc.createElement(tag);
    e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const button = (text: string): HTMLButtonElement => {
    const b = el('button', 'jg-btn', text) as HTMLButtonElement;
    b.type = 'button';
    return b;
  };
  root.textContent = '';
  root.classList.add('jg');
  root.style.setProperty('--jg-accent', cfg.accent);
  if (cfg.title) root.appendChild(el('h2', 'jg-title', cfg.title));
  if (cfg.intro) root.appendChild(el('p', 'jg-intro', cfg.intro));
  const bar = el('div', 'jg-bar');
  const status = el('span', 'jg-status');
  status.setAttribute('role', 'status');
  const peekBtn = button(L.peek);
  peekBtn.setAttribute('aria-pressed', 'false');
  const shuffleBtn = button(L.shuffle);
  bar.appendChild(status);
  if (cfg.peek) bar.appendChild(peekBtn);
  bar.appendChild(shuffleBtn);
  const box = el('div', 'jg-box');
  const canvas = el('canvas', 'jg-canvas') as HTMLCanvasElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', L.board);
  const card = el('div', 'jg-card');
  card.setAttribute('role', 'status');
  card.hidden = true;
  box.appendChild(canvas);
  root.append(bar, box, card, el('p', 'jg-hint', cfg.rotate ? L.hintRotate : L.hint));
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | null;
  const hitCtx = doc.createElement('canvas').getContext('2d');

  /* ---------- 狀態：每片離正確位置多遠、轉了幾個 90 度、屬於哪一塊 ---------- */
  interface St {
    dx: number;
    dy: number;
    r: number;
    g: number;
    lock: boolean;
  }
  let st: St[] = [];
  let order: number[] = P.map((_, i) => i);
  let done = false;
  let peeking = false;
  let picked = -1;
  let bw = W * 1.7;
  let bh = H * 1.3;
  let ox = 0;
  let oy = 0;
  let scale = 1;
  let ratio = 1;
  let shuffles = 0;

  const paths = P.map((p) => (typeof Path2D === 'undefined' ? null : new Path2D(p.d)));
  let sprites: HTMLCanvasElement[] = [];
  const img = new Image();
  let ready = false;

  const rng = (seed: number): (() => number) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const members = (g: number): number[] => {
    const out: number[] = [];
    for (let i = 0; i < st.length; i++) if (st[i].g === g) out.push(i);
    return out;
  };
  const count = (): number => {
    const s: Record<number, boolean> = {};
    for (const p of st) s[p.g] = true;
    return Object.keys(s).length;
  };
  /** 轉 r 個 90 度（順時針，y 往下） */
  const turn = (x: number, y: number, r: number): [number, number] =>
    r === 1 ? [-y, x] : r === 2 ? [-x, -y] : r === 3 ? [y, -x] : [x, y];

  /** 寬的畫面：外框在中央、四周放片；窄的：外框在上、片在下 */
  const layout = (): void => {
    const cw = box.clientWidth || 800;
    const wide = cw >= 620;
    bw = W * (wide ? 1.8 : 1.12);
    bh = H * (wide ? 1.35 : 2.3);
    ox = (bw - W) / 2;
    oy = wide ? (bh - H) / 2 : H * 0.05;
    scale = cw / bw;
    ratio = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    canvas.style.height = `${Math.round(bh * scale)}px`;
    canvas.width = Math.max(1, Math.round(cw * ratio));
    canvas.height = Math.max(1, Math.round(bh * scale * ratio));
  };

  const scatter = (): void => {
    const rnd = rng(cfg.seed * 7919 + shuffles * 101 + 1);
    const n = P.length;
    const cols = Math.max(1, Math.round(Math.sqrt((n * bw) / bh)));
    const rows = Math.ceil(n / cols);
    const slots: number[] = [];
    for (let i = 0; i < cols * rows; i++) slots.push(i);
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = slots[i];
      slots[i] = slots[j];
      slots[j] = t;
    }
    /* 靠邊的也看得到整片 */
    const pad = mean * 0.35;
    st = P.map((p, i) => {
      const s = slots[i];
      const x = pad + (((s % cols) + 0.5 + (rnd() - 0.5) * 0.4) * (bw - pad * 2)) / cols - ox;
      const y =
        pad + ((Math.floor(s / cols) + 0.5 + (rnd() - 0.5) * 0.4) * (bh - pad * 2)) / rows - oy;
      return {
        dx: x - p.cx,
        dy: y - p.cy,
        r: cfg.rotate ? Math.floor(rnd() * 4) : 0,
        g: i,
        lock: false,
      };
    });
    order = P.map((_, i) => i);
    done = false;
    picked = -1;
  };

  /** 不讓整塊跑出畫面：至少留住抓得到的部分 */
  const keepInside = (list: number[]): void => {
    let x = 0;
    let y = 0;
    let best = 1e18;
    for (const i of list) {
      const px = P[i].cx + st[i].dx + ox;
      const py = P[i].cy + st[i].dy + oy;
      const ex = px < 0 ? -px : px > bw ? bw - px : 0;
      const ey = py < 0 ? -py : py > bh ? bh - py : 0;
      if (Math.abs(ex) + Math.abs(ey) < best) {
        best = Math.abs(ex) + Math.abs(ey);
        x = ex;
        y = ey;
      }
    }
    if (best > 0)
      for (const i of list) {
        st[i].dx += x;
        st[i].dy += y;
      }
  };

  /* ---------- 記住進度 ---------- */
  const save = (): void => {
    if (!cfg.storageKey) return;
    try {
      localStorage.setItem(
        cfg.storageKey,
        JSON.stringify({
          v: 1,
          p: st.map((s) => [Math.round(s.dx), Math.round(s.dy), s.r, s.g, s.lock ? 1 : 0]),
        }),
      );
    } catch (_e) {
      /* 存不下（隱私模式等）時照常玩 */
    }
  };
  const load = (): boolean => {
    if (!cfg.storageKey) return false;
    try {
      const d = JSON.parse(localStorage.getItem(cfg.storageKey) || 'null');
      if (d?.v !== 1 || !Array.isArray(d.p) || d.p.length !== P.length) return false;
      for (const a of d.p)
        if (!Array.isArray(a) || a.length !== 5 || a.some((n) => typeof n !== 'number'))
          return false;
      st = d.p.map((a: number[]) => ({
        dx: a[0],
        dy: a[1],
        r: a[2] & 3,
        g: a[3],
        lock: a[4] === 1,
      }));
      return true;
    } catch (_e) {
      return false;
    }
  };

  /* ---------- 畫 ---------- */
  const makeSprites = (): void => {
    const k = scale * ratio;
    sprites = P.map((p, i) => {
      const c = doc.createElement('canvas');
      const pad = 3 / k;
      c.width = Math.max(1, Math.ceil((p.w + pad * 2) * k));
      c.height = Math.max(1, Math.ceil((p.h + pad * 2) * k));
      const x = c.getContext('2d');
      const path = paths[i];
      if (!x || !path) return c;
      x.setTransform(k, 0, 0, k, (pad - p.x) * k, (pad - p.y) * k);
      x.save();
      x.clip(path);
      x.drawImage(img, 0, 0, W, H);
      /* 邊緣的立體感：左上亮、右下暗 */
      x.lineJoin = 'round';
      x.lineWidth = 3.2 / k;
      x.translate(1.2 / k, 1.2 / k);
      x.strokeStyle = 'rgba(255,255,255,.55)';
      x.stroke(path);
      x.translate(-2.4 / k, -2.4 / k);
      x.strokeStyle = 'rgba(0,0,0,.45)';
      x.stroke(path);
      x.restore();
      x.lineWidth = 1 / k;
      x.strokeStyle = 'rgba(0,0,0,.6)';
      x.stroke(path);
      return c;
    });
  };
  let drag: { g: number; list: number[]; x: number; y: number; far: number; on: number } | null =
    null;
  let frame = 0;
  const paint = (): void => {
    frame = 0;
    if (!alive || !ctx || !ready) return;
    const k = scale * ratio;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(k, 0, 0, k, ox * k, oy * k);
    if (guide) {
      ctx.fillStyle = 'rgba(0,0,0,.16)';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,.4)';
      ctx.lineWidth = 1.5 / scale;
      ctx.setLineDash([8 / scale, 6 / scale]);
      ctx.strokeRect(0, 0, W, H);
      ctx.setLineDash([]);
    }
    if (done && !cfg.missing) ctx.drawImage(img, 0, 0, W, H);
    else {
      const pad = 3 / k;
      const list = order.filter((i) => st[i].lock).concat(order.filter((i) => !st[i].lock));
      for (const i of list) {
        const p = P[i];
        const s = st[i];
        ctx.save();
        ctx.translate(p.cx + s.dx, p.cy + s.dy);
        if (s.r) ctx.rotate((s.r * Math.PI) / 2);
        if (drag && s.g === drag.g) {
          ctx.shadowColor = 'rgba(0,0,0,.55)';
          ctx.shadowBlur = 14 * ratio;
          ctx.shadowOffsetX = 4 * ratio;
          ctx.shadowOffsetY = 7 * ratio;
        }
        const c = sprites[i];
        ctx.drawImage(c, p.x - pad - p.cx, p.y - pad - p.cy, c.width / k, c.height / k);
        ctx.shadowColor = 'transparent';
        const path = paths[i];
        if (i === picked && path) {
          ctx.translate(-p.cx, -p.cy);
          ctx.strokeStyle = cfg.accent;
          ctx.lineWidth = 3 / scale;
          ctx.stroke(path);
        }
        ctx.restore();
      }
    }
    if (peeking) {
      ctx.globalAlpha = 0.92;
      ctx.drawImage(img, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }
  };
  const redraw = (): void => {
    if (!frame) frame = requestAnimationFrame(paint);
  };
  const fmt = (t: string, n: number): string => t.replace('{n}', String(n));
  const report = (): void => {
    const g = count();
    status.textContent = done ? L.done : fmt(L.progress, g);
    root.toggleAttribute('data-done', done);
    root.setAttribute('data-groups', String(g));
    card.textContent = '';
    const text = done ? (cfg.missing ? fmt(L.missing, cfg.missing) : cfg.reveal) : '';
    card.hidden = !text;
    text.split('\n').forEach((line, i) => {
      if (i) card.appendChild(doc.createElement('br'));
      card.appendChild(doc.createTextNode(line));
    });
  };

  /* ---------- 吸附 ---------- */
  const settle = (g0: number): void => {
    let g = g0;
    const tol = Math.max(mean * 0.17, 9 / scale);
    for (let turnNo = 0; turnNo < P.length + 1; turnNo++) {
      const list = members(g);
      let joined = false;
      for (const i of list) {
        for (const j of P[i].n) {
          if (st[j].g === g || st[j].r !== st[i].r) continue;
          const [vx, vy] = turn(P[j].cx - P[i].cx, P[j].cy - P[i].cy, st[i].r);
          const ex = P[j].cx + st[j].dx - (P[i].cx + st[i].dx) - vx;
          const ey = P[j].cy + st[j].dy - (P[i].cy + st[i].dy) - vy;
          if (Math.abs(ex) > tol || Math.abs(ey) > tol) continue;
          /* 固定好的不動，移動另一邊 */
          const other = members(st[j].g);
          const lock = st[i].lock || st[j].lock;
          const move = st[i].lock ? other : list;
          const sign = st[i].lock ? -1 : 1;
          for (const m of move) {
            st[m].dx += ex * sign;
            st[m].dy += ey * sign;
          }
          for (const m of list.concat(other)) {
            st[m].g = g;
            st[m].lock = lock;
          }
          joined = true;
          break;
        }
        if (joined) break;
      }
      if (!joined) break;
    }
    const list = members(g);
    const a = st[list[0]];
    if (guide && !a.lock && a.r === 0 && Math.abs(a.dx) < tol && Math.abs(a.dy) < tol) {
      for (const m of list) {
        st[m].dx = 0;
        st[m].dy = 0;
        st[m].lock = true;
      }
      /* 固定後再看一次旁邊固定好的，合成一塊 */
      for (const m of list)
        for (const j of P[m].n)
          if (st[j].lock && st[j].g !== g) {
            const old = st[j].g;
            for (const q of members(old)) st[q].g = g;
          }
      g = st[list[0]].g;
    }
    let all = count() === 1;
    if (!all && guide) {
      all = true;
      for (const s of st) if (!s.lock) all = false;
    }
    if (all && !done) finish();
  };
  const finish = (): void => {
    done = true;
    picked = -1;
    for (const s of st) {
      s.dx = 0;
      s.dy = 0;
      s.r = 0;
      s.g = 0;
      s.lock = true;
    }
  };

  const rotateGroup = (i: number): void => {
    if (!cfg.rotate || st[i].lock || done) return;
    const px = P[i].cx + st[i].dx;
    const py = P[i].cy + st[i].dy;
    const list = members(st[i].g);
    for (const m of list) {
      const [x, y] = turn(P[m].cx + st[m].dx - px, P[m].cy + st[m].dy - py, 1);
      st[m].dx = px + x - P[m].cx;
      st[m].dy = py + y - P[m].cy;
      st[m].r = (st[m].r + 1) & 3;
    }
    keepInside(list);
    settle(st[i].g);
    after();
  };
  const after = (): void => {
    report();
    redraw();
    save();
  };

  /* ---------- 操作 ---------- */
  const at = (e: PointerEvent | MouseEvent): [number, number] => {
    const r = canvas.getBoundingClientRect();
    const k = bw / Math.max(1, r.width);
    return [(e.clientX - r.left) * k - ox, (e.clientY - r.top) * k - oy];
  };
  const hit = (x: number, y: number): number => {
    for (let n = order.length - 1; n >= 0; n--) {
      const i = order[n];
      const s = st[i];
      const path = paths[i];
      if (s.lock || !path || !hitCtx) continue;
      const [lx, ly] = turn(x - P[i].cx - s.dx, y - P[i].cy - s.dy, (4 - s.r) & 3);
      const qx = lx + P[i].cx;
      const qy = ly + P[i].cy;
      const p = P[i];
      if (qx < p.x || qy < p.y || qx > p.x + p.w || qy > p.y + p.h) continue;
      if (hitCtx.isPointInPath(path, qx, qy)) return i;
    }
    return -1;
  };
  const raise = (g: number): void => {
    order = order.filter((i) => st[i].g !== g).concat(order.filter((i) => st[i].g === g));
  };
  const onDown = (e: PointerEvent): void => {
    if (e.button !== 0 || done || peeking || drag) return;
    const [x, y] = at(e);
    const i = hit(x, y);
    picked = -1;
    if (i >= 0) {
      drag = { g: st[i].g, list: members(st[i].g), x, y, far: 0, on: i };
      raise(st[i].g);
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    }
    redraw();
  };
  const onMove = (e: PointerEvent): void => {
    const [x, y] = at(e);
    if (!drag) {
      canvas.style.cursor = !done && hit(x, y) >= 0 ? 'grab' : '';
      return;
    }
    canvas.style.cursor = 'grabbing';
    for (const i of drag.list) {
      st[i].dx += x - drag.x;
      st[i].dy += y - drag.y;
    }
    drag.far += Math.abs(x - drag.x) + Math.abs(y - drag.y);
    drag.x = x;
    drag.y = y;
    redraw();
  };
  const onUp = (): void => {
    if (!drag) return;
    const d = drag;
    drag = null;
    canvas.style.cursor = '';
    if (d.far * scale < 5 && cfg.rotate) {
      rotateGroup(d.on);
      return;
    }
    keepInside(d.list);
    settle(d.g);
    after();
  };
  const onKey = (e: KeyboardEvent): void => {
    if (done || peeking) return;
    const free = order.filter((i) => !st[i].lock).sort((a, b) => a - b);
    if (e.key === ' ' || e.key === 'Enter') {
      if (!free.length) return;
      picked = free[(free.indexOf(picked) + 1) % free.length];
      raise(st[picked].g);
    } else if (picked >= 0 && (e.key === 'r' || e.key === 'R')) rotateGroup(picked);
    else if (picked >= 0 && e.key.slice(0, 5) === 'Arrow') {
      const step = (e.shiftKey ? 4 : 24) / scale / 2;
      const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
      const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
      const list = members(st[picked].g);
      for (const i of list) {
        st[i].dx += dx;
        st[i].dy += dy;
      }
      keepInside(list);
    } else return;
    e.preventDefault();
    redraw();
  };
  const onKeyUp = (e: KeyboardEvent): void => {
    if (picked < 0 || e.key.slice(0, 5) !== 'Arrow') return;
    settle(st[picked].g);
    if (picked >= 0 && st[picked].lock) picked = -1;
    after();
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('keyup', onKeyUp);
  peekBtn.addEventListener('click', () => {
    peeking = !peeking;
    peekBtn.setAttribute('aria-pressed', peeking ? 'true' : 'false');
    redraw();
  });
  let timer: ReturnType<typeof setTimeout> | null = null;
  const calm = (): void => {
    if (timer) clearTimeout(timer);
    timer = null;
    shuffleBtn.removeAttribute('data-confirm');
    shuffleBtn.textContent = L.shuffle;
  };
  const shuffle = (): void => {
    calm();
    shuffles++;
    scatter();
    after();
  };
  shuffleBtn.addEventListener('click', () => {
    if (count() === P.length || shuffleBtn.hasAttribute('data-confirm')) {
      shuffle();
      return;
    }
    shuffleBtn.setAttribute('data-confirm', '1');
    shuffleBtn.textContent = L.shuffleConfirm;
    timer = setTimeout(calm, 3000);
  });

  /* ---------- 開始 ---------- */
  layout();
  if (!load()) scatter();
  if (P.length && count() === 1) finish();
  let lastWidth = box.clientWidth;
  const ro =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => {
          if (!alive || box.clientWidth === lastWidth) return;
          lastWidth = box.clientWidth;
          layout();
          const seen: Record<number, boolean> = {};
          for (const s of st)
            if (!seen[s.g]) {
              seen[s.g] = true;
              keepInside(members(s.g));
            }
          if (ready) makeSprites();
          redraw();
        });
  ro?.observe(box);
  report();
  img.onload = () => {
    if (!alive) return;
    ready = true;
    makeSprites();
    root.setAttribute('data-ready', 'yes');
    paint();
  };
  img.onerror = () => {
    status.textContent = L.failed;
  };
  img.src = cfg.image;

  return {
    groups: count,
    solve() {
      finish();
      after();
    },
    shuffle,
    destroy() {
      if (!alive) return;
      alive = false;
      ro?.disconnect();
      if (timer) clearTimeout(timer);
      if (frame) cancelAnimationFrame(frame);
      root.textContent = '';
      root.classList.remove('jg');
      for (const a of ['data-done', 'data-groups', 'data-ready']) root.removeAttribute(a);
    },
  };
}
