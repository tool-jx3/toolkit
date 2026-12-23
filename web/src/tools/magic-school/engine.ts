/** 玩家自己作答（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerKit } from '@/core/interactive/playerKit';
import type { studentCode } from './art';
import type { Choice, judge } from './rules';

export interface SchoolConfig {
  title: string;
  motto: string;
  intro: string;
  accent: string;
  houses: { name: string; color: string; letter: string }[];
  quiz: { text: string; options: (Choice & { text: string })[] }[];
  /** 通知書的大小、寫字的位置與顏色 */
  w: number;
  h: number;
  ink: string;
  soft: string;
  slot: {
    name: { x: number; y: number; size: number; max: number };
    code: { x: number; y: number; size: number };
    talent: { x: number; y: number; w: number; h: number; step: number };
  };
  labels: Record<string, string>;
}
export function mountSchool(
  root: HTMLElement,
  cfg: SchoolConfig,
  libs: { kit: PlayerKit; judge: typeof judge; code: typeof studentCode },
): { destroy(): void } {
  const k = libs.kit(root, cfg);
  let name = '';
  let picks: number[] = [];
  const font = '"Noto Serif TC","Noto Serif CJK TC","Songti TC","PMingLiU",serif';
  function home() {
    picks = [];
    const input = k.make('input', 'ms-name');
    input.maxLength = 24;
    input.value = name;
    input.placeholder = k.say('name');
    input.setAttribute('aria-label', k.say('name'));
    const go = () => {
      name = input.value.trim();
      if (cfg.quiz.length) ask(0);
      else finish();
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) go();
    });
    const box = k.cover(cfg.intro, [input, k.button('pz-btn pz-go', k.say('start'), go)]);
    if (cfg.motto) box.querySelector('.pz-title')?.after(k.make('p', 'ms-motto', cfg.motto));
  }
  function ask(i: number) {
    const q = cfg.quiz[i]!;
    k.fresh();
    const box = k.make('div', 'ms-page');
    const bar = k.make('div', 'ms-bar');
    const fill = k.make('i');
    fill.style.width = `${((i + 1) / cfg.quiz.length) * 100}%`;
    bar.append(fill);
    const nth = k.make('p', 'ms-nth', k.say('nth', { n: i + 1, all: cfg.quiz.length }));
    nth.setAttribute('role', 'status');
    const list = k.make('div', 'ms-list');
    list.append(
      ...q.options.map((o, j) => {
        const b = k.button('ms-opt', o.text, () => {
          picks[i] = j;
          if (i + 1 < cfg.quiz.length) ask(i + 1);
          else finish();
        });
        if (picks[i] === j) b.setAttribute('aria-pressed', 'true');
        return b;
      }),
    );
    box.append(bar, nth, k.make('h2', 'ms-q', q.text), list);
    if (i) box.append(k.button('pz-btn', k.say('back'), () => ask(i - 1)));
    root.append(box);
    (list.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true });
  }
  function finish() {
    const r = libs.judge(
      cfg.quiz.map((q) => q.options),
      picks,
      cfg.houses.length,
    );
    const h = cfg.houses[r.house]!;
    const who = name || k.say('nobody');
    k.fresh();
    root.style.setProperty('--ms-house', h.color);
    root.append(k.make('p', 'ms-wait', k.say('wait')));
    const c = k.make('canvas', 'ms-letter');
    c.width = cfg.w;
    c.height = cfg.h;
    c.setAttribute('role', 'img');
    const line = k.say('got', { name: who, house: h.name });
    c.setAttribute('aria-label', line);
    const g = c.getContext('2d');
    const img = new Image();
    const show = () => {
      if (g) {
        g.drawImage(img, 0, 0, cfg.w, cfg.h);
        g.textBaseline = 'middle';
        const n = cfg.slot.name;
        const t = `致　${who}`;
        g.fillStyle = cfg.ink;
        g.font = `700 ${n.size}px ${font}`;
        const w = g.measureText(t).width;
        if (w > n.max) g.font = `700 ${(n.size * n.max) / w}px ${font}`;
        g.fillText(t, n.x, n.y);
        const s = cfg.slot.talent;
        r.talents.forEach((v, i) => {
          const y = s.y + i * s.step;
          g.fillStyle = h.color;
          g.beginPath();
          g.roundRect(s.x, y - s.h / 2, Math.max(s.h, (s.w * v) / 100), s.h, s.h / 2);
          g.fill();
          g.fillStyle = cfg.ink;
          g.font = `700 24px ${font}`;
          g.fillText(String(v), s.x + s.w + 20, y);
        });
        g.fillStyle = cfg.soft;
        g.font = `${cfg.slot.code.size}px ${font}`;
        g.textAlign = 'right';
        g.fillText(libs.code(who), cfg.slot.code.x, cfg.slot.code.y);
      }
      const say = k.live('ms-got');
      const bar = k.make('div', 'pz-bar');
      bar.append(
        k.button('pz-btn pz-go', k.say('save'), () => {
          const a = k.make('a');
          a.href = c.toDataURL('image/png');
          a.download = `${who.replace(/[\\/:*?"<>|]/g, '_')}-${h.name}.png`;
          a.click();
        }),
        k.button('pz-btn', k.say('again'), home),
      );
      root.replaceChildren(say, c, bar);
      say.textContent = line;
    };
    img.onload = () => k.later(900, show);
    img.onerror = show;
    img.src = h.letter;
  }
  home();
  return {
    destroy() {
      k.clear();
      root.replaceChildren();
    },
  };
}
