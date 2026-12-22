/**
 * 玩家的密碼鎖（工具的試玩與匯出的 HTML 是同一份）。
 * 用 `toString()` 原樣放進 HTML：mountLocks 不可以用到函式外面的東西；要用的函式從 libs 進來。
 */
import type { SealedText } from '@/core/interactive/seal';

/** 玩家看得到的（還沒解開也不用保密的）部分 */
export interface LockFace {
  kind: 'digits' | 'text' | 'arrows' | 'pattern' | 'dial' | 'symbols';
  label: string;
  clue: string;
  hint: string;
  /** 數字鎖有幾位、方向鎖有幾個（0＝不告訴玩家） */
  length: number;
  symbols: { id: string; name: string; svg: string }[];
}
export interface LockBox {
  /** 每一個算對的答案各鎖一份「鑰匙」 */
  keys: SealedText[];
  /** 用鑰匙鎖起來的內容（LockPrize 的 JSON） */
  data: SealedText;
}
/** 打開之後才知道的 */
export interface LockPrize {
  message: string;
  image: string;
  next: LockFace | null;
}
export interface LocksConfig {
  title: string;
  intro: string;
  first: LockFace;
  boxes: LockBox[];
  /** 答錯幾次才給看提示 */
  hintAfter: number;
  /** 答錯 3 次要等幾秒 */
  wait: number;
  theme: string;
  accent: string;
  dialSize: number;
  storageKey: string | null;
  labels: Record<string, string>;
}
export interface LocksLibs {
  openSealed: (code: string, sealed: SealedText) => Promise<string | null>;
  normalizeAnswer: (kind: string, raw: string) => string;
}

/**
 * 答案整理成固定的寫法：全形半形、大小寫、空白與標點都不分；圖形從哪一頭開始連都算。
 * 自給自足（會放進玩家的 HTML）。
 */
export function normalizeAnswer(kind: string, raw: string): string {
  const v = String(raw).normalize('NFKC');
  if (kind === 'text') return v.toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
  if (kind === 'pattern') {
    const a = v.split(',');
    const b = [...a].reverse();
    return a.join(',') < b.join(',') ? a.join(',') : b.join(',');
  }
  return v.replace(/\s/g, '');
}

export function mountLocks(
  root: HTMLElement,
  cfg: LocksConfig,
  libs: LocksLibs,
): { destroy(): void } {
  const T = cfg.labels as Record<string, string>;
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const fill = (s: string, v: Record<string, string | number>) =>
    s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));
  let alive = true;
  const timers: number[] = [];
  root.textContent = '';
  root.classList.add('lk');
  root.setAttribute('data-theme', cfg.theme);
  root.style.setProperty('--lk-accent', cfg.accent);
  if (cfg.title) root.append(make('h1', 'lk-title', cfg.title));
  if (cfg.intro) root.append(make('p', 'lk-intro', cfg.intro));
  const past = make('ol', 'lk-past');
  const stage = make('div', 'lk-stage');
  root.append(past, stage);

  /** 已經打開的鎖用的鑰匙（存進度用） */
  let keys: string[] = [];
  const save = () => {
    if (!cfg.storageKey) return;
    try {
      localStorage.setItem(cfg.storageKey, JSON.stringify(keys));
    } catch {
      /* 存不了就算了 */
    }
  };

  const prize = async (i: number, key: string): Promise<LockPrize | null> => {
    const box = cfg.boxes[i];
    const text = box && (await libs.openSealed(key, box.data));
    return text ? (JSON.parse(text) as LockPrize) : null;
  };
  /** 試一個答案：對了回傳這一道的鑰匙 */
  const attempt = async (i: number, code: string): Promise<string | null> => {
    const before = i > 0 ? (keys[i - 1] ?? '') : '';
    for (const k of cfg.boxes[i]?.keys ?? []) {
      const key = await libs.openSealed(`${before}|${code}`, k);
      if (key) return key;
    }
    return null;
  };

  const opened = (face: LockFace, p: LockPrize) => {
    const li = make('li', 'lk-open');
    li.append(make('strong', 'lk-open-name', fill(T.opened as string, { name: face.label })));
    if (p.message) li.append(make('p', 'lk-message', p.message));
    if (p.image) {
      const img = make('img', 'lk-image');
      img.src = p.image;
      img.alt = fill(T.image as string, { name: face.label });
      li.append(img);
    }
    past.append(li);
    return li;
  };

  const finish = () => {
    stage.textContent = '';
    root.setAttribute('data-done', '');
    stage.append(make('p', 'lk-done', T.done));
    if (cfg.storageKey) {
      const again = make('button', 'lk-btn', T.again);
      again.type = 'button';
      again.addEventListener('click', () => {
        keys = [];
        save();
        past.textContent = '';
        root.removeAttribute('data-done');
        show(0, cfg.first);
      });
      stage.append(again);
    }
  };

  const show = (index: number, face: LockFace) => {
    stage.textContent = '';
    root.setAttribute('data-lock', String(index + 1));
    const card = make('section', 'lk-card');
    card.setAttribute('data-kind', face.kind);
    card.setAttribute('aria-label', face.label);
    const shackle = make('div', 'lk-shackle');
    const body = make('div', 'lk-body');
    if (cfg.boxes.length > 1)
      body.append(
        make('p', 'lk-step', fill(T.step as string, { n: index + 1, total: cfg.boxes.length })),
      );
    body.append(make('h2', 'lk-name', face.label));
    if (face.clue) body.append(make('p', 'lk-clue', face.clue));
    const panel = make('div', 'lk-panel');
    const status = make('p', 'lk-status');
    status.setAttribute('role', 'status');
    const row = make('div', 'lk-row');
    const go = make('button', 'lk-btn lk-go', T.unlock);
    go.type = 'button';
    const clear = make('button', 'lk-btn', T.clear);
    clear.type = 'button';
    row.append(clear, go);
    const hint = make('details', 'lk-hint');
    hint.append(make('summary', '', T.hint), make('p', '', face.hint));
    hint.hidden = !face.hint || cfg.hintAfter > 0;
    body.append(panel, row, status, hint);
    card.append(shackle, body);
    stage.append(card);

    let wrong = 0;
    let busy = false;
    let read = () => '';
    let reset = () => {};
    const lockUp = (on: boolean) => {
      busy = on;
      card.toggleAttribute('data-busy', on);
      go.disabled = on;
    };
    const submit = async () => {
      if (busy) return;
      const code = libs.normalizeAnswer(face.kind, read());
      if (!code) {
        status.textContent = T.empty as string;
        return;
      }
      lockUp(true);
      status.textContent = T.trying as string;
      const key = await attempt(index, code);
      const p = key ? await prize(index, key) : null;
      if (!alive) return;
      if (key && p) {
        keys[index] = key;
        save();
        status.textContent = T.right as string;
        card.setAttribute('data-open', '');
        timers.push(
          window.setTimeout(() => {
            const li = opened(face, p);
            if (p.next) show(index + 1, p.next);
            else finish();
            li.scrollIntoView({ block: 'nearest' });
          }, 900),
        );
        return;
      }
      wrong++;
      card.removeAttribute('data-wrong');
      void card.offsetWidth;
      card.setAttribute('data-wrong', String(wrong));
      reset();
      if (face.hint && wrong >= cfg.hintAfter) hint.hidden = false;
      let left = cfg.wait > 0 && wrong % 3 === 0 ? cfg.wait : 0;
      const tick = () => {
        if (!alive) return;
        if (left <= 0) {
          status.textContent = T.wrong as string;
          lockUp(false);
          return;
        }
        status.textContent = fill(T.wait as string, { n: left });
        left--;
        timers.push(window.setTimeout(tick, 1000));
      };
      tick();
    };
    go.addEventListener('click', () => void submit());
    clear.addEventListener('click', () => {
      reset();
      status.textContent = '';
    });

    /* ---------- 六種鎖 ---------- */
    if (face.kind === 'digits') {
      const n = face.length || 4;
      const values: number[] = Array.from({ length: n }, () => 0);
      const wheels: HTMLElement[] = [];
      const draw = (i: number) => {
        const w = wheels[i];
        if (!w) return;
        const v = values[i] ?? 0;
        w.textContent = String(v);
        w.setAttribute('aria-valuenow', String(v));
        w.setAttribute('data-up', String((v + 9) % 10));
        w.setAttribute('data-down', String((v + 1) % 10));
      };
      const turn = (i: number, by: number) => {
        values[i] = ((values[i] ?? 0) + by + 10) % 10;
        draw(i);
      };
      for (let i = 0; i < n; i++) {
        const col = make('div', 'lk-wheel');
        const up = make('button', 'lk-step-btn', '▲');
        const down = make('button', 'lk-step-btn', '▼');
        const w = make('div', 'lk-digit');
        for (const [b, by] of [
          [up, -1],
          [down, 1],
        ] as const) {
          b.type = 'button';
          b.tabIndex = -1;
          b.setAttribute('aria-label', fill((by < 0 ? T.prev : T.next) as string, { n: i + 1 }));
          b.addEventListener('click', () => turn(i, by));
        }
        w.tabIndex = 0;
        w.setAttribute('role', 'spinbutton');
        w.setAttribute('aria-valuemin', '0');
        w.setAttribute('aria-valuemax', '9');
        w.setAttribute('aria-label', fill(T.digit as string, { n: i + 1 }));
        w.addEventListener('keydown', (e) => {
          if (/^[0-9]$/.test(e.key)) {
            values[i] = Number(e.key);
            draw(i);
            wheels[i + 1]?.focus();
          } else if (e.key === 'ArrowUp') turn(i, -1);
          else if (e.key === 'ArrowDown') turn(i, 1);
          else if (e.key === 'ArrowLeft') wheels[i - 1]?.focus();
          else if (e.key === 'ArrowRight') wheels[i + 1]?.focus();
          else if (e.key === 'Enter') void submit();
          else return;
          e.preventDefault();
        });
        let y0: number | null = null;
        w.addEventListener('pointerdown', (e) => {
          y0 = e.clientY;
          w.setPointerCapture(e.pointerId);
        });
        w.addEventListener('pointermove', (e) => {
          if (y0 === null) return;
          const d = Math.trunc((e.clientY - y0) / 24);
          if (d) {
            turn(i, -Math.sign(d));
            y0 += Math.sign(d) * 24;
          }
        });
        w.addEventListener('pointerup', () => {
          y0 = null;
        });
        wheels.push(w);
        col.append(up, w, down);
        panel.append(col);
        draw(i);
      }
      clear.hidden = true;
      read = () => values.join('');
    } else if (face.kind === 'text') {
      const input = make('input', 'lk-input');
      input.type = 'text';
      input.autocomplete = 'off';
      input.maxLength = 60;
      input.setAttribute('aria-label', T.answer as string);
      input.placeholder = T.answer as string;
      input.addEventListener('keydown', (e) => {
        /* 注音、拼音選字中的 Enter 不算送出 */
        if (e.key === 'Enter' && !e.isComposing) void submit();
      });
      panel.append(input);
      clear.hidden = true;
      read = () => input.value;
      reset = () => input.select();
    } else if (face.kind === 'arrows') {
      let seq = '';
      const show2 = make('p', 'lk-seq');
      const pad = make('div', 'lk-pad');
      const sign: Record<string, string> = { U: '↑', R: '→', D: '↓', L: '←' };
      const draw = () => {
        const rest = Math.max(0, face.length - seq.length);
        show2.textContent = [...seq].map((c) => sign[c]).join(' ') + ' ·'.repeat(rest);
      };
      const add = (c: string) => {
        if (seq.length >= 12) return;
        seq += c;
        draw();
      };
      for (const c of ['U', 'L', 'R', 'D']) {
        const b = make('button', `lk-arrow lk-arrow-${c}`, sign[c]);
        b.type = 'button';
        b.setAttribute('aria-label', T[c] as string);
        b.addEventListener('click', () => add(c));
        pad.append(b);
      }
      pad.addEventListener('keydown', (e) => {
        const c = { ArrowUp: 'U', ArrowRight: 'R', ArrowDown: 'D', ArrowLeft: 'L' }[e.key];
        if (c) add(c);
        else if (e.key === 'Backspace') {
          seq = seq.slice(0, -1);
          draw();
        } else return;
        e.preventDefault();
      });
      panel.append(show2, pad);
      reset = () => {
        seq = '';
        draw();
      };
      draw();
      read = () => seq;
    } else if (face.kind === 'pattern') {
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 300 300');
      svg.setAttribute('class', 'lk-pattern');
      svg.setAttribute('role', 'group');
      svg.setAttribute('aria-label', T.pattern as string);
      const line = document.createElementNS(NS, 'polyline');
      line.setAttribute('class', 'lk-line');
      svg.append(line);
      let seq: number[] = [];
      let tip: [number, number] | null = null;
      const dots: SVGCircleElement[] = [];
      const xy = (i: number): [number, number] => [
        50 + (i % 3) * 100,
        50 + Math.floor(i / 3) * 100,
      ];
      const draw = () => {
        const pts = seq.map(xy);
        if (tip && pts.length) pts.push(tip);
        line.setAttribute('points', pts.map((p) => p.join(',')).join(' '));
        dots.forEach((d, i) => {
          d.toggleAttribute('data-on', seq.includes(i));
          d.setAttribute('aria-pressed', String(seq.includes(i)));
        });
      };
      const add = (i: number) => {
        const last = seq[seq.length - 1];
        if (seq.includes(i)) return;
        /* 直直跨過中間的點：中間那點也算 */
        if (last !== undefined) {
          const [x1, y1, x2, y2] = [last % 3, Math.floor(last / 3), i % 3, Math.floor(i / 3)];
          if ((x1 + x2) % 2 === 0 && (y1 + y2) % 2 === 0) {
            const m = ((y1 + y2) / 2) * 3 + (x1 + x2) / 2;
            if (!seq.includes(m)) seq.push(m);
          }
        }
        seq.push(i);
      };
      const at = (e: PointerEvent): [number, number] => {
        const r = svg.getBoundingClientRect();
        return [((e.clientX - r.left) / r.width) * 300, ((e.clientY - r.top) / r.height) * 300];
      };
      const near = (p: [number, number]) => {
        for (let i = 0; i < 9; i++) {
          const [x, y] = xy(i);
          if (Math.hypot(p[0] - x, p[1] - y) < 34) return i;
        }
        return -1;
      };
      for (let i = 0; i < 9; i++) {
        const c = document.createElementNS(NS, 'circle');
        const [x, y] = xy(i);
        c.setAttribute('cx', String(x));
        c.setAttribute('cy', String(y));
        c.setAttribute('r', '16');
        c.setAttribute('class', 'lk-dot');
        c.setAttribute('tabindex', '0');
        c.setAttribute('role', 'button');
        c.setAttribute('aria-label', fill(T.dot as string, { n: i + 1 }));
        c.addEventListener('keydown', (e) => {
          if (e.key !== ' ' && e.key !== 'Enter') return;
          e.preventDefault();
          add(i);
          draw();
        });
        dots.push(c);
        svg.append(c);
      }
      let down = false;
      svg.addEventListener('pointerdown', (e) => {
        if (busy) return;
        down = true;
        seq = [];
        svg.setPointerCapture(e.pointerId);
        const i = near(at(e));
        if (i >= 0) add(i);
        draw();
      });
      svg.addEventListener('pointermove', (e) => {
        if (!down) return;
        tip = at(e);
        const i = near(tip);
        if (i >= 0) add(i);
        draw();
      });
      const up = () => {
        if (!down) return;
        down = false;
        tip = null;
        draw();
        if (seq.length > 2) void submit();
      };
      svg.addEventListener('pointerup', up);
      svg.addEventListener('pointercancel', up);
      panel.append(svg);
      reset = () => {
        seq = [];
        draw();
      };
      read = () => seq.join(',');
    } else if (face.kind === 'dial') {
      const n = cfg.dialSize;
      let pos = 0;
      let net = 0;
      let turns: string[] = [];
      const wrap = make('div', 'lk-dial');
      let ticks = '';
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 360;
        ticks += `<g transform="rotate(${a} 100 100)"><path d="M100 ${i % 5 ? 14 : 10}V22" stroke="currentColor" stroke-width="${i % 5 ? 1 : 2}"/>${
          i % 5
            ? ''
            : `<text x="100" y="36" text-anchor="middle" font-size="12" fill="currentColor">${i}</text>`
        }</g>`;
      }
      wrap.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="98" class="lk-dial-rim"/><g class="lk-dial-face"><circle cx="100" cy="100" r="92" class="lk-dial-plate"/>${ticks}<circle cx="100" cy="100" r="46" class="lk-dial-knob"/><path d="M100 60V74" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></g><path d="M100 14L92 0H108Z" class="lk-dial-mark"/></svg>`;
      wrap.tabIndex = 0;
      wrap.setAttribute('role', 'slider');
      wrap.setAttribute('aria-label', T.dial as string);
      wrap.setAttribute('aria-valuemin', '0');
      wrap.setAttribute('aria-valuemax', String(n - 1));
      const faceG = wrap.querySelector('.lk-dial-face') as SVGGElement;
      const now = make('p', 'lk-seq');
      const draw = () => {
        faceG.setAttribute('transform', `rotate(${(-pos / n) * 360} 100 100)`);
        wrap.setAttribute('aria-valuenow', String(pos));
        now.textContent = `${turns.map((t) => `${T[t.charAt(0)]} ${t.slice(1)}`).join('、')}${turns.length ? '、' : ''}${net ? `${net > 0 ? T.R : T.L} ` : ''}${pos}`;
      };
      /** 往右轉一格＝數字大一 */
      const turn = (by: number) => {
        pos = (pos + by + n) % n;
        net += by;
        draw();
      };
      let last: number | null = null;
      let rest = 0;
      const angle = (e: PointerEvent) => {
        const r = wrap.getBoundingClientRect();
        return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
      };
      wrap.addEventListener('pointerdown', (e) => {
        last = angle(e);
        rest = 0;
        wrap.setPointerCapture(e.pointerId);
      });
      wrap.addEventListener('pointermove', (e) => {
        if (last === null) return;
        const a = angle(e);
        let d = a - last;
        if (d > Math.PI) d -= Math.PI * 2;
        if (d < -Math.PI) d += Math.PI * 2;
        last = a;
        rest += (d / (Math.PI * 2)) * n;
        const s = Math.trunc(rest);
        if (s) {
          rest -= s;
          turn(s);
        }
      });
      wrap.addEventListener('pointerup', () => {
        last = null;
      });
      const keep = make('button', 'lk-btn', T.keep);
      const note = () => {
        if (!net) {
          status.textContent = T.turnFirst as string;
          return;
        }
        turns.push(`${net > 0 ? 'R' : 'L'}${pos}`);
        net = 0;
        status.textContent = '';
        draw();
      };
      keep.type = 'button';
      keep.addEventListener('click', note);
      wrap.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') turn(1);
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') turn(-1);
        else if (e.key === 'Enter' || e.key === ' ') note();
        else return;
        e.preventDefault();
      });
      const small = make('div', 'lk-row');
      for (const [by, label, text] of [
        [-1, T.left1, '◀'],
        [1, T.right1, '▶'],
      ] as const) {
        const b = make('button', 'lk-btn', text);
        b.type = 'button';
        b.setAttribute('aria-label', label as string);
        b.addEventListener('click', () => turn(by));
        small.append(b);
      }
      small.insertBefore(keep, small.lastChild);
      panel.append(wrap, now, small);
      reset = () => {
        pos = 0;
        net = 0;
        turns = [];
        draw();
      };
      draw();
      /* 最後一個數字不用另外記下 */
      read = () => turns.join('') + (net ? `${net > 0 ? 'R' : 'L'}${pos}` : '');
    } else {
      let seq: string[] = [];
      const slots = make('p', 'lk-seq lk-slots');
      const grid = make('div', 'lk-symbols');
      const draw = () => {
        slots.textContent = '';
        for (const id of seq) {
          const s = face.symbols.find((x) => x.id === id);
          const e = make('span', 'lk-slot');
          e.innerHTML = s?.svg ?? '';
          e.setAttribute('role', 'img');
          e.setAttribute('aria-label', s?.name ?? '');
          slots.append(e);
        }
        for (let i = seq.length; i < face.length; i++) slots.append(make('span', 'lk-slot'));
      };
      for (const s of face.symbols) {
        const b = make('button', 'lk-symbol');
        b.type = 'button';
        b.innerHTML = s.svg;
        b.setAttribute('aria-label', s.name);
        b.title = s.name;
        b.addEventListener('click', () => {
          if (seq.length >= 8) return;
          seq.push(s.id);
          draw();
        });
        grid.append(b);
      }
      panel.append(slots, grid);
      reset = () => {
        seq = [];
        draw();
      };
      draw();
      read = () => seq.join(',');
    }
  };

  /* 接著上次的進度 */
  const start = async () => {
    if (!globalThis.crypto?.subtle) {
      stage.append(make('p', 'lk-status', T.noCrypto));
      root.setAttribute('data-ready', 'failed');
      return;
    }
    let face: LockFace | null = cfg.first;
    let i = 0;
    try {
      const saved: unknown = cfg.storageKey
        ? JSON.parse(localStorage.getItem(cfg.storageKey) ?? '[]')
        : [];
      if (Array.isArray(saved))
        for (const key of saved) {
          if (!face || typeof key !== 'string') break;
          const p = await prize(i, key);
          if (!p) break;
          keys[i] = key;
          opened(face, p);
          face = p.next;
          i++;
        }
    } catch {
      /* 讀不到就從頭 */
    }
    if (!alive) return;
    keys = keys.slice(0, i);
    if (face) show(i, face);
    else finish();
    root.setAttribute('data-ready', 'yes');
  };
  void start();
  return {
    destroy() {
      alive = false;
      for (const t of timers) clearTimeout(t);
    },
  };
}
