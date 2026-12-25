/** 玩家自己選（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerKit } from '@/core/interactive/playerKit';
import type { Check, rollCheck } from './rules';

export interface EventConfig {
  title: string;
  intro: string;
  accent: string;
  people: string[];
  scenes: {
    name: string;
    text: string;
    image: string;
    choices: {
      text: string;
      skill: string;
      check: Check;
      /** 每個人的加值與成功率的寫法；沒有寫人時只有一個 */
      who: { bonus: number; hint: string }[];
      ok: { text: string; to: number };
      bad: { text: string; to: number };
    }[];
  }[];
  labels: Record<string, string>;
}
/** to：場面的索引，-1 是結束、-2 是回到選項 */
export function mountEvent(
  root: HTMLElement,
  cfg: EventConfig,
  libs: { kit: PlayerKit; roll: typeof rollCheck },
): { destroy(): void } {
  const k = libs.kit(root, cfg);
  type Pick = EventConfig['scenes'][number]['choices'][number];
  const stage = (at: number) => {
    k.fresh();
    const s = cfg.scenes[at]!;
    const box = k.make('div', 'ev-scene');
    const img = k.make('img', 'ev-pic');
    img.src = s.image;
    img.alt = '';
    const side = k.make('div', 'ev-side');
    if (s.name) side.append(k.make('h2', 'ev-name', s.name));
    box.append(img, side);
    root.append(box);
    return side;
  };
  const go = (to: number, from: number) => {
    if (to === -2) scene(from);
    else if (to >= 0) scene(to);
    else
      k.cover(k.say('end'), [k.button('pz-btn pz-go', k.say('again'), open)]).classList.add(
        'ev-end',
      );
  };
  const result = (at: number, c: Pick, bonus: number) => {
    const side = stage(at);
    side.append(k.make('p', 'ev-chosen', c.text));
    const status = k.live('ev-status');
    const v = libs.roll(c.check, bonus, Math.random);
    const kind = c.check.kind;
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let wait = 0;
    if (kind !== 'none') {
      const row = k.make('div', 'ev-rolls');
      v.each.forEach((n, i) => {
        const e = k.make('span', kind === 'coin' ? 'ev-coin' : 'ev-die');
        e.style.animationDelay = `${i * 0.12}s`;
        if (kind === 'coin') e.setAttribute('aria-label', k.say(n ? 'heads' : 'tails'));
        else e.textContent = String(n);
        if (kind === 'coin') {
          e.setAttribute('role', 'img');
          k.later(calm ? 0 : i * 120 + 400, () => {
            if (n) e.dataset.up = '1';
          });
        }
        row.append(e);
      });
      side.append(row);
      wait = calm ? 0 : v.each.length * 120 + 700;
    }
    side.append(status);
    k.later(wait, () => {
      const r = v.ok ? c.ok : c.bad;
      if (kind !== 'none') {
        const n = kind === 'percent' ? c.check.target + bonus : c.check.target;
        const p = k.make(
          'p',
          'ev-sum',
          k.say(kind === 'percent' ? 'under' : 'sum', { t: v.total, n }),
        );
        const b = k.make('b', '', k.say(v.ok ? 'ok' : 'bad'));
        b.dataset.ok = v.ok ? '1' : '0';
        p.prepend(b, ' ');
        status.append(p);
      }
      status.append(k.make('p', 'ev-text', r.text || '……'));
      const bar = k.make('div', 'pz-bar');
      const key = r.to === -2 ? 'retry' : 'next';
      const next = k.button('pz-btn pz-go', k.say(key), () => go(r.to, at));
      bar.append(next);
      side.append(bar);
      next.focus({ preventScroll: true });
    });
  };
  const who = (at: number, c: Pick) => {
    const side = stage(at);
    side.append(k.make('p', 'ev-chosen', c.text), k.make('p', 'ev-ask', k.say('who')));
    const list = k.make('div', 'ev-list');
    cfg.people.forEach((name, i) => {
      const w = c.who[i]!;
      const b = k.button('ev-choice', '', () => result(at, c, w.bonus));
      b.append(k.make('span', '', name));
      const plus = w.bonus ? `${c.skill} ${w.bonus > 0 ? '+' : ''}${w.bonus}` : '';
      const t = [plus, w.hint ? k.say('chance', { x: w.hint }) : ''].filter(Boolean).join('　');
      if (t) b.append(k.make('small', '', t));
      list.append(b);
    });
    side.append(
      list,
      k.button('pz-btn', k.say('back'), () => scene(at)),
    );
    list.querySelector('button')?.focus({ preventScroll: true });
  };
  const scene = (at: number) => {
    const s = cfg.scenes[at];
    if (!s) return go(-1, 0);
    const side = stage(at);
    const p = k.live('ev-text');
    p.textContent = s.text;
    side.append(p);
    const list = k.make('div', 'ev-list');
    for (const c of s.choices) {
      const pickWho = c.check.kind !== 'none' && !!c.skill && cfg.people.length > 0;
      const b = k.button('ev-choice', '', () => (pickWho ? who(at, c) : result(at, c, 0)));
      b.append(k.make('span', '', c.text || '……'));
      const hint = c.who[0]?.hint;
      const t =
        c.check.kind === 'none'
          ? ''
          : [c.skill, !pickWho && hint ? k.say('chance', { x: hint }) : '']
              .filter(Boolean)
              .join('　');
      if (t) b.append(k.make('small', '', t));
      list.append(b);
    }
    if (!s.choices.length) list.append(k.button('pz-btn', k.say('next'), () => go(-1, at)));
    side.append(list);
  };
  const open = () => {
    k.cover(cfg.intro, [k.button('pz-btn pz-go', k.say('start'), () => scene(0))]);
  };
  open();
  return { destroy: k.clear };
}
