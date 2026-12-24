/**
 * 可以玩的示範：每格一條標題（名字與現在的結果）加一張畫布，下面是播放、放慢、一格一格走與操作的按鈕。
 * 站上的預覽和匯出的 HTML 用同一份；自給自足（用 toString() 放進 HTML），不可以用到函式外面的東西。
 */
import type { makeKit } from './kit';
import type { makeRunner } from './runner';
import type { FeelSound } from './sound';
import type { Demo, Key, Param, Vals } from './types';

export interface FeelConfig {
  title: string;
  look: string;
  lanes: readonly string[];
  h: number;
  loop: number;
  /** 減少動態時先停在這一秒 */
  still: number;
  values: Vals;
  sound: boolean;
  keys: readonly (readonly [Key, string])[];
  tap: string;
  /** 給了才有「調整」（匯出的 HTML） */
  knobs?: Record<string, Param>;
  looks?: readonly { name: string; v: Vals }[];
  labels: Record<string, string>;
}
export interface FeelLibs {
  kit: typeof makeKit;
  runner: typeof makeRunner;
  init: Demo['init'];
  make: Demo['make'];
  chip: () => FeelSound;
  /** 站上：聲音開關要存起來 */
  onSound?: (on: boolean) => void;
}
export function mountFeel(root: HTMLElement, config: FeelConfig, libs: FeelLibs) {
  const L = config.labels;
  const W = 640;
  const H = config.h;
  const lanes = config.lanes.length;
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const button = (text: string, go: () => void, cls = 'gf-btn') => {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', go);
    return b;
  };
  let sound = config.sound;
  let chip: FeelSound | null = null;
  let values = { ...config.values };
  /* 手機上整格縮到一半左右，字要大一點才看得到 */
  const small = root.clientWidth > 0 && root.clientWidth < 480;
  const run = libs.runner(
    libs.kit(small ? 1.35 : 1),
    { init: libs.init, make: libs.make },
    values,
    {
      lanes,
      loop: config.loop,
      onSound(name, level) {
        if (!sound || !playing) return;
        chip ??= libs.chip();
        chip.play(name, level);
      },
    },
  );
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let playing = false;
  let speed = 1;
  let dirty = true;

  root.classList.add('gf');
  /* 一整組要放得進一個畫面，寬度跟著螢幕的高 */
  root.style.setProperty('--gf-ratio', String(W / (H * lanes)));
  root.replaceChildren();
  const view = el('div', 'gf-view');
  const parts = config.lanes.map((name, i) => {
    const on = lanes === 1 || i === 1;
    const box = el('div', 'gf-lane');
    box.dataset.on = on ? '1' : '0';
    const head = el('div', 'gf-head');
    head.append(el('span', 'gf-name', name));
    const say = el('span', 'gf-say');
    head.append(say);
    const canvas = el('canvas', 'gf-canvas');
    canvas.style.aspectRatio = `${W}/${H}`;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${config.title}：${name}`);
    box.append(head, canvas);
    view.append(box);
    return { say, canvas, c: canvas.getContext('2d') };
  });
  root.append(view);

  const setPlaying = (v: boolean) => {
    playing = v;
    play.textContent = v ? L.pause! : L.play!;
    root.dataset.state = v ? 'play' : 'pause';
    dirty = true;
  };
  /* ---- 操作 ---- */
  const has = new Set(config.keys.map(([k]) => k));
  const go = (k: Key, down: boolean) => {
    if (down && !playing) setPlaying(true);
    if (down && sound) {
      chip ??= libs.chip();
      chip.wake();
    }
    run.key(k, down);
    pad.get(k)?.classList.toggle('gf-down', down);
    dirty = true;
  };
  const tools = el('div', 'gf-tools');
  const pad = new Map<Key, HTMLButtonElement>();
  const keyOf = (e: KeyboardEvent): Key | null => {
    const first = (...list: Key[]) => list.find((k) => has.has(k)) ?? null;
    switch (e.key.toLowerCase()) {
      case 'arrowleft':
        return first('l');
      case 'arrowright':
        return first('r');
      case 'arrowup':
        return first('u', 'a');
      case 'arrowdown':
        return first('d');
      case ' ':
      case 'z':
        return first('a', 'b');
      case 'x':
      case 'enter':
        return first('b', 'a');
      default:
        return null;
    }
  };
  if (has.size) {
    view.tabIndex = 0;
    view.setAttribute('role', 'group');
    view.setAttribute('aria-label', `${config.title}。${L.hint}`);
    view.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = keyOf(e);
      if (!k) return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) go(k, true);
    });
    view.addEventListener('keyup', (e) => {
      const k = keyOf(e);
      if (k) go(k, false);
    });
    view.addEventListener('blur', () => {
      run.release();
      for (const b of pad.values()) b.classList.remove('gf-down');
    });
  }
  for (const { canvas } of parts) {
    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
    };
    if (!config.tap) continue;
    canvas.classList.add('gf-tap');
    canvas.addEventListener('pointermove', (e) => run.point(at(e)));
    canvas.addEventListener('pointerleave', () => run.point(null));
    canvas.addEventListener('pointerdown', (e) => {
      if (!playing) setPlaying(true);
      if (sound) {
        chip ??= libs.chip();
        chip.wake();
      }
      run.point(at(e), true);
    });
  }
  if (config.keys.length) {
    const row = el('div', 'gf-pad');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', L.keys!);
    const move = el('div', 'gf-side');
    const act = el('div', 'gf-side');
    for (const [k, label] of config.keys) {
      const b = el('button', 'gf-key', label);
      b.type = 'button';
      const names: Partial<Record<Key, string>> = { l: '左', r: '右', u: '上', d: '下' };
      b.setAttribute('aria-label', names[k] ?? label);
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        go(k, true);
      });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
        b.addEventListener(n, () => go(k, false));
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      b.addEventListener('keydown', (e) => {
        if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat) return;
        e.preventDefault();
        go(k, true);
      });
      b.addEventListener('keyup', (e) => {
        if (e.key === ' ' || e.key === 'Enter') go(k, false);
      });
      b.addEventListener('blur', () => go(k, false));
      pad.set(k, b);
      (k === 'a' || k === 'b' ? act : move).append(b);
    }
    for (const x of [move, act]) if (x.childElementCount) row.append(x);
    tools.append(row);
  }

  /* ---- 播放 ---- */
  const bar = el('div', 'gf-bar');
  const play = button('', () => setPlaying(!playing), 'gf-btn gf-play');
  const slow = button(`${L.slow} 1×`, () => {
    speed = speed === 1 ? 0.5 : speed === 0.5 ? 0.25 : 1;
    slow.textContent = `${L.slow} ${speed}×`;
  });
  const step = button(L.step!, () => {
    setPlaying(false);
    run.run(1 / 60);
  });
  const again = button(L.again!, () => {
    run.restart();
    dirty = true;
    if (!calm) setPlaying(true);
  });
  const noise = el('label', 'gf-check');
  const box = el('input');
  box.type = 'checkbox';
  box.checked = sound;
  box.addEventListener('change', () => {
    sound = box.checked;
    if (sound) {
      chip ??= libs.chip();
      chip.wake();
      chip.play('coin', 0.7);
    }
    libs.onSound?.(sound);
  });
  noise.append(box, L.sound!);
  bar.append(play, slow, step, again, noise);
  tools.append(bar);
  root.append(tools);
  if (config.look) root.append(el('p', 'gf-look', config.look));

  /* ---- 調整（匯出的 HTML） ---- */
  const show = new Map<string, () => void>();
  const change = (next: Vals) => {
    values = { ...values, ...next };
    run.set(values);
    dirty = true;
    for (const f of show.values()) f();
  };
  if (config.knobs) {
    const panel = el('details', 'gf-knobs');
    panel.open = true;
    panel.append(el('summary', '', L.knobs));
    if (config.looks?.length) {
      const row = el('div', 'gf-bar gf-looks');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', L.looks!);
      for (const x of config.looks)
        row.append(
          button(x.name, () => {
            change(x.v);
            run.restart();
          }),
        );
      panel.append(row);
    }
    const grid = el('div', 'gf-grid');
    for (const [k, p] of Object.entries(config.knobs)) {
      const row = el('label', 'gf-knob');
      const name = el('span', '', p.label);
      if (p.opts) {
        const s = el('select');
        p.opts.forEach((o, i) => {
          const x = el('option', '', o);
          x.value = String(i);
          s.append(x);
        });
        s.addEventListener('change', () => change({ [k]: Number(s.value) }));
        show.set(k, () => {
          s.value = String(values[k]);
        });
        row.append(name, s);
      } else {
        const i = el('input');
        const slide = p.max !== undefined;
        i.type = slide ? 'range' : 'checkbox';
        if (slide) {
          i.min = String(p.min ?? 0);
          i.max = String(p.max);
          i.step = String(p.step ?? 1);
        } else row.classList.add('gf-check');
        i.addEventListener('input', () =>
          change({ [k]: slide ? Number(i.value) : i.checked ? 1 : 0 }),
        );
        show.set(k, () => {
          if (slide) {
            i.value = String(values[k]);
            name.textContent = `${p.label}：${values[k]}${p.unit ? ` ${p.unit}` : ''}`;
          } else i.checked = !!values[k];
        });
        row.append(...(slide ? [name, i] : [i, name]));
      }
      grid.append(row);
    }
    panel.append(
      grid,
      button(L.reset!, () => {
        change(config.values);
        run.restart();
      }),
    );
    root.append(panel);
    for (const f of show.values()) f();
  }

  /* ---- 每一格 ---- */
  const paint = () => {
    const wide = view.clientWidth || W;
    const px = Math.min(1600, Math.max(W, Math.round(wide * Math.min(2.5, devicePixelRatio || 1))));
    parts.forEach(({ canvas, c, say }, i) => {
      if (!c) return;
      const hi = Math.round((px * H) / W);
      if (canvas.width !== px || canvas.height !== hi) {
        canvas.width = px;
        canvas.height = hi;
      }
      c.setTransform(px / W, 0, 0, px / W, 0, 0);
      run.draw(c, i, W, H);
      const [text, good] = run.say(i);
      const line =
        text && good !== undefined && good !== null ? `${good ? '○' : '✕'} ${text}` : text;
      if (say.textContent !== line) say.textContent = line;
      const tone = !text || good === undefined || good === null ? '' : good ? 'good' : 'bad';
      if (say.dataset.tone !== tone) say.dataset.tone = tone;
    });
    root.dataset.by = run.auto ? 'auto' : 'player';
  };
  let raf = 0;
  let last = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (playing) run.run(dt * speed);
    else if (!dirty) return;
    dirty = false;
    paint();
  };
  if (calm) run.run(config.still);
  setPlaying(!calm);
  const size = new ResizeObserver(() => {
    dirty = true;
  });
  size.observe(view);
  last = performance.now();
  raf = requestAnimationFrame(frame);
  return {
    set(next: Vals) {
      change(next);
    },
    restart() {
      run.restart();
      dirty = true;
    },
    destroy() {
      cancelAnimationFrame(raf);
      size.disconnect();
      chip?.stop();
      root.classList.remove('gf');
      root.replaceChildren();
    },
  };
}
export type FeelPlayer = ReturnType<typeof mountFeel>;
