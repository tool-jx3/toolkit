/** 玩家選路（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerLibs } from '@/core/interactive/playerKit';

export interface BranchConfig {
  title: string;
  intro: string;
  accent: string;
  width: number;
  height: number;
  fog: 'all' | 'next' | 'none';
  nodes: {
    x: number;
    y: number;
    r: number;
    layer: number;
    kind: string;
    /** 種類的名字 */
    name: string;
    text: string;
    color: string;
    next: number[];
  }[];
  /** 每一種的紋樣（SVG 的內容，-55～55 的框） */
  icons: Record<string, string>;
  labels: Record<string, string>;
}
export function mountBranch(
  root: HTMLElement,
  cfg: BranchConfig,
  libs: PlayerLibs,
): { destroy(): void } {
  const k = libs.kit(root, cfg);
  const walk = [0];
  const reach = (from: number) => {
    const out = new Set<number>();
    const go = (i: number) => {
      for (const n of cfg.nodes[i]!.next)
        if (!out.has(n)) {
          out.add(n);
          go(n);
        }
    };
    go(from);
    return out;
  };
  const map = (focus: boolean) => {
    k.fresh();
    const here = walk[walk.length - 1]!;
    const now = cfg.nodes[here]!;
    const ahead = reach(here);
    if (cfg.title) root.append(k.make('h1', 'pz-title bm-title', cfg.title));
    const scroll = k.make('div', 'bm-scroll');
    const area = k.make('div', 'bm-area');
    area.style.aspectRatio = `${cfg.width}/${cfg.height}`;
    if (cfg.width > cfg.height) area.style.minWidth = `${Math.round(cfg.width * 0.62)}px`;
    area.setAttribute('role', 'group');
    area.setAttribute('aria-label', k.say('map'));
    let roads = '';
    cfg.nodes.forEach((a, i) => {
      for (const j of a.next) {
        const b = cfg.nodes[j]!;
        const w = walk.indexOf(i);
        const cls =
          w >= 0 && walk[w + 1] === j
            ? 'on'
            : i === here || (ahead.has(i) && ahead.has(j))
              ? ''
              : 'off';
        roads += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${cls}"/>`;
      }
    });
    const svg = k.make('div', 'bm-roads');
    svg.innerHTML = `<svg viewBox="0 0 ${cfg.width} ${cfg.height}" aria-hidden="true">${roads}</svg>`;
    area.append(svg);
    cfg.nodes.forEach((n, i) => {
      const been = walk.includes(i);
      const near = now.next.includes(i);
      const seen =
        been ||
        n.kind === 'start' ||
        n.kind === 'boss' ||
        cfg.fog === 'all' ||
        (cfg.fog === 'next' && near);
      const label = k.say('node', { n: n.layer, x: seen ? n.name : k.say('hidden') });
      const b = k.make('button', 'bm-node');
      b.type = 'button';
      b.disabled = !near;
      b.dataset.state =
        i === here ? 'here' : been ? 'been' : near ? 'near' : ahead.has(i) ? '' : 'off';
      b.dataset.kind = n.kind;
      b.setAttribute(
        'aria-label',
        k.say(i === here ? 'here' : been ? 'been' : near ? 'go' : 'far', { x: label }),
      );
      b.style.left = `${(n.x / cfg.width) * 100}%`;
      b.style.top = `${(n.y / cfg.height) * 100}%`;
      b.style.width = `${((n.r * 2) / cfg.width) * 100}%`;
      if (seen) {
        b.style.borderColor = n.color;
        b.innerHTML = `<svg viewBox="-55 -55 110 110" aria-hidden="true">${cfg.icons[n.kind] ?? ''}</svg>`;
      } else b.append(k.make('span', '', '？'));
      b.addEventListener('click', () => {
        walk.push(i);
        map(true);
      });
      area.append(b);
    });
    scroll.append(area);
    const card = k.make('div', 'bm-card');
    card.setAttribute('role', 'status');
    if (now.kind !== 'start') {
      const h = k.make('strong', '', k.say('node', { n: now.layer, x: now.name }));
      h.style.color = 'var(--pz-accent)';
      card.append(h);
      if (now.text) card.append(k.make('p', '', now.text));
    }
    card.append(k.make('p', 'bm-hint', k.say(now.next.length ? 'choose' : 'end')));
    root.append(scroll, card);
    if (walk.length > 1) {
      const bar = k.make('div', 'pz-bar');
      bar.append(
        k.button('pz-btn', k.say('back'), () => {
          walk.pop();
          map(true);
        }),
      );
      root.append(bar);
    }
    const at = area.querySelector<HTMLElement>('[data-state="here"]');
    if (at) {
      scroll.scrollLeft = at.offsetLeft - scroll.clientWidth * 0.3;
      if (focus)
        area.querySelector<HTMLElement>('[data-state="near"]')?.focus({ preventScroll: true });
    }
  };
  k.cover(cfg.intro, [k.button('pz-btn pz-go', k.say('start'), () => map(true))]);
  return { destroy: k.clear };
}
