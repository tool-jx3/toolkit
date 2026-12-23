/**
 * 給玩家的網頁：選種子、每天給一種養分、長成礦石、收進圖鑑。`mountGarden` 是自給自足的函式，
 * 用到的引擎與規則從第三個參數傳進來（見 playHtml.ts）；型別除外不可以用到外面的東西。
 */
import type { GemEngine, gemEngine } from './engine';
import type { GrowKit, growKit } from './grow';
import type { GemLook, GemScene } from './look';
import type { sceneryKit } from './scenery';
import type { crystalKit } from './solids';
import type { FeedId, Need, SeedId } from './species';

export interface PlayerKind {
  id: string;
  seed: SeedId | null;
  need: Need;
  rarity: number;
  own?: boolean;
  cm: number;
  name: string;
  sub: string;
  no: string;
  facts: string;
  text: string;
  look: GemLook;
}
export interface GardenConfig {
  title: string;
  intro: string;
  accent: string;
  /** 強調色上面的字 */
  ink: string;
  days: number;
  hints: boolean;
  goal: string;
  goalText: string;
  /** 存紀錄用的名字 */
  save: string;
  seeds: { id: SeedId; name: string; hint: string; color: string }[];
  feeds: { id: FeedId; name: string; color: string }[];
  kinds: PlayerKind[];
  scene: GemScene;
  labels: Record<string, string>;
}
export interface GardenLibs {
  crystal: typeof crystalKit;
  scenery: typeof sceneryKit;
  engine: typeof gemEngine;
  grow: typeof growKit;
}

export function mountGarden(
  root: HTMLElement,
  o: GardenConfig,
  libs: GardenLibs,
): { destroy(): void } {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const button = (cls: string, text: string, go: () => void) => {
    const b = make('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', go);
    return b;
  };
  const say = (key: string, v: Record<string, string | number> = {}) =>
    (o.labels[key] ?? '').replace(/\{(\w+)\}/g, (_, n: string) => String(v[n] ?? ''));
  const rules: GrowKit = libs.grow();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.replaceChildren();
  root.className = 'mg';
  root.style.setProperty('--mg', o.accent);
  root.style.setProperty('--mg-ink', o.ink);
  const stage = make('div', 'mg-stage');
  const canvas = make('canvas', 'mg-canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', say('stage'));
  const top = make('div', 'mg-top');
  const heading = make('h1', 'mg-title', o.title);
  const flash = make('p', 'mg-flash');
  flash.setAttribute('role', 'status');
  const panel = make('div', 'mg-panel');
  const shelf = make('div', 'mg-shelf');
  shelf.hidden = true;
  stage.append(canvas, top, flash);
  root.append(stage, panel, shelf);

  let engine: GemEngine;
  try {
    const kit = libs.crystal();
    engine = libs.engine(canvas, kit, libs.scenery(kit));
  } catch {
    root.replaceChildren(make('p', 'mg-text', say('noWebgl')));
    return { destroy: () => root.replaceChildren() };
  }

  /* ---------- 紀錄 ---------- */
  type Found = Record<string, { n: number; best: number }>;
  const load = (): Found => {
    try {
      const v = JSON.parse(localStorage.getItem(o.save) ?? '{}') as Found;
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch {
      return {};
    }
  };
  let found = load();
  const keep = () => {
    try {
      localStorage.setItem(o.save, JSON.stringify(found));
    } catch {
      /* 不能存就只記得這一次 */
    }
  };

  /* ---------- 畫面 ---------- */
  let growth = 0;
  let target = 0;
  let burst = -1e9;
  let uv = false;
  let shown: GemLook | null = null;
  const home = { yaw: 24, pitch: 17, zoom: o.scene.stage === 'none' ? 0.95 : 1.15 };
  engine.setView(home);
  const scene = () =>
    engine.setScene(
      uv ? { ...o.scene, lamp: 'uv', back: o.scene.back ? ['#241548', '#07040f'] : null } : o.scene,
    );
  scene();
  const off = engine.orbit(() => undefined);
  const show = (look: GemLook | null, to: number) => {
    if (look !== shown) engine.setLook(look);
    shown = look;
    target = to;
    if (!look || to < growth) growth = Math.min(growth, to);
  };
  let raf = 0;
  let last = 0;
  let clock = 0;
  let spin = 0;
  let sharp = 1;
  let count = 0;
  let spent = 0;
  const size = () => {
    const r = canvas.getBoundingClientRect();
    const k =
      Math.min(Math.min(2, devicePixelRatio || 1), 1400 / Math.max(1, r.width, r.height)) * sharp;
    engine.resize(Math.max(2, Math.round(r.width * k)), Math.max(2, Math.round(r.height * k)));
  };
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    if (document.hidden || !shelf.hidden) return;
    const dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
    last = now;
    clock = calm ? 0.12 : (clock + dt / 6) % 1;
    if (!calm) spin = (spin + dt * 12) % 360;
    growth = calm ? target : growth + (target - growth) * Math.min(1, dt * 3.2);
    const t = (now - burst) / 2600;
    engine.setGrowth(Math.abs(target - growth) < 0.002 ? target : growth);
    engine.setBurst(
      calm || t < 0 || t >= 1 ? 0 : t < 0.18 ? t / 0.18 : (1 - (t - 0.18) / 0.82) ** 1.5,
    );
    size();
    engine.render(clock, spin);
    if (count >= 0 && ++count > 4) {
      spent += dt;
      if (count === 20) {
        if (spent / 16 > 0.06 && sharp > 0.4) sharp *= 0.7;
        else count = -20;
        spent = 0;
        if (count > 0) count = 0;
      }
    }
  };
  raf = requestAnimationFrame(tick);

  /* ---------- 玩法 ---------- */
  let seed: GardenConfig['seeds'][number] | null = null;
  let feeds: FeedId[] = [];
  let roll = 1;
  const tell = (text: string) => {
    flash.textContent = text;
  };
  const stars = (n: number) => {
    const s = make('span', 'mg-stars', '★'.repeat(n) + '☆'.repeat(5 - n));
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', `${n}／5`);
    return s;
  };
  const dot = (color: string) => {
    const d = make('span', 'mg-dot');
    d.style.background = color;
    return d;
  };
  const facts = (text: string) => {
    const dl = make('dl', 'mg-facts');
    for (const l of text.split('\n')) {
      const m = /^([^：:]{1,8})[：:]\s*(.*)$/.exec(l.trim());
      if (m) dl.append(make('dt', '', m[1]), make('dd', '', m[2]));
      else if (l.trim()) dl.append(make('dd', 'mg-wide', l.trim()));
    }
    return dl;
  };
  const now = () => (seed ? rules.grown(o.kinds, seed.id, feeds) : null);

  const header = () => {
    const n = o.kinds.filter((k) => found[k.id]).length;
    const lamp = button('mg-chip', say('lamp'), () => {
      uv = !uv;
      lamp.setAttribute('aria-pressed', String(uv));
      scene();
    });
    lamp.setAttribute('aria-pressed', String(uv));
    const book = button('mg-chip mg-book', `${say('book')} ${n}／${o.kinds.length}`, openShelf);
    top.replaceChildren(heading, lamp, book);
  };

  const pick = () => {
    seed = null;
    feeds = [];
    show(null, 0);
    tell('');
    const grid = make('div', 'mg-grid');
    for (const s of o.seeds) {
      const b = button('mg-pick', '', () => {
        seed = s;
        roll = 1 + Math.floor(Math.random() * 9999);
        tell(say('planted', { x: s.name }));
        care();
      });
      const word = make('span', 'mg-word');
      word.append(make('b', '', s.name), make('small', '', s.hint));
      b.append(dot(s.color), word);
      grid.append(b);
    }
    panel.replaceChildren(make('h2', 'mg-head', say('pick')), grid);
    header();
  };
  const care = () => {
    const k = now();
    show(k ? { ...k.look, seed: roll } : null, 0.16 + (0.68 * feeds.length) / o.days);
    const grid = make('div', 'mg-grid mg-feeds');
    for (const f of o.feeds)
      grid.append(
        (() => {
          const b = button('mg-pick', '', () => {
            feeds.push(f.id);
            tell(say('give', { x: f.name }));
            if (feeds.length >= o.days) finish();
            else {
              care();
              (panel.querySelector(`[data-feed="${f.id}"]`) as HTMLElement | null)?.focus();
            }
          });
          b.dataset.feed = f.id;
          b.append(dot(f.color), make('b', '', f.name));
          return b;
        })(),
      );
    const track = make('div', 'mg-track');
    for (let i = 0; i < o.days; i++) {
      const f = o.feeds.find((x) => x.id === feeds[i]);
      const d = dot(f?.color ?? 'transparent');
      if (f) d.title = f.name;
      track.append(d);
    }
    const foot = make('div', 'mg-row');
    foot.append(
      make('span', '', say('day', { n: feeds.length + 1, all: o.days })),
      track,
      button('mg-link', say('restart'), pick),
    );
    panel.replaceChildren(make('h2', 'mg-head', say('today')), grid, foot);
    header();
  };
  const finish = () => {
    const k = now();
    if (!k) {
      show(null, 0);
      panel.replaceChildren(
        make('p', 'mg-text', say('empty')),
        button('mg-go', say('again'), pick),
      );
      return;
    }
    const cm = rules.height(k.cm, roll, feeds);
    const first = !found[k.id];
    const was = found[k.id] ?? { n: 0, best: 0 };
    found = { ...found, [k.id]: { n: was.n + 1, best: Math.max(was.best, cm) } };
    keep();
    burst = performance.now();
    show({ ...k.look, seed: roll }, 1);
    tell(first ? say('fresh') : '');
    header();
    const box = make('div', 'mg-card');
    const line = make('div', 'mg-row mg-left');
    line.append(stars(k.rarity), make('span', '', say('height', { n: cm })));
    const title = make('h2', 'mg-name', k.name);
    title.tabIndex = -1;
    if (k.no) title.prepend(make('small', '', `No. ${k.no} `));
    box.append(
      title,
      make('p', 'mg-sub', k.sub),
      line,
      facts(k.facts),
      make('p', 'mg-text', k.text),
    );
    if (o.goal === k.id && o.goalText) {
      const g = make('p', 'mg-goal', o.goalText);
      g.dataset.goal = '1';
      box.prepend(g);
    }
    const row = make('div', 'mg-row');
    row.append(button('mg-go', say('again'), pick), button('mg-btn', say('book'), openShelf));
    panel.replaceChildren(box, row);
    title.focus({ preventScroll: true });
  };

  /* ---------- 圖鑑 ---------- */
  const shots = new Map<string, string>();
  /** 用同一個引擎拍小圖；拍完畫面會自己換回來 */
  const shot = (k: PlayerKind): string => {
    const old = shots.get(k.id);
    if (old) return old;
    const c = document.createElement('canvas');
    c.width = 176;
    c.height = 176;
    const ctx = c.getContext('2d');
    if (!ctx) return '';
    const view = engine.getView();
    engine.setLook(k.look);
    engine.setScene({
      ...o.scene,
      lamp: 'day',
      turn: -42,
      high: 44,
      power: 100,
      stage: 'none',
      drift: 'none',
      back: null,
    });
    engine.setView({ yaw: 24, pitch: 17, zoom: 1 });
    engine.setGrowth(1);
    engine.setBurst(0);
    engine.shoot(ctx, 176, 176, 0.12);
    const url = c.toDataURL('image/png');
    shots.set(k.id, url);
    engine.setLook(shown);
    engine.setView(view);
    scene();
    return url;
  };
  let opener: HTMLElement | null = null;
  const closeShelf = () => {
    shelf.hidden = true;
    stage.hidden = false;
    panel.hidden = false;
    opener?.focus();
  };
  const hint = (k: PlayerKind) => {
    const from = o.seeds.find((s) => s.id === k.seed);
    const list = o.feeds.filter((f) => k.need[f.id]).map((f) => `${f.name}×${k.need[f.id]}`);
    return `${from ? from.name : say('any')}${list.length ? `＋${list.join('、')}` : ''}`;
  };
  function openShelf() {
    opener = top.querySelector('.mg-book');
    shelf.hidden = false;
    stage.hidden = true;
    panel.hidden = true;
    const head = make('div', 'mg-row mg-between');
    const n = o.kinds.filter((k) => found[k.id]).length;
    const close = button('mg-go', say('close'), closeShelf);
    head.append(make('h2', 'mg-head', `${say('book')} ${n}／${o.kinds.length}`), close);
    const detail = make('div', 'mg-detail');
    detail.setAttribute('role', 'status');
    const grid = make('div', 'mg-cells');
    for (const k of o.kinds) {
      const f = found[k.id];
      const b = button('mg-cell', '', () => {
        for (const x of grid.children) x.removeAttribute('data-on');
        b.dataset.on = '1';
        if (f) {
          const line = make('div', 'mg-row mg-left');
          line.append(
            stars(k.rarity),
            make('span', '', `${say('times', { n: f.n })}，${say('height', { n: f.best })}`),
          );
          detail.replaceChildren(
            make('h2', 'mg-name', k.name),
            make('p', 'mg-sub', k.sub),
            line,
            facts(k.facts),
            make('p', 'mg-text', k.text),
          );
        } else
          detail.replaceChildren(
            make(
              'p',
              'mg-text',
              o.hints ? `${say('unknown')}。${say('needs')}${hint(k)}` : say('unknown'),
            ),
          );
        detail.scrollIntoView({ block: 'nearest' });
      });
      if (f) {
        const img = make('img');
        img.alt = '';
        img.width = 88;
        img.height = 88;
        b.append(img, make('span', '', k.name));
        requestAnimationFrame(() => {
          if (b.isConnected) img.src = shot(k);
        });
      } else {
        b.classList.add('mg-none');
        b.append(make('i', '', '？'), make('span', '', k.no ? `No. ${k.no}` : '？？？'));
      }
      grid.append(b);
    }
    let sure = false;
    const wipe = button('mg-link', say('wipe'), () => {
      if (!sure) {
        sure = true;
        wipe.textContent = say('sure');
        return;
      }
      found = {};
      keep();
      header();
      openShelf();
    });
    shelf.replaceChildren(head, detail, grid, wipe);
    close.focus();
  }

  /* ---------- 開始 ---------- */
  const welcome = o.kinds.find((k) => k.id === o.goal && k.own) ?? null;
  header();
  heading.hidden = true;
  const cover = make('div', 'mg-cover');
  cover.append(make('h1', 'mg-big', o.title));
  if (o.intro) cover.append(make('p', 'mg-text', o.intro));
  cover.append(
    button('mg-go', say('start'), () => {
      heading.hidden = false;
      pick();
      (panel.querySelector('button') as HTMLElement | null)?.focus();
    }),
    make('small', 'mg-sub', say('turn')),
  );
  panel.replaceChildren(cover);
  /* 封面先放一顆普通的當招牌；目標不露出來 */
  const sign = o.kinds.find((k) => k !== welcome && k.rarity <= 2 && k.id !== o.goal) ?? null;
  show(sign?.look ?? null, 0.75);

  return {
    destroy() {
      cancelAnimationFrame(raf);
      off();
      engine.dispose();
      root.replaceChildren();
    },
  };
}
