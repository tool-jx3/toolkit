/** 玩家搭電梯（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerKit } from '@/core/interactive/playerKit';
import type { openSealed, SealedText } from '@/core/interactive/seal';

export interface ElevatorConfig {
  title: string;
  intro: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  columns: number;
  floors: { label: string; scene: string; on: string; off: string }[];
  /** 沒有字的按鈕 */
  blank: string;
  start: number;
  /** 答案要按幾次（順序本身不在裡面） */
  length: number;
  sealed: SealedText | null;
  /** 試玩：直接比對；內容是 [隱藏樓層, 門打開看到的] */
  plain: { code: string; text: string } | null;
  labels: Record<string, string>;
}
export function mountElevator(
  root: HTMLElement,
  cfg: ElevatorConfig,
  { kit, open }: { kit: PlayerKit; open: typeof openSealed },
): { destroy(): void } {
  const k = kit(root, cfg);
  let alive = true;
  const intro = () => {
    k.cover(cfg.intro, [k.button('pz-btn pz-go', k.say('start'), play)]);
  };
  const play = () => {
    k.fresh();
    let at = cfg.start;
    let busy = false;
    let log: number[] = [];
    const car = k.make('div', 'ev-car');
    const view = k.make('div', 'ev-view');
    const scene = k.make('p', 'ev-scene');
    const left = k.make('span', 'ev-door ev-left');
    const right = k.make('span', 'ev-door ev-right');
    view.append(scene, left, right);
    const side = k.make('div', 'ev-panel');
    const screen = k.make('div', 'ev-screen');
    const arrow = k.make('span', 'ev-arrow');
    const digits = k.make('strong', '', cfg.floors[at]!.label);
    screen.append(arrow, digits);
    const grid = k.make('div', 'ev-grid');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', k.say('panel'));
    grid.style.gridTemplateColumns = `repeat(${cfg.columns},minmax(0,76px))`;
    const status = k.live();
    status.textContent = k.say('now', { name: cfg.floors[at]!.label });
    const draw = (i: number, on: boolean) => {
      buttons[i]!.innerHTML = on ? cfg.floors[i]!.on : cfg.floors[i]!.off;
    };
    const buttons = cfg.floors.map((f, i) => {
      const b = k.button('ev-btn', '', () => void press(i));
      b.setAttribute('aria-label', k.say('press', { name: f.label }));
      grid.append(b);
      return b;
    });
    for (const i of cfg.floors.keys()) draw(i, false);
    if (cfg.blank) {
      const b = k.button('ev-btn', '', () => {
        if (!busy) status.textContent = k.say('dead');
      });
      b.innerHTML = cfg.blank;
      b.setAttribute('aria-label', k.say('blank'));
      grid.append(b);
    }
    /** 最後幾次按的是不是答案 */
    const secret = async (): Promise<string | null> => {
      if (log.length < cfg.length) return null;
      const code = `F${log.slice(-cfg.length).join('-')}`;
      if (cfg.plain) return cfg.plain.code === code ? cfg.plain.text : null;
      return open(code, cfg.sealed!);
    };
    const press = async (i: number) => {
      if (busy) return;
      busy = true;
      grid.classList.add('ev-busy');
      draw(i, true);
      log = [...log, i].slice(-12);
      const found = await secret();
      if (!alive) return;
      view.classList.remove('ev-open');
      const from = at;
      const steps = Math.abs(i - from);
      const up = i < from;
      status.textContent = steps || found !== null ? k.say(up ? 'up' : 'down') : '';
      arrow.textContent = steps || found !== null ? (up ? '▲' : '▼') : '';
      const each = Math.min(420, 2200 / Math.max(1, steps));
      for (let n = 1; n <= steps; n++)
        k.later(500 + n * each, () => {
          digits.textContent = cfg.floors[from + (up ? -n : n)]!.label;
        });
      const done = 700 + steps * each;
      if (found !== null) {
        const [label, text] = JSON.parse(found) as [string, string];
        k.later(done, () => {
          screen.classList.add('ev-odd');
          arrow.textContent = '▼';
          digits.textContent = label;
        });
        k.later(done + 1500, () => {
          draw(i, false);
          arrow.textContent = '';
          scene.textContent = text;
          view.classList.add('ev-open');
          root.dataset.done = '1';
          status.textContent = k.say('now', { name: label });
          const out = k.button('pz-btn pz-go', k.say('leave'), () => {
            k.cover(text, [k.button('pz-btn', k.say('again'), intro)], 'win');
          });
          const bar = k.make('div', 'pz-bar');
          bar.append(out);
          root.append(bar);
          out.focus();
        });
        return;
      }
      at = i;
      k.later(done, () => {
        draw(i, false);
        arrow.textContent = '';
        scene.textContent = cfg.floors[i]!.scene || k.say('empty');
        view.classList.add('ev-open');
        status.textContent = `${k.say('now', { name: cfg.floors[i]!.label })}${scene.textContent}`;
        busy = false;
        grid.classList.remove('ev-busy');
      });
    };
    side.append(screen, grid);
    car.append(view, side);
    root.append(car, status);
    delete root.dataset.done;
  };
  intro();
  return {
    destroy() {
      alive = false;
      k.clear();
    },
  };
}
