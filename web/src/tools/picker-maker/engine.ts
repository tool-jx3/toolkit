/**
 * 捏角色的網頁：挑零件、換顏色、隨機、存圖、造型碼。試玩和匯出的 HTML 用同一份。
 * 匯出時用 `toString()` 放進 HTML，所以 `mountPicker` 裡面**不可以**用到函式外面的東西（規則與換色從 libs 進來）。
 */
import type { Choice, PlayPart, pickerRules, tintPixels } from './core';

export interface PickerConfig {
  title: string;
  author: string;
  note: string;
  /** 使用範圍，一行一條 */
  terms: { ok: boolean; text: string }[];
  termsNote: string;
  width: number;
  height: number;
  parts: PlayPart[];
  menu: number[];
  look: string;
  accent: string;
  /** 重點色上面的字 */
  ink: string;
  /** 頭像的框（畫布的 px）；null＝不給存頭像 */
  avatar: { x: number; y: number; size: number } | null;
  code: boolean;
  /** 記住選到哪裡用的名字；空的＝不記 */
  save: string;
}
export interface PickerLibs {
  rules: typeof pickerRules;
  tint: typeof tintPixels;
  /** 編輯器的試玩：改設定後重新掛上時，接著剛才選的 */
  memo?: PickerMemo;
}
export interface PickerMemo {
  config: unknown;
  /** 那時候一開始的樣子；改了就不接 */
  start: string;
  code: string;
  tab: number;
}

export function mountPicker(root: HTMLElement, c: PickerConfig, libs: PickerLibs) {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const button = (cls: string, text: string, go: () => void) => {
    const b = make('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', go);
    return b;
  };
  const surface = (w: number, h: number) => {
    const e = document.createElement('canvas');
    e.width = Math.max(1, Math.round(w));
    e.height = Math.max(1, Math.round(h));
    return e;
  };
  const rules = libs.rules(c.parts);
  const parts = c.parts;
  const menu = c.menu.filter((n) => {
    const p = parts[n];
    const paint = parts[rules.colorSource(n)];
    return (
      p?.shown &&
      p.items.length > 0 &&
      (p.items.length > 1 || !p.need || !!paint?.colors.length || !!paint?.free)
    );
  });
  let dead = false;

  /* ---------- 圖 ---------- */
  const images = new Map<string, Promise<HTMLImageElement | null>>();
  const image = (src: string) => {
    let p = images.get(src);
    if (!p) {
      p = new Promise((done) => {
        if (!src) return done(null);
        const img = new Image();
        img.onload = () => done(img);
        img.onerror = () => done(null);
        img.src = src;
      });
      images.set(src, p);
    }
    return p;
  };
  const tinted = new Map<string, HTMLCanvasElement>();
  /** 一張圖換好顏色；w、h 給了就先縮小再換（縮圖） */
  const colored = (img: HTMLImageElement, color: string, w: number, h: number) => {
    const e = surface(w, h);
    const g = e.getContext('2d', { willReadFrequently: true })!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, e.width, e.height);
    if (color) {
      const d = g.getImageData(0, 0, e.width, e.height);
      libs.tint(d.data, color);
      g.putImageData(d, 0, 0);
    }
    return e;
  };
  const piece = async (src: string, color: string): Promise<CanvasImageSource | null> => {
    const img = await image(src);
    if (!img || !color) return img;
    const key = `${color}|${src}`;
    let e = tinted.get(key);
    if (!e) {
      e = colored(img, color, img.naturalWidth, img.naturalHeight);
      if (tinted.size > 60) tinted.delete(tinted.keys().next().value!);
      tinted.set(key, e);
    }
    return e;
  };
  /** 整個人畫成一張 */
  const compose = async (choice: Choice): Promise<HTMLCanvasElement> => {
    const list = rules
      .drawn(choice)
      .flatMap((d) =>
        parts[d.part]!.items[d.item]!.pieces.map((p) => ({ p, color: p.tint ? d.color : '' })),
      );
    const got = await Promise.all(list.map((x) => piece(x.p.src, x.color)));
    const e = surface(c.width, c.height);
    const g = e.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    list.forEach(({ p }, i) => {
      const s = got[i];
      if (!s) return;
      g.globalCompositeOperation = p.blend as GlobalCompositeOperation;
      g.drawImage(s, p.x, p.y, p.w, p.h);
    });
    return e;
  };
  /** 零件的小圖：把它自己放到最大 */
  const thumb = async (
    e: HTMLCanvasElement,
    n: number,
    k: number,
    color: string,
    ok: () => boolean,
  ) => {
    const list = parts[n]!.items[k]!.pieces;
    const got = await Promise.all(list.map((p) => image(p.src)));
    if (!ok() || !list.length) return;
    const x = Math.min(...list.map((p) => p.x));
    const y = Math.min(...list.map((p) => p.y));
    const side = Math.max(...list.map((p) => Math.max(p.x + p.w - x, p.y + p.h - y)), 1);
    const w = Math.max(...list.map((p) => p.x + p.w - x));
    const h = Math.max(...list.map((p) => p.y + p.h - y));
    const s = (e.width * 0.9) / side;
    const g = e.getContext('2d')!;
    g.clearRect(0, 0, e.width, e.height);
    list.forEach((p, i) => {
      const img = got[i];
      if (!img) return;
      g.globalCompositeOperation = p.blend as GlobalCompositeOperation;
      g.drawImage(
        colored(img, p.tint ? color : '', p.w * s, p.h * s),
        (e.width - w * s) / 2 + (p.x - x) * s,
        (e.height - h * s) / 2 + (p.y - y) * s,
      );
    });
    g.globalCompositeOperation = 'source-over';
  };

  /* ---------- 現在的樣子 ---------- */
  const memo = libs.memo;
  const first = rules.encode(rules.start());
  /* 同一份設定又掛一次＝按了「重來」 */
  const resume = memo && memo.config !== c && memo.start === first ? { ...memo } : null;
  const remembered = (): Choice | null => {
    if (resume) return rules.decode(resume.code);
    if (!c.save) return null;
    const hash = rules.decode(location.hash);
    if (hash) return hash;
    try {
      return rules.decode(localStorage.getItem(c.save) ?? '');
    } catch {
      return null;
    }
  };
  let now: Choice = remembered() ?? rules.start();
  const past: Choice[] = [];
  let tab = resume && menu.includes(resume.tab) ? resume.tab : (menu[0] ?? -1);
  const locked = parts.map(() => false);

  /* ---------- 外框 ---------- */
  root.replaceChildren();
  root.classList.add('pm');
  root.dataset.look = c.look;
  root.style.setProperty('--pm-accent', c.accent);
  root.style.setProperty('--pm-on', c.ink);
  const page = make('div', 'pm-page');
  root.append(page);
  const head = make('div', 'pm-head');
  if (c.title) head.append(make('h1', 'pm-title', c.title));
  if (c.author) head.append(make('p', 'pm-author', `作者：${c.author}`));
  if (c.note) head.append(make('p', 'pm-note', c.note));
  const main = make('div', 'pm-main');
  const left = make('div', 'pm-left');
  const frame = make('div', 'pm-frame');
  const view = surface(c.width, c.height);
  view.className = 'pm-view';
  view.setAttribute('role', 'img');
  view.style.aspectRatio = `${c.width} / ${c.height}`;
  frame.append(view);
  const undo = button('pm-btn', '上一步', () => {
    const last = past.pop();
    if (last) {
      now = last;
      refresh();
    }
  });
  const bar = make('div', 'pm-bar');
  bar.append(
    button('pm-btn', '隨機', () => change(rules.roll(now, locked, Math.random))),
    undo,
    button('pm-btn', '重來', () => change(rules.start())),
    button('pm-btn pm-go', '存圖', () => void openSave()),
  );
  left.append(frame, bar);
  const right = make('div', 'pm-right');
  const tabs = make('div', 'pm-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', '部位');
  const panel = make('div', 'pm-panel');
  panel.setAttribute('role', 'tabpanel');
  right.append(tabs, panel);
  main.append(left, right);
  page.append(head, main);

  let token = 0;
  const paint = async () => {
    const mine = ++token;
    const e = await compose(now);
    if (dead || mine !== token) return;
    const g = view.getContext('2d')!;
    g.clearRect(0, 0, view.width, view.height);
    g.drawImage(e, 0, 0);
    view.dataset.drawn = String(mine);
  };
  /** 唸給看不到圖的人聽：現在畫著哪些零件（被藏起來的不算） */
  const describe = () => {
    const drawn = rules.drawn(now);
    return menu
      .map((n) => {
        const names = drawn.filter((d) => d.part === n).map((d) => parts[n]!.items[d.item]!.name);
        return names.length ? `${parts[n]!.name}：${names.join('、')}` : '';
      })
      .filter(Boolean)
      .join('；');
  };
  const change = (next: Choice) => {
    past.push(now);
    if (past.length > 100) past.shift();
    now = next;
    refresh();
  };
  const store = () => {
    if (!c.save) return;
    try {
      localStorage.setItem(c.save, rules.encode(now));
    } catch {
      /* 不能存就算了 */
    }
  };

  /* ---------- 部位的選單 ---------- */
  const tabButtons = menu.map((n) => {
    const b = button('pm-tab', parts[n]!.name, () => show(n));
    b.setAttribute('role', 'tab');
    tabs.append(b);
    return b;
  });
  tabs.addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const at = (menu.indexOf(tab) + step + menu.length) % menu.length;
    show(menu[at]!);
    tabButtons[at]?.focus();
  });
  let cells: { k: number; b: HTMLButtonElement; pic: HTMLCanvasElement | null }[] = [];
  let swatches: { color: string; b: HTMLElement }[] = [];
  let picker: HTMLInputElement | null = null;
  let hint: HTMLElement | null = null;
  let shownColor = '?';
  let round = 0;
  const show = (n: number) => {
    tab = n;
    round++;
    shownColor = '?';
    const p = parts[n]!;
    const from = rules.colorSource(n);
    const paintBy = parts[from]!;
    panel.replaceChildren();
    panel.setAttribute('aria-label', p.name);
    cells = [];
    swatches = [];
    picker = null;
    if (paintBy.colors.length || paintBy.free) {
      const row = make('div', 'pm-colors');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', '顏色');
      const setColor = (v: string) => {
        const next = rules.copy(now);
        next.colors[from] = v;
        change(next);
      };
      for (const v of ['', ...paintBy.colors]) {
        const b = button(v ? 'pm-dot' : 'pm-dot pm-plain', v ? '' : '原色', () => setColor(v));
        if (v) {
          b.style.background = v;
          b.setAttribute('aria-label', `顏色 ${v}`);
        }
        swatches.push({ color: v, b });
        row.append(b);
      }
      if (paintBy.free) {
        const l = make('label', 'pm-free', '自己調');
        picker = make('input');
        picker.type = 'color';
        const input = picker;
        /* 拖曳時只換畫面，放開才記一步 */
        let before: Choice | null = null;
        input.addEventListener('input', () => {
          before ??= now;
          now = rules.copy(now);
          now.colors[from] = input.value;
          void paint();
        });
        input.addEventListener('change', () => {
          const next = rules.copy(now);
          next.colors[from] = input.value;
          now = before ?? now;
          before = null;
          change(next);
        });
        l.append(input);
        row.append(l);
      }
      panel.append(row);
      if (from !== n) panel.append(make('p', 'pm-small', `顏色和「${paintBy.name}」一起換。`));
    }
    const grid = make('div', 'pm-grid');
    if (!p.need) {
      const b = button('pm-item pm-none', '不要', () => change(rules.clear(now, n)));
      cells.push({ k: -1, b, pic: null });
      grid.append(b);
    }
    p.items.forEach((it, k) => {
      const b = button('pm-item', '', () => change(rules.toggle(now, n, k)));
      b.setAttribute('aria-label', it.name);
      b.title = it.name;
      const pic = surface(148, 148);
      b.append(pic, make('span', 'pm-name', it.name));
      cells.push({ k, b, pic });
      grid.append(b);
    });
    hint = make('p', 'pm-small');
    const lock = make('label', 'pm-lock');
    const box = make('input');
    box.type = 'checkbox';
    box.checked = !!locked[n];
    box.addEventListener('change', () => {
      locked[n] = box.checked;
    });
    lock.append(box, document.createTextNode('按「隨機」時這一項不要動'));
    panel.append(hint, grid, lock);
    refresh(false);
  };
  /** 把現在的樣子寫到畫面上 */
  const refresh = (redraw = true) => {
    undo.disabled = !past.length;
    view.setAttribute('aria-label', describe() || '還沒有選零件');
    tabButtons.forEach((b, i) => {
      const on = menu[i] === tab;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    if (tab >= 0) {
      const p = parts[tab]!;
      const color = now.colors[rules.colorSource(tab)] ?? '';
      const picks = rules.worn(now, tab);
      for (const { k, b } of cells)
        b.setAttribute('aria-pressed', String(k < 0 ? !picks.length : picks.includes(k)));
      for (const s of swatches) s.b.setAttribute('aria-pressed', String(s.color === color));
      if (picker) picker.value = color || parts[rules.colorSource(tab)]!.colors[0] || '#888888';
      const gone = picks.length > 0 && !rules.drawn(now).some((d) => d.part === tab);
      if (hint) {
        hint.textContent = gone ? '和別的零件疊在一起會怪怪的，所以現在先藏起來。' : '';
        if (!gone && p.multi) hint.textContent = '可以選好幾個。';
      }
      if (color !== shownColor) {
        shownColor = color;
        const mine = ++round;
        for (const { k, pic } of cells)
          if (pic) void thumb(pic, tab, k, color, () => !dead && mine === round);
      }
    }
    if (memo) Object.assign(memo, { config: c, start: first, code: rules.encode(now), tab });
    if (redraw) {
      store();
      void paint();
    }
    if (codeBox) codeBox.value = rules.encode(now);
  };

  /* ---------- 存圖 ---------- */
  const sheet = make('div', 'pm-sheet');
  sheet.hidden = true;
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', '存圖');
  page.append(sheet);
  let urls: string[] = [];
  let back = '';
  let opener: Element | null = null;
  const closeSave = () => {
    sheet.hidden = true;
    main.inert = false;
    for (const u of urls) URL.revokeObjectURL(u);
    urls = [];
    if (opener instanceof HTMLElement) opener.focus();
  };
  sheet.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSave();
  });
  const blobOf = (e: HTMLCanvasElement) =>
    new Promise<Blob | null>((done) => e.toBlob(done, 'image/png'));
  const openSave = async () => {
    opener ??= document.activeElement;
    const e = await compose(now);
    if (dead) return;
    const shot = (x: number, y: number, w: number, h: number, scale: number) => {
      const s = surface(w * scale, h * scale);
      const g = s.getContext('2d')!;
      g.imageSmoothingQuality = 'high';
      if (back) {
        g.fillStyle = back;
        g.fillRect(0, 0, s.width, s.height);
      }
      g.drawImage(e, -x * scale, -y * scale, c.width * scale, c.height * scale);
      return s;
    };
    const base = (c.title || '角色').replace(/[\\/:*?"<>|]/g, ' ').trim() || '角色';
    const list = [{ name: '全身', file: `${base}.png`, pic: shot(0, 0, c.width, c.height, 1) }];
    const a = c.avatar;
    if (a)
      list.push({
        name: '頭像',
        file: `${base}-頭像.png`,
        pic: shot(a.x, a.y, a.size, a.size, Math.min(2, 512 / a.size)),
      });
    const blobs = await Promise.all(list.map((x) => blobOf(x.pic)));
    if (dead) return;
    for (const u of urls) URL.revokeObjectURL(u);
    urls = [];
    sheet.replaceChildren();
    const card = make('div', 'pm-card');
    const shots = make('div', 'pm-shots');
    list.forEach((x, i) => {
      const blob = blobs[i];
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      urls.push(url);
      const fig = make('figure', 'pm-shot');
      const img = make('img');
      img.src = url;
      img.alt = x.name;
      const link = make('a', 'pm-btn pm-go', `下載${x.name}`);
      link.href = url;
      link.download = x.file;
      fig.append(img, link);
      shots.append(fig);
    });
    const row = make('div', 'pm-colors');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', '背景');
    row.append(make('span', '', '背景'));
    for (const v of ['', '#ffffff', '#f4ead6', '#cfe3f5', '#f7cfd8', '#d3e8cf', '#2b2f3a']) {
      const b = button(v ? 'pm-dot' : 'pm-dot pm-plain', v ? '' : '透明', () => {
        back = v;
        void openSave();
      });
      if (v) {
        b.style.background = v;
        b.setAttribute('aria-label', `背景 ${v}`);
      }
      b.setAttribute('aria-pressed', String(back === v));
      row.append(b);
    }
    const close = button('pm-btn', '關閉', closeSave);
    card.append(shots, row, make('p', 'pm-small', '手機按「下載」沒有反應時，長按圖片也可以存。'));
    const t = termsBox();
    if (t) card.append(t);
    card.append(close);
    sheet.append(card);
    sheet.hidden = false;
    main.inert = true;
    close.focus();
  };

  /* ---------- 造型碼、使用範圍 ---------- */
  const termsBox = () => {
    if (!c.terms.length && !c.termsNote) return null;
    const box = make('div', 'pm-terms');
    box.append(make('h2', '', '圖可以怎麼用'));
    const ul = make('ul');
    for (const x of c.terms) {
      const li = make('li', x.ok ? 'pm-ok' : 'pm-no', x.text);
      ul.append(li);
    }
    box.append(ul);
    if (c.termsNote) box.append(make('p', 'pm-note', c.termsNote));
    return box;
  };
  let codeBox: HTMLInputElement | null = null;
  const foot = make('footer', 'pm-foot');
  if (c.code && menu.length) {
    const box = make('div', 'pm-code');
    const say = make('p', 'pm-small');
    say.setAttribute('role', 'status');
    const l = make('label', '', '造型碼');
    codeBox = make('input');
    codeBox.type = 'text';
    codeBox.spellcheck = false;
    codeBox.autocomplete = 'off';
    const input = codeBox;
    l.append(input);
    const row = make('div', 'pm-bar');
    row.append(
      button('pm-btn', '複製', () => {
        const done = () => {
          say.textContent = '複製好了，傳給別人就能做出一樣的角色。';
        };
        const old = () => {
          input.select();
          document.execCommand('copy');
          done();
        };
        if (navigator.clipboard) navigator.clipboard.writeText(input.value).then(done, old);
        else old();
      }),
      button('pm-btn', '套用', () => {
        const got = rules.decode(input.value);
        if (got) change(got);
        say.textContent = got ? '套用好了。' : '這不是這個網頁的造型碼。';
      }),
    );
    box.append(l, row, say, make('p', 'pm-small', '把別人給的造型碼貼上來，按「套用」。'));
    foot.append(box);
  }
  const terms = termsBox();
  if (terms) foot.append(terms);
  if (foot.childNodes.length) page.append(foot);
  const onHash = () => {
    const got = c.save ? rules.decode(location.hash) : null;
    if (got) change(got);
  };
  window.addEventListener('hashchange', onHash);

  if (tab >= 0) show(tab);
  refresh();
  return {
    destroy() {
      dead = true;
      window.removeEventListener('hashchange', onHash);
      for (const u of urls) URL.revokeObjectURL(u);
    },
  };
}
