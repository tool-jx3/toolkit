/**
 * 對話劇的播放畫面。mountPlay 要自給自足：匯出 HTML 時整個函式放進去，不可以用到外面的東西。
 */
import type { BoxId } from './model';
import type { Step } from './script';

export interface PlayCast {
  name: string;
  color: string;
  scale: number;
  dy: number;
  mirror: boolean;
  poses: string[];
}
export interface PlayConfig {
  title: string;
  sub: string;
  credit: string;
  box: BoxId;
  accent: string;
  ratio: string;
  speed: number;
  textSize: number;
  nameColor: boolean;
  dim: boolean;
  cast: PlayCast[];
  backs: Record<string, string>;
  music: Record<string, string>;
  steps: Step[];
  /** 記住看到哪裡用的鍵；'' 是不記（試玩） */
  save: string;
  /** 一打開就從第幾句開始（試玩用）；-1 是標題畫面 */
  start: number;
}
export function mountPlay(root: HTMLElement, c: PlayConfig): { destroy(): void } {
  const make = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    cls = '',
    text = '',
  ): HTMLElementTagNameMap[K] => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const button = (cls: string, text: string, label: string, go: () => void) => {
    const b = make('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      go();
    });
    return b;
  };
  const calm = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const steps = c.steps;
  let at = -1;
  let typing = 0;
  let timer = 0;
  let full = true;
  let auto = false;
  let fast = false;
  let sound = true;
  let song = '';
  let player: HTMLAudioElement | null = null;
  root.className = `lt lt-${c.box}`;
  root.replaceChildren();
  root.style.setProperty('--ac', c.accent);
  root.style.setProperty('--ts', String(c.textSize / 100));
  const stage = make('div', 'lt-stage');
  stage.style.aspectRatio = c.ratio.replace(':', '/');
  stage.tabIndex = 0;
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', c.title || '對話劇');
  root.append(stage);
  const backs = [make('div', 'lt-back'), make('div', 'lt-back')];
  let layer = 0;
  let backName = '\u0000';
  const people = make('div', 'lt-people');
  const fx = make('div', 'lt-fx');
  const box = make('div', 'lt-box');
  const name = make('b', 'lt-name');
  const words = make('p', 'lt-words');
  words.setAttribute('aria-live', 'polite');
  const more = make('i', 'lt-more', '▼');
  more.setAttribute('aria-hidden', 'true');
  box.append(name, words, more);
  const chapter = make('div', 'lt-chapter');
  const cover = make('div', 'lt-cover');
  const bar = make('div', 'lt-bar');
  const line = make('i', 'lt-line');
  const sheet = make('div', 'lt-sheet');
  sheet.hidden = true;
  stage.append(...backs, people, fx, box, chapter, line, bar, cover, sheet);

  const nodes = new Map<number, { el: HTMLElement; img: HTMLImageElement; src: string }>();
  const place = (s: Step) => {
    const n = s.stage.length;
    const keep = new Set(s.stage.map((p) => p.who));
    for (const [who, v] of nodes)
      if (!keep.has(who)) {
        nodes.delete(who);
        v.el.classList.add('lt-out');
        setTimeout(() => v.el.remove(), calm || fast ? 0 : 420);
      }
    /* 指定位置的先放，其他人填剩下的空位 */
    const slot =
      n === 1
        ? [50]
        : Array.from(
            { length: n },
            (_, i) => 50 + ((i - (n - 1) / 2) * Math.min(56, 26 * n)) / Math.max(1, n - 1),
          );
    const taken = new Map<number, number>();
    const free = new Set(slot.map((_, i) => i));
    const want = (side: string) =>
      side === 'left' ? 0 : side === 'right' ? n - 1 : Math.floor((n - 1) / 2);
    for (const p of s.stage)
      if (p.side !== 'auto') {
        let best = -1;
        for (const i of free)
          if (best < 0 || Math.abs(i - want(p.side)) < Math.abs(best - want(p.side))) best = i;
        taken.set(p.who, best);
        free.delete(best);
      }
    for (const p of s.stage)
      if (p.side === 'auto') {
        const i = free.values().next().value as number;
        taken.set(p.who, i);
        free.delete(i);
      }
    for (const p of s.stage) {
      const who = c.cast[p.who]!;
      const src = who.poses[p.pose] || who.poses.find((x) => x) || '';
      let v = nodes.get(p.who);
      if (!v) {
        const el = make('div', 'lt-one');
        const img = make('img');
        img.alt = '';
        img.draggable = false;
        el.append(img);
        el.style.setProperty('--s', String(who.scale / 100));
        el.style.setProperty('--y', `${who.dy}%`);
        el.style.setProperty('--m', who.mirror ? '-1' : '1');
        people.append(el);
        v = { el, img, src: '' };
        nodes.set(p.who, v);
      }
      if (v.src !== src) {
        v.src = src;
        v.img.hidden = !src;
        if (src) v.img.src = src;
      }
      let x = slot[taken.get(p.who) ?? 0]!;
      if (n === 1) x = p.side === 'left' ? 27 : p.side === 'right' ? 73 : 50;
      v.el.style.left = `${x}%`;
      const on = s.kind !== 'say' || s.who === p.who;
      v.el.classList.toggle('lt-dim', c.dim && !on);
      v.el.style.zIndex = on && s.kind === 'say' ? '2' : '1';
    }
  };
  const setBack = (key: string) => {
    if (key === backName) return;
    backName = key;
    layer = 1 - layer;
    const src = c.backs[key] ?? '';
    backs[layer]!.style.backgroundImage = src ? `url("${src}")` : 'none';
    backs[layer]!.classList.add('lt-on');
    backs[1 - layer]!.classList.remove('lt-on');
  };
  const setMusic = (key: string) => {
    if (key !== song) {
      song = key;
      player?.pause();
      player = null;
      if (c.music[key]) {
        player = new Audio(c.music[key]);
        player.loop = true;
        player.volume = 0.5;
      }
    }
    if (player && sound && player.paused) void player.play().catch(() => undefined);
    if (player && !sound) player.pause();
  };
  const next = () => {
    if (at < steps.length - 1) go(at + 1);
    else finish();
  };
  /** 這一句放完了：自動、快轉的話排下一句 */
  const settle = () => {
    full = true;
    box.classList.add('lt-full');
    clearTimeout(timer);
    const s = steps[at];
    if (!s) return;
    const wait = fast
      ? 60
      : s.kind === 'wait'
        ? s.wait * 1000
        : s.kind === 'chapter'
          ? 2200
          : auto
            ? 900 + Array.from(s.text).length * 90
            : 0;
    if (wait) timer = window.setTimeout(next, wait);
  };
  const go = (n: number) => {
    clearInterval(typing);
    clearTimeout(timer);
    at = Math.max(0, Math.min(steps.length - 1, n));
    const s = steps[at];
    if (!s) return;
    cover.hidden = true;
    stage.classList.remove('lt-title-on');
    stage.classList.remove('lt-end');
    setBack(s.back);
    setMusic(s.music);
    place(s);
    line.style.width = `${((at + 1) / steps.length) * 100}%`;
    chapter.hidden = s.kind !== 'chapter';
    chapter.textContent = s.kind === 'chapter' ? s.text : '';
    box.hidden = s.kind === 'chapter' || s.kind === 'wait';
    box.classList.toggle('lt-tell', s.kind === 'tell');
    box.classList.remove('lt-full');
    const who = c.cast[s.who];
    name.hidden = s.kind !== 'say';
    name.textContent = who?.name || s.name;
    root.style.setProperty('--c', (c.nameColor && who?.color) || c.accent);
    fx.className = 'lt-fx';
    stage.classList.remove('lt-shake');
    if (s.fx && !fast) {
      void fx.offsetWidth;
      if (s.fx === 'shake') stage.classList.add('lt-shake');
      else fx.classList.add(`lt-${s.fx}`);
    }
    const chars = Array.from(s.text);
    full = false;
    words.textContent = '';
    if (!c.speed || calm || fast || s.kind === 'chapter' || s.kind === 'wait') {
      words.textContent = s.text;
      settle();
    } else {
      let k = 0;
      typing = window.setInterval(() => {
        k++;
        words.textContent = chars.slice(0, k).join('');
        if (k >= chars.length) {
          clearInterval(typing);
          settle();
        }
      }, c.speed);
    }
    if (c.save)
      try {
        localStorage.setItem(c.save, String(at));
      } catch {
        /* 不能存就算了 */
      }
  };
  /** 點一下：字還沒出完就先出完，出完了才下一句 */
  const tap = () => {
    if (at < 0 || !sheet.hidden) return;
    if (stage.classList.contains('lt-bare')) {
      stage.classList.remove('lt-bare');
      return;
    }
    if (fast) toggle('fast');
    if (!full) {
      clearInterval(typing);
      words.textContent = steps[at]?.text ?? '';
      settle();
    } else next();
  };
  const finish = () => {
    clearTimeout(timer);
    if (auto) toggle('auto');
    if (fast) toggle('fast');
    showCover(true);
  };
  const saved = (): number => {
    if (!c.save) return -1;
    try {
      const v = Number.parseInt(localStorage.getItem(c.save) ?? '', 10);
      return v > 0 && v < steps.length - 1 ? v : -1;
    } catch {
      return -1;
    }
  };
  const showCover = (end: boolean) => {
    clearInterval(typing);
    clearTimeout(timer);
    at = -1;
    cover.hidden = false;
    stage.classList.add('lt-title-on');
    cover.replaceChildren();
    sheet.hidden = true;
    stage.classList.toggle('lt-end', end);
    if (c.sub && !end) cover.append(make('p', 'lt-sub', c.sub));
    cover.append(make('h1', 'lt-title', end ? '— 完 —' : c.title || '對話劇'));
    if (end && c.title) cover.append(make('p', 'lt-sub', c.title));
    if (end && c.credit) cover.append(make('p', 'lt-credit', c.credit));
    const row = make('div', 'lt-row');
    /* 按鈕會跟著封面消失，焦點要還給畫面，鍵盤才能繼續 */
    const start = (n: number) => () => {
      go(n);
      stage.focus();
    };
    if (steps.length) row.append(button('lt-go', end ? '從頭再看' : '開始', '', start(0)));
    const from = end ? -1 : saved();
    if (from > 0) row.append(button('lt-go', '從上次看到的地方', '', start(from)));
    if (steps.some((s) => s.kind === 'chapter'))
      row.append(button('lt-go', '選章節', '', () => showSheet('chapter')));
    cover.append(row);
    if (!end && steps[0]) setBack(steps.find((s) => s.back)?.back ?? '');
  };
  const showSheet = (kind: 'log' | 'chapter') => {
    clearTimeout(timer);
    if (auto) toggle('auto');
    sheet.replaceChildren();
    sheet.hidden = false;
    const head = make('div', 'lt-sheethead');
    head.append(
      make('b', '', kind === 'log' ? '前面說過的' : '章節'),
      button('lt-x', '✕', '關閉', () => {
        sheet.hidden = true;
        stage.focus();
      }),
    );
    const ul = make('ul');
    steps.forEach((s, i) => {
      if (kind === 'chapter' ? s.kind !== 'chapter' : i > at || s.kind === 'wait') return;
      const li = make('li');
      const b = button(s.kind === 'chapter' ? 'lt-ch' : '', '', '', () => {
        sheet.hidden = true;
        stage.focus();
        go(i);
      });
      const who = c.cast[s.who];
      if (s.kind === 'say') {
        const n = make('b', '', who?.name || s.name);
        n.style.color = (c.nameColor && who?.color) || c.accent;
        b.append(n);
      }
      b.append(make('span', '', s.text));
      li.append(b);
      ul.append(li);
    });
    sheet.append(head, ul);
    if (kind === 'log') sheet.scrollTop = sheet.scrollHeight;
    head.querySelector('button')?.focus();
  };
  const tools: Record<string, HTMLButtonElement> = {};
  const paint = () => {
    tools.auto?.setAttribute('aria-pressed', String(auto));
    tools.fast?.setAttribute('aria-pressed', String(fast));
    tools.sound?.setAttribute('aria-pressed', String(sound));
  };
  function toggle(what: 'auto' | 'fast' | 'sound') {
    if (what === 'auto') {
      auto = !auto;
      if (auto) fast = false;
    } else if (what === 'fast') {
      fast = !fast;
      if (fast) auto = false;
    } else {
      sound = !sound;
      setMusic(song);
    }
    paint();
    clearTimeout(timer);
    if (at >= 0 && full && (auto || fast)) settle();
    else if (at >= 0 && fast) go(at);
  }
  const add = (key: string, text: string, label: string, run: () => void) => {
    const b = button('', text, label, run);
    tools[key] = b;
    bar.append(b);
  };
  add('back', '◀', '上一句', () => {
    if (at > 0) go(at - 1);
  });
  add('auto', '自動', '', () => toggle('auto'));
  add('fast', '快轉', '', () => toggle('fast'));
  add('log', '回顧', '', () => showSheet('log'));
  if (steps.some((s) => s.kind === 'chapter'))
    add('chapter', '章節', '', () => showSheet('chapter'));
  if (Object.keys(c.music).length) add('sound', '音樂', '', () => toggle('sound'));
  add('hide', '隱藏', '隱藏對話框，點畫面再叫回來', () => stage.classList.add('lt-bare'));
  add('home', '標題', '回到標題', () => showCover(false));
  paint();
  stage.addEventListener('click', tap);
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && !sheet.hidden) {
      sheet.hidden = true;
      stage.focus();
      return;
    }
    if (e.target !== stage) return;
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      if (at < 0) go(0);
      else tap();
    } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowUp') && at > 0) go(at - 1);
    else if (e.key === 'a') toggle('auto');
    else return;
    e.preventDefault();
  };
  stage.addEventListener('keydown', key);
  if (c.start >= 0 && steps.length) {
    go(c.start);
    clearInterval(typing);
    words.textContent = steps[at]?.text ?? '';
    settle();
  } else showCover(false);
  return {
    destroy() {
      clearInterval(typing);
      clearTimeout(timer);
      player?.pause();
      root.replaceChildren();
      root.className = '';
    },
  };
}
