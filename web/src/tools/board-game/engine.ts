/** 玩家下完一盤殘局（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerKit } from '@/core/interactive/playerKit';
import type { applyMove } from './rules';

export interface BoardConfig {
  title: string;
  intro: string;
  win: string;
  wrong: string;
  accent: string;
  go: boolean;
  w: number;
  h: number;
  /** 棋盤的圖 */
  board: string;
  /** 每種棋子的圖與名稱 */
  art: Record<string, { svg: string; name: string }>;
  cells: string[];
  /** 每一格的座標名稱（已經照看的方向排好順序：第 i 個按鈕是哪一格） */
  order: number[];
  names: string[];
  moves: { from: number; to: number; as?: string; text: string }[];
  /** 玩家是哪一方 */
  side: string;
  /** 玩家可以打入的棋子 */
  hand: string[];
  tries: number;
  labels: Record<string, string>;
}
export function mountBoard(
  root: HTMLElement,
  cfg: BoardConfig,
  { kit, apply }: { kit: PlayerKit; apply: typeof applyMove },
): { destroy(): void } {
  const k = kit(root, cfg);
  const intro = () => {
    k.cover(cfg.intro, [k.button('pz-btn pz-go', k.say('start'), () => play())]);
  };
  const play = (first = '') => {
    k.fresh();
    let cells = [...cfg.cells];
    let step = 0;
    let bad = 0;
    let from: number | null = null;
    let held = '';
    let busy = false;
    const board = k.make('div', 'bg-board');
    board.setAttribute('role', 'group');
    board.setAttribute('aria-label', k.say('board'));
    const base = k.make('div', 'bg-base');
    base.innerHTML = cfg.board;
    const grid = k.make('div', 'bg-grid');
    grid.style.gridTemplateColumns = `repeat(${cfg.w},1fr)`;
    board.append(base, grid);
    const status = k.live();
    const left = k.make('p', 'bg-left');
    const turn = () => {
      status.textContent = k.say('turn', { side: cfg.side });
      left.textContent = cfg.tries ? k.say('left', { n: cfg.tries - bad }) : '';
    };
    const draw = (last: number[] = []) => {
      cfg.order.forEach((i, at) => {
        const b = buttons[at]!;
        const p = cells[i]!;
        b.innerHTML = p ? cfg.art[p]!.svg : '';
        b.classList.toggle('bg-pick', from === i);
        b.classList.toggle('bg-last', last.includes(i));
        b.setAttribute(
          'aria-label',
          k.say('cell', { at: cfg.names[i]!, piece: p ? cfg.art[p]!.name : k.say('empty') }),
        );
      });
      for (const h of hands) h.setAttribute('aria-pressed', String(h.dataset.piece === held));
    };
    const go = (m: BoardConfig['moves'][number]) => {
      cells = apply(cells, m, cfg.w, cfg.go);
      draw([m.from, m.to]);
      step++;
    };
    const attempt = (a: number, b: number, piece: string) => {
      const m = cfg.moves[step]!;
      from = null;
      held = cfg.go ? held : '';
      if (m.from === a && m.to === b && (a >= 0 || m.as === piece)) {
        go(m);
        const reply = cfg.moves[step];
        busy = true;
        if (!reply) {
          status.textContent = '';
          k.later(1100, () => k.cover(cfg.win, [k.button('pz-btn', k.say('again'), intro)], 'win'));
          return;
        }
        status.textContent = k.say('right');
        k.later(900, () => {
          go(reply);
          busy = false;
          if (step >= cfg.moves.length) {
            busy = true;
            status.textContent = k.say('reply', { move: reply.text });
            k.later(1100, () =>
              k.cover(cfg.win, [k.button('pz-btn', k.say('again'), intro)], 'win'),
            );
            return;
          }
          status.textContent = `${k.say('reply', { move: reply.text })}${k.say('turn', { side: cfg.side })}`;
        });
        return;
      }
      bad++;
      draw();
      if (cfg.tries && bad >= cfg.tries) {
        play(k.say('lost'));
        return;
      }
      turn();
      status.textContent = cfg.wrong;
      board.classList.remove('bg-no');
      void board.offsetWidth;
      board.classList.add('bg-no');
    };
    const tap = (i: number) => {
      if (busy) return;
      if (cfg.go) {
        if (!cells[i]) attempt(-1, i, cfg.hand[0]!);
        return;
      }
      if (held) {
        if (!cells[i]) attempt(-1, i, held);
        return;
      }
      if (from === null) {
        if (!cells[i]) return;
        from = i;
        status.textContent = k.say('pick', { piece: cfg.art[cells[i]!]!.name });
        draw();
      } else if (from === i) {
        from = null;
        turn();
        draw();
      } else attempt(from, i, '');
    };
    const buttons = cfg.order.map((i, at) => {
      const b = k.button('bg-cell', '', () => tap(i));
      b.addEventListener('keydown', (e) => {
        const by = (
          { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cfg.w, ArrowDown: cfg.w } as Record<
            string,
            number
          >
        )[e.key];
        if (!by) return;
        e.preventDefault();
        buttons[at + by]?.focus();
      });
      grid.append(b);
      return b;
    });
    const hands = cfg.go
      ? []
      : cfg.hand.map((p) => {
          const b = k.button('bg-hand', '', () => {
            if (busy) return;
            from = null;
            held = held === p ? '' : p;
            draw();
          });
          b.dataset.piece = p;
          b.innerHTML = cfg.art[p]!.svg;
          b.setAttribute('aria-label', cfg.art[p]!.name);
          return b;
        });
    root.append(board, status, left);
    if (hands.length) {
      const row = k.make('div', 'pz-bar');
      row.append(k.make('span', '', k.say('hand')), ...hands);
      root.append(row);
    }
    draw();
    turn();
    if (first) status.textContent = first;
  };
  intro();
  return { destroy: k.clear };
}
