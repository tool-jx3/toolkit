/**
 * 動手玩的畫面：點鏡子推、轉，光束跟著變；打到水晶就解開，打到陷阱會說。
 * 工具的試玩與匯出的 HTML 用**同一份**：匯出時 `mountBeam.toString()` 原樣放進 `<script>`，
 * 所以這個函式不可以用到函式外面的任何東西（型別除外）。規則和 core.ts 相同（單元測試逐格比對）。
 */
export interface BeamConfig {
  title: string;
  intro: string;
  win: string;
  trap: string;
  /** 房間的底圖（沒有光束與鏡子） */
  background: string;
  width: number;
  height: number;
  cell: number;
  ox: number;
  oy: number;
  cols: number;
  rows: number;
  cells: string;
  emitter: { x: number; y: number; dir: number };
  target: { x: number; y: number };
  traps: { x: number; y: number }[];
  /** 進門後站的格子 */
  at: number;
  mirrors: { x: number; y: number; o: number; kind: string }[];
  /** 每一種鏡子兩個角度的圖 */
  art: Record<string, string[]>;
  color: string;
  labels: {
    board: string;
    mirror: string;
    moves: string;
    reset: string;
    undo: string;
    turn: string;
    push: string;
    dirs: string[];
    hint: string;
    stuck: string;
    you: string;
  };
}
export interface BeamHandle {
  /** 推或轉（給測試與工具用）；做不到回傳 false */
  act(m: number, action: 'turn' | 0 | 1 | 2 | 3): boolean;
  reset(): void;
  destroy(): void;
}

export function mountBeam(root: HTMLElement, cfg: BeamConfig): BeamHandle {
  const doc = root.ownerDocument;
  const L = cfg.labels;
  const NS = 'http://www.w3.org/2000/svg';
  const DX = [1, 0, -1, 0];
  const DY = [0, 1, 0, -1];
  const C = cfg.cell;
  const W = cfg.cols;
  interface M {
    x: number;
    y: number;
    o: number;
    kind: string;
  }
  interface State {
    m: M[];
    at: number;
    moves: number;
  }
  const fresh = (): State => ({
    m: cfg.mirrors.map((v) => ({ x: v.x, y: v.y, o: v.o, kind: v.kind })),
    at: cfg.at,
    moves: 0,
  });
  let s = fresh();
  let past: State[] = [];
  let picked = -1;
  let solved = false;

  const el = (tag: string, cls: string, parent: Element, text?: string): HTMLElement => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const sv = (tag: string, attrs: Record<string, string | number>, parent: Element): SVGElement => {
    const e = doc.createElementNS(NS, tag) as SVGElement;
    for (const k of Object.keys(attrs)) e.setAttribute(k, String(attrs[k]));
    parent.appendChild(e);
    return e;
  };

  root.textContent = '';
  root.classList.add('bm');
  root.style.setProperty('--bm-beam', cfg.color);
  if (cfg.title) el('h1', 'bm-title', root, cfg.title);
  if (cfg.intro) el('p', 'bm-intro', root, cfg.intro);
  const bar = el('div', 'bm-bar', root);
  const count = el('span', 'bm-count', bar);
  const button = (label: string, fn: () => void) => {
    const b = el('button', 'bm-btn', bar, label) as HTMLButtonElement;
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  };
  const undoBtn = button(L.undo, () => {
    const p = past.pop();
    if (!p) return;
    s = p;
    draw('');
  });
  button(L.reset, () => reset());
  /* 手機上格子太小點不到：給棋盤最小寬度，左右捲 */
  const frame = el('div', 'bm-scroll', root);
  const svg = sv(
    'svg',
    {
      viewBox: `0 0 ${cfg.width} ${cfg.height}`,
      class: 'bm-board',
      role: 'group',
      'aria-label': L.board,
    },
    frame,
  );
  svg.style.minWidth = `${cfg.cols * 30}px`;
  sv('image', { href: cfg.background, width: cfg.width, height: cfg.height }, svg);
  const layer = sv('g', { transform: `translate(${cfg.ox} ${cfg.oy})` }, svg);
  const beams = sv('g', { class: 'bm-beams' }, layer);
  const wide = sv('polyline', { class: 'bm-beam bm-wide' }, beams);
  const thin = sv('polyline', { class: 'bm-beam bm-thin' }, beams);
  const you = sv('g', { class: 'bm-you' }, layer);
  sv('circle', { r: C * 0.26 }, you);
  const youText = sv(
    'text',
    { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': C * 0.28 },
    you,
  );
  youText.textContent = L.you;
  const things = sv('g', {}, layer);
  const arrows = sv('g', {}, layer);
  const nodes = s.m.map((_, i) => {
    const g = sv('g', { class: 'bm-mirror', role: 'button', tabindex: 0 }, things);
    sv('image', { x: -C / 2, y: -C / 2, width: C, height: C }, g);
    sv(
      'rect',
      { class: 'bm-ring', x: -C / 2 + 1, y: -C / 2 + 1, width: C - 2, height: C - 2, rx: 6 },
      g,
    );
    g.addEventListener('click', () => {
      picked = picked === i ? -1 : i;
      draw();
    });
    g.addEventListener('keydown', (e) => {
      const k = (e as KeyboardEvent).key;
      const d = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(k);
      if (d >= 0) act(i, d as 0 | 1 | 2 | 3);
      else if (k === 'r' || k === 'R' || k === 'Enter' || k === ' ') act(i, 'turn');
      else return;
      picked = i;
      draw();
      e.preventDefault();
    });
    return g;
  });
  const say = el('p', 'bm-say', root);
  say.setAttribute('role', 'status');
  el('p', 'bm-hint', root, L.hint);

  const mirrorAt = (i: number) => {
    for (let k = 0; k < s.m.length; k++) if ((s.m[k] as M).y * W + (s.m[k] as M).x === i) return k;
    return -1;
  };
  function trace() {
    let x = cfg.emitter.x;
    let y = cfg.emitter.y;
    let d = cfg.emitter.dir;
    const pts = [[x, y]];
    for (let n = 0; n < W * cfg.rows * 4; n++) {
      x += DX[d] as number;
      y += DY[d] as number;
      const c = cfg.cells.charAt(y * W + x);
      if (x < 0 || y < 0 || x >= W || y >= cfg.rows || c === '#' || c === 'O') break;
      const k = mirrorAt(y * W + x);
      if (k >= 0) {
        pts.push([x, y]);
        d = (s.m[k] as M).o === 0 ? 3 - d : d ^ 1;
      }
    }
    pts.push([x, y]);
    return pts;
  }
  /** 人走得到的格子 */
  function reach() {
    const seen: Record<number, boolean> = {};
    const todo = [s.at];
    seen[s.at] = true;
    while (todo.length) {
      const i = todo.pop() as number;
      for (let d = 0; d < 4; d++) {
        const j = i + (DX[d] as number) + (DY[d] as number) * W;
        if (seen[j] || cfg.cells.charAt(j) !== '.' || mirrorAt(j) >= 0) continue;
        seen[j] = true;
        todo.push(j);
      }
    }
    return seen;
  }
  /** 能做的動作：四個方向的推、轉 */
  function options(m: number) {
    const v = s.m[m] as M;
    const i = v.y * W + v.x;
    const w = reach();
    const push: boolean[] = [];
    let beside = -1;
    for (let d = 0; d < 4; d++) {
      const step = (DX[d] as number) + (DY[d] as number) * W;
      const back = i - step;
      if (w[back]) beside = back;
      push.push(
        (v.kind === 'push' || v.kind === 'free') &&
          !!w[back] &&
          cfg.cells.charAt(i + step) === '.' &&
          mirrorAt(i + step) < 0,
      );
    }
    return { push, turn: (v.kind === 'turn' || v.kind === 'free') && beside >= 0, beside };
  }
  function act(m: number, action: 'turn' | 0 | 1 | 2 | 3): boolean {
    const v = s.m[m];
    if (!v) return false;
    const o = options(m);
    if (action === 'turn' ? !o.turn : !o.push[action]) {
      draw(L.stuck);
      return false;
    }
    past.push({
      m: s.m.map((q) => ({ x: q.x, y: q.y, o: q.o, kind: q.kind })),
      at: s.at,
      moves: s.moves,
    });
    if (past.length > 300) past = past.slice(-300);
    if (action === 'turn') {
      v.o = 1 - v.o;
      s.at = o.beside;
    } else {
      s.at = v.y * W + v.x;
      v.x += DX[action] as number;
      v.y += DY[action] as number;
    }
    s.moves++;
    draw('');
    return true;
  }
  function reset() {
    if (s.moves) past.push(s);
    s = fresh();
    picked = -1;
    draw('');
  }

  function draw(message?: string) {
    const pts = trace();
    const mid = pts.map((p) => [((p[0] as number) + 0.5) * C, ((p[1] as number) + 0.5) * C]);
    /* 起點與終點拉到牆邊 */
    for (const [a, b] of [
      [0, 1],
      [mid.length - 1, mid.length - 2],
    ] as const) {
      const p = mid[a] as number[];
      const q = mid[b] as number[];
      const l =
        Math.abs((q[0] as number) - (p[0] as number)) +
          Math.abs((q[1] as number) - (p[1] as number)) || 1;
      p[0] = (p[0] as number) + (((q[0] as number) - (p[0] as number)) / l) * C * 0.3;
      p[1] = (p[1] as number) + (((q[1] as number) - (p[1] as number)) / l) * C * 0.3;
    }
    const line = mid.map((p) => p.join(',')).join(' ');
    wide.setAttribute('points', line);
    thin.setAttribute('points', line);
    const end = pts[pts.length - 1] as number[];
    solved = end[0] === cfg.target.x && end[1] === cfg.target.y;
    let trap = -1;
    for (let i = 0; i < cfg.traps.length; i++) {
      const t = cfg.traps[i] as { x: number; y: number };
      if (t.x === end[0] && t.y === end[1]) trap = i;
    }
    s.m.forEach((v, i) => {
      const g = nodes[i] as SVGElement;
      g.setAttribute('transform', `translate(${(v.x + 0.5) * C} ${(v.y + 0.5) * C})`);
      (g.firstChild as SVGElement).setAttribute(
        'href',
        (cfg.art[v.kind] as string[])[v.o] as string,
      );
      g.setAttribute('aria-label', L.mirror.replace('{n}', String(i + 1)));
      g.setAttribute('aria-pressed', String(picked === i));
    });
    you.setAttribute(
      'transform',
      `translate(${((s.at % W) + 0.5) * C} ${(Math.floor(s.at / W) + 0.5) * C})`,
    );
    arrows.textContent = '';
    const v = s.m[picked];
    if (v) {
      const o = options(picked);
      const m = picked;
      const add = (
        x: number,
        y: number,
        label: string,
        path: string,
        a: 'turn' | 0 | 1 | 2 | 3,
      ) => {
        const g = sv(
          'g',
          {
            class: a === 'turn' ? 'bm-arrow bm-turn' : 'bm-arrow',
            role: 'button',
            tabindex: 0,
            'aria-label': label,
            transform: `translate(${x * C} ${y * C})`,
          },
          arrows,
        );
        sv('circle', { r: C * 0.36 }, g);
        sv('path', { d: path }, g);
        g.addEventListener('click', () => act(m, a));
        g.addEventListener('keydown', (e) => {
          const k = (e as KeyboardEvent).key;
          if (k !== 'Enter' && k !== ' ') return;
          e.preventDefault();
          act(m, a);
        });
      };
      for (let d = 0; d < 4; d++)
        if (o.push[d]) {
          const q = C * 0.17;
          const X = DX[d] as number;
          const Y = DY[d] as number;
          add(
            v.x + 0.5 + X,
            v.y + 0.5 + Y,
            `${L.push}${L.dirs[d]}`,
            `M${-X * q - Y * q} ${-Y * q - X * q}L${X * q} ${Y * q}L${-X * q + Y * q} ${-Y * q + X * q}`,
            d as 0 | 1 | 2 | 3,
          );
        }
      if (o.turn) {
        const r = C * 0.18;
        /* 放在不擋推的箭頭的角落 */
        add(
          v.x + 0.5 + 0.72,
          v.y + 0.5 - 0.72,
          L.turn,
          `M${-r} ${r * 0.3}A${r} ${r} 0 1 1 ${r * 0.5} ${r * 0.9}M${r * 0.5} ${r * 0.9}l${r * 0.9} ${-r * 0.1}M${r * 0.5} ${r * 0.9}l${-r * 0.05} ${-r * 0.9}`,
          'turn',
        );
      }
    }
    count.textContent = L.moves.replace('{n}', String(s.moves));
    undoBtn.disabled = !past.length;
    root.setAttribute('data-ready', 'yes');
    root.setAttribute('data-moves', String(s.moves));
    root.toggleAttribute('data-solved', solved);
    root.toggleAttribute('data-trap', trap >= 0);
    if (message !== undefined || solved || trap >= 0)
      say.textContent = solved ? cfg.win : trap >= 0 ? cfg.trap : (message ?? '');
  }
  draw('');
  return {
    act,
    reset,
    destroy() {
      root.textContent = '';
      root.classList.remove('bm');
      for (const a of ['data-ready', 'data-moves', 'data-solved', 'data-trap'])
        root.removeAttribute(a);
    },
  };
}
