/** 跟著滑鼠與手指轉動的卡片（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerKit } from '@/core/interactive/playerKit';
import type { foilGlaze, GlazeLayer, GlazeLight, GlazeSource } from './glaze';

export interface CardConfig {
  title: string;
  accent: string;
  /** 圖：匯出的 HTML 是網址，試玩時直接給畫布 */
  front: string | GlazeSource;
  back: string | GlazeSource;
  layers: GlazeLayer<string | GlazeSource>[];
  light: GlazeLight;
  tilt: number;
  labels: Record<string, string>;
}
export interface CardLibs {
  kit: PlayerKit;
  glaze: typeof foilGlaze;
}
export function mountCard(root: HTMLElement, cfg: CardConfig, libs: CardLibs): { destroy(): void } {
  const k = libs.kit(root, cfg);
  k.fresh();
  const card = k.make('button', 'hc-card');
  card.type = 'button';
  card.setAttribute('aria-label', k.say('label', { name: cfg.title }));
  const inner = k.make('span', 'hc-inner');
  const front = k.make('span', 'hc-face');
  const back = k.make('span', 'hc-face hc-back');
  const picture = (src: string | GlazeSource) => {
    if (typeof src !== 'string') {
      const c = k.make('canvas', 'hc-pic');
      c.width = src.width;
      c.height = src.height;
      c.getContext('2d')?.drawImage(src, 0, 0);
      return c;
    }
    const i = k.make('img', 'hc-pic');
    i.src = src;
    i.alt = '';
    i.draggable = false;
    return i;
  };
  const ready = (src: string | GlazeSource) =>
    typeof src !== 'string'
      ? Promise.resolve(src)
      : new Promise<GlazeSource>((done, fail) => {
          const i = new Image();
          i.onload = () => done(i);
          i.onerror = fail;
          i.src = src;
        });
  front.append(picture(cfg.front));
  /* 上光的畫布蓋在圖上面；不能用 WebGL 的瀏覽器就只看到圖 */
  const shine = k.make('canvas', 'hc-foil');
  let glaze: ReturnType<typeof libs.glaze> = null;
  try {
    glaze = libs.glaze(shine);
  } catch {
    /* 顯示卡不支援：只看到圖 */
  }
  const lamp = glaze;
  let lit = false;
  let gone = false;
  if (lamp)
    Promise.all([ready(cfg.front), ...cfg.layers.map((l) => ready(l.map))])
      .then(([face, ...maps]) => {
        if (gone || !face) return;
        lamp.load(
          face,
          cfg.layers.map((l, i) => ({ ...l, map: maps[i]! })),
        );
        lit = true;
        paint();
        front.append(shine);
      })
      .catch(() => undefined);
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
  /* 畫太慢的電腦：先畫小一點，再隔幾格才重新上光（轉動還是順的） */
  let fine = devicePixelRatio > 1.4 ? 1050 : 750;
  let [slow, last, every, count] = [0, 0, 1, 0];
  const began = performance.now();
  const paint = () => {
    inner.style.transform = `rotateY(${(x * cfg.tilt + spin).toFixed(2)}deg) rotateX(${(-y * cfg.tilt * 0.8).toFixed(2)}deg)`;
    /* 翻到背面時不用畫 */
    if (!lit || !glaze || Math.cos(((x * cfg.tilt + spin) * Math.PI) / 180) < 0) return;
    if (count++ % every) return;
    glaze.draw(x, -y, cfg.light, fine, Math.round(fine * 1.4));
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
    slow = last && now - last > 45 ? slow + 1 : 0;
    last = now;
    if (slow > 8) {
      if (fine > 600) fine = fine > 800 ? 750 : 560;
      else every = Math.min(6, every + 1);
      slow = 0;
    }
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
      gone = true;
      cancelAnimationFrame(raf);
      glaze?.destroy();
      k.clear();
      root.replaceChildren();
    },
  };
}
