/**
 * 閱讀維基的程式：站內閱讀與匯出的單一 HTML 用同一份（`mountedHtml` 會把整個函式原樣放進去），
 * 所以裡面不可以用到外面的任何東西。頁面的 HTML 由 render.ts 先做好。
 */
export interface WikiConfig {
  title: string;
  home: string;
  pages: { id: string; title: string; kind: string; tags: string[]; card: string; html: string }[];
  charts: { id: string; title: string; html: string }[];
  kinds: { id: string; label: string }[];
  /** 圖片的網址，順序＝HTML 裡 data-i 的編號 */
  images: string[];
  /** 站內閱讀：不放上面的列與左邊的清單，也不動網址 */
  bare?: boolean;
  /** 先開哪裡：`p:<id>`、`c:<id>`、`k:<分類>`、`t:<標籤>`、空白＝首頁 */
  start?: string;
}
export interface WikiHooks {
  /** 換到哪裡了 */
  onGo?: (route: string) => void;
  /** 按了還沒有的頁 */
  onMissing?: (title: string) => void;
}
export interface WikiHandle {
  go: (route: string) => void;
  destroy: () => void;
}

export function mountWiki(root: HTMLElement, config: WikiConfig, hooks: WikiHooks): WikiHandle {
  const bare = !!config.bare;
  const el = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    cls = '',
    text = '',
  ): HTMLElementTagNameMap[K] => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const off: (() => void)[] = [];
  const listen = (t: EventTarget, name: string, on: (e: Event) => void) => {
    t.addEventListener(name, on);
    off.push(() => t.removeEventListener(name, on));
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.replaceChildren();
  root.classList.toggle('bare', bare);
  root.setAttribute('data-ready', '');
  const main = el('main');
  main.tabIndex = -1;
  let route = '\n';

  const hrefOf = (r: string): string => {
    const i = r.indexOf(':');
    return i < 0 ? '#' : `#${r.slice(0, i)}=${encodeURIComponent(r.slice(i + 1))}`;
  };
  const link = (r: string, text: string, cls = ''): HTMLAnchorElement => {
    const a = el('a', cls, text);
    a.href = hrefOf(r);
    a.dataset.go = r;
    return a;
  };

  /* ---------- 外框：上面的列、左邊的清單 ---------- */
  const side = el('nav', 'side');
  side.setAttribute('aria-label', '頁面');
  const menu = el('button', 'menu', '選單');
  menu.type = 'button';
  menu.setAttribute('aria-expanded', 'false');
  const setMenu = (open: boolean) => {
    menu.setAttribute('aria-expanded', String(open));
    side.classList.toggle('open', open);
  };
  const find = el('input', 'find');
  find.type = 'search';
  find.placeholder = '搜尋';
  find.setAttribute('aria-label', '搜尋這個維基');
  if (bare) root.append(main);
  else {
    const bar = el('header', 'bar');
    const home = link('', config.title, 'brand');
    bar.append(menu, home, find);
    for (const k of config.kinds) {
      const list = config.pages.filter((p) => p.kind === k.id);
      const box = el('details');
      box.open = list.length <= 30;
      const sum = el('summary', '', k.label);
      sum.append(el('small', '', String(list.length)));
      const ul = el('ul');
      for (const p of list) {
        const li = el('li');
        li.append(link(`p:${p.id}`, p.title));
        ul.append(li);
      }
      box.append(sum, ul);
      side.append(box);
    }
    if (config.charts.length) {
      const box = el('details');
      box.open = true;
      const ul = el('ul');
      for (const c of config.charts) {
        const li = el('li');
        li.append(link(`c:${c.id}`, c.title));
        ul.append(li);
      }
      box.append(el('summary', '', '關係圖'), ul);
      side.append(box);
    }
    const tags = new Map<string, number>();
    for (const p of config.pages) for (const t of p.tags) tags.set(t, (tags.get(t) ?? 0) + 1);
    if (tags.size) {
      const box = el('details');
      box.open = tags.size <= 24;
      const cloud = el('p', 'tags');
      for (const [t] of [...tags].sort((a, b) => b[1] - a[1]))
        cloud.append(link(`t:${t}`, `#${t}`, 'tag'));
      box.append(el('summary', '', '標籤'), cloud);
      side.append(box);
    }
    const cols = el('div', 'cols');
    cols.append(side, main);
    root.append(bar, cols);
    listen(menu, 'click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  }

  /* ---------- 換頁 ---------- */
  const fill = (box: ParentNode) => {
    for (const i of box.querySelectorAll('[data-i]')) {
      const src = config.images[Number(i.getAttribute('data-i'))];
      if (!src) i.classList.add('lost');
      else if (i instanceof HTMLImageElement) {
        i.loading = 'lazy';
        i.src = src;
      } else i.setAttribute('href', src);
    }
    /* 首頁的關係圖縮圖：直接用同一張圖 */
    for (const m of box.querySelectorAll('[data-map]')) {
      const c = config.charts.find((x) => x.id === m.getAttribute('data-map'));
      if (!c) continue;
      const t = document.createElement('template');
      t.innerHTML = c.html;
      const svg = t.content.querySelector('svg');
      if (!svg) continue;
      for (const g of svg.querySelectorAll('[tabindex]')) g.removeAttribute('tabindex');
      m.append(svg);
      fill(m);
    }
  };
  const cards = (title: string, list: WikiConfig['pages']) => {
    const a = el('article', 'page');
    const top = el('header', 'top');
    const h = el('h1', '', title);
    top.append(h, el('p', 'meta', `${list.length} 頁`));
    const grid = el('div', 'cards');
    grid.innerHTML = list.map((p) => p.card).join('');
    a.append(top, grid);
    main.replaceChildren(a);
  };
  const show = (to: string, scroll = true): void => {
    const kind = to.slice(0, 1);
    const id = to.slice(2);
    const page = kind === 'p' ? config.pages.find((p) => p.id === id) : undefined;
    const chart = kind === 'c' ? config.charts.find((c) => c.id === id) : undefined;
    const group = kind === 'k' ? config.kinds.find((k) => k.id === id) : undefined;
    let name = '';
    if (page) {
      main.innerHTML = page.html;
      name = page.title;
    } else if (chart) {
      const a = el('article', 'page only');
      const top = el('header', 'top');
      top.append(el('h1', '', chart.title));
      a.append(top);
      a.insertAdjacentHTML('beforeend', chart.html);
      main.replaceChildren(a);
      name = chart.title;
    } else if (group) {
      cards(
        group.label,
        config.pages.filter((p) => p.kind === id),
      );
      name = group.label;
    } else if (kind === 't' && config.pages.some((p) => p.tags.includes(id))) {
      cards(
        `#${id}`,
        config.pages.filter((p) => p.tags.includes(id)),
      );
      name = `#${id}`;
    } else {
      to = '';
      main.innerHTML = config.home;
    }
    fill(main);
    route = to;
    for (const a of side.querySelectorAll('[data-go]'))
      if (a.getAttribute('data-go') === to) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    setMenu(false);
    if (!bare) document.title = name ? `${name}｜${config.title}` : config.title;
    if (scroll) {
      const top = root.getBoundingClientRect().top;
      if (top < 0) scrollBy({ top: top - 8, behavior: 'instant' });
      main.focus({ preventScroll: true });
    }
  };
  const go = (to: string) => {
    find.value = '';
    if (to === route) return show(to);
    show(to);
    if (!bare) history.pushState(null, '', hrefOf(route));
    hooks?.onGo?.(route);
  };

  /* ---------- 搜尋 ---------- */
  const texts = new Map<string, string>();
  const textOf = (p: WikiConfig['pages'][number]): string => {
    let t = texts.get(p.id);
    if (t === undefined) {
      const box = document.createElement('template');
      box.innerHTML = p.html;
      for (const x of box.content.querySelectorAll('.rel,.toc,.mask,button')) x.remove();
      t = (box.content.textContent ?? '').replace(/\s+/g, ' ');
      texts.set(p.id, t);
    }
    return t;
  };
  const search = () => {
    const q = find.value.trim().toLowerCase();
    if (!q) return show(route, false);
    const hits = config.pages.flatMap((p) => {
      const t = textOf(p);
      const at = t.toLowerCase().indexOf(q);
      const inTitle = p.title.toLowerCase().includes(q);
      if (!inTitle && at < 0) return [];
      return [{ p, inTitle, t, at }];
    });
    hits.sort((a, b) => Number(b.inTitle) - Number(a.inTitle));
    const a = el('article', 'page');
    const top = el('header', 'top');
    top.append(
      el('h1', '', `「${find.value.trim()}」`),
      el('p', 'meta', hits.length ? `找到 ${hits.length} 頁` : '找不到'),
    );
    const ul = el('ul', 'hits');
    for (const h of hits) {
      const li = el('li');
      li.append(link(`p:${h.p.id}`, h.p.title));
      if (h.at >= 0) {
        const s = el('small');
        const from = Math.max(0, h.at - 24);
        s.append(
          `${from ? '…' : ''}${h.t.slice(from, h.at)}`,
          el('mark', '', h.t.slice(h.at, h.at + q.length)),
          `${h.t.slice(h.at + q.length, h.at + q.length + 60)}…`,
        );
        li.append(s);
      }
      ul.append(li);
    }
    a.append(top, ul);
    main.replaceChildren(a);
  };
  listen(find, 'input', search);

  /* ---------- 關係圖：只看一個人的關係 ---------- */
  const pick = (g: Element) => {
    const fig = g.closest('.chart');
    const svg = g.closest('svg');
    const panel = fig?.querySelector('.who');
    if (!svg || !panel) return;
    const on = g.getAttribute('aria-pressed') !== 'true';
    const me = g.getAttribute('data-n');
    const nodes = [...svg.querySelectorAll('.n')];
    const near = new Set([me]);
    panel.replaceChildren();
    const rows = el('ul');
    for (const e of svg.querySelectorAll('.e')) {
      const [a, b] = [e.getAttribute('data-a'), e.getAttribute('data-b')];
      const mine = a === me || b === me;
      e.classList.toggle('dim', on && !mine);
      if (!mine) continue;
      const other = nodes.find((n) => n.getAttribute('data-n') === (a === me ? b : a));
      near.add(a).add(b);
      if (!other) continue;
      const dir = e.getAttribute('data-dir');
      const li = el('li');
      const sign = dir === 'both' ? '⇄' : dir === 'none' ? '—' : a === me ? '→' : '←';
      const page = other.getAttribute('data-page');
      const name = other.getAttribute('data-name') ?? '';
      li.append(el('i', '', sign), page ? link(`p:${page}`, name) : el('span', '', name));
      const label = e.getAttribute('data-label');
      if (label) li.append(el('small', '', label));
      rows.append(li);
    }
    for (const n of nodes) {
      n.setAttribute('aria-pressed', String(on && n === g));
      n.classList.toggle('dim', on && !near.has(n.getAttribute('data-n')));
    }
    if (!on) return;
    const page = g.getAttribute('data-page');
    const name = g.getAttribute('data-name') ?? '';
    const head = el('p');
    head.append(el('b', '', name));
    if (page) head.append(link(`p:${page}`, '看這一頁', 'more'));
    const back = el('button', 'more', '看全部的關係');
    back.type = 'button';
    back.dataset.all = '';
    head.append(back);
    panel.append(head);
    if (rows.children.length) panel.append(rows);
  };

  /* ---------- 圖片放大 ---------- */
  const zoom = (img: HTMLImageElement) => {
    const d = el('dialog', 'zoom');
    const big = el('img');
    big.src = img.src;
    big.alt = img.alt;
    const close = el('button', '', '關閉');
    close.type = 'button';
    d.append(big, close);
    d.addEventListener('click', () => d.close());
    d.addEventListener('close', () => d.remove());
    root.append(d);
    d.showModal();
  };

  const openTo = (t: Element) => {
    for (let s = t.closest('.sec'); s; s = s.parentElement?.closest('.sec') ?? null) {
      s.classList.remove('shut');
      s.querySelector('[data-fold]')?.setAttribute('aria-expanded', 'true');
    }
    t.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  };
  const closeNote = () => root.querySelector('.pop')?.remove();

  listen(root, 'click', (ev) => {
    const e = ev as MouseEvent;
    const t = e.target as Element;
    if (!t.closest('.pop')) closeNote();
    /* 遮住的字：第一下打開，裡面的連結之後才有用 */
    const mask = t.closest('.mask');
    if (mask && !mask.classList.contains('open')) {
      e.preventDefault();
      mask.classList.add('open');
      mask.setAttribute('aria-expanded', 'true');
      return;
    }
    const a = t.closest('a');
    if (a?.dataset.go !== undefined) {
      /* 用新分頁開（只有匯出的網頁才有網址） */
      if (!bare && (e.ctrlKey || e.metaKey || e.shiftKey || e.button)) return;
      e.preventDefault();
      go(a.dataset.go);
      return;
    }
    if (a?.dataset.new !== undefined) {
      e.preventDefault();
      hooks?.onMissing?.(a.dataset.new);
      return;
    }
    if (a?.dataset.sec) {
      e.preventDefault();
      const s = main.querySelector(`.sec[data-s="${a.dataset.sec}"]`);
      if (s) openTo(s);
      return;
    }
    if (a?.dataset.note) {
      e.preventDefault();
      const n = main.querySelector(`.notes [data-n="${a.dataset.note}"]`);
      const pop = el('span', 'pop');
      pop.setAttribute('role', 'note');
      pop.innerHTML = n?.innerHTML ?? '';
      a.parentElement?.append(pop);
      /* 不要凸出畫面 */
      const box = main.getBoundingClientRect();
      const r = pop.getBoundingClientRect();
      if (r.right > box.right - 8) pop.style.translate = `${box.right - 8 - r.right}px 0`;
      return;
    }
    if (mask) {
      mask.classList.remove('open');
      mask.setAttribute('aria-expanded', 'false');
      return;
    }
    const fold =
      t.closest('[data-fold]') ??
      (a ? null : t.closest('.sec > .hd')?.querySelector('[data-fold]'));
    if (fold) {
      const shut = fold.closest('.sec')?.classList.toggle('shut');
      fold.setAttribute('aria-expanded', String(!shut));
      return;
    }
    if (t instanceof HTMLImageElement && t.dataset.zoom !== undefined) return zoom(t);
    if (t.closest('[data-all]')) {
      const on = t.closest('.chart')?.querySelector('.n[aria-pressed="true"]');
      if (on) pick(on);
      return;
    }
    const node = t.closest('.chart .n');
    if (node) pick(node);
  });
  listen(root, 'keydown', (ev) => {
    const e = ev as KeyboardEvent;
    if (e.key === 'Escape') closeNote();
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target as Element;
    if (t.matches('.mask,.n')) {
      e.preventDefault();
      if (t.matches('.n')) pick(t);
      else (t as HTMLElement).click();
    }
  });

  const fromHash = (): string => {
    const m = /^#([pckt])=(.+)$/.exec(location.hash);
    if (!m) return '';
    try {
      return `${m[1]}:${decodeURIComponent(m[2] ?? '')}`;
    } catch {
      return '';
    }
  };
  if (bare) show(config.start ?? '', false);
  else {
    show(fromHash() || (config.start ?? ''), false);
    const back = () => show(fromHash());
    listen(window, 'popstate', back);
  }
  return {
    go: (to) => {
      if (to !== route) show(to, false);
    },
    destroy: () => {
      for (const f of off) f();
      root.replaceChildren();
    },
  };
}
