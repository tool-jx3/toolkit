/** 玩家推滑塊（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerLibs } from '@/core/interactive/playerKit';

export interface SlideConfig {
  title: string;
  intro: string;
  win: string;
  lose: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  size: number;
  /** 地板的圖（含邊框，邊框寬 rim 格） */
  floor: string;
  rim: number;
  blocks: { x: number; y: number; len: number; dir: 'h' | 'v'; name: string; art: string }[];
  stones: { x: number; y: number }[];
  /** 最多滑幾次，0＝不限 */
  limit: number;
  time: number;
  labels: Record<string, string>;
}
export function mountSlide(
  root: HTMLElement,
  cfg: SlideConfig,
  { kit }: PlayerLibs,
): { destroy(): void } {
  const k = kit(root, cfg);
  const n = cfg.size;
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
    const at = cfg.blocks.map((b) => (b.dir === 'h' ? b.x : b.y));
    /** 滑過的紀錄；同一塊連續滑算一次 */
    let log: { i: number; from: number; to: number }[] = [];
    let over = false;
    const bar = k.make('div', 'pz-bar');
    const count = k.make('strong');
    const time = k.make('span', 'sl-time');
    bar.append(count, time);
    const board = k.make('div', 'sl-board');
    board.setAttribute('role', 'group');
    board.setAttribute('aria-label', k.say('board'));
    const floor = k.make('div', 'sl-floor');
    floor.innerHTML = cfg.floor;
    const area = k.make('div', 'sl-area');
    board.append(floor, area);
    const status = k.live();
    status.textContent = k.say('how');
    const pct = (v: number) => `${(v / n) * 100}%`;
    /** 往回、往前最多幾格 */
    const room = (i: number): [number, number] => {
      const busy = new Set<number>();
      for (const s of cfg.stones) busy.add(s.y * n + s.x);
      cfg.blocks.forEach((b, j) => {
        if (j === i) return;
        for (let c = 0; c < b.len; c++)
          busy.add(b.dir === 'h' ? b.y * n + at[j]! + c : (at[j]! + c) * n + b.x);
      });
      const b = cfg.blocks[i]!;
      const cell = (p: number) => (b.dir === 'h' ? b.y * n + p : p * n + b.x);
      let lo = at[i]!;
      while (lo > 0 && !busy.has(cell(lo - 1))) lo--;
      let hi = at[i]!;
      while (hi + b.len < n && !busy.has(cell(hi + b.len))) hi++;
      return [lo, hi];
    };
    const used = () => log.length;
    const place = (i: number, p = at[i]!) => {
      const b = cfg.blocks[i]!;
      const e = pieces[i]!;
      e.style.left = pct(b.dir === 'h' ? p : b.x);
      e.style.top = pct(b.dir === 'v' ? p : b.y);
    };
    const update = () => {
      cfg.blocks.forEach((b, i) => {
        place(i);
        pieces[i]!.setAttribute(
          'aria-label',
          k.say('piece', {
            name: b.name,
            x: (b.dir === 'h' ? at[i]! : b.x) + 1,
            y: (b.dir === 'v' ? at[i]! : b.y) + 1,
            way: k.say(b.dir),
          }),
        );
      });
      count.textContent = cfg.limit
        ? k.say('left', { n: cfg.limit - used() })
        : k.say('moves', { n: used() });
      undo.disabled = reset.disabled = over || !log.length;
      const key = cfg.blocks[0]!;
      if (over) return;
      if (at[0]! + key.len === n) {
        over = true;
        undo.disabled = reset.disabled = true;
        pieces[0]!.classList.add('sl-out');
        k.later(900, () => finish(true));
      } else if (cfg.limit && used() >= cfg.limit) {
        over = true;
        k.later(900, () => finish(false));
      }
    };
    const slide = (i: number, to: number) => {
      if (over || to === at[i]) return;
      const last = log[log.length - 1];
      if (last?.i === i) {
        last.to = to;
        if (last.to === last.from) log.pop();
      } else log.push({ i, from: at[i]!, to });
      at[i] = to;
      update();
    };
    const pieces = cfg.blocks.map((b, i) => {
      const e = k.button(`sl-piece sl-${b.dir}`, '', () => undefined);
      e.innerHTML = b.art;
      e.style.width = pct(b.dir === 'h' ? b.len : 1);
      e.style.height = pct(b.dir === 'v' ? b.len : 1);
      let grab: { from: number; lo: number; hi: number; at: number } | null = null;
      e.addEventListener('pointerdown', (v) => {
        if (over || v.button) return;
        const [lo, hi] = room(i);
        grab = { from: b.dir === 'h' ? v.clientX : v.clientY, lo, hi, at: at[i]! };
        e.setPointerCapture(v.pointerId);
        e.classList.add('sl-held');
      });
      e.addEventListener('pointermove', (v) => {
        if (!grab) return;
        const cell = area.getBoundingClientRect().width / n;
        const by = ((b.dir === 'h' ? v.clientX : v.clientY) - grab.from) / cell;
        grab.at = Math.min(grab.hi, Math.max(grab.lo, at[i]! + by));
        place(i, grab.at);
      });
      const drop = () => {
        if (!grab) return;
        const to = Math.round(grab.at);
        grab = null;
        e.classList.remove('sl-held');
        place(i);
        slide(i, to);
      };
      e.addEventListener('pointerup', drop);
      e.addEventListener('pointercancel', drop);
      e.addEventListener('keydown', (v) => {
        const by = (
          (b.dir === 'h'
            ? { ArrowLeft: -1, ArrowRight: 1 }
            : { ArrowUp: -1, ArrowDown: 1 }) as Record<string, number>
        )[v.key];
        if (!/^Arrow/.test(v.key)) return;
        v.preventDefault();
        if (!by) return;
        const [lo, hi] = room(i);
        slide(i, Math.min(hi, Math.max(lo, at[i]! + by)));
      });
      area.append(e);
      return e;
    });
    const undo = k.button('pz-btn', k.say('undo'), () => {
      const last = log.pop();
      if (last) at[last.i] = last.from;
      update();
    });
    const reset = k.button('pz-btn', k.say('reset'), () => {
      cfg.blocks.forEach((b, i) => {
        at[i] = b.dir === 'h' ? b.x : b.y;
      });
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
