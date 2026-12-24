/**
 * 玩家操作的鎖（試玩與匯出的 HTML 是同一份）。
 * 用 `toString()` 原樣放進 HTML：mountLock 不可以用到函式外面的東西。
 */
export interface LockConfig {
  title: string;
  intro: string;
  win: string;
  lose: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  metal: { face: string; edge: string; dark: string; pick: string };
  time: number;
  tries: number;
  hint: boolean;
  /** 每一圈幾格 */
  slots: number;
  locks: { rings: number[][]; picks: number[][] }[];
  /** 先問擲骰結果；lock 是 locks 的第幾把，-1＝直接打開 */
  ask: { label: string; lock: number }[];
  labels: Record<string, string>;
}

export function mountLock(root: HTMLElement, cfg: LockConfig): { destroy(): void } {
  const T = cfg.labels;
  const N = cfg.slots;
  const NS = 'http://www.w3.org/2000/svg';
  const say = (k: string, v: Record<string, string | number> = {}) =>
    (T[k] ?? '').replace(/\{(\w+)\}/g, (_, n: string) => String(v[n] ?? ''));
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const svg = (tag: string, at: Record<string, string | number>) => {
    const e = document.createElementNS(NS, tag);
    for (const k of Object.keys(at)) e.setAttribute(k, String(at[k]));
    return e;
  };
  const button = (cls: string, text: string, go: () => void) => {
    const b = make('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', go);
    return b;
  };
  let timer = 0;
  let audio: AudioContext | null = null;
  const click = (f: number, len = 0.06, gain = 0.07) => {
    try {
      audio = audio ?? new AudioContext();
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = 'square';
      o.frequency.value = f;
      g.gain.setValueAtTime(gain, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + len);
      o.connect(g).connect(audio.destination);
      o.start();
      o.stop(audio.currentTime + len);
    } catch {
      /* 沒有聲音也能玩 */
    }
  };
  const mod = (v: number) => ((v % N) + N) % N;
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  /** 圓環上一格的形狀 */
  const wedge = (cx: number, cy: number, r0: number, r1: number, i: number, pad: number) => {
    const step = (Math.PI * 2) / N;
    const a = i * step - Math.PI / 2 - step / 2 + pad;
    const b = a + step - pad * 2;
    const p = (r: number, t: number) =>
      `${(cx + Math.cos(t) * r).toFixed(2)} ${(cy + Math.sin(t) * r).toFixed(2)}`;
    return `M${p(r0, a)}L${p(r1, a)}A${r1} ${r1} 0 0 1 ${p(r1, b)}L${p(r0, b)}A${r0} ${r0} 0 0 0 ${p(r0, a)}Z`;
  };

  const cover = (text: string, big: boolean, ...buttons: HTMLElement[]) => {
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
    if (big && cfg.title) box.append(make('h1', 'pz-title', cfg.title));
    if (text) {
      const p = make('p', 'pz-text', text);
      if (!big) p.setAttribute('role', 'status');
      box.append(p);
    }
    const bar = make('div', 'pz-bar');
    bar.append(...buttons);
    box.append(bar);
    root.append(box);
    return box;
  };
  const intro = () => {
    cover(
      cfg.intro,
      true,
      button('pz-btn pz-go', T.start ?? '', () => (cfg.ask.length ? ask() : play(0))),
    );
  };
  const ask = () => {
    cover(
      T.askTitle ?? '',
      true,
      ...cfg.ask.map((o) =>
        button('pz-btn', o.label, () => (o.lock < 0 ? finish(true) : play(o.lock))),
      ),
    );
  };
  const finish = (won: boolean) => {
    click(won ? 880 : 90, won ? 0.5 : 0.8, 0.1);
    const again = button('pz-btn', T.again ?? '', intro);
    const box = cover(won ? cfg.win : cfg.lose, false, again);
    box.dataset.result = won ? 'win' : 'lose';
    again.focus();
  };

  const play = (index: number) => {
    const lock = cfg.locks[index];
    if (!lock) return;
    const C = 200;
    const width = Math.min(34, 132 / lock.rings.length);
    const outer = (i: number) => 178 - i * (width + 6);
    const placed: { pick: number; ring: number; at: number[] }[] = [];
    let ring = 0;
    let pick = -1;
    let turn = 0;
    let wrong = 0;
    root.replaceChildren();
    const info = make('div', 'pz-bar lk-info');
    const where = make('strong');
    const time = make('span', 'lk-time');
    info.append(where, time);
    const board = svg('svg', { viewBox: '0 0 400 400', class: 'lk-board', role: 'img' });
    const bar = make('div', 'pz-bar');
    const left = button('pz-btn', '↺', () => spin(-1));
    left.setAttribute('aria-label', T.left ?? '');
    const right = button('pz-btn', '↻', () => spin(1));
    right.setAttribute('aria-label', T.right ?? '');
    const put = button('pz-btn pz-go', T.insert ?? '', insert);
    const back = button('pz-btn', T.undo ?? '', undo);
    bar.append(left, put, right, back);
    const status = make('p', 'pz-status', T.choose);
    status.setAttribute('role', 'status');
    const tray = make('div', 'lk-tray');
    const keys = lock.picks.map((teeth, i) => {
      const b = button('lk-pick', '', () => {
        pick = i;
        turn = 0;
        status.textContent = '';
        click(520);
        show();
      });
      const s = svg('svg', { viewBox: '0 0 80 80', 'aria-hidden': 'true' });
      s.append(
        svg('circle', {
          cx: 40,
          cy: 40,
          r: 25,
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 3,
        }),
      );
      for (const t of teeth)
        s.append(svg('path', { d: wedge(40, 40, 25, 38, t, 0.02), fill: 'currentColor' }));
      b.append(s);
      tray.append(b);
      return b;
    });
    root.append(info, board, bar, status, tray);

    const free = () => {
      const s = new Set(lock.rings[ring] ?? []);
      for (const p of placed) if (p.ring === ring) for (const t of p.at) s.delete(t);
      return s;
    };
    const aim = () => (lock.picks[pick] ?? []).map((t) => mod(t + turn));
    const fits = () => {
      const f = free();
      return pick >= 0 && aim().every((t) => f.has(t));
    };
    function spin(by: number) {
      if (pick < 0) return;
      turn = mod(turn + by);
      click(300, 0.03, 0.04);
      show();
    }
    function insert() {
      if (pick < 0) {
        status.textContent = T.choose ?? '';
        return;
      }
      if (!fits()) {
        wrong++;
        click(120, 0.25, 0.09);
        if (cfg.tries && wrong >= cfg.tries) {
          finish(false);
          return;
        }
        status.textContent = cfg.tries
          ? say('wrongLeft', { n: cfg.tries - wrong })
          : (T.wrong ?? '');
        return;
      }
      placed.push({ pick, ring, at: aim() });
      pick = -1;
      click(700, 0.12);
      status.textContent = T.good ?? '';
      if (!free().size) {
        ring++;
        if (ring >= lock!.rings.length) {
          finish(true);
          return;
        }
        status.textContent = T.next ?? '';
      } else if (placed.length === lock!.picks.length) status.textContent = T.dead ?? '';
      show();
    }
    function undo() {
      const p = placed.pop();
      if (!p) return;
      ring = p.ring;
      pick = p.pick;
      turn = mod((p.at[0] ?? 0) - (lock!.picks[p.pick]?.[0] ?? 0));
      status.textContent = '';
      click(240);
      show();
    }
    const show = () => {
      where.textContent = say('ring', { n: ring + 1, all: lock.rings.length });
      board.replaceChildren(
        svg('circle', { cx: C, cy: C, r: 196, fill: cfg.metal.edge }),
        svg('circle', { cx: C, cy: C, r: 189, fill: cfg.metal.face }),
      );
      lock.rings.forEach((gaps, i) => {
        const r1 = outer(i);
        const r0 = r1 - width;
        board.append(
          svg('circle', {
            cx: C,
            cy: C,
            r: (r0 + r1) / 2,
            fill: 'none',
            stroke: cfg.metal.edge,
            'stroke-width': width,
            opacity: i < ring ? 0.35 : 1,
          }),
        );
        for (const g of gaps)
          board.append(svg('path', { d: wedge(C, C, r0, r1, g, 0.015), fill: cfg.metal.dark }));
        for (const p of placed)
          if (p.ring === i)
            for (const t of p.at)
              board.append(
                svg('path', { d: wedge(C, C, r0 + 2, r1 - 2, t, 0.03), fill: cfg.metal.pick }),
              );
        if (i === ring)
          board.append(
            svg('circle', {
              cx: C,
              cy: C,
              r: r1 + 2,
              fill: 'none',
              stroke: cfg.accent,
              'stroke-width': 3,
            }),
          );
      });
      const r1 = outer(ring);
      const ok = cfg.hint && fits();
      if (pick >= 0)
        for (const t of aim())
          board.append(
            svg('path', {
              d: wedge(C, C, r1 - width + 3, r1 - 3, t, 0.035),
              fill: ok ? '#58d68d' : '#ffffff',
              'fill-opacity': 0.72,
              stroke: ok ? '#d6ffe4' : '#ffffff',
              'stroke-width': 2,
            }),
          );
      const core = outer(lock.rings.length - 1) - width - 8;
      if (core > 10)
        board.append(
          svg('circle', { cx: C, cy: C, r: Math.min(core, 34), fill: cfg.metal.dark }),
          svg('rect', {
            x: C - 4,
            y: C - 4,
            width: 8,
            height: Math.min(core, 30),
            fill: cfg.metal.face,
          }),
        );
      const name =
        pick < 0
          ? (T.none ?? '')
          : say('pick', { n: pick + 1, t: (lock.picks[pick] ?? []).length });
      board.setAttribute('aria-label', say('board', { ring: where.textContent, pick: name, turn }));
      put.disabled = left.disabled = right.disabled = pick < 0;
      back.disabled = !placed.length;
      keys.forEach((b, i) => {
        const used = placed.some((p) => p.pick === i);
        b.disabled = used;
        b.setAttribute('aria-pressed', String(i === pick));
        const label = say('pick', { n: i + 1, t: (lock.picks[i] ?? []).length });
        b.setAttribute('aria-label', used ? `${label}：${T.used}` : label);
      });
    };
    /* 在鎖上面拖著轉、用滾輪轉 */
    let grab: number | null = null;
    const angle = (e: PointerEvent) => {
      const b = board.getBoundingClientRect();
      return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2);
    };
    board.addEventListener('pointerdown', (ev) => {
      const e = ev as PointerEvent;
      if (pick < 0) return;
      grab = angle(e);
      board.setPointerCapture(e.pointerId);
    });
    board.addEventListener('pointermove', (ev) => {
      if (grab === null) return;
      const step = (Math.PI * 2) / N;
      const a = angle(ev as PointerEvent);
      let d = a - grab;
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      const n = Math.trunc(d / step);
      if (!n) return;
      grab += n * step;
      spin(n);
    });
    const drop = () => {
      grab = null;
    };
    board.addEventListener('pointerup', drop);
    board.addEventListener('pointercancel', drop);
    board.addEventListener(
      'wheel',
      (ev) => {
        if (pick < 0) return;
        ev.preventDefault();
        spin((ev as WheelEvent).deltaY > 0 ? 1 : -1);
      },
      { passive: false },
    );
    clearInterval(timer);
    if (cfg.time) {
      const end = Date.now() + cfg.time * 1000;
      const tick = () => {
        const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        time.textContent = say('time', { t: clock(s) });
        if (!s) finish(false);
      };
      tick();
      timer = window.setInterval(tick, 250);
    }
    show();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const b = root.querySelectorAll<HTMLButtonElement>('.lk-info ~ .pz-bar button');
    const hit = e.key === 'ArrowLeft' ? b[0] : b[2];
    if (!hit || hit.disabled) return;
    e.preventDefault();
    hit.click();
  };
  root.addEventListener('keydown', onKey);
  intro();
  return {
    destroy() {
      clearInterval(timer);
      root.removeEventListener('keydown', onKey);
      void audio?.close();
      audio = null;
    },
  };
}
