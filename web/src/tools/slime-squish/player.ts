/**
 * 給玩家的網頁：自己戳史萊姆，戳了會說話，戳滿幾下給線索。`mountSlime` 是自給自足的函式，
 * 用到的引擎從第三個參數傳進來（見 playHtml.ts）；型別除外不可以用到外面的東西。
 */
import type { SlimeEngine, slimeEngine } from './engine';
import type { faceKit } from './face';
import type { Feel, jellyKit, V3 } from './jelly';
import type { Camera, SlimeLook } from './look';
import type { MoveKind, playKit, ToolKind, Toy } from './play';
import type { shaderKit } from './shaders';
import type { shapeKit } from './shapes';
import type { squishKit } from './sound';

export interface SlimeConfig {
  title: string;
  accent: string;
  ink: string;
  look: SlimeLook;
  feel: Feel;
  move: MoveKind;
  amount: number;
  react: boolean;
  power: number;
  radius: number;
  cam: Camera;
  picture: string;
  tools: { id: ToolKind; label: string }[];
  moves: { id: MoveKind; label: string }[];
  lines: string[];
  random: boolean;
  goal: number;
  goalText: string;
  sound: boolean;
  /** 只有史萊姆，沒有按鈕與文字（OBS 用） */
  bare: boolean;
  labels: Record<string, string>;
}
export interface SlimeLibs {
  shapes: typeof shapeKit;
  jelly: typeof jellyKit;
  faces: typeof faceKit;
  shaders: typeof shaderKit;
  engine: typeof slimeEngine;
  play: typeof playKit;
  sound: typeof squishKit;
}

export function mountSlime(
  root: HTMLElement,
  o: SlimeConfig,
  libs: SlimeLibs,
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
  const say = (key: string, n = 0) => (o.labels[key] ?? '').replace('{n}', String(n));
  root.replaceChildren();
  root.className = 'sq';
  root.style.setProperty('--sq', o.accent);
  root.style.setProperty('--sq-ink', o.ink);
  const { look } = o;
  if (look.backdrop !== 'none')
    root.style.background =
      look.backdrop === 'fade' ? `linear-gradient(${look.backA},${look.backB})` : look.backA;
  const canvas = make('canvas', 'sq-canvas');
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', say('stage'));
  const ctx = canvas.getContext('2d');
  const kit = libs.play();
  const shapes = libs.shapes();
  let engine: SlimeEngine;
  let toy: Toy;
  try {
    if (!ctx) throw new Error('2d');
    engine = libs.engine(document.createElement('canvas'), shapes, libs.faces(), libs.shaders());
    toy = kit.create(shapes, libs.jelly());
  } catch {
    root.replaceChildren(make('p', 'sq-text', say('noWebgl')));
    return { destroy: () => root.replaceChildren() };
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  toy.setFeel(o.feel);
  toy.setPlay(calm ? 'still' : o.move, o.amount, o.react);
  /* 背景由網頁自己鋪滿，畫布一律透明 */
  const seen: SlimeLook = { ...look, backdrop: 'none' };
  toy.setLook(seen);
  engine.setLook(seen, toy.body, toy.mesh);
  if (o.picture) {
    const img = new Image();
    img.onload = () => {
      engine.setPicture(img, img.naturalWidth, img.naturalHeight);
      dirty = true;
    };
    img.src = o.picture;
  }
  const squish = libs.sound();
  let cam: Camera = { ...o.cam };
  let hand: ToolKind = o.tools[0]?.id ?? 'poke';
  let loud = o.sound;
  let count = 0;
  let spoken = 0;
  let last = -1;

  /* ---------- 版面 ---------- */
  const heading = make('h1', 'sq-title', o.title);
  const tally = make('p', 'sq-count');
  const bubble = make('p', 'sq-bubble');
  bubble.setAttribute('role', 'status');
  bubble.hidden = true;
  const prize = make('p', 'sq-prize');
  prize.setAttribute('role', 'status');
  prize.hidden = true;
  const bar = make('div', 'sq-bar');
  root.append(canvas);
  if (!o.bare) root.append(heading, tally, bubble, prize, bar);
  const chips = new Map<ToolKind, HTMLButtonElement>();
  const pick = (id: ToolKind) => {
    hand = id;
    for (const [k, b] of chips) b.setAttribute('aria-pressed', String(k === id));
  };
  if (o.tools.length > 1) {
    const group = make('div', 'sq-group');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', say('tools'));
    for (const t of o.tools) {
      const b = button('sq-chip', t.label, () => pick(t.id));
      chips.set(t.id, b);
      group.append(b);
    }
    bar.append(group);
  }
  pick(hand);
  if (o.moves.length) {
    const group = make('div', 'sq-group');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', say('moves'));
    for (const m of o.moves) group.append(button('sq-chip', m.label, () => toy.once(m.id)));
    bar.append(group);
  }
  const speaker = button('sq-chip', '', () => {
    loud = !loud;
    showSound();
  });
  const showSound = () => {
    speaker.textContent = say(loud ? 'soundOn' : 'soundOff');
    speaker.setAttribute('aria-pressed', String(loud));
  };
  showSound();
  if (o.sound) bar.append(speaker);
  const score = () => {
    tally.hidden = !count;
    tally.textContent =
      o.goal && count < o.goal
        ? `${say('count', count)}・${say('left', o.goal - count)}`
        : say('count', count);
  };
  score();

  /* ---------- 戳到了 ---------- */
  let hide = 0;
  const touched = (at: V3, tool: ToolKind) => {
    count++;
    if (loud) squish.play(tool === 'slap' ? 2 : 0, o.power);
    score();
    if (o.goal && count === o.goal) {
      prize.textContent = o.goalText;
      prize.hidden = !o.goalText;
      bubble.hidden = true;
      if (loud) squish.play(3, 50);
      toy.once('cheer');
      return;
    }
    if (!o.lines.length) return;
    let i = spoken++ % o.lines.length;
    if (o.random && o.lines.length > 1) {
      i = Math.floor(Math.random() * (o.lines.length - 1));
      if (i >= last && last >= 0) i++;
    }
    last = i;
    bubble.textContent = o.lines[i];
    bubble.hidden = false;
    const r = canvas.getBoundingClientRect();
    const p = engine.project(
      [at[0], toy.body.hi[1] * 1.04, 0],
      cam,
      r.width / Math.max(1, r.height),
    );
    bubble.style.left = `${Math.max(18, Math.min(82, p[0] * 100))}%`;
    bubble.style.top = `${Math.max(16, Math.min(60, p[1] * 100))}%`;
    clearTimeout(hide);
    hide = window.setTimeout(() => {
      bubble.hidden = true;
    }, 2600);
  };
  let dirty = true;
  const setCam = (c: Camera) => {
    cam = {
      yaw: c.yaw,
      pitch: Math.max(-4, Math.min(80, c.pitch)),
      zoom: Math.max(0.5, Math.min(2.4, c.zoom)),
    };
  };
  const off = kit.steer(canvas, toy, {
    engine,
    cam: () => cam,
    setCam,
    tool: () => ({ kind: hand, power: o.power, radius: o.radius }),
    touched,
    changed: () => {
      dirty = true;
    },
  });
  const release = () => {
    if (loud && hand !== 'slap' && toy.busy()) squish.play(1, o.power);
  };
  canvas.addEventListener('pointerup', release, true);
  let keyDown = false;
  const poke = () => {
    if (keyDown) return;
    const { from, dir } = engine.ray(0.5, 0.52, cam, canvas.width / Math.max(1, canvas.height));
    const h = toy.hit(from, dir);
    if (!h) return;
    keyDown = true;
    toy.down(-1, hand === 'pull' ? 'poke' : hand, h, dir, o.power, o.radius);
    touched(h.at, hand);
  };
  const letGo = () => {
    if (!keyDown) return;
    keyDown = false;
    if (loud && hand !== 'slap') squish.play(1, o.power);
    toy.up(-1);
  };
  const keys = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const act: Record<string, () => void> = {
      ' ': poke,
      Enter: poke,
      ArrowLeft: () => setCam({ ...cam, yaw: cam.yaw - 8 }),
      ArrowRight: () => setCam({ ...cam, yaw: cam.yaw + 8 }),
      ArrowUp: () => setCam({ ...cam, pitch: cam.pitch + 6 }),
      ArrowDown: () => setCam({ ...cam, pitch: cam.pitch - 6 }),
      '+': () => setCam({ ...cam, zoom: cam.zoom * 1.12 }),
      '=': () => setCam({ ...cam, zoom: cam.zoom * 1.12 }),
      '-': () => setCam({ ...cam, zoom: cam.zoom / 1.12 }),
    };
    const run = act[e.key];
    if (!run) return;
    e.preventDefault();
    run();
    dirty = true;
  };
  canvas.addEventListener('keydown', keys);
  canvas.addEventListener('keyup', letGo);
  canvas.addEventListener('blur', letGo);

  /* ---------- 畫 ---------- */
  const quality = kit.quality();
  let raf = 0;
  let was = 0;
  let owed = 0;
  let sharp = false;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (document.hidden || !ctx) {
      was = 0;
      return;
    }
    const dt = was ? (now - was) / 1000 : 0;
    was = now;
    const r = canvas.getBoundingClientRect();
    if (r.width < 2) return;
    owed = Math.min(owed + dt * 60, 5);
    for (; owed >= 1; owed--) toy.tick();
    const k = Math.min(Math.min(2, devicePixelRatio || 1), 1900 / Math.max(r.width, r.height));
    const w = Math.round(r.width * k);
    const h = Math.round(r.height * k);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      dirty = true;
    }
    const rest = !dirty && toy.calm();
    if (rest && sharp) return;
    dirty = false;
    /* 慢的機器動的時候畫粗一點，停下來再補一張清楚的 */
    const fine = rest ? 1 : quality(dt);
    sharp = fine === 1;
    engine.resize(w * fine, h * fine);
    engine.render(toy.shot(cam, 'skin'));
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(engine.canvas, 0, 0, w, h);
  };
  raf = requestAnimationFrame(frame);
  return {
    destroy() {
      cancelAnimationFrame(raf);
      clearTimeout(hide);
      off();
      squish.close();
      engine.dispose();
      root.replaceChildren();
    },
  };
}
