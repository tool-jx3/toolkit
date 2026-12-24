/** 玩家倒水（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerKit } from '@/core/interactive/playerKit';
import type { pour } from './rules';

export interface JugConfig {
  title: string;
  intro: string;
  win: string;
  lose: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  goal: string;
  rule: string;
  tap: boolean;
  sizes: number[];
  names: string[];
  start: number[];
  target: number;
  unit: string;
  /** 每個容器裝 0、1、2… 時的圖 */
  art: string[][];
  limit: number;
  labels: Record<string, string>;
}
export function mountJugs(
  root: HTMLElement,
  cfg: JugConfig,
  { kit, move }: { kit: PlayerKit; move: typeof pour },
): { destroy(): void } {
  const k = kit(root, cfg);
  const intro = () => {
    k.cover(cfg.intro, [k.button('pz-btn pz-go', k.say('start'), play)]);
  };
  const play = () => {
    k.fresh();
    let log: number[][] = [[...cfg.start]];
    let from: number | null = null;
    let over = false;
    const goal = k.make('p', 'jp-goal', cfg.goal);
    const count = k.make('p', 'jp-count');
    const shelf = k.make('div', 'jp-shelf');
    const status = k.live();
    const now = () => log[log.length - 1]!;
    const apply = (a: number, b: number) => {
      const next = move(cfg.sizes, now(), { a, b });
      from = null;
      /* 沒有變的不算一步 */
      if (next.join() !== now().join()) log.push(next);
      update();
    };
    const jugs = cfg.sizes.map((_, i) => {
      const box = k.make('div', 'jp-box');
      const b = k.button('jp-jug', '', () => {
        if (over) return;
        if (from === null) {
          if (!now()[i]) return;
          from = i;
        } else if (from === i) from = null;
        else {
          apply(from, i);
          return;
        }
        update();
      });
      const text = k.make('span', 'jp-now');
      box.append(b, text);
      if (cfg.tap) {
        const row = k.make('div', 'jp-tools');
        row.append(
          k.button('pz-btn', k.say('fill'), () => !over && apply(-1, i)),
          k.button('pz-btn', k.say('dump'), () => !over && apply(i, -1)),
        );
        row.querySelectorAll('button').forEach((e, n) => {
          e.setAttribute('aria-label', `${cfg.names[i]}：${k.say(n ? 'dump' : 'fill')}`);
        });
        box.append(row);
      }
      shelf.append(box);
      return { b, text };
    });
    const undo = k.button('pz-btn', k.say('undo'), () => {
      log.pop();
      from = null;
      update();
    });
    const reset = k.button('pz-btn', k.say('reset'), () => {
      log = [[...cfg.start]];
      from = null;
      update();
    });
    const update = () => {
      const s = now();
      jugs.forEach(({ b, text }, i) => {
        b.innerHTML = cfg.art[i]![s[i]!]!;
        b.setAttribute('aria-pressed', String(from === i));
        b.setAttribute(
          'aria-label',
          k.say('jug', { name: cfg.names[i]!, size: cfg.sizes[i]!, now: s[i]! }),
        );
        text.textContent = `${s[i]} / ${cfg.sizes[i]} ${cfg.unit}`;
      });
      const used = log.length - 1;
      count.textContent = cfg.limit
        ? k.say('left', { n: cfg.limit - used })
        : k.say('moves', { n: used });
      status.textContent = from === null ? cfg.rule : k.say('from', { name: cfg.names[from]! });
      const won = s.includes(cfg.target);
      if (won || (cfg.limit && used >= cfg.limit)) {
        over = true;
        k.later(900, () =>
          k.cover(
            won ? cfg.win : cfg.lose,
            [k.button('pz-btn', k.say('again'), intro)],
            won ? 'win' : 'lose',
          ),
        );
      }
      undo.disabled = reset.disabled = over || !used;
    };
    const bar = k.make('div', 'pz-bar');
    bar.append(undo, reset);
    root.append(goal, count, shelf, status, bar);
    update();
  };
  intro();
  return { destroy: k.clear };
}
