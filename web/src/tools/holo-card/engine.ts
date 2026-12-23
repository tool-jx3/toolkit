/** 跟著滑鼠與手指轉動的卡片（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerLibs } from '@/core/interactive/playerKit';

export interface CardConfig {
  title: string;
  accent: string;
  front: string;
  back: string;
  masks: string[];
  stops: string[];
  power: number;
  tilt: number;
  labels: Record<string, string>;
}
export function mountCard(
  root: HTMLElement,
  cfg: CardConfig,
  libs: PlayerLibs,
): { destroy(): void } {
  const k = libs.kit(root, cfg);
  k.fresh();
  const card = k.make('button', 'hc-card');
  card.type = 'button';
  card.setAttribute('aria-label', k.say('label', { name: cfg.title }));
  const inner = k.make('span', 'hc-inner');
  const front = k.make('span', 'hc-face');
  const back = k.make('span', 'hc-face hc-back');
  const picture = (src: string) => {
    const i = k.make('img');
    i.src = src;
    i.alt = '';
    i.draggable = false;
    return i;
  };
  front.append(picture(cfg.front));
  const foils = cfg.masks.map((m) => {
    const e = k.make('span', 'hc-foil');
    e.style.maskImage = `url(${m})`;
    e.style.webkitMaskImage = `url(${m})`;
    const c = [...cfg.stops, ...cfg.stops, cfg.stops[0]];
    e.style.backgroundImage = `linear-gradient(120deg,${c.join(',')})`;
    front.append(e);
    return e;
  });
  const glare = k.make('span', 'hc-glare');
  if (cfg.masks.length) front.append(glare);
  back.append(picture(cfg.back));
  inner.append(front, back);
  card.append(inner);
  const say = k.live('hc-say');
  root.append(card, k.make('p', 'hc-hint', k.say('hint')), say);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let turned = false;
  /* 目標與現在的角度（-1～1） */
  let [tx, ty, x, y, spin] = [0, 0, 0, 0, 0];
  let raf = 0;
  let held = false;
  const began = performance.now();
  const paint = () => {
    inner.style.transform = `rotateY(${(x * cfg.tilt + spin).toFixed(2)}deg) rotateX(${(-y * cfg.tilt * 0.8).toFixed(2)}deg)`;
    foils.forEach((f, n) => {
      f.style.backgroundPosition = `${(50 + x * 42 + y * 18 + n * 23).toFixed(1)}% ${(50 + y * 30).toFixed(1)}%`;
      f.style.opacity = (
        cfg.power *
        (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(x * 5 + y * 3 + n * Math.PI)))
      ).toFixed(3);
    });
    glare.style.background = `radial-gradient(circle at ${(50 + x * 45).toFixed(1)}% ${(35 + y * 45).toFixed(1)}%,#fff9,#fff3 35%,#fff0 70%)`;
  };
  const step = (now: number) => {
    if (!held && !still) {
      /* 沒人碰的時候自己慢慢晃 */
      const t = (now - began) / 1000;
      tx = Math.sin(t * 0.9) * 0.6;
      ty = Math.sin(t * 0.6) * 0.3;
    }
    x += (tx - x) * 0.12;
    y += (ty - y) * 0.12;
    spin += ((turned ? 180 : 0) - spin) * 0.14;
    paint();
    raf = requestAnimationFrame(step);
  };
  const follow = (e: PointerEvent) => {
    const r = card.getBoundingClientRect();
    held = true;
    tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
  };
  const leave = () => {
    held = false;
  };
  card.addEventListener('pointermove', follow);
  card.addEventListener('pointerleave', leave);
  card.addEventListener('blur', leave);
  card.addEventListener('keydown', (e) => {
    const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      e.key
    ];
    if (!go) return;
    e.preventDefault();
    held = true;
    tx = Math.max(-1, Math.min(1, tx + go[0]! * 0.35));
    ty = Math.max(-1, Math.min(1, ty + go[1]! * 0.35));
  });
  card.addEventListener('click', () => {
    turned = !turned;
    card.setAttribute('aria-pressed', String(turned));
    say.textContent = k.say(turned ? 'back' : 'front');
    if (still) spin = turned ? 180 : 0;
  });
  card.setAttribute('aria-pressed', 'false');
  paint();
  raf = requestAnimationFrame(step);
  return {
    destroy() {
      cancelAnimationFrame(raf);
      k.clear();
      root.replaceChildren();
    },
  };
}
