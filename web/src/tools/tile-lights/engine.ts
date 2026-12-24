/** 玩家按石板（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerLibs } from '@/core/interactive/playerKit';

export interface LightsConfig {
  title: string;
  intro: string;
  win: string;
  lose: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  cols: number;
  /** 每一格亮、暗的圖；缺格是 null */
  art: ({ on: string; off: string } | null)[];
  touch: number[][];
  start: boolean[];
  lit: boolean;
  limit: number;
  time: number;
  /** 寫在下面的規則 */
  rule: string;
  labels: Record<string, string>;
}
export function mountLights(
  root: HTMLElement,
  cfg: LightsConfig,
  { kit }: PlayerLibs,
): { destroy(): void } {
  const k = kit(root, cfg);
  const intro = () => {
    k.cover(cfg.intro, [k.button('pz-btn pz-go', k.say('start'), play)]);
  };
  const finish = (won: boolean) => {
    k.cover(
      won ? cfg.win : cfg.lose,
      [k.button('pz-btn', k.say('again'), intro)],
      won ? 'win' : 'lose',
    );
  };
  const play = () => {
    k.fresh();
    let state = [...cfg.start];
    let log: number[] = [];
    let over = false;
    const all = cfg.art.filter(Boolean).length;
    const bar = k.make('div', 'pz-bar');
    const lit = k.make('strong');
    const count = k.make('span');
    const time = k.make('span', 'tl-time');
    bar.append(lit, count, time);
    const board = k.make('div', 'tl-board');
    board.setAttribute('role', 'group');
    board.setAttribute('aria-label', k.say('board'));
    board.style.gridTemplateColumns = `repeat(${cfg.cols},1fr)`;
    const cells = cfg.art.map((a, i) => {
      if (!a) {
        board.append(k.make('span'));
        return null;
      }
      const b = k.button('tl-cell', '', () => {
        if (over) return;
        log.push(i);
        flip(i);
        update();
      });
      const on = k.make('span', 'tl-on');
      on.innerHTML = a.on;
      const off = k.make('span', 'tl-off');
      off.innerHTML = a.off;
      b.append(off, on);
      b.addEventListener('keydown', (e) => {
        const by = (
          { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cfg.cols, ArrowDown: cfg.cols } as Record<
            string,
            number
          >
        )[e.key];
        if (!by) return;
        e.preventDefault();
        for (let j = i + by; j >= 0 && j < cells.length; j += by) {
          if (Math.abs(by) === 1 && Math.floor(j / cfg.cols) !== Math.floor(i / cfg.cols)) break;
          if (cells[j]) {
            cells[j]!.focus();
            break;
          }
        }
      });
      board.append(b);
      return b;
    });
    const flip = (i: number) => {
      for (const j of cfg.touch[i]!) state[j] = !state[j];
    };
    const status = k.live();
    status.textContent = cfg.rule;
    const update = () => {
      let n = 0;
      cells.forEach((c, i) => {
        if (!c) return;
        if (state[i]) n++;
        c.classList.toggle('tl-lit', state[i]);
        c.setAttribute('aria-pressed', String(!!state[i]));
        c.setAttribute(
          'aria-label',
          k.say('cell', {
            x: (i % cfg.cols) + 1,
            y: Math.floor(i / cfg.cols) + 1,
            state: k.say(state[i] ? 'on' : 'off'),
          }),
        );
      });
      lit.textContent = k.say('lit', { n, all });
      count.textContent = cfg.limit
        ? k.say('left', { n: cfg.limit - log.length })
        : k.say('moves', { n: log.length });
      const won = n === (cfg.lit ? all : 0);
      if (won || (cfg.limit && log.length >= cfg.limit)) {
        over = true;
        k.later(900, () => finish(won));
      }
      undo.disabled = reset.disabled = over || !log.length;
    };
    const undo = k.button('pz-btn', k.say('undo'), () => {
      const i = log.pop();
      if (i !== undefined) flip(i);
      update();
    });
    const reset = k.button('pz-btn', k.say('reset'), () => {
      state = [...cfg.start];
      log = [];
      update();
    });
    const tools = k.make('div', 'pz-bar');
    tools.append(undo, reset);
    root.append(bar, board, status, tools);
    if (cfg.time)
      k.countdown(time, cfg.time, () => {
        if (!over) finish(false);
      });
    update();
  };
  intro();
  return { destroy: k.clear };
}
