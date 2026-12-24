/** 玩家秤天平（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerLibs } from '@/core/interactive/playerKit';

export interface BalanceConfig {
  title: string;
  intro: string;
  win: string;
  lose: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  /** 每一枚的圖 */
  art: string[];
  stand: string;
  beam: string;
  fake: 'heavy' | 'light' | 'unknown';
  worst: boolean;
  times: number;
  unit: string;
  thing: string;
  labels: Record<string, string>;
}
export function mountBalance(
  root: HTMLElement,
  cfg: BalanceConfig,
  { kit }: PlayerLibs,
): { destroy(): void } {
  const k = kit(root, cfg);
  const n = cfg.art.length;
  const intro = () => {
    k.cover(cfg.intro, [k.button('pz-btn pz-go', k.say('start'), play)]);
  };
  const play = () => {
    k.fresh();
    /** 還可能的情形：第幾枚是假的、比較重（1）還是比較輕（-1） */
    let maybe: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      if (cfg.fake !== 'light') maybe.push([i, 1]);
      if (cfg.fake !== 'heavy') maybe.push([i, -1]);
    }
    if (!cfg.worst) maybe = [maybe[Math.floor(Math.random() * maybe.length)]!];
    /** 0 桌上、-1 左盤、1 右盤 */
    const where = Array<number>(n).fill(0);
    let picked = -1;
    let rest = cfg.times;
    let busy = false;
    let count = 0;
    const words = (key: string, v: Record<string, string | number> = {}) =>
      k.say(key, { unit: cfg.unit, thing: cfg.thing, ...v });
    const bar = k.make('div', 'pz-bar');
    const left = k.make('strong');
    bar.append(left);
    const scale = k.make('div', 'bp-scale');
    const stand = k.make('div', 'bp-stand');
    stand.innerHTML = cfg.stand;
    const beam = k.make('div', 'bp-beam');
    beam.innerHTML = cfg.beam;
    const pans = [-1, 1].map((side) => {
      const p = k.make('div', `bp-pan ${side < 0 ? 'bp-l' : 'bp-r'}`);
      p.setAttribute('role', 'group');
      p.setAttribute('aria-label', k.say(side < 0 ? 'left' : 'right'));
      p.addEventListener('click', (e) => {
        if (e.target === p && picked >= 0) put(side);
      });
      return p;
    });
    scale.append(stand, beam, ...pans);
    const pool = k.make('div', 'bp-pool');
    pool.setAttribute('role', 'group');
    pool.setAttribute('aria-label', k.say('pool'));
    const coins = cfg.art.map((art, i) => {
      const b = k.button('bp-coin', '', () => {
        if (busy) return;
        if (where[i]) {
          where[i] = 0;
          tilt(0);
        }
        picked = picked === i ? -1 : i;
        draw();
      });
      b.innerHTML = art;
      return b;
    });
    const status = k.live();
    const log = k.make('ol', 'bp-log');
    const tilt = (v: number) => scale.style.setProperty('--tilt', String(v));
    const put = (side: number) => {
      if (busy || picked < 0) return;
      where[picked] = side;
      picked = -1;
      tilt(0);
      draw();
    };
    const toL = k.button('pz-btn', k.say('toLeft'), () => put(-1));
    const toR = k.button('pz-btn', k.say('toRight'), () => put(1));
    const clear = k.button('pz-btn', k.say('toPool'), () => {
      if (busy) return;
      where.fill(0);
      tilt(0);
      draw();
    });
    const weigh = k.button('pz-btn pz-go', k.say('weigh'), () => {
      if (busy || !rest) return;
      const [a, b] = [-1, 1].map((s) => where.flatMap((w, i) => (w === s ? [i] : [])));
      if (!a!.length || !b!.length) {
        status.textContent = k.say('empty');
        return;
      }
      /* 三種結果各還剩哪些可能；放的數目不一樣時，多的那邊一定比較重 */
      const more = Math.sign(b!.length - a!.length);
      const ways: Record<string, [number, number][]> = { '-1': [], '0': [], '1': [] };
      for (const m of maybe) ways[String(more || where[m[0]]! * m[1])]!.push(m);
      let best = 0;
      let most = -1;
      for (const r of [0, -1, 1])
        if (ways[String(r)]!.length > most) {
          most = ways[String(r)]!.length;
          best = r;
        }
      maybe = ways[String(best)]!;
      rest--;
      count++;
      tilt(best);
      const r = k.say(best < 0 ? 'heavyLeft' : best > 0 ? 'heavyRight' : 'even');
      const names = (x: number[]) => x.map((i) => i + 1).join('、');
      status.textContent = `${r}。${rest ? '' : words('over')}`;
      log.append(k.make('li', '', k.say('log', { n: count, a: names(a!), b: names(b!), r })));
      draw(false);
    });
    const accuse = k.button('pz-btn', words('accuse'), () => {
      if (busy || picked < 0) return;
      busy = true;
      const won = maybe.every((m) => m[0] === picked);
      k.cover(
        won ? cfg.win : cfg.lose,
        [k.button('pz-btn', k.say('again'), intro)],
        won ? 'win' : 'lose',
      );
    });
    const draw = (talk = true) => {
      left.textContent = k.say('rest', { n: rest });
      const focus = document.activeElement;
      coins.forEach((c, i) => {
        const home = where[i] ? pans[where[i]! < 0 ? 0 : 1]! : pool;
        if (c.parentElement !== home) home.append(c);
        c.setAttribute('aria-pressed', String(picked === i));
        c.setAttribute(
          'aria-label',
          words('coin', {
            n: i + 1,
            where: k.say(where[i] ? (where[i]! < 0 ? 'left' : 'right') : 'pool'),
          }),
        );
      });
      /* 桌上的照編號排 */
      for (const [i, c] of coins.entries()) if (!where[i]) pool.append(c);
      if (focus instanceof HTMLElement && root.contains(focus))
        focus.focus({ preventScroll: true });
      toL.disabled = toR.disabled = picked < 0;
      accuse.disabled = picked < 0;
      clear.disabled = where.every((w) => !w);
      weigh.disabled = !rest;
      if (talk)
        status.textContent =
          picked < 0 ? (rest ? words('pick') : words('over')) : k.say('chosen', { n: picked + 1 });
    };
    const moves = k.make('div', 'pz-bar');
    moves.append(toL, toR, clear);
    const acts = k.make('div', 'pz-bar bp-acts');
    acts.append(weigh, accuse);
    root.append(bar, scale, pool, status, moves, acts, log);
    draw();
  };
  intro();
  return { destroy: k.clear };
}
