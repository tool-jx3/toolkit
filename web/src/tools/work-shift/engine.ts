/** 玩家值班（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerKit } from '@/core/interactive/playerKit';
import type { gradeOf, runShift, WorkSpec } from './rules';

export interface ShiftConfig {
  title: string;
  intro: string;
  accent: string;
  image: string;
  works: { name: string; color: string; icon: string; rate: string; spec: WorkSpec }[];
  good: number;
  fair: number;
  grades: string[];
  gradeColors: string[];
  counter: number;
  change: number[];
  hurt: string;
  goal: number;
  breach: string;
  labels: Record<string, string>;
}
export function mountShift(
  root: HTMLElement,
  cfg: ShiftConfig,
  libs: { kit: PlayerKit; run: typeof runShift; grade: typeof gradeOf },
): { destroy(): void } {
  const k = libs.kit(root, cfg);
  let counter = cfg.counter;
  let total = 0;
  const left = k.make('span');
  const sum = k.make('span');
  const tally = () => {
    left.textContent = k.say('counter', { n: counter, m: cfg.counter });
    sum.textContent = k.say(cfg.goal ? 'total' : 'free', { n: total, m: cfg.goal });
  };
  const frame = () => {
    k.fresh();
    const top = k.make('div', 'ws-top');
    top.append(k.make('strong', 'ws-name', cfg.title), left, sum);
    tally();
    const main = k.make('div', 'ws-main');
    const img = k.make('img', 'ws-pic');
    img.src = cfg.image;
    img.alt = '';
    const side = k.make('div', 'ws-side');
    main.append(img, side);
    root.append(top, main);
    return side;
  };
  const choose = () => {
    const side = frame();
    side.append(k.make('p', 'ws-ask', k.say('pick')));
    cfg.works.forEach((w, i) => {
      const b = k.button('ws-work', '', () => work(i));
      b.style.borderLeftColor = w.color;
      const icon = k.make('i');
      icon.style.color = w.color;
      icon.innerHTML = `<svg viewBox="-55 -55 110 110" aria-hidden="true">${w.icon}</svg>`;
      b.append(icon, k.make('span', '', w.name));
      if (w.rate) b.append(k.make('small', '', k.say('rate', { x: w.rate })));
      side.append(b);
    });
    side.querySelector('button')?.focus({ preventScroll: true });
  };
  const work = (i: number) => {
    const w = cfg.works[i]!;
    const r = libs.run(w.spec, Math.random);
    const side = frame();
    const h = k.make('p', 'ws-doing', w.name);
    h.style.borderLeftColor = w.color;
    const grid = k.make('div', 'ws-grid');
    grid.setAttribute('role', 'img');
    const cells = r.boxes.map(() => {
      const c = k.make('i');
      grid.append(c);
      return c;
    });
    const meter = k.make('p', 'ws-meter');
    const status = k.live('ws-status');
    side.append(h, grid, meter, status);
    let got = 0;
    let hurt = 0;
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const step = calm ? 0 : 170;
    r.boxes.forEach((ok, n) => {
      k.later(step * (n + 1), () => {
        cells[n]!.dataset.ok = ok ? '1' : '0';
        if (ok) {
          got++;
          cells[n]!.style.background = w.color;
        } else hurt += r.hurts[n]!;
        meter.textContent = `${k.say('boxes', { n: got, m: r.boxes.length })}　${k.say('hurt', { k: cfg.hurt, n: hurt })}`;
      });
    });
    k.later(step * (r.boxes.length + 2) + 20, () => {
      const g = libs.grade(r.got, cfg.good, cfg.fair);
      total += r.got;
      counter = Math.min(cfg.counter, Math.max(0, counter + cfg.change[g]!));
      tally();
      grid.setAttribute('aria-label', k.say('boxes', { n: r.got, m: r.boxes.length }));
      const p = k.make('p', 'ws-grade', k.say('grade', { x: cfg.grades[g]!, n: r.got }));
      p.style.borderColor = cfg.gradeColors[g]!;
      status.append(p);
      if (r.down >= 0) status.append(k.make('p', '', k.say('down')));
      status.append(k.make('p', '', k.say('counter', { n: counter, m: cfg.counter })));
      const again = () => k.button('pz-btn pz-go', k.say('again'), start);
      const next =
        counter <= 0
          ? () => {
              const box = k.cover(cfg.breach, [again()], 'lose');
              box.classList.add('ws-breach');
              box.prepend(k.make('h2', 'ws-alarm', k.say('breach')));
            }
          : cfg.goal && total >= cfg.goal
            ? () =>
                k.cover(
                  `${k.say('win')}\n${k.say('total', { n: total, m: cfg.goal })}`,
                  [again()],
                  'win',
                )
            : choose;
      if (counter <= 0) k.later(calm ? 0 : 900, next);
      else {
        const b = k.button('pz-btn pz-go', k.say('next'), next);
        side.append(b);
        b.focus({ preventScroll: true });
      }
    });
  };
  const start = () => {
    counter = cfg.counter;
    total = 0;
    k.cover(cfg.intro, [k.button('pz-btn pz-go', k.say('start'), choose)]);
  };
  start();
  return { destroy: k.clear };
}
