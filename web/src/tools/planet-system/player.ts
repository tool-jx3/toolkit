/**
 * 給玩家的網頁：自己飛去每一顆天體、看說明、站在地面看天空。`mountSky` 是自給自足的函式，
 * 用到的引擎從第三個參數傳進來（見 playHtml.ts）；型別除外不可以用到外面的東西。
 */
import type { Mark, SkyEngine, skyEngine } from './engine';
import type { LabelBox, labelKit } from './labels';
import type { orbitKit } from './orbits';
import type { Fact } from './physics';
import type { pilotKit } from './pilot';
import type { shaderKit } from './shaders';
import type { Scale, SkySystem } from './sky';

export interface PlayerBody {
  id: string;
  name: string;
  sub: string;
  note: string;
  facts: Fact[];
  /** 衛星：清單裡往右縮 */
  moon: boolean;
}
export interface SkyConfig {
  title: string;
  intro: string;
  accent: string;
  ink: string;
  system: SkySystem;
  scale: Scale;
  orbits: boolean;
  names: boolean;
  fill: number;
  font: { weight: number; family: string; size: number };
  bodies: PlayerBody[];
  /** 可以站在地面 */
  ground: boolean;
  speeds: { value: number; label: string }[];
  maps: { id: string; url: string }[];
  labels: Record<string, string>;
}
export interface SkyLibs {
  orbits: typeof orbitKit;
  shaders: typeof shaderKit;
  engine: typeof skyEngine;
  labels: typeof labelKit;
  pilot: typeof pilotKit;
}

export function mountSky(root: HTMLElement, o: SkyConfig, libs: SkyLibs): { destroy(): void } {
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
  const say = (key: string) => o.labels[key] ?? '';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.replaceChildren();
  root.className = 'ps';
  root.style.setProperty('--ps', o.accent);
  root.style.setProperty('--ps-ink', o.ink);
  const canvas = make('canvas', 'ps-canvas');
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', say('stage'));
  const ctx = canvas.getContext('2d');
  const orbits = libs.orbits();
  let engine: SkyEngine;
  try {
    if (!ctx) throw new Error('2d');
    engine = libs.engine(document.createElement('canvas'), orbits, libs.shaders());
  } catch {
    root.replaceChildren(make('p', 'ps-text', say('noWebgl')));
    return { destroy: () => root.replaceChildren() };
  }
  const labels = libs.labels();
  const kit = libs.pilot();
  const pilot = kit.create(orbits, calm);
  engine.setSystem(o.system);
  pilot.setSystem(o.system);
  pilot.setScale(o.scale);
  pilot.go('all', true);
  pilot.auto = !calm;
  pilot.speed = calm ? 0 : 0.6;

  /* ---------- 版面 ---------- */
  const top = make('div', 'ps-top');
  const heading = make('h1', 'ps-title', o.title);
  const list = make('div', 'ps-list');
  list.hidden = true;
  const info = make('div', 'ps-info');
  info.hidden = true;
  const bar = make('div', 'ps-bar');
  const live = make('p', 'ps-live');
  live.setAttribute('role', 'status');
  const cover = make('div', 'ps-cover');
  root.append(canvas, top, list, info, bar, live, cover);
  let dirty = true;
  let at = 'all';
  const bodyAt = () => o.bodies.find((b) => b.id === at) ?? null;

  const listButton = button('ps-chip', say('list'), () => {
    list.hidden = !list.hidden;
    listButton.setAttribute('aria-expanded', String(!list.hidden));
  });
  listButton.setAttribute('aria-expanded', 'false');
  top.append(heading, listButton);
  const rows = new Map<string, HTMLButtonElement>();
  for (const b of [{ id: 'all', name: say('all'), moon: false }, ...o.bodies]) {
    const row = button(`ps-row${b.moon ? ' ps-moon' : ''}`, b.name, () => {
      visit(b.id);
      if (root.clientWidth < 640) listButton.click();
    });
    rows.set(b.id, row);
    list.append(row);
  }

  const prev = button('ps-chip', '‹', () => step(-1));
  prev.setAttribute('aria-label', say('prev'));
  const next = button('ps-chip', '›', () => step(1));
  next.setAttribute('aria-label', say('next'));
  const name = make('strong', 'ps-now');
  const play = button('ps-chip', '', () => {
    pilot.speed = pilot.speed ? 0 : Number(pace.value);
    show();
  });
  const pace = make('select', 'ps-chip');
  pace.setAttribute('aria-label', say('speed'));
  for (const s of o.speeds) {
    const opt = make('option', '', s.label);
    opt.value = String(s.value);
    pace.append(opt);
  }
  pace.value = String(o.speeds[Math.min(2, o.speeds.length - 1)]?.value ?? 1);
  pace.addEventListener('change', () => {
    pilot.speed = Number(pace.value);
    show();
  });
  const land = button('ps-chip ps-go', '', () => {
    if (pilot.cam.ground) pilot.leave();
    else pilot.stand();
    dirty = true;
    show();
  });
  const hour = make('input', 'ps-hour');
  hour.type = 'range';
  hour.min = '0';
  hour.max = '24';
  hour.step = '0.1';
  hour.setAttribute('aria-label', say('hour'));
  hour.addEventListener('input', () => {
    pilot.setHour(Number(hour.value));
    dirty = true;
  });
  const infoButton = button('ps-chip', say('info'), () => {
    closed = !closed;
    show();
  });
  bar.append(prev, name, next, land, hour, play, pace, infoButton);

  /** 說明關掉了：換一顆也不要再跳出來 */
  let closed = root.clientWidth < 640;
  function show() {
    const b = bodyAt();
    const g = !!pilot.cam.ground;
    name.textContent = b?.name ?? say('all');
    play.textContent = pilot.speed ? say('pause') : say('play');
    land.textContent = g ? say('leave') : say('stand');
    land.hidden = !o.ground || !(g || pilot.canStand(at));
    hour.hidden = !g;
    if (g) hour.value = String(pilot.hour());
    for (const [id, r] of rows) r.setAttribute('aria-current', String(id === at));
    const words = b ? b.note || b.facts.length : o.intro;
    infoButton.hidden = !words;
    infoButton.setAttribute('aria-pressed', String(!closed));
    info.hidden = closed || !words || !cover.hidden;
    if (info.hidden) return;
    const box: HTMLElement[] = [make('h2', 'ps-name', b ? b.name : o.title)];
    if (b?.sub) box.push(make('p', 'ps-sub', b.sub));
    const note = b ? b.note : o.intro;
    if (note) box.push(make('p', 'ps-text', note));
    if (b?.facts.length) {
      const dl = make('dl', 'ps-facts');
      for (const f of b.facts) dl.append(make('dt', '', f.k), make('dd', '', f.v));
      box.push(dl);
    }
    info.replaceChildren(...box);
    info.scrollTop = 0;
  }
  function visit(id: string) {
    at = id;
    pilot.go(id);
    dirty = true;
    live.textContent = bodyAt()?.name ?? say('all');
    show();
  }
  function step(by: number) {
    const ids = ['all', ...o.bodies.map((b) => b.id)];
    visit(ids[(ids.indexOf(at) + by + ids.length) % ids.length]);
  }

  /* ---------- 操作 ---------- */
  let marks: Mark[] = [];
  let boxes: LabelBox[] = [];
  const off = kit.steer(canvas, pilot, {
    changed: () => {
      dirty = true;
      pilot.auto = false;
    },
    tap: (x, y, twice) => {
      if (!cover.hidden) return;
      if (twice && o.ground && !pilot.cam.ground) {
        const hit = engine.touch(x, y, shot());
        if (hit && hit.id === at && pilot.canStand(at)) {
          pilot.stand(hit.lat, hit.lon);
          dirty = true;
          show();
          return;
        }
      }
      const m = labels.pick(
        marks,
        boxes,
        x,
        y,
        canvas.width,
        canvas.height,
        18 * (canvas.width / Math.max(1, canvas.clientWidth)),
      );
      if (m && m.id !== at) visit(m.id);
    },
  });
  const keys = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const act: Record<string, () => void> = {
      ArrowLeft: () => pilot.drag(24, 0, 600),
      ArrowRight: () => pilot.drag(-24, 0, 600),
      ArrowUp: () => pilot.drag(0, 24, 600),
      ArrowDown: () => pilot.drag(0, -24, 600),
      '+': () => pilot.zoom(1.15),
      '=': () => pilot.zoom(1.15),
      '-': () => pilot.zoom(1 / 1.15),
    };
    const run = act[e.key];
    if (!run) return;
    e.preventDefault();
    run();
    pilot.auto = false;
    dirty = true;
  };
  canvas.addEventListener('keydown', keys);

  /* ---------- 畫 ---------- */
  const shot = () => pilot.shot(o);
  let raf = 0;
  let last = 0;
  let sharp = 1;
  let count = 0;
  let spent = 0;
  let tick = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (document.hidden || !ctx) return;
    const dt = last ? Math.min(0.12, (now - last) / 1000) : 0;
    const real = last ? (now - last) / 1000 : 0;
    last = now;
    const r = canvas.getBoundingClientRect();
    if (r.width < 2) return;
    const k = Math.min(Math.min(2, devicePixelRatio || 1), 2200 / Math.max(r.width, r.height));
    const w = Math.round(r.width * k);
    const h = Math.round(r.height * k);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      pilot.setAspect(w / h);
      if (at === 'all' && !pilot.cam.from) pilot.go('all', true);
      dirty = true;
    }
    const moving = pilot.step(dt);
    if (!moving && !dirty && !engine.busy) return;
    dirty = false;
    const v = shot();
    engine.resize(w * sharp, h * sharp);
    engine.render(v);
    ctx.drawImage(engine.canvas, 0, 0, w, h);
    marks = engine.marks(v);
    boxes =
      o.names && cover.hidden ? labels.draw(ctx, w, h, marks, { ...o.font, focus: v.cam.at }) : [];
    if (v.cam.ground && ++tick % 15 === 0 && document.activeElement !== hour)
      hour.value = String(pilot.hour());
    /* 畫不動的裝置：降低細緻度 */
    if (moving && ++count > 6) {
      spent += real;
      if (count === 26) {
        if (spent / 20 > 0.05 && sharp > 0.35) sharp *= 0.7;
        spent = 0;
        count = 0;
      }
    }
  };
  raf = requestAnimationFrame(frame);
  for (const m of o.maps) {
    const img = new Image();
    img.onload = () => {
      engine.setMap(m.id, img);
      dirty = true;
    };
    img.src = m.url;
  }

  /* ---------- 封面 ---------- */
  top.hidden = true;
  bar.hidden = true;
  const start = button('ps-chip ps-go ps-big', say('start'), () => {
    cover.hidden = true;
    top.hidden = false;
    bar.hidden = false;
    pilot.auto = false;
    dirty = true;
    show();
    canvas.focus({ preventScroll: true });
  });
  cover.append(make('h1', 'ps-huge', o.title));
  if (o.intro) cover.append(make('p', 'ps-text', o.intro));
  cover.append(start, make('small', 'ps-sub', say('hint')));
  show();

  return {
    destroy() {
      cancelAnimationFrame(raf);
      off();
      engine.dispose();
      root.replaceChildren();
    },
  };
}
