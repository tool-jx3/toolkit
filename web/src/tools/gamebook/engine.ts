/** 玩家讀的那一本（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerLibs } from '@/core/interactive/playerKit';
import type { PuzzleFrame } from '@/core/interactive/puzzleFrame';

export interface BookLibs extends PlayerLibs {
  frame: PuzzleFrame;
}

export interface PlayChoice {
  text: string;
  /** 前往第幾段；-1＝還沒接 */
  to: number;
  fail: number;
  need: 'none' | 'has' | 'lacks' | 'stat';
  item: string;
  /** 第幾個數值；-1＝沒有 */
  stat: number;
  least: number;
  roll: 'none' | 'sum' | 'under';
  dice: number;
  sides: number;
  bonus: number;
  target: number;
  early: boolean;
}
export interface PlayPart {
  text: string;
  image: string;
  /** 謎題的 HTML；gate＝解開才能選下面的選項 */
  puzzle: { html: string; title: string; gate: boolean } | null;
  gain: string[];
  lose: string[];
  change: number[];
  once: boolean;
  ending: '' | 'good' | 'normal' | 'bad';
  choices: PlayChoice[];
}
export interface BookConfig {
  title: string;
  author: string;
  intro: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  stats: { name: string; start: number; max: number; zero: number }[];
  bag: string[];
  parts: PlayPart[];
  showLocked: boolean;
  back: boolean;
  /** 空字串＝不記（試玩） */
  save: string;
  /** 試玩：直接從這一段開始；-1＝從封面 */
  from: number;
  labels: Record<string, string>;
}
export function mountBook(root: HTMLElement, cfg: BookConfig, libs: BookLibs): { destroy(): void } {
  const k = libs.kit(root, cfg);
  type State = {
    at: number;
    bag: string[];
    stats: number[];
    been: number[];
    steps: number;
    solved: number[];
    /** 剛歸零、還沒去指定段落的數值；接著讀、退回時也要先去那一段 */
    zero?: number;
  };
  const first = (): State => ({
    at: 0,
    bag: [...cfg.bag],
    stats: cfg.stats.map((s) => s.start),
    been: [],
    steps: 0,
    solved: [],
  });
  let now = first();
  let past: string[] = [];
  let found: number[] = [];
  const total = cfg.parts.filter((p) => p.ending).length;
  const read = (): { now?: State; found?: number[] } => {
    if (!cfg.save) return {};
    try {
      return JSON.parse(localStorage.getItem(cfg.save) || '{}') || {};
    } catch {
      return {};
    }
  };
  const keep = (on: boolean) => {
    if (!cfg.save) return;
    try {
      localStorage.setItem(cfg.save, JSON.stringify({ now: on ? now : null, found }));
    } catch {
      /* 存不了就只記在這次 */
    }
  };
  let puzzle: { destroy(): void } | null = null;
  const clean = (v: unknown): State | null => {
    const s = v as State | null;
    if (s && !Array.isArray(s.solved)) s.solved = [];
    return s &&
      cfg.parts[s.at] &&
      Array.isArray(s.bag) &&
      Array.isArray(s.stats) &&
      Array.isArray(s.been) &&
      s.stats.length === cfg.stats.length
      ? s
      : null;
  };
  const die = (n: number) => Math.floor(Math.random() * n) + 1;
  /** 走到一段：拿東西、加減數值，再畫出來 */
  const enter = (to: number, before: string[]) => {
    now.at = to;
    now.steps++;
    const p = cfg.parts[to]!;
    const lines = [...before];
    let zero = -1;
    if (!p.once || !now.been.includes(to)) {
      const got = p.gain.filter((x) => !now.bag.includes(x));
      const lost = p.lose.filter((x) => now.bag.includes(x));
      now.bag = now.bag.filter((x) => !lost.includes(x)).concat(got);
      if (got.length) lines.push(k.say('gain', { x: got.join('、') }));
      if (lost.length) lines.push(k.say('lose', { x: lost.join('、') }));
      cfg.stats.forEach((s, i) => {
        const n = p.change[i]!;
        if (!n) return;
        const old = now.stats[i]!;
        const v = Math.max(0, Math.min(s.max, old + n));
        now.stats[i] = v;
        if (v !== old)
          lines.push(k.say(v > old ? 'up' : 'down', { x: s.name, n: Math.abs(v - old) }));
        if (v === 0 && old > 0 && s.zero >= 0 && s.zero !== to && zero < 0) zero = i;
      });
    }
    if (!now.been.includes(to)) now.been.push(to);
    if (p.ending && !found.includes(to)) found.push(to);
    now.zero = zero;
    keep(!p.ending);
    show(lines);
  };
  const move = (to: number, lines: string[]) => {
    past.push(JSON.stringify(now));
    if (past.length > 200) past.shift();
    enter(to, lines);
  };
  const why = (c: PlayChoice): string => {
    if (c.need === 'has' && !now.bag.includes(c.item)) return k.say('needHas', { x: c.item });
    if (c.need === 'lacks' && now.bag.includes(c.item)) return k.say('needLacks', { x: c.item });
    if (c.need === 'stat' && c.stat >= 0 && now.stats[c.stat]! < c.least)
      return k.say('needStat', { x: cfg.stats[c.stat]!.name, n: c.least });
    return '';
  };
  /** 擲骰：先看到結果，按「繼續」才走 */
  const roll = (c: PlayChoice) => {
    const bonus = c.bonus >= 0 ? now.stats[c.bonus]! : 0;
    let ok = false;
    let line = '';
    if (c.roll === 'sum') {
      const got = Array.from({ length: c.dice }, () => die(c.sides));
      const t = got.reduce((a, b) => a + b, 0) + bonus;
      ok = t >= c.target;
      line = k.say('sum', {
        d: `${c.dice}D${c.sides}`,
        r: got.join('＋'),
        b: c.bonus >= 0 ? `＋${cfg.stats[c.bonus]!.name} ${bonus}` : '',
        t,
        n: c.target,
      });
    } else {
      const goal = c.bonus >= 0 ? bonus : c.target;
      const t = die(100);
      ok = t <= goal;
      line = k.say('under', { t, n: goal });
    }
    const foot = root.querySelector<HTMLElement>('.gb-foot');
    if (!foot) return;
    foot.replaceChildren();
    const box = k.make('div', 'gb-roll');
    box.dataset.result = ok ? 'win' : 'lose';
    box.setAttribute('role', 'status');
    box.append(k.make('strong', '', k.say(ok ? 'win' : 'lose2')), k.make('span', '', line));
    const next = k.button('pz-btn pz-go', k.say('next'), () => go(ok ? c.to : c.fail, []));
    foot.append(box, next);
    next.focus();
  };
  const go = (to: number, lines: string[]) => {
    if (to >= 0) move(to, lines);
    else {
      const foot = root.querySelector<HTMLElement>('.gb-foot');
      foot?.replaceChildren(k.make('p', 'gb-loose', k.say('loose')));
      tools(foot);
    }
  };
  const tools = (into: HTMLElement | null) => {
    const bar = k.make('div', 'gb-tools');
    if (cfg.back && past.length)
      bar.append(
        k.button('gb-link', k.say('back'), () => {
          const { solved } = now;
          now = JSON.parse(past.pop()!);
          now.solved = solved;
          keep(true);
          show([]);
        }),
      );
    bar.append(k.button('gb-link', k.say('again'), begin));
    into?.append(bar);
  };
  const show = (lines: string[]) => {
    puzzle?.destroy();
    puzzle = null;
    k.fresh();
    const p = cfg.parts[now.at]!;
    const page = k.make('article', 'gb-page');
    page.tabIndex = -1;
    if (cfg.stats.length || now.bag.length || cfg.bag.length) {
      const side = k.make('div', 'gb-state');
      cfg.stats.forEach((s, i) => {
        const v = now.stats[i]!;
        const one = k.make('div', 'gb-stat');
        const bar = k.make('i', 'gb-meter');
        bar.style.setProperty('--v', String(Math.min(1, v / s.max)));
        one.append(k.make('span', '', s.name), bar, k.make('b', '', `${v} / ${s.max}`));
        side.append(one);
      });
      const bag = k.make('p', 'gb-bag');
      bag.append(
        k.make('span', '', k.say('bag')),
        k.make('b', '', now.bag.join('、') || k.say('nothing')),
      );
      side.append(bag);
      page.append(side);
    }
    if (p.image) {
      const img = k.make('img', 'gb-img');
      img.src = p.image;
      img.alt = '';
      page.append(img);
    }
    for (const t of p.text.split(/\n{2,}/)) if (t.trim()) page.append(k.make('p', 'gb-text', t));
    if (lines.length) {
      const fx = k.make('ul', 'gb-fx');
      for (const t of lines) fx.append(k.make('li', '', t));
      page.append(fx);
    }
    const foot = k.make('div', 'gb-foot');
    page.append(foot);
    root.append(page);
    if (p.ending) {
      const end = k.make('div', 'gb-end');
      end.dataset.kind = p.ending;
      end.append(
        k.make('strong', '', k.say(p.ending)),
        k.make('span', '', k.say('steps', { n: now.steps })),
      );
      if (total > 1)
        end.append(k.make('span', '', k.say('found', { n: found.length, all: total })));
      foot.append(end);
    } else if (cfg.parts[cfg.stats[now.zero ?? -1]?.zero ?? -1]) {
      const s = cfg.stats[now.zero!]!;
      foot.append(
        k.make('p', 'gb-loose', k.say('zero', { x: s.name })),
        k.button('pz-btn pz-go', k.say('next'), () => go(s.zero, [])),
      );
    } else {
      const at = now.at;
      const list = k.make('div', 'gb-choices');
      const fill = () => {
        const closed = !!p.puzzle?.gate && !now.solved.includes(at);
        list.replaceChildren();
        if (closed) list.append(k.make('p', 'gb-loose', k.say('unsolved')));
        choices(closed);
      };
      const choices = (closed: boolean) => {
        for (const c of p.choices) {
          if (closed && !c.early) continue;
          const no = why(c);
          if (no && !cfg.showLocked) continue;
          const b = k.button('gb-choice', '', () => (c.roll === 'none' ? go(c.to, []) : roll(c)));
          b.append(k.make('span', '', c.text || k.say('next')));
          if (c.roll !== 'none')
            b.append(
              k.make(
                'small',
                '',
                c.roll === 'sum'
                  ? `${c.dice}D${c.sides}${c.bonus >= 0 ? `＋${cfg.stats[c.bonus]!.name}` : ''} ≧ ${c.target}`
                  : `1D100 ≦ ${c.bonus >= 0 ? cfg.stats[c.bonus]!.name : c.target}`,
              ),
            );
          if (no) {
            b.disabled = true;
            b.append(k.make('small', '', no));
          }
          list.append(b);
        }
      };
      fill();
      if (!p.choices.length) list.append(k.make('p', 'gb-loose', k.say('loose')));
      if (p.puzzle && !now.solved.includes(at)) {
        const frame = libs.frame({
          html: p.puzzle.html,
          title: p.puzzle.title,
          onSolved: () => {
            if (now.solved.includes(at)) return;
            now.solved.push(at);
            keep(true);
            const said = k.live('gb-solved');
            foot.prepend(said);
            said.textContent = k.say('solved');
            fill();
          },
        });
        puzzle = frame;
        page.insertBefore(frame.el, foot);
      }
      foot.append(list);
    }
    tools(foot);
    if (now.steps > 1) page.focus({ preventScroll: true });
    if (now.steps > 1 && root.getBoundingClientRect().top < 0) root.scrollIntoView();
  };
  const begin = () => {
    now = first();
    past = [];
    enter(cfg.from >= 0 ? cfg.from : 0, []);
  };
  const saved = read();
  if (Array.isArray(saved.found))
    found = saved.found.filter((i) => typeof i === 'number' && !!cfg.parts[i]?.ending);
  const old = clean(saved.now);
  if (cfg.from >= 0) begin();
  else {
    const acts = [k.button('pz-btn pz-go', k.say(old ? 'again' : 'start'), begin)];
    if (old)
      acts.unshift(
        k.button('pz-btn pz-go', k.say('resume'), () => {
          now = old;
          show([]);
        }),
      );
    const box = k.cover(cfg.intro, acts);
    if (cfg.author) box.querySelector('h1')?.after(k.make('p', 'gb-author', cfg.author));
    if (found.length)
      box.append(k.make('p', 'gb-found', k.say('found', { n: found.length, all: total })));
  }
  return {
    destroy: () => {
      puzzle?.destroy();
      k.clear();
    },
  };
}
