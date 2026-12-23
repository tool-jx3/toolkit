/** 玩家拖著紙板去對（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerLibs } from '@/core/interactive/playerKit';

export interface HoleConfig {
  title: string;
  intro: string;
  win: string;
  accent: string;
  letter: string;
  mask: string;
  /** 信紙的寬高比 */
  ratio: number;
  turned: boolean;
  labels: Record<string, string>;
}
export function mountHoles(
  root: HTMLElement,
  cfg: HoleConfig,
  { kit }: PlayerLibs,
): { destroy(): void } {
  const k = kit(root, cfg);
  const play = () => {
    k.fresh();
    const table = k.make('div', 'hl-table');
    const letter = k.make('div', 'hl-letter');
    letter.innerHTML = cfg.letter;
    const mask = k.make('button', 'hl-mask');
    mask.type = 'button';
    mask.innerHTML = cfg.mask;
    mask.setAttribute('aria-label', k.say('mask'));
    table.style.aspectRatio = String(cfg.ratio);
    table.append(letter, mask);
    const status = k.live();
    status.textContent = k.say('hint');
    /** 紙板離信紙多遠（信紙寬、高的比例） */
    let x = 0;
    let y = 0;
    let turned = cfg.turned;
    let grab: { dx: number; dy: number } | null = null;
    const show = () => {
      mask.style.left = `${x * 100}%`;
      mask.style.top = `${y * 100}%`;
      mask.style.transform = turned ? 'rotate(180deg)' : '';
    };
    const settle = () => {
      if (Math.abs(x) < 0.025 && Math.abs(y) < 0.025) {
        x = 0;
        y = 0;
      }
      const ok = !turned && !x && !y;
      root.toggleAttribute('data-done', ok);
      status.textContent = ok ? cfg.win || k.say('hint') : k.say('hint');
      show();
    };
    const move = (a: number, b: number) => {
      x = Math.max(-0.9, Math.min(0.9, a));
      y = Math.max(-0.9, Math.min(0.9, b));
      show();
    };
    mask.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      const box = table.getBoundingClientRect();
      grab = { dx: x - e.clientX / box.width, dy: y - e.clientY / box.height };
      mask.setPointerCapture(e.pointerId);
    });
    mask.addEventListener('pointermove', (e) => {
      if (!grab) return;
      const box = table.getBoundingClientRect();
      move(grab.dx + e.clientX / box.width, grab.dy + e.clientY / box.height);
    });
    const end = () => {
      if (!grab) return;
      grab = null;
      settle();
    };
    mask.addEventListener('pointerup', end);
    mask.addEventListener('pointercancel', end);
    mask.addEventListener('keydown', (e) => {
      const by = e.shiftKey ? 0.1 : 0.02;
      const d = (
        {
          ArrowLeft: [-by, 0],
          ArrowRight: [by, 0],
          ArrowUp: [0, -by],
          ArrowDown: [0, by],
        } as Record<string, [number, number]>
      )[e.key];
      if (!d) return;
      e.preventDefault();
      move(x + d[0], y + d[1]);
      settle();
    });
    const start = () => {
      turned = cfg.turned;
      x = 0.42;
      y = 0.3;
      settle();
    };
    const bar = k.make('div', 'pz-bar');
    bar.append(
      k.button('pz-btn', k.say('turn'), () => {
        turned = !turned;
        settle();
      }),
      k.button('pz-btn', k.say('away'), () => {
        x = 0.8;
        y = 0.12;
        settle();
      }),
      k.button('pz-btn', k.say('again'), start),
    );
    root.append(table, status, bar);
    start();
  };
  k.cover(cfg.intro, [k.button('pz-btn pz-go', k.say('start'), play)]);
  return { destroy: k.clear };
}
