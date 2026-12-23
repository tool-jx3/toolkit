/** 玩家自己打開（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerLibs } from '@/core/interactive/playerKit';

export interface PanelConfig {
  title: string;
  intro: string;
  accent: string;
  w: number;
  h: number;
  front: string;
  cover: string;
  fx: string;
  ink: string;
  edge: string;
  edgeWidth: number;
  panels: {
    d: string;
    x: number;
    y: number;
    size: number;
    mark: string;
    cond: string;
    note: string;
  }[];
  labels: Record<string, string>;
}
export function mountPanels(
  root: HTMLElement,
  cfg: PanelConfig,
  libs: PlayerLibs,
): { destroy(): void } {
  const k = libs.kit(root, cfg);
  const NS = 'http://www.w3.org/2000/svg';
  const tag = `pr${Math.random().toString(36).slice(2, 8)}`;
  const node = (name: string, at: Record<string, string | number>) => {
    const e = document.createElementNS(NS, name);
    for (const [a, v] of Object.entries(at)) e.setAttribute(a, String(v));
    return e;
  };
  k.fresh();
  if (cfg.title) root.append(k.make('h1', 'pz-title', cfg.title));
  if (cfg.intro) root.append(k.make('p', 'pz-text', cfg.intro));
  const svg = node('svg', { viewBox: `0 0 ${cfg.w} ${cfg.h}`, class: 'pr-view' });
  const defs = node('defs', {});
  svg.append(defs, node('image', { href: cfg.front, width: cfg.w, height: cfg.h }));
  const say = k.live();
  const open = cfg.panels.map(() => false);
  const lids = cfg.panels.map((p, i) => {
    const clip = node('clipPath', { id: `${tag}-${i}` });
    clip.append(node('path', { d: p.d }));
    defs.append(clip);
    const g = node('g', { class: 'pr-lid', role: 'button', tabindex: 0 });
    g.setAttribute('style', `transform-origin:${p.x}px ${p.y}px`);
    const face = node('g', { 'clip-path': `url(#${tag}-${i})` });
    face.append(node('image', { href: cfg.cover, width: cfg.w, height: cfg.h }));
    if (cfg.edgeWidth)
      face.append(
        node('path', { d: p.d, fill: 'none', stroke: cfg.edge, 'stroke-width': cfg.edgeWidth * 2 }),
      );
    g.append(face, node('path', { d: p.d, class: 'pr-hit' }));
    if (p.mark) {
      const t = node('text', {
        x: p.x,
        y: p.y,
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        'font-size': p.size,
        'font-weight': 900,
        fill: cfg.ink,
      });
      t.textContent = p.mark;
      g.append(t);
    }
    const flip = () => set(i, !open[i]);
    g.addEventListener('click', flip);
    g.addEventListener('keydown', (e) => {
      const key = (e as KeyboardEvent).key;
      if (key !== 'Enter' && key !== ' ') return;
      e.preventDefault();
      flip();
    });
    svg.append(g);
    return g;
  });
  const list = k.make('ul', 'pr-list');
  const bar = k.make('div', 'pz-bar');
  const closed = () => open.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  const some = k.button('pz-btn pz-go', k.say('random'), () => {
    const c = closed();
    const i = c[Math.floor(Math.random() * c.length)];
    if (i !== undefined) set(i, true);
  });
  const all = k.button('pz-btn', k.say('all'), () => every(true));
  const none = k.button('pz-btn', k.say('none'), () => every(false));
  bar.append(some, all, none);
  const line = (i: number) => {
    const p = cfg.panels[i]!;
    return [k.say('nth', { n: i + 1 }), open[i] ? p.note : p.cond].filter(Boolean).join('：');
  };
  function paint() {
    const left = closed().length;
    some.disabled = all.disabled = !left;
    none.disabled = left === open.length;
    lids.forEach((g, i) => {
      const p = cfg.panels[i]!;
      g.setAttribute('aria-pressed', String(!!open[i]));
      g.setAttribute(
        'aria-label',
        k.say(open[i] ? 'opened' : 'shut', { n: i + 1 }) +
          (!open[i] && p.cond ? `：${p.cond}` : ''),
      );
      g.classList.toggle('pr-open', !!open[i]);
    });
    list.replaceChildren(
      ...cfg.panels
        .map((p, i) => ((open[i] ? p.note : p.cond) ? i : -1))
        .filter((i) => i >= 0)
        .map((i) => {
          const li = k.make('li', '', line(i));
          if (open[i]) li.dataset.open = '';
          return li;
        }),
    );
    return left;
  }
  function set(i: number, v: boolean) {
    open[i] = v;
    const left = paint();
    const note = v ? cfg.panels[i]!.note : '';
    say.textContent = [note, left ? k.say('left', { n: left }) : k.say('done')]
      .filter(Boolean)
      .join('　');
  }
  function every(v: boolean) {
    k.clear();
    const order = closed();
    if (!v) {
      open.fill(false);
      paint();
      say.textContent = k.say('left', { n: open.length });
    } else
      order.forEach((i, n) => {
        k.later(n * 90, () => set(i, true));
      });
  }
  root.append(svg, say, bar, list);
  root.dataset.fx = cfg.fx;
  paint();
  say.textContent = k.say('left', { n: open.length });
  return {
    destroy() {
      k.clear();
      root.replaceChildren();
    },
  };
}
