/**
 * 收信的網頁：信封、拆封蠟、抽出信、一個字一個字打出來。拆信預覽、分享連結、匯出的 HTML 用同一份；
 * 匯出時用 `toString()` 放進 HTML，不可以用到函式外面的東西。
 */
import type { Glyph } from './art';
import type { letterAudio } from './audio';
import type { Fx, letterFx } from './fx';

export interface MailPage {
  /** 沒有字的信紙（圖的網址） */
  src: string;
  height: number;
  glyphs: Glyph[];
  /** 給報讀軟體唸的全文 */
  plain: string;
}
export interface MailConfig {
  /** 背景的圖與會動的東西 */
  scene: string;
  sceneW: number;
  sceneH: number;
  fx: readonly Fx[];
  /** 信封各部分的圖 */
  env: {
    w: number;
    h: number;
    flapH: number;
    inside: string;
    pocket: string;
    flap: string;
    lining: string;
    seal: string;
    sealSize: number;
    sealY: number;
  };
  pageW: number;
  pages: MailPage[];
  family: string;
  weight: number;
  ink: string;
  red: string;
  lead: number;
  /** 收信人的名字（寫在信封上） */
  to: string;
  toFamily: string;
  toColor: string;
  reveal: 'type' | 'all';
  speed: number;
  keys: number;
  level: number;
  /** 環境音的網址（data: 或 blob:）；沒有時空字串 */
  sound: string;
  /** 先演一次把信封起來 */
  sealing: boolean;
  labels: Record<
    'open' | 'hint' | 'soundOn' | 'soundOff' | 'skip' | 'flip' | 'front' | 'again',
    string
  >;
}

export function mountMail(
  root: HTMLElement,
  cfg: MailConfig,
  { fx, audio }: { fx: typeof letterFx; audio: typeof letterAudio },
): { destroy(): void } {
  const calm = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const make = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    cls: string,
    parent?: HTMLElement,
  ) => {
    const e = document.createElement(tag);
    e.className = cls;
    parent?.append(e);
    return e;
  };
  const image = (src: string, cls: string, parent: HTMLElement) => {
    const i = make('img', cls, parent);
    i.src = src;
    i.alt = '';
    i.draggable = false;
    return i;
  };
  const button = (text: string, parent: HTMLElement, go: () => void) => {
    const b = make('button', 'lt-btn', parent);
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('click', go);
    return b;
  };
  root.replaceChildren();
  root.classList.add('lt');
  const snd = audio();
  snd.levels(cfg.keys, cfg.level);
  if (cfg.sound) snd.ambience(cfg.sound);

  /* 背景 */
  const scene = make('div', 'lt-scene', root);
  image(cfg.scene, 'lt-bg', scene);
  const canvas = make('canvas', 'lt-fx', scene);
  const g = canvas.getContext('2d');
  const paint = fx(cfg.fx, cfg.sceneW, cfg.sceneH);
  let W = 0;
  let H = 0;
  let frame = 0;
  const born = performance.now();
  const draw = (now: number) => {
    if (g && W && H) {
      const k = Math.max(W / cfg.sceneW, H / cfg.sceneH);
      const d = canvas.width / W;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.setTransform(k * d, 0, 0, k * d, 0, ((H - cfg.sceneH * k) / 2) * d);
      paint(g, calm ? 6 : 6 + (now - born) / 1000);
    }
    if (!calm) frame = requestAnimationFrame(draw);
  };

  /* 信封 */
  const stage = make('div', 'lt-stage', root);
  const env = make('div', 'lt-env', stage);
  const E = cfg.env;
  image(E.inside, 'lt-inside', env);
  const peek = make('div', 'lt-peek', env);
  image(cfg.pages[0]?.src ?? '', '', peek);
  image(E.pocket, 'lt-pocket', env);
  if (cfg.to) {
    const n = make('p', 'lt-to', env);
    n.textContent = cfg.to;
    n.style.fontFamily = cfg.toFamily;
    n.style.color = cfg.toColor;
  }
  const flap = make('div', 'lt-flap', env);
  image(E.flap, 'lt-out-face', flap);
  image(E.lining, 'lt-in-face', flap);
  const seal = make('button', 'lt-seal', env);
  seal.type = 'button';
  seal.setAttribute('aria-label', cfg.labels.open);
  for (const s of ['lt-half lt-l', 'lt-half lt-r']) image(E.seal, s, seal);
  const hint = make('p', 'lt-hint', stage);
  hint.textContent = cfg.labels.hint;

  /* 信 */
  const desk = make('div', 'lt-desk', root);
  desk.hidden = true;
  desk.tabIndex = -1;
  const card = make('div', 'lt-card', desk);
  interface View {
    box: HTMLElement;
    inner: HTMLElement;
    height: number;
    spans: HTMLElement[];
    ys: number[];
    xs: number[];
    done: boolean;
  }
  const views: View[] = cfg.pages.map((p, i) => {
    const box = make('article', 'lt-page', card);
    const inner = make('div', 'lt-inner', box);
    inner.style.width = `${cfg.pageW}px`;
    inner.style.height = `${p.height}px`;
    image(p.src, 'lt-paper', inner);
    const words = make('p', 'lt-sr', box);
    words.textContent = p.plain;
    const ink = make('div', 'lt-ink', inner);
    ink.setAttribute('aria-hidden', 'true');
    ink.style.fontFamily = cfg.family;
    ink.style.fontWeight = String(cfg.weight);
    const spans = p.glyphs.map(([ch, x, y, rot, o, kind, size]) => {
      const s = make('span', '', ink);
      s.textContent = ch;
      s.style.cssText = `left:${x}px;top:${y}px;font-size:${size}px;opacity:${o};color:${kind === 1 ? cfg.red : cfg.ink};transform:translate(-50%,-50%) rotate(${rot}deg)`;
      if (kind === 2) s.style.fontWeight = '700';
      return s;
    });
    box.hidden = i > 0;
    return {
      box,
      inner,
      height: p.height,
      spans,
      ys: p.glyphs.map((v) => v[2]),
      xs: p.glyphs.map((v) => v[1]),
      done: false,
    };
  });
  const rail = make('div', 'lt-rail');
  make('i', '', rail);
  const bar = make('div', 'lt-bar', root);
  bar.hidden = true;
  let side = 0;
  let timers: number[] = [];
  const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, calm ? 0 : ms));
  const clear = () => {
    for (const t of timers) clearTimeout(t);
    timers = [];
  };
  let scale = 1;
  const measure = () => {
    const r = root.getBoundingClientRect();
    W = r.width;
    H = r.height;
    const d = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(W * d));
    canvas.height = Math.max(1, Math.round(H * d));
    const w = Math.min(W * (W < 620 ? 0.94 : 0.7), 760);
    scale = w / cfg.pageW;
    card.style.width = `${w}px`;
    for (const v of views) {
      v.inner.style.transform = `scale(${scale})`;
      v.box.style.height = `${v.height * scale}px`;
    }
    const ew = Math.min(W * 0.84, H * 0.86, 620);
    env.style.setProperty('--k', String(ew / E.w));
    if (calm) draw(0);
  };

  /* 按鈕 */
  const sound = button('', bar, () => {
    snd.set(!snd.on);
    label();
  });
  const label = () => {
    sound.textContent = snd.on ? cfg.labels.soundOff : cfg.labels.soundOn;
    sound.setAttribute('aria-pressed', String(snd.on));
  };
  const skip = button(cfg.labels.skip, bar, () => finish());
  const turn = button(cfg.labels.flip, bar, () => {
    finish();
    snd.paper();
    card.classList.remove('lt-turn');
    void card.offsetWidth;
    card.classList.add('lt-turn');
    later(210, () => {
      views[side]!.box.hidden = true;
      side = 1 - side;
      views[side]!.box.hidden = false;
      turn.textContent = side ? cfg.labels.front : cfg.labels.flip;
      desk.scrollTop = 0;
      write();
    });
  });
  turn.hidden = views.length < 2;
  button(cfg.labels.again, bar, () => close());

  /* 打字 */
  const finish = () => {
    clear();
    rail.remove();
    skip.hidden = true;
    const v = views[side];
    if (!v) return;
    v.done = true;
    for (const s of v.spans) s.style.visibility = '';
  };
  const write = () => {
    const v = views[side]!;
    if (v.done || cfg.reveal === 'all' || calm || !v.spans.length) {
      finish();
      return;
    }
    skip.hidden = false;
    for (const s of v.spans) s.style.visibility = 'hidden';
    v.inner.append(rail);
    let i = 0;
    let row = -1e9;
    const step = () => {
      const s = v.spans[i];
      if (!s) {
        later(500, finish);
        return;
      }
      const y = v.ys[i]!;
      /* 打得歪歪的字，高低差不到半行都算同一行 */
      if (y - row > cfg.lead * 0.5) {
        const first = row < 0;
        row = y;
        rail.style.top = `${y + cfg.lead * 0.62}px`;
        const at = y * scale;
        const view = desk.clientHeight;
        if (at > desk.scrollTop + view * 0.62 || at < desk.scrollTop)
          desk.scrollTo({ top: at - view * 0.42, behavior: 'smooth' });
        if (!first) {
          snd.line();
          rail.style.setProperty('--x', `${v.xs[i]! + 14}px`);
          later(380, strike);
          return;
        }
      }
      strike();
    };
    const strike = () => {
      const s = v.spans[i]!;
      s.style.visibility = '';
      s.classList.add('lt-hit');
      rail.style.setProperty('--x', `${v.xs[i]! + 14}px`);
      snd.key();
      const gap = /[，。、；：！？…,.!?]/.test(s.textContent ?? '')
        ? 2.6
        : 0.75 + Math.random() * 0.5;
      i++;
      later((1000 / cfg.speed) * gap, step);
    };
    later(450, step);
  };

  /* 拆信、收回去 */
  let busy = false;
  const open = () => {
    if (busy) return;
    busy = true;
    snd.set(true);
    label();
    snd.crack();
    hint.classList.add('lt-gone');
    env.classList.add('lt-crack');
    later(420, () => {
      snd.paper();
      env.classList.add('lt-up');
    });
    later(1050, () => {
      snd.paper();
      env.classList.add('lt-slide');
    });
    later(1850, () => {
      stage.classList.add('lt-away');
      desk.hidden = false;
      bar.hidden = false;
      measure();
      void desk.offsetWidth;
      desk.classList.add('lt-show');
      desk.scrollTop = 0;
      if (cfg.reveal === 'type' && !views[0]!.done && !calm)
        for (const s of views[0]!.spans) s.style.visibility = 'hidden';
      later(500, () => {
        stage.hidden = true;
        desk.focus({ preventScroll: true });
        busy = false;
        write();
      });
    });
  };
  const close = () => {
    clear();
    rail.remove();
    busy = true;
    if (side) {
      views[1]!.box.hidden = true;
      views[0]!.box.hidden = false;
      side = 0;
      turn.textContent = cfg.labels.flip;
    }
    for (const v of views) v.done = false;
    stage.hidden = false;
    void stage.offsetWidth;
    desk.classList.remove('lt-show');
    stage.classList.remove('lt-away');
    bar.hidden = true;
    snd.paper();
    later(500, () => {
      desk.hidden = true;
      env.classList.remove('lt-slide');
    });
    later(1150, () => {
      snd.paper();
      env.classList.remove('lt-up');
    });
    later(1850, () => {
      env.classList.remove('lt-crack');
      snd.crack();
      hint.classList.remove('lt-gone');
      busy = false;
      seal.focus({ preventScroll: true });
    });
  };
  seal.addEventListener('click', open);
  label();
  const ro = new ResizeObserver(measure);
  ro.observe(root);
  measure();
  if (!calm) frame = requestAnimationFrame(draw);
  if (cfg.sealing && !calm) {
    /* 一開始信封是開著的：信滑進去、蓋上、封蠟 */
    env.classList.add('lt-still', 'lt-slide', 'lt-up', 'lt-crack');
    hint.classList.add('lt-gone');
    busy = true;
    void env.offsetWidth;
    env.classList.remove('lt-still');
    later(350, () => env.classList.remove('lt-slide'));
    later(1100, () => env.classList.remove('lt-up'));
    later(1800, () => {
      env.classList.remove('lt-crack');
      env.classList.add('lt-press');
      hint.classList.remove('lt-gone');
      busy = false;
    });
  }
  return {
    destroy() {
      clear();
      cancelAnimationFrame(frame);
      ro.disconnect();
      snd.destroy();
      root.classList.remove('lt');
      root.replaceChildren();
    },
  };
}

/** full：整個視窗（收信的網頁）；不然是工具裡的一格 */
export const mailCss =
  (full: boolean) =>
  (s: string): string =>
    [
      `${s}{position:relative;overflow:hidden;box-sizing:border-box;width:100%;${full ? 'height:100vh;height:100dvh;' : 'height:clamp(460px,72vh,760px);border-radius:12px;'}background:#12161c;color:#fff;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:15px;line-height:1.6}`,
      `${s} *{box-sizing:border-box}${s} [hidden]{display:none!important}`,
      `${s} img{display:block;max-width:none;user-select:none}`,
      `${s} .lt-scene,${s} .lt-stage,${s} .lt-desk{position:absolute;inset:0}`,
      `${s} .lt-bg,${s} .lt-fx{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:0 50%}`,
      `${s} .lt-stage{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;transition:opacity .5s}`,
      `${s} .lt-away{opacity:0}`,
      `${s} .lt-env{position:relative;flex:none;width:calc(900px*var(--k));height:calc(590px*var(--k));margin-top:calc(60px*var(--k));filter:drop-shadow(0 calc(22px*var(--k)) calc(26px*var(--k)) #0009);perspective:calc(1900px*var(--k));transition:transform .8s cubic-bezier(.4,0,.2,1);animation:lt-float 5s ease-in-out infinite}`,
      `${s} .lt-env>img{position:absolute;left:0;top:0;width:100%;height:100%}`,
      `${s} .lt-inside{z-index:1}${s} .lt-pocket{z-index:4}`,
      `${s} .lt-peek{position:absolute;z-index:3;left:4%;top:3%;width:92%;height:94%;overflow:hidden;transition:transform .75s cubic-bezier(.4,0,.2,1)}${s} .lt-peek img{width:100%}`,
      `${s} .lt-slide .lt-peek{transform:translateY(-78%)}${s} .lt-slide{transform:translateY(calc(150px*var(--k)))}`,
      `${s} .lt-to{position:absolute;z-index:5;left:0;right:0;bottom:calc(42px*var(--k));margin:0;padding:0 18%;text-align:center;font-size:calc(46px*var(--k));line-height:1.3;transform:rotate(-1.6deg);overflow-wrap:anywhere}`,
      `${s} .lt-flap{position:absolute;z-index:6;left:0;top:0;width:100%;height:calc(362px*var(--k));transform-origin:50% 0;transform-style:preserve-3d;transition:transform .7s cubic-bezier(.45,0,.3,1),z-index 0s .35s}`,
      `${s} .lt-flap img{position:absolute;inset:0;width:100%;height:100%;backface-visibility:hidden;-webkit-backface-visibility:hidden}`,
      `${s} .lt-in-face{transform:rotateX(180deg) scaleY(-1)}`,
      `${s} .lt-up .lt-flap{z-index:2;transform:rotateX(180deg)}`,
      `${s} .lt-seal{position:absolute;z-index:7;left:50%;top:calc(${352 - 22}px*var(--k));width:calc(164px*var(--k));height:calc(164px*var(--k));margin:calc(-82px*var(--k)) 0 0 calc(-82px*var(--k));padding:0;border:0;border-radius:50%;background:none;cursor:pointer;transition:transform .2s}`,
      `${s} .lt-seal:hover{transform:scale(1.07) rotate(-3deg)}${s} .lt-seal:focus-visible,${s} .lt-btn:focus-visible{outline:3px solid #ffd166;outline-offset:3px}`,
      `${s} .lt-half{position:absolute;inset:0;width:100%;height:100%;transition:transform .5s cubic-bezier(.3,.1,.6,1),opacity .4s .12s}`,
      `${s} .lt-l{clip-path:polygon(0 0,50.4% 0,54% 22%,46.4% 41%,53.6% 60%,47.4% 80%,51.4% 100%,0 100%)}`,
      `${s} .lt-r{clip-path:polygon(100% 0,49.6% 0,53% 22%,45.4% 41%,52.6% 60%,46.4% 80%,50.4% 100%,100% 100%)}`,
      `${s} .lt-crack .lt-seal{pointer-events:none}${s} .lt-crack .lt-half{opacity:0}`,
      `${s} .lt-crack .lt-l{transform:translate(-34%,40%) rotate(-34deg)}${s} .lt-crack .lt-r{transform:translate(34%,46%) rotate(30deg)}`,
      `${s} .lt-press .lt-seal{animation:lt-press .45s}`,
      `${s} .lt-still,${s} .lt-still *{transition:none!important;animation:none!important}`,
      `${s} .lt-hint{margin:0;padding:3px 16px;border-radius:99px;background:#0008;text-shadow:0 1px 3px #000;transition:opacity .3s}${s} .lt-gone{opacity:0}`,
      `${s} .lt-desk{overflow:auto;padding:26px 0 96px;opacity:0;transform:translateY(60px) scale(.94);transition:opacity .5s,transform .6s cubic-bezier(.2,.7,.3,1);outline:none;scrollbar-width:thin}`,
      `${s} .lt-show{opacity:1;transform:none}`,
      `${s} .lt-card{position:relative;margin:0 auto}`,
      `${s} .lt-page{position:relative;filter:drop-shadow(0 12px 22px #0008)}`,
      `${s} .lt-inner{position:absolute;left:0;top:0;transform-origin:0 0}${s} .lt-paper{position:absolute;inset:0;width:100%;height:100%}`,
      `${s} .lt-ink span{position:absolute;line-height:1;white-space:pre}`,
      `${s} .lt-hit{animation:lt-hit .16s}`,
      `${s} .lt-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:pre-line}`,
      `${s} .lt-turn{animation:lt-turn .42s ease-in-out}`,
      `${s} .lt-rail{position:absolute;left:-600px;right:-600px;height:18px;margin-top:-9px;background:linear-gradient(#0c0e10,#5e6669 22%,#2a2f31 42%,#090a0b);border-top:3px solid #c7a768;box-shadow:0 12px 16px #0005;transition:top .3s cubic-bezier(.3,0,.3,1)}`,
      `${s} .lt-rail i{position:absolute;left:calc(600px + var(--x,120px));top:-24px;width:104px;height:48px;margin-left:-52px;border:2px solid #5d4c2a;border-radius:20px;background:radial-gradient(circle at 24px 50%,#26282b 8px,#6a5732 8.6px 11.5px,#0000 12px),radial-gradient(circle at 76px 50%,#a52320 8px,#6a5732 8.6px 11.5px,#0000 12px),linear-gradient(#fbf3dc,#e2d3ac 35%,#9c8656);transition:left .06s linear}`,
      `${s} .lt-rail i::before{content:"";position:absolute;left:50%;top:-24px;width:8px;height:24px;margin-left:-4px;background:linear-gradient(90deg,#b9bfc1,#5d6366)}`,
      `${s} .lt-bar{position:absolute;left:0;right:0;bottom:16px;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:0 12px;pointer-events:none}`,
      `${s} .lt-btn{min-height:44px;padding:6px 18px;border:1px solid #ffffff3d;border-radius:99px;background:#14181fe0;color:#fff;font:inherit;cursor:pointer;pointer-events:auto}${s} .lt-btn:hover{background:#2a313d}`,
      '@keyframes lt-float{50%{translate:0 -7px}}@keyframes lt-hit{from{filter:brightness(.3);scale:1.22}}@keyframes lt-turn{50%{transform:perspective(1600px) rotateY(88deg)}}@keyframes lt-press{0%{transform:scale(1.7);opacity:0}60%{transform:scale(.92)}}',
      `@media (prefers-reduced-motion:reduce){${s} *{animation:none!important;transition:none!important}}`,
    ].join('\n');
