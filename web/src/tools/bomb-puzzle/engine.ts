/**
 * 玩家操作的炸彈（試玩與匯出的 HTML 是同一份）。
 * 用 `toString()` 原樣放進 HTML：mountBomb 不可以用到函式外面的東西。
 */
export type PlayModule =
  | { kind: 'wires'; wires: { color: string; name: string }[]; cut: number }
  | { kind: 'symbols'; keys: { name: string; svg: string }[]; order: number[] }
  | { kind: 'letters'; wheels: string[]; word: string }
  | { kind: 'switches'; lamps: { color: string; name: string }[]; start: boolean[]; up: boolean[] };
export interface BombConfig {
  title: string;
  intro: string;
  win: string;
  lose: string;
  time: number;
  strikes: number;
  serial: string;
  batteries: number;
  modules: PlayModule[];
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  labels: Record<string, string>;
}

export function mountBomb(root: HTMLElement, cfg: BombConfig): { destroy(): void } {
  const T = cfg.labels;
  const say = (k: string, v: Record<string, string | number> = {}) =>
    (T[k] ?? '').replace(/\{(\w+)\}/g, (_, n: string) => String(v[n] ?? ''));
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const button = (cls: string, text: string, label: string, go: () => void) => {
    const b = make('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', go);
    return b;
  };
  let timer = 0;
  let ctx: AudioContext | null = null;
  let alive = true;
  const beep = (f: number, len: number, type: OscillatorType = 'square', gain = 0.05) => {
    if (!ctx || !sound.checked) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + len);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + len);
  };
  const sound = make('input');
  sound.type = 'checkbox';
  sound.checked = true;

  const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  /** 封面鋪上開場圖 */
  const scene = (box: HTMLElement) => {
    if (!cfg.opening) return;
    box.classList.add('pz-scene');
    const art = make('div', 'pz-art');
    art.innerHTML = cfg.opening;
    box.append(art);
  };
  const intro = () => {
    root.replaceChildren();
    root.className = 'bm';
    root.style.setProperty('--bm-accent', cfg.accent);
    const box = make('div', 'bm-cover');
    scene(box);
    if (cfg.title) box.append(make('h1', 'bm-title', cfg.title));
    if (cfg.intro) box.append(make('p', 'bm-text', cfg.intro));
    box.append(
      make('p', 'bm-big', clock(cfg.time)),
      button('bm-btn bm-go', T.start ?? '', '', play),
    );
    root.append(box);
  };

  const play = () => {
    try {
      ctx = ctx ?? new AudioContext();
      void ctx.resume();
    } catch {
      /* 沒有聲音也能玩 */
    }
    root.replaceChildren();
    const end = Date.now() + cfg.time * 1000;
    let strikes = 0;
    let left = cfg.modules.length;
    let over = false;
    const top = make('div', 'bm-top');
    const time = make('strong', 'bm-time', clock(cfg.time));
    const miss = make('span', 'bm-miss');
    const status = make('p', 'bm-status');
    status.setAttribute('role', 'status');
    const showMiss = () => {
      miss.textContent = `${T.strikes} ${'✕'.repeat(strikes)}${'・'.repeat(cfg.strikes - strikes)}`;
      miss.setAttribute('aria-label', `${T.strikes} ${strikes} / ${cfg.strikes}`);
    };
    showMiss();
    const plate = make('div', 'bm-plate');
    const serial = make('span', 'bm-serial', cfg.serial);
    plate.append(make('span', 'bm-small', T.serial), serial);
    const cells = make('div', 'bm-cells');
    cells.append(make('span', 'bm-small', `${T.battery} ${cfg.batteries}`));
    for (let i = 0; i < cfg.batteries; i++) cells.append(make('i', 'bm-cell'));
    const mute = make('label', 'bm-sound');
    mute.append(sound, T.sound ?? '');
    top.append(plate, cells, time, miss, mute);
    const grid = make('div', 'bm-grid');
    root.append(top, grid, status);

    const finish = (won: boolean) => {
      over = true;
      clearInterval(timer);
      const box = make('div', `bm-cover ${won ? 'bm-won' : 'bm-lost'}`);
      box.dataset.result = won ? 'win' : 'lose';
      scene(box);
      const text = make('p', 'bm-text bm-ending', won ? cfg.win : cfg.lose);
      text.setAttribute('role', 'status');
      const rest = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (won) {
        for (const [i, f] of [523, 659, 784, 1047].entries())
          setTimeout(() => beep(f, 0.35, 'triangle', 0.09), i * 120);
        box.append(make('p', 'bm-big', clock(rest)));
      } else {
        beep(70, 1.4, 'sawtooth', 0.16);
        beep(43, 1.8, 'square', 0.12);
        box.append(make('p', 'bm-big', '✕'));
      }
      const again = button('bm-btn', T.again ?? '', '', intro);
      box.append(text, again);
      root.replaceChildren(box);
      again.focus();
    };
    const wrong = () => {
      if (over) return;
      strikes++;
      showMiss();
      beep(140, 0.5, 'sawtooth', 0.09);
      status.textContent = T.wrong ?? '';
      root.classList.remove('bm-shake');
      void root.offsetWidth;
      root.classList.add('bm-shake');
      if (strikes >= cfg.strikes) finish(false);
    };
    const solved = (card: HTMLElement) => {
      card.dataset.done = '1';
      for (const b of card.querySelectorAll('button')) b.disabled = true;
      card.querySelector('.bm-led')?.setAttribute('aria-label', T.done ?? '');
      status.textContent = T.good ?? '';
      beep(880, 0.2, 'triangle', 0.08);
      if (--left <= 0) finish(true);
    };

    for (const m of cfg.modules) {
      const card = make('section', 'bm-card');
      const head = make('div', 'bm-head');
      const led = make('i', 'bm-led');
      led.setAttribute('role', 'img');
      led.setAttribute('aria-label', '');
      head.append(make('span', '', T[m.kind]), led);
      card.append(head);
      if (m.kind === 'wires') {
        const box = make('div', 'bm-wires');
        for (const [i, w] of m.wires.entries()) {
          const label = say('wire', { n: i + 1, color: w.name });
          const b = button('bm-wire', '', label, () => {
            b.disabled = true;
            b.dataset.cut = '1';
            b.setAttribute('aria-label', `${label}：${T.cut}`);
            beep(1800, 0.05);
            if (i === m.cut) solved(card);
            else wrong();
          });
          b.style.setProperty('--c', w.color);
          b.append(make('span', 'bm-line'), make('span', 'bm-line'));
          box.append(b);
        }
        card.append(box);
      } else if (m.kind === 'symbols') {
        const box = make('div', 'bm-keys');
        let at = 0;
        const all: HTMLButtonElement[] = [];
        for (const [i, k] of m.keys.entries()) {
          const b = button('bm-key', '', k.name, () => {
            beep(640 + i * 60, 0.07);
            if (m.order[at] === i) {
              b.dataset.on = '1';
              b.disabled = true;
              if (++at === m.order.length) solved(card);
            } else {
              at = 0;
              for (const x of all) {
                x.disabled = false;
                delete x.dataset.on;
              }
              wrong();
            }
          });
          b.innerHTML = k.svg;
          all.push(b);
          box.append(b);
        }
        card.append(box);
      } else if (m.kind === 'letters') {
        const box = make('div', 'bm-wheels');
        const at = m.wheels.map(() => 0);
        for (const [i, w] of m.wheels.entries()) {
          const col = make('div', 'bm-wheel');
          const face = make('span', 'bm-letter', w[0]);
          const turn = (by: number) => {
            at[i] = ((at[i] ?? 0) + by + w.length) % w.length;
            face.textContent = w[at[i] as number] ?? '';
            beep(420, 0.04);
          };
          col.append(
            button('bm-turn', '▲', say('prev', { n: i + 1 }), () => turn(-1)),
            face,
            button('bm-turn', '▼', say('next', { n: i + 1 }), () => turn(1)),
          );
          box.append(col);
        }
        card.append(
          box,
          button('bm-btn', T.submit ?? '', '', () => {
            if (m.wheels.map((w, i) => w[at[i] as number]).join('') === m.word) solved(card);
            else wrong();
          }),
        );
      } else {
        const lamps = make('div', 'bm-lamps');
        lamps.setAttribute('role', 'img');
        lamps.setAttribute('aria-label', `${T.lamps}：${m.lamps.map((l) => l.name).join('、')}`);
        for (const l of m.lamps) {
          const one = make('span', 'bm-lamp', l.name);
          one.style.setProperty('--c', l.color);
          lamps.append(one);
        }
        const now = [...m.start];
        const box = make('div', 'bm-switches');
        for (let i = 0; i < now.length; i++) {
          const b = button('bm-switch', '', '', () => {
            now[i] = !now[i];
            show();
            beep(300, 0.05);
          });
          b.append(make('i', 'bm-lever'), make('span', 'bm-small', String(i + 1)));
          const show = () => {
            b.dataset.up = now[i] ? '1' : '';
            b.setAttribute(
              'aria-label',
              `${say('switch', { n: i + 1 })}：${now[i] ? T.up : T.down}`,
            );
          };
          show();
          box.append(b);
        }
        card.append(
          lamps,
          box,
          button('bm-btn', T.submit ?? '', '', () => {
            if (now.every((v, i) => v === m.up[i])) solved(card);
            else wrong();
          }),
        );
      }
      grid.append(card);
    }

    let last = cfg.time;
    clearInterval(timer);
    timer = window.setInterval(() => {
      if (!alive || over) return;
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (s !== last) {
        last = s;
        time.textContent = clock(s);
        time.dataset.hurry = s <= 30 ? '1' : '';
        beep(s <= 10 ? 1200 : 900, 0.05, 'square', s <= 30 ? 0.05 : 0.018);
      }
      if (s <= 0) finish(false);
    }, 100);
  };

  intro();
  return {
    destroy() {
      alive = false;
      clearInterval(timer);
      void ctx?.close();
      ctx = null;
    },
  };
}
