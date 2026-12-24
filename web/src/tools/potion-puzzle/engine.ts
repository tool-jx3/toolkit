/** 玩家調藥（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerKit } from '@/core/interactive/playerKit';
import type { compare } from './rules';

export interface PotionConfig {
  title: string;
  intro: string;
  win: string;
  lose: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  items: { name: string; art: string }[];
  slots: number;
  repeat: boolean;
  tries: number;
  /** 配方打亂過的樣子（不是加密，只是不會一眼看到） */
  mixed: number[];
  notes: { guess: number[]; hit: number; near: number }[];
  labels: Record<string, string>;
}
export function mountPotion(
  root: HTMLElement,
  cfg: PotionConfig,
  { kit, check }: { kit: PlayerKit; check: typeof compare },
): { destroy(): void } {
  const k = kit(root, cfg);
  const recipe = cfg.mixed.map((v, i) => v - 37 * (i + 3));
  const intro = () => {
    k.cover(cfg.intro, [k.button('pz-btn pz-go', k.say('start'), play)]);
  };
  const row = (t: { guess: number[]; hit: number; near: number }) => {
    const li = k.make('li', 'pp-row');
    const set = k.make('span', 'pp-set');
    set.setAttribute('role', 'img');
    set.setAttribute('aria-label', t.guess.map((g) => cfg.items[g]!.name).join('、'));
    for (const g of t.guess) {
      const s = k.make('span', 'pp-small');
      s.innerHTML = cfg.items[g]!.art;
      set.append(s);
    }
    const say = k.make('span', 'pp-say');
    if (t.hit) say.append(k.make('b', 'pp-hit', k.say('exact', { n: t.hit })));
    if (t.near) say.append(k.make('b', 'pp-near', k.say('near', { n: t.near })));
    if (!t.hit && !t.near) say.append(k.make('b', '', k.say('none')));
    li.append(set, say);
    return li;
  };
  const list = (title: string, items: HTMLElement[]) => {
    const box = k.make('section', 'pp-log');
    const ul = k.make('ol', 'pp-list');
    ul.append(...items);
    box.append(k.make('h2', '', title), ul);
    return { box, ul };
  };
  const play = () => {
    k.fresh();
    let pot: number[] = [];
    let used = 0;
    let over = false;
    const slots = k.make('div', 'pp-pot');
    const shelf = k.make('div', 'pp-shelf');
    const buttons = cfg.items.map((it, i) => {
      const b = k.button('pp-item', '', () => {
        if (pot.length < cfg.slots) pot.push(i);
        update();
      });
      const art = k.make('span', 'pp-art');
      art.innerHTML = it.art;
      b.append(art, k.make('span', '', it.name));
      b.setAttribute('aria-label', k.say('add', { name: it.name }));
      shelf.append(b);
      return b;
    });
    const status = k.live();
    status.textContent = k.say('hint', { n: cfg.slots }) + (cfg.repeat ? '' : k.say('twice'));
    const count = k.make('span', 'pp-count');
    const undo = k.button('pz-btn', k.say('back'), () => {
      pot.pop();
      update();
    });
    const mix = k.button('pz-btn pz-go', k.say('mix'), () => {
      const [hit, near] = check(pot, recipe);
      used++;
      mine.box.hidden = false;
      const li = row({ guess: pot, hit, near });
      mine.ul.prepend(li);
      status.textContent =
        [hit ? k.say('exact', { n: hit }) : '', near ? k.say('near', { n: near }) : '']
          .filter(Boolean)
          .join('、') || k.say('none');
      const won = hit === cfg.slots;
      over = won || (cfg.tries > 0 && used >= cfg.tries);
      slots.classList.add('pp-stir');
      if (over)
        k.later(1100, () =>
          k.cover(
            won ? cfg.win : cfg.lose,
            [k.button('pz-btn', k.say('again'), intro)],
            won ? 'win' : 'lose',
          ),
        );
      else
        k.later(500, () => {
          slots.classList.remove('pp-stir');
          pot = [];
          update();
        });
      update();
    });
    const update = () => {
      slots.replaceChildren(
        ...Array.from({ length: cfg.slots }, (_, i) => {
          const s = k.make('span', 'pp-slot');
          s.setAttribute('role', 'img');
          const g = pot[i];
          if (g === undefined) {
            s.textContent = String(i + 1);
            s.setAttribute('aria-label', `${k.say('order', { n: i + 1 })}：${k.say('empty')}`);
          } else {
            s.innerHTML = cfg.items[g]!.art;
            s.setAttribute('aria-label', `${k.say('order', { n: i + 1 })}：${cfg.items[g]!.name}`);
          }
          return s;
        }),
      );
      const full = pot.length >= cfg.slots;
      buttons.forEach((b, i) => {
        b.disabled = over || full || (!cfg.repeat && pot.includes(i));
      });
      undo.disabled = over || !pot.length;
      mix.disabled = over || !full;
      count.textContent = cfg.tries
        ? k.say('left', { n: cfg.tries - used })
        : k.say('count', { n: used });
    };
    const bar = k.make('div', 'pz-bar');
    bar.append(undo, mix, count);
    const mine = list(k.say('mine'), []);
    mine.box.hidden = true;
    root.append(slots, bar, status, shelf, mine.box);
    if (cfg.notes.length) root.append(list(k.say('notes'), cfg.notes.map(row)).box);
    update();
  };
  intro();
  return { destroy: k.clear };
}
