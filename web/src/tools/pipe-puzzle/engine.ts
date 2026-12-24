/** 玩家轉管線（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
export interface PipeConfig {
  title: string;
  intro: string;
  win: string;
  lose: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  cols: number;
  rows: number;
  start: number[];
  fixed: boolean[];
  source: number;
  sinks: number[];
  time: number;
  show: boolean;
  /** 每一格乾、濕的圖（SVG，還沒轉的樣子） */
  dry: string[];
  wet: string[];
  names: [string, string];
  labels: Record<string, string>;
}
export function mountPipes(root: HTMLElement, cfg: PipeConfig): { destroy(): void } {
  const T = cfg.labels;
  const say = (k: string, v: Record<string, string | number> = {}) =>
    (T[k] ?? '').replace(/\{(\w+)\}/g, (_, n: string) => String(v[n] ?? ''));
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
  let timer = 0;
  let wait = 0;
  const cover = (text: string, first: boolean, b: HTMLElement) => {
    clearInterval(timer);
    root.replaceChildren();
    root.className = 'pz';
    root.style.setProperty('--pz-accent', cfg.accent);
    const box = make('div', 'pz-cover');
    if (cfg.opening) {
      box.classList.add('pz-scene');
      const art = make('div', 'pz-art');
      art.innerHTML = cfg.opening;
      box.append(art);
    }
    if (first && cfg.title) box.append(make('h1', 'pz-title', cfg.title));
    if (text) {
      const p = make('p', 'pz-text', text);
      if (!first) p.setAttribute('role', 'status');
      box.append(p);
    }
    box.append(b);
    root.append(box);
    return box;
  };
  const intro = () => {
    cover(cfg.intro, true, button('pz-btn pz-go', T.start ?? '', play));
  };
  const finish = (won: boolean) => {
    const b = button('pz-btn', T.again ?? '', intro);
    cover(won ? cfg.win : cfg.lose, false, b).dataset.result = won ? 'win' : 'lose';
    b.focus();
  };
  const play = () => {
    root.replaceChildren();
    const { cols, rows } = cfg;
    const now = [...cfg.start];
    const spins = now.map(() => 0);
    let over = false;
    const bar = make('div', 'pz-bar');
    const count = make('strong');
    const time = make('span', 'pp-time');
    bar.append(count, time);
    const board = make('div', 'pp-board');
    board.setAttribute('role', 'group');
    board.setAttribute('aria-label', T.board ?? '');
    board.style.gridTemplateColumns = `repeat(${cols},1fr)`;
    const status = make('p', 'pz-status');
    status.setAttribute('role', 'status');
    const ways: [number, number, number, string][] = [
      [1, 0, -1, T.up ?? ''],
      [2, 1, 0, T.right ?? ''],
      [4, 0, 1, T.down ?? ''],
      [8, -1, 0, T.left ?? ''],
    ];
    const flow = () => {
      const wet = now.map(() => false);
      const todo = [cfg.source];
      wet[cfg.source] = true;
      for (let i = todo.pop(); i !== undefined; i = todo.pop()) {
        const x = i % cols;
        const y = Math.floor(i / cols);
        for (const [d, dx, dy] of ways) {
          const nx = x + dx;
          const ny = y + dy;
          const j = ny * cols + nx;
          if (!(now[i]! & d) || nx < 0 || ny < 0 || nx >= cols || ny >= rows || wet[j]) continue;
          if (!(now[j]! & (d <= 2 ? d * 4 : d / 4))) continue;
          wet[j] = true;
          todo.push(j);
        }
      }
      return wet;
    };
    const cells = now.map((_, i) => {
      const b = button('pp-cell', '', () => {
        if (over || cfg.fixed[i]) return;
        now[i] = ((now[i]! << 1) & 15) | (now[i]! >> 3);
        spins[i] = spins[i]! + 1;
        update();
      });
      if (cfg.fixed[i]) {
        b.setAttribute('aria-disabled', 'true');
        b.dataset.fixed = '1';
      }
      const a = make('span', 'pp-art pp-dry');
      const c = make('span', 'pp-art pp-wet');
      a.innerHTML = cfg.dry[i] ?? '';
      c.innerHTML = cfg.wet[i] ?? '';
      const turn = make('span', 'pp-turn');
      turn.append(a, c);
      b.append(turn);
      board.append(b);
      return { b, turn };
    });
    const solved = (wet: boolean[]) => cfg.sinks.every((s) => wet[s]);
    const update = () => {
      const wet = flow();
      const seen = cfg.show ? wet : wet.map((_, i) => i === cfg.source);
      cells.forEach(({ b, turn }, i) => {
        turn.style.transform = `rotate(${spins[i]! * 90}deg)`;
        if (seen[i]) b.dataset.wet = '1';
        else delete b.dataset.wet;
        const what =
          i === cfg.source ? cfg.names[0] : cfg.sinks.includes(i) ? cfg.names[1] : (T.pipe ?? '');
        b.setAttribute(
          'aria-label',
          say('cell', {
            x: (i % cols) + 1,
            y: Math.floor(i / cols) + 1,
            what: what + (cfg.fixed[i] ? T.fixed : ''),
            ways: ways
              .filter(([d]) => now[i]! & d)
              .map((w) => w[3])
              .join('、'),
          }) + (seen[i] ? T.wet : ''),
        );
      });
      status.textContent = '';
      if (!cfg.show) return;
      count.textContent = say('done', {
        n: cfg.sinks.filter((s) => wet[s]).length,
        all: cfg.sinks.length,
      });
      if (solved(wet)) win();
    };
    const win = () => {
      over = true;
      clearInterval(timer);
      for (const [i, on] of flow().entries()) if (on) cells[i]!.b.dataset.wet = '1';
      wait = window.setTimeout(() => finish(true), 900);
    };
    root.append(bar, board, status);
    if (!cfg.show) {
      const row = make('div', 'pz-bar');
      row.append(
        button('pz-btn pz-go', T.check ?? '', () => {
          if (over) return;
          if (solved(flow())) win();
          else status.textContent = T.no ?? '';
        }),
      );
      root.append(row);
    }
    clearInterval(timer);
    if (cfg.time) {
      const end = Date.now() + cfg.time * 1000;
      const tick = () => {
        const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        time.textContent = say('time', {
          t: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`,
        });
        if (!s && !over) finish(false);
      };
      tick();
      timer = window.setInterval(tick, 250);
    }
    update();
  };
  intro();
  return {
    destroy() {
      clearInterval(timer);
      clearTimeout(wait);
    },
  };
}
