/**
 * 跑一個示範：兩格收到同樣的輸入，一步固定 1/120 秒，所以同樣的秒數一定畫出同樣的圖。
 * 沒有人在玩時照示範自己的安排演，按了鍵就換成玩家控制。會用 toString() 放進匯出的 HTML，不可以用到函式外面的東西。
 */
import type { Kit } from './kit';
import type { Demo, Input, Key, Say, SoundName, Vals } from './types';

export interface RunnerOptions {
  /** 幾格 */
  lanes: number;
  loop: number;
  /** 玩家停手幾秒後換回自動演（0 是不換回） */
  idle?: number;
  onSound?: (name: SoundName, level: number) => void;
}
export function makeRunner(
  U: Kit,
  def: Pick<Demo, 'init' | 'make'>,
  values: Vals,
  { lanes, loop, idle = 8, onSound }: RunnerOptions,
) {
  const STEP = 1 / 120;
  const sim = def.make(U);
  let P = values;
  let states: object[] = [];
  let t = 0;
  let left = 0;
  let auto = true;
  let quiet = 0;
  let last = '';
  let keys = new Set<Key>();
  /** 按下去又很快放開的也要算到一次 */
  let taps = new Set<Key>();
  let at: { x: number; y: number } | null = null;
  let clicked = false;
  const onOf = (i: number) => lanes === 1 || i === 1;
  const fresh = () => {
    states = Array.from({ length: lanes }, (_, i) => def.init(P, onOf(i), U));
    t = 0;
    last = '';
  };
  const wake = () => {
    quiet = 0;
    if (!auto) return;
    auto = false;
    fresh();
  };
  const tick = () => {
    if (auto && t >= loop - 1e-9) fresh();
    const held = auto
      ? (sim.bot?.(states[lanes - 1]!, P, t) ?? '')
      : [...new Set([...keys, ...taps])].join('');
    const before = last;
    states.forEach((s, i) => {
      const on = onOf(i);
      const I: Input = {
        l: held.includes('l'),
        r: held.includes('r'),
        u: held.includes('u'),
        d: held.includes('d'),
        a: held.includes('a'),
        b: held.includes('b'),
        hit: (k) => held.includes(k) && !before.includes(k),
        at,
        click: clicked && !auto,
        auto,
        snd: (name, level = 1) => {
          if (on) onSound?.(name, level);
        },
      };
      sim.step(s, STEP, P, I, on);
    });
    last = held;
    taps = new Set();
    clicked = false;
    t += STEP;
    if (!auto && idle) {
      quiet = keys.size ? 0 : quiet + STEP;
      if (quiet > idle) {
        auto = true;
        fresh();
      }
    }
  };
  fresh();
  return {
    /** 往前走幾秒 */
    run(seconds: number) {
      left += seconds;
      let n = Math.floor(left / STEP + 1e-6);
      left -= n * STEP;
      while (n-- > 0) tick();
    },
    draw(c: CanvasRenderingContext2D, i: number, w: number, h: number) {
      c.save();
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      sim.draw(c, states[i]!, P, onOf(i), w, h);
      c.restore();
    },
    say: (i: number): Say => sim.say?.(states[i]!, P, onOf(i)) ?? [''],
    set(next: Vals, again = false) {
      P = next;
      if (again) {
        left = 0;
        fresh();
      }
    },
    restart() {
      auto = true;
      quiet = 0;
      left = 0;
      keys = new Set();
      taps = new Set();
      fresh();
    },
    key(k: Key, down: boolean) {
      if (down) {
        wake();
        if (!keys.has(k)) taps.add(k);
        keys.add(k);
      } else keys.delete(k);
    },
    release() {
      keys = new Set();
    },
    point(p: { x: number; y: number } | null, click = false) {
      at = p;
      if (click) {
        wake();
        clicked = true;
      }
    },
    get auto() {
      return auto;
    },
    get time() {
      return t;
    },
  };
}
export type Runner = ReturnType<typeof makeRunner>;
