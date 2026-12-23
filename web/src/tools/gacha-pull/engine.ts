/** 玩家自己抽（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerKit } from '@/core/interactive/playerKit';
import type { PullSpec, pullOne } from './rules';

export interface GachaConfig {
  title: string;
  intro: string;
  accent: string;
  tickets: number;
  tiers: { name: string; color: string }[];
  prizes: { name: string; tier: number; note: string; image: string }[];
  spec: PullSpec;
  labels: Record<string, string>;
}
export function mountGacha(
  root: HTMLElement,
  cfg: GachaConfig,
  libs: { kit: PlayerKit; pull: typeof pullOne },
): { destroy(): void } {
  const k = libs.kit(root, cfg);
  let misses = cfg.spec.guards.map(() => 0);
  let total = 0;
  let owned = cfg.prizes.map(() => 0);
  const left = () => (cfg.tickets ? cfg.tickets - total : Number.POSITIVE_INFINITY);
  const buttons = () => {
    const bar = k.make('div', 'pz-bar');
    for (const [n, key] of [
      [1, 'one'],
      [10, 'ten'],
    ] as const) {
      if (n > 1 && cfg.tickets && cfg.tickets < n) continue;
      const b = k.button(n > 1 ? 'pz-btn pz-go' : 'pz-btn', k.say(key), () => pull(n));
      b.disabled = left() < n;
      bar.append(b);
    }
    return bar;
  };
  const counts = () =>
    [
      total ? k.say('total', { n: total }) : '',
      cfg.tickets ? k.say(left() > 0 ? 'left' : 'done', { n: left() }) : '',
    ]
      .filter(Boolean)
      .join('　');
  const history = () => {
    const rows = cfg.prizes
      .map((p, i) => ({ p, n: owned[i]! }))
      .filter((r) => r.n)
      .sort((a, b) => b.p.tier - a.p.tier);
    const box = k.make('details', 'gp-log');
    box.append(k.make('summary', '', k.say('log')));
    const ul = k.make('ul');
    for (const { p, n } of rows) {
      const li = k.make(
        'li',
        '',
        k.say('times', { x: `【${cfg.tiers[p.tier]!.name}】${p.name}`, n }),
      );
      li.style.borderColor = cfg.tiers[p.tier]!.color;
      ul.append(li);
    }
    box.append(ul);
    return box;
  };
  const show = (got: number[]) => {
    k.fresh();
    const grid = k.make('div', 'gp-grid');
    grid.dataset.n = String(got.length);
    const note = k.live();
    const foot = k.make('div', 'gp-foot');
    let closed = got.length;
    const finish = () => {
      foot.replaceChildren(buttons(), k.make('p', 'gp-count', counts()), history());
      if (cfg.tickets && left() <= 0)
        foot.append(k.button('pz-btn', k.say('reset'), () => start()));
    };
    const cards = got.map((g, i) => {
      const p = cfg.prizes[g]!;
      const t = cfg.tiers[p.tier]!;
      const b = k.make('button', 'gp-card');
      b.type = 'button';
      b.dataset.tier = String(p.tier);
      b.style.setProperty('--c', t.color);
      b.style.animationDelay = `${i * 0.05}s`;
      b.setAttribute('aria-label', k.say('card', { n: i + 1 }));
      const flip = () => {
        if (b.dataset.open) return;
        b.dataset.open = '1';
        b.setAttribute('aria-label', `【${t.name}】${p.name}`);
        const img = k.make('img');
        img.src = p.image;
        img.alt = '';
        b.replaceChildren(img);
        note.textContent = `【${t.name}】${p.name}${p.note ? `：${p.note}` : ''}`;
        closed--;
        if (!closed) finish();
      };
      b.addEventListener('click', () => {
        if (b.dataset.open)
          note.textContent = `【${t.name}】${p.name}${p.note ? `：${p.note}` : ''}`;
        else flip();
      });
      grid.append(b);
      return flip;
    });
    if (got.length > 1) {
      const bar = k.make('div', 'pz-bar');
      const all = k.button('pz-btn', k.say('all'), () => {
        all.disabled = true;
        cards.forEach((f, i) => {
          k.later(i * 130, f);
        });
      });
      bar.append(all);
      foot.append(bar);
    }
    root.append(grid, note, foot);
    grid.querySelector('button')?.focus({ preventScroll: true });
  };
  const pull = (n: number) => {
    const got: number[] = [];
    for (let i = 0; i < n; i++) {
      const g = libs.pull(cfg.spec, misses, Math.random);
      if (g < 0) break;
      got.push(g);
      owned[g]!++;
      total++;
    }
    if (!got.length) return;
    const best = Math.max(...got.map((g) => cfg.prizes[g]!.tier));
    k.fresh();
    const box = k.make('div', 'gp-open');
    box.style.setProperty('--a', cfg.tiers[0]!.color);
    box.style.setProperty('--c', cfg.tiers[best]!.color);
    box.append(k.make('i'), k.make('i'), k.make('b'));
    root.append(box);
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    k.later(calm ? 0 : 1700, () => show(got));
  };
  const start = () => {
    misses = cfg.spec.guards.map(() => 0);
    owned = cfg.prizes.map(() => 0);
    total = 0;
    const ok = libs.pull(cfg.spec, [], Math.random) >= 0;
    const box = k.cover(ok ? cfg.intro : k.say('empty'), ok ? [buttons()] : []);
    if (cfg.tickets && ok) box.append(k.make('p', 'gp-count', counts()));
  };
  start();
  return { destroy: k.clear };
}
