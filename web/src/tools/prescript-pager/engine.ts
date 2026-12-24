/** 呼叫器（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerLibs } from '@/core/interactive/playerKit';
import type { scramble } from './rules';

export interface PagerConfig {
  title: string;
  intro: string;
  orders: { text: string; limit: number }[];
  turn: 'order' | 'random';
  mark: string;
  glyphs: [string, string];
  reveal: number;
  done: string;
  fail: string;
  doneText: string;
  failText: string;
  endText: string;
  tally: boolean;
  sound: boolean;
  /** 紋樣（SVG 的內容，畫在 -55～55 的框裡） */
  emblem: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  labels: Record<string, string>;
}
export function mountPager(
  root: HTMLElement,
  cfg: PagerConfig,
  libs: PlayerLibs & { scramble: typeof scramble },
): { destroy(): void } {
  const K = libs.kit(root, {
    title: cfg.title,
    accent: cfg.accent,
    labels: cfg.labels,
    opening: cfg.opening,
  });
  const quick = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let audio: AudioContext | null = null;
  let sound = cfg.sound;
  const beep = (freq: number, from: number, len: number, gain = 0.05) => {
    if (!sound) return;
    try {
      audio = audio ?? new AudioContext();
      void audio.resume();
      const t = audio.currentTime + from;
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = 'square';
      o.frequency.value = freq;
      g.gain.setValueAtTime(gain, t);
      g.gain.setValueAtTime(gain, t + len * 0.8);
      g.gain.linearRampToValueAtTime(0, t + len);
      o.connect(g);
      g.connect(audio.destination);
      o.start(t);
      o.stop(t + len);
    } catch {
      /* 沒有聲音也能用 */
    }
  };
  let pass = 0;
  let miss = 0;
  let count = 0;
  let left: number[] = [];
  let last = -1;
  /** 下一則；隨機的發完一輪再洗，而且不會連續兩次一樣 */
  const draw = (): number => {
    if (cfg.turn === 'order') return count < cfg.orders.length ? count : -1;
    if (!left.length) left = cfg.orders.map((_, i) => i);
    let pool = left.filter((i) => i !== last);
    if (!pool.length) pool = left;
    const i = pool[Math.floor(Math.random() * pool.length)] as number;
    left = left.filter((x) => x !== i);
    return i;
  };

  const device = () => {
    K.fresh();
    const box = K.make('div', 'pp-body');
    const lcd = K.make('div', 'pp-lcd');
    const words = K.make('p', 'pp-words');
    lcd.setAttribute('aria-hidden', 'true');
    lcd.append(words);
    const side = K.make('div', 'pp-side');
    const lamp = K.make('i', 'pp-lamp');
    const badge = K.make('span', 'pp-badge');
    badge.innerHTML = `<svg viewBox="-55 -55 110 110" aria-hidden="true">${cfg.emblem}</svg>`;
    side.append(lamp, badge);
    box.append(lcd, side, K.make('span', 'pp-mark', cfg.mark));
    const status = K.live('pz-status pp-status');
    const clock = K.make('p', 'pp-clock');
    const bar = K.make('div', 'pz-bar');
    const tally = K.make('p', 'pp-tally');
    root.append(box, status, clock, bar);
    if (cfg.tally) root.append(tally);
    if (cfg.sound) {
      const label = K.make('label', 'pp-sound');
      const c = K.make('input');
      c.type = 'checkbox';
      c.checked = sound;
      c.addEventListener('change', () => {
        sound = c.checked;
      });
      label.append(c, document.createTextNode(K.say('sound')));
      root.append(label);
    }
    const score = () => {
      tally.textContent = K.say('sum', { a: cfg.done, n: pass, b: cfg.fail, m: miss });
    };
    const ring = () => {
      root.dataset.state = 'ring';
      status.textContent = K.say('waiting');
      for (const at of [0, 0.16, 0.6, 0.76]) beep(1960, at, 0.09);
      const read = K.button('pz-btn pz-go', K.say('read'), open);
      bar.replaceChildren(read);
      read.focus();
    };
    const wait = () => {
      root.dataset.state = 'idle';
      words.textContent = '';
      clock.textContent = '';
      status.textContent = K.say('idle');
      bar.replaceChildren();
      K.later(quick ? 60 : 900, ring);
    };
    const finish = () => {
      root.dataset.state = 'end';
      words.textContent = cfg.endText;
      status.textContent = cfg.endText;
      bar.replaceChildren(
        K.button('pz-btn', K.say('again'), () => {
          pass = miss = count = 0;
          left = [];
          last = -1;
          score();
          wait();
        }),
      );
    };
    const settle = (ok: boolean, late = false) => {
      K.clear();
      count++;
      if (ok) pass++;
      else miss++;
      beep(ok ? 1320 : 220, 0, ok ? 0.12 : 0.4);
      if (ok) beep(1760, 0.13, 0.16);
      root.dataset.state = ok ? 'done' : 'fail';
      clock.textContent = '';
      const said = ok ? cfg.doneText : cfg.failText;
      words.textContent = said;
      status.textContent = (late ? K.say('late') : '') + said;
      score();
      const more = cfg.turn === 'random' || count < cfg.orders.length;
      const next = K.button('pz-btn pz-go', K.say('next'), more ? wait : finish);
      bar.replaceChildren(next);
      next.focus();
    };
    const open = () => {
      const at = draw();
      const order = cfg.orders[at];
      if (!order) {
        finish();
        return;
      }
      last = at;
      root.dataset.state = 'read';
      status.textContent = K.say('decoding');
      const yes = K.button('pz-btn pz-go', cfg.done, () => settle(true));
      const no = K.button('pz-btn pp-no', cfg.fail, () => settle(false));
      yes.disabled = no.disabled = true;
      bar.replaceChildren(yes, no);
      const size = Array.from(order.text).length;
      words.style.fontSize = size > 70 ? '1.05em' : size > 40 ? '1.25em' : '1.55em';
      const noise = quick ? 0 : 500;
      const all = quick ? 1 : cfg.reveal * 1000;
      const t0 = Date.now();
      let was = 0;
      const step = () => {
        const t = Date.now() - t0;
        const shown = Math.min(size, Math.max(0, Math.floor(((t - noise) / all) * size)));
        words.textContent = libs.scramble(order.text, shown, Math.floor(t / 55), cfg.glyphs);
        if (shown > was) beep(2600, 0, 0.012, 0.018);
        was = shown;
        if (shown < size) {
          K.later(45, step);
          return;
        }
        root.dataset.state = 'order';
        status.textContent = K.say('order', { x: order.text });
        yes.disabled = no.disabled = false;
        yes.focus();
        if (order.limit) K.countdown(clock, order.limit, () => settle(false, true));
        else clock.textContent = K.say('act');
      };
      step();
    };
    score();
    wait();
  };
  K.cover(cfg.intro, [K.button('pz-btn pz-go', K.say('start'), device)]);
  return {
    destroy() {
      K.clear();
      void audio?.close();
      audio = null;
    },
  };
}
